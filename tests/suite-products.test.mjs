import assert from 'node:assert/strict'
import { readdir, readFile, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { runInNewContext, Script } from 'node:vm'
import { build } from 'esbuild'
import { launchProduct, parseProduct } from '@waterfallsuite/core'
import { productPlugin, musicOptions, musicPage, inlineMusic, simulationPage } from '@waterfallsuite/core/build'
import { brand } from '../build/identity.mjs'
import { development, page } from '../build/host.mjs'
import { litStyles } from '../build/styles.mjs'
import { previewManifest, simulationEntry, simulation, musicEntry, music } from '../build/suite.mjs'
import { workspace } from '../build/workspace.mjs'
import { musicWindow } from './midi/desk-dom.mjs'

test('each product contains only its manifest and ships with the public SDK schema', async () => {
  assert.deepEqual((await readdir('products')).sort(), [music.slug, simulation.slug])
  const schema = JSON.parse(await readFile(new URL(import.meta.resolve('@waterfallsuite/core/product.schema.json')), 'utf8'))
  assert.equal(schema.title, 'WaterfallCore product')
  for (const product of [simulation, music]) {
    assert.deepEqual(await readdir(`products/${product.slug}`), ['product.json'])
    assert.deepEqual(parseProduct(product), product)
  }
  await assert.rejects(launchProduct({ ...simulation, engine: '../private' }), /engine/)
})

test('optional SDKs live in Core and the examples own only their host files and documentation', async () => {
  const dir = 'packages/waterfall-core/extensions'
  assert.deepEqual((await readdir(dir)).sort(), ['4x', 'cala', 'calculator', 'donut', 'map'])
  for (const name of await readdir(dir)) {
    const manifest = JSON.parse(await readFile(`${dir}/${name}/package.json`, 'utf8'))
    assert.ok(Object.keys(manifest.exports).length > 0, name)
  }
  const files = await readdir('examples', { recursive: true })
  assert.deepEqual(files.filter(file => /(^|[/\\])package\.json$/.test(file)), [])
})

test('new product names and changed startup choices reach the same engine without source edits', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'suite-product-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const entry = join(dir, 'product.json')
  await assert.rejects(previewManifest(join(dir, 'bad.json')), /named product.json/)
  for (const [product, id, change] of [
    [simulation, '@waterfallsim/studio/app/launch', { scene: 5, paused: true }],
    [music, '@waterfallmusic/sdk/launch', { target: 'desk', restore: false, initialApp: false }],
  ]) {
    const options = { ...product.options, ...change }
    delete options.wordmark
    await writeFile(entry, JSON.stringify({ ...product, slug: 'sample', title: 'Custom title', options }))
    const preview = await previewManifest(entry)
    assert.equal(preview.product.title, 'Custom title')
    assert.equal(preview.entry, entry)
    const { outputFiles } = await build({
      entryPoints: [entry], plugins: [productPlugin()], write: false, bundle: true,
      format: 'cjs', external: [id],
    })
    const calls = []
    runInNewContext(outputFiles[0].text, { require(name) {
      return { launch(value) { calls.push([name, structuredClone(value)]) } }
    } })
    assert.deepEqual(calls, [[id, { ...options, title: 'Custom title', ...(product.engine === 'music' && { slug: 'sample' }) }]])
  }
})

test('page metadata, mount IDs and desktop artwork come from data and are escaped', async () => {
  const title = 'Mist </title><script>bad()</script> {{description}}'
  const options = { ...music.options, target: 'new-desk', pictures: 'new-art', wallpapers: { '</script>': 'jade-monsoon' } }
  const workstation = await musicPage({ ...music, title, options }, { alias: workspace })
  const simulator = await simulationPage({ ...simulation, title }, { brand, version: '1', waterfall: '', styles: '' })
  for (const html of [workstation, simulator]) {
    assert.ok(html.includes('Mist &lt;/title&gt;'))
    assert.ok(!html.includes('<script>bad()'))
    assert.ok(html.includes('{{description}}'))
  }
  assert.ok(workstation.includes('id="new-desk"'))
  assert.ok(workstation.includes('id="new-art"'))
  assert.ok(workstation.includes('wallpapers/jade-monsoon-small.webp'))
  assert.ok(!workstation.includes('wallpapers/hidden-sanctuary.webp'))
  const preview = await page('1.2.3', true)
  assert.ok(!preview.includes('cover.styles'))
  assert.ok(preview.includes('.boot{'))
  assert.match(preview, /<title>WaterfallSim — Waterfall Simulator<\/title>/)
})

