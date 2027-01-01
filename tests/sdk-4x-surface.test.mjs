import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { landforms } from '@4xsimulator/sdk/landforms'
      export { surfaceMap } from '@4xsimulator/sdk/surface'
      export { region } from '@4xsimulator/sdk/biomes'
      export { texture, legend } from '@4xsimulator/sdk/pigments'
      export { pickRegion } from '@4xsimulator/sdk/projection'
    `,
    resolveDir: resolve('packages/waterfall-core/extensions/4x'),
  },
  alias: {
    '@mapsimulator/sdk': resolve('packages/waterfall-core/extensions/map'),
    '@4xsimulator/sdk': resolve('packages/waterfall-core/extensions/4x'),
    '@waterfallsim/studio': resolve('packages/waterfall-core/src'),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  footer: { js: '//# sourceURL=4x-surface.js' },
})
const { landforms, surfaceMap, region, texture, legend, pickRegion } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

const garden = Object.freeze({
  climate: 'Garden', seed: 1729, turn: 3, water: 60, tilt: 23, pressure: 101, forcing: 0,
  temperature: 15, target: 15, season: 23, period: 12, flux: 1,
})
const width = 96
const height = width / 2

test('terrain and drainage reproduce by seed after visiting a different world', () => {
  const { seed, water } = garden
  const a = landforms(seed, width, water)
  const b = landforms(seed + 1, width, water)
  assert.notDeepEqual(a.height, b.height)
  assert.deepEqual(a, landforms(seed, width, water))
  for (const field of [a.height, a.moisture, a.river]) {
    assert.equal(field.length, width * height)
    assert.ok(field.every(Number.isFinite))
  }
  for (const field of [a.moisture, a.river]) assert.ok(field.every(n => n >= 0 && n <= 1))
  assert.ok(a.river.some(n => n > 0))
  assert.ok(a.river.every((flow, i) => !flow || a.height[i] > 0))
})

test('sea level follows surface area, including water under ice and both extremes', () => {
  let previous
  for (const water of [0, 31, 75, 100]) {
    const map = surfaceMap({ ...garden, water }, width)
    assert.equal(map.width, width)
    assert.equal(map.height, height)
    assert.equal(map.cells.length, width * height)
    let total = 0
    let wet = 0
    for (const [i, cell] of map.cells.entries()) {
      // Each polar row covers much less of the sphere than an equatorial row.
      const area = Math.sin((Math.floor(i / width) + 0.5) * Math.PI / height)
      total += area
      if (cell.ocean) wet += area
      if (cell.height !== 0) assert.equal(cell.ocean, cell.height < 0)
      if (previous?.cells[i].ocean) assert.ok(cell.ocean, 'rising seas cannot expose new land')
    }
    if (water === 0 || water === 100) assert.equal(wet, water === 0 ? 0 : total)
    else assert.ok(Math.abs(100 * wet / total - water) < 1, 'area at ' + water + '% water')
    previous = map
  }
})

test('opposite solstices warm opposite hemispheres without moving the continents', () => {
  const north = surfaceMap(garden, width)
  const south = surfaceMap({ ...garden, turn: 9, season: -23 }, width)
  const change = [0, 0]
  for (const [i, a] of north.cells.entries()) {
    const b = south.cells[i]
    assert.equal(a.height, b.height)
    assert.ok(a.biome.trim() && Number.isFinite(a.temperature))
    assert.ok(Number.isFinite(a.rain) && a.rain >= 0)
    assert.ok(a.fertility >= 0 && a.fertility <= 100)
    change[i < north.cells.length / 2 ? 0 : 1] += a.temperature - b.temperature
  }
  assert.ok(change[0] > 0 && change[1] < 0)
})

test('altitude cools a region and frozen ground loses river flow and fertility', () => {
  const at = (elevation, temperature) => region({ ...garden, temperature }, 32, 10, elevation, 0.6, 0.8)
  const warm = at(100, 15)
  assert.ok(at(3000, 15).temperature < warm.temperature)
  assert.ok(!warm.ice && warm.river > 0 && warm.fertility > 0)
  const cold = at(100, -50)
  assert.ok(cold.ice)
  assert.equal(cold.river, 0)
  assert.equal(cold.fertility, 0)
})

test('gas giant cloud bands wrap at the date line without land or oceans', () => {
  const env = { ...garden, climate: 'Gas giant', water: 0 }
  const giant = surfaceMap(env, width)
  assert.ok(giant.cells.every(c => c.height === 0 && !c.ocean && c.biome.trim()))
  assert.ok(new Set(giant.cells.map(c => c.biome)).size > 1)
  assert.deepEqual(region(env, 14, -180, 0, 0, 0), region(env, 14, 180, 0, 0, 0))
})

test('each surface layer has a distinct opaque texture and a readable color key', () => {
  const map = surfaceMap(garden, width)
  const rendered = []
  for (const layer of ['Surface', 'Relief', 'Temperature', 'Rainfall', 'Fertility']) {
    const pixels = texture(map, layer)
    assert.ok(pixels instanceof Uint8ClampedArray)
    assert.equal(pixels.length, 4 * map.cells.length)
    assert.ok(pixels.every((value, i) => i % 4 !== 3 || value === 255))
    assert.ok(pixels.some((value, i) => value !== pixels[i % 4]), layer)
    for (const earlier of rendered) assert.notDeepEqual(pixels, earlier)
    rendered.push(pixels.slice())
    const key = legend(layer, garden)
    assert.ok(key.length > 0)
    for (const { color, label } of key) {
      assert.match(color, /^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i)
      assert.ok(label.trim())
    }
  }
})

test('atlas and rotated globe select the same cell at both sides of the date line and near poles', () => {
  const map = surfaceMap(garden, width)
  const flat = { lon: 0, lat: 0, zoom: 1, flat: true }
  for (const [x, y] of [[0, 8], [width - 1, 30], [12, 0], [42, height - 1], [62, 27]]) {
    const u = (x + 0.5) / width
    const v = (y + 0.5) / height
    const index = y * width + x
    assert.equal(pickRegion(map, flat, u, v), index)
    for (const zoom of [1, 3]) {
      const globe = { lon: u * 360 - 180, lat: 90 - v * 180, zoom, flat: false }
      assert.equal(pickRegion(map, globe, 0.5, 0.5), index)
    }
  }
  const globe = { ...flat, flat: false }
  assert.equal(pickRegion(map, globe, 0.02, 0.02), -1)
  assert.equal(pickRegion(map, flat, -0.01, 0.5), -1)
  const east = pickRegion(map, globe, 0.6, 0.5) % width
  const closer = pickRegion(map, { ...globe, zoom: 3 }, 0.6, 0.5) % width
  assert.ok(east > closer && closer > width / 2)
  assert.ok(pickRegion(map, globe, 0.5, 0.4) < pickRegion(map, globe, 0.5, 0.6))
})

test('rare planets expose inspectable terrain and stable infrastructure across the date line', () => {
  const textures = []
  for (const [climate, water, expected] of [
    ['Gaia', 56, ['Ancient canopy', 'Coral sanctuary']],
    ['Tomb', 14, ['Fallout crater', 'Blast zone']],
    ['Machine', 0, ['Power bus', 'Reactor core']],
    ['Ecumenopolis', 9, ['Central spire', 'Ring railway', 'Arcology']],
  ]) {
    const env = { ...garden, climate, water, temperature: 22 }
    const map = surfaceMap(env, width)
    const biomes = new Set(map.cells.map(c => c.biome))
    for (const name of expected) assert.ok(biomes.has(name), name)
    if (climate === 'Gaia') assert.ok(map.cells.some(c => c.fertility === 100))
    else assert.ok(map.cells.every(c => c.fertility === 0))
    for (const lat of [-45, 0, 45]) {
      const sample = lon => region(env, lat, lon, 600, 0.6, 0)
      assert.equal(sample(-180).biome, sample(180).biome)
    }
    const pixels = texture(map, 'Surface')
    assert.ok(pixels.every((v, i) => i % 4 !== 3 || v === 255))
    for (const other of textures) assert.notDeepEqual(pixels, other)
    textures.push(pixels)
    assert.deepEqual(texture(surfaceMap(env, width), 'Surface'), pixels)
  }
})
