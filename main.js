import { setupInstall } from './install.js'
import { capture, replay, resetReplay } from './highlights.js'
import {
  winner,
  ballot,
  tally,
  inviteUrl,
  qr,
  messages,
  rivals,
  favorites,
} from './social.js'
import { themes, festival } from './maps.js'
import { district, outfitWorld, missile, atmosphere } from './art.js'
import { openWheel, closeWheel, releaseWheel } from './wheel.js'
import { reactionFor } from './personality.js'
import { match, admit, substitute, outfit, cast, styles } from './squad.js'
import { profile, finish, profileButton, showCareer } from './profile.js'
import { discover } from './matchmaking.js'
import {
  axes,
  stickAxes,
  approach,
  bearing,
  tangent,
  FollowCamera,
  LookAround,
} from './movement.js'
import { Timeline, delay } from './realtime.js'
import '@fontsource/fredoka/latin-700.css'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/fredoka/latin-500.css'
import '@fontsource/nunito/latin-800.css'
import './style.css'
import * as T from 'three'
import {
  scene,
  camera,
  planet,
  cover,
  draw,
  adapt,
  size,
  idle,
  V,
  place,
  group,
  fox,
  prop,
  shadow,
  star,
  part,
  batch,
  sun,
  ambient,
} from './art.js'
const $ = (s) => document.querySelector(s)
const icons = {
  play: 'M6 4Q6 2 8 3L21 11Q23 12 21 13L8 21Q6 22 6 20Z',
  host: 'M12 4V20M4 12H20',
  join: 'M14 4H21V20H14M3 12H16M10 6L16 12L10 18',
  sound: 'M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15M19 5Q26 12 19 19',
  mute: 'M3 9H7L12 5V19L7 15H3Z M16 9L22 15M22 9L16 15',
  full: 'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',
  edit: 'M4 20L5 15L17 3L21 7L9 19Z M14 6L18 10',
  avatar:
    'M3 5L8 8Q12 6 16 8L21 5L20 15L12 21L4 15Z M8 12V13M16 12V13M11 16H13',
}
function icon(k) {
  return (
    '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round" fill="' +
    (k === 'play' ? 'currentColor' : 'none') +
    '"><path d="' +
    icons[k] +
    '"/></svg>'
  )
}
for (let k in icons)
  if ($('#' + k)) $('#' + k).insertAdjacentHTML('afterbegin', icon(k))
let playing = false
onresize = () => size(!playing)
onresize()
function preview(t) {
  if (!playing && !dialog.open) {
    if (!reduced) idle(t / 1000)
    draw()
  }
  requestAnimationFrame(preview)
}
requestAnimationFrame(preview)
import {
  round,
  step,
  quest,
  makePlayer,
  night,
  events,
  target,
  movePlayer,
  settings,
  arc,
  cannon,
  targets,
  aimDirection,
} from './game.js'
import { connect } from './network.js'
const dialog = $('dialog'),
  article = $('article'),
  nick = $('#nickname')
import { mixer, nearby, soundtrack, setupSound } from './audio.js'
setupSound($('#sound'), icon)
$('#full').onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.()
function modal(html, locked = false) {
  if (playing) resetKeys()
  document.exitPointerLock?.()
  article.innerHTML = html
  $('#close').hidden = locked
  $('#close').style.display = locked ? 'none' : 'flex'
  if (!dialog.open) dialog.showModal()
}
setupInstall(modal)
$('#close').onclick = () => dialog.close()
const id = Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-')
let publicPlay = false,
  pool,
  resultsAt = 0,
  lowBudget = 0,
  skins = {},
  lastRoster = '',
  notice = '',
  noticeUntil = 0
const hello = () => ({ name: members[id], skin: profile.skin })
profileButton()
$('#career').onclick = () => {
  showCareer(modal)
  favorites(article)
}
function announce(text) {
  notice = text
  noticeUntil = performance.now() + 2700
}
function leaveSeat(key) {
  if (s && s.players.some((p) => p.id === key)) {
    announce(members[key] + ' left · AI took over')
    substitute(s, key)
    signature = ''
  }
  delete members[key]
  delete skins[key]
  delete inputs[key]
}
let s,
  net,
  host,
  roomCode,
  lastHost = 0,
  members = {},
  lastSeen = {},
  inputs = {},
  solo = false,
  discovery = '',
  lastInput = {},
  lastSent = 0
const mine = () => s?.players.find((p) => p.id === id),
  amHost = () => host === id
nick.value = localStorage.orbitName || ''
function username() {
  return (localStorage.orbitName = nick.value.trim() || 'Fox ' + id.slice(-3))
}
function exit() {
  net?.send({ leave: true })
  pool?.close()
  net?.close()
  location.href = location.href.split('#')[0]
  location.reload()
}
$('#help').onclick = () => {
  modal(
    '<h2>How to play</h2><p>Play Now pairs you with people and AI. Choose Practice for offline play. Hide for 15 seconds, then survive 90–150 seconds. Rooms of 7–8 have two seekers. The planet shrinks every minute. Watch for cosmic events!</p><p>While disguised, drag the planet to look around. Tap Recenter or press R to return. The joystick still moves you and breaks your disguise. Switch views with V and show network stats with G. Use arrows or WASD to move. On touch, drag from the lower left to move. Hold Fire, drag to aim and release to shoot. Toggle reduced motion with M. Jump with Space, dash with Shift and taunt with F. Hold Q and point or tap the emoji button. Manual emotes are public. Automatic hider reactions stay on your team. Earn 5 XP each for close calls, holding still disguised near a seeker for 5 seconds, escaping a reveal, dodging a shot and taunting within 4 units.</p><p>Hiders · Stand still for 2 seconds and press E to copy the nearest prop. Moving reveals you. Night leaves glowing tracks. Sunrise briefly breaks your disguise.</p><p>Seeker · Point or tap to fire your planet’s projectile. Cover blocks shots. A hit breaks a disguise and briefly stuns the hider. Hit an exposed hider to catch them. Up close your melee weapon switches in automatically and catches through disguises after a 0.4 second swing. Shots refill every 4 seconds. Stand still and hold E to sense movement.</p><p>Ghost · Shake trees, light up hiding spots or fake a trail. Use the buttons or E, click and Shift.</p><small>Stars +10 · Secret objective +50 · Catch or survive +100</small>' +
      (playing ? '<button id="quit">Leave game</button>' : ''),
  )
  mixer(article)
  if (playing) {
    const roster = document.createElement('p')
    roster.className = 'party'
    roster.textContent =
      (publicPlay ? 'Play Now' : solo ? 'Practice' : 'Room ' + roomCode) +
      ' · ' +
      s.players.map((p) => p.name + (p.bot ? ' [AI]' : '')).join(' · ')
    article.prepend(roster)
    $('#quit').onclick = exit
  }
}
$('#party').onclick = () => {
  if (!s || s.end) return
  modal(
    '<h2>' +
      worlds[s.map].title +
      '</h2><small>' +
      worlds[s.map].hint +
      ' · ' +
      themes[s.map].slice(0, 2).join(' / ') +
      '</small><p id="players"></p><small id="matchcode"></small><button id="resume">Resume</button><button id="quit">Leave game</button>',
  )
  $('#players').innerText = s.players
    .map(
      (p) =>
        p.name +
        (p.id === id ? ' (you)' : '') +
        (p.bot ? ' [AI] ' + cast[p.persona][1] : '') +
        ' · ' +
        (p.ghost ? 'Ghost' : p.seeking ? 'Seeker' : 'Hider'),
    )
    .join('\n')
  $('#matchcode').textContent =
    (publicPlay
      ? 'Public match'
      : solo
        ? 'Offline practice'
        : 'Room ' + roomCode) +
    ' · ' +
    s.difficulty +
    ' AI'
  if (!solo) {
    qr(article, roomCode)
    const friends = document.createElement('div')
    friends.className = 'social'
    article.append(friends)
    favorites(
      friends,
      s.players.filter((p) => !p.bot && p.id !== id).map((p) => p.name),
    )
  }
  $('#resume').onclick = () => dialog.close()
  $('#quit').onclick = exit
}
function startGame(state) {
  cursor = null
  pending = []
  outgoing = {}
  correction.set(0, 0, 0)
  previousCount = 0
  signature = ''
  timeline.frames = []
  heading = 0
  follow.reset()
  inputs = {}

  s = state
  resetReplay()
  if (amHost() && !s.choices) ballot(s)
  setWorld(s.map)
  resultsAt = 0
  lastRoster = ''
  for (const p of s.players) if (!p.bot) skins[p.id] = p.skin || 0
  playing = true
  dialog.close()
  $('#menu').hidden = true
  $('#hud').hidden = false
  announce(worlds[s.map].title + ' · ' + themes[s.map][4])
  cover.visible = false
  document.body.classList.add('playing')
  onresize()
  resetKeys()
  clearModels()
  lastRole = ''
  article.replaceChildren()
}
function practice(role, next) {
  solo = true
  host = id
  let list = [
    makePlayer(id, username()),
    ...['Pip', 'Fern', 'Mochi', 'Sky'].map((n, i) =>
      makePlayer('bot' + i, n, true),
    ),
  ]
  list[0].skin = profile.skin
  list.slice(1).forEach((p, i) => {
    p.persona = i
    p.name = cast[i][0]
  })
  const choice = $('#mapChoice')?.value ?? s?.mapChoice ?? 'cycle'
  let state = round(
    list,
    role === 'seek' ? id : 'bot0',
    'tuned',
    next ?? mapIndex(choice, s?.map),
  )
  state.mapChoice = choice
  state.difficulty = $('#difficulty')?.value || s?.difficulty || 'normal'
  if (role === 'seek') {
    state.time = -3
    let p = list[0]
    list[1].n = p.n.clone().addScaledVector(p.f, 0.163).normalize()
    list[1].k = 2
    state.items = state.items.filter((o) => o.n.distanceTo(list[1].n) > 0.14)
  }
  startGame(state)
}
import { mapIndex, worlds } from './maps.js'
import { setWorld } from './art.js'
const mapMenu =
  '<select id="mapChoice" aria-label="Planet"><option value="cycle">Rotate planets</option>' +
  worlds.map((w, i) => `<option value="${i}">${w.title}</option>`).join('') +
  '</select>'
