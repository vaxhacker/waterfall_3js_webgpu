// Runs in the generated project. There is no path back to the checkout.
import assert from 'node:assert/strict'
import { cp, readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { litStyles } from '@waterfallsim/studio/styles'
import { development, entries, startup, page } from './build/host.mjs'

const outdir = 'local'
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const html = await page(version, true)
const entryPoints = { ...entries, ...startup }
const write = !process.argv.includes('--verify')
const { metafile } = await build({
  ...development(outdir, litStyles), entryPoints, metafile: true, write,
})

const hosts = new Set(Object.values(entryPoints))
const inputs = Object.keys(metafile.inputs)
// The only virtual module is the sheet shared by the Lit controls.
const sharedInteraction = 'lit-styles:shared-interaction'
assert.ok(inputs.includes(sharedInteraction), 'Missing shared interaction styles')
for (const path of inputs) {
  if (hosts.has(path) || path === sharedInteraction) continue
  assert.match(path, /^node_modules\/(?:@waterfallsim\/(?:studio|sdk)|@babel\/parser|@breezystack\/lamejs|lit|lit-html|lit-element|@lit\/reactive-element|three)\//)
}
for (const [id, file] of Object.entries(entryPoints)) {
  assert.equal(metafile.outputs[outdir + '/' + id + '.js']?.entryPoint, file)
}
for (const output of Object.values(metafile.outputs)) {
  assert.ok(!output.imports.some(item => item.external), 'Unresolved runtime dependency')
}
for (const name of ['sdk', 'studio']) {
  assert.ok(inputs.some(path => path.startsWith('node_modules/@waterfallsim/' + name + '/')))
}
assert.ok(html.includes('<cascade-lab>') && !html.includes('{{cover.'))
for (const name of Object.keys(entries)) assert.ok(html.includes('"' + name + '.js"'))
if (write) {
  await cp('public', outdir, { recursive: true })
  await cp('LICENSE', outdir + '/LICENSE.txt')
  await writeFile(outdir + '/index.html', html)
}
console.log('Built', [...hosts].join(', '), 'from', inputs.length, 'inputs')

// Bundle the two smaller hosts separately. Neither may reach the main app.
for (const name of ['waterfall', 'video']) {
  const entry = 'examples/' + name + '/main.ts'
  const { metafile: demo } = await build({
    ...development(outdir, litStyles), entryPoints: { [name]: entry }, metafile: true, write,
  })
  for (const path of Object.keys(demo.inputs)) {
    if (path === entry || path === sharedInteraction) continue
    assert.ok(path.startsWith('node_modules/'), path)
    if (name === 'video') assert.doesNotMatch(path, /\/(?:lab|settings)\.ts$|\/src\/ui\//)
  }
  if (write) await cp('examples/' + name + '/index.html', outdir + '/' + name + '.html')
  console.log('Built', name, 'with', Object.keys(demo.inputs).length, 'inputs')
}
