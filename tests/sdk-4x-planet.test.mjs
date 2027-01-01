import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { automation } from '@4xsimulator/sdk/automation'
      export { generate } from '@4xsimulator/sdk/genesis'
      export { advance } from '@4xsimulator/sdk/campaign'
      export { readGalaxy } from '@4xsimulator/sdk/exchange'
      export { climates, specialWorlds } from '@4xsimulator/sdk/model'
      export { geology } from '@4xsimulator/sdk/colonies'
      export { workforce, configure, deposits } from '@4xsimulator/sdk/society'
      export { liveable, habitability } from '@4xsimulator/sdk/works'
      export { production, growth, housing, planetAccount, monthlyIncome } from '@4xsimulator/sdk/economy'
      export { Timeline } from '@4xsimulator/sdk/timeline'
      export { environment, setSurface, surfaceGrowth, setTerrainSeed, terrainSeed } from '@4xsimulator/sdk/surface'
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
  footer: { js: '//# sourceURL=4x-planet.js' },
})
const {
  climates, specialWorlds, geology, workforce, configure, deposits, liveable, habitability, production,
  automation, generate, advance, readGalaxy, growth, housing, planetAccount, monthlyIncome,
  Timeline, environment, setSurface, surfaceGrowth, setTerrainSeed, terrainSeed,
} =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

function campaign() {
  const g = generate(1729, 6, 6, 2)
  for (const f of g.factions) f.ai = false
  const home = g.fleets[0].at
  return { g, home, p: g.systems[home].planets[0] }
}

test('inspecting a version 1 galaxy preserves natural worlds and the campaign', () => {
  const { g } = campaign()
  const saved = JSON.stringify(g)
  const loaded = Timeline.read(saved).value
  for (const [i, star] of loaded.systems.entries()) {
    for (const [j, planet] of star.planets.entries()) {
      const env = environment(loaded, i, j)
      assert.equal(env.temperature, env.target)
      assert.equal(surfaceGrowth(planet), 0)
      assert.ok(!Object.hasOwn(planet, 'surface'))
    }
  }
  assert.deepEqual(loaded, JSON.parse(saved))
  advance(loaded, 2)
  assert.ok(loaded.systems.every(s => s.planets.every(p => !Object.hasOwn(p, 'surface'))))
})

test('heat accumulates monthly, survives a mid-run save and responds to new forcing', () => {
  const { g, home } = campaign()
  const original = environment(g, home, 0)
  setSurface(g, home, 0, { forcing: 60, tilt: 45 })
  const warm = environment(g, home, 0)
  assert.equal(warm.temperature, original.temperature)
  assert.ok(warm.target > original.temperature)
  advance(g, 1)
  const first = environment(g, home, 0)
  assert.ok(first.temperature > original.temperature && first.temperature < warm.target)
  assert.equal(first.seed, original.seed)

  const resumed = readGalaxy(JSON.stringify(g))
  assert.deepEqual(environment(resumed, home, 0), first)
  advance(g, 5)
  for (let n = 0; n < 5; n++) advance(resumed, 1)
  assert.deepEqual(environment(resumed, home, 0), environment(g, home, 0))
  const peak = environment(g, home, 0).temperature
  assert.ok(peak > first.temperature && peak <= warm.target)
  setSurface(g, home, 0, { forcing: -60 })
  const cooling = environment(g, home, 0)
  assert.equal(cooling.tilt, 45)
  assert.equal(cooling.temperature, peak)
  advance(g, 1)
  assert.ok(environment(g, home, 0).temperature < peak)
  assert.ok(g.systems[home].planets.slice(1).every(p => !p.surface))
})

