// Only loaded under Vite. Exchange complete ICE descriptions on the dev socket.
export function localPeers(code, id, receive, status, bind) {
  const peers = new Map(),
    hot = import.meta.hot
  const signal = (to, description) =>
    hot.send('orbit:signal', { code, from: id, to, description })
  let closed = false
  function announce() {
    signal(null)
  }
  const timer = setInterval(announce, 750)
  function attach(entry, channel) {
    if (closed || peers.get(entry.key) !== entry) return
    entry.channel = channel
    channel.onmessage = (e) => receive(JSON.parse(e.data), false)
    channel.onopen = () => {
      clearTimeout(entry.timeout)
      status('Connected · local WebRTC')
    }
    channel.onclose = () => drop(entry)
  }
  function drop(entry) {
    if (peers.get(entry.key) !== entry) return
    clearTimeout(entry.timeout)
    peers.delete(entry.key)
    entry.pc.close()
  }
  async function handle({ from, to, description, code: room }) {
    if (closed || room !== code || from === id || (to && to !== id)) return
    let entry = peers.get(from)
    if (!description) {
      if (entry || from < id) return
    } else if (description.type === 'offer') {
      if (entry) drop(entry)
      entry = null
    } else if (!entry) return
    try {
      if (!entry) {
        const pc = new RTCPeerConnection({ iceServers: [] })
        bind(pc)
        entry = { pc, key: from }
        peers.set(from, entry)
        pc.ondatachannel = (e) => attach(entry, e.channel)
        pc.onconnectionstatechange = () => {
          if (pc.connectionState === 'failed') drop(entry)
        }
        pc.onicecandidate = (e) => {
          if (
            !closed &&
            peers.get(from) === entry &&
            !e.candidate &&
            pc.localDescription
          )
            signal(from, pc.localDescription.toJSON())
        }
        entry.timeout = setTimeout(() => {
          if (entry.channel?.readyState !== 'open') {
            drop(entry)
            if (!peers.size)
              status(
                'Retrying · allow local network access and check Wi-Fi isolation',
              )
          }
        }, 3500)
      }
      let pc = entry.pc
      if (description) await pc.setRemoteDescription(description)
      else attach(entry, pc.createDataChannel('orbit'))
      if (description?.type !== 'answer')
        await pc.setLocalDescription(
          description ? await pc.createAnswer() : await pc.createOffer(),
        )
    } catch {
      if (entry) drop(entry)
      status('Local WebRTC unavailable · check browser permissions')
    }
  }
  hot.on('orbit:signal', handle)
  announce()
  status('Local Wi-Fi · use this room code on the other device')
  return {
    send(packet) {
      let count = 0
      for (let { channel } of peers.values())
        if (channel?.readyState === 'open' && channel.bufferedAmount < 128000) {
          channel.send(JSON.stringify(packet))
          count++
        }
      return count
    },
    close() {
      closed = true
      hot.send('orbit:signal', { code, from: id, leave: true })
      hot.off('orbit:signal', handle)
      clearInterval(timer)
      for (let e of peers.values()) drop(e)
    },
  }
}
