import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { fathomzIdle, fathomzKeys, release, seaAnimals, seaGroups, seaLooks, seaReleased } from './src/interface/objects/fathomz/fathomz-settings'
      export { tankAnimals, tankGuests, tankNumbers } from './src/renderer/objects/fathomz/tank-monitor'
      export { controls, defaults } from './src/simulation/settings/settings'
      export { findApps } from './src/interface/apps/app-directory'
      export { otherLocations, settingLocations } from './src/interface/settings/jumps/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty', '.svg': 'empty' },
})
const {
  fathomzIdle, fathomzKeys, release, seaAnimals, seaGroups, seaLooks, seaReleased, tankAnimals, tankGuests, tankNumbers, controls, defaults,
  findApps, otherLocations, settingLocations,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

test('FATHOMZ holds every setting of the sea life once, and the clarity of the water', () => {
  const all = [...settingLocations['World › Sea life'].split(' '), 'clearWater'].sort()
  assert.deepEqual([...fathomzKeys].sort(), all)
  assert.deepEqual([...Object.keys(seaAnimals), ...Object.values(seaGroups).flatMap(group => Object.keys(group))].sort(), all)
  assert.deepEqual(Object.keys(otherLocations).filter(key => otherLocations[key].includes('Apps › FATHOMZ')).sort(), all)
})

test('every look sets the whole window and nothing else, each value within its range', () => {
  for (const [name, patch] of Object.entries({ ...seaLooks, 'the first animals': release(defaults) })) {
    if (name in seaLooks) assert.deepEqual(Object.keys(patch).sort(), [...fathomzKeys].sort(), name)
    assert.ok(patch.fish + patch.rays + patch.jellies > 0, name)
    for (const [key, value] of Object.entries(patch)) {
      const [, low, high, step] = controls[key], steps = (value - low) / step
      assert.ok(value >= low && value <= high && Math.abs(steps - Math.round(steps)) < 1e-6, `${name} ${key} ${value}`)
    }
  }
  assert.equal(release({ ...defaults, clearWater: controls.clearWater[2] }).clearWater, controls.clearWater[2], 'clear water stays as clear as it is')
})

test('a slider rests while it would change nothing', () => {
  const idle = patch => fathomzKeys.filter(key => fathomzIdle(key, { ...defaults, ...patch })).sort()
  assert.deepEqual(idle({}), fathomzKeys.filter(key => !(key in seaAnimals) && key !== 'clearWater').sort())
  assert.deepEqual(idle({ jellies: 1 }), [])
  assert.deepEqual(idle({ fish: 1, swimSpeed: 0 }), ['finBeat', 'shoalTurn'])
  assert.deepEqual(idle({ fish: 1, swimSpeed: 0, routes: { swimSpeed: 1 } }), [], 'automation can raise Speed')
  assert.deepEqual(idle({ rays: 1, seaGlow: 0 }), ['seaHue'], 'a manta shows the color in its light only')
  assert.deepEqual(idle({ rays: 1, fish: 1, seaGlow: 0 }), [])
  // Automation can bring them up from zero.
  assert.ok(seaReleased({ ...defaults, routes: { rays: 1 } }))
})

test('the tank shows the animals of the scene, or its guests', () => {
  assert.equal(tankAnimals(defaults), tankGuests)
  assert.deepEqual(tankAnimals({ ...defaults, rays: 2 }), { fish: 0, rays: 2, jellies: 0 })
})

test('people find it by the words they would use', () => {
  for (const words of ['sea creature', 'jellyfish', 'manta', 'aquarium']) assert.ok(findApps(words).ids.includes('fathomz'), words)
})

test('the tank changes the numbers of the shader that it means to', async () => {
  const code = await readFile('src/renderer/core/common.wgsl', 'utf8'), start = code.indexOf('struct Globals {')
  const fields = code.slice(start, code.indexOf('\n}', start)).replace(/\/\/.*$/gm, '')
  const places = {}
  let at = 0
  for (const [, name, type, count] of fields.matchAll(/(\w+)\s*:\s*(mat4x4f|vec4f|array<vec4f,\s*(\d+)>)/g)) {
    places[name] = at
    at += type === 'mat4x4f' ? 16 : 4 * (count ?? 1)
  }
  for (const [name, place] of Object.entries(tankNumbers)) assert.equal(place, places[name], name)
})