test('failed edits leave the current world, date and event log intact', () => {
  const { g, home } = campaign()
  setSurface(g, home, 0, { water: 0, tilt: 90, pressure: 500, forcing: -80 })
  const before = structuredClone(g)
  for (const patch of [
    { water: 55, pressure: -1 }, { tilt: 0.5 }, { pressure: NaN }, { forcing: 81 },
    { water: '20' }, { water: 101 }, { temperature: 5 }, { clouds: 1 },
  ]) {
    assert.throws(() => setSurface(g, home, 0, patch))
  }
  assert.throws(() => setSurface(g, home, -1, { forcing: 10 }))
  assert.throws(() => setSurface(g, g.systems.length, 0, null))
  assert.deepEqual(g, before)
  assert.deepEqual(readGalaxy(JSON.stringify(g)), JSON.parse(JSON.stringify(before)))
})

test('strict galaxy imports reject incomplete, extra and out-of-range surface data', () => {
  const { g, home, p } = campaign()
  setSurface(g, home, 0, { pressure: 0, water: 100, tilt: 0, forcing: 80 })
  const valid = p.surface
  assert.deepEqual(readGalaxy(JSON.stringify(g)).systems[home].planets[0].surface, valid)
  for (const invalid of [
    null, [], {}, { ...valid, temperature: undefined }, { ...valid, target: 30 },
    { ...valid, water: -1 }, { ...valid, pressure: 501 }, { ...valid, tilt: 91 },
    { ...valid, forcing: -81 }, { ...valid, temperature: -241 }, { ...valid, temperature: 501 },
    { ...valid, temperature: null }, { ...valid, tilt: 4.25 },
  ]) {
    p.surface = invalid
    assert.throws(() => readGalaxy(JSON.stringify(g)), JSON.stringify(invalid))
  }
})

test('an unclaimed gas giant can change temperature without acquiring oceans or growth', () => {
  const { g, home } = campaign()
  const j = g.systems[home].planets.length - 1
  const giant = g.systems[home].planets[j]
  assert.equal(giant.climate, 'Gas giant')
  setSurface(g, home, j, { forcing: 30 })
  const start = environment(g, home, j)
  advance(g, 1)
  assert.ok(environment(g, home, j).temperature > start.temperature)
  assert.equal(giant.surface.water, 0)
  assert.equal(surfaceGrowth(giant), 0)
  assert.equal(giant.population, 0)
  assert.throws(() => setSurface(g, home, j, { water: 1 }))
  giant.surface.water = 1
  assert.throws(() => readGalaxy(JSON.stringify(g)))
})

test('surface stress enters the colony and empire forecasts once before monthly settlement', () => {
  const { g, home, p } = campaign()
  const base = planetAccount(g, home, 0).growth
  setSurface(g, home, 0, { water: 0, pressure: 0, forcing: 80 })
  const effect = surfaceGrowth(p)
  assert.ok(effect < 0)
  const local = planetAccount(g, home, 0).growth
  assert.equal(local, base + effect)
  assert.equal(monthlyIncome(g).growth, local)
  const opening = p.population
  advance(g, 1)
  assert.equal(p.population, opening + local)
})

test('a favorable surface cannot override housing or debt limits', () => {
  const { g, home, p } = campaign()
  const f = g.factions[p.owner]
  const base = growth(p, f)
  setSurface(g, home, 0, { water: 60, tilt: 20, pressure: 100 })
  assert.ok(surfaceGrowth(p) > 0)
  assert.equal(growth(p, f), base + surfaceGrowth(p))
  p.population = housing(p, f) - 1
  assert.equal(growth(p, f), 1)
  f.credits = -1
  assert.equal(growth(p, f), 0)
})

