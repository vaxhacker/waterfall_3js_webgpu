// Generate a stand-alone microphone study with the real terrain and its
// shipped still. The release build does not load this page or its assets.
import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

await mkdir('.cache', { recursive: true })
const folder = 'docs/reviews/field-listening'
await build({
  entryPoints: [`${folder}/response.mjs`],
  outfile: '.cache/field-response.mjs',
  bundle: true, platform: 'node', target: 'es2022', format: 'esm',
  loader: { '.wgsl': 'text', '.bin': 'binary', '.webp': 'empty' },
})
const { scene } = await import('../.cache/field-response.mjs')
const takes = [{ name: 'Flowing water', audio: (await readFile('packages/waterfall-core/public/audio/water.wav')).toString('base64') }]
const catalog = JSON.parse(await readFile('packages/waterfall-core/src/sim/field-recordings.json', 'utf8'))
for (const file of ['waterfall', 'spillway', 'canopy', 'cistern', 'shore', 'breakwater']) {
  const { name } = catalog.find(take => take.file === file)
  takes.push({ name, audio: (await readFile(`packages/waterfall-core/public/audio/field/${file}.mp3`)).toString('base64') })
}
const html = (await readFile(`${folder}/study.html`, 'utf8'))
  .replace('LOGO_DATA', (await readFile('packages/waterfall-core/src/ui/waterfall.svg')).toString('base64'))
  .replace('IMG_DATA', (await readFile(`packages/waterfall-core/public/gallery/${scene.file}.webp`)).toString('base64'))
  .replace('SCENE_DATA', JSON.stringify(scene))
  .replace('TAKES_DATA', JSON.stringify(takes))
  .replace('PLAYER_CODE', await readFile(`${folder}/player.js`, 'utf8'))
await writeFile('.cache/field-listening.html', html)
console.log('Open .cache/field-listening.html')
