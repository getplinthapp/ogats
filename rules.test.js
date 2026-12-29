import test from 'node:test'
import assert from 'node:assert/strict'
import { makePlayer, round, step, movePlayer } from './game.js'
function setup() {
  let a = makePlayer('a', 'A'),
    b = makePlayer('b', 'B'),
    c = makePlayer('c', 'C'),
    s = round([a, b, c], 'a')
  s.items = []
  s.time = 0
  a.n.set(0, 1, 0)
  a.f.set(0, 0, 1)
  b.n.set(0, 1, 0.16).normalize()
  c.n.set(0, -1, 0)
  return { a, b, c, s }
}
function tick(s, n) {
  for (let i = 0; i < n; i++) step(s, {}, 0.05)
}
test('A tagged hider becomes a ghost after the wind-up', () => {
  let { a, b, s } = setup()
  step(s, { a: { hit: true } }, 0.05)
  assert.equal(a.energy, 3)
  assert.equal(b.ghost, false)
  tick(s, 9)
  assert.ok(b.ghost)
  assert.equal(a.energy, 3)
  step(s, { b: { hit: true } }, 0.05)
  assert.ok(s.fx.some((e) => e.type === 'Glow'))
})
test('Disguise breaks on movement. Melee destroys cover without ammo', () => {
  let { a, b, s } = setup()
  s.items.push({ id: 1, k: 2, n: b.n.clone() })
  step(s, { b: { skill: true } }, 0.05)
  assert.equal(b.k, 2)
  step(s, { b: { y: 1 } }, 0.05)
  assert.equal(b.k, -1)
  b.n.set(0, 0, -1)
  step(s, { a: { hit: true } }, 0.05)
  tick(s, 10)
  assert.equal(s.items.length, 0)
  assert.equal(a.energy, 3)
  tick(s, 100)
  assert.equal(a.energy, 3)
})
test('Shrinking, events and timeout', () => {
  let { s } = setup()
  tick(s, 1250)
  assert.ok(s.last)
  assert.ok(s.r < 13)
  tick(s, 1800)
  assert.equal(s.end, 'Hiders win!')
})
test('Local movement matches authoritative movement and acknowledges input', () => {
  const { s, b } = setup()
  const local = { ...b, n: b.n.clone(), f: b.f.clone() }
  for (let seq = 1; seq <= 60; seq++) {
    const a = { seq, y: 1, turn: 0.013, jump: seq === 4, dash: seq === 15 }
    movePlayer(s, local, a, 1 / 60, true)
    step(s, { b: a }, 1 / 60)
    assert.equal(b.ack, seq)
    assert.ok(local.n.distanceTo(b.n) < 1e-8)
    assert.equal(local.jump, b.jump)
    assert.equal(local.dash, b.dash)
  }
})

import { pack, unpack, Timeline } from './realtime.js'
test('Movement packets encode absolute heading, poses and acknowledgements', () => {
  let { s, a } = setup()
  a.ack = 64
  const wire = pack('12-34', 1, { motion: s })
  const decoded = unpack(wire)
  assert.equal(decoded.from, '12-34')
  assert.equal(decoded.data.motion.players[0].ack, 64)
  assert.equal(decoded.data.motion.players[0].n.y, 1)
  const input = { seq: 19, x: 0.5, y: -1, heading: 2 }
  assert.deepEqual(unpack(pack('12-34', 2, { input })).data.input, input)
  assert.equal(unpack(new ArrayBuffer(3)), undefined)
})
test('Interpolation renders the 90ms history between snapshots', () => {
  let { s, a } = setup(),
    timeline = new Timeline()
  timeline.record(s, 0)
  s.time = 0.1
  a.n.set(1, 0, 0)
  timeline.record(s, 100)
  const mid = timeline.sample(a, 140)
  assert.ok(Math.abs(mid.n.x - Math.SQRT1_2) < 0.0001)
  assert.equal(a.n.x, 1)
})
test('Lag compensation checks the earlier pose but respects the rewind cap', () => {
  for (const [rewind, caught] of [
    [0, false],
    [0.15, true],
  ]) {
    let { s, b } = setup()
    step(s, { a: { hit: true, rewind } }, 0.05)
    tick(s, 6)
    b.n.set(1, 0, 0)
    tick(s, 4)
    assert.equal(b.ghost, caught)
  }
})

