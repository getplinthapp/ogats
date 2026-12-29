import { freshStats, extras } from './personality.js'
import { mapIndex } from './maps.js'
import { makePlayer, round } from './game.js'

export const cast = [
  ['Pip', 'Trickster', 0xff7550, 'ears'],
  ['Bruno', 'Cautious', 0xad764d, 'cap'],
  ['Mochi', 'Nervous', 0xff96c2, 'ears'],
  ['Kiwi', 'Dodger', 0x59be70, 'sprout'],
  ['Luna', 'Collector', 0xa284ff, 'crown'],
  ['Bamboo', 'Clumsy', 0xeeeeff, 'cap'],
  ['Scout', 'Tracker', 0x4cbfdc, 'sprout'],
]
export const styles = [
  ['Tangerine', 0xff862b, '', 1],
  ['Mint', 0x38dab1, '', 2],
  ['Berry', 0xe996e3, 'ears', 3],
  ['Captain', 0x669cff, 'cap', 4],
  ['Sapling', 0xa1d351, 'sprout', 5],
  ['Royal', 0xffb426, 'crown', 7],
  ['Moonberry', 0x886aff, 'sprout', 6],
  ['Polar Pop', 0x5be2eb, 'crown', 8],
]
export function outfit(p) {
  const look = styles[p.skin] || styles[0]
  const bot = p.bot && cast[p.persona]
  return bot ? [bot[2], bot[3]] : [look[1], look[2]]
}
export function botSeat(players, offset = 0) {
  const used = new Set(players.filter((p) => p.bot).map((p) => p.persona))
  let persona = offset % cast.length
  while (used.has(persona)) persona = (persona + 1) % cast.length
  return { ...makePlayer('ai' + persona, cast[persona][0], true), persona }
}
export function match(members, skins = {}, previous = null, options = {}) {
  const number = (previous?.number || 0) + 1
  const players = Object.entries(members).map(([id, name]) => ({
    ...makePlayer(id, name),
    skin: skins[id] || 0,
  }))
  const capacity = Math.max(
    players.length,
    options.size ?? previous?.capacity ?? 6,
  )
  while (players.length < capacity) players.push(botSeat(players, number - 1))
  const humans = players.filter((p) => !p.bot)
  const bots = players.filter((p) => p.bot)
  const rotation = (previous?.rotation || []).filter((k) => members[k])
  for (const p of humans) if (!rotation.includes(p.id)) rotation.push(p.id)
  const botTurn =
    bots.length &&
    ((humans.length === 1 && number % 2 === 1) ||
      (humans.length > 1 && number % (humans.length + 1) === 0))
  const first = botTurn ? bots[(number - 1) % bots.length].id : rotation[0]
  if (!botTurn) rotation.push(rotation.shift())
  const mapChoice = options.mapChoice ?? previous?.mapChoice ?? 'cycle'
  const s = round(
    players,
    first,
    options.preset || previous?.preset,
    options.votedMap ?? mapIndex(mapChoice, previous?.map),
  )
  s.mapChoice = mapChoice
  if (capacity >= 7) {
    const second = bots.find((p) => p.id !== first)?.id || rotation[0]
    for (const p of players) {
      p.seeking = p.id === first || p.id === second
      if (p.seeking) p.k = -1
    }
    if (members[second]) rotation.push(rotation.shift())
  }
  return Object.assign(s, {
    number,
    rotation,
    capacity,
    difficulty: options.difficulty || previous?.difficulty || 'normal',
  })
}
// Preserve the seat's current role and position, but never inherit another player's rewards.
function replace(s, seat, newcomer) {
  for (const shot of s.shots)
    if (shot.owner === seat.id) shot.owner = newcomer.id
  if (s.seeker === seat.id) s.seeker = newcomer.id
  const replacement = {
    ...seat,
    id: newcomer.id,
    name: newcomer.name,
    bot: newcomer.bot,
    persona: newcomer.persona,
    skin: newcomer.skin || 0,
    score: 0,
    ack: 0,
    progress: 0,
    bonus: false,
    used: [],
    catches: 0,
    pranks: 0,
    stars: 0,
    stats: freshStats(),
    talk: 0,
    joined: s.time,
  }
  s.players[s.players.indexOf(seat)] = replacement
  return replacement
}
export function admit(s, id, name, skin) {
  const bots = s.players.filter((p) => p.bot)
  const seat =
    bots.find((p) => !p.ghost && !p.seeking) ||
    bots.find((p) => !p.ghost) ||
    bots[0]
  if (!seat) return false
  return replace(s, seat, { id, name, bot: false, skin })
}
export function substitute(s, id) {
  const p = s.players.find((p) => p.id === id)
  if (!p) return
  return replace(s, p, botSeat(s.players))
}
export function awards(s) {
  const prizes = []
  for (const [title, key] of [
    ['Bonk Boss', 'catches'],
    ['Chaos Agent', 'pranks'],
    ['Star Collector', 'stars'],
  ]) {
    const top = s.players.reduce((a, b) => (b[key] > a[key] ? b : a))
    if (top[key]) prizes.push([title, top])
  }
  for (const [title, key] of [
    ['🥷 Invisible Legend', 'bestHide'],
    ['🌳 Tree Abuser', 'whiffs'],
    ['🤡 Professional Troll', 'trolls'],
    ['🏃 Escape Artist', 'escapes'],
    ['🐔 Scaredy Cat', 'flee'],
  ]) {
    const top = s.players.reduce((a, b) =>
      (b.stats?.[key] || 0) > (a.stats?.[key] || 0) ? b : a,
    )
    if (top.stats?.[key]) prizes.push([title, top])
  }
  const first = s.players
    .filter((p) => p.stats?.caught != null)
    .sort((a, b) => a.stats.caught - b.stats.caught)[0]
  if (first) prizes.push(['💀 First Casualty', first])
  const best = s.players
    .filter((p) => p.stats?.hits)
    .sort(
      (a, b) => b.stats.hits / b.stats.shots - a.stats.hits / a.stats.shots,
    )[0]
  if (best) prizes.push(['🎯 Sharpshooter', best])
  const survivor = s.players.find((p) => !p.seeking && !p.ghost)
  if (survivor) prizes.push(['Master of Disguise', survivor])
  return prizes
}
export function progress(profile, s, p) {
  const win = p.seeking ? s.end === 'Seeker wins!' : s.end === 'Hiders win!'
  const survived = !p.seeking && !p.ghost
  const gain =
    20 +
    extras(p) +
    Math.min(60, Math.floor(p.score / 5)) +
    (win ? 30 : 0) +
    (p.bonus ? 10 : 0)
  profile.rounds++
  profile.wins += Number(win)
  profile.xp += gain
  if (!p.seeking) profile.streak = survived ? profile.streak + 1 : 0
  profile.best = Math.max(profile.best, profile.streak)
  profile.catches += p.catches || 0
  const badges = new Set(profile.badges)
  if (win) badges.add('First victory')
  if (profile.streak >= 3) badges.add('Untouchable')
  if (p.catches >= 2) badges.add('Double catch')
  if (p.bonus) badges.add('Secret mission')
  if (p.pranks >= 3) badges.add('Poltergeist')
  for (const [title, player] of awards(s)) if (player === p) badges.add(title)
  profile.badges = [...badges]
  return gain
}
