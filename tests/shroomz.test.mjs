import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { shroomGroups, shroomLooks, shroomsPlanted, shroomzIdle, shroomzKeys, shroomSliders, shroomPageFor, pageNames } from './src/ui/shroomz-settings'
      export { shroomDefaults, shroomTraits, shroomUniforms } from './src/sim/shroom-traits'
      export { blendShrooms, shroomSnapshot, shuffleShrooms, varyShrooms, savedShrooms, storeShrooms } from './src/ui/shroomz-play'
      export { fieldPhotos, morePhotos, originalPhoto, specimens, specimensFor } from './src/ui/shroom-photos'
      export { ShroomMonitor, shroomNumbers } from './src/gpu/shroom-monitor'
      export { frameRoom } from './src/gpu/vertex-layouts'
      export { rootedPatches } from './src/gpu/planting'
      export { cliffGround } from './src/gpu/lake-cliff'
      export { Terrain } from './src/sim/terrain'
      export { mushrooms } from './src/sim/life'
      export { controls, defaults } from './src/sim/settings'
      export { otherLocations, settingLocations } from './src/ui/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  outdir: 'out', loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'file' },
})
const {
  shroomGroups, shroomLooks, shroomsPlanted, shroomzIdle, shroomzKeys, fieldPhotos, morePhotos, originalPhoto, specimens, specimensFor, shroomNumbers, mushrooms, controls, defaults, rootedPatches, cliffGround, Terrain,
  ShroomMonitor, frameRoom, otherLocations, settingLocations, shroomSliders, shroomPageFor, pageNames, shroomDefaults, shroomTraits, shroomUniforms,
  blendShrooms, shroomSnapshot, shuffleShrooms, varyShrooms, savedShrooms, storeShrooms,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles.find(file => file.path.endsWith('.js')).contents).toString('base64')}`)

test('SHROOMZ holds every setting of the mushrooms once', () => {
  const world = settingLocations['World › Mushrooms'].split(' ').sort()
  assert.deepEqual([...shroomzKeys].sort(), world)
  assert.deepEqual(['mushroom', ...Object.values(shroomGroups).flatMap(group => Object.keys(group))].sort(), world)
  assert.deepEqual(Object.keys(otherLocations).filter(key => otherLocations[key].includes('Apps › SHROOMZ')).sort(), world)
})

test('every look sets the whole window and nothing else, each value within its range', () => {
  const kinds = new Set()
  for (const [name, patch] of Object.entries(shroomLooks)) {
    assert.deepEqual(Object.keys(patch).sort(), [...shroomzKeys].sort(), name)
    kinds.add(patch.mushroom)
    for (const [key, value] of Object.entries(patch)) {
      if (key === 'mushroom') { assert.ok(mushrooms.includes(value), name); continue }
      const [, low, high, step] = controls[key], steps = (value - low) / step
      assert.ok(value >= low && value <= high && Math.abs(steps - Math.round(steps)) < 1e-6, `${name} ${key} ${value}`)
    }
  }
  assert.deepEqual([...kinds].sort(), [...mushrooms].sort(), 'together they show every kind')
})

test('a slider rests while it would change nothing', () => {
  const idle = patch => {
    const s = { ...defaults, ...patch }
    return shroomzKeys.filter(key => shroomPageFor(key) === 'Grove' && shroomzIdle(key, s)).sort()
  }
  const caps = ['capFleck', 'capWave', 'capWidth', 'gillCount', 'stemHeight']
  assert.deepEqual(idle({}), [...caps, 'alienHue', 'bioGlow', 'capGlow', 'fungusSize'].sort())
  assert.deepEqual(idle({ fungi: 1, bioGlow: 1 }), [])
  // Without a glow, spots show on two choices and the color on Prism or tendrils.
  const dull = (mushroom, more) => idle({ fungi: 1, bioGlow: 0, mushroom, ...more })
  assert.deepEqual(dull('Prism'), ['capFleck', 'capGlow', 'spores'])
  assert.deepEqual(dull('Fly agaric'), ['alienHue', 'capGlow', 'spores'])
  assert.deepEqual(dull('Mixed grove'), ['alienHue', 'capGlow', 'spores'])
  assert.deepEqual(dull('Chanterelle'), ['alienHue', 'capFleck', 'capGlow', 'spores'])
  assert.deepEqual(dull('Chanterelle', { tendrils: 1 }), ['capFleck', 'capGlow', 'spores'])
  assert.deepEqual(dull('Fly agaric', { spores: 1 }), ['alienHue', 'capGlow'], 'spores can be taken away again')
  assert.deepEqual(idle({ tendrils: 1, bioGlow: 1 }), caps)
  assert.deepEqual(idle({ spores: 1, bioGlow: 1 }), [...caps, 'capGlow', 'fungusSize'].sort())
  // Automation can bring them up from zero.
  assert.ok(shroomsPlanted({ ...defaults, routes: { fungi: 1 } }))
  assert.deepEqual(idle({ bioGlow: 1, routes: { fungi: 1 } }), [])
})

test('every slider has a page, a neutral starting value and a single shader component', () => {
  assert.equal(new Set(shroomSliders).size, 36)
  assert.equal(shroomPageFor('mushroom'), 'Grove')
  assert.deepEqual(pageNames.map(page => shroomSliders.filter(k => shroomPageFor(k) === page).length), [12, 8, 8, 8])
  const initial = shroomUniforms(defaults)
  assert.deepEqual(initial, [1,0,0,0, 1,0,0,0, 0,1,0,0, 0,0,8,Math.PI, 0,0,1,0, 0,0,0,0])
  for (const [i, key] of shroomTraits.entries()) {
    assert.ok(shroomSliders.includes(key))
    assert.notEqual(shroomPageFor(key), 'Grove')
    assert.equal(defaults[key], shroomDefaults[key])
    const values = shroomUniforms({ ...defaults, [key]: controls[key][2] })
    assert.deepEqual(values.flatMap((v, j) => v !== initial[j] ? [j] : []), [i], key)
  }
})

test('pattern and dance controls explain how to wake them, including automation', () => {
  const idle = patch => {
    const s = { ...defaults, ...patch }
    return shroomTraits.filter(key => shroomzIdle(key, s)).sort()
  }
  assert.deepEqual(idle({}), [...shroomTraits].sort())
  assert.deepEqual(idle({ fungi: 4 }), ['capAccent', 'capDrift', 'capRepeats', 'capSpiral', 'shroomSync', 'shroomTempo'])
  assert.deepEqual(idle({ fungi: 4, capRings: 1, shroomBreath: 1, bioGlow: 0 }), ['capSpiral', 'glowTravel'])
  assert.deepEqual(idle({ routes: { fungi: 1, capStripes: 1, shroomSway: 1 } }), [])
})

test('blending reaches both endpoints, wraps hues and follows the nearer species', () => {
  const a = Object.freeze({ ...shroomLooks['Moon jelly'], capHue: 170, capAccent: 350, alienHue: 10, capSpiral: -180 })
  const b = Object.freeze({ ...shroomLooks['Lava lamps'], capHue: -170, capAccent: 10, alienHue: 350, capSpiral: 180 })
  assert.deepEqual(blendShrooms(a, b, 0), a)
  assert.deepEqual(blendShrooms(a, b, 100), b)
  assert.equal(blendShrooms(a, b, 49).mushroom, a.mushroom)
  const mid = blendShrooms(a, b, 50)
  assert.equal(mid.mushroom, b.mushroom)
  assert.equal(Math.abs(mid.capHue), 180)
  assert.equal(mid.capAccent % 360, 0)
  assert.equal(mid.alienHue % 360, 0)
  assert.equal(mid.capSpiral, 0, 'twist follows the full sweep')
  for (let i = 0; i <= 100; i++) {
    const look = blendShrooms(a, b, i)
    for (const key of shroomSliders) {
      const [, low, high, step] = controls[key], steps = (look[key] - low) / step
      assert.ok(look[key] >= low && look[key] <= high && Math.abs(steps - Math.round(steps)) < 1e-6, key)
    }
  }
})

test('shuffle and vary stay within the sliders and vary only the chosen page', () => {
  let seed = 19
  const random = () => {
    seed = seed * 48271 % 2147483647
    return seed / 2147483647
  }
  const kinds = new Set(), distinct = new Set()
  const check = patch => {
    for (const [key, value] of Object.entries(patch)) {
      if (key === 'mushroom') continue
      const [, low, high, step] = controls[key]
      assert.ok(Number.isFinite(value) && value >= low && value <= high, key)
      assert.ok(Math.abs(value / step - Math.round(value / step)) < .00001, key)
    }
  }
  for (let i = 0; i < 256; i++) {
    const look = shuffleShrooms(random)
    assert.deepEqual(Object.keys(look).sort(), [...shroomzKeys].sort())
    assert.ok(look.fungi > 0 && look.bioGlow > 0)
    kinds.add(look.mushroom)
    distinct.add(JSON.stringify(look))
    check(look)
    for (const page of pageNames) {
      const patch = varyShrooms(look, page, random)
      assert.deepEqual(Object.keys(patch), shroomSliders.filter(key => shroomPageFor(key) === page))
      assert.ok(Object.entries(patch).some(([k, v]) => v !== look[k]))
      check(patch)
    }
  }
  assert.deepEqual(kinds, new Set(mushrooms))
  assert.equal(distinct.size, 256)
})

test('a personal look recalls only SHROOMZ settings and tolerates blocked or damaged storage', () => {
  const look = shroomSnapshot({ ...defaults, ...shroomLooks['Lava lamps'], flow: 99, routes: { fungi: 1 } })
  assert.deepEqual(look, shroomLooks['Lava lamps'])
  const row = { name: 'My lanterns', look }
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let value
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: () => value, setItem: (_key, saved) => { value = saved },
    } })
    assert.ok(storeShrooms([row]))
    assert.deepEqual(savedShrooms(), [row])
    value = JSON.stringify([null, { name: 'lost' }, { ...row, look: { ...look, fungi: 999 } }, { ...row, look: { ...look, flow: 666 } }])
    assert.deepEqual(savedShrooms(), [row])
    value = '{'
    assert.deepEqual(savedShrooms(), [])
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked') } })
    assert.equal(storeShrooms([row]), false)
    assert.deepEqual(savedShrooms(), [])
  } finally {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage)
    else delete globalThis.localStorage
  }
})

test('each species has a local print, thumbnail and matching photo credit', async () => {
  const notices = (await readFile('public/THIRD-PARTY-NOTICES.txt', 'utf8')).split('\n\n')
  assert.deepEqual(specimens, mushrooms.filter(kind => kind !== 'Mixed grove'))
  assert.equal(originalPhoto(fieldPhotos.Morel), 'https://upload.wikimedia.org/wikipedia/commons/6/67/Morchella_esculenta_grouping_01.jpg')
  const grove = specimensFor('Mixed grove')
  assert.equal(new Set(grove).size, 3)
  assert.ok(grove.every(kind => specimens.includes(kind)))
  const counts = { Cubensis: 6, 'Liberty cap': 6, Morel: 3 }
  const pictures = new Set(), originals = new Set()
  for (const kind of specimens) {
    const extras = morePhotos[kind] ?? []
    assert.deepEqual(specimensFor(kind), [kind])
    assert.equal(extras.length, counts[kind] ?? 0)
    for (const photo of [fieldPhotos[kind], ...extras]) {
      const { full, small, alt, by, file, license, size } = photo
      assert.ok(alt.trim(), kind)
      const credit = notices.find(entry => entry.includes(`https://commons.wikimedia.org/wiki/File:${file}`))
      assert.ok(credit?.includes(by) && credit.includes(`https://creativecommons.org/licenses/${license}/`), file)
      // Commons directories use the first two digits of the file name's MD5.
      const prefix = createHash('md5').update(file).digest('hex').slice(0, 2)
      assert.equal(originalPhoto(photo), `https://upload.wikimedia.org/wikipedia/commons/${prefix[0]}/${prefix}/${file}`)
      assert.match(size, /^\d{1,2},\d{3} × \d{1,2},\d{3}$/)
      originals.add(file)
      for (const name of [full, small]) {
        assert.ok(outputFiles.some(asset => asset.path.endsWith(name.slice(1)) && asset.path.endsWith('.webp')), name)
        pictures.add(name)
      }
    }
  }
  assert.equal(originals.size, 23)
  assert.equal(pictures.size, originals.size * 2)
})

