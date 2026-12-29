import { worlds, terrain, themes, festival } from './maps.js'
let active = -1
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const V = (...a) => new T.Vector3(...a),
  up = V(0, 1, 0)
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(44, 1, 0.1, 200)
const touch = matchMedia('(pointer: coarse)').matches
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('#world'),
  antialias: !touch,
  alpha: true,
})
export function draw() {
  renderer.render(scene, camera)
}
const sky = document.querySelector('#sky'),
  ctx = sky.getContext('2d')
export function size(menu) {
  const w = innerWidth,
    h = innerHeight,
    portrait = w / h < 0.8
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, touch && !menu ? 1.15 : 1.6),
  )
  renderer.setSize(w, h)
  camera.clearViewOffset()
  camera.aspect = w / h
  camera.fov = menu ? 44 : 62
  if (menu) {
    camera.setViewOffset(
      w,
      h,
      portrait ? 0 : -0.205 * w,
      portrait ? 0.045 * h : -0.066 * h,
      w,
      h,
    )
    let radius = portrait
      ? Math.min(0.143 * h, 0.314 * w)
      : Math.min(0.31 * h, 0.198 * w)
    camera.position.set(0, 0, 13 * Math.sqrt(1 + (h / (0.808 * radius)) ** 2))
    camera.lookAt(0, 0, 0)
  }
  camera.updateProjectionMatrix()
  sky.width = w
  sky.height = h
  let g = ctx.createRadialGradient(
    0.68 * w,
    0.56 * h,
    2,
    0.6 * w,
    0.52 * h,
    0.74 * w + h * 0.25,
  )
  ;(
    worlds[active]?.sky || ['#7452c5', '#393382', '#201d56', '#100f31']
  ).forEach((c, i) => g.addColorStop(i / 3, c))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  let seed = 45,
    r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < (w * h) / 3700; i++) {
    let x = r() * w,
      y = r() * h,
      s = 0.5 + r() * 1.5
    ctx.globalAlpha = 0.28 + r() * 0.7
    ctx.fillStyle = i % 3 ? '#fff' : '#bcaeff'
    ctx.beginPath()
    if (i % 12) ctx.arc(x, y, s, 0, 7)
    else
      for (let k = 0; k < 8; k++) {
        let a = (k * Math.PI) / 4,
          d = k % 2 ? s : 5 * s
        ctx.lineTo(x + Math.sin(a) * d, y + Math.cos(a) * d * 1.25)
      }
    ctx.fill()
  }
  ctx.globalAlpha = 1
  if (menu && !portrait) {
    ctx.translate(w * 0.47, h * 0.18)
    ctx.rotate(-0.4)
    let s = Math.min(w, h) * 0.035
    let gradient = ctx.createLinearGradient(0, -s, 0, s)
    gradient.addColorStop(0, '#be99ff')
    gradient.addColorStop(1, '#6642b3')
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(0, 0, s, 0, 7)
    ctx.fill()
    ctx.strokeStyle = '#cba6ff'
    ctx.lineWidth = s * 0.17
    ctx.beginPath()
    ctx.ellipse(0, 0, s * 1.7, s * 0.38, 0, -0.95, 4.1)
    ctx.stroke()
  }
}
export const sun = new T.DirectionalLight(0xfff1d6, 2.25),
  ambient = new T.HemisphereLight(0xfffaff, 0xc9beff, 1.74)
sun.position.set(-5, 9, 5)
scene.add(sun, ambient)
const ball = new T.SphereGeometry(1, touch ? 10 : 14, touch ? 7 : 10),
  chunk = new T.DodecahedronGeometry(1, 0),
  cone = new T.ConeGeometry(1, 1, 10),
  stick = new T.CylinderGeometry(1, 1, 1, 12)
const mats = new Map()
export function part(parent, c, x, y, z, w, h = w, d = w, geo = ball) {
  if (!mats.has(c))
    mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.94 }))
  const m = new T.Mesh(geo, mats.get(c))
  m.scale.set(w, h, d)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export function group(parent) {
  let g = new T.Group()
  parent.add(g)
  return g
}
export function place(g, n, r = 13) {
  g.position.copy(n).multiplyScalar(r)
  g.quaternion.setFromUnitVectors(up, n)
  return g
}
const ink = 0x241634,
  cream = 0xfff1cc,
  bark = 0x91472c