const difficulty =
  '<select id="difficulty" aria-label="AI difficulty"><option value="easy">Relaxed AI</option><option value="normal" selected>Standard AI</option><option value="hard">Expert AI</option></select>'
function soloMenu() {
  modal(
    '<h2>Practice</h2><p>Play a round with four bots.</p>' +
      difficulty +
      mapMenu +
      '<button id="seek" class="green">Be the seeker</button><button id="hide">Be a hider</button>',
    playing,
  )
  $('#seek').onclick = () => practice('seek')
  $('#hide').onclick = () => practice('hide')
}
$('#solo').onclick = soloMenu
function lobby() {
  modal(
    '<h2>Room <span id="code"></span></h2><button id="copy">Copy invite link</button><p id="roster"></p><div class="roomOptions"><select id="capacity" aria-label="Match size"><option value="6">6 seats</option><option value="8">8 seats</option><option value="4">4 seats</option><option value="2">2 seats</option></select>' +
      difficulty +
      mapMenu +
      '</div><select id="preset" aria-label="Prop counts"><option value="tuned">Tuned prop counts</option><option value="original">Original prop counts</option></select><small id="rules"></small><small id="status"></small><label id="recruit"><input id="fill" type="checkbox">Open spare seats to Play Now</label><button class="green" id="start">Start round</button><button id="leave">Leave room</button>',
    true,
  )
  $('#code').textContent = roomCode
  qr(article, roomCode)
  $('#copy').onclick = async () => {
    let link = inviteUrl(roomCode)
    try {
      await navigator.clipboard.writeText(link)
      $('#copy').textContent = 'Copied!'
    } catch {
      prompt('Invite link', link)
    }
  }
  $('#mapChoice').onchange =
    $('#preset').onchange =
    $('#capacity').onchange =
      updateLobby
  $('#leave').onclick = exit
  $('#start').onclick = () => {
    if (amHost() && $('#fill').checked) {
      publicPlay = true
      pool = discover(
        id,
        () =>
          amHost() && s && !s.end
            ? {
                code: roomCode,
                fresh: false,
                open: s.players.some((p) => p.bot && !p.ghost),
              }
            : null,
        hello,
        receive,
        () => {},
      )
    }
    if (amHost())
      startGame(
        match(members, skins, null, {
          size: +$('#capacity').value,
          preset: $('#preset').value,
          mapChoice: $('#mapChoice').value,
          difficulty: $('#difficulty').value,
        }),
      )
  }
  updateLobby()
}
function updateLobby() {
  if (!$('#roster')) return
  const count = Object.keys(members).length
  const size = Math.max(count, +$('#capacity').value)
  const cfg = settings(size, $('#preset').value, Number($('#mapChoice').value))
  for (const key of ['#capacity', '#difficulty', '#mapChoice', '#preset'])
    $(key).disabled = !amHost()
  $('#recruit').hidden = !amHost()
  const bots = cast.slice(0, size - count).map((b) => b[0] + ' [AI]')
  $('#roster').textContent =
    Object.values(members).join(' · ') +
    ' (' +
    count +
    '/8)' +
    (host && bots.length ? '\n' + bots.join(' · ') : '')
  $('#rules').textContent =
    (size === 4 &&
    $('#preset').value === 'tuned' &&
    $('#mapChoice').value === 'cycle'
      ? '29–33'
      : cfg.props) +
    ' props · ' +
    cfg.seekers +
    ' seeker' +
    (cfg.seekers === 1 ? '' : 's') +
    ' · ' +
    cfg.limit +
    's hunt'
  $('#status').textContent = (host ? '' : 'Looking for host… ') + discovery
  $('#start').disabled = !amHost()
  $('#start').textContent = amHost() ? 'Start round' : 'Waiting for host'
}
function validSnapshot(state) {
  const point = (n) => n && [n.x, n.y, n.z].every(Number.isFinite)
  return (
    Number.isInteger(state.map) &&
    !!worlds[state.map] &&
    Array.isArray(state.players) &&
    state.players.length >= 2 &&
    state.players.length <= 8 &&
    state.players.some((p) => p?.id === id) &&
    state.players.every(
      (p) =>
        point(p?.n) &&
        point(p.f) &&
        typeof p.name === 'string' &&
        Number.isInteger(p.energy) &&
        p.energy >= 0 &&
        p.energy <= 3 &&
        (!p.bot || cast[p.persona]),
    ) &&
    Number.isFinite(state.time) &&
    Number.isFinite(state.r) &&
    state.r > 0 &&
    (!state.items ||
      (Array.isArray(state.items) &&
        state.items.length < 200 &&
        state.items.every((o) => point(o?.n)))) &&
    Array.isArray(state.shots) &&
    state.shots.every((o) => point(o?.n) && point(o.f)) &&
    Array.isArray(state.fx) &&
    state.fx.every((e) => point(e?.n))
  )
}
function revive(state) {
  for (let o of [
    ...state.players,
    ...state.items,
    ...state.fx,
    ...state.shots,
  ]) {
    o.n = V().copy(o.n)
    if (o.f) o.f = V().copy(o.f)
  }
  if (state.magnet) state.magnet = V().copy(state.magnet)
  return state
}
const lastChat = new Map()
function chat(from, index) {
  if (
    !Number.isInteger(index) ||
    !messages[index] ||
    !members[from] ||
    performance.now() - (lastChat.get(from) ?? -Infinity) < 2200
  )
    return
  lastChat.set(from, performance.now())
  announce(members[from] + ' · ' + messages[index])
  if (amHost()) net?.send({ said: index, speaker: from })
  else net?.send({ say: index })
}
$('#chat').onclick = () => {
  modal('<h2>Quick chat</h2><div class="social"></div>')
  messages.forEach((message, i) => {
    const b = document.createElement('button')
    b.textContent = message
    b.onclick = () => {
      dialog.close()
      chat(id, i)
    }
    $('.social').append(b)
  })
}
function receive(from, msg) {
  if (!msg || typeof msg !== 'object') return
  let now = performance.now()
  lastSeen[from] = now
  if (playing && amHost() && members[from]) {
    if (msg.say !== undefined) chat(from, msg.say)
    if (s.end && msg.round === s.number && s.choices?.includes(msg.vote))
      s.votes[from] = msg.vote
  }
  if (
    playing &&
    from === host &&
    members[msg.speaker] &&
    Number.isInteger(msg.said) &&
    messages[msg.said]
  )
    announce(members[msg.speaker] + ' · ' + messages[msg.said])
  if (msg.leave) {
    lastSeen[from] = -1e6
    if (host === from) lastHost = -1e6
    return
  }
  if (msg.motion && from === host && playing && !s.end) {
    let m = msg.motion
    if (
      m.players.length !== s.players.length ||
      m.time <= s.time ||
      m.time - s.time > 2
    )
      return
    lastHost = now
    msg = {
      roster: members,
      state: {
        ...s,
        time: m.time,
        fx: s.fx.filter((e) => m.time - e.t < e.d),
        players: s.players.map((p, i) => ({ ...p, ...m.players[i] })),
      },
    }
  }
  if (msg.roster && (!host || from === host)) {
    if (!msg.roster[id]) {
      if (msg.state || Object.keys(msg.roster).length >= 8)
        discovery = 'No open seat · retrying automatically'
      updateLobby()
      return
    }
    if (msg.state && !validSnapshot(msg.state)) return
    host = from
    lastHost = now
    members = msg.roster
    if (msg.preset && $('#preset')) {
      $('#mapChoice').value = msg.mapChoice || 'cycle'
      $('#preset').value = msg.preset
      $('#capacity').value = msg.capacity
      $('#difficulty').value = msg.difficulty
      skins = msg.skins || {}
    }
    if (msg.state) {
      if (!msg.state.items) {
        if (!s) return
        msg.state.items = s.items
      }
      let state = revive(msg.state)
      if (
        playing &&
        !s.end &&
        state.time < s.time &&
        s.time - state.time < 2 &&
        !state.end
      ) {
        // Keep reliable events even if an unordered movement frame got here first.
        state.time = s.time
        for (const p of state.players) {
          const old = s.players.find((q) => q.id === p.id)
          if (old && p.id !== id) {
            p.n = old.n
            p.f = old.f
          }
        }
      }
      timeline.record(state, now)
      if (!playing || s.number !== state.number || (s.end && !state.end))
        startGame(state)
      else {
        const previous = mine()
        s = state
        const p = mine()
        if (p && previous && !s.end) {
          pending = pending.filter((frame) => frame.seq > (p.ack || 0))
          for (const frame of pending) movePlayer(s, p, frame.a, frame.dt, true)
          // Blend small corrections over several frames, snap on a major desync.
          correction.add(previous.n).sub(p.n)
          if (correction.length() > 0.14) correction.set(0, 0, 0)
        }
      }
    } else updateLobby()
  }
  if (amHost()) {
    if (msg.name && !members[from] && Object.keys(members).length < 8) {
      const name = String(msg.name).slice(0, 14)
      const skin = Number.isInteger(msg.skin) && styles[msg.skin] ? msg.skin : 0
      if (!playing || (!s.end && admit(s, from, name, skin))) {
        members[from] = name
        skins[from] = skin
        signature = ''
        if (playing) announce(name + ' joined')
      }
    }
    if (msg.actions && members[from]) {
      const a = (inputs[from] ??= {})
      for (const k of ['hit', 'jump', 'dash', 'skill', 'taunt'])
        if (msg.actions[k]) a[k] = true
      if (Number.isInteger(msg.actions.emote)) a.emote = msg.actions.emote
      if (Number.isFinite(msg.actions.dashHeading))
        a.dashHeading = msg.actions.dashHeading
      if (msg.actions.aim) a.aim = msg.actions.aim
      if (a.hit)
        a.rewind = Math.min(
          0.2,
          delay + (net.stats.peers.get(from)?.rtt || 0) / 1000,
        )
      lastInput[from] = now
    }
    if (msg.input && members[from]) {
      let prev = inputs[from] || {},
        a = msg.input
      if (!Number.isFinite(a.heading)) return
      a.dashHeading = prev.dashHeading
      for (let k of ['x', 'y'])
        a[k] = Number.isFinite(a[k]) ? Math.max(-4, Math.min(4, a[k])) : 0

      for (let k of ['hit', 'skill', 'dash', 'jump', 'taunt'])
        a[k] ||= prev[k] || false
      a.rewind = prev.rewind
      a.emote = prev.emote
      a.aim = prev.aim
      inputs[from] = a
      lastInput[from] = now
    }
  }
}
function openRoom(code, create) {
  host = create ? id : null
  roomCode = code
  members = { [id]: username() }
  skins[id] = profile.skin
  discovery = import.meta.env.DEV
    ? 'Connecting to local network…'
    : 'Connecting to public signaling…'
  lobby()
  net = connect(code, id, receive, (t) => {
    discovery = t
    updateLobby()
  })
}
function randomRoom() {
  return crypto
    .getRandomValues(new Uint32Array(1))[0]
    .toString(36)
    .padStart(6, '0')
    .slice(-6)
    .toUpperCase()
}
$('#host').onclick = () => openRoom(randomRoom(), true)
$('#play').onclick = () => {
  publicPlay = true
  roomCode = randomRoom()
  host = id
  members = { [id]: username() }
  skins[id] = profile.skin
  net = connect(roomCode, id, receive, () => {})
  startGame(match(members, skins))
  pool = discover(
    id,
    () => {
      if (!amHost() || s.end) return null
      return {
        code: roomCode,
        open: s.players.some((p) => p.bot && !p.ghost),
        fresh: Object.keys(members).length === 1 && s.time < 0,
      }
    },
    hello,
    receive,
    (link, source, code, msg) => {
      if (!validSnapshot(msg.state)) {
        link.close()
        return
      }
      net.close()
      net = link
      roomCode = code
      host = source
      playing = false
      lastSent = 0
      receive(source, msg)
      announce('Matched with ' + members[source])
    },
  )
}
function join(code = '') {
  modal(
    '<h2>Join friends</h2><input id="room" placeholder="Room code" maxlength="6"><button class="green" id="go">Join room</button>',
  )
  $('#room').value = code
  $('#go').onclick = () => {
    let c = $('#room').value.trim().toUpperCase()
    if (/^[A-Z0-9]{6}$/.test(c) && c !== 'FIND03') openRoom(c, false)
    else $('#room').placeholder = 'Enter six characters'
  }
}
$('#join').onclick = () => join()
if (/^#[a-z0-9]{6}$/i.test(location.hash)) join(location.hash.slice(1))
dialog.oncancel = (e) => {
  if ($('#close').hidden) e.preventDefault()
}
const timeline = new Timeline()
let heading = 0,
  signature = ''
let lastMap = 0,
  previousCount = 0
let pending = [],
  outgoing = {},
  sequence = 1
const correction = V()
function predict(dt) {
  const a = take(),
    p = mine()
  if (!p) return

  pending.push({ seq: sequence, a, dt })
  if (pending.length > 60) pending.shift()
  movePlayer(s, p, a, dt, true)
  outgoing = {
    ...outgoing,
    ...a,

    seq: sequence,
  }
}
function sync(now) {
  if (!net || now - lastSent < (playing && !s.end ? 32 : 350)) return
  lastSent = now
  if (host && !amHost() && now - lastHost > 6500) {
    delete members[host]
    host = Object.keys(members).sort()[0]
    lastHost = now
    if (amHost()) {
      for (let k in members) lastSeen[k] = now
      signature = ''
      if (s)
        for (const p of s.players)
          if (!p.bot && !members[p.id]) substitute(s, p.id)
    }
  }
  if (amHost()) {
    for (let k in members)
      if (k !== id && now - lastSeen[k] > 6500) leaveSeat(k)
    if (!playing) {
      net.send({
        roster: members,
        state: null,
        preset: $('#preset').value,
        mapChoice: $('#mapChoice').value,
        capacity: $('#capacity').value,
        difficulty: $('#difficulty').value,
        skins,
      })
      updateLobby()
    } else {
      const key = JSON.stringify([
        s.end,
        s.end && s.votes,
        s.event,
        s.r,
        s.uid,
        s.players.map((p) => [
          p.id,
          p.energy,
          p.ghost,
          p.k,
          p.score,
          p.bonus,
          p.swing,
          p.stats?.mood,
        ]),
      ])
      const mapChanged =
        previousCount !== s.items.length ||
        (s.event === events[3] && now - lastMap >= 250) ||
        !signature
      if (mapChanged || key !== signature || now - lastMap >= 1500) {
        const include = mapChanged || now - lastMap >= 1500
        net.send({
          roster: members,
          state: include ? s : { ...s, items: null },
        })
        if (include) {
          previousCount = s.items.length
          lastMap = now
        }
        signature = key
      }
      if (!s.end) net.move({ motion: s })
    }
  } else if (playing) {
    if (s.end) {
      net.send(hello())
      return
    }
    if (!outgoing.seq) return
    net.move({ input: { ...outgoing, heading } })
    const { jump, dash, hit, skill, taunt, emote, aim, dashHeading } = outgoing
    if (jump || dash || hit || skill || taunt)
      net.send({
        actions: { jump, dash, hit, skill, taunt, emote, aim, dashHeading },
      })
    outgoing = {}
    sequence++
  } else net.send(hello())
}
let keys = {},
  stick = [0, 0],
  velocity = [0, 0],
  taps = {},
  walk = null,
  aimStick = null,
  press = null,
  cursor = null
const canvas = $('#world'),
  pad = $('#pad'),
  knob = pad.firstElementChild
function stopWalk() {
  stick = [0, 0]
  walk = null
  pad.style.left = pad.style.top = pad.style.bottom = knob.style.transform = ''
}
function emote(i) {
  taps.taunt = true
  taps.emote = i
}
const orbit = new LookAround()
let drag = null
function canPan(p) {
  return p?.k >= 0 && !p.ghost && !p.seeking && !s.end && s.time >= -15
}
function resetPan() {
  drag = null
  orbit.reset()
  canvas.classList.remove('dragging')
}
function recenter() {
  drag = null
  canvas.classList.remove('dragging')
  orbit.returning = true
}
$('#center').onclick = recenter
function resetKeys() {
  resetPan()
  closeWheel()
  keys = {}
  taps = {}
  velocity = [0, 0]
  cursor = press = aimStick = null
  stopWalk()
}
onblur = resetKeys
document.addEventListener('visibilitychange', resetKeys)
const mapping = {
  Space: 'jump',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyE: 'skill',
  KeyF: 'taunt',
  Enter: 'hit',
}
onkeydown = (e) => {
  if (!playing || dialog.open) return
  if (e.code === 'Escape') closeWheel()
  if (e.code === 'KeyR') recenter()
  if (e.code === 'KeyQ' && !e.repeat && !mine()?.talk) openWheel(emote)
  if (mapping[e.code] || e.code.startsWith('Arrow')) e.preventDefault()
  keys[e.code] = true
  if (mapping[e.code] && !e.repeat) taps[mapping[e.code]] = true
}
onkeyup = (e) => {
  keys[e.code] = false
  if (e.code === 'KeyQ') releaseWheel(emote)
}
function take() {
  const p = mine()
  const raw = axes(keys, stick)
  const moving = raw[0] || raw[1]
  const moveAngle = moving ? Math.atan2(raw[0], raw[1]) : heading
  velocity = approach(velocity, raw)
  const a = { ...taps, x: velocity[0], y: velocity[1] }
  if (a.dash) a.dashHeading = moveAngle
  const aim = p?.seeking && (a.aim || currentAim(p))
  heading = aim ? bearing(p, aim) : moveAngle
  a.heading = heading
  if (p?.seeking) {
    if (a.hit) a.aim = aim || tangent(p, heading)
    if (keys.KeyE) a.skill = true
  }
  taps = {}
  return a
}
function currentAim(p) {
  if (aimStick && aimStick.angle !== null) return tangent(p, aimStick.angle)
  return cursor && aimAt(...cursor)
}
const ray = new T.Raycaster(),
  pointer = new T.Vector2()

function aimAt(x, y) {
  const p = mine()
  if (!p?.seeking || s.time < 0) return null
  pointer.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight)
  ray.setFromCamera(pointer, camera)
  const sphere = new T.Sphere(V(), follow.radius || s.r)
  const ground = ray.ray.intersectSphere(sphere, V())
  let point = ground
  let best = ground ? ray.ray.origin.distanceTo(ground) : Infinity
  for (const o of targets(s)) {
    const g = models.get(o.id)
    if (!g) continue
    const hit = ray.intersectObject(g, true)[0]
    if (hit && hit.distance < best) {
      point = o.n
      best = hit.distance
    }
  }
  if (!point) {
    const center = p.n
      .clone()
      .multiplyScalar(s.r + 1)
      .project(camera)
    return tangent(
      p,
      Math.atan2((pointer.x - center.x) * camera.aspect, pointer.y - center.y),
    )
  }
  const d = aimDirection(p, point)
  let strongest = 0.997
  for (const o of targets(s)) {
    if (o.n.distanceTo(p.n) * s.r > 9) continue
    const f = aimDirection(p, o.n)
    if (d.dot(f) > strongest) {
      strongest = d.dot(f)
      point = o.n
    }
  }
  return aimDirection(p, point).clone()
}
function beginWalk(e, floating) {
  if (walk) return
  const box = pad.getBoundingClientRect()
  const x = floating ? e.clientX : box.left + box.width / 2,
    y = floating ? e.clientY : box.top + box.height / 2
  walk = { id: e.pointerId, x, y, floating, moved: false }
  if (floating) {
    pad.style.left = x - 56 + 'px'
    pad.style.top = y - 56 + 'px'
    pad.style.bottom = 'auto'
  }
  e.currentTarget.setPointerCapture(e.pointerId)
  updateWalk(e)
}
function updateWalk(e) {
  if (e.pointerId !== walk?.id) return
  const dx = e.clientX - walk.x,
    dy = e.clientY - walk.y
  stick = stickAxes(dx, dy)
  if (stick[0] || stick[1]) walk.moved = true
  const scale = Math.min(1, 36 / (Math.hypot(dx, dy) || 1))
  knob.style.transform = 'translate(' + dx * scale + 'px,' + dy * scale + 'px)'
}
function fire(aim) {
  if (dialog.open || !playing || s.end) return
  taps.hit = true
  if (aim) taps.aim = aim
}
function releaseWalk(e) {
  if (e.pointerId !== walk?.id) return
  if (e.type === 'pointerup' && walk.floating && !walk.moved && mine()?.seeking)
    fire(aimAt(e.clientX, e.clientY))
  stopWalk()
}
pad.onpointerdown = (e) => beginWalk(e, false)
pad.onpointermove = updateWalk
pad.onpointerup = pad.onlostpointercapture = pad.onpointercancel = releaseWalk
canvas.onpointerleave = (e) => {
  if (e.pointerType === 'mouse' && !press) cursor = null
}
canvas.onpointerdown = (e) => {
  if (!playing || dialog.open || e.button !== 0) return
  if (canPan(mine())) {
    if (drag || walk) return
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(e.pointerId)
    canvas.classList.add('dragging')
    return
  }
  if (
    e.pointerType !== 'mouse' &&
    !walk &&
    e.clientX < innerWidth * 0.5 &&
    e.clientY > innerHeight * 0.48
  ) {
    beginWalk(e, true)
    return
  }
  if (press || aimStick) return
  press = e.pointerId
  cursor = [e.clientX, e.clientY]
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = (e) => {
  if (e.pointerId === drag?.id) {
    if (!canPan(mine())) return resetPan()
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 5) return
    if (!globe) setView(true)
    drag.moved = true
    orbit.drag(dx, dy, Math.min(innerWidth, innerHeight))
    drag.x = e.clientX
    drag.y = e.clientY
    return
  }
  if (e.pointerId === walk?.id) return updateWalk(e)
  if (e.pointerId === press || (e.pointerType === 'mouse' && press === null))
    cursor = [e.clientX, e.clientY]
}
function endPan(e) {
  if (e.pointerId !== drag?.id) return false
  drag = null
  canvas.classList.remove('dragging')
  return true
}
canvas.onpointerup = (e) => {
  if (endPan(e)) return
  if (e.pointerId === walk?.id) return releaseWalk(e)
  if (e.pointerId !== press) return
  fire(aimAt(e.clientX, e.clientY))
  press = null
  if (e.pointerType !== 'mouse') cursor = null
}
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (endPan(e)) return
  releaseWalk(e)
  if (e.pointerId === press) press = cursor = null
}
function bindFire(button) {
  button.onpointerdown = (e) => {
    if (aimStick || press || e.button !== 0) return
    e.preventDefault()
    cursor = null
    aimStick = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: null }
    button.setPointerCapture(e.pointerId)
  }
  button.onpointermove = (e) => {
    if (e.pointerId !== aimStick?.id) return
    const dx = e.clientX - aimStick.x,
      dy = aimStick.y - e.clientY
    aimStick.angle = Math.hypot(dx, dy) > 8 ? Math.atan2(dx, dy) : null
  }
  button.onpointerup = (e) => {
    if (e.pointerId !== aimStick?.id) return
    fire(currentAim(mine()))
    aimStick = null
  }
  button.onpointercancel = button.onlostpointercapture = (e) => {
    if (e.pointerId === aimStick?.id) aimStick = null
  }
}
let lastRole = ''
function controls(p) {
  let role = p.ghost ? 'ghost' : p.seeking ? 'seek' : 'hide'
  if (lastRole !== role) {
    lastRole = role
    $('#actions').replaceChildren()
    let actions =
      role === 'ghost'
        ? { taunt: '😊', dash: 'Trail', skill: 'Shake', hit: 'Glow' }
        : role === 'seek'
          ? { taunt: '😊', jump: 'Jump', skill: 'Pulse', hit: 'Bonk' }
          : { taunt: '😊', jump: 'Jump', dash: 'Dash', skill: 'Blend' }
    for (let [key, name] of Object.entries(actions)) {
      let b = document.createElement('button')
      b.textContent = name
      b.id = key
      b.className = ['hit', 'skill'].includes(key) ? 'green' : ''
      b.onpointerdown = (e) => {
        e.preventDefault()
        if (key === 'hit') cursor = null
        taps[key] = true
      }
      if (key === 'taunt') {
        b.setAttribute('aria-label', 'Emotes')
        b.onpointerdown = null
        b.onclick = () => openWheel(emote)
      }
      if (key === 'hit' && role === 'seek') bindFire(b)
      $('#actions').append(b)
    }
  }
  const btn = $('#taunt')
  btn.disabled = p.talk > 0 || (p.seeking && s.time < 0)
  label('#taunt', p.talk > 0 ? Math.ceil(p.talk) + 's' : '😊')
  if (role === 'hide')
    label(
      '#skill',
      p.k >= 0
        ? 'Reveal'
        : p.still >= 2
          ? 'Blend'
          : 'Wait ' + Math.ceil(2 - p.still),
    )
  if (role === 'seek') {
    if (s.time < 0) label('#hit', 'Wait')
    label(
      '#skill',
      p.still < 0.5
        ? 'Stand still'
        : p.pulse
          ? 'Pulse ' + Math.ceil(p.pulse)
          : 'Pulse',
    )
  }
}
let models = new Map(),
  templates = new Map(),
  heard = new Set()
