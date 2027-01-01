import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'
import { shaderProof } from './shader-proof.mjs'
import { readShader, withParts } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { fallsLook, realFalls, realFallsUniforms } from './packages/waterfall-core/src/sim/real-falls'
      export { bendSpace } from './packages/waterfall-core/src/sim/bent-space'
      export { Surges } from './packages/waterfall-core/src/sim/surges'
      export { calmPattern, calmRepeat, pushesApart, readPattern, repeatDefaults, surgeRepeat, writePattern } from './packages/waterfall-core/src/sim/surge-pattern'
      export { calmPace, calmSurges, plainSurges, surgeChoices, surgeKinds, surgeLook, surgeLooks, surgeSeconds, surgeShape } from './packages/waterfall-core/src/sim/surge-kinds'
      export { airTime, askedTime, fallTime, jetReach, jetSection, LIP } from './packages/waterfall-core/src/sim/nappe'
      export { realFallsBank, surgeMixes } from './packages/waterfall-core/src/ui/real-falls'
      export { settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { bendSpace, calmPace, calmPattern, calmRepeat, calmSurges, pushesApart, fallsLook, fallTime, airTime, askedTime, jetReach, jetSection, LIP, plainSurges, realFalls, realFallsBank, realFallsUniforms, readPattern, repeatDefaults, settingLocations, surgeChoices, surgeKinds, surgeLook, surgeLooks, surgeMixes, surgeRepeat, surgeSeconds, surgeShape, Surges, writePattern } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const defaults = { ...realFalls.defaults, ...surgeChoices, ...surgeShape.defaults, ...repeatDefaults }
const controls = { ...realFalls.controls, ...surgeShape.controls, ...surgeRepeat.controls }
const keys = Object.keys(defaults)
const amounts = ['realLight', 'realCoarsen', 'realGaps', 'realClumps', 'realSurges', 'realFootLine', 'realVeil', 'realPlume', 'realGlow']
const saved = (settings, index) => {
  const rig = new m.CameraRig()
  rig.frame(settings)
  return m.sceneJSON(settings, rig, new m.Simulation(), index)
}
const site = 'https://example.org/'

// Scenes that were there before and have surges now.
const surging = [
  // Real falls
  'Niagara · Horseshoe Falls', 'Victoria Falls', 'Dettifoss', 'Plitvice Lakes',
  'Bản Giốc–Detian Falls', 'Jog Falls', 'Sutherland Falls', 'Shoshone Falls',
  // Forest and gorge
  'Bamboo Downpour', 'Under the Overhang', 'Jade Monsoon', 'The Emerald Window',
  'The Last Bend', 'The Sun at Your Back', 'Macaw Crossing', 'Through the Ferns',
  'At Grass Height', 'October Narrows', 'The Birds Answer First',
  'The Downstream Side', 'Before the Plunge', 'Upland Switchback', 'Green Counterpoint',
  // Canyon and desert
  'Grand Canyon · The Lost Spillway', 'Weathering Yard', 'Off Air at Dawn',
  'The Glass Is Falling',
  // Flood, storm and night
  'Hailstone', 'Flood Stage', 'The Levee Burns', 'The Drowned Moor',
  // Dams and gates
  'After Midnight', 'Four Stacks', 'Flood Control Room',
  // Soft water and close views
  'Moon Crossing the Spray', 'Inside the Plume',
]
// New scenes with some of this water outside the two banks for it.
const later = [
  'Please Do Not Pull the Thread', 'Spray Falls', 'Munising Falls', 'Miners Falls',
  'Tahquamenon Falls', 'Mosquito Falls', 'Sable Falls', 'Chapel Falls',
  // The Wrong Side of the Railing
  'Step Back, Please', 'Worth Its Weight', 'Full of Holes', 'Hot Tap, Cold Tap', 'Here It Comes',
  'The Stone Says No', 'Do Not Look Up', 'Nothing Is Holding It Up',
  // Count Until It Lands
  'Nobody Planted the Poppies', 'It Brings Its Own Light', 'Three Streams Before Dark',
  'Straight Down the Green Wall', 'The Sun Stays on the Rim',
  'The Cliff Is Still Warm', 'The Swifts Sleep Behind It',
]

const gorge = new Map([
  ['Multnomah Falls', { realPace: 0.58, realAir: 1.15, realCoarsen: 0.3, realClumps: 0.22, realGaps: 0.13, realPlume: 0.32 }],
  ['Closed Until the Thaw', { realPace: 0.68, realAir: 1.6 }],
])

test('both gorge seasons light the two drops and only the autumn fall has a plume', () => {
  for (const [name, season] of gorge) {
    const index = m.presets.findIndex(p => p.name === name)
    assert.ok(index >= 0, name)
    const s = m.preset(index)
    assert.equal(s.region, 'Basalt gorge')
    const expected = { ...defaults, realHeight: 189, realLight: 0.85, realVeil: 0.2, ...season }
    for (const key of keys) assert.equal(s[key], expected[key], name + ' ' + key)
  }
})

// These short falls use the same white-water lighting as the taller ones,
// with less of it where the water has little time to reach the pool.
const carolina = [
  'Sliding Rock', 'Linville Falls', 'Rainbow Falls', 'Looking Glass Falls', 'Moore Cove Falls', 'Courthouse Falls',
  'Second Falls', 'Bridal Veil Falls', 'High Falls', 'Triple Falls', 'Hooker Falls', 'Turtleback Falls',
  'Upper Whitewater Falls', 'Dry Falls', 'Cullasaja Falls', 'Soco Falls', 'Mingo Falls', 'Juney Whank Falls',
  'Elk River Falls', 'Crabtree Falls', 'Roaring Fork Falls', 'Catawba Falls', 'Pearson’s Falls',
  'Hickory Nut Falls', 'High Shoals Falls', 'Stone Mountain Falls', 'Window Falls',
]
test('North Carolina lights every drop and keeps the pace of its course', () => {
  const white = new Map([
    ['Sliding Rock', .28], ['Bridal Veil Falls', .49], ['Hooker Falls', .41],
    ['Turtleback Falls', .62], ['Soco Falls', .58], ['Stone Mountain Falls', .56],
  ])
  for (const name of carolina) {
    const index = m.presets.findIndex(p => p.name === name)
    assert.ok(index >= 0, name)
    const s = m.preset(index)
    assert.equal(s.realLight, white.get(name) ?? .86, name)
    assert.equal(s.realFootLine, name === 'Hooker Falls' ? .85 : .46, name)
    assert.equal(airTime(s), askedTime(s), name)
  }
})

const pacific = ['Torrey Pines Falls', 'Del Mar at Low Tide', 'Moonlight Beach Break', 'La Jolla Shores']
test('the four Pacific coast views use their authored light, air and drop', () => {
  for (const name of pacific) {
    const index = m.presets.findIndex(p => p.name === name)
    assert.ok(index >= 0, name)
    const s = m.preset(index)
    assert.deepEqual([s.realLight, s.realAir, s.realHeight, s.realPace], [.82, .35, 28, 1], name)
    assert.equal(airTime(s), askedTime(s), name)
  }
})

// Scenes made for this water. Every other one keeps the look it had before.
const made = new Set(['Hidden Sanctuary', 'Skógafoss', ...['bank13', 'bank14'].flatMap((bank) => Object.keys(m.collections[bank] ?? {})), ...surging, ...later, ...gorge.keys(), ...carolina, ...pacific])

test('real falls stay off in every scene that was not made for them', () => {
  m.presets.forEach((p, i) => {
    if (made.has(p.name)) return
    const s = m.preset(i)
    for (const key of keys) assert.equal(s[key], defaults[key], p.name + ' ' + key)
  })
  for (const key of amounts) assert.equal(realFalls.defaults[key], 0, key)
})

test('the small cascade keeps its shadows, Horseshoe stays full and Victoria uses its Billows recipe', () => {
  const scene = name => m.preset(m.presets.findIndex(p => p.name === name))
  const small = scene('Hidden Sanctuary'), wide = scene('Niagara · Horseshoe Falls'), tall = scene('Victoria Falls')
  assert.equal(fallsLook(small), 'Real')
  assert.ok(small.spray === 75 && small.realShade > 1 && small.realFootLine > 0 && small.realLight < 1)
  assert.ok(wide.surgeBetween > 1 && wide.surgeEdge < .5 && wide.realSurges > 0 && wide.realSurges < .5)
  assert.ok(wide.realAir < 1 && wide.realLight > 0 && wide.realLight < 1)
  for (const [key, value] of Object.entries({ ...realFallsBank.base, ...surgeMixes['Victoria Falls'] }))
    assert.equal(tall[key], value, key)
})

test('files and links made earlier open and save with the same bytes', async () => {
  for (const name of ['Hidden Sanctuary', 'Skógafoss', 'Niagara · Horseshoe Falls', 'Victoria Falls', 'In the White Room']) {
    const index = m.presets.findIndex((p) => p.name === name)
    assert.ok(index >= 0, name)
    const data = JSON.parse(saved({ ...m.preset(index), flow: 7.25 }, index))
    for (const key of keys) delete data.settings[key]
    const old = JSON.stringify(data)
    const restored = m.restoreScene(old, new m.CameraRig(), new m.Simulation()).settings
    for (const key of keys) assert.equal(restored[key], defaults[key], name + ' ' + key)
    assert.equal(saved(restored, index), old, name)
    const link = await m.shareURL(old, site)
    assert.equal(await m.shareURL(await m.readShare(new URL(link).hash), site), link, name)
  }
})

test('a scene keeps the real falls it was saved with', async () => {
  const changed = {
    ...m.preset(0), realHeight: 60, realLight: .9, realAir: 1.4, realShade: .7, realCoarsen: .3, realGaps: .45, realClumps: .6, realClumpSize: .8, realSurges: .5,
    surgeSize: 1.4, surgeRate: .6, realPace: .8,
    surgeKind: 'Rolls', surgeWidth: 1.7, surgeEdge: .4, surgeTail: 2.2, surgeBetween: .3, surgeBreak: .25, surgeSway: .8,
    surgePattern: '-70:0 70:17', surgeRound: 4.5,
    realFootLine: .6, realPlume: 1.2, realVeil: .4, realGlow: .8,
  }
  const text = saved(changed, 0)
  const shared = await m.readShare(new URL(await m.shareURL(text, site)).hash)
  for (const file of [text, shared]) {
    const s = m.restoreScene(file, new m.CameraRig(), new m.Simulation()).settings
    for (const key of keys) assert.equal(s[key], changed[key], key)
  }
})

test('the panel, Explorer and presets cover the same settings', () => {
  const shown = [...realFallsBank.fields, ...realFallsBank.groups.flatMap((g) => g.fields)]
  // The pattern is one text, which only Stacks writes.
  assert.equal(settingLocations['Apps › Stacks'], 'surgePattern')
  assert.deepEqual([...shown, 'surgePattern'].sort(), [...keys].sort())
  const located = Object.entries(settingLocations).filter(([at]) => at.startsWith('Fluid › Real falls')).flatMap(([, v]) => v.split(' '))
  assert.deepEqual([...located, 'surgePattern'].sort(), [...keys].sort())
  for (const [name, recipe] of Object.entries(realFallsBank.recipes)) for (const [key, value] of Object.entries(recipe)) {
    if (key === 'surgeKind') { assert.ok(surgeKinds.includes(value), name); continue }
    const [, min, max] = controls[key]
    assert.ok(value >= min && value <= max, name + ' ' + key)
  }
  assert.equal(realFallsUniforms(m.preset(0)).length % 4, 0)
})

test('the shaders read each setting from the place it is written to', async () => {
  const files = ['common', 'real-foot', 'real-shape', 'surge', 'white-water', 'mist', 'falls', 'nappe']
  const text = files.map(readShader).join('\n')
  const placed = Object.keys(realFalls.defaults)
  const words = ['realLand', 'realMist', 'realBody', 'realClump'].flatMap((name) => ['x', 'y', 'z', 'w'].map((c) => `g.${name}.${c}`))
  // Give every setting a value of its own, then look for it by position.
  const s = m.preset(0)
  placed.forEach((key, i) => { s[key] = i + 1 })
  const sent = realFallsUniforms(s)
  assert.equal(sent.length, words.length)
  for (const [key, word] of Object.entries({
    realFootLine: 'g.realLand.x', realHeight: 'g.realLand.y', realVeil: 'g.realLand.z', realPlume: 'g.realLand.w',
    realPuffs: 'g.realMist.x', realGlow: 'g.realMist.y',
    realLight: 'g.realBody.x', realAir: 'g.realBody.y', realShade: 'g.realBody.z', realCoarsen: 'g.realBody.w',
    realGaps: 'g.realClump.x', realClumps: 'g.realClump.y', realClumpSize: 'g.realClump.z', realSurges: 'g.realClump.w',
  })) {
    assert.equal(sent[words.indexOf(word)], s[key], key)
    assert.ok(text.includes(word), `${key} is never read`)
  }
  // Size and pace travel with the clock of the surges.
  const sized = { ...m.preset(0), realHeight: 60, realPace: 1, realSurges: 1, surgeSize: 1.3, surgeRate: 1.1 }
  assert.deepEqual(new Surges().uniforms(sized, 0, 0).slice(0, 2), [1.3, 1.1])
  for (const word of ['g.surgeForm.x', 'g.surgeForm.y', 'g.surgeForm.z', 'g.surgeBeat.xy', 'g.surgeBeat.zw']) assert.ok(text.includes(word), word)
})

test('the clock of the surges stays short however long the water has run', () => {
  for (const kind of surgeKinds) for (const clock of [0, 6.87, 511.99, 512.25, 30417.3137, -3.2]) {
    const s = { ...m.preset(0), surgeKind: kind }, { small, large, seconds } = surgeLooks[kind]
    // Kinds with a time of their own count seconds, the others the flights of the water.
    const [, , short, , ...beats] = new Surges().uniforms(s, seconds ? -1 : clock, seconds ? clock * seconds : -1)
    const cycles = clock
    assert.ok(short >= 0 && short < 512)
    assert.ok(Math.abs((cycles - short) / 512 - Math.round((cycles - short) / 512)) < 1e-9)
    ;[small[0], large[0]].forEach((spacing, i) => {
      const [whole, rest] = beats.slice(2 * i, 2 * i + 2)
      assert.ok(Number.isInteger(whole) && rest >= 0 && rest < 1)
      assert.ok(Math.abs((whole + rest) * spacing - cycles) < 1e-6)
    })
  }
})

/** The pushes in the air as the shader gets them. */
const pushes = (sim, s = water) => {
  const data = sim.surges.uniforms(s, sim.transit.cycles, sim.transit.seconds).slice(8, 8 + 4 * Surges.most)
  return Array.from({ length: Surges.most }, (_, i) => data.slice(4 * i, 4 * i + 4)).filter((row) => row[2] > 0)
}
const pushesOf = (uniforms) => Array.from({ length: Surges.most }, (_, i) => uniforms.slice(8 + 4 * i, 12 + 4 * i)).filter(([, , size]) => size > 0)
const water = { ...m.preset(0), ...defaults, fallDirection: 1, realHeight: 60, realSurges: 1 }
const run = (sim, ticks, s = water) => { for (let i = 0; i < ticks; i++) sim.tick(s) }

/** The shaders' own formulas as functions here, so that the tests read the numbers the GPU gets. */
const builtin = {
  select: (no, yes, when) => (when ? yes : no), mix: (a, b, u) => a + (b - a) * u, fract: (x) => x - Math.floor(x),
  length: (v) => Math.hypot(...v), vec2f: (...v) => v, sat: (x) => Math.min(1, Math.max(0, x)), sqrt: Math.sqrt, min: Math.min, max: Math.max, abs: Math.abs, round: Math.round, openWater: () => 1,
}
builtin.clamp = (x, a, b) => Math.min(b, Math.max(a, x))
builtin.smoothstep = (a, b, x) => { const u = builtin.sat((x - a) / (b - a)); return u * u * (3 - 2 * u) }
/** The clocks of the falls, see fall-clock.wgsl. A number with a clock in it is a
 * plain number in double precision. long-clock.test.mjs has the real thing. */
Object.assign(builtin, {
  Fallen: (over, marks, blocks) => over + 512 * marks * blocks,
  clockPaced: (f, rate) => f * rate, clockLater: (f, by) => f + by, clockWithin: (f) => f,
  // There is no syrup here, and no setting moves. layer-clocks.test.mjs has the rest.
  clockScaled: (f, rate) => f * rate, sheetClock: (water) => water, MESH: 0,
})
/** The functions that read these clocks, as the shaders have them. */
const readers = Array.from(readShader('common').matchAll(/^fn (\w+)\((\w+):f32\)->(?:Fallen|f32)(\{[^}]*\})/gm))
  .filter(([, , , body]) => /cascadePhase\.[xy]|fallPace|fallBlocks|metalClock/.test(body))
  .map(([, name, arg, body]) => `const ${name} = (${arg}) => ${body.replace(/\blet\b/g, 'const')}`).join('\n')