function eyes(g, y, z, s = 1) {
  for (let i of [-1, 1]) {
    part(g, ink, 0.28 * s * i, y, z, 0.083 * s, 0.126 * s, 0.07 * s)
    part(
      g,
      0xffffff,
      0.28 * s * i - 0.02 * s,
      y + 0.05 * s,
      z + 0.06 * s,
      0.026 * s,
    )
  }
}
export function fox(parent, color = 0xff7926, hammer = false) {
  let g = group(parent)
  for (let i of [-1, 1]) {
    part(g, ink, i * 0.245, 0.18, 0.04, 0.2, 0.2, 0.26)
    part(g, color, i * 0.63, 1.98, 0, 0.355, 0.89, 0.35, cone).rotation.z =
      -i * 0.28
    part(g, 0x62263a, i * 0.65, 2, 0.145, 0.21, 0.58, 0.24, cone).rotation.z =
      -i * 0.28
    part(g, color, i * 0.49, 0.8, 0, 0.17, 0.36, 0.19).rotation.z =
      i * (hammer && i === 1 ? 1.2 : 0.38)
  }
  part(g, color, 0, 0.72, 0, 0.5, 0.61, 0.44)
  part(g, cream, 0, 0.67, 0.22, 0.39, 0.49, 0.29)
  part(g, 0x3685ef, 0, 1.12, 0, 0.59, 0.18, 0.54)
  part(g, color, 0, 1.55, 0, 0.9, 0.714, 0.71)
  for (let i of [-1, 1]) {
    part(g, cream, i * 0.31, 1.365, 0.392, 0.49, 0.35, 0.314)
    part(g, 0xff9477, i * 0.51, 1.4, 0.667, 0.109, 0.054, 0.042)
  }
  const gaze = group(g)
  gaze.position.y = 1.56
  eyes(gaze, 0, 0.691, 1.14)
  const dust = group(g)
  dust.visible = false
  for (let i = 0; i < 3; i++)
    part(
      dust,
      0xffebcb,
      i % 2 ? 0.23 : -0.18,
      0,
      -0.45 - i * 0.29,
      0.15 - i * 0.03,
      0.1,
      0.17,
      chunk,
    )
  Object.assign(g.userData, {
    eyes: gaze,
    feet: g.children.filter((m) => m.position.y === 0.18),
    dust,
  })
  part(g, ink, 0, 1.38, 0.744, 0.102, 0.069, 0.057)
  for (let i of [-1, 1])
    part(g, ink, i * 0.046, 1.284, 0.729, 0.065, 0.019, 0.018).rotation.z =
      i * 0.37
  let tail = group(g)
  tail.position.set(-0.38, 0.52, -0.3)
  tail.rotation.z = 1.08
  part(tail, color, 0, 0.39, 0, 0.3, 0.64, 0.3)
  part(tail, cream, 0, 0.91, 0, 0.209, 0.3, 0.21)
  if (hammer) {
    let m = group(g)
    g.userData.mallet = m
    m.position.set(0.83, 0.92, 0.14)
    m.rotation.z = -0.39
    part(m, bark, 0, 0.48, 0, 0.087, 1.72, 0.087, stick)
    for (let [x, c, l, r] of [
      [0, 0xbc632b, 1.19, 0.43],
      [-0.58, bark, 0.11, 0.46],
      [0.58, bark, 0.11, 0.46],
      [-0.41, 0xffb326, 0.105, 0.446],
      [0.41, 0xffb326, 0.105, 0.446],
    ]) {
      part(m, c, x, 1.38, 0, r, l, r, stick).rotation.z = Math.PI / 2
    }
    m.rotation.y = 0.38
    const tube = group(g)
    g.userData.cannon = tube
    tube.visible = false
    tube.position.set(0.74, 1, 0.36)
    for (const [z, color, r, l] of [
      [0, bark, 0.29, 1.28],
      [0.51, 0xffb61e, 0.35, 0.22],
      [0.64, ink, 0.245, 0.045],
      [-0.39, 0xffb61e, 0.31, 0.12],
    ]) {
      part(tube, color, 0, 0, z, r, l, r, stick).rotation.x = Math.PI / 2
    }
    part(tube, 0x68e53a, 0, 0.31, 0.25, 0.08, 0.19, 0.22).rotation.x = 0.6
  }
  return g
}
export function prop(g, k) {
  if (active >= 3) return district(g, k)
  if (active === 1) {
    if (k === 0) {
      part(g, 0x259779, 0, 1.55, 0, 0.46, 1.9, 0.46)
      for (const i of [-1, 1]) {
        part(g, 0x34ad78, i * 0.5, 1.3 + i * 0.25, 0, 0.55, 0.27, 0.26)
        part(g, 0x4abc80, i * 0.87, 1.68 + i * 0.25, 0, 0.27, 0.65, 0.26)
      }
      part(g, 0xff5263, 0, 3.42, 0, 0.28, 0.2, 0.25, chunk)
    } else if (k === 1) {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4
        part(
          g,
          i % 2 ? 0x259181 : 0x77c688,
          0.52 * Math.sin(a),
          0.57,
          0.52 * Math.cos(a),
          0.35,
          1.6,
          0.35,
          cone,
        ).rotation.set(0.75, a, 0, 'YXZ')
      }
    } else if (k === 2) {
      part(g, 0x669b50, 0, 0.67, 0, 0.78, 0.89, 0.78, chunk)
      for (let i = 0; i < 5; i++)
        part(
          g,
          0xff6980,
          0.21 * Math.sin(i * 1.26),
          1.49,
          0.21 * Math.cos(i * 1.26),
          0.2,
          0.16,
          0.2,
          chunk,
        )
    } else
      for (let i = 0; i < (k === 4 ? 5 : 2); i++) {
        const r = [1, 0.86, 0.72, 0.65, 1.08][i]
        part(
          g,
          [0xa74635, 0xe67943, 0xb54c37, 0xee9559, 0xffb369][i],
          0.07 * i,
          0.34 + 0.68 * i,
          0,
          r,
          0.58,
          r,
          chunk,
        )
      }
    return g
  }
  if (active === 2 && (k === 4 || k === 2)) {
    const scale = k === 4 ? 1 : 0.47
    for (const i of [-1, 1, 0]) {
      const h = (i ? 2.2 : 3.5) * scale
      part(
        g,
        i ? 0x41bedd : 0x8875fa,
        0.68 * i * scale,
        h * 0.43,
        0,
        0.55 * scale,
        h * 0.58,
        0.59 * scale,
        new T.OctahedronGeometry(),
      ).rotation.z = -i * 0.46
    }
    return g
  }
  if (k === 0 || k === 4) {
    part(g, bark, 0, 1, 0, 0.255, 2.1, 0.255, stick)
    if (k === 0)
      for (let j = 0; j < 3; j++)
        part(
          g,
          (active === 2
            ? [0x28577a, 0x5cbabc, 0xffffff]
            : [0x11866a, 0x19aa71, 0x54d874])[j],
          0,
          1.68 + j * 0.72,
          0,
          1.14 - j * 0.18,
          1.9,
          0.99 - j * 0.14,
          cone,
        )
    else
      for (let i of [-1, 1, 0])
        part(
          g,
          active === 0 ? (i ? 0xff719e : 0xffb5c8) : i ? 0x50b735 : 0x83d736,
          i * 0.64,
          2.24 + !i * 0.62,
          0,
          1,
          1.18,
          1,
          chunk,
        )
  } else if (k === 1) {
    for (let i of [-1, 1, 0])
      part(
        g,
        active === 2
          ? i
            ? 0x509bb6
            : 0xecffff
          : active === 0
            ? i
              ? 0x279870
              : 0xac82ef
            : i
              ? 0x23b05d
              : 0x57d43f,
        i * 0.52,
        0.49 + !i * 0.24,
        0,
        0.67,
        0.71,
        0.68,
        chunk,
      )
  } else if (k === 2) {
    part(g, cream, 0, 0.46, 0, 0.35, 0.57, 0.35)
    part(g, 0xff3f43, 0, 0.98, 0, 0.85, 0.58, 0.85)
    for (let j = 0; j < 6; j++) {
      let a = j * 2.4
      part(
        g,
        cream,
        0.62 * Math.cos(a),
        1.29,
        0.62 * Math.sin(a),
        0.16,
        0.12,
        0.16,
      )
    }
  } else
    part(
      g,
      active === 2 ? 0x92cdfa : 0x9797ba,
      0,
      0.34,
      0,
      1,
      0.91,
      0.88,
      chunk,
    )
  return g
}
const starShapes = new Map()
export function star(g, s) {
  if (starShapes.has(s))
    return part(g, 0xffcc23, 0, 0, 0, 1, 1, 1, starShapes.get(s))
  let shape = new T.Shape()
  for (let j = 0; j < 10; j++) {
    let a = (j * Math.PI) / 5,
      r = s * (j % 2 ? 0.52 : 1)
    shape[j ? 'lineTo' : 'moveTo'](r * Math.sin(a), r * Math.cos(a))
  }
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: 0.16 * s,
    bevelSegments: 3,
    bevelSize: 0.07 * s,
    bevelThickness: 0.07 * s,
  })
  starShapes.set(s, geometry)
  return part(g, 0xffcc23, 0, 0, 0, 1, 1, 1, geometry)
}
export function shadow(g, s) {
  part(g, worlds[active]?.shadow ?? 0x55982d, 0, 0.005, 0, s, 0.035, s * 0.78)
}
// Batch static scenery by baking transforms and colors once.
const paint = new T.MeshStandardMaterial({ vertexColors: true })
export function batch(g) {
  const list = []
  for (let m of g.children) {
    m.updateMatrix()
    let a = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    a.applyMatrix4(m.matrix)
    a.deleteAttribute('uv')
    let color = new Float32Array(a.attributes.position.count * 3)
    for (let i = 0; i < color.length; i += 3) m.material.color.toArray(color, i)
    a.setAttribute('color', new T.BufferAttribute(color, 3))
    list.push(a)
  }
  g.clear()
  g.add(new T.Mesh(mergeGeometries(list), paint))
  return g
}
export const planet = group(scene)
const basePlanet = part(
  planet,
  0x96d944,
  0,
  0,
  0,
  13,
  13,
  13,
  new T.IcosahedronGeometry(1, 10),
)
let grass = group(planet)
for (let j = 0; j < (touch ? 230 : 430); j++) {
  let n = V().randomDirection(),
    g = place(group(planet), n, 12.96)
  if (j % 4)
    for (let i = -1; i <= 1; i++)
      part(
        g,
        j % 2 ? 0x68b82a : 0xc6ee52,
        i * 0.125,
        0.148,
        0,
        0.08,
        0.35 + Math.random() * 0.26,
        0.07,
        cone,
      ).rotation.z = -i * 0.45
  else {
    for (let i = 0; i < 5; i++)
      part(
        g,
        j % 3 ? 0xfff5d5 : 0xffa0b5,
        0.17 * Math.sin(i * 1.257),
        0.11,
        0.17 * Math.cos(i * 1.257),
        0.126,
        0.09,
        0.126,
      )
    part(g, 0xffb713, 0, 0.17, 0, 0.11)
  }
  g.updateMatrix()
  for (let m of [...g.children]) {
    m.applyMatrix4(g.matrix)
    grass.add(m)
  }
  planet.remove(g)
}
batch(grass)
export const cover = group(scene)
function at(x, y) {
  return place(
    group(cover),
    V(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))).normalize(),
  )
}
for (let [x, y, k, s] of [
  [-0.76, 0.47, 0, 1.4],
  [-0.58, 0.68, 4, 1.18],
  [-0.93, 0.14, 4, 1.25],
  [0.73, 0.49, 0, 1.58],
  [0.89, 0.26, 0, 1.15],
  [0.52, 0.67, 4, 1.24],
  [0.64, 0.12, 3, 1.4],
  [-0.68, -0.45, 0, 1.27],
  [0.89, -0.24, 4, 1.2],
  [0.28, -0.69, 0, 1.4],
  [0.48, -0.61, 0, 0.93],
  [-0.35, 0.36, 2, 1.62],
  [-0.52, 0.32, 2, 1],
  [-0.6, 0.12, 1, 1.2],
  [0.61, -0.18, 2, 1.7],
  [-0.36, -0.68, 3, 1.6],
  [-0.12, -0.69, 2, 1.2],
  [-0.33, -0.18, 3, 1.4],
]) {
  let g = at(x, y)
  shadow(g, 1)
  prop(g, k)
  g.scale.setScalar(s)
}
let hero = at(-0.067, 0.817)
hero.rotateX(-0.18)
hero.scale.setScalar(2.45)
shadow(hero, 0.72)
fox(hero, undefined, true).rotation.y = -0.19
let bush = at(0.22, 0.21)
bush.rotateX(-0.76)
shadow(bush, 1)
prop(bush, 1)
bush.scale.setScalar(2.1)
for (let i of [-1, 1]) {
  part(bush, 0xffffff, i * 0.202, 0.79, 0.638, 0.205, 0.26, 0.14)
  part(bush, ink, i * 0.202 - 0.045, 0.84, 0.765, 0.1, 0.14, 0.06)
}
for (let i = 0; i < 3; i++)
  part(bush, 0xff5462, i * 0.63 - 0.07, 1.16 - Math.abs(i) * 0.36, 0.49, 0.094)
