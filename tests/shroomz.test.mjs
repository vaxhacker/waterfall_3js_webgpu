import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { shroomGroups, shroomLooks, shroomsPlanted, shroomzIdle, shroomzKeys } from './src/ui/shroomz-settings'
      export { fieldPhotos, morePhotos, originalPhoto, specimens, specimensFor } from './src/ui/shroom-photos'
      export { shroomNumbers } from './src/gpu/shroom-monitor'
      export { rootedPatches } from './src/gpu/planting'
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
  shroomGroups, shroomLooks, shroomsPlanted, shroomzIdle, shroomzKeys, fieldPhotos, morePhotos, originalPhoto, specimens, specimensFor, shroomNumbers, mushrooms, controls, defaults, rootedPatches, Terrain,
  otherLocations, settingLocations,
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
  const idle = patch => shroomzKeys.filter(key => shroomzIdle(key, { ...defaults, ...patch })).sort()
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

test('each species has a local print, thumbnail and matching photo credit', async () => {
  const notices = (await readFile('public/THIRD-PARTY-NOTICES.txt', 'utf8')).split('\n\n')
  assert.deepEqual(specimens, mushrooms.filter(kind => kind !== 'Mixed grove'))
  assert.equal(originalPhoto(fieldPhotos.Morel), 'https://upload.wikimedia.org/wikipedia/commons/6/67/Morchella_esculenta_grouping_01.jpg')
  const grove = specimensFor('Mixed grove')
  assert.equal(new Set(grove).size, 3)
  assert.ok(grove.every(kind => specimens.includes(kind)))
  const pictures = new Set(), originals = new Set()
  for (const kind of specimens) {
    const extras = morePhotos[kind] ?? []
    assert.deepEqual(specimensFor(kind), [kind])
    assert.equal(extras.length, kind === 'Cubensis' || kind === 'Liberty cap' ? 6 : 0)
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
      for (const name of full ? [full, small] : [small]) {
        assert.ok(outputFiles.some(asset => asset.path.endsWith(name.slice(1)) && asset.path.endsWith('.webp')), name)
        pictures.add(name)
      }
    }
  }
  assert.equal(originals.size, specimens.length + 12)
  assert.equal(pictures.size, specimens.length * 2 + 12)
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
