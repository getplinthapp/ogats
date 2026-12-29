import { makePlayer, round, step } from './game.js'
const samples = Number(process.argv[2] || 30)
for (
  let n = Number(process.argv[7] || 2);
  n <= Number(process.argv[8] || 8);
  n++
) {
  let wins = 0,
    seconds = 0,
    caught = 0
  for (let i = 1; i <= samples; i++) {
    let seed = Number(process.argv[3] || 1) * 12345 + n * 500 + i
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let s = round(
      Array.from({ length: n }, (_, j) => makePlayer('p' + j, 'Bot', true)),
      'p0',
      process.argv[4] || 'tuned',
      Number(process.argv[6] ?? (i - 1) % 6),
    )
    s.difficulty = process.argv[5] || 'normal'
    s.players.forEach((p, j) => (p.persona = (i + j) % 7))
    while (!s.end) step(s, {}, 1 / 60)
    wins += Number(s.end === 'Seeker wins!')
    seconds += s.time
    caught += s.players.filter((p) => p.ghost).length
  }
  console.log(
    n,
    wins + '/' + samples,
    'seeker wins',
    Math.round(seconds / samples) + 's',
    (caught / samples).toFixed(2),
    'caught',
  )
}