const waveGeo = new T.TorusGeometry(1, 0.018, 6, 64)
const wavePaint = new T.MeshBasicMaterial({ color: 0x7dffff })
const trailPaint = new T.MeshBasicMaterial({ color: 0xfff096 })
let fadedPaint
function clearModels() {
  for (let g of models.values()) scene.remove(g)
  models.clear()
  heard.clear()
}
function model(key, kind, person) {
  let g = models.get(key)
  if (g && g.name !== kind) {
    scene.remove(g)
    models.delete(key)
    g = null
  }
  if (!g) {
    g = group(scene)
    g.name = kind
    models.set(key, g)
    if (kind === 7 || String(kind).startsWith('site')) {
      const key = s.map + '/' + kind
      if (!templates.has(key))
        templates.set(
          key,
          batch(
            district(
              new T.Group(),
              kind,
              kind === 7 ? null : Number(kind.slice(4)),
            ),
          ),
        )
      g.add(templates.get(key).clone())
    } else if (typeof kind === 'number' && kind < 5) {
      const variant = s.map + '/' + kind
      if (!templates.has(variant)) {
        let a = new T.Group()
        shadow(a, kind === 2 ? 0.61 : 1)
        templates.set(variant, batch(prop(a, kind)))
      }
      g.add(templates.get(variant).clone())
    } else if (
      kind === 5 ||
      kind === 'Star' ||
      kind === 'Meteor' ||
      kind === 'Caught!'
    )
      star(g, 0.4)
    else if (kind === 'ghost') {
      part(g, 0xa8f4ff, 0, 1.3, 0, 0.51, 0.62, 0.51)
      for (let i of [-1, 0, 1]) part(g, 0xa8f4ff, i * 0.3, 0.91, 0, 0.21)
      for (let i of [-1, 1])
        part(g, 0x312453, i * 0.175, 1.4, 0.47, 0.066, 0.118, 0.066)
    } else if (s.map && (kind === 'Acorn' || kind === 'Bounce'))
      missile(g, s.map)
    else if (kind === 'Acorn' || kind === 'Bounce') {
      part(g, 0xffb733, 0, 0, 0, 0.24, 0.34, 0.24)
      part(g, 0x883918, 0, 0.2, 0, 0.275, 0.16, 0.275)
      part(g, 0x84ed49, 0.08, 0.39, 0, 0.08, 0.18, 0.065).rotation.z = -0.66
    } else if (kind === 'Pulse' || kind === 'Glow') {
      let ring = new T.Mesh(waveGeo, wavePaint)
      ring.rotation.x = Math.PI / 2
      g.add(ring)
    } else if (kind === 'Trail' || kind === 'Echo') {
      let m = part(g, 0xffe568, 0, 0.08, 0, 0.135, 0.07, 0.22)
      m.material = trailPaint
    } else if (['Leaves', 'Spores', 'Dust', 'Rustle'].includes(kind)) {
      for (let i = 0; i < 10; i++)
        part(
          g,
          s.map && kind !== 'Rustle'
            ? themes[s.map][3]
            : kind === 'Dust'
              ? 0xa5a1bc
              : kind === 'Spores'
                ? 0xffeadb
                : 0x84db37,
          Math.cos(i * 2.4),
          Math.sin(i * 5),
          Math.sin(i * 2.4),
          0.105,
          0.16,
          0.09,
        )
    } else if (kind === 'Bonk!' && s.map) {
      for (let i = 0; i < 7; i++)
        part(
          g,
          i % 3 ? themes[s.map][3] : 0xfffcea,
          Math.cos(i * 0.898),
          1 + Math.sin(i * 0.898),
          0.13,
          0.135,
          0.24,
          0.11,
        ).rotation.z = i * 0.898
    } else if (kind === 'Bonk!' || kind === 'Hey!' || kind === 'Reveal') {
      for (let i = 0; i < 5; i++) {
        let m = star(g, 0.14)
        m.position.set(Math.cos(i * 1.257), 1 + Math.sin(i * 1.257), 0)
      }
    } else {
      shadow(g, 0.66)
      let f = fox(g, person ? outfit(person)[0] : 0x72eb94, kind === 'seek')
      outfitWorld(f, s.map)
      g.userData.actor = f
      const hat = person && outfit(person)[1]
      if (hat === 'ears')
        for (const x of [-0.39, 0.39])
          part(f, 0xffbfda, x, 2.36, 0, 0.14, 0.59, 0.16)
      if (hat === 'cap') {
        part(f, 0x5154c9, 0, 2.15, 0, 0.64, 0.27, 0.6)
        part(f, 0x667aff, 0, 2.11, 0.51, 0.63, 0.07, 0.5)
      }
      if (hat === 'sprout')
        for (const x of [-1, 1])
          part(f, 0x509a34, x * 0.19, 2.44, 0, 0.14, 0.36, 0.15).rotation.z =
            -x * 0.8
      if (hat === 'crown') {
        part(f, 0xffc32d, 0, 2.2, 0, 0.52, 0.2, 0.49)
        for (const x of [-0.32, 0, 0.32])
          part(f, 0xffdb38, x, 2.4, 0.13, 0.095, 0.22, 0.09)
      }
    }
  }
  g.userData.used = true
  return g
}
function label(selector, value) {
  const el = $(selector)
  if (el.textContent !== value) el.textContent = value
}
const previewDots = group(scene)
previewDots.visible = false
const dotMaterial = new T.MeshBasicMaterial({ color: 0xffec72 })
const dots = Array.from({ length: 14 }, (_, i) => {
  const m = part(previewDots, 0xffec72, 0, 0, 0, i === 13 ? 0.15 : 0.066)
  m.material = dotMaterial
  return m
})
const follow = new FollowCamera()
let reduced =
  localStorage.orbitMotion === undefined
    ? matchMedia('(prefers-reduced-motion: reduce)').matches
    : localStorage.orbitMotion === 'true'
