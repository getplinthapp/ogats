// Shared, finite vocabulary. Manual messages contain only an index.
export const faces = [
  '😂',
  '😜',
  '❤️',
  '👻',
  '🤫',
  '😡',
  '😎',
  '💩',
  '🥳',
  '🦄',
]
export const labels = [
  'Laugh',
  'Tease',
  'Love',
  'Boo',
  'Quiet',
  'Angry',
  'Cool',
  'Prank',
  'Party',
  'Unicorn',
]
export const levels = [1, 1, 1, 1, 1, 1, 1, 1, 2, 4]
const personalities = ['😜', '🤫', '😱', '😎', '🤩', '🙃', '🧐']
export const freshStats = () => ({
  feats: {},
  bestHide: 0,
  whiffs: 0,
  trolls: 0,
  escapes: 0,
  shots: 0,
  hits: 0,
})
export function react(s, p, face) {
  if (p.bot && face === '😅') face = personalities[p.persona] || face
  p.stats.mood = [face, s.time + 1.65]
}
export function reward(s, p, title, face) {
  const a = p.stats
  if (a.feats[title]) return
  a.feats[title] = true
  a.notice = [title, s.time + 2]
  react(s, p, face)
}
export const extras = (p) => 5 * Object.keys(p.stats?.feats || {}).length
export function tension(s, p, d, alone) {
  const a = p.stats
  if (s.time < 0 || p.ghost || p.seeking) return
  if (alone && !a.last) {
    a.last = true
    react(s, p, '😰')
  }
  if (p.k >= 0) {
    a.since ??= s.time
    a.bestHide = Math.max(a.bestHide, s.time - a.since)
    if (d < 2.3 && a.near == null) {
      a.near = s.time
      react(s, p, '😅')
    }
    if (d < 4) {
      a.hold ??= s.time
      if (s.time - a.hold >= 5) reward(s, p, 'Nerves of steel', '🧊')
    } else {
      if (a.near != null) reward(s, p, 'Close call', '😮‍💨')
      delete a.near
      delete a.hold
    }
  } else {
    delete a.near
    delete a.since
    delete a.hold
  }
  if (a.reveal != null) {
    if (s.time - a.reveal > 10) delete a.reveal
    else if (d > 6 && s.time - a.reveal > 2) {
      delete a.reveal
      a.escapes++
      reward(s, p, 'Escape artist', '😎')
    }
  }
  if (d < 5 && !p.still) a.flee = (a.flee || 0) + 1
  if (
    !a.wave &&
    s.players.some(
      (q) => q !== p && !q.ghost && !q.seeking && p.n.distanceTo(q.n) * s.r < 2,
    )
  ) {
    a.wave = true
    react(s, p, '👋')
  }
}
export function reactionFor(viewer, p, time) {
  const a = p.stats
  if (a?.manual?.[1] > time) return a.manual[0]
  if (viewer.seeking && !p.seeking) return ''
  return a?.mood?.[1] > time ? a.mood[0] : ''
}