import { arc, cannon } from './game.js'
test('Cannon follows the surface, breaks a disguise, boosts and captures on the next shot', () => {
  const { s, a, b } = setup()
  b.n = arc(a.n, a.f, 7, s.r)
  b.k = 0
  step(s, { a: { hit: true } }, 1 / 60)
  assert.equal(a.energy, 2)
  assert.equal(s.shots.length, 1)
  tick(s, 6)
  assert.equal(b.k, 0)
  tick(s, 4)
  assert.equal(b.k, -1)
  assert.ok(b.stun > 0 && a.boost > 0)
  assert.ok(!b.ghost)
  tick(s, 3)
  step(s, { a: { hit: true } }, 1 / 60)
  tick(s, 10)
  assert.ok(b.ghost)
  assert.equal(a.energy, 1)
  tick(s, 60)
  assert.equal(a.energy, 2)
})
test('Closer cover absorbs the shot. Acorns expire at nine meters', () => {
  const { s, a, b } = setup()
  b.n = arc(a.n, a.f, 7, s.r)
  s.items.push({ id: 1, k: 0, n: arc(a.n, a.f, 4, s.r) })
  step(s, { a: { hit: true } }, 0.05)
  tick(s, 15)
  assert.equal(s.items.length, 0)
  assert.equal(b.ghost, false)
  b.n = arc(a.n, a.f, cannon.range + 2, s.r)
  step(s, { a: { hit: true } }, 0.05)
  tick(s, 12)
  assert.equal(b.ghost, false)
  assert.ok(s.fx.some((e) => e.type === 'Bounce'))
})
test('Empty cannon still allows a close Bonker catch', () => {
  const { s, a, b } = setup()
  a.energy = 0
  a.regen = 4
  b.k = 1
  step(s, { a: { hit: true } }, 0.05)
  tick(s, 9)
  assert.ok(b.ghost)
})
test('Room sizes set map, countdown, seeker team and friendly fire', () => {
  for (let count = 2; count <= 8; count++) {
    const players = Array.from({ length: count }, (_, i) =>
      makePlayer(String(i), 'Bot'),
    )
    const s = round(players, '0', 'original')
    assert.equal(
      s.items.length - 10,
      count === 2 ? 28 : count <= 4 ? 45 : count <= 6 ? 65 : 84,
    )
    assert.equal(s.limit, count === 2 ? 90 : count <= 4 ? 120 : 150)
    const team = players.filter((p) => p.seeking)
    assert.equal(team.length, count >= 7 ? 2 : 1)
    if (team.length === 2) {
      s.time = 0
      s.items = []
      team[1].n = arc(team[0].n, team[0].f, 5, s.r)
      step(s, { 0: { hit: true } }, 0.05)
      tick(s, 12)
      assert.equal(team[1].ghost, false)
    }
  }
})

test('Default room prop counts match the tuned preset', () => {
  const counts = [50, 40, 33, 38, 31, 90, 84]
  counts.forEach((count, j) => {
    const players = Array.from({ length: j + 2 }, (_, i) =>
      makePlayer(String(i), 'Bot'),
    )
    const s = round(players)
    assert.equal(s.items.filter((o) => o.k < 5).length, count)
  })
})

