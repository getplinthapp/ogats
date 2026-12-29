import { pack, unpack } from './realtime.js'
export function connect(code, id, receive, status) {
  const channel = new BroadcastChannel('orbit3-' + code),
    seen = new Map(),
    neighbors = new Map(),
    routes = new Map(),
    fast = new Map()
  const stats = {
    bytes: 0,
    received: 0,
    missed: 0,
    mode: 'Connecting',
    peers: new Map(),
  }
  let lan,
    action,
    room,
    seq = 0,
    frame = 0,
    closed = false
  const bytes = (x) =>
    x.byteLength || new TextEncoder().encode(JSON.stringify(x)).length
  function bind(pc) {
    if (!pc || fast.has(pc)) return
    const ch = pc.createDataChannel('movement', {
      negotiated: true,
      id: 101,
      ordered: false,
      maxRetransmits: 0,
    })
    ch.binaryType = 'arraybuffer'
    ch.onmessage = (e) => read(e.data, false)
    ch.onclose = () => fast.delete(pc)
    fast.set(pc, ch)
  }
  function send(packet) {
    if (closed) return
    const binary = packet instanceof ArrayBuffer
    channel.postMessage(packet)
    if (binary) {
      for (const ch of fast.values())
        if (ch.readyState === 'open' && ch.bufferedAmount < 8192) {
          ch.send(packet)
          stats.bytes += packet.byteLength
        }
    } else {
      const n =
        lan?.send(packet) ?? (room ? Object.keys(room.getPeers()).length : 0)
      stats.bytes += bytes(packet) * n
      action?.send(packet).catch(() => {})
    }
  }
  function read(packet, local) {
    if (closed) return
    const binary = packet instanceof ArrayBuffer
    let decoded = binary ? unpack(packet) : packet
    if (!decoded) return
    const { from, i, data, hops, links } = decoded
    if (
      !/^\d{1,10}-\d{1,10}$/.test(from) ||
      !Number.isSafeInteger(i) ||
      !data ||
      (!binary && !Array.isArray(links))
    )
      return
    if (from === id) return
    const key = from + (binary ? 'f' : 'r'),
      last = seen.get(key) || 0
    if (i <= last) return
    seen.set(key, i)
    if (!local) stats.bytes += bytes(packet)
    if (binary) {
      stats.received++
      if (last) stats.missed += i - last - 1
      stats.mode = local
        ? 'Same browser'
        : hops
          ? 'Peer relay'
          : 'WebRTC · direct'
    }
    if (!hops) neighbors.set(from, Date.now())
    if (links) routes.set(from, links)
    if (
      !local &&
      !hops &&
      [...neighbors].some(
        ([k, t]) =>
          k !== from && Date.now() - t < 4000 && !routes.get(from)?.includes(k),
      )
    ) {
      if (binary) {
        const copy = packet.slice(0)
        new DataView(copy).setUint8(12, 1)
        send(copy)
      } else send({ ...packet, hops: 1 })
    }
    if (data.ping) {
      reliable({ pong: data.ping, to: from })
      return
    }
    if (data.pong) {
      if (data.to === id) {
        const rtt = performance.now() - data.pong,
          old = stats.peers.get(from)
        stats.peers.set(from, {
          rtt,
          jitter: old ? old.jitter * 0.75 + Math.abs(old.rtt - rtt) * 0.25 : 0,
        })
      }
      return
    }
    receive(from, data)
  }
  function reliable(data) {
    send({
      from: id,
      i: ++seq,
      data,
      links: [...neighbors]
        .filter(([, t]) => Date.now() - t < 4000)
        .map(([k]) => k),
    })
  }
  const timer = setInterval(() => reliable({ ping: performance.now() }), 1000)
  channel.onmessage = (e) => read(e.data, true)
  if (
    import.meta.env.DEV &&
    import.meta.hot &&
    !location.search.includes('online')
  ) {
    import('./lan.js').then(({ localPeers }) => {
      if (!closed) lan = localPeers(code, id, read, status, bind)
    })
  } else if (!crypto.subtle) status('Open the HTTPS version to join online')
  else
    import('trystero')
      .then(({ joinRoom }) => {
        if (closed) return
        if (closed) return
        room = joinRoom(
          { appId: 'hide-and-orbit-2026-v3', identity: 'none' },
          code,
        )
        action = room.makeAction('sync')
        action.onMessage((p) => read(p, false))
        room.onPeerJoin(() => {
          for (const p of Object.values(room.getPeers())) bind(p.connection)
        })
        status(
          'Discovery active · direct connections only unless a friend can relay',
        )
      })
      .catch(() =>
        status('Online discovery unavailable · try another tab on this device'),
      )
  return {
    stats,
    send: reliable,
    move: (data) => send(pack(id, ++frame, data)),
    close() {
      closed = true
      clearInterval(timer)
      channel.close()
      lan?.close()
      room?.leave()
    },
  }
}
