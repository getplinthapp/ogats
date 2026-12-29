import { faces, freshStats, react, reward, tension } from './personality.js'
import { transport, tangent } from './movement.js'
import { Vector3 } from 'three'
const v = (...a) => new Vector3(...a),
  rand = (n) => Math.floor(Math.random() * n),
  pick = (a) => a[rand(a.length)]
const random = () => v().randomDirection(),
  distance = (a, b) => a.n.distanceTo(b.n)
export const events = [
  'Meteor shower',
  'Eclipse',
  'Low gravity',
  'Alien invasion',
  'Planet sneeze',
  'Magnetic storm',
]
export const names = ['Pine', 'Bush', 'Mushroom', 'Rock', 'Oak']
const missions = [
  'Collect 3 stars',
  'Sneak behind seeker',
  'Stay close for 10s',
  'Use 3 disguises',
]
export function makePlayer(id, name, bot = false) {
  let n = random()
  return {
    id,
    name,
    bot,
    n,
    f: random().projectOnPlane(n).normalize(),
    score: 0,
  }
}
function item(s, k, n = random()) {
  s.items.push({ id: ++s.uid, k, n })
}
export function settings(count, preset = 'tuned', map = 0) {
  const props =
    preset === 'original'
      ? [28, 45, 45, 65, 65, 84, 84]
      : [50, 40, 33, 38, 31, 90, 84]
  return {
    props:
      preset === 'tuned' && map === 4 && count === 4 ? 29 : props[count - 2],
    limit: count === 2 ? 90 : count <= 4 ? 120 : 150,
    seekers: count >= 7 ? 2 : 1,
  }
}
import { spawnCover } from './maps.js'
export function round(players, seeker, preset = 'tuned', map = 0) {
  const count = players.length
  const { props, limit, seekers } = settings(count, preset, map)
  const first = seeker || pick(players).id
  const second =
    seekers === 2 ? pick(players.filter((p) => p.id !== first)).id : null
  let s = {
    limit,
    map,
    preset,
    shots: [],
    time: -18,
    r: 13,
    players,
    seeker: first,
    uid: 0,
    items: [],
    fx: [],
    event: '',
    until: 0,
    next: 20,
  }
  if (map >= 3) {
    for (let i = 0; i < 12; i++) {
      const y = 1 - (i + 0.5) / 6,
        r = Math.sqrt(1 - y * y),
        a = i * 2.4
      const n = v(r * Math.sin(a), y, r * Math.cos(a))
      item(s, i % 5, n)
      s.items.at(-1).site = i
    }
    if (map !== 5)
      for (let j = 0; j < 4; j++)
        item(
          s,
          7,
          v(Math.cos((j * Math.PI) / 2), 0, Math.sin((j * Math.PI) / 2)),
        )
  }
  let retries = 0
  for (let i = 0; i < props - (map >= 3 ? 12 : 0); i++) {
    let n = retries++ < 128 ? spawnCover(map, i, random) : random()
    if (s.items.some((o) => o.n.distanceTo(n) < 0.225)) {
      i--
      continue
    }
    retries = 0
    item(s, rand(5), n)
    if (map === 5 && i < 9) s.items.at(-1).site = 12 + i
    if (map === 4 && i < 5) s.items.at(-1).site = 12 + i
  }
  for (let i = 0; i < 10; i++) item(s, 5)
  for (let p of players) {
    while (s.items.some((o) => distance(p, o) * s.r < 1.35)) p.n = random()
    Object.assign(p, {
      catches: 0,
      pranks: 0,
      stars: 0,
      ack: 0,
      joined: -18,
      heading: 0,
      dashHeading: 0,
      seeking: p.id === first || p.id === second,
      stun: 0,
      boost: 0,

      attackDir: null,
      ghost: false,
      swing: false,
      k: -1,
      energy: 3,
      regen: 0,
      wind: 0,
      dash: 0,
      still: 2,
      jump: 0,
      vy: 0,
      cool: 0,
      mission: rand(4),
      progress: 0,
      used: [],
      bonus: false,
      stats: freshStats(),
      talk: 0,
      pulse: 0,
      foot: 0,
    })
    minds.delete(p)
    if (p.bot && !p.seeking) {
      p.k = nearest(
        s,
        p,
        s.items.filter((o) => o.k < 5),
      ).k
    }
    p.f.projectOnPlane(p.n).normalize()
  }
  return s
}
export const quest = (p) =>
  p.bonus
    ? '★ Bonus earned'
    : missions[p.mission] + ' (' + Math.floor(p.progress) + ')'
