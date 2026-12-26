import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'simulation/settings/settings',
      'simulation/scenes/collections/gallery',
      'simulation/modulation/macros/macros',
      'simulation/modulation/macros/macro-look',
      'simulation/modulation/macros/macro-schemes',
      'simulation/modulation/macros/scene-looks',
      'simulation/tours/built-in/macro-sessions',
      'simulation/scenes/scene-changes',
      'simulation/scenes/random',
      'simulation/scenes/sharing/config',
      'simulation/settings/recipe',
      'simulation/camera/camera',
      'simulation/core/dynamics',
      'simulation/scenes/sharing/share',
      'simulation/tours/transitions/slides',
      'interface/controls/hardware/tape',
      'interface/windows/window-theme',
    ]
      .map((name) => `export * from './src/${name}'`)
      .join('\n'),
  },
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
  target: 'es2022',
  loader: { '.bin': 'binary' },
  logLevel: 'error',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const { schemes, schemeNamed, automaticScheme, matchingScheme, lookFor, preset, presets, defaults } = m

const parts = ({ wallpaper, control, label }) => ({ wallpaper, control, label })
const chosen = parts(schemeNamed('Champagne'))
const mixed = { wallpaper: 'Graphite', control: 'Slider', label: 'Masking tape' }
const save = (settings, index = 0) => m.sceneJSON(settings, new m.CameraRig(), new m.Simulation(), index)
const load = (text) => m.restoreScene(text, new m.CameraRig(), new m.Simulation())

test('every ready-made look has a wallpaper of its own', () => {
  for (const part of ['name', 'wallpaper'])
    assert.equal(new Set(schemes.map((s) => s[part])).size, schemes.length, `Two looks share a ${part}`)
  for (const scheme of schemes) {
    assert.deepEqual(m.readMacroLook(parts(scheme)), parts(scheme))
    assert.equal(matchingScheme(parts(scheme)), scheme)
    assert.ok(scheme.note.endsWith('.'), scheme.name)
  }
  assert.equal(matchingScheme(mixed), undefined)
  // Every surface and control that can be mixed belongs to a ready-made look.
  assert.deepEqual(new Set(schemes.map((s) => s.wallpaper)), new Set(m.wallpapers))
  assert.deepEqual(new Set(schemes.map((s) => s.control)), new Set(m.controlStyles))
  for (const { label } of schemes) assert.ok(m.labelStyles.includes(label), label)
})

test('each scene finds a fitting look of its own, and keeps it while it is edited', () => {
  const names = new Set(presets.map((p) => p.name))
  for (const [scene, scheme] of Object.entries(m.sceneLooks)) {
    assert.ok(names.has(scene), `No scene is called ${scene}`)
    assert.equal(automaticScheme(scene), schemeNamed(scheme), scene)
    assert.ok(schemeNamed(scheme), `${scene} asks for ${scheme}`)
  }
  const worn = new Map()
  for (const { name } of presets) worn.set(name, automaticScheme(name))
  assert.ok(![...worn.values()].includes(schemeNamed('Plain')))
  const used = new Set(worn.values())
  assert.equal(used.size, schemes.length - 1, 'Every drawn look is somebody’s own')
  for (const scheme of used)
    assert.ok([...worn.values()].filter((s) => s === scheme).length < presets.length / 3, `${scheme.name} is everywhere`)
  // The names of these worlds say what belongs on their walls.
  const worlds = {
    Tropical: ['Palm Spring', 'The Dreaming Reef', 'The Manta Garden', 'Vacancy in Flamingo Pink'],
    Space: ['Periapsis', 'Saturn · Between the Rings', 'Lunar Falls'], Ice: ['First Snow', 'Blue by Degrees', 'Ice Cathedral'],
    Lava: ['Caldera', 'Ember Grotto', 'The Red Mountain'], Ruins: ['The Sunken Forum', 'Orchid Gate', 'Giza · Nile Above the Stars'],
    Neon: ['Midnight Spillway', 'Into K-Space', '300% Electronica'],
  }
  for (const [look, scenes] of Object.entries(worlds)) for (const name of scenes) assert.equal(worn.get(name)?.name, look, name)
  // Its colours and subject decide, so drawings and power stations get theirs.
  const index = presets.findIndex((p, i) => preset(i).region === 'Power station' && !m.sceneLooks[p.name])
  assert.ok(['Graphite', 'Crimson'].includes(automaticScheme(presets[index].name).name))
  const scene = presets[index].name, s = preset(index)
  assert.equal(lookFor({ ...s, theme: 'Amber', region: 'Outer space', look: 'Comic ink' }, scene), automaticScheme(scene))
  assert.equal(lookFor({ ...s, macroLook: mixed }, scene), mixed)
  assert.equal(automaticScheme(undefined), schemes[0])
  assert.equal(automaticScheme('A scene from a later version'), schemes[0])
})

