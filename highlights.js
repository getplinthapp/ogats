// A bounded, downsampled local camera roll. No video crosses the network.
let roll = [],
  best = [],
  priority = 0,
  title = '',
  last = -Infinity,
  animation
export function resetReplay() {
  cancelAnimationFrame(animation)
  roll = []
  best = []
  priority = 0
  title = ''
  last = -Infinity
}
export function capture(s, me, world) {
  if (s.time < 0 || (s.time - last < 0.11 && !s.end)) return
  last = s.time
  const old = roll.length === 24 ? roll.shift() : null
  const frame =
    old && !best.includes(old) ? old : document.createElement('canvas')
  const ratio = world.width / world.height
  frame.width = Math.round(Math.min(440, 440 * ratio))
  frame.height = Math.round(frame.width / ratio)
  const c = frame.getContext('2d')
  c.drawImage(document.querySelector('#sky'), 0, 0, frame.width, frame.height)
  c.drawImage(world, 0, 0, frame.width, frame.height)
  roll.push(frame)

  const nearby = s.fx.filter((e) => e.n.distanceTo(me.n) * s.r < 8)
  const moment = nearby.some((e) => e.type === 'Caught!')
    ? [5, 'Huli ka!']
    : me.stats?.notice?.[1] > s.time
      ? [4, me.stats.notice[0]]
      : nearby.some((e) => e.type === 'Reveal')
        ? [3, 'Busted!']
        : nearby.some((e) => e.type === 'Bonk!')
          ? [2, s.map === 5 ? 'Wrong chair, boss!' : 'Bonk!']
          : nearby.some((e) => e.type === 'Bounce')
            ? [1, 'Sayang!']
            : [0, 'Last moments']
  if (moment[0] >= priority && (roll.length >= 8 || best.length < 8)) {
    priority = moment[0]
    title = moment[1]
    best = roll.slice()
  }
}
export function replay(parent, reduced) {
  if (!best.length) return
  const frames = best,
    caption = title
  const screen = document.createElement('canvas'),
    button = document.createElement('button')
  screen.width = frames[0].width
  screen.height = frames[0].height
  const c = screen.getContext('2d')
  screen.className = 'replay'
  const bar = document.createElement('div')
  bar.className = 'film'
  const play = document.createElement('button')
  play.textContent = '▶ ' + caption
  bar.append(play, button)
  parent.append(screen, bar)
  function paint(i) {
    const zoom = reduced ? 1 : 1 + (0.12 * i) / frames.length
    const w = screen.width,
      h = screen.height
    c.drawImage(
      frames[i],
      ((1 - zoom) * w) / 2,
      ((1 - zoom) * h) / 2,
      w * zoom,
      h * zoom,
    )
    c.fillStyle = '#231739ce'
    c.fillRect(0, h - 27, w, 27)
    c.fillStyle = '#ffdc67'
    c.font = 'bold 13px sans-serif'
    c.fillText('Ogats!  ·  ' + caption, 10, h - 9, w - 20)
  }
  function run() {
    cancelAnimationFrame(animation)
    const start = performance.now()
    function show(now) {
      const t = Math.max(0, now - start) / 3000
      paint(Math.min(frames.length - 1, Math.floor(t * frames.length)))
      if (t < 1 && screen.isConnected) animation = requestAnimationFrame(show)
    }
    animation = requestAnimationFrame(show)
  }
  play.onclick = run
  if (reduced) paint(frames.length - 1)
  else run()
  button.textContent = 'Save replay'
  button.onclick = () => {
    const images = frames.map((_, i) => {
      paint(i)
      return screen.toDataURL('image/jpeg', 0.82)
    })
    const html =
      '<meta name="viewport" content="width=device-width"><title>Ogats!</title><body style="margin:0;background:#191232;display:grid;place-items:center;height:100vh"><img style="max-width:100%;max-height:96vh"><script>const frames=' +
      JSON.stringify(images) +
      ';let i=0;setInterval(()=>document.images[0].src=frames[i++%frames.length],3000/frames.length)</script>'
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
    a.download = 'Ogats-replay.html'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
}