function showMotion() {
  $('#motion').textContent = reduced ? 'Low motion' : 'Full motion'
  $('#motion').setAttribute('aria-pressed', String(reduced))
  document.body.classList.toggle('reduced', reduced)
}
$('#motion').onclick = () => {
  reduced = !reduced
  localStorage.orbitMotion = String(reduced)
  showMotion()
}
showMotion()
let globe = true
$('#view').onclick = () => {
  resetPan()
  setView(!globe)
}
function setView(value) {
  globe = value
  cursor = null
  $('#view').textContent = globe ? 'Close view' : 'Planet view'
}
$('#stats').onclick = () => ($('#meter').hidden = !$('#meter').hidden)
addEventListener('keydown', (e) => {
  if (!playing || dialog.open || e.repeat) return
  if (e.code === 'KeyV') $('#view').click()
  if (e.code === 'KeyM') $('#motion').click()
  if (e.code === 'KeyG') $('#stats').click()
})
function marker(el, o, height) {
  el.hidden = !o
  if (!o) return
  const v = o.n
    .clone()
    .multiplyScalar(follow.radius + height + (o.jump || 0))
    .project(camera)
  el.style.left = (1 + v.x) * 50 + '%'
  el.style.top = (1 - v.y) * 50 + '%'
}
// Local-only ground halo, independent of player meshes and aim raycasts.
const halo = (() => {
  const texture = document.createElement('canvas')
  texture.width = texture.height = 128
  const ctx = texture.getContext('2d')
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [at, c] of [
    [0, '#33fff533'],
    [0.44, '#36ffe888'],
    [0.55, '#00c7ae'],
    [0.59, '#ffffdf'],
    [0.64, '#ffffed'],
    [0.68, '#20ffe4ba'],
    [1, '#24ffe000'],
  ])
    gradient.addColorStop(at, c)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const map = new T.CanvasTexture(texture)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  mesh.geometry.rotateX(-Math.PI / 2)
  scene.add(mesh)
  return mesh
})()
function render(t, dt) {
  let me = mine()
  if (!me) return
  controls(me)
  let seek = me.seeking,
    blind = seek && s.time < 0,
    r = follow.update(camera, me, s.r, globe, reduced, dt)
  const scouting = canPan(me)
  if (!scouting && (drag || orbit.offset)) resetPan()
  canvas.classList.toggle('scouting', scouting)
  if (globe && scouting) orbit.apply(camera, dt, reduced)
  $('#center').hidden = !orbit.offset
  let dark = night(s),
    eclipse = s.event === events[1] || (s.map === 5 && festival(s.time)),
    dawn = s.time > 49 && s.time % 50 < 1.4
  soundtrack(s, dark)
  canvas.style.visibility = blind ? 'hidden' : 'visible'
  planet.scale.setScalar(r / 13)
  place(halo, me.n, r + 0.08)
  halo.scale.setScalar(me.k >= 0 ? 4.65 : globe ? 3.75 : 2.8)
  halo.visible = !blind
  atmosphere(s, r, reduced)
  sun.position
    .copy(me.n)
    .multiplyScalar(6)
    .addScaledVector(me.f, -4)
    .addScaledVector(me.f.clone().cross(me.n), -4)
  const fade = 1 - Math.exp(-dt * (reduced ? 2 : 5))
  sun.intensity +=
    ((eclipse ? 0.04 : dark ? 0.48 : 2.25) - sun.intensity) * fade
  ambient.intensity +=
    ((eclipse ? 0.09 : dark ? 0.63 : 1.74) - ambient.intensity) * fade
  const direction = (seek && currentAim(me)) || tangent(me, heading)
  let aim = seek && target(s, me, direction)
  const bonking = !!aim || me.swing
  if (seek && !blind)
    label(
      '#hit',
      bonking
        ? s.map === 5
          ? 'Walis'
          : s.map === 4
            ? 'Baton'
            : 'Bonk'
        : me.energy
          ? 'Fire · ' + me.energy
          : 'Refill ' + Math.ceil(me.regen),
    )
  const sight = camera.position.clone().addScaledVector(me.n, -r).normalize()
  const side = me.f.clone().cross(me.n)
  const delta = V(),
    cross = V()
  let glows = s.fx.filter((e) => e.type === 'Glow')
  for (let g of models.values()) g.userData.used = false
  function visible(n) {
    delta.subVectors(n, me.n).multiplyScalar(r)
    if (globe)
      return (
        n.dot(camera.position) > -r * 0.1 &&
        (orbit.offset ||
          !(
            delta.lengthSq() < 5.0625 &&
            delta.dot(sight) > 0.1 &&
            cross.crossVectors(delta, sight).lengthSq() < 1.21
          ))
      )
    return (
      n.dot(me.n) > 0.06 &&
      !(delta.dot(me.f) < -0.55 && Math.abs(delta.dot(side)) < 1.22)
    )
  }
  for (let o of [...s.items, ...s.players]) {
    if (o.f && o !== me && !amHost()) o = timeline.sample(o, t * 1000)
    let player = !!o.f,
      self = o === me
    if (!self && !visible(o.n) && !(globe && o.n.distanceTo(me.n) * r < 3))
      continue
    let kind = player
      ? o.ghost
        ? 'ghost'
        : o.seeking
          ? 'seek'
          : o.k >= 0 && !dawn
            ? o.k
            : 'fox'
      : o.site != null
        ? 'site' + o.site
        : o.k
    let g = model(o.id, kind, player ? o : null)
    if (self && typeof kind === 'number' && !g.userData.faded) {
      let mesh = g.children[0].children[0]
      mesh.material = fadedPaint ??= mesh.material.clone()
      mesh.material.transparent = true
      mesh.material.opacity = 0.42
      mesh.material.depthWrite = false
      g.userData.faded = true
    }
    if (self && g.userData.actor)
      g.userData.actor.scale.setScalar(globe ? 1.12 : 0.76)
    let n = (g.userData.normal ??= o.n.clone())
    if (self) n.copy(o.n)
    else n.lerp(o.n, 0.58).normalize()
    place(g, n, r + (o.jump || 0))
    if (player && g.userData.actor) {
      let f = o.f.clone(),
        x = n.clone().cross(f).normalize()
      g.quaternion.setFromRotationMatrix(
        new T.Matrix4().makeBasis(x, n, x.clone().cross(n)),
      )
      let actor = g.userData.actor
      const yaw = self ? -bearing(me, direction) : -(o.heading || 0)
      const delta = yaw - actor.rotation.y
      actor.rotation.y +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 19))
      actor.position.y = reduced
        ? 0
        : o.still
          ? Math.sin(t * 4) * 0.023
          : Math.abs(Math.sin(t * 13)) * 0.16
      actor.rotation.z = reduced || o.still ? 0 : Math.sin(t * 13) * 0.09
      const panic =
        !o.seeking &&
        !o.ghost &&
        !o.still &&
        s.players.some((q) => q.seeking && q.n.distanceTo(n) * r < 5)
      const cheer = s.time - o.stats?.cheer
      const anim = actor.userData
      if (anim.eyes) {
        const blink = !reduced && (t + o.name.length * 0.37) % 3.9 < 0.13
        anim.eyes.scale.y = blink ? 0.09 : 1
        // Never look toward a disguised player.
        const friend =
          !reduced &&
          s.players.find(
            (q) =>
              q.id !== o.id && !q.ghost && q.k < 0 && q.n.distanceTo(n) * r < 5,
          )
        anim.eyes.position.x = friend?.n
          ? Math.sign(friend.n.dot(x)) * 0.035
          : 0
        anim.feet.forEach(
          (foot, i) =>
            (foot.position.z =
              0.04 +
              (reduced || o.still
                ? 0
                : (i ? 1 : -1) * 0.2 * Math.sin(t * (panic ? 23 : 14)))),
        )
        actor.rotation.x = reduced
          ? 0
          : panic
            ? 0.22
            : o.stun
              ? 0.13 * Math.sin(t * 25)
              : 0
        if (!reduced && cheer >= 0 && cheer < 0.65)
          actor.position.y += 0.56 * Math.abs(Math.sin(cheer * 9.66))
        if (!reduced && o.stats?.manual?.[1] > s.time) {
          const face = o.stats.manual[0]
          if (face === '😂' || face === '🥳')
            actor.position.y += 0.31 * Math.abs(Math.sin(t * 14))
          else if (face === '😡') actor.rotation.z += 0.07 * Math.sin(t * 34)
          else if (face === '👻')
            actor.position.y += 0.4 + 0.32 * Math.sin(t * 8)
          else actor.rotation.z += 0.17 * Math.sin(t * 15)
        }
        anim.dust.visible = !reduced && !o.still && !o.jump && !o.ghost
        if (anim.dust.visible) {
          anim.dust.scale.setScalar(o.dash > 7.7 ? 1.6 : 0.72)
          anim.dust.position.y = 0.09 + 0.09 * Math.abs(Math.sin(t * 13))
        }
      }
      if (actor.userData.cannon) {
        const melee = self ? bonking : o.swing || !!target(s, o)
        actor.userData.mallet.visible = melee
        actor.userData.cannon.visible = !melee
        actor.userData.cannon.position.z =
          0.36 - (melee ? 0 : Math.max(0, o.cool - 0.4))
      }
      if (actor.userData.mallet)
        actor.userData.mallet.rotation.x = o.wind
          ? -0.96 * (1 - o.wind / 0.4)
          : Math.max(0, (o.cool - 0.17) * 7)
    }
    if (kind === 5 || kind === 6) {
      g.rotateY(t * 2)
      g.translateY(
        kind === 5
          ? 1 + Math.sin(t * 3) * 0.15
          : Math.abs(Math.sin(t * 3)) * 0.45,
      )
    }
    if (kind === 'ghost') g.translateY(0.42 + 0.22 * Math.sin(3 * t))
    if (
      s.fx.some(
        (e) =>
          ['Shake', 'Rustle'].includes(e.type) && e.n.distanceTo(o.n) < 0.02,
      )
    )
      g.rotateZ(0.26 * Math.sin(34 * t))
    if (glows.some((e) => e.n.distanceTo(o.n) * r < 4)) g.translateY(0.45)
  }
  previewDots.visible = seek && !blind && !bonking
  if (previewDots.visible) {
    for (let i = 0; i < dots.length; i++) {
      const n = arc(me.n, direction, ((i + 1) * cannon.range) / dots.length, r)
      dots[i].position.copy(n).multiplyScalar(r + 1)
    }
  }
  for (const shot of s.shots) {
    const t = Math.max(0, s.time - shot.t)
    const n = arc(
      shot.n,
      shot.f,
      Math.min(cannon.range, t * cannon.speed),
      shot.r,
    )
    const g = model('shot' + shot.id, 'Acorn')
    place(g, n, r + 1)
    if (s.map === 5) g.rotateY(t * 19)
    else g.rotateZ(t * 12)
  }
  let cue =
    !me.ghost &&
    s.items.some((o) => o.k === 7 && me.n.distanceTo(o.n) * s.r < 1.48)
      ? s.map === 3
        ? 'Jump · Trampoline'
        : 'Jump · Ride the metro'
      : ''
  const faces = $('#faces')
  while (faces.children.length < s.players.length)
    faces.append(document.createElement('span'))
  for (let i = 0; i < faces.children.length; i++) {
    const p = s.players[i],
      bubble = faces.children[i]
    const face =
      p &&
      !blind &&
      (p === me || p.n.dot(camera.position) > r) &&
      reactionFor(me, p, s.time)
    if (!face) {
      bubble.hidden = true
      continue
    }
    if (bubble.hidden || bubble.textContent !== face) {
      bubble.className =
        'face' +
        (p.stats.manual?.[1] > s.time ? ' public' : '') +
        (reduced ? '' : ' pop')
      bubble.textContent = face
    }
    marker(bubble, p, p.k >= 0 ? 3.6 : 2.85)
  }
  const feat = me.stats?.notice
  $('#feat').hidden = !(feat?.[1] > s.time)
  if (feat) label('#feat', feat[0] + ' · +5 XP')
  for (let e of s.fx) {
    let a = (s.time - e.t) / e.d
    if (!heard.has(e.id)) {
      heard.add(e.id)
      if (!blind) nearby(e, me, r)
    }
    if (['Wind', 'Shake', 'Fire'].includes(e.type)) continue
    if (e.type === 'Echo') {
      if (!seek) continue
      let dir = e.n.dot(me.f.clone().cross(me.n))
      cue =
        e.n.dot(me.f) < 0
          ? 'Movement behind you'
          : dir > 0.17
            ? 'Movement →'
            : dir < -0.17
              ? '← Movement'
              : 'Movement ahead'
      continue
    }
    let g = model('fx' + e.id, e.type)
    place(g, e.n, r)
    if (['Leaves', 'Spores', 'Dust', 'Rustle'].includes(e.type)) {
      g.scale.setScalar(0.2 + 1.4 * a)
      g.translateY(1 + Math.sin(a * Math.PI))
      g.rotateY(3 * a)
    } else if (e.type === 'Bounce') {
      g.translateY(0.25 + 0.75 * Math.sin(a * Math.PI))
      g.rotateZ(a * 9)
    } else if (e.type === 'Pulse' || e.type === 'Glow') {
      let d = e.type === 'Glow' ? 4 : a * 14
      g.scale.setScalar(r * Math.sin(d / r))
      g.translateY(r * (Math.cos(d / r) - 1) + 0.16)
    } else if (e.type !== 'Trail') {
      g.translateY(e.type === 'Meteor' ? 12 * (1 - a) : 1.4 + a * 2)
      g.rotateY(t * 4)
    }
  }
  for (let [k, g] of models)
    if (!g.userData.used) {
      scene.remove(g)
      models.delete(k)
    }
  const roster = s.players.map((p) => p.id).join(',')
  if (roster !== lastRoster) {
    lastRoster = roster
    const humans = s.players.filter((p) => !p.bot).length
    label(
      '#party',
      (publicPlay ? 'Play Now' : solo ? 'Practice' : roomCode) +
        ' · ' +
        humans +
        ' live · ' +
        (s.players.length - humans) +
        ' AI',
    )
  }
  const intro = s.time < -15
  const panel = $('#intro')
  panel.hidden = !(intro || blind)
  if (!panel.hidden) {
    label('#assignment', seek ? 'You’re a seeker' : 'You’re a hider')
    label(
      '#countdown',
      intro
        ? 'Starting in ' + Math.ceil(-s.time - 15)
        : 'Hunt starts in ' + Math.ceil(-s.time),
    )
    label(
      '#lineup',
      worlds[s.map].title +
        ' · ' +
        s.players.map((p) => p.name + (p.bot ? ' · AI' : '')).join('   /   '),
    )
    label(
      '#advice',
      seek
        ? s.time < -8
          ? 'Moving hiders leave tracks at night.'
          : themes[s.map][0] + ' at range · ' + themes[s.map][1] + ' up close'
        : worlds[s.map].hint,
    )
  }
  let left = Math.ceil(s.time < 0 ? Math.max(0, -s.time) : s.limit - s.time)
  label(
    '#clock',
    (me.ghost ? 'Ghost' : seek ? 'Seeker' : 'Hider') +
      ' · ' +
      Math.floor(left / 60) +
      ':' +
      String(left % 60).padStart(2, '0') +
      (dark ? ' ☾' : ''),
  )
  label(
    '#tip',
    net && !amHost() && performance.now() - lastHost > 1800
      ? 'Reconnecting…'
      : performance.now() < noticeUntil
        ? notice
        : blind
          ? 'Eyes closed! Hiders are hiding'
          : (me.stun ? 'Revealed!' : cue) ||
            (festival(s.time)
              ? themes[s.map][2]
              : s.time > 0 && s.time % 56 >= 6 && s.time % 56 < 8
                ? themes[s.map][2] + ' soon'
                : s.time % 56 >= 16 && s.time % 56 < 17 && s.map === 5
                  ? 'May ilaw na! 🎉'
                  : '') ||
            s.event ||
            (dawn
              ? 'Sunrise!'
              : me.k >= 0
                ? s.time > 0 && s.time % 6 < 3
                  ? quest(me)
                  : 'Disguised as ' + worlds[s.map].props[me.k]
                : s.time < 0
                  ? 'Find cover · stand still to blend'
                  : me.ghost
                    ? 'Help the hiders!'
                    : seek
                      ? aim
                        ? 'In range · ' + themes[s.map][1] + '!'
                        : me.boost
                          ? 'Speed boost!'
                          : themes[s.map][0] + ' · 9 m'
                      : me.k >= 0
                        ? 'Disguised as ' + worlds[s.map].props[me.k]
                        : quest(me)),
  )
  let alive = s.players.filter((p) => !p.ghost && !p.seeking).length
  label(
    '#info',
    alive +
      ' hiding · ' +
      me.score +
      ' pts · ' +
      (seek
        ? '●'.repeat(me.energy) +
          '○'.repeat(3 - me.energy) +
          '  Pulse ' +
          (Math.ceil(me.pulse) || 'ready')
        : me.ghost
          ? 'Power ' + (Math.ceil(me.cool) || 'ready')
          : 'Dash ' + (Math.ceil(me.dash) || 'ready')),
  )
  $('#aim').style.color = aim ? '#aff451' : 'white'
  $('#aim').hidden = !seek || blind || globe
  marker($('#lock'), !blind && aim, 1)
  $('#chat').hidden = solo || !!s.end
  if (!blind && !dialog.open) {
    draw()
    if (!resultsAt) capture(s, me, canvas)
  }
  if (
    scouting &&
    !orbit.offset &&
    performance.now() >= noticeUntil &&
    !s.event &&
    !festival(s.time) &&
    s.time % 8 < 3
  )
    label('#tip', 'Hidden · Drag to look around')
  if (s.end && !resultsAt) {
    resultsAt = performance.now()
    const { summary, prizes } = finish(s, me)
    modal(
      '<h2></h2><p id="earned"></p><div id="votes"></div><div id="film"></div><p id="scores"></p><small id="awards"></small><p id="again"></p><button id="back">Main menu</button>',
      true,
    )
    $('article h2').textContent = s.end
    rivals(s.players, me)
    replay($('#film'), reduced)
    if (s.mapChoice === 'cycle' && s.choices) {
      $('#votes').innerHTML =
        '<small>Vote for the next planet · AI breaks ties</small>'
      for (const map of s.choices) {
        const b = document.createElement('button')
        b.dataset.map = map
        b.onclick = () => {
          s.votes[id] = map
          if (!amHost()) net.send({ round: s.number, vote: map })
        }
        $('#votes').append(b)
      }
    }
    $('#earned').textContent = summary
    $('#scores').innerText = [...s.players]
      .sort((a, b) => b.score - a.score)
      .map((p) => p.name + (p.bot ? ' [AI]' : '') + ' · ' + p.score + ' pts')
      .join('\n')
    prizes
      .split('\n')
      .filter(Boolean)
      .forEach((line, i) => {
        const chip = document.createElement('span')
        chip.textContent = line.replace(' · ', '\n')
        if (!reduced) {
          chip.className = 'pop'
          chip.style.animationDelay = i * 70 + 'ms'
        }
        $('#awards').append(chip)
      })
    $('#back').onclick = exit
  }
  if (s.end && $('#again')) {
    for (const b of document.querySelectorAll('#votes button')) {
      const m = Number(b.dataset.map),
        [people, bots] = tally(s, m)
      const title = worlds[m].title + ' · ' + people + ' + ' + bots + ' AI'
      if (b.textContent !== title) b.textContent = title
      b.classList.toggle('green', s.votes[id] === m)
    }
    const left = Math.max(0, 10 - (performance.now() - resultsAt) / 1000)
    label('#again', 'Next round in ' + Math.ceil(left) + 's')
    if (!left && amHost()) {
      if (solo) practice(me.seeking ? 'hide' : 'seek', winner(s))
      else {
        const size =
          lowBudget >= 6 && s.capacity > 4
            ? Math.max(4, s.capacity - 1)
            : s.capacity
        lowBudget = 0
        startGame(match(members, skins, s, { size, votedMap: winner(s) }))
      }
    }
  }
}

