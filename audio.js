import { festival } from './maps.js'
let ctx,
  master,
  music,
  fx,
  loop,
  phase = '',
  second
const clips = {}
const settings = { music: 42, effects: 82, muted: false }
try {
  Object.assign(settings, JSON.parse(localStorage.orbitMix || '{}'))
} catch {}
function mix() {
  if (!ctx) return
  const t = ctx.currentTime
  master.gain.setTargetAtTime(settings.muted ? 0 : 1, t, 0.015)
  music.gain.setTargetAtTime(settings.music / 100, t, 0.05)
  fx.gain.setTargetAtTime(settings.effects / 100, t, 0.02)
}
function save() {
  mix()
  try {
    localStorage.orbitMix = JSON.stringify(settings)
  } catch {}
}
export function mixer(panel) {
  for (const key of ['music', 'effects']) {
    const label = document.createElement('label')
    label.className = 'mix'
    label.textContent = key === 'music' ? 'Music' : 'Effects'
    const input = document.createElement('input')
    input.type = 'range'
    input.value = settings[key]
    input.oninput = () => {
      settings[key] = +input.value
      save()
    }
    label.append(input)
    panel.prepend(label)
  }
}
function bus(parent) {
  const g = ctx.createGain()
  g.connect(parent)
  return g
}
function unlock() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    master = bus(ctx.destination)
    fx = bus(master)
    music = bus(master)
    mix()
    for (const name of ['bonk', 'fire']) {
      fetch(new URL('audio/' + name + '.wav', document.baseURI))
        .then((r) => r.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => (clips[name] = buffer))
        .catch(() => console.warn('Unavailable audio', name))
    }
  }
  if (ctx.state === 'suspended') ctx.resume()
}
export function setupSound(button, icon) {
  const update = () => {
    button.innerHTML = icon(settings.muted ? 'mute' : 'sound')
    button.setAttribute('aria-pressed', String(settings.muted))
  }
  update()
  button.onclick = () => {
    settings.muted = !settings.muted
    save()
    update()
  }
  addEventListener('keydown', unlock)
  addEventListener('pointerdown', (e) => {
    unlock()
    if (e.target.closest('button')) chirp(520, 760, 0.075, 0.09)
  })
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.hidden) ctx.suspend()
    else ctx.resume()
  })
}
function chirp(from, to, duration, level, pan = 0, delay = 0, clip) {
  if (!ctx || settings.muted) return
  const t = ctx.currentTime + delay
  const stereo = ctx.createStereoPanner()
  stereo.pan.value = pan
  stereo.connect(fx)
  const amp = bus(stereo)
  amp.gain.value = level
  if (clip && clips[clip]) {
    const sample = ctx.createBufferSource()
    sample.buffer = clips[clip]
    sample.playbackRate.value =
      [1, 0.79, 1.33, 1.55, 1.17, 0.67][mapId] * (0.96 + Math.random() * 0.08)
    sample.connect(amp)
    sample.start(t)
    return
  }
  const o = ctx.createOscillator()
  o.frequency.setValueAtTime(from, t)
  o.frequency.exponentialRampToValueAtTime(to, t + duration)
  amp.gain.setValueAtTime(0, t)
  amp.gain.linearRampToValueAtTime(level, t + 0.006)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  o.connect(amp)
  o.start(t)
  o.stop(t + duration)
}
const cues = {
  'Bonk!': [160, 54, 0.25, 0.95, 'bonk'],
  Fire: [330, 60, 0.16, 0.8, 'fire'],
  Wind: [140, 920, 0.34, 0.13],
  Bounce: [440, 105, 0.18, 0.15],
  Star: [900, 1800, 0.28, 0.16],
  Pulse: [155, 58, 0.8, 0.24],
  'Hey!': [520, 1250, 0.32, 0.15],
  Reveal: [1250, 270, 0.32, 0.18],
  'Caught!': [720, 80, 0.52, 0.24],
  Meteor: [300, 48, 0.4, 0.15],
  Rustle: [185, 140, 0.1, 0.045],
}
const voices = {
  '😂': [540, 780, 0.12, 0.15],
  '😜': [670, 1330, 0.23, 0.12],
  '❤️': [880, 440, 0.22, 0.14],
  '👻': [310, 720, 0.5, 0.14],
  '🤫': [1550, 370, 0.32, 0.055],
  '😡': [168, 65, 0.36, 0.2],
  '😎': [1020, 1620, 0.13, 0.105],
  '💩': [132, 42, 0.15, 0.22],
  '🥳': [480, 1440, 0.32, 0.15],
  '🦄': [1770, 980, 0.28, 0.13],
}
export function nearby(e, me, r) {
  const cue =
    e.type === 'Hey!' && Object.hasOwn(voices, e.face)
      ? voices[e.face]
      : cues[e.type]
  if (!cue) return
  const d = e.n.distanceTo(me.n) * r
  if (d >= 9) return
  const pan = Math.max(
    -0.88,
    Math.min(0.88, (e.n.dot(me.f.clone().cross(me.n)) * r) / 5),
  )
  const [a, b, t, g, sample] = cue
  chirp(a, b, t, g * (1 - d / 9), pan, 0, sample)
  if (e.face === '😂' || e.face === '❤️')
    chirp(a, b, t, g * 0.8 * (1 - d / 9), pan, 0.135)
  if (mapId && e.type === 'Fire')
    chirp(
      180 + mapId * 128,
      mapId === 5 ? 1280 : 80,
      0.24,
      0.14 * (1 - d / 9),
      pan,
    )
  if (e.type === 'Star') chirp(1350, 2100, 0.25, 0.1 * (1 - d / 9), pan, 0.09)
}
let track,
  mapId = 0
