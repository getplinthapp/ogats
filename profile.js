import { extras, faces, levels } from './personality.js'
import { styles, progress, awards } from './squad.js'
const key = 'orbitCareer3'
const fresh = () => ({
  rounds: 0,
  wins: 0,
  xp: 0,
  streak: 0,
  best: 0,
  catches: 0,
  badges: [],
  skin: 0,
})
function read() {
  try {
    return { ...fresh(), ...JSON.parse(localStorage.getItem(key)) }
  } catch {
    return fresh()
  }
}
export const profile = read()
const level = () => 1 + Math.floor(profile.xp / 100)
function save() {
  localStorage.setItem(key, JSON.stringify(profile))
}
export function profileButton() {
  document.querySelector('#career').textContent = '★ Lv ' + level()
  document.querySelector('#avatar').style.background =
    '#' + styles[profile.skin][1].toString(16).padStart(6, '0')
}
export function showCareer(modal) {
  Object.assign(profile, read())
  modal(
    '<h2>My fox · Level ' +
      level() +
      '</h2><progress max="100" value="' +
      (profile.xp % 100) +
      '"></progress><small>' +
      profile.xp +
      ' XP · ' +
      (100 - (profile.xp % 100)) +
      ' to level up</small><p>' +
      profile.wins +
      ' wins in ' +
      profile.rounds +
      ' rounds · ' +
      profile.catches +
      ' catches</p><p>Survival streak ' +
      profile.streak +
      ' · Best ' +
      profile.best +
      '</p><div id="looks"></div><small id="badges"></small>',
  )
  document.querySelector('#badges').textContent =
    profile.badges.join(' · ') || 'Finish a round to earn badges.'
  const emotes = document.createElement('small')
  emotes.textContent =
    'Emotes · ' +
    faces
      .map((f, i) => (level() >= levels[i] ? f : ' Lv ' + levels[i] + ' ' + f))
      .join(' ')
  document.querySelector('#looks').after(emotes)
  styles.forEach(([name, color, hat, unlock], i) => {
    const b = document.createElement('button')
    b.disabled = level() < unlock
    b.textContent =
      (b.disabled ? 'Lv ' + unlock + ' ' : i === profile.skin ? '✓ ' : '') +
      name +
      (hat ? ' · ' + hat : '')
    b.style.borderColor = '#' + color.toString(16).padStart(6, '0')
    b.onclick = () => {
      profile.skin = i
      save()
      profileButton()
      showCareer(modal)
    }
    document.querySelector('#looks').append(b)
  })
}
export function finish(s, p) {
  Object.assign(profile, read())
  const previous = level()
  const gain = progress(profile, s, p)
  save()
  const unlocks = [
    ...styles
      .filter((x) => x[3] > previous && x[3] <= level())
      .map((x) => x[0]),
    ...faces.filter((f, i) => levels[i] > previous && levels[i] <= level()),
  ]
  const prizes = awards(s)
    .map(([title, player]) => title + ' · ' + player.name)
    .join('\n')
  return {
    prizes,
    summary:
      '+' +
      gain +
      ' XP · Level ' +
      level() +
      ' · Streak ' +
      profile.streak +
      (extras(p) ? ' · ' + extras(p) + ' XP from daring plays' : '') +
      (unlocks.length ? ' · Unlocked ' + unlocks.join(' ') : ''),
  }
}