test('history restores thermal lag across reset, undo, redo and alternate futures', () => {
  const { g, home } = campaign()
  const history = new Timeline(g)
  const edited = structuredClone(g)
  setSurface(edited, home, 0, { forcing: -40 })
  history.edit(edited, 'Cool the capital')
  const winter = structuredClone(edited)
  advance(winter, 2)
  const branch = history.edit(winter, 'Two months').id
  history.undo()
  const reset = structuredClone(history.value)
  setSurface(reset, home, 0, null)
  history.edit(reset, 'Restore natural climate')
  assert.deepEqual(environment(reset, home, 0), environment(g, home, 0))
  assert.ok(!Object.hasOwn(reset.systems[home].planets[0], 'surface'))
  history.undo()
  const saved = history.save()
  const loaded = Timeline.read(saved)
  assert.deepEqual(loaded.value, edited)
  loaded.redo()
  assert.deepEqual(loaded.value, reset)
  loaded.go(branch)
  assert.deepEqual(loaded.value, winter)

  const damaged = JSON.parse(saved)
  const abandoned = damaged.steps.find(step => step.id === branch)
  abandoned.changes.push([['systems', home, 'planets', 0, 'surface', 'temperature'], 501])
  assert.throws(() => Timeline.read(JSON.stringify(damaged)))
})

test('surface script transactions validate the whole edit, advance and reset through the shared clock', () => {
  const { g, home } = campaign()
  const h = new Timeline(g)
  const api = automation({
    system: home, planet: 0,
    get game() { return h.value },
    edit(fn) {
      const draft = structuredClone(h.value)
      fn(draft)
      h.edit(draft, 'Climate experiment')
      return true
    },
  }, advance)
  const args = 'system:' + home + ',planet:0'
  const read = 'get_surface({' + args + '})'
  try {
    assert.equal(api.run(read + '.modified'), 'false')
    assert.throws(() => api.run('set_surface({' + args + '})'))
    assert.throws(() => api.run('set_surface({' + args + ',tilt:80});set_surface({' + args + ',forcing:81})'))
    assert.equal(h.steps.size, 0)
    const launch = 'set_surface({' + args + ',tilt:45,forcing:-40});advance({steps:12});'
    const report = JSON.parse(api.run(launch + read))
    assert.equal(report.turn, 12)
    assert.equal(report.tilt, 45)
    assert.equal(report.modified, true)
    assert.ok(report.temperature < environment(g, home, 0).temperature)
    assert.equal(h.steps.size, 1)
    assert.equal(api.run('reset_surface({' + args + '}).modified'), 'false')
    h.undo()
    assert.deepEqual(JSON.parse(api.run(read)), report)
    api.run('edit_planet({' + args + ',climate:"Gas giant"})')
    assert.equal(api.run(read + '.modified'), 'false')
    assert.equal(api.run(read + '.water'), '0')
    assert.throws(() => api.run('set_surface({' + args + ',water:25})'))
    for (const climate of specialWorlds) {
      api.run('edit_planet({' + args + ',climate:"' + climate + '"})')
      assert.equal(JSON.parse(api.run(read)).climate, climate)
      api.run('set_surface({' + args + ',tilt:35})')
      assert.equal(JSON.parse(api.run(read)).tilt, 35)
    }
    assert.deepEqual(Timeline.read(h.save()).value, h.value)
  } finally {
    api.close()
  }
})


test('terrain can be regenerated independently of climate, colonies and the calendar', () => {
  const {g,home,p} = campaign()
  setSurface(g,home,0,{forcing:10})
  const original = structuredClone(p)
  const first = environment(g,home,0)
  const base = terrainSeed(g,home,0)
  setTerrainSeed(g,home,0,123)
  assert.notEqual(environment(g,home,0).seed,first.seed)
  assert.deepEqual(p,{...original,terrainSeed:123})
  const loaded=readGalaxy(JSON.stringify(g))
  assert.equal(terrainSeed(loaded,home,0),123)
  assert.throws(()=>setTerrainSeed(g,home,0,-1))
  assert.throws(()=>setTerrainSeed(g,home,0,1.5))
  assert.throws(()=>setTerrainSeed(g,home,0,4294967296))
  setTerrainSeed(g,home,0,base)
  assert.deepEqual(environment(g,home,0),first)
  p.terrainSeed=4294967296
  assert.throws(()=>readGalaxy(JSON.stringify(g)))
})

