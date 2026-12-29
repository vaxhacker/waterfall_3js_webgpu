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
  await writeFile(outdir + '/index.html', html.replace('</body>', '<script defer src="tools.js"></script></body>'))
}
console.log('Built', [...hosts].join(', '), 'from', inputs.length, 'inputs')

// Small hosts must stand alone. Bundle Duet into one file for file:// use.
for (const name of ['waterfall', 'video', 'mixer', 'notes', 'input', 'tools', 'duet']) {
  const desktop = name === 'duet'
  const entry = desktop ? 'examples/mixer/desktop.ts' : name === 'tools' ? 'examples/tools.ts' : 'examples/' + name + '/main.ts'
  const { metafile: demo, outputFiles } = await build({
    ...development(outdir, litStyles), entryPoints: { [name]: entry }, metafile: true,
    write: write && !desktop, minify: desktop,
  })
  for (const path of Object.keys(demo.inputs)) {
    if (path === entry || path === sharedInteraction) continue
    if ((desktop || name === 'mixer') && /^examples\/mixer\/(?:main|transport)\.ts$/.test(path)) continue
    assert.ok(path.startsWith('node_modules/'), path)
    if (name === 'video') assert.doesNotMatch(path, /\/(?:lab|settings)\.ts$|\/src\/ui\//)
    if (desktop) assert.doesNotMatch(path, /\/src\/(?:lab\.ts|gpu\/|sim\/settings\.ts|ui\/(?:app-directory|apps|studio-window)\.ts)/)
  }
  if (desktop) {
    assert.equal(outputFiles.length, 1)
    assert.ok(Object.keys(demo.inputs).some(path => path.endsWith('/ui/desktop.ts')))
    assert.ok(Object.keys(demo.inputs).some(path => path.endsWith('/ui/desktop-window.ts')))
  }
  if (write && name !== 'tools') {
    const source = desktop ? 'mixer' : name
    let page = await readFile('examples/' + source + '/index.html', 'utf8')
    if (desktop) {
      const wallpaper = await readFile('public/preview.webp', 'base64')
      const style = (await readFile('examples/mixer/desktop.css', 'utf8')).replace('./preview.webp', 'data:image/webp;base64,' + wallpaper)
      const js = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
      page = page.replace('</style>', () => style + '</style>')
        .replace('<main></main>', '<duet-desktop><main slot="mixer"></main><aside slot="eq"></aside><aside slot="history"></aside></duet-desktop>')
        .replace('<script type="module" src="./main.js"></script>', () => `<script>${js}</script>`)
    } else {
      page = page.replace('<script type="module" src="./main.js"></script>', '<script src="' + name + '.js"></script>')
    }
    await writeFile(outdir + '/' + name + '.html', page)
  }
  console.log('Built', name, 'with', Object.keys(demo.inputs).length, 'inputs')
}