test('a scene without a choice saves nothing new', () => {
  assert.ok('macroLook' in defaults)
  // Hand-picked looks belong in scene-looks.ts. Automatic then always means unset.
  for (let i = 0; i < presets.length; ++i) assert.equal(m.presetView(i).macroLook, undefined, presets[i].name)
  for (let i = 0; i < presets.length; i += 37) assert.equal('macroLook' in m.presetPatch(i, preset(i)), false)
  const s = preset(4)
  assert.ok(!save(s, 4).includes('macroLook'))
  // A stored setup says that the look was automatic, so that it comes back.
  const recalled = m.unpackMacros(m.packMacros(s))
  assert.ok('macroLook' in recalled)
  assert.equal(m.applyPatch({ ...s, macroLook: chosen }, recalled).macroLook, undefined)
  // One from before there were looks leaves the panel as it is.
  const { look: _, ...older } = JSON.parse(m.packMacros(s))
  assert.equal('macroLook' in m.unpackMacros(JSON.stringify(older)), false)
  assert.equal(load(save(s, 4)).settings.macroLook, undefined)
})

test('a choice is kept by files, links, tours, stored setups and blends', async () => {
  for (const look of [chosen, mixed]) {
    const index = 7, s = { ...preset(index), macroLook: look }
    assert.deepEqual(load(save(s, index)).settings.macroLook, look)
    const url = await m.shareURL(save(s, index), 'https://example.org/')
    const { settings } = load(await m.readShare(new URL(url).hash))
    assert.deepEqual(settings.macroLook, look)
    const patch = m.presetPatch(index, s)
    assert.deepEqual(patch.macroLook, look)
    assert.deepEqual(m.restorePatch(index, patch, Error).macroLook, look)
    assert.deepEqual(m.readTourPatch({ $mix: 1, macroLook: look }).macroLook, look)
    assert.deepEqual(m.unpackMacros(m.packMacros(s)).macroLook, look)
    assert.deepEqual(m.applyPatch(preset(index), { macroLook: look }).macroLook, look)
    assert.equal(m.applyPatch(s, { macroLook: undefined }).macroLook, undefined)
    // A blend wears the panel of the scene that is on show.
    const next = preset(index + 1)
    assert.deepEqual(m.morph(s, next, 0.3, false, 0.36, s).macroLook, look)
    assert.equal(m.morph(s, next, 0.7, false, 0.36, next).macroLook, undefined)
  }
})

test('a choice is listed as an edit and undone with the scene', () => {
  const from = preset(3), to = { ...from, macroLook: chosen }
  assert.deepEqual(m.structureChanges(from, to), ['the look of the Macros panel'])
  assert.deepEqual(m.sceneChanges(from, to), [])
  const back = m.resetScene(from, to)
  assert.ok('macroLook' in back)
  assert.equal(m.applyPatch(to, back).macroLook, undefined)
  // It cannot move the water, so a paused picture may stay as it is.
  assert.ok(m.appearanceOnly({ macroLook: chosen }))
})