let sparks = [
  [-13, 11, 1.07],
  [11, 14, 0.69],
  [15, -8, 0.88],
  [-16, -4, 0.5],
].map(([x, y, s]) => {
  let m = star(cover, s)
  m.position.set(x, y, 2)
  return m
})
export function idle(t) {
  hero.rotation.y = Math.sin(t) * 0.08
  hero.scale.y = 2.45 + 0.05 * Math.sin(3 * t)
  sparks.forEach((m, i) => {
    m.rotation.z = Math.sin(t + i) * 0.31
    m.position.y += 0.006 * Math.sin(t + i)
  })
}
for (let j = 0; j < 18; j++) {
  let y = j * 0.072 - 0.65,
    x = 0.14 * Math.sin(6 * y) - 0.04
  let g = at(x, y)
  part(g, 0xf4cd7b, 0, -0.072, 0, 1.25, 0.128, 1.07)
  if (j % 2) part(g, 0xffe5a3, 0.34 * Math.sin(j), 0.05, 0, 0.4, 0.06, 0.27)
}
let slow = 0,
  fast = 0
export function adapt(fps) {
  slow = fps < 38 ? slow + 1 : 0
  fast = fps > 55 ? fast + 1 : 0
  if (slow < 2 && fast < 5) return
  const current = renderer.getPixelRatio()
  const next = Math.min(
    devicePixelRatio,
    touch ? 1.15 : 1.6,
    Math.max(0.72, current + (slow >= 2 ? -0.16 : 0.08)),
  )
  if (current !== next) renderer.setPixelRatio(next)
  slow = fast = 0
}