import { PerspectiveCamera } from 'three'
import { axes, approach, FollowCamera, stickAxes, tangent } from './movement.js'
test('Directional control has a dead zone, caps diagonals and eases to rest', () => {
  assert.deepEqual(stickAxes(4, 4), [0, 0])
  const diagonal = axes({ ArrowRight: true, KeyD: true, KeyW: true }, [0, 0])
  assert.ok(Math.abs(Math.hypot(...diagonal) - 1) < 1e-8)
  let velocity = approach([0, 0], diagonal)
  assert.ok(Math.hypot(...velocity) < 0.25)
  for (let i = 0; i < 6; i++) velocity = approach(velocity, diagonal)
  assert.deepEqual(velocity, diagonal)
  for (let i = 0; i < 4; i++) velocity = approach(velocity, [0, 0])
  assert.deepEqual(velocity, [0, 0])
})
test('Dash keeps the requested direction despite a changed input or facing', () => {
  const { s, b } = setup()
  b.f.projectOnPlane(b.n).normalize()
  const right = tangent(b, Math.PI / 2)
  for (let i = 0; i < 15; i++)
    step(
      s,
      {
        b: { dash: !i, dashHeading: Math.PI / 2, heading: -Math.PI / 2, x: -1 },
      },
      1 / 60,
    )
  assert.ok(b.n.dot(right) > 0.19)
})
test('Camera stays continuous over poles, full orbits, reversals, jumps and dashes', () => {
  for (const globe of [true, false])
    for (const reduced of [true, false]) {
      const { s, a } = setup()
      a.seeking = false
      const camera = new PerspectiveCamera(62, 1, 0.1, 200),
        follow = new FollowCamera()
      const dt = 1 / 60
      let maxAngle = 0,
        maxRoll = 0
      follow.update(camera, a, s.r, globe, reduced, dt)
      for (let i = 0; i < 3400; i++) {
        const q = camera.quaternion.clone()
        const axis = i < 1500 ? { y: 1 } : i < 3000 ? { x: 1 } : { x: -1 }
        if (i === 1450) s.r = 11.1
        if (i === 2300) s.r = 9.2
        if (i === 3010) a.dash = 0
        movePlayer(
          s,
          a,
          {
            ...axis,
            heading: i % 2 ? Math.PI : 0,
            dash: i === 3010,
            jump: i % 140 === 0,
          },
          dt,
          true,
        )
        follow.update(camera, a, s.r, globe, reduced, dt)
        maxAngle = Math.max(maxAngle, q.angleTo(camera.quaternion))
        maxRoll = Math.max(
          maxRoll,
          Math.abs(q.invert().multiply(camera.quaternion).z) * 2,
        )
        assert.ok(Math.abs(a.f.dot(a.n)) < 1e-8)
      }
      console.log({
        globe,
        reduced,
        maxDegreesPerFrame: (maxAngle * 180) / Math.PI,
        maxRollDegrees: (maxRoll * 180) / Math.PI,
      })
      assert.ok(maxAngle < (reduced ? 0.013 : 0.023))
    }
})

import { match, admit, substitute, progress, awards, cast } from './squad.js'
test('One human gets a populated room, an AI seeker, then a turn to seek', () => {
  const first = match({ a: 'A' })
  assert.equal(first.players.length, 6)
  assert.equal(first.players.filter((p) => p.bot).length, 5)
  assert.equal(new Set(first.players.map((p) => p.name)).size, 6)
  assert.equal(first.time, -18)
  assert.ok(first.players.find((p) => p.seeking).bot)
  const second = match({ a: 'A' }, {}, first)
  assert.equal(second.seeker, 'a')
  assert.equal(second.number, 2)
})
test('Mid-round arrivals and departures preserve the seat and match clock', () => {
  const state = match({ a: 'A' })
  state.time = 17
  const bot = state.players.find((p) => p.bot && !p.seeking)
  bot.score = 200
  const position = bot.n.clone()
  const guest = admit(state, 'b', 'Guest', 1)
  assert.equal(guest.score, 0)
  assert.equal(guest.skin, 1)
  assert.equal(guest.n.distanceTo(position), 0)
  guest.ghost = true
  const replacement = substitute(state, 'b')
  assert.ok(replacement.bot && replacement.ghost)
  assert.ok(cast[replacement.persona])
  assert.equal(state.time, 17)
  assert.equal(state.players.length, 6)
  assert.equal(state.players.filter((p) => p.seeking).length, 1)
})
test('Seven seats have two seekers and no human takes two turns before all have one', () => {
  const members = { a: 'A', b: 'B', c: 'C' }
  let s
  const turns = []
  for (let j = 0; j < 3; j++) {
    s = match(members, {}, s, { size: 7 })
    assert.equal(s.players.filter((p) => p.seeking).length, 2)
    turns.push(s.seeker)
  }
  assert.equal(new Set(turns).size, 3)
})
test('XP, achievements, survival and awards come from completed rounds', () => {
  const s = match({ a: 'A' })
  const player = s.players[0]
  const profile = {
    rounds: 0,
    xp: 0,
    wins: 0,
    streak: 0,
    best: 0,
    catches: 0,
    badges: [],
  }
  s.end = 'Hiders win!'
  player.score = 100
  for (let i = 0; i < 3; i++) progress(profile, s, player)
  assert.equal(profile.wins, 3)
  assert.ok(profile.xp >= 200)
  assert.ok(profile.badges.includes('Untouchable'))
  assert.ok(awards(s).some(([title]) => title === 'Master of Disguise'))
  player.ghost = true
  progress(profile, s, player)
  assert.equal(profile.streak, 0)
  assert.equal(profile.best, 3)
})
test('Ghost bots use distractions and frozen seekers wait for hiding to finish', () => {
  const s = match({ a: 'A' })
  const seeker = s.players.find((p) => p.seeking)
  const n = seeker.n.clone()
  step(s, {}, 1 / 60)
  assert.equal(n.distanceTo(seeker.n), 0)
  s.time = 2
  const ghost = s.players.find((p) => p.bot && !p.seeking)
  ghost.ghost = true
  ghost.n.copy(seeker.n)
  tick(s, 6)
  assert.ok(ghost.pranks > 0)
})