export function night(s) {
  return s.time > 0 && s.time % 50 > 30
}
function effect(s, type, p, d = 1) {
  s.fx.push({
    id: ++s.uid,
    type,
    ...(type === 'Hey!' ? { face: p.stats.manual[0] } : {}),
    n: p.n.clone(),
    t: s.time,
    d,
  })
}
function nearest(s, p, list) {
  return list.reduce(
    (a, b) => (!a || distance(b, p) < distance(a, p) ? b : a),
    null,
  )
}
export const cannon = { range: 9, speed: 16, reload: 4, interval: 0.6 }
export function arc(n, f, d, r) {
  return n
    .clone()
    .multiplyScalar(Math.cos(d / r))
    .addScaledVector(f, Math.sin(d / r))
}
export function targets(s) {
  return [
    ...s.players.filter((q) => !q.seeking && !q.ghost),
    ...s.items.filter((o) => o.k < 5),
  ]
}
export function aimDirection(p, aim) {
  if (!aim || ![aim.x, aim.y, aim.z].every(Number.isFinite)) return p.f
  const d = v().copy(aim).projectOnPlane(p.n)
  return d.lengthSq() > 0.0001 ? d.normalize() : p.f
}
export function target(s, p, dir = p.f) {
  let list = targets(s)
  return nearest(
    s,
    p,
    list.filter(
      (o) =>
        distance(p, o) * s.r < 2.95 &&
        o.n.clone().sub(p.n).normalize().dot(dir) > 0.86 &&
        (o.jump || 0) < 1.65,
    ),
  )
}
const history = new WeakMap()
function bonk(s, p) {
  const past =
    p.rewind && history.get(s)?.find((frame) => frame.time >= s.time - p.rewind)
  let o
  if (past) {
    const players = s.players.map((q) => ({ ...q, ...past.poses.get(q.id) }))
    const hit = target(
      { ...s, players },
      players.find((q) => q.id === p.id),
      aimDirection(p, p.attackDir),
    )
    o = s.players.find((q) => q.id === hit?.id) || hit
  } else o = target(s, p, aimDirection(p, p.attackDir))
  impact(s, p, o, false)
}
function impact(s, p, o, ranged) {
  effect(s, 'Bonk!', o || p, 0.5)
  if (o && !s.players.includes(o))
    effect(s, ['Leaves', 'Leaves', 'Spores', 'Dust', 'Leaves'][o.k], o, 0.7)
  if (o && !s.players.includes(o) && !ranged) {
    p.stats.whiffs++
    const tricked = s.fx.some(
      (e) => e.type === 'Shake' && e.n.distanceTo(o.n) < 0.02,
    )
    react(s, p, tricked ? '🤡' : '🤦')
  }
  if (!o) return
  if (s.players.includes(o)) {
    if (ranged) p.stats.hits++
    if (ranged && o.k >= 0) {
      o.k = -1
      o.stun = 0.65
      o.still = 0
      o.dash = Math.min(o.dash, 7.6)
      p.boost = 1.6
      o.stats.reveal = s.time
      react(s, o, '😱')
      effect(s, 'Reveal', o, 0.7)
      return
    }
    o.stats.caught = s.time
    react(s, o, '😵')
    react(s, p, '😈')
    p.stats.cheer = s.time
    o.ghost = true
    o.k = -1
    p.catches++
    p.score += 100
    effect(s, 'Caught!', o, 1.6)
  } else s.items.splice(s.items.indexOf(o), 1)
}
function launch(s, p, a) {
  const direction = aimDirection(p, a.aim)
  if (target(s, p, direction)) {
    p.wind = 0.4
    p.swing = true
    p.cool = 1.05
    p.attackDir = direction.clone()
    p.rewind = Math.max(0, Math.min(0.2, a.rewind || 0))
    effect(s, 'Wind', p, 0.4)
  } else if (p.energy) {
    if (p.energy === 3) p.regen = cannon.reload
    p.stats.shots++
    p.energy--
    p.cool = cannon.interval
    s.shots.push({
      id: ++s.uid,
      owner: p.id,
      n: p.n.clone(),
      f: direction.clone(),
      t: s.time,
      r: s.r,
    })
    effect(s, 'Fire', p, 0.2)
  }
}
function flight(s, dt) {
  if (!s.shots.length) return
  const list = targets(s)
  const obstacles = new Set(s.items)
  s.shots = s.shots.filter((shot) => {
    const owner = s.players.find((p) => p.id === shot.owner)
    if (!owner) return false
    const end = (s.time - shot.t) * cannon.speed
    const start = Math.max(0, end - dt * cannon.speed)
    const count = Math.ceil((dt * cannon.speed) / 0.15)
    for (let i = 1; i <= count; i++) {
      const d = Math.min(cannon.range, start + (i * dt * cannon.speed) / count)
      const n = arc(shot.n, shot.f, d, shot.r)
      const o = list.find(
        (o) =>
          !o.ghost &&
          (o.f || obstacles.has(o)) &&
          !(o.jump > 1.45) &&
          o.n.distanceTo(n) * s.r < (o.k === 1 || o.k === 3 ? 0.94 : 0.64),
      )
      for (const q of s.players) {
        if (!q.seeking && !q.ghost && q.n.distanceTo(n) * s.r < 1.35)
          (shot.close ??= {})[q.id] = true
      }
      if (o || d >= cannon.range)
        for (const q of s.players) {
          if (q !== o && !q.ghost && shot.close?.[q.id]) {
            react(s, q, '😱')
            if (!q.still || q.jump) reward(s, q, 'Ankle breaker', '🤸')
          }
        }
      if (o) {
        obstacles.delete(o)
        impact(s, owner, o, true)
        return false
      }
      if (d >= cannon.range) {
        effect(s, 'Bounce', { n }, 0.48)
        return false
      }
    }
    return true
  })
}
// Think at 5–10 Hz. The host holds movement between decisions, never attacks.
const minds = new WeakMap()
function botInput(s, p, h) {
  const brain = minds.get(p) || {
    next: -Infinity,
    seen: new Map(),
    move: {},
    born: s.time,
  }
  minds.set(p, brain)
  if (s.time < brain.next) return brain.move
  const skill = s.difficulty === 'easy' ? 0 : s.difficulty === 'hard' ? 2 : 1
  const style = p.persona ?? Number(p.id.replace(/\D/g, '')) % 7
  brain.next = s.time + [0.2, 0.15, 0.105][skill]
  brain.move = {}
  const d = distance(p, h) * s.r
  const steer = (n, speed = 1, angle = 0) => {
    const f = n.clone().projectOnPlane(p.n)
    if (f.lengthSq() > 1e-6) p.f.copy(f.normalize().applyAxisAngle(p.n, angle))
    brain.move = { y: speed }
    return brain.move
  }
  if (p.ghost) {
    const move = steer(h.n, d > 4 ? 1 : 0, 1)
    if (!p.cool && d < 7) {
      const trick = pick(['dash', 'skill', 'hit'])
      return { ...move, [trick]: true }
    }
    return move
  }
  if (p.seeking) {
    if (s.time < 0) return {}
    const field =
      s.players.length === 6
        ? -0.24
        : s.players.length === 5
          ? -0.2
          : s.players.length === 4
            ? -0.205
            : -0.06
    const visible = targets(s).filter(
      (o) => o.n.dot(p.n) > 0.35 && o.n.dot(p.f) > field,
    )
    if (!visible.length) {
      p.f.applyAxisAngle(p.n, 0.34)
      return { y: 0.6 }
    }
    const cues = s.fx.filter(
      (e) =>
        ['Rustle', 'Hey!', 'Echo', 'Trail', 'Shake'].includes(e.type) &&
        distance(e, p) * s.r < 12,
    )
    const dawn = s.time >= 50 && s.time % 50 < 1.4
    const obvious = visible.filter(
      (o) =>
        distance(p, o) * s.r < 7.5 &&
        (o.k < 0 ||
          (dawn && o.f) ||
          cues.some((e) => distance(o, e) * s.r < 1.2)),
    )
    const prey = nearest(s, p, obvious)
    if (prey) brain.goal = prey
    else if (!visible.includes(brain.goal) || brain.expiry < s.time) {
      const fresh = visible.filter((o) => !(brain.seen.get(o.id) > s.time))
      brain.goal = pick(fresh.length ? fresh : visible)
      brain.expiry = s.time + 3
    }
    const goal = brain.goal
    const dist = distance(goal, p) * s.r
    const aim = goal.n.clone()
    if (brain.lastId === goal.id && brain.last && goal.k < 0) {
      const lead = Math.min(0.35, dist / cannon.speed)
      aim.addScaledVector(
        goal.n.clone().sub(brain.last),
        (lead / (0.2 - skill * 0.045)) * (0.5 + skill * 0.17),
      )
    }
    brain.last = goal.n.clone()
    brain.lastId = goal.id
    const move = steer(aim, dist > 2.2 ? 0.78 : 0)
    if (!prey && !p.pulse && Math.random() < (style === 6 ? 0.085 : 0.023))
      brain.listen = s.time + 0.7
    if (!prey && brain.listen > s.time) {
      brain.move = {}
      return { skill: p.still > 0.5 }
    }
    if (
      dist < 7.7 &&
      !p.cool &&
      (p.energy || dist < 2.8) &&
      Math.random() < [0.08, 0.14, 0.26][skill]
    ) {
      brain.seen.set(goal.id, s.time + 6)
      brain.goal = null
      const error =
        [0.44, 0.3, 0.125][skill] * (style === 5 ? 1.7 : style === 6 ? 0.7 : 1)
      return {
        ...move,
        hit: true,
        aim: p.f.clone().applyAxisAngle(p.n, (Math.random() * 2 - 1) * error),
      }
    }
    return { ...move, jump: dist > 3 && Math.random() < 0.07 }
  }
  // During the head start, choose cover away from crowds and the seeker.
  if (s.time < 0 && !brain.hide) {
    const cover = s.items.filter((o) => o.k < 5)
    if (!cover.length) return {}
    const choices = Array.from({ length: 6 }, () => pick(cover))
    const rank = (o) =>
      distance(o, h) * (style === 1 ? 2 : 1) -
      distance(o, p) -
      s.players.filter((q) => q !== p && distance(o, q) * s.r < 3).length
    brain.hide = choices.sort((a, b) => rank(b) - rank(a))[0].n
  }
  if (
    s.time < -3 &&
    brain.hide &&
    distance(p, { n: brain.hide }) * s.r > 1.55
  ) {
    const move = steer(brain.hide)
    return { ...move, jump: Math.random() < 0.1 }
  }
  if (s.time < 0) return { skill: p.k < 0 && p.still >= 2 }
  if (p.k >= 0) {
    if (p.dash || p.stun) return {}
    const danger =
      (d < 3 && h.wind > 0.06) ||
      s.shots.some((shot) => {
        const ahead = (s.time - shot.t + 0.17) * cannon.speed
        return (
          ahead < cannon.range &&
          arc(shot.n, shot.f, ahead, shot.r).distanceTo(p.n) * s.r < 1.25
        )
      })
    if (
      (danger && Math.random() < [0.23, 0.48, 0.72][skill]) ||
      (style === 2 && d < 3.6 && Math.random() < 0.15)
    ) {
      return {
        ...steer(h.n, 1, Math.random() < 0.5 ? -1.85 : 1.85),
        dash: true,
      }
    }
    if (style === 0 && d < 8 && !p.talk && Math.random() < 0.04)
      return { taunt: true }
    if (d > 10 && Math.random() < (style === 4 ? 0.04 : 0.003)) {
      const star = nearest(
        s,
        p,
        s.items.filter((o) => o.k === 5),
      )
      if (star && distance(star, p) * s.r < 6) brain.star = star
    }
    if (!brain.star) return {}
  }
  if (d < 9) {
    brain.star = null
    let angle = Math.PI + Math.sin(s.time * 3) * 0.95
    if (style === 3) {
      const obstacle = nearest(
        s,
        p,
        s.items.filter((o) => o.k < 5 && o.n.dot(p.f) > 0),
      )
      if (obstacle && distance(p, obstacle) * s.r < 4) angle += 0.5
    }
    return { ...steer(h.n, 1, angle), dash: true, jump: Math.random() < 0.05 }
  }
  if (brain.star && s.items.includes(brain.star)) return steer(brain.star.n)
  brain.star = null
  return { skill: p.k < 0 && p.still >= 2 }
}
export function step(s, inputs, dt) {
  if (s.end) return
  if (s.time < -15) {
    s.time += dt
    return
  }
  const frames = history.get(s) || []
  history.set(s, frames)
  frames.push({
    time: s.time,
    poses: new Map(
      s.players.map((p) => [
        p.id,
        { n: p.n.clone(), f: p.f.clone(), jump: p.jump },
      ]),
    ),
  })
  while (frames[0].time < s.time - 0.25) frames.shift()
  s.time += dt
  s.r = 13 - 1.9 * Math.min(2, Math.floor(Math.max(0, s.time) / 60))
  const seekers = s.players.filter((p) => p.seeking)
  if (!seekers.length) {
    s.end = 'Seeker left'
    return
  }
  if (s.time > s.until) s.event = ''
  if (s.time >= s.next) {
    s.event = pick(events.filter((e) => e !== s.last))
    s.last = s.event
    s.until = s.time + (s.event === events[4] ? 2 : 8)
    s.next += 28
    if (s.event === events[0])
      for (let i = 0; i < 8; i++) {
        item(s, 3)
        effect(s, 'Meteor', s.items.at(-1), 1)
      }
    if (s.event === events[3]) for (let i = 0; i < 6; i++) item(s, 6)
    if (s.event === events[4]) for (let p of s.players) if (p.k >= 0) p.vy = 5
    s.magnet = random()
  }
  s.items = s.items.filter((o) => o.k !== 6 || s.event === events[3])
  s.fx = s.fx.filter((e) => s.time - e.t < e.d)
  for (let o of s.items) if (o.k === 6) o.n.applyAxisAngle(v(0, 1, 0), dt * 0.3)
  const alone = s.players.filter((q) => !q.seeking && !q.ghost).length === 1
  for (let p of s.players) {
    if (p.k >= 0 && Math.random() < dt * 0.035) effect(s, 'Rustle', p, 0.65)
    const h = nearest(s, p, seekers)
    let a = p.bot ? botInput(s, p, h) : inputs[p.id] || {},
      seek = p.seeking
    if (Number.isSafeInteger(a.seq)) p.ack = a.seq
    if (seek && s.time < 0) continue
    for (let k of ['wind', 'dash', 'cool', 'talk', 'pulse', 'foot'])
      p[k] = Math.max(0, p[k] - dt)
    if (p.swing && p.wind < 1e-8) {
      bonk(s, p)
      p.swing = false
    }
    if (p.energy < 3 && (p.regen -= dt) <= 0) {
      p.energy++
      p.regen = cannon.reload
    }
    movePlayer(s, p, a, dt)
    if (!seek) tension(s, p, distance(p, h) * s.r, alone)
    if (a.taunt && !p.talk) {
      const face =
        (Number.isInteger(a.emote) && faces[a.emote]) ||
        (p.bot
          ? ['😜', '🤫', '😱', '😎', '🤩', '🙃', '🧐'][p.persona]
          : null) ||
        '😜'
      p.stats.manual = [face, s.time + 1.6]
      if (!seek && !p.ghost && s.time >= 0 && distance(p, h) * s.r < 4) {
        p.stats.trolls++
        reward(s, p, 'Living dangerously', '😜')
      }
      p.talk = 3
      effect(s, 'Hey!', p, 1.6)
    }
    if (seek) {
      if (a.hit && !p.wind && !p.cool) launch(s, p, a)
      if (a.skill && p.still > 0.5 && !p.pulse) {
        p.pulse = 6
        effect(s, 'Pulse', p, 2)
        for (let q of s.players)
          if (!q.seeking && !q.ghost && !q.still && distance(q, h) * s.r < 14)
            effect(s, 'Echo', q, 1.5)
      }
    } else if (p.ghost) {
      if (!p.cool && (a.skill || a.hit || a.dash)) {
        p.pranks++
        p.cool = 5
        if (a.skill)
          effect(
            s,
            'Shake',
            nearest(
              s,
              p,
              s.items.filter((o) => o.k === 0 || o.k === 4),
            ) || p,
            2,
          )
        if (a.hit) effect(s, 'Glow', p, 3)
        if (a.dash)
          for (let i = 0; i < 6; i++)
            effect(
              s,
              'Trail',
              {
                n: p.n
                  .clone()
                  .addScaledVector(p.f, i * 0.055)
                  .normalize(),
              },
              2,
            )
      }
    } else {
      if (a.skill && !p.stun) {
        if (p.k >= 0) p.k = -1
        else if (p.still >= 2) {
          let o = nearest(
            s,
            p,
            s.items.filter((o) => o.k < 5),
          )
          if (o) {
            p.k = o.k
            if (!p.used.includes(p.k)) p.used.push(p.k)
          }
        }
      }
      for (let o of s.items)
        if (o.k === 5 && distance(p, o) * s.r < 1.25) {
          s.items.splice(s.items.indexOf(o), 1)
          p.stars++
          p.score += 10
          if (!p.mission) p.progress++
          react(s, p, '🤩')
          effect(s, 'Star', p)
        }
      if (s.time >= 0 && !p.bonus) {
        let d = distance(p, h) * s.r
        if (p.mission === 1 && d < 3 && tangent(h, h.heading).dot(p.n) < -0.08)
          p.progress = 1
        if (p.mission === 2) p.progress = d < 5 ? p.progress + dt : 0
        if (p.mission === 3) p.progress = p.used.length
        if (p.progress >= [3, 1, 10, 3][p.mission]) {
          p.bonus = true
          p.score += 50
        }
      }
    }
  }
  flight(s, dt)
  if (s.time >= s.limit || !s.players.some((p) => !p.seeking && !p.ghost)) {
    s.end = s.time >= s.limit ? 'Hiders win!' : 'Seeker wins!'
    for (let p of s.players) if (!p.ghost && !p.seeking) p.score += 100
  }
}