test('the example changes the numbers of the shader that it means to', async () => {
  const code = await readFile('src/gpu/common.wgsl', 'utf8'), start = code.indexOf('struct Globals {')
  const fields = code.slice(start, code.indexOf('\n}', start)).replace(/\/\/.*$/gm, '')
  const places = {}
  let at = 0
  for (const [, name, type, count] of fields.matchAll(/(\w+)\s*:\s*(mat4x4f|vec4f|array<vec4f,\s*(\d+)>)/g)) {
    places[name] = at
    at += type === 'mat4x4f' ? 16 : 4 * (count ?? 1)
  }
  for (const [name, place] of Object.entries(shroomNumbers)) assert.equal(place, places[name], name)
})

test('a close-up draws finer caps without changing the scene buffer or its lighting', () => {
  const globals = new Float32Array(frameRoom)
  globals[shroomNumbers.ambient + 3] = 1
  const before = globals.slice(), draws = []
  const monitor = new ShroomMonitor({}, {
    size: () => ({ across: 480, down: 200, density: 1 }), dark: () => true,
    failed: () => assert.fail('the preview stopped'),
  })
  const s = { ...defaults, ...shroomLooks['Tidal lanterns'] }
  monitor.stage.light = () => true
  monitor.stage.draw = (_device, own, _w, _h, _backdrop, draw) => {
    assert.equal(own.globals[shroomNumbers.mycelium + 3], 1)
    assert.equal(own.globals[shroomNumbers.ambient + 3], 0)
    draw({ setPipeline() {}, draw: (vertices, count) => draws.push([vertices, count]) })
  }
  monitor.display.draw = () => {}
  monitor.paint({}, { s, globals }, true)
  assert.equal(draws.length, 8)
  assert.ok(draws.every(([vertices, count]) => vertices === 6 * 30 * 40 && count === 1))
  assert.deepEqual(globals, before)
  monitor.close()
})