const landscapes = new Map()
export function setWorld(index) {
  active = index
  basePlanet.visible = grass.visible = false
  for (const [key, g] of landscapes) g.visible = key === index
  if (landscapes.has(index)) return
  const world = worlds[index],
    root = group(planet),
    decor = group(root)
  landscapes.set(index, root)
  const geo = new T.IcosahedronGeometry(13, 40),
    pos = geo.attributes.position
  const colors = new Float32Array(pos.count * 3),
    n = new T.Vector3(),
    v = new T.Vector3(),
    color = new T.Color()
  for (let i = 0; i < pos.count; i += 3) {
    n.set(0, 0, 0)
    for (let j = 0; j < 3; j++) n.add(v.fromBufferAttribute(pos, i + j))
    n.normalize()
    const { channel, track } = terrain(n, index)
    const patch = Math.sin(n.x * 12 + n.z * 9) + Math.cos(n.y * 16 - n.z * 6)
    color.set(
      channel < 0
        ? world.water
        : channel < (index === 2 ? 0.12 : 0.033)
          ? world.edge
          : track < 0.058
            ? world.track
            : world.land[patch < -0.7 ? 1 : patch > 0.8 ? 2 : 0],
    )
    for (let j = 0; j < 3; j++) color.toArray(colors, 3 * (i + j))
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3))
  root.add(new T.Mesh(geo, paint))
  const tuft = new T.Group()
  for (let i = 0; i < 560; i++) {
    const y = 1 - (i + 0.5) / 280,
      a = i * 2.399963,
      r = Math.sqrt(1 - y * y)
    n.set(r * Math.cos(a), y, r * Math.sin(a))
    const { channel, track } = terrain(n, index)
    place(tuft, n, 12.98)
    tuft.rotateY(a)
    if (index >= 3) {
      if (track < 0.058 || channel < 0)
        box(tuft, cream, 0, 0.034, 0, 0.09, 0.02, 0.38)
      else
        part(
          tuft,
          [0xffce52, 0x657892, 0xdf8645][index - 3],
          0,
          0.034,
          0,
          0.18,
          0.05,
          0.15,
          chunk,
        )
    } else if (channel < 0) {
      if (index === 0)
        part(tuft, 0xffedcf, 0, 0.015, 0, 0.46, 0.09, 0.34, chunk)
      else if (index === 2)
        part(tuft, 0xbcfaff, 0, 0.025, 0, 0.48, 0.018, 0.055, chunk)
      else part(tuft, 0x984032, 0, 0.05, 0, 0.65, 0.32, 0.48, chunk)
    } else if (track < 0.058)
      part(tuft, world.edge, 0, 0.01, 0, 0.21, 0.044, 0.14, chunk)
    else {
      for (const j of [-1, 1])
        part(
          tuft,
          [0x54a842, 0xffd56f, 0x73bce1][index],
          j * 0.09,
          0.12,
          0,
          0.097,
          0.48,
          0.095,
          cone,
        ).rotation.z = -j * 0.48
      if (i % 3 === 0)
        part(
          tuft,
          [i % 2 ? 0xff70ae : 0xffed68, 0xeb4638, 0xffffff][index],
          0,
          0.3,
          0,
          0.16,
          0.13,
          0.16,
          chunk,
        )
    }
    tuft.updateMatrix()
    for (const m of [...tuft.children]) {
      m.applyMatrix4(tuft.matrix)
      decor.add(m)
    }
  }
  batch(decor)
}

