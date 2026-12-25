import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { shroomGroups, shroomLooks, shroomsPlanted, shroomzIdle, shroomzKeys } from './src/ui/shroomz-settings'
      export { fieldPhotos, specimens, specimensFor } from './src/ui/shroom-photos'
      export { shroomNumbers } from './src/gpu/shroom-monitor'
      export { mushrooms } from './src/sim/life'
      export { controls, defaults } from './src/sim/settings'
      export { otherLocations, settingLocations } from './src/ui/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  outdir: 'out', loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'file' },
})
const {
  shroomGroups, shroomLooks, shroomsPlanted, shroomzIdle, shroomzKeys, fieldPhotos, specimens, specimensFor, shroomNumbers, mushrooms, controls, defaults,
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
  const grove = specimensFor('Mixed grove')
  assert.equal(new Set(grove).size, 3)
  assert.ok(grove.every(kind => specimens.includes(kind)))
  const pictures = new Set()
  for (const kind of specimens) {
    const { full, small, alt, by, file, license } = fieldPhotos[kind]
    assert.deepEqual(specimensFor(kind), [kind])
    assert.ok(alt.trim(), kind)
    const credit = notices.find(entry => entry.includes(`https://commons.wikimedia.org/wiki/File:${file}`))
    assert.ok(credit?.includes(by) && credit.includes(`https://creativecommons.org/licenses/${license}/`), kind)
    for (const name of [full, small]) {
      assert.ok(outputFiles.some(asset => asset.path.endsWith(name.slice(1)) && asset.path.endsWith('.webp')), name)
      pictures.add(name)
    }
  }
  assert.equal(pictures.size, specimens.length * 2)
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