test('an unknown look is refused rather than guessed', () => {
  assert.equal(m.readMacroLook(null), undefined)
  for (const bad of ['Graphite', 7, [], {}, { ...chosen, wallpaper: 'Marble' }, { ...chosen, control: undefined }, { ...chosen, label: 'constructor' }]) {
    assert.throws(() => m.readMacroLook(bad), /macro panel look/)
    assert.throws(() => m.validateSettings({ ...preset(0), macroLook: bad }), /macro panel look/)
  }
  // Only the three names are kept.
  assert.deepEqual(m.readMacroLook({ ...schemes[0], extra: 1 }), parts(schemes[0]))
})

test('random scenes roll as before, and keep the panel only when the interface is locked', () => {
  const plain = preset(0), dressed = { ...plain, macroLook: chosen }
  for (const seed of ['macro', 7, 1201]) for (const extra of [{}, { wild: true, includeDisplay: true }, { remix: true, currentIndex: 0 }]) {
    const options = { ...m.shuffleDefaults, ...extra, seed }
    const a = m.randomScene(plain, options), b = m.randomScene(dressed, options)
    assert.equal(a.index, b.index)
    assert.deepEqual({ ...b.settings, macroLook: undefined }, { ...a.settings, macroLook: undefined })
    const locked = m.randomScene(dressed, { ...options, locks: ['Interface'] })
    assert.deepEqual(locked.settings.macroLook, chosen)
  }
})

test('a new look does not take the faders away from a tour', () => {
  const input = { audio: 0, visual: 0, rhythm: 0 }
  const base = { ...preset(0), routes: { macro1: 4 } }
  const next = m.performMacros(base, { macroLook: chosen }, 0, input)
  assert.deepEqual(next.macroLook, chosen)
  assert.deepEqual(next.routes, base.routes)
  assert.equal(m.performMacros(base, { macroLook: chosen, flow: 3 }, 0, input), undefined)
  assert.equal(m.performMacros(base, {}, 0, input), undefined)
})

test('an instrument takes nothing from the desktop theme around it', async () => {
  const sheet = await readFile('src/interface/modulation/macros/panel-looks.css', 'utf8')
  const kept = new Set(sheet.match(/--desk-[\w-]+(?=:)/g))
  const leaks = new Set(m.themes.flatMap((theme) => Object.keys(m.windowTokens(m.applyPatch(preset(0), { theme }))))
    .filter((key) => key.startsWith('desk-') && !kept.has(`--${key}`)))
  assert.deepEqual([...leaks], [])
})

test('each strip of tape is written by hand once, and is the same every time', () => {
  const write = (seed, text = 'Discharge') => m.inMarker(text, seed, 1).strokes.join('')
  const strips = Array.from({ length: 12 }, (_, i) => write(`Hidden Sanctuary/macro${i + 1}`))
  assert.equal(new Set(strips).size, 12)
  assert.equal(write('Hidden Sanctuary/macro1'), strips[0])
  assert.notEqual(write('Copper Mine/macro1'), strips[0])
})

test('every macro name can be written, and fits its strip', () => {
  const names = new Set(presets.flatMap((_, i) => m.macros(m.presetView(i)).map((slot) => slot.label)))
  assert.ok(names.size > 200)
  for (const density of [1, 2]) for (const text of [...names, 'Été 24 · 50%', 'Ça va?', 'Größe', '-', '"No"', 'W'.repeat(28), 'A']) {
    const { width, across, strokes } = m.inMarker(text, text, density) ?? {}
    assert.ok(width * across <= m.room + 0.01, `${text} is ${width * across} wide`)
    assert.doesNotMatch(strokes.join(''), /NaN|undefined|Infinity/, text)
  }
  // Other scripts fall back to the system's letters instead of losing the name.
  for (const text of ['滝の音', 'Водопад']) assert.equal(m.inMarker(text, text, 1), undefined)
})

