export const worlds = [
  {
    title: 'Blossom Brook',
    hint: 'Follow the stepping stones through the cherry groves.',
    sky: ['#9564cc', '#493583', '#292159', '#14102e'],
    land: [0x95d74d, 0x78c94f, 0xa1db5b],
    track: 0xffce84,
    edge: 0xffea95,
    water: 0x40cae1,
    shadow: 0x579b44,
    props: ['Cedar', 'Hydrangea', 'Toadstool', 'Boulder', 'Cherry'],
  },
  {
    title: 'Sunset Mesa',
    hint: 'Use the sandstone ridges for cover along the winding canyon.',
    sky: ['#fd9468', '#b5496a', '#492653', '#1b1239'],
    land: [0xe79a54, 0xd97c42, 0xf6ad63],
    track: 0xffdd95,
    edge: 0xad543a,
    water: 0xc2653f,
    shadow: 0xb56340,
    props: ['Cactus', 'Agave', 'Barrel cactus', 'Red rock', 'Hoodoo'],
  },
  {
    title: 'Frostlight',
    hint: 'Look for crystal clusters by the frozen lakes.',
    sky: ['#55d4ca', '#21629b', '#18295f', '#0b1439'],
    land: [0xe3f3ff, 0xc5e6f9, 0xf5f6ff],
    track: 0xabc6f4,
    edge: 0x88d8fb,
    water: 0x58b9e9,
    shadow: 0x91b5db,
    props: ['Snow pine', 'Frost bush', 'Ice bloom', 'Glacier', 'Crystal'],
  },
  {
    title: 'Recess Rumble',
    hint: 'Jump on the striped trampolines for extra height.',
    sky: ['#79f0fa', '#39a5db', '#6162d1', '#232068'],
    land: [0x80dc94, 0x56c49d, 0x9be488],
    track: 0xffea90,
    edge: 0xffdf9b,
    water: 0xff987a,
    shadow: 0x398e79,
    props: ['Cone', 'Toy car', 'Ball', 'Rocking horse', 'Toy bin'],
  },
  {
    title: 'Downtown Dash',
    hint: 'Jump on a blue metro entrance to cross town.',
    sky: ['#e685df', '#8441b8', '#272562', '#100f2d'],
    land: [0x8a99ba, 0x8794ac, 0x9daac7],
    track: 0x4e536d,
    edge: 0xfac769,
    water: 0x474762,
    shadow: 0x545471,
    props: ['Mailbox', 'Vending machine', 'Streetlight', 'Hydrant', 'Taxi'],
  },
  {
    title: 'Barangay Bash',
    hint: 'Watch the chickens scatter near the sari-sari stores.',
    sky: ['#ffdd76', '#ff876e', '#9f427b', '#462454'],
    land: [0xeda873, 0xee9564, 0xffc18c],
    track: 0xffdfae,
    edge: 0x89cacf,
    water: 0x519fb6,
    shadow: 0xb76c4b,
    props: ['Monobloc', 'LPG tank', 'Fan', 'Balde', 'Water dispenser'],
  },
]
export const themes = [
  ['Acorn cannon', 'Bonker', 'Blossom storm', 0xffaf49, 'Forest scout'],
  ['Cactus launcher', 'Mallet', 'Tumbleweed run', 0x68d873, 'Desert ranger'],
  ['Snowball cannon', 'Ice hammer', 'Snowstorm', 0x92ebff, 'Ice explorer'],
  ['Water balloons', 'Inflatable', 'Ball invasion', 0x28beff, 'Toy robot'],
  ['Paint blaster', 'Baton', 'Rush hour', 0xff4cb2, 'Delivery rider'],
  ['Tsinelas', 'Walis', 'Brownout', 0xff4938, 'Basketball captain'],
]
export const festival = (t) => t >= 0 && t % 56 >= 8 && t % 56 < 16
export function mapIndex(key, previous) {
  if (key === 'cycle' || key === undefined)
    return previous === undefined
      ? Math.floor(Math.random() * worlds.length)
      : (previous + 1) % worlds.length
  const n = Number(key)
  return Number.isInteger(n) && worlds[n] ? n : 0
}
// Continuous fields in 3D avoid seams at the poles or the date line.
export function terrain(n, map) {
  const { x, y, z } = n
  if (map === 3)
    return { track: Math.abs(y), channel: Math.abs(Math.abs(z) - 0.56) - 0.12 }
  if (map === 4)
    return {
      track: Math.abs(x),
      channel: Math.min(Math.abs(y), Math.abs(z)) - 0.092,
    }
  if (map === 5)
    return {
      track: Math.min(Math.abs(y + 0.08 * Math.cos(8 * z)), Math.abs(x)),
      channel: Math.abs(z + 0.15 * Math.sin(5 * x)) - 0.055,
    }
  const stream = y + 0.21 * Math.sin(6 * x + 2 * z) + 0.07 * Math.sin(8 * z)
  const ridge = x - 0.24 * Math.sin(5 * y + z * 3)
  const pool =
    Math.sin(5 * x + 2 * y) * Math.cos(z * 6 - y * 3) +
    0.35 * Math.sin(7 * y + x)
  const track =
    map === 1 ? Math.abs(ridge) : Math.abs(z + 0.13 * Math.sin(y * 8 + x * 2))
  const channel =
    map === 0
      ? Math.abs(stream) - 0.084
      : map === 1
        ? Math.abs(Math.abs(ridge) - 0.31) - 0.072
        : 0.67 - pool
  return { track, channel }
}
export function spawnCover(map, i, random) {
  // Pairs flanking trails, canyon walls and ice shores interspersed with wild cover.
  for (let trial = 0; trial < 85; trial++) {
    const n = random(),
      { track, channel } = terrain(n, map)
    if (
      trial > 55 ||
      (channel > 0.015 &&
        track > 0.064 &&
        (i % 3 === 0 || (map === 0 ? track < 0.25 : channel < 0.19)))
    )
      return n
  }
}