export function soundtrack(s, dark) {
  if (ctx && track !== s.map) {
    track = s.map
    mapId = s.map
    loop?.stop()
    loop = null
    delete clips.hunt
    const token = track
    const name = track ? 'map' + track : 'hunt'
    fetch(new URL('audio/' + name + '.wav', document.baseURI))
      .then((r) => r.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => {
        if (token === track) clips.hunt = buffer
      })
      .catch(() => console.warn('Unavailable music', name))
  }
  if (!ctx) return
  const left = Math.ceil(s.limit - s.time)
  const special = festival(s.time)
  const mode = s.end
    ? 'end'
    : s.time < 0
      ? 'hide'
      : special
        ? 'event'
        : left <= 20
          ? 'rush'
          : dark
            ? 'night'
            : 'hunt'
  if (!loop && clips.hunt) {
    loop = ctx.createBufferSource()
    loop.buffer = clips.hunt
    loop.loop = true
    loop.volume = bus(music)
    loop.volume.gain.value = 0
    loop.connect(loop.volume)
    loop.start()
    phase = ''
  }
  if (mode !== phase) {
    if (mode === 'event') chirp(210, 920, 0.52, 0.13)
    if (phase === 'event' && mapId === 5) chirp(510, 1440, 0.51, 0.17)
    if (mode === 'end') chirp(240, 1150, 0.7, 0.19)
    if (loop) {
      const [speed, volume] = {
        event: mapId === 5 ? [0.78, 0.23] : [1.08, 0.81],
        hide: [0.88, 0.39],
        hunt: [1, 0.72],
        rush: [1.12, 0.86],
        night: [0.94, 0.54],
        end: [1, 0],
      }[mode]
      loop.volume.gain.setTargetAtTime(volume, ctx.currentTime, 0.24)
      loop.playbackRate.setTargetAtTime(speed, ctx.currentTime, 0.38)
    }
    phase = mode
  }
  const sec = s.time < 0 ? Math.ceil(-s.time) : left
  if (!s.end && second !== sec && sec > 0 && sec <= (s.time < 0 ? 3 : 5))
    chirp(725, 495, 0.14, 0.14)
  second = sec
}
