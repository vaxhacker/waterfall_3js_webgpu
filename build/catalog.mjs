// Reuse the application's link encoder, metadata and duration calculation.
// A generated index keeps the static GitHub catalog independent of WebGPU.
import { build } from 'esbuild'
import { brand } from './identity.mjs'
import { sceneReview } from './scene-review.mjs'
import { macroGuide } from './macro-guide.mjs'
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { sceneCatalog } from './packages/waterfall-core/src/sim/scene-search'
      export { tourDuration, tours } from './packages/waterfall-core/src/sim/tours'
      export { playSite, presetURL, tourURL } from './packages/waterfall-core/src/sim/share'
      export { controls, preset } from './packages/waterfall-core/src/sim/settings'
      export { macros } from './packages/waterfall-core/src/sim/macros'
      export { macroPresets } from './packages/waterfall-core/src/sim/macro-presets'
      export { note } from './packages/waterfall-core/src/sim/gallery'
    `,
    resolveDir: process.cwd(),
  },
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  bundle: true,
  write: false,
  loader: { '.bin': 'binary' },
})
const moduleUrl = `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
const {
  macros,
  macroPresets,
  controls,
  sceneCatalog: getSceneCatalog,
  tourDuration,
  tours,
  playSite,
  presetURL,
  tourURL,
  preset,
  note,
} = await import(moduleUrl)
const sceneCatalog = getSceneCatalog()

function cell(value) {
  return String(value).replaceAll('|', '&#124;').replaceAll('\n', ' ').trim()
}
const links = new Set()
function link(title, url) {
  assert.ok(!links.has(url), `Duplicate URL for ${title}`)
  links.add(url)
  return `[${cell(title)}](${url})`
}
const lines = [
  `# ${brand.name} · Scene and tour index`,
  '',
  `[Open the simulator](${playSite}) · [See the whole gallery](../renders/Gallery.webp) · [Controls](GUIDE.md#controls) · [Back to the README](../README.md)`,
  '',
  'Open a tour for timed playback, or choose a scene below to explore it at your own pace. Audio starts muted. Some scenes contain flashes, lightning, camera motion or rapidly changing patterns.',
  '',
  'Tour lengths cover one pass. A tour can customize lighting, timing, sound and controls for each shot. Opening a scene directly loads its starting preset.',
  '',
  `## Tours`,
  '',
  '| Play | Time | Cues | First shot | Last shot |',
  '| --- | ---: | ---: | --- | --- |',
]
for (const tour of tours) {
  const cues = tour.cues
  const title = link(tour.name, await tourURL(tour))
  lines.push(
    `| ${title} | ${tourDuration(tour)} | ${cues.length} | ${cell(cues[0].scene)} | ${cell(cues.at(-1).scene)} |`,
  )
}
const groups = new Set(sceneCatalog.map((s) => s.group))
lines.push(
  '',
  '## Scenes',
  '',
  `Use Find in your browser to search ${sceneCatalog.length} scenes across ${groups.size} collections. Numbers match the in-app library. A lightning marker means the preset enables lightning. Other flashes are possible in heavily stylized shots.`,
)
for (const group of groups) {
  lines.push(
    '',
    `### ${group}`,
    '',
    '| No. | Open scene | Liquid | Look | What to watch |',
    '| ---: | --- | --- | --- | --- |',
  )
  for (const scene of sceneCatalog.filter((s) => s.group === group)) {
    const { index, name, liquid, flashes } = scene
    const label = link(name, presetURL(index)) + (flashes ? ' ⚡' : '')
    lines.push(
      `| ${index + 1} | ${label} | ${cell(liquid)} | ${cell(preset(index).look)} | ${cell(note(name) || scene.description)} |`,
    )
  }
}
assert.equal(links.size, tours.length + sceneCatalog.length)
const text = `${lines.join('\n')}\n`
if (process.argv.includes('--check')) {
  if ((await readFile('docs/CATALOG.md', 'utf8')) !== text)
    throw new Error('The catalog changed. Run npm run catalog.')
} else await writeFile('docs/CATALOG.md', text)
await sceneReview({ sceneCatalog, presetURL, tours, cell }, process.argv.includes('--check'))
await macroGuide(
  { sceneCatalog, preset, presetURL, cell, macros, macroPresets, controls },
  process.argv.includes('--check'),
)
// The in-app Help page and the repository use the same release notes.
const releases = JSON.parse(await readFile('packages/waterfall-core/src/releases.json', 'utf8'))
const pkg = JSON.parse(await readFile('package.json', 'utf8'))
assert.equal(releases[0].version, pkg.version, 'Record the changes in packages/waterfall-core/src/releases.json')
assert.equal(new Set(releases.map(r => r.version)).size, releases.length)
const notes = [
  '# WaterfallSim changes', '',
  `[Play](${playSite}) · [Studio map](../STUDIO-MAP.md) · [Release checklist](STUDIO-CHECKLIST.md)`, '',
  ...releases.flatMap(r => [
    `## ${r.version} · ${r.title}`, '', ...r.changes.map(item => '- ' + item), '',
  ]),
].join('\n')
const changelog = 'docs/release/CHANGES.md'
if (process.argv.includes('--check')) {
  assert.equal(await readFile(changelog, 'utf8'), notes, 'Refresh Changes with npm run catalog')
} else await writeFile(changelog, notes)
// The simulator guide says how many scenes there are.
const front = await readFile('WATERFALLSIM.md', 'utf8')
const counted = front.replace(/Browse \d+ scenes/, `Browse ${sceneCatalog.length} scenes`)
if (process.argv.includes('--check')) {
  assert.ok(front === counted, 'Refresh the simulator guide with npm run catalog')
} else await writeFile('WATERFALLSIM.md', counted)
console.log(`${sceneCatalog.length} scenes · ${tours.length} tours · ${links.size} unique links`)
