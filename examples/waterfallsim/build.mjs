// Runs in the generated project. There is no path back to the checkout.
import assert from 'node:assert/strict'
import { cp, readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { studioAudio } from '@waterfallsim/studio/audio-archive'
import { litStyles } from '@waterfallsim/studio/styles'
import { development, entries, startup, page, mixerPage } from './build/host.mjs'

const outdir = 'local'
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const html = await page(version, true)
const entryPoints = { ...entries, ...startup }
const write = !process.argv.includes('--verify')
const { metafile } = await build({
  ...development(outdir, litStyles),
  entryPoints,
  metafile: true,
  write,
})

const hosts = new Set(Object.values(entryPoints))
const inputs = Object.keys(metafile.inputs)
// Check the simulator itself and all standalone hosts. A second copy of the
// language breaks Fields and ScriptFunction identity across the packages.
function requireAutomation(name, graph) {
  for (const shared of ['automation', 'webmcp', 'script/runtime']) {
    const entry = 'node_modules/@waterfallsim/sdk/' + shared + '.js'
    assert.ok(Object.hasOwn(graph.inputs, entry), name + ' must use the installed ' + shared + ' module')
    assert.equal(
      Object.keys(graph.inputs).filter(path => path.endsWith(entry)).length,
      1,
      name + ' must use a single ' + shared + ' module',
    )
  }
}
requireAutomation('WaterfallSim', metafile)
// The only virtual module is the sheet shared by the Lit controls.
const sharedInteraction = 'lit-styles:shared-interaction'
assert.ok(inputs.includes(sharedInteraction), 'Missing shared interaction styles')
for (const path of inputs) {
  if (hosts.has(path) || path === sharedInteraction) continue
  assert.match(
    path,
    /^node_modules\/(?:@waterfallsim\/(?:studio|sdk)|@babel\/parser|@breezystack\/lamejs|lit|lit-html|lit-element|@lit\/reactive-element|three)\//,
  )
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
  await writeFile(
    outdir + '/index.html',
    html.replace('</body>', '<script defer src="tools.js"></script></body>'),
  )
}
console.log('Built', [...hosts].join(', '), 'from', inputs.length, 'inputs')

// Small hosts must stand alone. Both music desktops run from a single file.
for (const name of [
  'calculator',
  'controls',
  'waterfall',
  'video',
  'mixer',
  'notes',
  'input',
  'tools',
  'duet',
  'waterfallmusic',
  'phosphor',
  'map',
  '4x',
  'cala',
]) {
  const music = name === 'waterfallmusic'
  const scopes = {
    map: ['@mapsimulator'],
    '4x': ['@mapsimulator', '@4xsimulator'],
    cala: ['@calastudio'],
  }[name]
  const standalone = !!scopes
  const phosphor = name === 'phosphor'
  const desktop = name === 'duet' || music || standalone || phosphor
  const entry = music
    ? 'examples/mixer/waterfallmusic/main.ts'
    : standalone || phosphor
      ? 'examples/' + name + '/main.ts'
      : desktop
        ? 'examples/mixer/duet.ts'
        : name === 'tools'
          ? 'examples/tools.ts'
          : 'examples/' + name + '/main.ts'
  const { metafile: demo, outputFiles } = await build({
    ...development(outdir, litStyles),
    ...(standalone && { loader: { '.webp': 'dataurl', '.wgsl': 'text', '.svg': 'text', '.bin': 'dataurl' } }),
    ...(music && {
      // A standalone audio host should not fetch terrain, scene editors or video tools.
      alias: { '@waterfallsim/studio/ui/instrument-studios': '@waterfallmusic/sdk/studio-editors' },
      loader: { '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
    }),
    entryPoints: { [name]: entry },
    metafile: true,
    write: write && !desktop,
    ...(name === 'cala' && { legalComments: 'inline' }),
    minify: desktop || process.argv.includes('--hosted'),
  })
  // Mixer and Duet share the clip utilities beside this folder. Only WaterfallMusic
  // owns the device catalog, including any code imported by a hidden editor.
  const musicRoot = 'node_modules/@waterfallmusic/sdk/waterfallmusic/'
  if (music) {
    for (const bank of ['devices', 'generators', 'constellation'])
      assert.ok(Object.hasOwn(demo.inputs, musicRoot + bank + '/bank.ts'), 'Missing Music bank ' + bank)
    assert.ok(Object.hasOwn(demo.inputs, musicRoot + 'studio-editors.ts'))
    // The desk takes only the picture and its response to the existing mix.
    for (const id of ['visualizer', 'light', 'model', 'music'])
      assert.ok(Object.hasOwn(demo.inputs, `node_modules/@phosphor/sdk/${id}.ts`), id)
    // Compare the actual installed graphs. All the other audio editors
    // must still reach the standalone desk when Studio adds an instrument.
    const audio = inputs.find(path => path.endsWith('/ui/audio-studios.ts'))
    assert.ok(audio)
    for (const { path } of metafile.inputs[audio].imports) {
      const sceneOnly = /\/(?:puremoods|beat-devil|scrubz)-studio\.ts$/.test(path)
      assert.equal(Object.hasOwn(demo.inputs, path), !sceneOnly, path)
    }
  }
  for (const path of Object.keys(demo.inputs)) {
    // Check every input, including lazy imports and future device families.
    if (!music) assert.ok(!path.startsWith(musicRoot), name + ' includes ' + path)
    if (path === entry || path === sharedInteraction) continue
    assert.ok(path.startsWith('node_modules/'), path)
    // Auto fit reads the public adapter and mobile helpers. The scene renderer stays out.
    const fit =
      name === '4x' &&
      /^node_modules\/@waterfallsim\/studio\/src\/gpu\/(?:first-adapter|first-device|mobile-start)\.ts$/.test(
        path,
      )
    if (standalone && !fit) assert.doesNotMatch(path, /\/src\/(?:lab\.ts|gpu\/)/)
    for (const scope of ['@mapsimulator', '@4xsimulator', '@calastudio']) {
      if (!scopes?.includes(scope)) assert.ok(!path.startsWith('node_modules/' + scope + '/'), path)
    }
    if (!music && name !== 'mixer' && name !== 'duet')
      assert.ok(!path.startsWith('node_modules/@waterfallmusic/'), path)
    if (name === 'video') assert.doesNotMatch(path, /\/(?:lab|settings)\.ts$|\/src\/ui\//)
    if (music)
      assert.doesNotMatch(path, /\/src\/(?:lab\.ts|ui\/instrument-studios\.ts|materials\/field\.bin)$/)
    if (!phosphor && path.startsWith('node_modules/@phosphor/')) {
      assert.ok(music, path)
      assert.doesNotMatch(path, /\/(?:studio|live|player|automation|editor)\.ts$/)
    }
    if (phosphor || name === 'duet')
      assert.doesNotMatch(
        path,
        /\/src\/(?:lab\.ts|gpu\/|sim\/settings\.ts|ui\/(?:app-directory|apps|studio-window)\.ts)/,
      )
  }
  for (const id of phosphor
    ? ['@phosphor']
    : standalone
      ? scopes
      : music || name === 'duet' || name === 'mixer'
        ? ['@waterfallmusic']
        : []) {
    assert.ok(
      Object.keys(demo.inputs).some(path => path.startsWith('node_modules/' + id + '/sdk/')),
      'Missing installed package ' + id,
    )
  }
  // The optional iframe launcher has no commands of its own.
  if (name !== 'tools') requireAutomation(name, demo)
  if (desktop) {
    if (music) {
      for (const file of [
        'ui/instrument-menu',
        'ui/interface-studio',
        'ui/window-theme',
        'ui/instrument-view',
        'ui/mixer',
        'ui/px24-studio',
        'ui/octopus',
        'ui/lfo',
        'ui/rhythm',
        'sim/sound',
        'sim/sound-studio',
        'ui/controller-studio',
        'controls/devices',
        'controls/input-dispatcher',
        'controls/controllers/ports',
        'controls/midi-input',
        'ui/controllers/midi-panel',
        'ui/wf33-studio',
        'sim/wf33-kernel',
        'ui/step-values',
        'sim/routing',
      ])
        assert.ok(
          Object.keys(demo.inputs).some(path => path.endsWith('/' + file + '.ts')),
          file,
        )
    }
    assert.equal(outputFiles.length, 1)
    assert.ok(Object.keys(demo.inputs).some(path => path.endsWith('/ui/desktop.ts')))
    assert.ok(Object.keys(demo.inputs).some(path => path.endsWith('/ui/desktop-window.ts')))
  }
  if (standalone) {
    for (const file of ['ui/instrument-menu', 'ui/desktop-window'])
      assert.ok(
        Object.keys(demo.inputs).some(path => path.endsWith('/' + file + '.ts')),
        file,
      )
    if (write) {
      const html = await readFile('examples/' + name + '/index.html', 'utf8')
      const js = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
      await writeFile(
        outdir + '/' + name + '.html',
        html.replace('<!-- ENTRY -->', () => '<script>' + js + '</script>'),
      )
    }
    console.log('Built', name, 'with', Object.keys(demo.inputs).length, 'inputs')
    continue
  }
  if (write && name !== 'tools') {
    const source = desktop && !phosphor ? 'mixer' : name
    let page =
      source === 'mixer'
        ? await mixerPage(
            name,
            desktop
              ? 'data:image/webp;base64,' + (await readFile('public/preview.webp', 'base64'))
              : undefined,
          )
        : await readFile('examples/' + source + '/index.html', 'utf8')
    if (desktop) {
      if (phosphor) {
        const track = await readFile('examples/phosphor/afterglow.mp3', 'base64')
        page = page.replace(
          '<script type="module"',
          () => '<script id="afterglow" type="audio/mpeg">' + track + '</script><script type="module"',
        )
      }
      if (music) {
        // The /examples/waterfallmusic/ page shares the site's recording library.
        // Resolve against the site root, including on project Pages sites.
        // The offline edition below still works without a server.
        const js = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
        // The installed SDK supplies this script to both the hosted and offline
        // apps. An older package can still compile with a second deck beside Main.
        assert.ok(!js.includes('<four-output'), 'Remove the Four return from Audio Mixer')
        assert.ok(
          js.includes('data-listen=') && js.includes('id="syncKey"'),
          'Four needs Listen and Mixer Sync',
        )
        const hosted = (await mixerPage(name))
          .replace('<head>', '<head><base href="../../">')
          .replace('<script type="module" src="./main.js"></script>', () => `<script>${js}</script>`)
        await writeFile(outdir + '/waterfallmusic-hosted.html', hosted)
        const { tag, recordings } = await studioAudio()
        page = page.replace('<script type="module"', () => recordings + tag + '<script type="module"')
      }
      const js = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
      page = page.replace('<script type="module" src="./main.js"></script>', () => `<script>${js}</script>`)
    } else {
      page = page.replace(
        '<script type="module" src="./main.js"></script>',
        '<script src="' + name + '.js"></script>',
      )
    }
    await writeFile(outdir + '/' + name + '.html', page)
  }
  console.log('Built', name, 'with', Object.keys(demo.inputs).length, 'inputs')
}
