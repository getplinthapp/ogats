import { faces, levels, labels } from './personality.js'
import { profile } from './profile.js'
const panel = document.querySelector('#wheel')
let selected = -1
export function closeWheel() {
  panel.hidden = true
  selected = -1
}
export function openWheel(send) {
  if (!panel.hidden) return closeWheel()
  const level = 1 + Math.floor(profile.xp / 100)
  panel.hidden = false
  panel.replaceChildren()
  const cancel = document.createElement('button')
  cancel.textContent = 'Cancel'
  cancel.onclick = closeWheel
  panel.append(cancel)
  const note = document.createElement('span')
  note.textContent = 'Everyone can see this!'
  panel.append(note)
  faces.forEach((face, i) => {
    const b = document.createElement('button')
    const angle = (i * Math.PI * 2) / faces.length
    b.style.left = 50 + 39 * Math.sin(angle) + '%'
    b.style.top = 50 - 39 * Math.cos(angle) + '%'
    b.textContent = face
    b.disabled = level < levels[i]
    b.title = b.disabled ? 'Unlock at level ' + levels[i] : labels[i]
    b.setAttribute('aria-label', labels[i])
    if (b.disabled) b.dataset.lock = 'Lv ' + levels[i]
    b.onpointerenter = () => {
      selected = b.disabled ? -1 : i
      note.textContent = b.title
    }
    b.onpointerleave = () => {
      selected = -1
      note.textContent = 'Everyone can see this!'
    }
    b.onclick = () => {
      send(i)
      closeWheel()
    }
    panel.append(b)
  })
}
export function releaseWheel(send) {
  if (!panel.hidden && selected >= 0) send(selected)
  closeWheel()
}