test('the lake cliff supports the whole patch where the river cuts into the rock', () => {
  const s = { ...defaults, region: 'Lake cliff', riverEnabled: true, cliffShore: -100, terrainSeed: 11 }
  const data = new Float32Array(128), terrain = new Terrain(new Float32Array(), 0)
  const ground = cliffGround(s)
  rootedPatches(s, terrain, data)
  for (let i = 16; i < 32; i++) {
    const [x, y, z, room] = data.subarray(i * 4, i * 4 + 4)
    assert.ok(Math.abs(room) > 0 && Math.abs(room) <= .25601)
    for (let ring = 1; ring <= 4; ring++) {
      const radius = Math.min(.064 * ring, Math.abs(room))
      for (let a = 0; a < 2 * Math.PI; a += .12) {
        const other = ground(x + radius * Math.cos(a), z + radius * Math.sin(a))
        assert.ok(other && other.y >= y && other.y < y + .18, 'no hanging or buried stem')
      }
    }
  }
  const before = data.slice()
  rootedPatches({ ...s, floodEnabled: true, floodBase: 1.4 }, terrain, data, true)
  assert.deepEqual(data, before, 'flooding the lake below leaves the cliff top intact')
})

test('mushroom patches clear the tide, buildings and drops at every stem, without moving trees', () => {
  const bank = new Terrain(new Float32Array(), 0), roots = new Float32Array(128)
  bank.heights.fill(0.28)
  bank.solid = new Uint8Array(bank.heights.length)
  const dry = { ...defaults, fungi: 80, region: 'Ancient ruins', floodEnabled: false, orreryEnabled: false }
  rootedPatches(dry, bank, roots)
  const at = (i) => roots.subarray(64 + i * 4, 68 + i * 4)
  for (let i = 0; i < 16; i++) {
    const [x, y, z] = at(i)
    assert.ok(y > 0)
    bank.solid[bank.cell(x, z)] = 1
  }
  rootedPatches(dry, bank, roots, true)
  for (let i = 0; i < 16; i++) {
    const [x, y, z] = at(i)
    assert.ok(y > 0 && !bank.solid[bank.cell(x, z)])
  }
  const high = { ...dry, floodEnabled: true, floodBase: 0.5, floodPulse: 20, orreryEnabled: true, orreryTide: 0.1 }
  // The pulse reaches .68 m. A .75 m shelf would be dry without the tide.
  for (let x = -9; x <= 9; x += bank.spacing) for (let z = -6; z <= 10; z += bank.spacing) {
    bank.heights[bank.cell(x, z)] = Math.abs(x) < 4.5 ? 0.75 : 0.95
  }
  rootedPatches(dry, bank, roots)
  const trees = roots.slice(0, 64)
  rootedPatches(high, bank, roots, true)
  assert.deepEqual(roots.subarray(0, 64), trees)
  for (let i = 0; i < 16; i++) {
    const [x, y, z, room] = at(i)
    assert.ok(y > 0.78, 'a flooded patch found higher ground')
    assert.ok(Math.abs(room) > 0)
    for (let a = 0; a < 6.28; a += 0.1) {
      const px = x + Math.abs(room) * Math.cos(a), pz = z + Math.abs(room) * Math.sin(a)
      assert.ok(!bank.solid[bank.cell(px, pz)] && bank.at(px, pz) >= 0.834)
      assert.ok(bank.at(px, pz) >= y && bank.at(px, pz) - y < 0.18)
    }
  }
  const raised = roots.slice()
  rootedPatches(high, bank, roots)
  assert.deepEqual(roots, raised, 'a live edit and a fresh load agree')
  bank.heights.fill(0.20)
  rootedPatches(high, bank, roots, true)
  for (let i = 0; i < 16; i++) assert.equal(at(i)[1], -100, 'no dry ground')
})