// Reuse exactly the same collision and locomotion rules on the joining device.
// Only the host emits effects, spends energy or decides a catch.
export function movePlayer(s, p, a, dt, predicting = false) {
  const seek = p.seeking
  if (s.time < -15 || (seek && s.time < 0)) return
  p.boost = Math.max(0, p.boost - dt)
  p.stun = Math.max(0, p.stun - dt)
  if (p.stun) return
  if (predicting) p.dash = Math.max(0, p.dash - dt)
  if (Number.isFinite(a.heading)) p.heading = a.heading
  let right = p.f.clone().cross(p.n),
    move = p.f
      .clone()
      .multiplyScalar(a.y || 0)
      .addScaledVector(right, a.x || 0)
  if (a.dash && !seek && !p.ghost && !p.dash) {
    p.dash = 8
    p.dashHeading = Number.isFinite(a.dashHeading)
      ? a.dashHeading
      : move.lengthSq()
        ? Math.atan2(a.x || 0, a.y || 0)
        : p.heading
  }
  if (p.dash > 7.7 && !p.bot) move.copy(tangent(p, p.dashHeading))
  else if (p.dash > 7.7 && !move.lengthSq()) move.copy(p.f)
  if (s.event === events[5])
    move.addScaledVector(s.magnet.clone().projectOnPlane(p.n), 0.85)
  if (a.jump && !p.jump) {
    p.vy = s.event === events[2] ? 10 : 5
    if (
      !p.ghost &&
      (s.map === 3 || s.map === 4) &&
      s.items.some((o) => o.k === 7 && distance(o, p) * s.r < 1.48)
    ) {
      if (s.map === 3) p.vy = 10
      else {
        p.n.negate()
        p.vy = 4
        if (!predicting) effect(s, 'Glow', p, 1)
      }
    }
  }
  p.jump = Math.max(0, p.jump + (p.vy -= dt * 14) * dt)
  if (!p.jump) p.vy = 0
  if (move.lengthSq() > 0.001 || a.jump) {
    p.still = 0
    p.k = -1
    let old = p.n.clone(),
      speed = p.ghost
        ? 7
        : seek
          ? p.boost
            ? 5.8
            : 4.9
          : p.dash > 7.7
            ? 11
            : 4.3
    p.n.addScaledVector(move.clampLength(0, 1), (speed * dt) / s.r).normalize()
    if (
      !p.ghost &&
      p.jump < 1 &&
      s.items.some(
        (o) =>
          o.k < 5 &&
          distance(o, p) * s.r < (o.k === 3 || o.k === 1 ? 1.02 : 0.68) &&
          distance(o, p) < old.distanceTo(o.n),
      )
    )
      p.n.copy(old)
    transport(p.f, old, p.n)
    if (!predicting && !seek && !p.ghost && !p.foot && night(s)) {
      effect(s, 'Trail', p, 2)
      p.foot = 0.32
    }
  } else p.still += dt
}