test('new galaxies place rare worlds outside the capitals and preserve every saved climate index', () => {
  assert.deepEqual(climates.slice(0, 11), [
    'Ocean', 'Desert', 'Garden', 'Ice', 'Volcanic', 'Gas giant', 'Barren', 'Forest', 'Tundra', 'Crystal', 'Toxic',
  ])
  assert.deepEqual(specialWorlds, ['Gaia', 'Tomb', 'Machine', 'Ecumenopolis'])
  for (const seed of [1, 7329, 89270]) {
    const g = generate(seed)
    assert.deepEqual(generate(seed), g)
    const worlds = g.systems.flatMap(s => s.planets)
    for (const kind of specialWorlds) {
      const world = worlds.find(p => p.climate === kind)
      assert.equal(world.owner, -1)
      for (const subtype of [0, 1]) {
        const grid = geology({ ...world, subtype })
        assert.ok(grid.name && grid.cells.every(c => c.name))
        assert.equal(grid.cells.length, 7)
      }
      g.factions[0].codex.climate = climates.indexOf(kind)
      const saved = readGalaxy(JSON.stringify(g))
      assert.equal(climates[saved.factions[0].codex.climate], kind)
    }
    advance(g, 12)
    assert.deepEqual(readGalaxy(JSON.stringify(g)), JSON.parse(JSON.stringify(g)))
  }
})

test('Gaia feeds all species and Tomb salvage comes with a habitat requirement', () => {
  const { g, p } = campaign()
  const f = g.factions[p.owner]
  const gaia = { ...p, climate: 'Gaia' }
  assert.equal(habitability(gaia, f), 100)
  assert.ok(liveable(gaia, f))
  assert.equal(deposits(gaia).Aquifers, 5)
  assert.ok(growth(gaia, f) > growth(p, f))
  const tomb = { ...p, climate: 'Tomb' }
  assert.equal(liveable(tomb, f), false)
  assert.equal(growth(tomb, f), 0)
  assert.equal(habitability(tomb, f), 10)
  assert.equal(deposits(tomb).Soil, 0)
  const work = workforce(tomb, f)
  const plain = { ...tomb, climate: 'Barren' }
  assert.equal(production(tomb, f, p.focus, undefined, work).ore,
    production(plain, f, p.focus, undefined, work).ore + 3)
  assert.ok(liveable({ ...tomb, works: [{ kind: 'Habitat', owner: p.owner }] }, f))
  f.codex.climate = climates.indexOf('Tomb')
  assert.ok(liveable(tomb, f))
})

test('machine assembly and city housing respect labor, deposits and the campaign limit', () => {
  const { g, p } = campaign()
  const f = g.factions[p.owner]
  const city = { ...p, climate: 'Ecumenopolis', population: 80 }
  assert.ok(liveable(city, f))
  assert.equal(housing(city, f), 2 * housing(p, f))
  assert.equal(housing({ ...city, size: 10, level: 10 }, f), 1000)
  assert.equal(workforce(city, f).made.Food, 0)
  assert.ok(workforce(city, f).caps[7] > workforce(p, f).caps[7])
  const machine = { ...city, climate: 'Machine', priority: 'Foundries' }
  assert.equal(liveable(machine, f), false)
  configure(g, { system: 'Machine' })
  assert.ok(liveable(machine, f))
  assert.equal(habitability(machine, f), 100)
  const work = workforce(machine, f)
  assert.equal(work.needs.Food, 0)
  assert.ok(work.made.Alloys > 0)
  const comparison = workforce({ ...machine, climate: 'Barren', resources: deposits(machine) }, f)
  assert.equal(work.filled[5], comparison.filled[5])
  assert.ok(Math.abs(work.made.Alloys - 2 * comparison.made.Alloys) <= 1)
})