const tick = 1 / 60
let accumulator = 0,
  lastTick = performance.now(),
  prev = lastTick,
  frames = 0,
  mark = prev,
  oldBytes = 0,
  ticks = 0
function simulate() {
  const now = performance.now()
  accumulator += Math.min(0.2, (now - lastTick) / 1000)
  lastTick = now
  while (accumulator >= tick) {
    accumulator -= tick
    if (!playing || s.end || (solo && dialog.open)) continue
    ticks++

    if (amHost()) {
      inputs[id] = take()
      for (let k in inputs)
        if (k !== id && now - lastInput[k] > 400) delete inputs[k]
      step(s, inputs, tick)
      for (let k in inputs) inputs[k] = { x: inputs[k].x, y: inputs[k].y }
    } else predict(tick)
  }
  sync(now)
}
setInterval(simulate, 8)
function loop(now) {
  let dt = Math.min(0.08, (now - prev) / 1000)
  prev = now
  if (playing) {
    simulate()
    frames++
    if (now - mark >= 1000) {
      let elapsed = (now - mark) / 1000,
        fps = Math.round(frames / elapsed)
      if (
        !dialog.open &&
        !document.hidden &&
        canvas.style.visibility !== 'hidden'
      ) {
        adapt(fps)
        lowBudget = fps < 24 ? lowBudget + 1 : 0
      }
      const stats = net?.stats,
        peer = stats?.peers.get(
          amHost() ? Object.keys(members).find((k) => k !== id) : host,
        )
      const bytes = stats?.bytes || 0,
        total = stats ? stats.received + stats.missed : 0
      $('#meter').textContent = [
        fps + ' fps · ' + Math.round(ticks / elapsed) + ' Hz',
        stats?.mode || 'Solo',
        peer
          ? 'Ping ' +
            Math.round(peer.rtt) +
            ' ms · jitter ' +
            Math.round(peer.jitter) +
            ' ms'
          : 'Ping —',
        'Skipped ' +
          (total ? ((stats.missed * 100) / total).toFixed(1) + '%' : '—') +
          ' · ' +
          (Math.max(0, bytes - oldBytes) / elapsed / 1024).toFixed(1) +
          ' KiB/s',
      ].join('\n')
      oldBytes = bytes
      mark = now
      frames = ticks = 0
    }
    const p = mine()
    if (!amHost() && p) {
      const n = p.n
      correction.multiplyScalar(Math.exp(-dt * 14))
      p.n = n.clone().add(correction).normalize()
      render(now / 1000, dt)
      p.n = n
    } else render(now / 1000, dt)
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
