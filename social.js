import { worlds } from './maps.js'
export const messages = [
  'Huli ka! 😂',
  'Tara!',
  'Wag dito! 🤫',
  'Takbo! 🏃',
  'Lag ako!',
  'Isa pa!',
  'Galing mo! 👏',
]
export function ballot(state) {
  const candidates = worlds.map((_, i) => i).filter((i) => i !== state.map)
  state.choices = []
  while (state.choices.length < 3)
    state.choices.push(
      candidates.splice(Math.floor(Math.random() * candidates.length), 1)[0],
    )
  state.votes = {}
  for (const p of state.players)
    if (p.bot) state.votes[p.id] = state.choices[Math.floor(Math.random() * 3)]
}
export function tally(s, m) {
  const voters = s.players.filter((p) => s.votes[p.id] === m)
  return [
    voters.filter((p) => !p.bot).length,
    voters.filter((p) => p.bot).length,
  ]
}
export function winner(s) {
  if (!s.choices || s.mapChoice !== 'cycle') return
  const ranked = s.choices
    .map((m) => [m, ...tally(s, m)])
    .sort((a, b) => b[1] - a[1] || b[2] - a[2])
  return ranked[0][0]
}
export function inviteUrl(code) {
  const u = new URL(location.href)
  if (
    import.meta.env.DEV &&
    !location.search.includes('online') &&
    __LAN_IP__ &&
    ['localhost', '127.0.0.1'].includes(u.hostname)
  )
    u.hostname = __LAN_IP__
  u.hash = code
  return u.href
}
export function qr(parent, code) {
  const details = document.createElement('details')
  details.innerHTML = '<summary>Invite by QR · ' + code + '</summary>'
  parent.append(details)
  details.ontoggle = async () => {
    if (!details.open || details.querySelector('canvas')) return
    const { default: QR } = await import('qrcode')
    const canvas = document.createElement('canvas')
    await QR.toCanvas(canvas, inviteUrl(code), { width: 174 })
    details.append(canvas)
  }
}
let friends = []
try {
  friends = JSON.parse(localStorage.ogatsRivals || '[]')
} catch {}
function save() {
  try {
    localStorage.ogatsRivals = JSON.stringify(friends)
  } catch {}
}
export function rivals(players, me) {
  for (const p of players)
    if (!p.bot && p !== me) {
      let f = friends.find((f) => f.name === p.name)
      if (!f) {
        f = { name: p.name, w: 0, l: 0, t: 0 }
        friends.push(f)
      }
      f[me.score > p.score ? 'w' : me.score === p.score ? 't' : 'l']++
    }
  save()
}
export function favorites(parent, people) {
  for (const name of people ||
    friends.filter((f) => f.star).map((f) => f.name)) {
    let f = friends.find((f) => f.name === name)
    if (!f) {
      f = { name, w: 0, l: 0, t: 0 }
      friends.push(f)
    }
    const b = document.createElement('button')
    const update = () => {
      b.textContent =
        (f.star ? '★ ' : '☆ ') +
        name +
        ' · ' +
        f.w +
        'W ' +
        f.l +
        'L ' +
        f.t +
        'T'
    }
    update()
    b.onclick = () => {
      f.star = !f.star
      save()
      update()
    }
    parent.append(b)
  }
}