import { extras, reactionFor } from './personality.js'
test('Close calls and holding a disguise reward once and stay team only', () => {
  const { a, b, c, s } = setup()
  b.k = 2
  tick(s, 2)
  assert.equal(reactionFor(a, b, s.time), '')
  assert.equal(reactionFor(c, b, s.time), '😅')
  tick(s, 102)
  assert.equal(extras(b), 5)
  a.n.set(1, 0, 0)
  tick(s, 1)
  assert.equal(extras(b), 10)
  assert.equal(b.score, 0)
  a.n.set(0, 1, 0)
  tick(s, 1)
  a.n.set(1, 0, 0)
  tick(s, 1)
  assert.equal(extras(b), 10)
})
test('Manual reactions are public, rate limited and carry no power', () => {
  const { a, b, s } = setup()
  b.k = 2
  step(s, { b: { taunt: true, emote: 2 } }, 0.05)
  step(s, { b: { taunt: true, emote: 1 } }, 0.05)
  assert.equal(reactionFor(a, b, s.time), '❤️')
  assert.equal(extras(b), 5)
  assert.equal(b.stats.trolls, 1)
  assert.equal(b.k, 2)
  tick(s, 62)
  assert.equal(reactionFor(a, b, s.time), '')
  step(s, { b: { taunt: true, emote: 1 } }, 0.05)
  assert.equal(reactionFor(a, b, s.time), '😜')
  assert.equal(extras(b), 5)
})
test('New players inherit the seat without its prior reactions or XP', () => {
  const s = match({ a: 'A' })
  for (const bot of s.players.filter((p) => p.bot)) {
    bot.stats.feats.example = true
    bot.stats.manual = ['❤️', 3]
  }
  const joined = admit(s, 'b', 'B')
  assert.equal(extras(joined), 0)
  assert.equal(reactionFor(joined, joined, 0), '')
})

import { ballot, winner } from './social.js'
import { worlds } from './maps.js'
test('All six planets can be selected and human votes outrank AI', () => {
  assert.equal(worlds.length, 6)
  for (let i = 0; i < worlds.length; i++) {
    const s = match({ a: 'Host' }, {}, null, {
      mapChoice: 'cycle',
      votedMap: i,
    })
    assert.equal(s.map, i)
    ballot(s)
    assert.equal(new Set(s.choices).size, 3)
    assert.ok(!s.choices.includes(i))
    for (const p of s.players)
      s.votes[p.id] = p.bot ? s.choices[0] : s.choices[2]
    assert.equal(winner(s), s.choices[2])
    s.mapChoice = String(i)
    assert.equal(winner(s), undefined)
  }
})
test('Trampolines and metro entrances require jumping and work in prediction', () => {
  for (const map of [3, 4]) {
    for (const predict of [false, true]) {
      const s = match({ a: 'Host' }, {}, null, { mapChoice: String(map) })
      s.time = 1
      const p = s.players[0],
        pad = s.items.find((o) => o.k === 7)
      p.n.copy(pad.n)
      p.f.set(0, 1, 0)
      movePlayer(s, p, {}, 1 / 60, predict)
      assert.equal(p.n.dot(pad.n), 1)
      movePlayer(s, p, { jump: true }, 1 / 60, predict)
      if (map === 3) assert.ok(p.vy > 9)
      else assert.equal(p.n.dot(pad.n), -1)
    }
  }
})
