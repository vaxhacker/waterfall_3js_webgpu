import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'sim/settings',
      'sim/gallery',
      'sim/macros',
      'sim/macro-look',
      'sim/macro-schemes',
      'sim/scene-looks',
      'sim/macro-sessions',
      'sim/scene-changes',
      'sim/random',
      'sim/config',
      'sim/recipe',
      'sim/camera',
      'sim/dynamics',
      'sim/share',
      'sim/slides',
      'ui/lettering/pen',
      'ui/lettering/strips',
      'ui/window-theme',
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
const chosen = parts(schemeNamed('Dam board'))
const mixed = { wallpaper: 'Slate', control: 'Fader', label: 'Masking tape' }
const save = (settings, index = 0) => m.sceneJSON(settings, new m.CameraRig(), new m.Simulation(), index)
const load = (text) => m.restoreScene(text, new m.CameraRig(), new m.Simulation())

test('every ready-made look has a wallpaper and a control of its own', () => {
  assert.ok(schemes.length >= 13)
  assert.equal(new Set(schemes.map((s) => s.name)).size, schemes.length)
  for (const part of ['wallpaper', 'control'])
    assert.equal(new Set(schemes.map((s) => s[part])).size, schemes.length, `Two looks share a ${part}`)
  for (const scheme of schemes) {
    assert.deepEqual(m.readMacroLook(parts(scheme)), parts(scheme))
    assert.equal(matchingScheme(parts(scheme)), scheme)
    assert.ok(scheme.note.endsWith('.'), scheme.name)
  }
  assert.equal(matchingScheme(mixed), undefined)
  // Everything that can be mixed belongs to a ready-made look as well.
  assert.deepEqual(new Set(schemes.map((s) => s.wallpaper)), new Set(m.wallpapers))
  assert.deepEqual(new Set(schemes.map((s) => s.control)), new Set(m.controlStyles))
  assert.deepEqual(new Set(schemes.map((s) => s.label)), new Set(m.labelStyles))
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
    assert.ok([...worn.values()].filter((s) => s === scheme).length < presets.length / 6, `${scheme.name} is everywhere`)
  // Its colours and subject decide, so drawings and power stations get theirs.
  const index = presets.findIndex((p, i) => preset(i).region === 'Power station' && !m.sceneLooks[p.name])
  assert.ok(['Dam board', 'Pump house', 'Blacklight', 'Comic page'].includes(automaticScheme(presets[index].name).name))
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
  assert.ok(!m.packMacros(s).includes('look'))
  assert.equal('macroLook' in m.unpackMacros(m.packMacros(s)), false)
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
  for (const bad of ['Slate', 7, [], {}, { ...chosen, wallpaper: 'Marble' }, { ...chosen, control: undefined }, { ...chosen, label: 'constructor' }]) {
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

// Turn a drawing into text, so two can be compared.
const flat = (part) => Array.isArray(part) ? part.map(flat).join('')
  : part?.strings ? part.strings.map((text, i) => text + (i < part.values.length ? flat(part.values[i]) : '')).join('')
  : typeof part === 'symbol' || part == null ? '' : String(part)

test('each strip is its own, and is the same every time', () => {
  const options = { text: 'Discharge', seed: 'Hidden Sanctuary/macro1', roll: 'Hidden Sanctuary', tone: 0, room: 118 }
  const draw = (kind, more = {}) => {
    const { width, tilt, art } = m.makeStrip(kind, { ...options, ...more })
    return [width, tilt, flat(art)].join('|')
  }
  for (const kind of m.labelStyles) {
    if (kind === 'Plain') continue
    assert.equal(draw(kind), draw(kind), kind)
    assert.notEqual(draw(kind), draw(kind, { tone: 1 }), `${kind} looks the same in both groups`)
  }
  // Torn by hand: another macro or another scene tears, tilts and writes differently.
  for (const kind of ['Masking tape', 'Cloth tape', 'Stage tape', 'Chalk', 'Marker', 'Paper slip']) {
    const drawings = Array.from({ length: 12 }, (_, i) => draw(kind, { seed: `Hidden Sanctuary/macro${i + 1}` }))
    assert.equal(new Set(drawings).size, 12, kind)
  }
  // One roll of tape for one scene.
  const paper = (scene, macro) => /id="paper"[^>]*><stop stop-color=("?)(#\w+)/.exec(
    draw('Masking tape', { seed: `${scene}/${macro}`, roll: scene }))?.[2]
  assert.ok(paper('Hidden Sanctuary', 'macro1'))
  for (const scene of presets.slice(0, 20).map((p) => p.name))
    assert.equal(paper(scene, 'macro1'), paper(scene, 'macro9'))
  assert.ok(new Set(presets.slice(0, 40).map((p) => paper(p.name, 'macro1'))).size > 1)
})

test('every macro name fits its strip and can be written by hand', () => {
  const names = new Set(presets.flatMap((_, i) => m.macros(m.presetView(i)).map((slot) => slot.label)))
  assert.ok(names.size > 200)
  const longest = [...names].sort((a, b) => b.length - a.length).slice(0, 40)
  for (const kind of m.labelStyles) {
    if (kind === 'Plain') continue
    for (const room of [118, 178]) for (const text of longest) {
      const strip = m.makeStrip(kind, { text, seed: text, roll: '', tone: 0, room })
      assert.ok(strip.width <= room + 0.01, `${text} is ${strip.width} wide on ${kind}`)
    }
  }
  const pen = { letters: 'Capitals', width: 14 }
  for (const text of [...names, 'Été 24 · 50%', 'Ça va?', 'Größe', '-', '"No"'])
    for (const letters of ['Capitals', 'Print', 'Machine'])
      assert.ok(m.write(text, { ...pen, letters }, text), `${letters} cannot write ${text}`)
  // Other scripts fall back to the system's letters instead of losing the name.
  assert.equal(m.write('滝', pen, ''), undefined)
  for (const text of ['滝の音', 'Водопад', 'W'.repeat(28), 'A'])
    for (const kind of m.labelStyles) {
      if (kind === 'Plain') continue
      const { width, art } = m.makeStrip(kind, { text, seed: text, roll: '', tone: 0, room: 118 })
      assert.ok(width > 0 && width <= 118.01, `${text} on ${kind} is ${width}`)
      assert.doesNotMatch(flat(art), /NaN|undefined|Infinity/, `${text} on ${kind}`)
    }
})

test('a stencil holds every closed letter together and breaks nothing else', () => {
  const pen = { letters: 'Machine', width: 23, even: true, track: 36 }
  const parts = (sign, bridges) => m.write(sign, { ...pen, bridges }, 'sign').strokes.length
  for (const sign of 'ABDOPQR04689ÖÅØ') assert.ok(parts(sign, true) > parts(sign, false), `${sign} would fall out`)
  for (const sign of 'CEFGHIJKLMNSTUVWXYZ12357') assert.equal(parts(sign, true), parts(sign, false), `${sign} is broken`)
  // One bridge opens the bar of an A or a 4. A bowl needs one at either side.
  assert.deepEqual([...'A469'].map((sign) => parts(sign, true) - parts(sign, false)), [1, 1, 2, 2])
  // Its square ends would leave nothing of a dot.
  const [dot] = m.write('.', { ...pen, bridges: true }, 'sign').strokes
  const [from, to] = [...dot.matchAll(/[ML]([\d.]+)/g)].map(([, x]) => Number(x))
  assert.equal(to - from, pen.width)
})

test('names are spelled with their accents', () => {
  const write = (text, letters = 'Print') => m.write(text, { letters, width: 10, even: true }, 'name')
  const heights = (text) => write(text).strokes.join('').match(/ -?[\d.]+/g).map(Number)
  // A mark sits close over a small letter, and one below keeps to the line.
  assert.equal(Math.min(...heights('É')), -34)
  assert.equal(Math.min(...heights('é')), 6)
  assert.equal(Math.max(...heights('ç')), Math.max(...heights('Ç')))
  assert.equal(write('í').strokes.length, 2, 'An accent takes the place of the dot')
  assert.notDeepEqual(write('Øl'), write('Ol'))
  // However the name was typed, it is written the same.
  assert.deepEqual(write('caf\u00e9'), write('cafe\u0301'))
  assert.deepEqual(write('Wait… off'), write('Wait... off'))
  for (const letters of ['Capitals', 'Print', 'Machine'])
    for (const text of ['Łódź', 'Ősz', 'Żar', 'Ångström', '2× zoom', 'Naïve día'])
      assert.ok(write(text, letters), `${letters} cannot write ${text}`)
  // Better the system's letters than a name with a mark missing.
  assert.equal(write('Tiếng'), undefined)
})
