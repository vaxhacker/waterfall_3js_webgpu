import assert from 'node:assert/strict'
import { readFile, realpath, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { litStyles } from '@waterfallsim/studio/styles'

const { outputFiles, metafile } = await build({
  entryPoints: ['main.ts'],
  write: false,
  bundle: true,
  minify: true,
  metafile: true,
  platform: 'browser',
  target: 'es2022',
  format: 'esm',
  plugins: [litStyles],
  loader: { '.svg': 'text', '.wgsl': 'text', '.webp': 'dataurl' },
})
const inputs = Object.keys(metafile.inputs)
const root = await realpath('.')
for (const file of inputs) {
  if (file === 'main.ts' || file === 'lit-styles:shared-interaction') continue
  assert.match(
    file,
    /^node_modules\/(?:@waterfallsim\/(?:sdk|studio|donut)|@babel\/parser|lit|lit-html|lit-element|@lit\/reactive-element|three)\//,
  )
  assert.equal(await realpath(file), root + '/' + file)
}
for (const module of [
  'studio/src/ui/desktop.ts',
  'studio/src/ui/number-field.ts',
  'studio/src/ui/preset-editor.ts',
  'studio/src/ui/library-controls.ts',
  'sdk/automation.js',
  'sdk/history.js',
  'sdk/search.js',
  'sdk/controls.js',
  'sdk/presets.js',
  'sdk/audio/fourier.js',
  'donut/desktop.ts',
]) {
  assert.ok(inputs.includes('node_modules/@waterfallsim/' + module), module)
}
assert.equal(outputFiles.length, 1)
assert.equal(Object.values(metafile.outputs)[0].imports.length, 0)
const page = await readFile('index.html', 'utf8')
const code = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
await writeFile(
  'donut.html',
  page.replace('<!--entry-->', () => '<script type="module">' + code + '</script>'),
)
console.log('Built offline Donut Simulator with', inputs.length, 'inputs')

// Check the independent numerical example in a DOM-free Node process.
const math = await build({
  entryPoints: ['headless.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'neutral',
  metafile: true,
})
for (const file of Object.keys(math.metafile.inputs)) {
  if (file === 'headless.ts') continue
  assert.match(file, /^node_modules\/@waterfallsim\/(sdk|donut)\//)
  assert.equal(await realpath(file), root + '/' + file)
}
assert.equal(Object.values(math.metafile.outputs)[0].imports.length, 0)
await writeFile('headless.mjs', math.outputFiles[0].contents)
