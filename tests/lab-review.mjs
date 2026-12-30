// Recreate the offline comparison. Each pair shares a clock and an encoder.
// Use a fresh directory so incomplete or older clips cannot enter the review.
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import assert from 'node:assert/strict'

const root = resolve(process.argv[2] ?? '.cache/stokes')
assert(process.env.CASCADE_DAWN, 'Set CASCADE_DAWN to a local Dawn binding')
execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' })
await mkdir(dirname(root), { recursive: true })
await mkdir(root)
const run = (name, ...args) => execFileSync(process.execPath, ['tests/lab-' + name + '.mjs', ...args], { stdio: 'inherit' })
run('live', join(root, 'Mr. Stokes.html'))
const cards = []
for (const group of ['scene', 'isolate']) {
  const separately = group === 'isolate'
  const scenes = separately
    ? ['cold', 'lagoon', 'sheet', 'ember', 'shoal', 'veil']
    : ['cold', 'lagoon', 'coral', 'ember', 'shoal', 'veil']
  const dir = join(root, group)
  run('capture', '--out=' + dir, '--case=' + scenes.join(','), '--width=1280',
    '--warm=24', '--frames=120', '--film', ...(separately ? ['--isolate'] : []))
  for (const id of scenes) {
    const data = JSON.parse(await readFile(join(dir, id + '.json'), 'utf8'))
    const [off, on] = data.fields
    const changed = Object.keys(on).filter(k => off[k] !== on[k])
    if (separately) assert.deepEqual(changed, [data.plan.key])
    else assert(changed.length > 1)
    const { frame, files } = data.images[0]
    cards.push({ group, id, frame, files: files.map(file => group + '/' + file), src: group + '/' + id + '.mp4' })
  }
}
const page = await readFile('tests/lab-compare.html', 'utf8')
await writeFile(join(root, 'Big AB.html'), page.replace('LAB_CARDS', () => JSON.stringify(cards)))
console.log(join(root, 'Big AB.html'))