const cube = new T.BoxGeometry(),
  hoop = new T.TorusGeometry(1, 0.09, 6, 18)
function box(g, c, x, y, z, w, h, d) {
  return part(g, c, x, y, z, w, h, d, cube)
}
const lemon = 0xffcf35,
  red = 0xf54c4e,
  blue = 0x2582ed,
  mint = 0x20d9ae
function car(g, c, bus = false) {
  box(g, c, 0, 0.58, 0, 2, 0.64, 1.16)
  box(g, 0x235276, 0, 1.06, 0, bus ? 1.86 : 1.22, 0.49, 1.04)
  box(g, c, 0, 1.37, 0, bus ? 2.15 : 1.42, 0.16, 1.23)
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) {
      part(g, ink, i * 0.65, 0.33, j * 0.55, 0.31, 0.31, 0.16)
      part(g, cream, i * 0.65, 0.33, j * 0.69, 0.129, 0.129, 0.05)
      if (bus) box(g, lemon, i * 0.32, 1.08, j * 0.53, 0.07, 0.55, 0.06)
    }
    box(g, cream, 1.01, 0.6, i * 0.35, 0.06, 0.2, 0.23)
  }
  if (bus) box(g, 0xccccde, 1.09, 0.37, 0, 0.19, 0.18, 1.33)
}
export function district(g, k, site) {
  const b = (...a) => box(g, ...a),
    p = (...a) => part(g, ...a)
  if (k === 7) {
    p(active === 3 ? red : blue, 0, 0.06, 0, 1.31, 0.14, 1.31, stick)
    p(ink, 0, 0.15, 0, 1, 0.08, 1, stick)
    for (let i = -1; i <= 1; i++)
      b(i ? cream : lemon, i * 0.42, 0.208, 0, 0.19, 0.05, 1.05)
  } else if (site != null) {
    const c = [red, blue, mint, lemon, 0xfc72ad][site % 5]
    if (active === 3) {
      if (site % 3 === 0) {
        b(red, 0, 1.01, 0, 1, 0.2, 2.66).rotation.x = 0.74
        for (const i of [-1, 1]) {
          b(lemon, i * 0.49, 1.14, 0, 0.12, 0.3, 2.66).rotation.x = 0.74
          b(blue, i * 0.41, 0.96, -0.86, 0.14, 2, 0.16)
        }
        for (let i = 0; i < 5; i++)
          b(mint, 0, 0.32 + i * 0.34, -0.94, 0.85, 0.1, 0.2)
      } else if (site % 3 === 1) {
        for (const i of [-1, 1]) {
          b(blue, i, 1.2, 0, 0.16, 2.5, 0.2)
          b(ink, i * 0.44, 1.49, 0, 0.053, 1.88, 0.055)
        }
        b(red, 0, 2.46, 0, 2.35, 0.25, 0.27)
        b(lemon, 0, 0.55, 0, 1.1, 0.14, 0.59)
      } else {
        b(mint, 0, 0.45, 0, 0.65, 0.9, 0.65)
        b(lemon, 0, 0.94, 0, 2.7, 0.2, 0.48).rotation.z = 0.27
        for (const i of [-1, 1])
          b(red, i * 1.13, 1.1 + i * 0.3, 0, 0.4, 0.18, 0.65)
      }
    } else if (active === 5 && site === 13) {
      b(ink, 0, 1.11, 0, 1.39, 2.22, 1.11)
      b(mint, 0, 1.73, 0.57, 1.11, 0.56, 0.1)
      p(0xff57ac, 0, 0.63, 0.57, 0.49, 0.49, 0.49, hoop)
      p(blue, 0, 0.63, 0.64, 0.33, 0.33, 0.13)
      b(lemon, 0.52, 2.33, 0, 0.07, 0.68, 0.07).rotation.z = -0.43
      p(ink, 0.68, 2.66, 0, 0.18)
    } else if (active === 5 && site === 17) {
      car(g, mint)
      b(blue, -0.48, 1.5, 0, 1.36, 0.19, 1.62)
      p(ink, 0.65, 0.32, 0.87, 0.34, 0.34, 0.14)
      b(red, 0.65, 0.81, 0.9, 0.54, 0.23, 0.31)
      b(ink, 0.65, 1.25, 0.92, 0.09, 0.82, 0.09)
      b(ink, 0.65, 1.59, 0.92, 0.64, 0.08, 0.08)
    } else if (site % 4 === 1) car(g, active === 5 ? lemon : c, true)
    else if (active === 5 && site % 4 === 2) {
      b(blue, 0, 1.54, 0, 0.14, 3.08, 0.14)
      b(cream, 0, 2.83, 0, 1.88, 1.23, 0.13)
      b(red, 0, 2.67, 0.08, 0.67, 0.56, 0.05)
      b(cream, 0, 2.68, 0.12, 0.56, 0.45, 0.04)
      p(red, 0, 2.39, 0.54, 0.47, 0.47, 0.47, hoop).rotation.x = Math.PI / 2
      p(0xff7c2f, 0.31, 0.38, 0.48, 0.38)
    } else {
      const h = active === 4 ? 2.8 + (site % 3) * 0.51 : 2.1
      b(c, 0, h / 2, 0, 1.96, h, 1.61)
      b(active === 4 ? ink : red, 0, h, 0, 2.24, 0.18, 1.95)
      for (const i of [-1, 1])
        for (let y = 1.34; y < h; y += 0.91) {
          b(0x284260, i * 0.48, y, 0.83, 0.64, 0.58, 0.08)
          b(lemon, i * 0.99, y, 0, 0.05, 0.52, 0.7)
        }
      b(ink, 0, 0.53, 0.86, 0.67, 1.06, 0.1)
      for (let i = -3; i <= 3; i++)
        b(
          i % 2 ? cream : active === 4 ? mint : lemon,
          i * 0.3,
          1.81,
          1.06,
          0.3,
          0.16,
          0.73,
        ).rotation.x = 0.28
      if (active === 5) {
        b(bark, 0, 0.73, 1.13, 1.95, 0.38, 0.35)
        for (let i = -3; i <= 3; i++)
          b(
            [mint, red, blue][(i + 3) % 3],
            i * 0.27,
            1.06,
            1.13,
            0.18,
            0.33,
            0.21,
          )
        b(ink, 0, 2.67, 0, 2.83, 0.04, 0.04)
        b(blue, -0.85, 1.03, -1.07, 1.38, 2.06, 1.34)
        for (let j = 0; j < 8; j++)
          b(
            j % 2 ? 0x9eb7ca : 0x557792,
            -1.55 + j * 0.2,
            2.13,
            -1.07,
            0.21,
            0.13,
            1.58,
          )
        b(lemon, -1.57, 1.34, -1.14, 0.06, 0.65, 0.71)
        b(ink, 0, 0.91, -0.83, 0.77, 1.82, 0.15)

        for (let i = -2; i <= 2; i++)
          b(i % 2 ? cream : blue, i * 0.49, 2.47, 0, 0.37, 0.44, 0.05)
      } else b(mint, 0, h + 0.27, 0, 1.65, 0.28, 0.25)
    }
  } else if (active === 3) {
    if (k === 0) {
      b(ink, 0, 0.13, 0, 1.37, 0.26, 1.37)
      p(0xff6820, 0, 1.06, 0, 0.72, 1.88, 0.72, cone)
      p(cream, 0, 0.94, 0, 0.45, 0.19, 0.45, stick)
    }
    if (k === 1) car(g, red)
    if (k === 2) {
      p(red, 0, 0.75, 0, 0.79)
      p(lemon, 0, 0.75, 0, 0.8, 0.29, 0.8)
      p(cream, 0, 1.46, 0, 0.36, 0.1, 0.36)
    }
    if (k === 3) {
      p(bark, 0, 0.95, 0, 0.93, 0.53, 0.43)
      p(lemon, 0.63, 1.56, 0, 0.48, 0.64, 0.39)
      b(red, 0, 0.18, 0, 2.1, 0.2, 0.48)
      for (let i of [-1, 1]) {
        b(bark, i * 0.56, 0.52, 0, 0.17, 0.86, 0.21)
        p(ink, 0.77, 1.68, 0.36 * i, 0.072)
      }
    }
    if (k === 4) {
      b(blue, 0, 0.76, 0, 1.5, 1.5, 1.4)
      b(lemon, 0, 1.56, 0, 1.67, 0.26, 1.51)
      b(cream, 0, 0.85, 0.71, 0.6, 0.58, 0.06)
    }
  } else if (active === 4) {
    if (k === 4) car(g, lemon)
    if (k === 0) {
      b(ink, 0, 0.63, 0, 0.24, 1.27, 0.24)
      b(blue, 0, 1.54, 0, 1.24, 1.08, 1)
      b(ink, 0, 1.65, 0.53, 0.83, 0.18, 0.07)
    }
    if (k === 1) {
      b(red, 0, 1.25, 0, 1.64, 2.5, 1.24)
      b(ink, 0, 1.6, 0.64, 1.34, 1.36, 0.06)
      for (let i = 0; i < 9; i++)
        b(
          [blue, lemon, mint][i % 3],
          (i % 3) * 0.4 - 0.4,
          1.16 + Math.floor(i / 3) * 0.42,
          0.69,
          0.25,
          0.32,
          0.06,
        )
    }
    if (k === 2) {
      p(ink, 0, 1.32, 0, 0.14, 2.66, 0.14, stick)
      p(lemon, 0, 2.63, 0, 0.51)
      p(ink, 0, 3.09, 0, 0.69, 0.42, 0.69, cone)
    }
    if (k === 3) {
      p(red, 0, 0.79, 0, 0.53, 1.58, 0.53, stick)
      p(red, 0, 1.56, 0, 0.6, 0.35, 0.6)
      b(red, 0, 1, 0, 1.64, 0.39, 0.39)
      p(cream, 0, 1, 0.55, 0.27)
    }
  } else {
    if (k === 0) {
      b(cream, 0, 0.85, 0, 1.41, 0.17, 1.27)
      for (let x of [-1, 1])
        for (let z of [-1, 1])
          b(cream, x * 0.59, 0.45, z * 0.51, 0.16, 0.9, 0.16)
      for (let i = -2; i <= 2; i++)
        b(cream, i * 0.29, 1.37, -0.52, 0.17, 1.18, 0.13)
      b(cream, 0, 1.99, -0.52, 1.46, 0.21, 0.18)
    }
    if (k === 1) {
      p(blue, 0, 0.91, 0, 0.74, 1, 0.74)
      p(blue, 0, 1.86, 0, 0.39, 0.29, 0.39, stick)
      p(lemon, 0, 2, 0, 0.15)
    }
    if (k === 2) {
      p(mint, 0, 0.11, 0, 0.68, 0.12, 0.68)
      b(cream, 0, 0.84, 0, 0.16, 1.6, 0.16)
      p(blue, 0, 1.8, 0, 0.86, 0.86, 0.86, hoop)
      for (let i = 0; i < 3; i++) {
        let a = i * 2.094
        p(
          mint,
          0.38 * Math.sin(a),
          1.8 + 0.38 * Math.cos(a),
          0,
          0.23,
          0.43,
          0.12,
        ).rotation.z = -a
      }
      p(cream, 0, 1.8, 0.08, 0.21)
    }
    if (k === 3) {
      p(red, 0, 0.56, 0, 0.74, 1.12, 0.74, stick)
      p(blue, 0, 1.13, 0, 0.68, 0.04, 0.68)
      p(cream, 0, 1.14, 0, 0.75, 0.75, 0.75, hoop).rotation.x = Math.PI / 2
    }
    if (k === 4) {
      b(cream, 0, 0.83, 0, 1.24, 1.66, 1.13)
      p(blue, 0, 2.16, 0, 0.62, 0.75, 0.62)
      for (let i of [-1, 1])
        b(i === 1 ? red : blue, i * 0.22, 1.17, 0.66, 0.21, 0.21, 0.21)
    }
  }
  return g
}
const weaponPaint = new Map()
export function outfitWorld(g, map) {
  if (!map) return
  const c = themes[map][3],
    d = g.userData
  if (map === 1) {
    part(g, bark, 0, 2.11, 0, 1.22, 0.09, 0.96)
    part(g, 0xe99035, 0, 2.33, 0, 0.75, 0.46, 0.64, stick)
  } else if (map === 2) {
    part(g, blue, 0, 2, 0, 0.86, 0.56, 0.69)
    part(g, cream, 0, 2.58, 0, 0.22)
    for (let i of [-1, 1]) part(g, cream, i * 0.82, 1.66, 0, 0.24, 0.35, 0.29)
  } else if (map === 3) {
    box(g, 0x5688bf, 0, 1.69, 0, 1.85, 1.52, 1.27)
    box(g, ink, 0, 1.62, 0.66, 1.5, 0.68, 0.1)
    for (const i of [-1, 1])
      box(g, mint, i * 0.34, 1.64, 0.74, 0.21, 0.34, 0.06)
    part(g, red, 0, 2.57, 0, 0.18)
  } else if (map === 4) {
    part(g, lemon, 0, 1.96, 0, 0.98, 0.52, 0.78)
    box(g, blue, 0, 1, -0.66, 1.34, 1.38, 0.7)
    box(g, ink, 0, 1.91, 0.56, 1.53, 0.13, 0.56)
  } else {
    part(g, red, 0, 1.94, 0, 0.94, 0.17, 0.74, stick)
    part(g, blue, 0, 0.8, 0, 0.55, 0.42, 0.48)
    box(g, cream, 0, 0.8, 0.48, 0.12, 0.34, 0.04)
  }
  if (!d.mallet) return
  const m = d.mallet,
    t = d.cannon
  if (map >= 4) {
    m.clear()
    part(m, map === 4 ? ink : bark, 0, 0.66, 0, 0.085, 1.94, 0.085, stick)
    if (map === 4) part(m, red, 0, 1.32, 0, 0.14, 1.21, 0.14, stick)
    else
      for (let i = -4; i <= 4; i++)
        part(
          m,
          lemon,
          i * 0.061,
          1.62,
          0,
          0.042,
          1.3,
          0.043,
          stick,
        ).rotation.z = -i * 0.06
  } else
    m.children.slice(1).forEach((child, i) => {
      const tint = i === 0 ? c : map === 3 ? red : cream
      if (!weaponPaint.has(tint))
        weaponPaint.set(tint, new T.MeshStandardMaterial({ color: tint }))
      child.material = weaponPaint.get(tint)
    })
  if (map === 5) {
    t.clear()
    missile(t, 5)
    t.scale.setScalar(1.75)
  } else {
    part(t, c, 0, 0, 0.78, 0.29)
    part(t, c, 0, 0, 0, 0.31, 0.33, 0.48)
  }
}
export function missile(g, map) {
  const c = themes[map][3]
  if (map === 5) {
    part(g, red, 0, 0, 0, 0.24, 0.07, 0.54)
    for (const i of [-1, 1])
      box(g, lemon, 0.09 * i, 0.1, 0.12, 0.065, 0.09, 0.4).rotation.y =
        -i * 0.51
  } else {
    part(g, c, 0, 0, 0, 0.32, map === 1 ? 0.49 : 0.32, 0.32, chunk)
    if (map === 1)
      for (const i of [-1, 1]) part(g, mint, i * 0.29, 0, 0, 0.14, 0.22, 0.14)
    if (map === 3) part(g, blue, 0, 0.32, 0, 0.12, 0.17, 0.12, cone)
  }
}
const actors = []
export function atmosphere(s, r, reduced) {
  const live = festival(s.time),
    t = s.time,
    chicken = s.map === 5
  const count = chicken ? 9 : live ? (s.map === 2 || s.map === 0 ? 55 : 12) : 0
  for (let i = 0; i < Math.max(count, actors.length); i++) {
    let g = actors[i]
    if (i >= count) {
      g.visible = false
      continue
    }
    if (!g) actors[i] = g = group(scene)
    if (g.userData.map !== s.map) {
      g.clear()
      g.scale.setScalar(1)
      g.userData.map = s.map
      if (chicken) {
        part(g, cream, 0, 0.34, 0, 0.33, 0.32, 0.41)
        part(g, cream, 0, 0.64, 0.24, 0.2)
        part(g, red, 0, 0.85, 0.24, 0.1, 0.18, 0.11)
        part(g, lemon, 0, 0.64, 0.45, 0.1, 0.08, 0.13)
      } else if (s.map === 4) {
        car(g, i % 2 ? red : lemon)
        g.scale.setScalar(0.67)
      } else if (s.map === 3) district(g, 2)
      else if (s.map === 1) part(g, bark, 0, 0.45, 0, 0.54, 0.49, 0.53, chunk)
      else
        part(g, s.map === 0 ? 0xff9bbf : cream, 0, 0, 0, 0.14, 0.1, 0.15, chunk)
    }
    g.visible = true
    const a =
      i * 2.4 +
      (reduced ? 0 : t * (s.map === 4 ? 0.38 : chicken ? 0.037 : 0.23))
    const y = s.map === 4 ? 0 : 0.95 * Math.sin(i * 5.12),
      w = Math.sqrt(1 - y * y)
    const n = V(w * Math.sin(a), y, w * Math.cos(a))
    if (chicken && !reduced)
      for (const p of s.players)
        if (!p.ghost && p.k < 0 && n.distanceTo(p.n) * r < 2.8)
          n.addScaledVector(n.clone().sub(p.n), 0.69).normalize()
    place(
      g,
      n,
      r +
        (reduced
          ? 0
          : s.map === 3
            ? Math.abs(Math.sin(t * 4 + i)) * 2
            : chicken
              ? 0.1 * Math.abs(Math.sin(t * 12))
              : s.map === 0 || s.map === 2
                ? 1.4 + Math.cos(a * 4)
                : 0),
    )
    if (s.map === 4) g.rotateY(a)
    else if (!reduced) g.rotateY(t + i)
  }
}
