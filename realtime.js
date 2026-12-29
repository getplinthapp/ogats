// Movement is disposable. Absolute headings and sequence numbers let the next
// update recover a dropped turn without retransmission.
export function pack(from, i, data, hops = 0) {
  const { motion, input } = data
  const b = new ArrayBuffer(18 + (motion ? motion.players.length * 43 : 6)),
    v = new DataView(b)
  const [a, c] = from.split('-')
  v.setUint32(0, +a)
  v.setUint32(4, +c)
  v.setUint32(8, i)
  v.setUint8(12, hops)
  v.setUint8(13, motion ? 1 : 0)
  if (input) {
    v.setUint32(14, input.seq)
    v.setInt8(18, Math.round(input.x * 60))
    v.setInt8(19, Math.round(input.y * 60))
    v.setFloat32(20, input.heading)
  } else {
    v.setFloat32(14, motion.time)
    motion.players.forEach((p, j) => {
      let k = 18 + j * 43
      v.setUint32(k, p.ack || 0)
      k += 4
      for (let n of [p.n, p.f])
        for (let axis of ['x', 'y', 'z']) {
          v.setInt16(k, Math.round(n[axis] * 32767))
          k += 2
        }
      for (let field of [
        'jump',
        'vy',
        'dash',
        'still',
        'wind',
        'cool',
        'pulse',
        'regen',
        'talk',
        'stun',
        'boost',
        'heading',
        'dashHeading',
      ]) {
        v.setInt16(k, Math.round(Math.max(-30, Math.min(30, p[field])) * 1000))
        k += 2
      }
      v.setInt8(k, p.k)
    })
  }
  return b
}
export function unpack(b) {
  if (!(b instanceof ArrayBuffer) || b.byteLength < 18) return
  const v = new DataView(b),
    from = v.getUint32(0) + '-' + v.getUint32(4),
    i = v.getUint32(8),
    hops = v.getUint8(12)
  if (!v.getUint8(13)) {
    if (b.byteLength !== 24) return
    return {
      from,
      i,
      hops,
      data: {
        input: {
          seq: v.getUint32(14),
          x: v.getInt8(18) / 60,
          y: v.getInt8(19) / 60,
          heading: v.getFloat32(20),
        },
      },
    }
  }
  if ((b.byteLength - 18) % 43 || b.byteLength > 362) return
  let players = []
  for (let k = 18; k < b.byteLength;) {
    let p = { ack: v.getUint32(k) }
    k += 4
    for (let field of ['n', 'f']) {
      p[field] = {}
      for (let axis of ['x', 'y', 'z']) {
        p[field][axis] = v.getInt16(k) / 32767
        k += 2
      }
    }
    for (let field of [
      'jump',
      'vy',
      'dash',
      'still',
      'wind',
      'cool',
      'pulse',
      'regen',
      'talk',
      'stun',
      'boost',
      'heading',
      'dashHeading',
    ]) {
      p[field] = v.getInt16(k) / 1000
      k += 2
    }
    p.k = v.getInt8(k++)
    players.push(p)
  }
  return {
    from,
    i,
    hops,
    data: { motion: { time: v.getFloat32(14), players } },
  }
}
export const delay = 0.09
export class Timeline {
  frames = []
  record(s, now) {
    const frame = {
      time: s.time,
      now,
      poses: new Map(
        s.players.map((p) => [
          p.id,
          { n: p.n.clone(), f: p.f.clone(), jump: p.jump },
        ]),
      ),
    }
    if (this.frames.at(-1)?.time >= s.time) return
    this.frames.push(frame)
    if (this.frames.length > 24) this.frames.shift()
  }
  sample(p, now) {
    let latest = this.frames.at(-1)
    if (!latest) return p
    let time = latest.time - delay + Math.min(delay, (now - latest.now) / 1000)
    let next = this.frames.findIndex((f) => f.time >= time)
    if (next < 0) return p
    let a = this.frames[Math.max(0, next - 1)],
      b = this.frames[next],
      u = a.poses.get(p.id),
      v = b.poses.get(p.id)
    if (!u || !v) return p
    let t = a === b ? 1 : (time - a.time) / (b.time - a.time)
    return {
      ...p,
      n: u.n.clone().lerp(v.n, t).normalize(),
      f: u.f.clone().lerp(v.f, t).normalize(),
      jump: u.jump + (v.jump - u.jump) * t,
    }
  }
}