test('names are spelled with their accents', () => {
  const write = (text) => m.inMarker(text, 'name', 2)?.strokes
  // A mark is one more stroke of the same pen, above its letter or below it.
  const mark = (text) => write(text).at(-1).match(/-?[\d.]+/g).map(Number).filter((_, i) => i % 2)
  assert.equal(write('É').length, write('E').length + 1)
  assert.ok(Math.max(...mark('É')) < 0 && Math.min(...mark('Ç')) > 90)
  assert.notDeepEqual(write('Øl'), write('Ol'))
  // However the name was typed, it is written the same.
  assert.deepEqual(write('caf\u00e9'), write('cafe\u0301'))
  assert.deepEqual(write('Wait… off'), write('Wait... off'))
  assert.deepEqual(write('Größe'), write('GRÖSSE'))
  for (const text of ['Łódź', 'Ősz', 'Żar', 'Ångström', '2× zoom', 'Naïve día', 'œuvre']) assert.ok(write(text), text)
  // Better the system's letters than a name with a mark missing.
  assert.ok(write('Tiếng'))
  assert.equal(write('Việt'), undefined)
})

const dressed = settings => {
  const worn = new Map()
  m.updateWindowStyle({
    getPropertyValue: key => worn.get(key) ?? '',
    setProperty: (key, value) => worn.set(key, value),
    removeProperty: key => worn.delete(key),
  }, settings)
  return JSON.stringify([...worn])
}
/** What the windows and the Macros panel look like in each frame of a fade between two scenes. */
function fade(mode, a, b, from = preset(a), to = preset(b)) {
  const track = new m.SlideTrack(), frames = []
  for (let i = 0; i < 80; i++) {
    const frame = track.advance(0.05, a, from, { mode, hold: 0, out: 2, in: 2 }, b, to)
    const { scene = m.presets[frame.index].name, settings = frame.complete ? to : from } = track.wearing ?? {}
    frames.push({ frame, windows: dressed(frame.settings), macros: JSON.stringify([scene, m.lookFor(settings, scene)]) })
    if (frame.complete) break
  }
  const changes = part => frames.flatMap((at, i) => i && at[part] !== frames[i - 1][part] ? [i] : [])
  return { frames, from, to, changes, middle: frames.findIndex(({ frame }) => frame.progress >= 0.5) }
}

for (const mode of ['Soft morph', 'Cascade morph']) test(`${mode} changes the look of the windows once, halfway`, () => {
  // A desktop theme on one side, so that every part of the look has to agree.
  const { frames, from, to, changes, middle } = fade(mode, 0, 1,
    { ...preset(0), theme: 'Lagoon', ...m.palette('Lagoon'), roundness: 20, flow: 2 },
    { ...preset(0), theme: 'Windows 95', ...m.palette('Windows 95'), roundness: 0, flow: 8 })
  assert.deepEqual(changes('windows'), [middle])
  assert.equal(frames[0].windows, dressed(from))
  assert.equal(frames.at(-1).windows, dressed(to))
  assert.ok(new Set(frames.map(({ frame }) => frame.settings.flow)).size > 40, 'the waterfall still blends')
})

test('lettering that follows the scene changes with the rest of the window', () => {
  const lettered = m.presets.findIndex(({ name }) => name === 'Bonus Lagoon')
  assert.equal(preset(lettered).look, 'PlayStation')
  for (const [a, b] of [[0, lettered], [lettered, 0]]) {
    const { frames, to, changes, middle } = fade('Soft morph', a, b)
    assert.deepEqual(changes('windows'), [middle])
    assert.equal(frames.at(-1).windows, dressed(to))
  }
})

test('the Macros panel takes on the next scene with the other windows', () => {
  const other = m.presets.findIndex((_, i) => !m.sameLook(m.lookFor(preset(i), m.presets[i].name), m.lookFor(preset(0), m.presets[0].name)))
  const { changes, middle } = fade('Cascade morph', 0, other)
  assert.deepEqual(changes('macros'), [middle])
  // A matched cut keeps the old scene to its last frame.
  const cut = fade('Match', 0, other)
  assert.deepEqual(cut.changes('macros'), [cut.frames.length - 1])
})