test('inline Music keeps standalone assets local and uses an explicit base for a shared site', async () => {
  const script = 'globalThis.booted = true'
  const local = await inlineMusic(music, script, { alias: workspace })
  assert.ok(!local.includes('<base '))
  assert.ok(!local.includes('src="./main.js"'))
  assert.ok(local.includes('<script>' + script + '</script>'))
  const hosted = await inlineMusic(music, script, { alias: workspace, base: '../../' })
  assert.equal(hosted.replace('<base href="../../">', ''), local)
  await assert.rejects(inlineMusic(music, script, { alias: workspace, base: '//elsewhere/' }), /relative asset/)
})

test('the hosted Music page checks the same catalog assets as the offline edition', async () => {
  const options = { ...music.options, wallpapers: { Dusk: 'missing-artwork' } }
  await assert.rejects(musicPage({ ...music, options }, { alias: workspace }), /missing-artwork\.webp/)
})

for (const entry of [musicEntry, simulationEntry]) {
  test(`${entry} builds with the public engine and no example or sibling desktop`, async t => {
    const desk = entry === musicEntry
    const { metafile, outputFiles } = await build({
      ...development('.cache/suite-check', litStyles),
      ...(desk && musicOptions(workspace)),
      entryPoints: { app: entry }, write: false, metafile: true,
    })
    const paths = Object.keys(metafile.inputs)
    assert.ok(paths.includes(entry))
    assert.ok(paths.includes(desk ? 'packages/waterfall-core/music/waterfallmusic/launch.ts' : 'packages/waterfall-core/src/launch.ts'))
    for (const path of paths) {
      assert.ok(!path.startsWith('examples/'), path)
      assert.ok(!path.startsWith('packages/waterfall-core/extensions/'), path)
      if (desk) assert.doesNotMatch(path, /^packages\/waterfall-core\/src\/(?:lab\.ts|launch\.ts|materials\/field\.bin|ui\/instrument-studios\.ts)$/)
      else assert.ok(!path.startsWith('packages/waterfall-core/music/'), path)
    }
    assert.equal(metafile.outputs['.cache/suite-check/app.js'].entryPoint, entry)
    if (desk) await t.test('the manifest opens Music and keeps one transport with MIDI Mixer closed', async () => {
      const page = await musicPage(music, { alias: workspace })
      const { dom, window, errors } = musicWindow(page)
      const { document } = window
      try {
        // Run the opening script and the real product bundle before DOMContentLoaded.
        window.eval(document.querySelector('script:not([type])').textContent)
        new Script(outputFiles[0].text).runInContext(dom.getInternalVMContext())
        const host = await window.waterfallMusicReady
        assert.ok(host)
        assert.equal(host, window.waterfallMusic)
        assert.equal(document.querySelector('music-opening'), null)
        assert.equal(document.getElementById(music.options.pictures), null)
        const { initialApp, target } = music.options
        assert.ok(document.getElementById(target).contains(host.shell.getRootNode().host))
        if (initialApp === false) assert.ok(!host.desktop.active)
        else if (host.desktop.apps.some(app => app.id === initialApp)) assert.ok(host.desktop.isOpen(initialApp))
        const channel = host.project.addMidiTrack()
        host.desktop.close('midi')
        await host.windows.open(channel)
        assert.equal(host.desktop.active, host.windows.idOf(channel))
        await host.shell.updateComplete
        assert.ok(!host.desktop.isOpen('midi'))
        const root = host.shell.shadowRoot
        assert.ok(root.querySelector('desktop-window[data-guest]'))
        const bars = root.querySelectorAll('music-dock > music-toolbar')
        assert.equal(bars.length, 1)
        assert.equal(bars[0].transport, host.transport)
        assert.equal(host.transport.playing, false)
        assert.deepEqual(errors, [])
      } finally {
        try { window.waterfallMusic?.close() } finally { window.close() }
      }
    })
  })
}

test('an imported product.json stays data when it is not a bundle entry', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'read-product-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await writeFile(join(dir, 'product.json'), JSON.stringify(music))
  const { outputFiles } = await build({
    stdin: { contents: "import product from './product.json'; globalThis.title = product.title", resolveDir: dir },
    bundle: true, write: false, plugins: [productPlugin()],
  })
  const page = {}
  runInNewContext(outputFiles[0].text, page)
  assert.equal(page.title, music.title)
})
