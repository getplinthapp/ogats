// Generate a fresh app-shell cache for any change to the build or its worker.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
const source = readFileSync('worker.js', 'utf8')
const files = readdirSync('dist', { recursive: true })
  .map((path) => path.replaceAll('\\', '/'))
  .filter((path) => path !== 'sw.js' && statSync('dist/' + path).isFile())
  .sort()
const hash = createHash('sha256').update(source)
for (const file of files) hash.update(file).update(readFileSync('dist/' + file))
writeFileSync(
  'dist/sw.js',
  'const version="' +
    hash.digest('hex').slice(0, 20) +
    '", files=' +
    JSON.stringify(files) +
    ';\n' +
    source,
)