const evaluate = (code, names) => new Function(...Object.keys(builtin), ...names, `${readers}\n${code}`).bind(null, ...Object.values(builtin))
/** A whole function of numbers, called with the globals first. */
const shaderFunction = (text, name) => {
  const [, args, body] = text.match(new RegExp(`fn ${name}\\(([^)]*)\\)->f32\\s*\\{([^}]*)\\}`))
  return evaluate(body.replace(/\blet\b/g, 'const'), ['g', ...args.split(',').map((arg) => arg.split(':')[0].trim())])
}
/** What one line of a longer function gives its name, with the names it reads passed in. */
const shaderLine = (text, within, name) => {
  const from = text.slice(text.indexOf(`fn ${within}(`))
  const [, value] = from.match(new RegExp(`(?:let|var) ${name}=([^;]*);`))
  return (g, values) => evaluate(`return ${value}`, ['g', ...Object.keys(values)])(g, ...Object.values(values))
}
const vectors = (data) => new Proxy({}, { get: (_, name) => {
  const [x, y, z, w] = readGlobal(data, name)
  return { x, y, z, w }
} })
/** A running scene and what its shaders get. */
const stage = (patch) => {
  const { renderer, device, output, maps, rig, sim, s } = setup(patch)
  const data = () => {
    device.log.uniforms.length = 0
    renderer.render(output, rig, sim, s, 0)
    return device.log.uniforms.find((u) => u.length === globalsLength)
  }
  return { sim, s, data, g: () => vectors(data()), end: () => { renderer.destroy(); maps.destroy(); output.destroy() } }
}
const near = (a, b, within = 2e-4) => assert.ok(Math.abs(a - b) <= within, `${a} is not ${b}`)
const globalsText = readShader('common').split(/struct Globals\s*\{/)[1].split('}')[0]
const slowly = { realHeight: 4 * LIP, realPace: 1 }

test('Fault Line keeps the lava connected over the folded lake and respects opaque rock', async () => {
  const toe = shaderFunction(readShader('falls'), 'lavaToe')
  const contact = shaderFunction(readShader('pool'), 'sheetContact')
  // The original scene can still be opened from a saved edit. Probe the
  // crease at the landing, including the last 3 cm above the actual lake.
  const fold = { ...m.preset(0), liquid: 'Magma', pattern: 'Origami', frequency: .59, amplitude: .54, pi: Math.PI, warp: 0 }
  const y = h => bendSpace(fold, [-.53, h, -1.07])[1]
  assert.ok(y(0) > -.06 && y(0) < -.05 && y(.03) < 0)
  near(y(.03) - y(0), .03)
  for (const height of [y(.03), y(0), -.04, .12]) {
    for (const flight of [.97, 1, 1.02]) assert.equal(toe({}, height, 0, flight, 1), 1)
    near(toe({}, height, 0, 1.045, 1), .5)
    assert.equal(toe({}, height, 0, 1.07, 1), 0)
  }
  for (const cut of [0, -.22, -.44]) {
    assert.equal(toe({}, cut - .01, cut, 1, 0), 0)
    assert.equal(toe({}, cut, cut, 1, 0), 1)
  }
  near(toe({}, -.04, 0, 1, .25), .25)
  for (const solid of [0, .999, 1, 48, 91, 113]) assert.equal(contact({}, solid, 0, 1), 0)
  for (const film of [.02, .73, .96]) {
    assert.equal(contact({}, film, 0, 1), 1)
    assert.equal(contact({}, film, 0, .25), .25)
    assert.equal(contact({}, film, 0, 0), 0)
    assert.equal(contact({}, film, .4, 0), 1)
  }
})

test('metal merges at the moving waterline without painting a distant strand at grazing angles', () => {
  const contact = shaderFunction(readShader('pool'), 'silverContact')
  const coverage = (height, distance, rise = .14, spread = 1.6) => contact({}, height, distance, rise, spread)
  assert.equal(coverage(0, 0), 1)
  const lip = coverage(.04, .1)
  assert.ok(lip > coverage(.09, .2) && lip < 1)
  assert.ok(coverage(.04, .1, 0) < lip)
  assert.ok(coverage(.01, .2, .14, .5) < coverage(.01, .2))
  assert.equal(coverage(.25, .25, .36), 0)
  assert.equal(coverage(.001, .5, .36, 2), 0)
})

test('the metal flare rises with the collar in either direction and settles when frozen', () => {
  const flare = shaderFunction(readShader('cataract'), 'silverFlare')
  const shoulder = (speed, ice, rise) =>
    flare({ cascadePhase: { z: speed }, ice: { x: ice }, metalFoot: { y: rise } }, .24)
  const flat = shoulder(1, 0, 0)
  assert.ok(shoulder(1, 0, .14) > flat)
  assert.equal(shoulder(-1, 0, .14), shoulder(1, 0, .14))
  assert.equal(shoulder(1, 1, .14), flat)
  assert.equal(shoulder(0, 0, .14), flat)
})

test('the Origami basin follows molten volume while the basalt above keeps the full fold', async () => {
  const fold = shaderFunction(readShader('common'), 'basinFold')
  const scene = { ...m.preset(0), pattern: 'Origami', frequency: .59, amplitude: .54, pi: Math.PI, warp: 0 }
  const point = (settings, y) => bendSpace({ ...scene, ...settings }, [-.53, y, -1.07])[1]
  for (const [settings, fraction] of [
    [{ liquid: 'Water' }, 0], [{ liquid: 'Magma' }, 1], [{ liquid: 'Magma', freeze: 100 }, 0],
    [{ liquid: 'Magma', freeze: 50 }, .5], [{ liquid: 'Water', liquidB: 'Magma', liquidMix: 25 }, .25],
    [{ liquid: 'Water', liquidC: 'Magma', mixDoseC: 100 }, .5],
  ]) {
    for (const y of [-.5, 0, .08, .3, 1.4, 2.6, 6.4]) {
      const original = point({ liquid: 'Water' }, y) - y
      near(point(settings, y) - y, original * fold({}, y, fraction))
      if (y >= 2.6 || fraction === 0) near(point(settings, y) - y, original)
    }
  }
  for (const sign of [-1, 1]) {
    let last = -10
    for (let y = -3; y <= 3; y += .02) {
      const height = y + sign * .96 * fold({}, y, 1)
      assert.ok(height > last, 'a full-strength fold cannot turn the surface inside out')
      last = height
    }
  }
})

test('tall falls take their time only when asked to', () => {
  const s = { ...m.preset(0), realHeight: LIP }
  const short = airTime(s)
  assert.equal(short, fallTime(s))
  assert.equal(airTime({ ...s, realHeight: 60 }), short, 'height alone changes no saved scene')
  assert.equal(airTime({ ...s, realPace: 1 }), short)
  const tall = { ...s, ...slowly }
  near(airTime(tall), 2 * short, 1e-12)
  assert.equal(fallTime(tall), short, 'the falls are drawn as before')
  // The falling water counts in its own flights.
  const [quick, slow] = [new m.Simulation(), new m.Simulation()]
  run(quick, 60, s)
  run(slow, 120, tall)
  near(quick.transit.cycles, slow.transit.cycles, 1e-9)
})

test('heavy white water never falls so fast that it flickers', () => {
  // Every scene of the library, every fall with a name and every kind as it comes keep their time.
  m.presets.forEach((p, i) => {
    const s = m.preset(i)
    assert.equal(airTime(s), askedTime(s), p.name)
  })
  const upright = { ...m.preset(0), realHeight: 60, realPace: .4 }
  near(askedTime(upright), fallTime(upright) * (60 / LIP) ** .2, 1e-12)
  const scene = { ...m.preset(0), ...realFallsBank.base }
  for (const [name, mix] of Object.entries(surgeMixes)) assert.equal(airTime({ ...scene, ...mix }), askedTime({ ...scene, ...mix }), name)
  const tall = { ...scene, ...realFallsBank.recipes['Tall and heavy'] }
  assert.ok(tall.realLight === 1 && tall.realClumps > .5)
  for (const surgeKind of surgeKinds) for (const realHeight of [10, 15, 60, 500]) {
    const s = { ...tall, realHeight, realPace: 1, realSurges: 1, surgeKind }
    assert.equal(airTime(s), askedTime(s), `${surgeKind} ${realHeight} m`)
  }
  assert.equal(airTime({ ...scene, realHeight: 60 }), askedTime(scene), 'falls without any of it too')
  // What flickered: low falls, and high ones that fall too fast.
  const bare = { ...tall, realSurges: 0 }, tongues = { ...tall, realSurges: 1, surgeKind: 'Tongues' }
  near(airTime({ ...bare, realHeight: 6.5, realPace: 1 }), 1.637, .001)
  near(airTime({ ...bare, realHeight: 8, realPace: 1 }), 1.554, .001)
  near(airTime({ ...bare, realPace: 0 }), 1.666, .001)
  for (const realPace of [0, .3, .5]) near(airTime({ ...tongues, realPace }), 2.301, .001)
  assert.ok(airTime({ ...bare, gravity: 25, realPace: 0 }) > 1.6, 'heavy gravity makes it no faster')
  const thread = { ...bare, realHeight: 6.5, lip: .2 }
  assert.equal(airTime(thread), askedTime(thread), 'a thread keeps its time')
  near(airTime({ ...tongues, realPace: 0, lip: .35 }), airTime({ ...tongues, realPace: 0 }), 1e-9)
  // Seconds in front of the screen count, however fast the clock of the falls runs.
  for (const [timeScale, fallDirection] of [[2, 1], [1, 2], [2, -2], [.5, 1]])
    for (const s of [bare, tongues]) {
      const fast = { ...s, realPace: .2, timeScale, fallDirection }, speed = Math.max(1, Math.abs(timeScale * fallDirection))
      near(airTime(fast) / speed, airTime({ ...s, realPace: .2, timeScale: 1, fallDirection: 1 }), 1e-9)
    }
  // Falls as low as the lip show no clumps and tongues, and other liquids have none of it.
  const unseen = { ...tongues, realHeight: LIP, realLight: 0 }
  assert.equal(airTime(unseen), askedTime(unseen))
  for (const liquid of ['Liquid metal', 'Sand', 'Molasses']) {
    const s = { ...tongues, ...m.withLiquid(liquid), realPace: 0 }
    assert.equal(airTime(s), askedTime(s), liquid)
  }
  // The panel names the time that it shows.
  const shown = (s) => m.equations(s, 0).Waterfall.filter(({ label }) => /fall time/.test(label)).map(({ label, value }) => [label, value])
  assert.deepEqual(shown({ ...tongues, realPace: 0 }), [['Calm fall time', airTime({ ...tongues, realPace: 0 })]])
  assert.deepEqual(shown({ ...tongues, realPace: 1 }), [['True fall time', airTime({ ...tongues, realPace: 1 })]])
  // No slider makes it jump.
  for (const [key, from, to] of [['realHeight', 6.4, 80], ['realPace', 0, 1], ['realLight', 0, 1], ['realClumps', 0, 1], ['realSurges', 0, 1], ['lip', .2, 1.7]])
    for (const s of [bare, tongues, { ...bare, realClumps: 0, realHeight: 7 }]) {
      // Only one input changes across these 401 evaluations of airTime.
      const sweep = { ...s, realPace: .2 }
      let before
      for (let i = 0; i <= 400; i++) {
        sweep[key] = from + (to - from) * i / 400
        const now = airTime(sweep)
        if (i % 200 === 0) assert.equal(now, airTime({ ...s, realPace: .2, [key]: sweep[key] }))
        if (before !== undefined) assert.ok(Math.abs(now - before) < .04, `${key} step ${i}: ${before} to ${now}`)
        before = now
      }
    }
})

test('without the slower fall the shaders and files get what they got before', () => {
  for (const patch of [{ realHeight: 60 }, { realPace: 1 }]) {
    const { sim, s, g, end } = stage(patch)
    try {
      run(sim, 90, s)
      const { fallPace, cascadePhase, physics } = g()
      assert.deepEqual(fallPace, { x: cascadePhase.x, y: cascadePhase.y, z: physics.z, w: 1 })
      assert.equal(sim.transit.snapshot().pace, undefined)
    } finally { end() }
  }
})

test('the slower fall changes nothing the shaders get but the clocks of the falling water', () => {
  const fields = Array.from(globalsText.matchAll(/(\w+):\s*(?:mat4x4f|vec4f|array)/g), ([, name]) => name)
  assert.ok(fields.length > 100)
  // More of the tongues would take their time without being asked.
  const surges = { realSurges: .3, realPlume: 1 }
  const [plain, slow] = [stage({ realHeight: 4 * LIP, ...surges }), stage({ ...slowly, ...surges })]
  try {
    const frames = [plain, slow].map(({ sim, s, data }) => { run(sim, 200, s); return data() })
    const changed = fields.filter((name) => String(readGlobal(frames[0], name)) !== String(readGlobal(frames[1], name)))
    assert.deepEqual(changed, ['cascadePhase', 'metalClock', 'patterns', 'fallPace', 'surgeForm', 'surgeBeat'])
    const [a, b] = frames.map((data) => vectors(data))
    assert.equal(a.cascadePhase.x, b.cascadePhase.x, 'the tap keeps its time')
    near(b.cascadePhase.y, a.cascadePhase.y / 2)
    near(b.fallPace.y, a.fallPace.y)
    near(b.fallPace.x, a.fallPace.x / 2)
    near(b.fallPace.z, 2 * a.fallPace.z)
  } finally { plain.end(); slow.end() }
})

test('slower water is as thick, lands as hard and keeps its folds, and the splash keeps its time', async () => {
  const [plunge, nappe, falls, rock] = ['plunge', 'nappe', 'falls', 'rock-spray'].map(readShader)
  const power = shaderFunction(plunge, 'plungePower'), fold = (g, y) => evaluate('return foldClock(y)', ['g', 'y'])(g, y)
  const speed = shaderLine(nappe, nappe.match(/fn (\w+)\([^)]*\)[^{]*\{[^}]*let speed=length/)[1], 'speed')
  const incoming = shaderLine(falls, 'waterSpray', 'incoming')
  const clock = shaderLine(falls, 'sheetPoint', 'clock'), advected = shaderLine(falls, 'sheetPoint', 'advected')
  const [plain, slow] = [stage({ realHeight: 4 * LIP }), stage(slowly)]
  try {
    for (let step = 0; step < 4; step++) {
      for (const { sim, s } of [plain, slow]) run(sim, 77, s)
      const [a, b] = [plain.g(), slow.g()]
      assert.equal(power(b, .9), power(a, .9))
      for (const t of [.1, .6, 1]) assert.equal(speed(b, { reach: 2, t }), speed(a, { reach: 2, t }))
      assert.equal(incoming(b, { s: { z: LIP }, rebound: 1 }), incoming(a, { s: { z: LIP }, rebound: 1 }))
      // As many folds between the lip and the pool, in the vertices and in the pixels.
      const release = (g, laneTime) => clock(g, { laneTime }), folds = (g, laneTime) => advected(g, { laneTime, beadTime: laneTime })
      for (const g of [a, b]) for (const t of [0, .3, 1]) near(fold(g, release(g, t)), folds(g, t))
      near(folds(b, 1) - folds(b, 0), folds(a, 1) - folds(a, 0))
      // The pulse that lands now left when the water did.
      near(release(b, 1), b.fallPace.z - b.cascadePhase.x)
      near(b.fallPace.z, airTime(slow.s))
      // A drop of the splash is in the same place of its arc.
      for (const [text, within] of [[falls, 'waterSpray'], [falls, 'materialSpray'], [rock, 'rockBurst']]) {
        const cycles = (g) => shaderLine(text, within, 'cycles')(g, { shift: 0 })
        near(cycles(b), cycles(a))
      }
      // One torn off the sheet stays with the water it came from.
      const torn = Array.from(falls.matchAll(/\{cycles=(clockPaced\(fallFlight\([^;]*);/g), ([, code]) => code)
      assert.equal(torn.length, 2)
      for (const code of torn) near(evaluate(`return ${code}`, ['g', 'ahead', 'shift'])(b, 0, 0), b.cascadePhase.y)
      // And one in the air carries the tongue and the pulse it left with.
      const released = shaderLine(falls, 'waterSpray', 'released'), pulse = falls.match(/let pulse=flowPulse\((shift-\(travel[^;]*)\);/)[1]
      const left = (g, delay) => evaluate(`return ${pulse}`, ['g', 'shift', 'travel', 'delay', 'share'])(g, 0, 1, delay, g.fallPace.w)
      near(left(b, 0) - left(b, .4), left(a, 0) - left(a, .4))
      near(released(b, { travel: 1, delay: .4, share: b.fallPace.w, ahead: 0 }), 1 - (b.cascadePhase.y - .4 * fallTime(slow.s) / airTime(slow.s)))
    }
  } finally { plain.end(); slow.end() }
})

test('the river ripples and the flames of lava keep pace with slower falls', async () => {
  const [falls, lava] = ['falls', 'lava-fire'].map(readShader)
  const travel = shaderFunction(falls, 'riverTravel'), flame = shaderLine(lava, 'fallsVent', 't')
  const [plain, slow] = [stage({ fallDirection: 1, realHeight: 4 * LIP }), stage({ fallDirection: 1, ...slowly })]
  try {
    for (const { sim, s } of [plain, slow]) run(sim, 77, s)
    // A river twice as fast as the jet. How many times faster does a ripple run down than the sheet it lies on?
    const slide = ({ g }) => {
      const { fallPace, physics, fluid, cascade, cascadePhase, upstream } = g(), jet = (1.48 + .75 * Math.sqrt(fluid.x / 10.5)) * cascade.z
      const fast = { fallPace, physics, fluid, cascade, cascadePhase, upstream, inlet: { z: 2 * jet / physics.z } }
      return fast.inlet.z * fallPace.z / (travel(fast, 0, 0) - travel(fast, 0, 1))
    }
    near(slide(plain), 1, .02)
    // Squeezing the ripples stops at three times, so that they never crowd into lines.
    near(slide(slow), 4 / 3, .02)
    const { cascadePhase } = slow.g(), at = (y) => flame({ cascadePhase: { y }, fallBlocks: { y: 0 } }, { r: { y: 0 }, HANG: .3 })
    near((at(cascadePhase.y + .5) - at(cascadePhase.y) + 1) % 1, .15)
  } finally { plain.end(); slow.end() }
})

for (const [age, open] of [[0, 'just opened'], [7 * 86400, 'open for a week']]) test(`moving the height, the time or the speed never jumps, and water never climbs back, ${open}`, async () => {
  const falls = readShader('falls')
  const clock = shaderLine(falls, 'sheetPoint', 'clock'), fold = (g, y) => evaluate('return foldClock(y)', ['g', 'y'])(g, y)
  const { sim, s, g, end } = stage({ realHeight: 500 })
  const places = [0, .5, 1]
  // The time that the pulse passing each place has left the lip, and the folds there.
  const read = () => {
    const now = g(), whole = now.fallBlocks
    return [
      ...places.map((laneTime) => 512 * whole.x - clock(now, { laneTime })), ...places.map((laneTime) => -fold(now, clock(now, { laneTime }))),
      now.cascadePhase.y + 512 * whole.y, now.fallPace.y + 512 * whole.w,
    ]
  }
  const dt = 1 / 60, still = 1e-4
  try {
    sim.time = sim.signalTime = age
    run(sim, 60, s)
    assert.ok(read()[0] >= age * s.fallDirection)
    let last = read()
    const steps = (count, change, direction = 1) => {
      for (let i = 0; i < count; i++) {
        change(i)
        s.fallDirection = direction
        run(sim, 2, s)
        const now = read()
        now.forEach((value, k) => {
          const by = (value - last[k]) * direction
          assert.ok(by > 0 && by < 4 * dt, `clock ${k} moved by ${by} at ${i}`)
        })
        last = now
      }
    }
    steps(20, () => { s.realPace = 1 })
    steps(20, () => { s.realPace = 0 })
    steps(60, (i) => { s.realPace = 1; s.realHeight = 250 + 243 * Math.sin(i) })
    steps(30, (i) => { s.realPace = .5 + .5 * Math.sin(1.7 * i) }, -1)
    steps(30, () => { s.realHeight = 60 })
    // With the time scale turned, the water goes on from where it is at the new speed.
    for (const timeScale of [2, .05, 1.3]) {
      s.timeScale = timeScale
      read().forEach((value, k) => { near(value, last[k], still) })
      const before = sim.time
      for (let i = 0; i < 20; i++) sim.advance(dt, s)
      const now = read(), ran = sim.time - before
      near(ran, 20 * dt * timeScale, 2 * dt)
      now.forEach((value, k) => { assert.ok(value - last[k] > -still && value - last[k] < 4 * ran + still, `clock ${k} moved by ${value - last[k]} at ${timeScale}`) })
      last = now
    }
    // While paused a slider moves nothing in the air.
    s.realPace = .2; s.realHeight = 480
    read().forEach((value, k) => { near(value, last[k], still) })
    // Nor does a stopped fall.
    s.fallDirection = 0
    run(sim, 30, s)
    read().forEach((value, k) => { near(value, last[k], still) })
  } finally { end() }
})

test('a file, a link and a photo keep the clocks of a slower fall', async () => {
  const s = m.validateSettings({ ...m.preset(0), ...slowly, realHeight: 60 })
  const sim = new m.Simulation(), rig = new m.CameraRig()
  rig.frame(s)
  run(sim, 300, s)
  s.realPace = .4
  run(sim, 9, s)
  const now = (from, at = s) => from.transit.paceUniforms(at, from.time, fallTime(at))
  assert.notEqual(sim.transit.stretch, airTime(s) / fallTime(s), 'caught while it changes')
  const text = m.sceneJSON(s, rig, sim, 0)
  for (const file of [text, await m.readShare(new URL(await m.shareURL(text, site)).hash)]) {
    const opened = new m.Simulation()
    const { settings } = m.restoreScene(file, new m.CameraRig(), opened)
    assert.deepEqual(opened.transit.snapshot(), sim.transit.snapshot())
    assert.deepEqual(now(opened, settings), now(sim))
    const photo = sim.forkForPhoto()
    for (const each of [photo, opened]) run(each, 40, settings)
    assert.deepEqual(now(opened, settings), now(photo))
  }
  for (const pace of [[1, 2, 3], 'long', [0, 0, 0, 1], [0, 0, 1, null]]) {
    const data = JSON.parse(text)
    data.physics.transit.pace = pace
    assert.throws(() => m.restoreScene(JSON.stringify(data), rig, sim))
  }
})

test('a fall down a rock slope opens again, however slow or fast its water is', async () => {
  const slopes = {
    'a tall fall down a slope': { realHeight: 248, realPace: 1, slideRun: 3 },
    'the tallest down the longest': { realHeight: 500, realPace: 1, slideRun: 8, slideSteps: 7 },
    'faster than through the air': { realHeight: LIP, slideRun: 8, slideSteps: 1, lip: .4, slideBulge: 2, slideBeds: 0, slideGather: .5 },
  }
  const paces = []
  for (const [name, slope] of Object.entries(slopes)) {
    const s = m.validateSettings({ ...m.preset(0), ...slowly, ...slope }), sim = new m.Simulation(), rig = new m.CameraRig()
    rig.frame(s)
    run(sim, 10, s)
    paces.push(sim.transit.snapshot().pace[2])
    const text = m.sceneJSON(s, rig, sim, 0), opened = new m.Simulation()
    for (const file of [text, await m.readShare(new URL(await m.shareURL(text, site)).hash)]) {
      m.restoreScene(file, new m.CameraRig(), opened)
      assert.deepEqual(opened.transit.snapshot(), sim.transit.snapshot(), name)
    }
  }
  assert(paces[0] > 9 && paces[1] > 30 && paces[2] < 1, 'outside the falls through the air: ' + paces)
})

test('behind the gate a change of pace makes no flash, and the water still adds up', () => {
  const s = m.validateSettings({ ...m.preset(0), worksEnabled: true, realHeight: 60, realPace: 1, fallDirection: 1 })
  const sim = new m.Simulation(), rig = new m.CameraRig()
  rig.frame(s)
  run(sim, 1500, s)
  for (const pace of [0, 1, .5, 0]) {
    s.realPace = pace
    const before = sim.transit.profile.slice()
    run(sim, 1, s)
    sim.transit.profile.forEach((q, i) => { near(q, before[i], .05) })
    run(sim, 200, s)
    near(sim.works.residual, 0, 1e-6)
    const opened = new m.Simulation()
    m.restoreScene(m.sceneJSON(s, rig, sim, 0), new m.CameraRig(), opened)
    near(opened.works.residual, 0, 1e-6)
  }
})

test('slower water falls along the same curve, and the panels keep its numbers', () => {
  for (const patch of [{}, { jetLaunch: 100 }, { jetLaunch: 100, gravity: 3 }]) {
    const s = m.validateSettings({ ...m.preset(0), realHeight: 60, ...patch }), slow = { ...s, realPace: 1 }
    assert.equal(jetReach(slow), jetReach(s))
    for (const u of [0, .5, 1]) assert.deepEqual(jetSection(slow, u), jetSection(s, u))
    const [rows, more] = [s, slow].map((of) => m.equations(of, 0).Waterfall)
    const extra = more.filter((row) => !rows.some((r) => r.label === row.label))
    assert.deepEqual(extra.map((row) => row.label), ['True fall time'])
    near(extra[0].value, airTime(slow), 1e-9)
    near(more.find((row) => row.label === 'Signed transport').value, s.fallDirection * LIP / airTime(slow), 1e-9)
    for (const label of ['Flight time', 'Vertical speed at impact', 'Peak return velocity', 'Spray apex above pool']) {
      const value = (list) => list.find((row) => row.label === label).value
      assert.equal(value(more), value(rows), label)
    }
  }
})

test('a preset with surges brings the slower fall', () => {
  // At full speed the fronts pass one spot too often on an upright phone.
  for (const [name, recipe] of Object.entries(realFallsBank.recipes)) if (recipe.realSurges > 0) assert.equal(recipe.realPace, 1, name)
})

test('a push sent by hand falls with the water, and reverse lifts it back', () => {
  const sim = new m.Simulation()
  run(sim, 30)
  assert.deepEqual(pushes(sim), [])
  const launch = sim.transit.cycles
  sim.sendSurge(-.4, 1.5)
  assert.deepEqual(pushes(sim), [], 'nothing before the clock moves')
  run(sim, 40)
  const [[across, flown, size, seed]] = pushes(sim)
  assert.deepEqual([across, size], [-.4, 1.5])
  assert.ok(Math.abs(flown - sim.transit.cycles + launch) < 1e-9)
  assert.ok(flown > 0 && flown < 1)
  // Pause runs no ticks, so the same frame comes out again.
  assert.deepEqual(pushes(sim), [[across, flown, size, seed]])
  run(sim, 20)
  run(sim, 20, { ...water, fallDirection: -1 })
  const [back] = pushes(sim)
  assert.ok(Math.abs(back[1] - flown) < 1e-9)
  assert.equal(back[3], seed)
  run(sim, 4000)
  assert.deepEqual(pushes(sim), [], 'it leaves after it has landed')
})

test('several pushes fly at once, and the newest takes the place of the oldest', () => {
  const sim = new m.Simulation()
  run(sim, 5)
  for (let i = 0; i <= Surges.most; i++) {
    sim.sendSurge(i / 10, 1)
    run(sim, 2)
  }
  const flying = pushes(sim)
  assert.equal(flying.length, Surges.most)
  assert.ok(Surges.most >= 4)
  assert.deepEqual(flying.map((row) => row[0]), Array.from({ length: Surges.most }, (_, i) => (i + 1) / 10))
  assert.ok(flying.every((row, i) => !i || row[1] < flying[i - 1][1]), 'oldest first')
  assert.equal(new Set(flying.map((row) => row[3])).size, flying.length, 'each has a shape of its own')
})

test('quick taps at one place come apart, and a drag lays its pushes at once', () => {
  const s = { ...water, realPace: 1 }, sim = new m.Simulation()
  run(sim, 5, s)
  // On every tick, faster than any finger.
  const landed = new Set()
  for (let i = 0; i < 240; i++) {
    sim.sendSurge(.2, 1, s)
    run(sim, 1, s)
    for (const [, flown] of pushes(sim, s)) landed.add(Math.round((sim.transit.cycles - flown) * airTime(s) * 1000))
  }
  const left = [...landed].sort((a, b) => a - b), gaps = left.slice(1).map((at, i) => at - left[i])
  assert.ok(left.length >= 4, 'they do come down')
  assert.ok(gaps.every((gap) => gap > 440), `${gaps} ms apart`)
  const laid = new m.Simulation()
  run(laid, 5, s)
  for (const across of [-.6, -.2, .2, .6]) laid.sendSurge(across, .5, s)
  run(laid, 2, s)
  assert.deepEqual(pushes(laid, s).map(([across]) => across), [-.6, -.2, .2, .6])
  assert.equal(new Set(pushes(laid, s).map(([, flown]) => flown)).size, 1, 'none of them waits')
})

test('a push keeps to the lip and to the sizes on offer', () => {
  const sim = new m.Simulation()
  run(sim, 5)
  sim.sendSurge(-9, .01)
  sim.sendSurge(9, 40)
  run(sim, 5)
  assert.deepEqual(pushes(sim).map(([across, , size]) => [across, size]), [[-1, .5], [1, 2]])
})

test('a photo takes the pushes along, a file and a new scene do not', () => {
  const sim = new m.Simulation()
  run(sim, 30)
  const rig = new m.CameraRig()
  rig.frame(water)
  const before = m.sceneJSON(water, rig, sim, 0)
  sim.sendSurge(.2, 1)
  assert.equal(m.sceneJSON(water, rig, sim, 0), before)
  run(sim, 10)
  const photo = sim.forkForPhoto()
  assert.deepEqual(pushes(photo), pushes(sim))
  const [there] = pushes(sim)
  run(photo, 10)
  assert.deepEqual(pushes(sim), [there], 'the photo has a clock of its own')
  m.restoreScene(m.sceneJSON(water, rig, sim, 0), rig, sim)
  assert.deepEqual(pushes(sim), [])
  sim.sendSurge(.2, 1)
  sim.clear()
  run(sim, 10)
  assert.deepEqual(pushes(sim), [])
})

test('the falls get the pushes that are in the air', async () => {
  const [globals, surge] = ['common', 'surge'].map(readShader)
  assert.ok(globals.includes(`surgeSent:array<vec4f,${Surges.most}>`))
  assert.ok(surge.includes(`i<${Surges.most};`))
  const { renderer, device, output, maps, rig, sim, s } = setup({ realHeight: 60, realPace: 1, realSurges: 1, surgeSize: 1.5, surgeRate: 1.4 })
  const frame = () => {
    device.log.uniforms.length = 0
    renderer.render(output, rig, sim, s, 0)
    return device.log.uniforms.find((u) => u.length === globalsLength)
  }
  try {
    run(sim, 5, s)
    assert.deepEqual(readGlobal(frame(), 'surgeForm').slice(0, 2).map((v) => Math.round(v * 1e6) / 1e6), [1.5, 1.4])
    assert.ok(readGlobal(frame(), 'surgeSent').every((v) => v === 0))
    sim.sendSurge(.5, 2)
    run(sim, 5, s)
    const [across, flown, size] = readGlobal(frame(), 'surgeSent')
    assert.deepEqual([across, size], [.5, 2])
    assert.ok(flown > 0)
  } finally {
    renderer.destroy(); maps.destroy(); output.destroy()
  }
})

/** The constants of Tongues as surge.wgsl has them, in the order of the uniforms. */
const written = async () => {
  const text = readShader('surge').match(/const TONGUES=SurgeLook\(([\s\S]*?)\);/)[1]
  return [...text.matchAll(/vec4f\(([^)]*)\)/g)].flatMap(([, row]) => row.split(',').map(Number))
}

test('tongues as they come have a shader of their own with these numbers built in', async () => {
  const s = { ...m.preset(0), ...defaults, realHeight: 60, realSurges: 1 }
  assert.deepEqual(surgeLook(s), await written())
  assert.equal(fallsLook(s), 'Surge')
  // Size and pace were there before the kinds.
  assert.equal(fallsLook({ ...s, surgeSize: 2, surgeRate: 3 }), 'Surge')
  for (const kind of surgeKinds.slice(1)) assert.equal(fallsLook({ ...s, surgeKind: kind }), 'Kinds', kind)
  for (const [key, [, min, max]] of Object.entries(surgeShape.controls)) for (const value of [min, max]) {
    const changed = { ...s, [key]: value }
    assert.equal(fallsLook(changed), value === surgeShape.defaults[key] ? 'Surge' : 'Kinds', key)
    assert.deepEqual(surgeLook(plainSurges(changed)), surgeLook(s))
  }
  assert.equal(fallsLook({ ...s, realSurges: 0, surgeKind: 'Rolls' }), '', 'no surges, no cost')
})

test('another kind of surge comes in while an LFO, a macro or weather moves the scene', async () => {
  for (const patch of [{ surgeKind: 'Rockets' }, { surgeWidth: 1.5 }]) {
    const scene = setup({ realHeight: 60, realSurges: 1, routes: { mist: 1 } }), { output, rig, sim, renderer } = scene
    let { s } = scene
    const look = [], { falls } = renderer.p
    renderer.p.falls = (part, rock, sheet, stain) => { look.push(sheet); return falls(part, rock, sheet, stain) }
    renderer.warm(s, false)
    await renderer.p.settled()
    const frame = () => {
      const live = m.renderSettings(s, sim)
      assert.notEqual(live, s, 'drawn through a view of the scene')
      renderer.render(output, rig, sim, live, 0)
      return look.at(-1)
    }
    frame()
    assert.equal(frame(), 'Surge')
    s = { ...s, ...patch }
    assert.equal(frame(), 'Surge', 'the tongues stay while the other shader is compiled')
    for (let i = 0; i < 20 && renderer.growing; i++) {
      await renderer.looks.pending
      frame()
    }
    assert.equal(look.at(-1), 'Kinds')
  }
})

test('the shader knows every kind by its place in the list', async () => {
  const surge = readShader('surge')
  surgeKinds.forEach((kind, i) => {
    assert.equal(surgeLook({ ...m.preset(0), surgeKind: kind })[0], i)
    const named = surge.match(new RegExp(`const ${kind.toUpperCase()}=(\\d+)\\.;`))
    if (named) assert.equal(+named[1], i, kind)
  })
  for (const [, name] of surge.matchAll(/const ([A-Z]+)=\d+\.;/g)) assert.ok(surgeKinds.some((kind) => kind.toUpperCase() === name), name)
  assert.throws(() => m.validateSettings({ ...m.preset(0), surgeKind: 'Icebergs' }))
})

test('every slider reaches the shader for every kind', () => {
  const s = { ...m.preset(0), realHeight: 60, realSurges: 1 }
  for (const kind of surgeKinds) for (const [key, [, min, max]] of Object.entries(surgeShape.controls))
    assert.notDeepEqual(surgeLook({ ...s, surgeKind: kind, [key]: min }), surgeLook({ ...s, surgeKind: kind, [key]: max }), `${kind} ${key}`)
})

test('water between runs from none, over what the kind has, to the whole curtain', () => {
  const s = { ...m.preset(0), realHeight: 60, realSurges: 1 }
  const between = (kind, surgeBetween) => surgeLook({ ...s, surgeKind: kind, surgeBetween })[1]
  for (const kind of surgeKinds) {
    assert.equal(between(kind, 0), 0, kind)
    assert.equal(between(kind, 1), surgeLooks[kind].between, kind)
    assert.equal(between(kind, 2), 1, kind)
  }
})

test('the stream sways only while there are surges', () => {
  const s = { ...m.preset(0), realHeight: 60, realSurges: 1, surgeSway: 1 }
  assert.equal(surgeLook(s)[3], 1)
  assert.equal(surgeLook({ ...s, realSurges: 0 })[3], 0)
  assert.equal(surgeLook({ ...s, realHeight: realFalls.defaults.realHeight })[3], 0)
})

test('the noise of each kind meets itself when its clock starts again', () => {
  // Holes and stripes are counted in cells of the noise, 512 across.
  for (const kind of surgeKinds.slice(1)) for (const [spacing] of [surgeLooks[kind].small, surgeLooks[kind].large])
    if (kind === 'Tears') assert.equal(1 / spacing % 1, 0, kind)
})

test('the net of Tears and its glints stay where they are when the clock starts again, with every tail', async () => {
  const text = readShader('surge'), g = { surgeForm: { x: 1 } }, [, min, max, step] = surgeShape.controls.surgeTail
  /** Where a function reads the noise. */
  const places = (name, names) => {
    const body = text.slice(text.indexOf(`fn ${name}(`)).split('\n}')[0]
    const reads = [...body.matchAll(/(?:realGrain|surgeTear)\(vec2f\((.*?)\)\)[.;]/g)]
    return evaluate(`return [${reads.map(([, at]) => at)}]`, names)
  }
  const net = places('surgeNet', ['g', 'k', 'rows', 'release', 'track', 'p']), glints = places('surgeGlints', ['x', 'release', 'lanes', 'rows'])
  const rowsOf = shaderLine(text, 'surgeNet', 'rows')
  for (let i = 0; i <= Math.round((max - min) / step); i++) {
    const surgeTail = min + i * step, look = surgeLook({ ...water, surgeKind: 'Tears', surgeTail })
    const k = { small: { x: look[4], y: look[5] }, large: { x: look[8], y: look[9] }, tail: { x: look[16] } }
    const rows = rowsOf(g, { k })
    const at = (release) => [...net(g, k, rows, release, .7, { x: 3.1, y: rows * release }), ...glints(.7, release, 33, 3 * rows)]
    const before = at(511.75), after = at(-.25)
    assert.equal(before.length, 12)
    before.forEach((place, j) => {
      const blocks = (place - after[j]) / 512
      assert.ok(Math.abs(blocks - Math.round(blocks)) < 1e-9, `tail ${surgeTail.toFixed(2)}, place ${j} moves ${blocks} blocks`)
    })
  }
})

test('a push falls at the pace of its kind', () => {
  /** Seconds in the air, and the flights in that time. */
  const fall = (s) => {
    const sim = new m.Simulation()
    run(sim, 10, s)
    const left = sim.transit.seconds
    sim.sendSurge(0, 1, s)
    run(sim, 30, s)
    return { sim, seconds: sim.transit.seconds - left, flown: pushes(sim, s)[0][1] }
  }
  for (const kind of surgeKinds.slice(1)) {
    const s = { ...water, surgeKind: kind }, { sim, seconds, flown } = fall(s)
    assert.ok(Math.abs(flown - seconds / surgeLooks[kind].seconds) < 1e-9, kind)
    // Water that falls slower than the kind would takes the pushes along.
    const slow = { ...s, gravity: .3 }, slower = fall(slow)
    assert.ok(fallTime(slow) > surgeLooks[kind].seconds)
    assert.ok(Math.abs(slower.flown - slower.seconds / airTime(slow)) < 1e-9, kind)
    assert.ok(Math.abs(new Surges().uniforms(slow, 0, 1.25 * airTime(slow))[2] - 1.25) < 1e-9)
    // One in the air stays where it is when the falls change.
    for (const other of [slow, water]) assert.ok(Math.abs(pushes(sim, other)[0][1] - flown) < 1e-9, kind)
  }
})

test('pushes sent by hand keep their way when the falls get faster, slower or taller', () => {
  const { sin, cos, PI, abs, max } = Math
  const changes = {
    'the time from 1 to 2': (t) => ({ timeScale: t < 3 ? 1 : 2 }),
    'the time from .05 to 2 at .3 Hz': (t) => ({ timeScale: 1.02 + .97 * sin(.6 * PI * t) }),
    'direction from 2 to -2 at .5 Hz': (t) => ({ fallDirection: 2 * cos(PI * t) }),
    'the height from 20 to 200 m at .2 Hz': (t) => ({ realHeight: 110 + 90 * sin(.4 * PI * t) }),
    'another kind': (t) => ({ surgeKind: surgeKinds[Math.floor(t) % surgeKinds.length] }),
  }
  for (const surgeKind of ['Rolls', 'Billows', 'Tongues']) for (const [name, at] of Object.entries(changes)) {
    const sim = new m.Simulation(), text = `${surgeKind}, ${name}`
    let before = new Map(), clock = 0, seen = 0
    for (let i = 0; i < 60 * 12; i++) {
      const s = Object.assign(Object.create(water), { realHeight: 60, realPace: 1, surgeKind }, at(i / 60))
      if (i % 40 === 0) sim.sendSurge(-.8 + .2 * (i / 40 % 8), 1, s)
      sim.advance(1 / 60, s)
      const step = (sim.transit.seconds - clock) / surgeSeconds(s), now = new Map(pushes(sim, s).map((push) => [push[3], push[1]]))
      clock = sim.transit.seconds
      for (const [seed, flown] of now) {
        const from = before.get(seed) ?? max(0, flown - step)
        assert.ok(abs(flown - from - step) < 1e-9 || !before.has(seed) && flown < abs(step) + 1e-9, `${text}: one jumps from ${from.toFixed(3)} to ${flown.toFixed(3)} at ${(i / 60).toFixed(2)} s`)
      }
      seen = max(seen, now.size)
      before = now
    }
    assert.ok(seen > 1, text)
  }
})

test('a push sent before the first step of an opened scene comes down', () => {
  const s = { ...water, surgeKind: 'Rolls' }, sim = new m.Simulation(), rig = new m.CameraRig(), opened = new m.Simulation()
  run(sim, 4000, s)
  rig.frame(s)
  m.restoreScene(m.sceneJSON(s, rig, sim, 0), rig, opened)
  const from = opened.transit.seconds
  assert.ok(from > 10)
  opened.sendSurge(.2, 1, s)
  run(opened, 20, s)
  const [[across, flown]] = pushes(opened, s)
  assert.equal(across, .2)
  assert.ok(Math.abs(flown - (opened.transit.seconds - from) / surgeSeconds(s)) < 1e-9)
})

test('separate jets with surges take the shader that keeps the gaps open', () => {
  const jets = { ...water, waterfallShape: 'Curtain', fallBands: 4, fallGap: 8, fallStrength: 100 }
  assert.equal(fallsLook(jets), 'Kinds')
  assert.equal(fallsLook({ ...jets, fallBands: 1 }), 'Surge', 'one sheet, as at Skógafoss')
  assert.equal(fallsLook({ ...jets, fallGap: -42 }), 'Surge', 'closed')
  assert.equal(fallsLook({ ...jets, fallStrength: 0 }), 'Surge')
  assert.equal(fallsLook({ ...jets, realSurges: 0, realLight: 1 }), 'Real', 'nothing changes without surges')
})

test('rockets settle at the speed of the real ones when the falls take their true time', () => {
  const s = { ...water, surgeKind: 'Rockets', realHeight: 436 }
  // Without the true time they keep the time that is calm to look at.
  assert.equal(new Surges().uniforms(s, 1.25, surgeLooks.Rockets.seconds * 3)[2], 3)
  const tall = new Surges().uniforms({ ...s, realPace: 1 }, 1.25, 436 / surgeLooks.Rockets.steady * 3)[2]
  assert.ok(Math.abs(tall - 3) < 1e-9)
})

test('surges stay in place while the time of a fall changes, however long a scene has run', () => {
  const s = { ...water, surgeKind: 'Rockets', realPace: 1, realHeight: 300 }
  const surges = new Surges(), at = (settings, seconds) => surges.uniforms(settings, 0, seconds)[2]
  surges.advance(s, 600)
  const before = at(s, 600)
  // Higher, then so low that the kind's least time takes over, then slower than the kind.
  for (const change of [{ realHeight: 301 }, { realHeight: 436 }, { realHeight: 20 }, { gravity: .3 }])
    assert.ok(Math.abs(at({ ...s, ...change }, 600) - before) < 1e-9, JSON.stringify(change))
  const copy = new Surges()
  copy.copy(surges)
  assert.equal(copy.uniforms(s, 0, 600)[2], before, 'a photo too')
  surges.clear()
  assert.equal(at(s, 0), 0)
})

test('repeating pushes move between two steps, and a saved scene that opens paused shows its own', () => {
  const s = { ...water, surgeKind: 'Rolls', surgePattern: '-50:0 0:30 50:50', surgeRound: 6 }, own = surgeLooks.Rolls.seconds
  const at = (surges, seconds) => {
    const data = surges.uniforms(s, 0, seconds).slice(8, 8 + 4 * Surges.most)
    return Array.from({ length: Surges.most }, (_, i) => data.slice(4 * i, 4 * i + 4)).filter(([, , size]) => size > 0)
  }
  const surges = new Surges()
  surges.advance(s, 604.5)
  const before = at(surges, 604.5), after = at(surges, 604.51)
  assert.ok(before.length > 2)
  for (const [i, [, flown]] of before.entries()) assert.ok(Math.abs(after[i][1] - flown - .01 / own) < 1e-9, 'they fall with the water')
  // It has taken no step yet, only its clock is there.
  const opened = at(new Surges(), 604.5)
  assert.equal(opened.length, before.length)
  for (const [i, push] of opened.entries()) for (const [part, value] of push.entries()) assert.ok(Math.abs(value - before[i][part]) < 1e-6)
})

test('repeating pushes in the air fall on while the round, the fall time or the kind changes', () => {
  const s = { ...water, surgeKind: 'Rockets', realPace: 1, realHeight: 100, surgePattern: '-50:0 0:30 50:50', surgeRound: 6 }
  const at = (surges, now, seconds) => {
    const data = surges.uniforms(now, 0, seconds).slice(8, 8 + 4 * Surges.most)
    return new Map(Array.from({ length: Surges.most }, (_, i) => data.slice(4 * i, 4 * i + 4)).filter(([, , size]) => size > 0).map(([across, flown, , seed]) => [seed, { across, flown }]))
  }
  const near = (before, after, most, text) => {
    // The ninth takes the place of the oldest.
    const oldest = before.size === Surges.most ? Math.max(...[...before.values()].map(({ flown }) => flown)) : Infinity
    for (const [seed, { across, flown }] of before) if (flown + most < 2.5 && flown < oldest) {
      assert.ok(after.has(seed), `${text}: one is gone at ${flown}`)
      assert.equal(after.get(seed).across, across)
      assert.ok(Math.abs(after.get(seed).flown - flown) <= most, `${text}: one jumps from ${flown} to ${after.get(seed).flown}`)
    }
    for (const [seed, { flown }] of after) assert.ok(before.has(seed) || flown <= most, `${text}: one comes from nowhere at ${flown}`)
  }
  const changes = [{ surgeRound: 3 }, { surgeRound: 12 }, { realHeight: 300 }, { realHeight: 20, realPace: .6 }, { surgeKind: 'Smoke' }, { surgeRound: 3, surgePattern: '-50:0 0:20 50:50' }]
  for (const change of changes) {
    const text = JSON.stringify(change), surges = new Surges(), next = { ...s, ...change }
    surges.advance(s, 604.5)
    surges.advance(s, 604.6)
    let before = at(surges, s, 604.6)
    assert.ok(before.size > 1)
    near(before, at(surges, next, 604.6), 1e-9, `${text} while paused`)
    const photo = new Surges()
    for (let i = 1; i < 1200; i++) {
      const seconds = 604.6 + i / 60
      surges.advance(next, seconds)
      const after = at(surges, next, seconds)
      near(before, after, .02, `${text} after ${i} pictures`)
      if (i === 30) {
        photo.copy(surges)
        assert.deepEqual(at(photo, next, seconds), after, 'a photo shows the same')
      }
      before = after
    }
  }
  // Dragged, every picture brings another round.
  const surges = new Surges()
  surges.advance(s, 604.5)
  surges.advance(s, 604.6)
  let before = at(surges, s, 604.6)
  for (let i = 1; i < 900; i++) {
    const now = { ...s, surgeRound: 7.5 + 4.5 * Math.sin(i / 60) }
    surges.advance(now, 604.6 + i / 60)
    const after = at(surges, now, 604.6 + i / 60)
    near(before, after, .02, `dragged, ${i}`)
    before = after
  }
})

test('without a change the clock alone says where the repeating pushes are', () => {
  const s = { ...water, surgeKind: 'Rolls', surgePattern: '-50:0 0:30 50:50', surgeRound: 6 }, surges = new Surges()
  for (let i = 0; i <= 1200; i++) surges.advance(s, i / 60)
  const { turn } = surges, own = surgeLooks.Rolls.seconds, expected = []
  for (const [i, [across, moment]] of [[-.5, 0], [0, 30], [.5, 50]].entries()) for (let round = Math.floor(turn - moment / 100); (turn - moment / 100 - round) * 6 / own <= 2.5; round--)
    expected.push([across, (turn - moment / 100 - round) * 6 / own, 1, Math.abs(round * 31 + i * 97 + 53) % 512])
  expected.sort((a, b) => b[1] - a[1])
  const data = surges.uniforms(s, 0, 20).slice(8, 8 + 4 * Surges.most)
  assert.ok(expected.length > 2)
  assert.deepEqual(data.slice(0, 4 * expected.length), expected.flat())
  // An edit of the pushes alone shows at once, also right after another round.
  surges.advance({ ...s, surgeRound: 9 }, 20.1)
  const moved = { ...s, surgeRound: 9, surgePattern: '70:0' }
  assert.ok(pushesOf(surges.uniforms(moved, 0, 20.1)).every(([across]) => across === .7))
  // Reverse goes back past the change with pushes in the air.
  for (let i = 0; i < 600; i++) surges.advance({ ...s, surgeRound: 9 }, 20.1 - i / 60)
  assert.ok(pushesOf(surges.uniforms({ ...s, surgeRound: 9 }, 0, 20.1 - 599 / 60)).length)
  surges.clear()
  surges.advance(s, 20)
  assert.deepEqual(surges.uniforms(s, 0, 20), new Surges().uniforms(s, 0, 20), 'a new scene starts without them')
})

test('reverse long after a change brings every push back', () => {
  const surges = new Surges(), s = (surgeRound) => ({ ...water, surgeKind: 'Rolls', surgePattern: '-50:0 0:30 50:50', surgeRound })
  const before = s(6), after = s(12), own = surgeLooks.Rolls.seconds, step = 1 / 60
  const at = (seconds) => pushesOf(surges.uniforms(after, 0, seconds)).map(([across, flown, , seed]) => ({ across, seconds: flown * own, seed }))
  for (let i = 0; i <= 60 * 20; i++) surges.advance(before, i * step)
  for (let i = 60 * 20 + 1; i <= 60 * 120; i++) surges.advance(after, i * step)
  let now = at(120)
  // Past the change and on, to where the scene began.
  for (let i = 60 * 120 - 1; i > 0; i--) {
    surges.advance(after, i * step)
    const next = at(i * step), known = new Map(next.map((push) => [push.seed, push]))
    for (const { seed, seconds } of now) {
      if (known.has(seed)) assert.ok(Math.abs(known.get(seed).seconds - seconds + step) < 1e-6, `one jumps at ${(i * step).toFixed(2)} s`)
      else assert.ok(seconds < step + 1e-6, `one is gone at ${(i * step).toFixed(2)} s, ${seconds.toFixed(2)} s below the lip`)
    }
    // A round of twelve seconds has two or three of them in the air.
    if (i * step > 12) assert.ok(next.length > 1, `${next.length} at ${(i * step).toFixed(2)} s`)
    now = next
  }
})

test('pushes keep their way when Fall direction or the time swings through reverse', () => {
  const { sin, cos, PI, abs } = Math, seconds = 60, heights = [.2, .4, .6, .8]
  const eight = writePattern(Array.from({ length: 8 }, (_, i) => ({ across: 20 * i - 70, moment: 12 * i })))
  const swings = {
    'direction from 2 to -2 at .1 Hz': (t) => ({ fallDirection: 2 * cos(.2 * PI * t) }),
    'direction from 2 to -2 at .5 Hz': (t) => ({ fallDirection: 2 * cos(PI * t) }),
    'direction from -2 to -1 at .3 Hz': (t) => ({ fallDirection: -1.5 + .5 * sin(.6 * PI * t) }),
    'reverse with the time from .05 to 2': (t) => ({ fallDirection: -1, timeScale: 1.02 + .97 * sin(.6 * PI * t) }),
    'reverse for half a minute': (t) => ({ fallDirection: t < 5 || t > 35 ? 1 : -2 }),
    'reverse soon after a longer round': (t) => ({ surgeRound: t < 6 ? 6 : 12, fallDirection: t < 8 || t > 50 ? 1 : -1 }),
  }
  for (const surgePattern of ['-50:0 0:30 50:50', eight]) for (const [name, at] of Object.entries(swings)) {
    const surges = new Surges(), passes = heights.map(() => []), text = `${name}, ${surgePattern}`
    let clock = 600, before
    for (let i = 0; i <= 60 * seconds; i++) {
      const t = i / 60, s = Object.assign(Object.create(water), { surgeKind: 'Rolls', realHeight: 60, surgePattern, surgeRound: 6, timeScale: 1, fallDirection: 1 }, at(t))
      const passed = i ? s.fallDirection * s.timeScale / 60 : 0
      clock += passed
      surges.advance(s, clock)
      const step = passed / surgeSeconds(s), now = new Map(pushesOf(surges.uniforms(s, 0, clock)).map((push) => [`${push[0]} ${push[3]}`, push]))
      // They come and go at the lip or under the falls, or as faint as the ninth.
      const mayGo = ([, flown, size]) => flown < abs(step) + 1e-6 || flown > 2.5 - abs(step) - 1e-6 || size < .1
      for (const [key, push] of now) {
        const was = before?.get(key)
        if (was) {
          assert.ok(abs(push[1] - was[1] - step) < 1e-6, `${text}: one jumps from ${was[1].toFixed(3)} to ${push[1].toFixed(3)} at ${t.toFixed(2)} s`)
          heights.forEach((height, h) => { if (was[1] < height !== push[1] < height) passes[h].push(t) })
        } else if (before) assert.ok(mayGo(push), `${text}: one comes from nowhere at ${t.toFixed(2)} s, ${push[1].toFixed(2)} flights below the lip`)
      }
      for (const [key, push] of before ?? []) assert.ok(now.has(key) || mayGo(push), `${text}: one is gone at ${t.toFixed(2)} s, ${push[1].toFixed(2)} flights below the lip`)
      before = now
    }
    for (const times of passes) for (const [i, t] of times.entries()) assert.ok(!(times[i + 3] - t < 1), `${text}: four fronts at one height within a second, from ${t.toFixed(2)} s`)
  }
})

test('in reverse the oldest push changes its size bit by bit, whatever swings', () => {
  const { sin, PI, abs } = Math
  const eight = writePattern(Array.from({ length: 8 }, (_, i) => ({ across: 20 * i - 70, moment: 12 * i })))
  const swings = {
    'the round from 3 to 12': (x) => ({ surgeRound: 7.5 + 4.5 * x }), 'the time from .05 to 2': (x) => ({ timeScale: 1.02 + .97 * x }),
    'the height from 36 to 84 m': (x) => ({ realHeight: 60 + 24 * x }), 'the direction from -2 to -.5': (x) => ({ fallDirection: -1.25 + .75 * x }),
  }
  for (const surgePattern of [eight, '-60:0 60:4 -20:8 20:12 0:50']) for (const [name, at] of Object.entries(swings)) for (const hertz of [.1, .5, 2]) {
    const surges = new Surges()
    let clock = 600, before, faint = 0
    for (let i = 0; i <= 60 * 40; i++) {
      const s = Object.assign(Object.create(water), { surgeKind: 'Rolls', realPace: 1, surgePattern, surgeRound: 6, timeScale: 1, fallDirection: -1 }, at(sin(2 * PI * hertz * i / 60)))
      const passed = i ? s.fallDirection * s.timeScale / 60 : 0
      clock += passed
      surges.advance(s, clock)
      const step = abs(passed / surgeSeconds(s)), now = new Map(pushesOf(surges.uniforms(s, 0, clock)).map((push) => [`${push[0]} ${push[3]}`, push]))
      for (const [key, [, flown, size]] of before ?? []) {
        const next = now.get(key)?.[2] ?? 0
        if (flown > step && flown < 1.5) assert.ok(abs(next - size) < .1 + 3 * step / .35, `${name} at ${hertz} Hz, ${surgePattern}: one goes from ${size.toFixed(2)} to ${next.toFixed(2)} at ${(i / 60).toFixed(2)} s`)
        if (size < .5) faint++
      }
      before = now
    }
    if (surgePattern === eight) assert.ok(faint > 20, `${name}: there is one that dwindles`)
  }
})

test('when several pushes leave together, all those they replace dwindle first', () => {
  const together = writePattern([0, 50].flatMap((moment) => [-80, -27, 27, 80].map((across) => ({ across, moment }))))
  const uneven = '-80:0 -80:30 -27:30 27:30 80:30 -40:50 40:50', { abs } = Math
  for (const [surgeKind, realHeight] of [['Tongues', 400], ['Rolls', 60]]) for (const surgePattern of [together, uneven]) for (const fallDirection of [1, -1]) for (const taps of [0, 1]) {
    const sim = new m.Simulation(), s = { ...water, surgeKind, realHeight, realPace: 1, surgePattern, surgeRound: 3, surgeSize: 1, timeScale: 1, fallDirection: 1 }
    for (let i = 0; i < 600; i++) sim.advance(1 / 60, s)
    const now = { ...s, fallDirection }, text = `${surgeKind} at ${realHeight} m, ${surgePattern}, direction ${fallDirection}, ${taps ? 'with' : 'without'} taps`
    let before = [], dwindled = 0
    for (let i = 0; i < 60 * 12; i++) {
      const tap = taps && i % 100 === 40
      if (tap) sim.sendSurge(.1, 1, now)
      const from = sim.transit.seconds
      sim.advance(1 / 60, now)
      const step = (sim.transit.seconds - from) / surgeSeconds(now), next = pushesOf(sim.surges.uniforms(now, sim.transit.cycles, sim.transit.seconds))
      const same = ([across, flown], [place, later]) => place === across && abs(later - flown - step) < 1e-6
      const inSight = ([, flown]) => flown > abs(step) + 1e-6 && flown < 2.5 - abs(step) - 1e-6
      // One sent by hand comes at once, and the oldest makes room for it.
      let room = tap ? 1 : 0
      if (i) for (const [some, others, way] of [[before, next, 1], [next, before, -1]]) for (const push of some) if (inSight(push)) {
        const size = others.find((other) => way > 0 ? same(push, other) : same(other, push))?.[2] ?? 0
        if (!size && way > 0 && room-- > 0) continue
        assert.ok(abs(size - push[2]) < .1, `${text}: one goes ${way > 0 ? 'from' : 'to'} ${push[2].toFixed(2)} ${way > 0 ? 'to' : 'from'} ${size.toFixed(2)} at ${(i / 60).toFixed(2)} s, ${push[1].toFixed(2)} flights down`)
      }
      if (next.filter(([, , size]) => size < .9).length > 1) dwindled++
      before = next
    }
    if (surgePattern === together) assert.ok(dwindled > 20, `${text}: ${dwindled}`)
  }
})

test('pushes that reverse has lifted over the lip together come down together', () => {
  const surgePattern = writePattern([0, 50].flatMap((moment) => [-80, -27, 27, 80].map((across) => ({ across, moment }))))
  const s = { ...water, surgeKind: 'Rolls', realHeight: 60, realPace: 1, surgePattern, surgeRound: 6, timeScale: 1, fallDirection: 1 }, back = { ...s, fallDirection: -1 }
  for (const change of [{}, { timeScale: 1.5 }, { realHeight: 80 }, { surgeRound: 7 }, { fallDirection: 1.5 }]) {
    const surges = new Surges(), run = (s, from, seconds) => {
      let clock = from
      for (let i = 0; i < 60 * seconds; i++) {
        clock += s.fallDirection * s.timeScale / 60
        surges.advance(s, clock)
      }
      return clock
    }
    // Four have left at 606 s. Reverse lifts them, and a change comes while they wait over the lip.
    let clock = run(back, run(s, 600, 7), 1.5)
    const later = { ...s, ...change }
    clock = run({ ...later, fallDirection: -later.fallDirection }, clock, .2)
    clock = run(later, clock, 2)
    const young = pushesOf(surges.uniforms(later, 0, clock)).filter(([, flown]) => flown < .7).map(([across]) => across).sort((a, b) => a - b)
    assert.deepEqual(young, [-.8, -.27, .27, .8], JSON.stringify(change))
  }
})

test('no repeating push goes from one picture to the next while it is still in sight', () => {
  const surges = new Surges()
  const pattern = writePattern([-70, 70, -50, 50, -30, 30, -10, 10].map((across, i) => ({ across, moment: 12 * i })))
  const s = { ...water, surgeKind: 'Rockets', realPace: 1, realHeight: 436, surgePattern: pattern, surgeRound: 6, surgeSize: 1.5 }
  let before = new Map(), gone = 0
  for (let i = 0; i < 1200; i++) {
    surges.advance(s, 30 + i / 60)
    const data = surges.uniforms(s, 0, 30 + i / 60).slice(8, 8 + 4 * Surges.most), now = new Map()
    for (let p = 0; p < Surges.most; p++) {
      const [, flown, size, seed] = data.slice(4 * p)
      assert.ok(size > 0, 'a size of 0 would end the list')
      now.set(seed, [flown, size])
      if (before.has(seed)) assert.ok(Math.abs(before.get(seed)[1] - size) < .15, `size jumps from ${before.get(seed)[1]} to ${size}`)
    }
    for (const [seed, [flown, size]] of before) if (!now.has(seed)) {
      gone++
      assert.ok(flown < 1, 'they are high up when they lose their place')
      assert.ok(size < .15, `gone at size ${size}`)
    }
    before = now
  }
  assert.ok(gone > 20)
})

test('the calm pace keeps three fronts a second in every water', () => {
  const [, least, most] = realFalls.controls.surgeRate
  for (const kind of surgeKinds) for (const gravity of [.3, 1, 9.8, 25]) for (const fluidity of [.5, 1, 2]) {
    const s = { ...water, surgeKind: kind, gravity, fluidity, surgeRate: most }, calm = calmPace(s), text = `${kind}, gravity ${gravity}, fluidity ${fluidity}: ${calm}`
    assert.ok(calm > 0 && calm <= most, text)
    if (kind === 'Tongues') assert.ok(surgeLooks[kind].fronts * new Surges().uniforms(s, 0, 0)[1] / airTime(s) <= 3 + 1e-9, text)
    else assert.equal(calm, most, text)
  }
  assert.equal(calmPace({ ...water, gravity: 25, fluidity: 2 }), calmPace(water), 'thin, fast water takes its time too')
  assert.ok(calmPace({ ...water, realSurges: .1, gravity: 25, fluidity: 2 }) < least, 'faint tongues do not, and need less than the slider has')
  assert.ok(calmPace(water) < most, 'Tongues are too quick for the end of the slider')
})

test('the limits count seconds on screen, however fast the clock of the falls runs', () => {
  const eight = writePattern(Array.from({ length: 8 }, (_, i) => ({ across: 0, moment: 12 * i }))), base = { ...water, realPace: 1, timeScale: 1 }
  /** The numbers of the shader after so many seconds in front of the screen. */
  const watch = (s, seconds, each) => {
    const sim = new m.Simulation()
    for (let i = 0; i < 60 * seconds; i++) {
      each?.(sim, i / 60)
      sim.advance(1 / 60, s)
    }
    return { sim, numbers: sim.surges.uniforms(s, sim.transit.cycles, sim.transit.seconds) }
  }
  for (const [timeScale, fallDirection] of [[1, 1], [2, 1], [1, 2], [2, 2], [1.6, 1.3], [.5, 1]]) {
    const fast = { ...base, timeScale, fallDirection }, text = `time ${timeScale}, direction ${fallDirection}`
    const tongues = { ...fast, surgeRate: 3 }, first = watch(tongues, 5), later = watch(tongues, 6)
    const falls = later.sim.transit.cycles - first.sim.transit.cycles, fronts = surgeLooks.Tongues.fronts * later.numbers[1] * falls
    assert.ok(fronts <= 3 + 1e-6, `${text}: ${fronts.toFixed(2)} clear fronts a second`)
    for (const surgeKind of surgeKinds.slice(1)) {
      const s = { ...fast, surgeKind }, took = 1 / (watch(s, 6).numbers[2] - watch(s, 5).numbers[2])
      assert.ok(took >= surgeLooks[surgeKind].seconds - 1e-6, `${text}: ${surgeKind} fall in ${took.toFixed(2)} s`)
      const pushed = { ...s, surgePattern: eight, surgeRound: 3 }, own = surgeSeconds(pushed) / Math.max(1, timeScale * fallDirection)
      const left = pushesOf(watch(pushed, 20).numbers).map(([, flown]) => flown * own)
      assert.ok(left.length > 5, `${text}: ${left.length}`)
      for (const [i, seconds] of left.slice(1).entries()) assert.ok(left[i] - seconds > pushesApart - 1e-6, `${text}: ${surgeKind} ${(left[i] - seconds).toFixed(3)} s apart`)
    }
    // A finger that taps in every picture.
    const taps = new Set()
    watch(fast, 6, (sim, now) => {
      sim.sendSurge(.2, 1, fast)
      for (const [, flown] of pushesOf(sim.surges.uniforms(fast, sim.transit.cycles, sim.transit.seconds))) taps.add(Math.round(1000 * (now - flown * airTime(fast) / (timeScale * fallDirection))))
    })
    const times = [...taps].sort((a, b) => a - b).filter((at, i, all) => !i || at - all[i - 1] > 20)
    assert.ok(times.length > 5 / Math.max(.5, 1 / (timeScale * fallDirection)), `${text}: they do come down, ${times}`)
    assert.ok(times.slice(1).every((at, i) => at - times[i] > 420), `${text}: taps at ${times} ms`)
  }
  // Real time and slow motion have the numbers they had.
  for (const surgeKind of surgeKinds) for (const timeScale of [.05, .5, 1]) {
    const s = { ...base, surgeKind, timeScale, surgeRate: 3, surgePattern: eight, surgeRound: 3 }, { pushes, round } = calmPattern(eight, 3), { seconds = 0, fronts } = surgeLooks[surgeKind]
    assert.deepEqual(calmRepeat(s), { pushes, round, speed: 1 })
    assert.equal(calmPace(s), surgeKind === 'Tongues' ? 3 * airTime(s) / fronts : 3)
    if (surgeKind !== 'Rockets') assert.equal(surgeSeconds(s), Math.max(airTime(s), seconds))
  }
})

test('a photo of fast falls shows the pushes where they are', () => {
  const s = { ...water, realPace: 1, timeScale: 2, surgeKind: 'Rolls', surgePattern: '-60:0 60:4 -20:8 20:12 0:50', surgeRound: 3 }, sim = new m.Simulation()
  const at = (sim) => pushesOf(sim.surges.uniforms(s, sim.transit.cycles, sim.transit.seconds))
  for (let i = 0; i < 1200; i++) sim.advance(1 / 60, s)
  const photo = sim.forkForPhoto(), before = at(sim)
  assert.ok(before.length > 3)
  assert.equal(photo.advance(1 / 30, s, 1), 4, 'it replays real seconds')
  for (const [i, [across, flown, , seed]] of at(photo).entries()) {
    assert.deepEqual([across, seed], [before[i][0], before[i][3]])
    assert.ok(Math.abs(flown - before[i][1] - 1 / 30 / surgeSeconds(s)) < 1e-6)
  }
})

test('surges that would flicker are held back on their way to the falls, whatever set them', () => {
  /** What the falls show, as the numbers that the shader gets. */
  const shown = s => {
    const numbers = new Surges().uniforms(s, 0, 0)
    return { size: numbers[0], pace: numbers[1], look: numbers.slice(8 + 4 * Surges.most) }
  }
  const held = (s, text) => {
    const calm = calmSurges(s), { size, pace, look } = shown(s)
    assert.deepEqual({ size, pace, look }, { size: calm.surgeSize, pace: calm.surgeRate, look: surgeLook(Object.assign(Object.create(s), calm)) }, text)
    assert.ok(pace <= calmPace(s), text)
    return calm
  }
  const fall = { ...m.preset(0), ...realFallsBank.base, realHeight: 60, realPace: 1, realSurges: 1 }
  const billows = { ...fall, surgeKind: 'Billows', surgeSize: 1.6, surgeEdge: 1.8, surgeWidth: 2.4 }, tears = { ...fall, surgeKind: 'Tears' }
  // From a slider or a file.
  const long = { ...billows, surgeTail: 3 }, index = m.presets.findIndex((p) => p.name === 'Skógafoss')
  assert.ok(held(long, 'billows').surgeTail < .6)
  const opened = m.restoreScene(saved({ ...m.preset(index), ...long }, index), new m.CameraRig(), new m.Simulation()).settings
  assert.equal(opened.surgeTail, 3, 'the scene keeps what was asked for')
  assert.ok(held(opened, 'a saved scene').surgeTail < .6)
  assert.ok(held({ ...tears, surgeTail: .3 }, 'tears').surgeTail > .35)
  assert.ok(held({ ...fall, surgeRate: 3 }, 'tongues').surgeRate < 1.65)
  const wide = held({ ...billows, surgeSize: 2, surgeEdge: 2, surgeWidth: 4, surgeTail: 3, realHeight: 10 }, 'the size as well')
  assert.ok(wide.surgeSize < 2)
  const push = new Surges()
  assert.equal(push.uniforms({ ...billows, surgeSize: 2, surgeEdge: 2, surgeWidth: 4, realHeight: 10, surgePattern: '0:0' }, 0, 1)[10], wide.surgeSize, 'repeating pushes too')
  // From an LFO and from a macro that an LFO moves. The settings are views of the scene then.
  const target = { key: 'surgeTail', low: .3, high: 3, home: 1, at: 0, curve: 1 }
  for (const [text, moved] of [['an LFO', { routes: { surgeTail: 1 } }], ['a macro', { routes: { macro1: 1 }, macroMap: [{ label: 'Tail', targets: [target] }] }]]) {
    let most = 0
    for (let t = 0; t < 40; t += .25) {
      const live = m.renderSettings({ ...billows, ...moved }, { signalTime: t, time: t })
      most = Math.max(most, live.surgeTail)
      held(live, text)
    }
    assert.ok(most > .6, `${text} asks for ${most}`)
  }
})

test('calm surges reach the falls exactly as they are set', () => {
  const same = (s, name) => {
    const { surgeRate, surgeTail, surgeSize } = s
    assert.deepEqual(calmSurges(s), { surgeRate, surgeTail, surgeSize }, name)
  }
  m.presets.forEach((p, i) => { if (m.preset(i).realSurges > 0) same(m.preset(i), p.name) })
  for (const [name, mix] of Object.entries(surgeMixes)) same({ ...m.preset(0), ...realFallsBank.base, ...mix }, name)
  for (const surgeKind of surgeKinds) same({ ...m.preset(0), ...realFallsBank.base, realHeight: 60, realPace: 1, realSurges: 1, surgeKind }, surgeKind)
})

test('each ready-made fall has surges, and shows its kind whatever stood before', () => {
  assert.equal(Object.keys(surgeMixes).length, 8)
  const kinds = new Set()
  for (const [name, mix] of Object.entries(surgeMixes)) {
    const s = { ...m.preset(0), surgeKind: 'Rolls', surgeSway: 1, realGlow: 1, ...realFallsBank.base, ...mix }
    m.validateSettings(s)
    assert.equal(s.surgeKind, mix.surgeKind, name)
    assert.equal(fallsLook(s), name === 'Skógafoss' ? 'Surge' : 'Kinds', name)
    kinds.add(s.surgeKind)
  }
  assert.equal(kinds.size, 7)
})

test('a pattern is kept as one short text, and nothing else is taken for one', () => {
  const text = '-70:0 70:17'
  assert.deepEqual(readPattern(text), [{ across: -70, moment: 0 }, { across: 70, moment: 17 }])
  assert.equal(writePattern(readPattern(text).reverse()), text, 'in the order they come')
  assert.deepEqual(readPattern(''), [])
  const full = Array.from({ length: 8 }, (_, i) => ({ across: i, moment: i }))
  assert.equal(readPattern(writePattern(full)).length, 8)
  assert.throws(() => writePattern([...full, { across: 50, moment: 50 }]))
  for (const bad of ['70:17 -70:0', '101:0', '0:100', '0:-1', '0:0 0:0', '1.5:3', ' 0:0', '0', '0:0:0', 'x:1', '-0:5', 7, null])
    assert.throws(() => readPattern(bad), undefined, String(bad))
  assert.throws(() => m.validateSettings({ ...m.preset(0), surgePattern: '0:100' }))
})

test('a round made shorter keeps the pushes apart, whatever made it shorter', () => {
  const gaps = ({ pushes, round }) => {
    const moments = [...new Set(pushes.map(({ moment }) => moment))]
    return moments.map((moment, i) => ((moments[i + 1] ?? moments[0] + 100) - moment) * round / 100)
  }
  const text = '-70:0 70:5 -35:10 35:60 0:97'
  // Laid for the longest round, then the round is pulled in, a little at a time.
  let before
  for (let round = 12; round >= 3; round = Math.round(100 * round - 1) / 100) {
    const calm = calmPattern(text, round)
    assert.equal(calm.round, round, 'there is room for five')
    assert.ok(gaps(calm).every((gap) => gap > pushesApart - 1e-6), `${round} s: ${gaps(calm)}`)
    assert.deepEqual(calm.pushes.map(({ across }) => across), [-70, 70, -35, 35, 0])
    if (before) for (const [i, { moment }] of calm.pushes.entries()) assert.ok(Math.abs(moment - before[i].moment) < .4, 'none of them jumps')
    before = calm.pushes
  }
  const eight = calmPattern(writePattern(Array.from({ length: 8 }, (_, i) => ({ across: i, moment: 12 * i }))), 3)
  assert.ok(Math.abs(eight.round - 8 * pushesApart) < 1e-9, 'a round without room for eight stays longer')
  assert.ok(gaps(eight).every((gap) => gap > pushesApart - 1e-6))
  const pair = calmPattern('-50:10 50:10 0:12', 6).pushes.map(({ moment }) => moment)
  assert.equal(pair[0], pair[1], 'two at the same moment stay together')
  // What the falls get, in seconds since each left.
  const surges = new Surges(), s = { ...water, surgeKind: 'Rolls', surgePattern: text, surgeRound: 3 }
  surges.advance(s, 60)
  const data = surges.uniforms(s, 0, 60).slice(8, 8 + 4 * Surges.most), flown = []
  for (let i = 0; i < Surges.most && data[4 * i + 2] > 0; i++) flown.push(data[4 * i + 1] * surgeLooks.Rolls.seconds)
  assert.ok(flown.length > 4)
  for (let i = 1; i < flown.length; i++) assert.ok(flown[i - 1] - flown[i] > pushesApart - 1e-6, `${flown}`)
})

test('repeating pushes come at their moment in every round, with reverse and a photo', () => {
  const s = { ...water, surgeKind: 'Rolls', surgePattern: '-50:0 50:50', surgeRound: 6, surgeSize: 1.5 }
  const sim = new m.Simulation(), own = surgeLooks.Rolls.seconds
  const near = (a, b, text) => assert.ok(Math.abs(a - b) < 1e-6, `${text}: ${a}, not ${b}`)
  const flown = (across) => pushes(sim, s).filter((push) => push[0] === across).at(-1)[1] * own
  run(sim, 60, s)
  const at = sim.transit.seconds
  assert.ok(at > 0 && at < 3)
  near(flown(-.5), at, 'one left when the round began')
  near(flown(.5), at + 3, 'the falls were running before the scene opened')
  assert.ok(pushes(sim, s).every((push) => push[2] === 1.5))
  while (sim.transit.seconds < 7) run(sim, 1, s)
  near(flown(-.5), sim.transit.seconds - 6, 'and again a round later')
  const photo = sim.forkForPhoto()
  assert.deepEqual(pushes(photo, s), pushes(sim, s))
  run(sim, 20, { ...s, fallDirection: -1 })
  near(flown(-.5), sim.transit.seconds - 6, 'reverse lifts it back')
  // Oldest first, and never more than eight.
  const busy = { ...s, surgePattern: writePattern(Array.from({ length: 8 }, (_, i) => ({ across: i, moment: 12 * i }))), surgeRound: 3 }
  const times = pushes(sim, busy).map((push) => push[1])
  assert.equal(times.length, 8)
  assert.deepEqual(times, [...times].sort((a, b) => b - a))
  // Another length of round keeps the place in it.
  const { turn } = sim.surges
  sim.surges.advance({ ...s, surgeRound: 9 }, sim.transit.seconds)
  assert.equal(sim.surges.turn, turn)
  sim.clear()
  assert.equal(sim.surges.turn, 0)
})

if (process.env.CASCADE_DAWN)
  test('Ultra water preserves hue and the order of highlights across folds, quality levels and liquid changes', async () => {
    const count = 257
    const code = await withParts(`
      var<private> g:Globals;
      @group(0) @binding(0) var<storage,read_write> out:array<vec4f>;
      @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) i:vec3u){
        if(i.x>=${count}u){return;}
        g.style.x=4.;
        g.post.w=1.;
        g.cascadePhase.z=1.;
        switch i.y {
          case 1u:{g.cascadePhase.z=-1.;}
          case 2u:{g.post.w=0.;}
          case 3u:{g.style.x=3.;}
          case 4u:{g.style.x=1.;}
          case 5u:{g.stainForm.x=.5;}
          case 6u:{g.ice.x=.4;}
          case 7u:{g.scene.w=2.;}
          case 8u:{g.cascadePhase.z=0.;}
          case 9u:{g.blend.x=.25;g.ingredient.w=2.;}
          case 10u:{g.post.w=2.;}
          default:{}
        }
        let amount=cascadeDetail();
        let rgb=vec3f(1.,.75,.5)*f32(i.x)/16.;
        let crest=select(0.,1.,i.y==10u);
        out[i.y*${count}u+i.x]=vec4f(foldLight(rgb,crest,amount),amount);
      }`, 'common', 'falls')
    const levels = [1, 1, 0, 0, 0, 0, 0, 0, 0, .75, 1]
    const data = await shaderProof(process.env.CASCADE_DAWN, code, count, levels.length)
    for (const [row, level] of levels.entries()) {
      let last = -1
      for (let x = 0; x < count; x++) {
        const i = (row * count + x) * 4
        const [r, green, b, active] = data.subarray(i, i + 4)
        assert.equal(active, level)
        assert.ok(Number.isFinite(r) && r > last)
        assert.ok(Math.abs(green - .75 * r) < .00001 && Math.abs(b - .5 * r) < .00001)
        if (!level || !x) assert.equal(r, x / 16)
        if (row === 1) assert.equal(r, data[x * 4], 'reversing the fall keeps its light')
        if (row === 10 && x) assert.ok(r > data[x * 4], 'a crest stays brighter than a trough')
        last = r
      }
    }
  })

test('falling water sheds fixed bands below the lip while retaining moving detail', async () => {
  const streak = shaderFunction(readShader('falls'), 'sheetStreak')
  const old = lip => builtin.smoothstep(.25, .61, lip)
  for (const lip of [.05, .3, .43, .55, .9]) {
    for (const age of [0, .05, .35, .6, .8, 1]) {
      assert.equal(streak({}, lip, .1, .9, age, 0), old(lip), 'nonwater')
      if (age <= .05) assert.equal(streak({}, lip, .9, .2, age, 1), old(lip), 'lip')
    }
  }
  const contrast = t => streak({}, .72, .43, .51, t, 1) - streak({}, .18, .43, .51, t, 1)
  const bands = [0, .23, .52, .65, .8, 1].map(contrast)
  assert.ok(bands[0] > .95 && bands[2] < bands[1] && bands[3] < bands[2])
  assert.ok(bands.at(-1) < .01)
  // Dark and bright patches must still pass the same place downstream.
  assert.ok(streak({}, .1, .7, .45, .8, 1) - streak({}, .1, .22, .45, .8, 1) > .75)
  assert.ok(streak({}, .8, .39, .78, .8, 1) - streak({}, .8, .39, .25, .8, 1) > .6)
})

// Use the two texture reads in the actual fallingSheet expression. A
// stationary input makes it possible to distinguish a new sample position
// from a change to the brightness of the texture.
async function illustratedSamples() {
  const source = readShader('falls')
  const parts = ['joined', 'plain', 'free', 'drawn', 'carry', 'sideways', 'rolling', 'lipDepth', 'striation']
    .map(name => [name, shaderLine(source, 'fallingSheet', name)])
  return ({ t = .6, front = .5, swirl = .5, photoWater = false, side = false, stained = false, dosed = false, ...edits } = {}) => {
    const g = {
      scene: { w: 0 }, blend: { x: 0 }, ice: { x: 0 }, dyeC: { w: 0 }, clearJet: { x: 0 },
      jetFlight: { w: 0 }, neon: { z: 0 }, reveal: { x: 0 }, fallShape: { x: 1 },
      fallRibbons: { y: 0 }, fallSite: { y: 0 }, ...edits,
    }
    const track = .23
    const r = { coords: { x: -.34 }, layer: 1, source: { x: Number(side) } }
    const uv = { y: 2.4 }
    const samples = []
    const values = {
      t, front, swirl, track, r, uv, photoWater, stained: () => stained, dosed: () => dosed,
      carried: v => v, STRIAE: 0, flowNoise: point => { samples.push(point); return .5 },
    }
    for (const [name, evaluatePart] of parts) values[name] = evaluatePart(g, values)
    const original = [
      [track * 3.1 + t * .23 + .46 * front, 8.5],
      [r.coords.x * 23 + .43 * swirl + .32 * front, uv.y * .8 + r.layer + 4 * t],
    ]
    return { samples, original, ...values }
  }
}

test('the original lip and protected materials keep both sheet samples unchanged', async () => {
  const measure = await illustratedSamples()
  for (const patch of [
    { t: -.4 }, { t: 0 }, { t: .04 }, { photoWater: true }, { side: true },
    { scene: { w: 2 } }, { blend: { x: .01 } }, { dosed: true }, { stained: true },
    { ice: { x: .1 } }, { dyeC: { w: .6 } }, { clearJet: { x: 1 } }, { jetFlight: { w: .15 } },
    { neon: { z: .2 } }, { reveal: { x: 1 } }, { fallRibbons: { y: .01 } }, { fallSite: { y: 1 } },
  ]) {
    const { original, samples, lipDepth } = measure({ front: .9, swirl: .2, ...patch })
    assert.deepEqual(samples, original, JSON.stringify(patch))
    assert.equal(lipDepth, .5)
  }
})

test('joined illustrated water moves both masks in the current without a fixed channel', async () => {
  const measure = await illustratedSamples()
  for (const strength of [0, .7, 1]) {
    const track = (front, swirl, t = .7) => measure({ fallShape: { x: strength }, front, swirl, t })
    const early = track(.5, .5, .15), later = track(.5, .5)
    assert.ok(early.carry > 0 && early.carry < later.carry)
    assert.ok(later.samples[0][1] > early.samples[0][1] + 1)
    assert.ok(later.lipDepth >= .4 && later.lipDepth < .5)
    for (const [front, swirl] of [[.75, .5], [.5, .8]]) {
      const left = track(1 - front, 1 - swirl), right = track(front, swirl)
      for (const i of [0, 1]) {
        const offset = view => view.samples[i][0] - view.original[i][0]
        assert.ok(offset(left) < -.1 && offset(right) > .1)
        near(offset(left), -offset(right))
      }
      assert.ok(Math.abs(left.samples[0][1] - right.samples[0][1]) > .3)
    }
  }
})

test('white water loses the lip shadow downstream without flattening moving folds', async () => {
  const column = shaderFunction(readShader('white-water'), 'foamColumn')
  for (const across of [-.5, -.19, 0, .23, .5]) {
    for (const eddy of [-.5, .5]) {
      for (const age of [-.07, 0, .12, .48, .82, 1]) {
        const standing = 7 * across
        assert.equal(column({}, across, eddy, age, 0), standing)
        const foam = column({}, across, eddy, age, 1)
        if (age <= .12) assert.equal(foam, standing)
        near(column({}, across, eddy, age, .5), (standing + foam) / 2)
        near(column({}, -across, -eddy, age, 1), -foam)
      }
    }
  }
  const shadow = t => column({}, .4, 0, t, 1) - column({}, -.4, 0, t, 1)
  assert.ok(shadow(.12) > shadow(.5) && shadow(.5) > shadow(.85))
  assert.ok(shadow(1) < .4 * shadow(0))
  assert.ok(column({}, 0, .4, .85, 1) - column({}, 0, -.4, .85, 1) > 1)
})

test('air breaks up long folds just below the crest in joined water', async () => {
  const crest = shaderFunction(readShader('cataract'), 'crestRoll')
  const column = shaderFunction(readShader('white-water'), 'foamColumn')
  const mass = shaderLine(readShader('white-water'), 'whiteMass', 'mass')
  for (const gap of [.07, .08]) {
    const roll = age => crest({}, age, gap, .022)
    for (const age of [-.1, 0, .008, .87, 1]) assert.equal(roll(age), 0)
    assert.ok(roll(.055) > 0 && roll(.055) < roll(.12))
    assert.ok(roll(.72) > 0 && roll(.72) < roll(.59))
    for (const age of [.15, .23, .48, .59]) {
      const at = (across, eddy, weight) => mass({}, {
        wall: column({}, across, eddy, age, 1), column: across, drift: { w: eddy }, roll: weight,
      })
      const shadow = weight => at(.4, 0, weight) - at(-.4, 0, weight)
      assert.ok(shadow(roll(age)) < .2 * shadow(0))
      assert.ok(at(0, .4, roll(age)) - at(0, -.4, roll(age)) > 1.8)
      near(shadow(.5), (shadow(1) + shadow(0)) / 2)
    }
  }
  for (const age of [.1, .24, .55, .73]) {
    assert.equal(crest({}, age, .08, 0), 0, 'no air')
    assert.equal(crest({}, age, .32, .03), 0, 'separate jets')
    near(crest({}, age, .15, .03), .5 * crest({}, age, .08, .03))
    near(crest({}, age, .08, .008), .5 * crest({}, age, .08, .03))
  }
})

test('the rolling face respects clear water, stain, ice and the user’s foam settings', async () => {
  const source = readShader('cataract')
  const foam = shaderLine(source, 'cataract', 'foamLight')
  const roll = shaderLine(source, 'cataract', 'rolling')
  const strength = ({ gaps = 0, ice = 0, stain = false, site = 0, amount = 1, scatter = 1, foamLevel = 1, resolved = 1 } = {}) => {
    const g = { whitewater: { z: amount }, fx: { y: foamLevel }, jetAir: { x: scatter }, realClump: { x: gaps }, fallSite: { y: site } }
    const foamLight = foam(g, { whiteIce: () => ice })
    return roll(g, { rollLight: 1, resolved, foamLight, stained: () => stain })
  }
  assert.equal(strength(), 1)
  for (const key of ['amount', 'scatter', 'foamLevel', 'resolved']) {
    assert.equal(strength({ [key]: 0 }), 0, key)
    near(strength({ [key]: .4 }), .4)
  }
  for (const key of ['ice', 'gaps', 'site', 'stain']) assert.equal(strength({ [key]: 1 }), 0, key)
  near(strength({ ice: .4, gaps: .25 }), .45)
})

test('spray crosses a narrow slit in passing and leaves the brink and separate jets alone', async () => {
  const spray = shaderFunction(readShader('falls'), 'ribbonSpray')
  for (const gap of [.07, .12]) {
    for (const cover of [0, .12, .54, 1]) {
      for (const parcel of [.12, .35, .62, .9]) {
        assert.equal(spray({}, cover, gap, 1, parcel, 0), cover, 'no liquid water')
        assert.equal(spray({}, cover, gap, .09, parcel, 1), cover, 'solid brink')
        assert.equal(spray({}, cover, .18, .8, parcel, 1), cover, 'separate jets')
        const full = spray({}, cover, gap, .8, parcel, 1)
        assert.ok(full >= cover && full <= 1)
        const partial = spray({}, cover, gap, .8, parcel, .5)
        assert.ok(Math.abs(partial - (cover + full) / 2) < 1e-6)
      }
    }
    const passing = [.1, .32, .51, .72].map(parcel => spray({}, 0, gap, .6, parcel, 1))
    assert.equal(passing[0], 0)
    assert.ok(passing[1] > 0 && passing[1] < .5 && passing[2] > .9)
    assert.ok(passing[3] > passing[2] && passing[3] < 1)
  }
  const split = [.12, .135, .15, .165, .18].map(gap => spray({}, .2, gap, .8, .6, 1))
  assert.ok(split.every((value, i) => i === 0 || value < split[i - 1]))
})
