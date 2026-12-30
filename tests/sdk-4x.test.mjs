import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

// Exercise the simulation without mounting a desktop or starting a browser.
const { outputFiles } = await build({
  stdin: {
    contents: `
      export * as cabinet from '@4xsimulator/sdk/cabinet'
      export * as baronies from '@4xsimulator/sdk/baronies'
      export * as creed from '@4xsimulator/sdk/creed'
      export * as grimoires from '@4xsimulator/sdk/grimoires'
      export * as armada from '@4xsimulator/sdk/armada'
      export * as publicworks from '@4xsimulator/sdk/publicworks'
      export * as chronometer from '@4xsimulator/sdk/chronometer'
      export * as watches from '@4xsimulator/sdk/watches'
      export * as decrees from '@4xsimulator/sdk/decrees'
      export * as frontiers from '@4xsimulator/sdk/frontiers'
      export * as patterns from '@4xsimulator/sdk/patterns'
      export * as houses from '@4xsimulator/sdk/houses'
      export * as peoples from '@4xsimulator/sdk/peoples'
      export * as neighbors from '@4xsimulator/sdk/neighbors'
      export * as council from '@4xsimulator/sdk/council'
      export * as fealty from '@4xsimulator/sdk/fealty'
      export {scriptFromJSON} from '@4xsimulator/sdk/actions'
      export * as settlement from '@4xsimulator/sdk/colonies'
      export * as domains from '@4xsimulator/sdk/domains'
      export * as voyages from '@4xsimulator/sdk/voyages'
      export * as polity from '@4xsimulator/sdk/institutions'
      export * as labor from '@4xsimulator/sdk/society'
      export * as court from '@4xsimulator/sdk/lineage'
      export * as arcana from '@4xsimulator/sdk/culture'
      export * as military from '@4xsimulator/sdk/muster'
      export {grades,habitability} from '@4xsimulator/sdk/works'
      export {supplyPlans} from '@4xsimulator/sdk/society'
      export * as fleetOps from '@4xsimulator/sdk/fleet'
      export {improve,liveable} from '@4xsimulator/sdk/works'
      export {MapCamera} from '@4xsimulator/sdk/navigation'
      export * as finance from '@4xsimulator/sdk/finance'
      export { MapProject } from '@mapsimulator/sdk/model'
      export { neighbours } from '@4xsimulator/sdk/model'
      export { generate, addFaction, addPlanet } from '@4xsimulator/sdk/genesis'
      export { readGalaxy, toMap, fromMap } from '@4xsimulator/sdk/exchange'
      export { planetAccount, setPopulation, colonize, upgrade, monthlyIncome, researchCost, troopCost } from '@4xsimulator/sdk/economy'
      export { buildFleet, spawnFleet, defence, strength, order } from '@4xsimulator/sdk/fleet'
      export { dissolveEmpire, reviveEmpire } from '@4xsimulator/sdk/design'
      export { treaty } from '@4xsimulator/sdk/council'
      export { leadership } from '@4xsimulator/sdk/leaders'
      export { age } from '@4xsimulator/sdk/technology'
      export { advance, compareTaxes } from '@4xsimulator/sdk/campaign'
      export { automation } from '@4xsimulator/sdk/automation'
      export { Experiment } from '@4xsimulator/sdk/experiments'
      export { Timeline } from '@4xsimulator/sdk/timeline'
    `,
    resolveDir: resolve('examples/4x'),
  },
  alias: {
    '@mapsimulator/sdk': resolve('examples/map'),
    '@4xsimulator/sdk': resolve('examples/4x'),
    '@waterfallsim/studio': resolve('src'),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  footer: { js: '//# sourceURL=4x-campaign.js' },
})
const {
  cabinet, baronies, creed, grimoires, armada, publicworks,
  chronometer, watches, decrees, frontiers, patterns, houses, peoples, neighbors, council,
  fealty, scriptFromJSON, settlement, domains, voyages, court, military, arcana, grades,habitability, supplyPlans,
  fleetOps, improve, liveable, MapCamera,
  Experiment,
  automation,
  finance,
  polity,
  labor,
  compareTaxes,
  MapProject,
  neighbours,
  generate,
  addFaction,
  addPlanet,
  readGalaxy,
  toMap,
  fromMap,
  planetAccount, setPopulation,
  colonize,
  upgrade,
  monthlyIncome,
  researchCost,
  troopCost,
  buildFleet,
  defence,
  strength,
  order,
  treaty,
  advance,
  leadership,
  age,
  spawnFleet,
  dissolveEmpire,
  reviveEmpire,
  Timeline,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

function reload(g) {
  const saved = JSON.stringify(g)
  const copy = readGalaxy(saved)
  assert.deepEqual(copy, JSON.parse(saved))
  return copy
}

function sandbox() {
  const g = generate(117)
  for (const f of g.factions) f.ai = false
  g.factions[g.player].credits = 10000
  g.factions[g.player].ore = 10000
  return g
}

test('generated galaxies are deterministic, connected, and have surveyed home worlds and fleets', () => {
  for (const [columns, rows, count] of [
    [6, 6, 2],
    [10, 6, 4],
    [20, 12, 12],
  ]) {
    const g = generate(1729, columns, rows, count)
    assert.deepEqual(g, generate(1729, columns, rows, count))
    assert.equal(g.systems.length, columns * rows)
    assert.equal(g.factions.length, count)
    assert.equal(g.observer, true)
    assert.ok(g.factions.every((f) => f.ai && !f.extinct))
    const visited = new Set([0])
    for (const system of visited) for (const next of neighbours(g, system)) visited.add(next)
    assert.equal(visited.size, g.systems.length)
    for (const s of g.systems) {
      assert.ok(s.planets.length >= 1 && s.planets.length <= 8)
      for (const p of s.planets) {
        assert.equal(p.troops.length, count)
        assert.ok(p.troops.every((n) => n === 0))
        assert.ok(p.orbit > 0 && p.orbit <= 100)
        assert.ok(p.phase >= 0 && p.phase <= 2 * Math.PI)
      }
    }
    for (const i of g.factions.keys()) {
      const home = g.systems.findIndex((s) => s.planets.some((p) => p.owner === i))
      assert.ok(home >= 0)
      assert.ok(g.systems[home].surveyed.includes(i))
      assert.ok(g.fleets.some((f) => f.owner === i && f.at === home))
    }
    reload(g)
  }
})

test('a new faction can take command from a custom world and retain its own ships and relations', () => {
  const g = sandbox()
  const at = g.systems.findIndex((s) => s.planets.length < 8 && s.planets.every((p) => p.owner < 0))
  const system = g.systems[at]
  const planet = system.planets.length
  addPlanet(g, at)
  assert.equal(system.planets.length, planet + 1)
  Object.assign(system.planets[planet], { name: 'Opal', climate: 'Garden' })
  const id = g.factions.length
  addFaction(g, at, planet)
  assert.equal(g.factions.length, id + 1)
  g.player = id
  g.factions[id].name = 'Opal Assembly'
  assert.equal(g.systems[at].planets[planet].owner, id)
  assert.ok(g.fleets.some((f) => f.owner === id && f.at === at))
  assert.ok(g.treaties.every((row) => row.length === id + 1))
  treaty(g, 0, 'War')
  assert.equal(g.treaties[id][0], 'War')
  assert.equal(g.treaties[0][id], 'War')
  assert.equal(reload(g).factions[id].name, 'Opal Assembly')
})

test('fleets follow saved jump lanes and survey a frontier that can be settled and upgraded', () => {
  const g = sandbox()
  const fleet = g.fleets.find((f) => f.owner === g.player)
  const from = fleet.at
  const to = g.systems.findIndex(
    (s, i) =>
      !s.surveyed.includes(g.player) &&
      !neighbours(g, from).includes(i) &&
      s.planets.every((p) => p.owner < 0),
  )
  assert.ok(to >= 0)
  g.systems[to].planets[0].climate = 'Garden'
  order(g, fleet.id, to)
  assert.equal(fleet.at, from)
  assert.ok(fleet.path.length >= 2)
  assert.equal(fleet.path.at(-1), to)
  let current = from
  for (const hop of fleet.path) {
    assert.ok(neighbours(g, current).includes(hop))
    current = hop
  }
  const resumed = reload(g)
  advance(resumed, fleet.path.length)
  const arrived = resumed.fleets.find((f) => f.id === fleet.id)
  assert.equal(arrived.at, to)
  assert.deepEqual(arrived.path, [])
  assert.ok(resumed.systems[to].surveyed.includes(g.player))
  colonize(resumed, to, 0)
  const colony = resumed.systems[to].planets[0]
  assert.equal(colony.owner, g.player)
  assert.ok(colony.population > 0)
  const level = colony.level
  upgrade(resumed, to, 0)
  assert.equal(colony.level, level + 1)
  reload(resumed)
})

test('shipyards add unique ships and ship designs change their operating cost and strength', () => {
  const g = sandbox()
  const ours = g.fleets.find((f) => f.owner === g.player)
  const count = g.fleets.length
  buildFleet(g, ours.at, 'Far Shore')
  assert.equal(g.fleets.length, count + 1)
  assert.equal(new Set(g.fleets.map((f) => f.id)).size, count + 1)
  const ship = g.fleets.find((f) => f.name === 'Far Shore')
  assert.equal(ship.owner, g.player)
  assert.equal(ship.at, ours.at)
  const before = monthlyIncome(g)
  const power = strength(g, ship)
  g.factions[g.player].design = { hull: 5, weapons: 5, drive: 5 }
  const after = monthlyIncome(g)
  assert.ok(after.upkeepCredits + after.upkeepOre > before.upkeepCredits + before.upkeepOre)
  assert.ok(strength(g, ship) > power)
  reload(g)
})

test('the designer can settle distant worlds and deploy fleets without positive reserves', () => {
  const g = sandbox()
  const f = g.factions[g.player]
  f.credits = -100
  f.ore = -100
  const unclaimed = g.systems.flatMap((s, i) => (s.planets.every((p) => p.owner < 0) ? [i] : []))
  const [port, post] = unclaimed
  colonize(g, port, 0)
  upgrade(g, port, 0)
  const p = g.systems[port].planets[0]
  assert.equal(p.owner, g.player)
  assert.ok(p.level > 0)
  spawnFleet(g, post, 'Outrider', 72)
  const fleet = g.fleets.find((ship) => ship.name === 'Outrider')
  assert.equal(fleet.at, post)
  assert.equal(fleet.power, 72)
  advance(g, 1)
  assert.ok(fleet.power < 72)
  reload(g)
})

test('trade raises bilateral income and a funded project completes on the next monthly tick', () => {
  const g = sandbox()
  const before = [monthlyIncome(g, 0).credits, monthlyIncome(g, 1).credits]
  treaty(g, 1, 'Trade')
  const revenue = monthlyIncome(g)
  assert.ok(revenue.credits > before[0])
  assert.ok(monthlyIncome(g, 1).credits > before[1])
  const us = g.factions[g.player]
  const credits = us.credits
  const branch = us.project
  const level = us.tech[branch]
  us.science = researchCost(level) - revenue.science
  advance(g, 1)
  assert.equal(us.credits, credits + revenue.credits)
  assert.equal(us.tech[branch], level + 1)
  assert.equal(us.science, 0)
  reload(g)
})

test('war can transfer a defended colony without damaging neutral visitors', () => {
  const g = sandbox()
  const [us, enemy, visitor] = g.fleets
  const target = g.systems[enemy.at].planets.find((p) => p.owner === enemy.owner)
  us.at = enemy.at
  visitor.at = enemy.at
  us.power = 100
  const neutral = structuredClone(visitor)
  advance(g, 1)
  assert.equal(target.owner, enemy.owner)
  assert.equal(us.power, 100)
  treaty(g, enemy.owner, 'War')
  advance(g, 1)
  assert.equal(target.owner, g.player)
  assert.ok(us.power > 0 && us.power < 100)
  assert.ok(!g.fleets.some((f) => f.id === enemy.id))
  assert.deepEqual(
    g.fleets.find((f) => f.id === neutral.id),
    neutral,
  )
  reload(g)
})

test('troops reinforce a world and charge their own empire even beyond its reserves', () => {
  const g = sandbox()
  const host = g.systems.flatMap((s) => s.planets).find((p) => p.owner === 0)
  const reserve = g.factions[1]
  reserve.credits = 0
  reserve.ore = 0
  const initial = monthlyIncome(g, 1)
  const guard = defence(host)
  host.troops[0] = 5000
  assert.ok(defence(host) > guard)
  host.troops[1] = 50000
  const cost = troopCost(host.troops[1])
  const net = monthlyIncome(g, 1)
  assert.equal(net.upkeepCredits, initial.upkeepCredits + cost.credits)
  assert.equal(net.upkeepOre, initial.upkeepOre + cost.ore)
  assert.ok(monthlyIncome(g, 0).localTrade > 0)
  assert.ok(net.credits < 0 && net.ore < 0)
  advance(g, 1)
  assert.equal(reserve.credits, net.credits)
  assert.equal(reserve.ore, net.ore)
  assert.ok(monthlyIncome(g, 1).science < net.science)
  reload(g)
})

test('an active admiral changes fleet strength and technology advances the empire into a new age', () => {
  const g = sandbox()
  const f = g.factions[g.player]
  const ship = g.fleets.find((fleet) => fleet.owner === g.player)
  const admiral = f.leaders.find((l) => l.role === 'Admiral' && l.active)
  admiral.active = false
  assert.equal(leadership(f, 'Admiral'), 0)
  const before = strength(g, ship)
  admiral.skill = 10
  admiral.active = true
  assert.ok(leadership(f, 'Admiral') > 0)
  assert.ok(strength(g, ship) > before)
  const era = age(f)
  f.tech = { Drives: 10, Weapons: 10, Habitats: 10 }
  assert.notEqual(age(f), era)
  reload(g)
})

test('a retiring scientist is replaced by an eligible successor during the yearly review', () => {
  const g = generate(814)
  const f = g.factions[g.player]
  const scientist = f.leaders.find((l) => l.role === 'Scientist' && l.active)
  scientist.trait = 'Mentor'
  scientist.age = 71
  g.turn = 11
  advance(g, 1)
  const active = f.leaders.filter((l) => l.role === 'Scientist' && l.active)
  assert.equal(scientist.age, 72)
  assert.equal(scientist.active, false)
  assert.equal(active.length, 1)
  assert.notEqual(active[0].name, scientist.name)
  reload(g)
})

test('observer mode runs the selected empire while manual control leaves its ships alone', () => {
  const watched = generate(305)
  const manual = structuredClone(watched)
  manual.observer = false
  const surveys = (g) => g.systems.filter((s) => s.surveyed.includes(g.player)).length
  const before = surveys(watched)
  advance(manual, 6)
  advance(watched, 6)
  assert.equal(surveys(manual), before)
  assert.ok(surveys(watched) > before)
  assert.equal(watched.player, manual.player)
})

test('dissolution frees assets and preserves the record for restoration after a reload', () => {
  const g = generate(229)
  const id = 1
  const f = g.factions[id]
  treaty(g, id, 'Trade')
  g.systems[0].planets[0].troops[id] = 25
  dissolveEmpire(g, id)
  assert.ok(g.treaties.every((row) => row[id] === 'Peace'))
  assert.ok(g.systems.every((s) => s.planets.every((p) => p.owner !== id && p.troops[id] === 0)))
  const resumed = reload(g)
  advance(resumed, 12)
  assert.equal(resumed.factions[id].extinct, true)
  assert.equal(resumed.factions[id].credits, f.credits)
  assert.equal(resumed.factions[id].ore, f.ore)
  assert.ok(!resumed.fleets.some((ship) => ship.owner === id))
  const at = resumed.systems.findIndex((s) => s.planets[0].owner < 0)
  reviveEmpire(resumed, id, at, 0)
  assert.equal(resumed.factions[id].extinct, false)
  assert.equal(resumed.factions[id].ai, true)
  assert.equal(resumed.factions[id].name, f.name)
  assert.equal(resumed.systems[at].planets[0].owner, id)
  reload(resumed)
})

test('batched turns and single-month steps agree across a save and reload with active rivals', () => {
  const g = generate(919)
  const command = g.player
  const original = structuredClone(g)
  advance(g, 12)
  const resumed = reload(g)
  for (let i = 0; i < 12; i++) advance(resumed, 1)
  advance(g, 12)
  assert.deepEqual(resumed, g)
  assert.equal(g.turn, original.turn + 24)
  assert.equal(g.player, command)
  assert.notDeepEqual(g.factions[command], original.factions[command])
  assert.notDeepEqual(
    g.systems.map((s) => s.surveyed),
    original.systems.map((s) => s.surveyed),
  )
  assert.ok(g.log.length <= 100)
  reload(g)
})

test('the timeline preserves alternate futures and rejects corruption in a branch left behind', () => {
  const g = sandbox()
  const history = new Timeline(g)
  const future = structuredClone(g)
  advance(future, 2)
  history.edit(future, 'Two months')
  const branch = history.cursor.at
  history.undo()
  assert.deepEqual(history.value, g)
  const alternative = structuredClone(g)
  alternative.factions[0].ore = -700
  history.edit(alternative, 'Supply shortage')
  const saved = history.save()
  const restored = Timeline.read(saved)
  assert.deepEqual(restored.value, alternative)
  restored.go(branch)
  assert.deepEqual(restored.value, future)
  const damaged = JSON.parse(saved)
  damaged.steps[0].changes.push([['turn'], -1])
  assert.throws(() => Timeline.read(JSON.stringify(damaged)))
})

test('MapSimulator exports load as editable star atlases and edited jump lanes come back', () => {
  const g = generate(911)
  const map = new MapProject()
  map.load(toMap(g))
  assert.equal(map.state.kind, 'stars')
  const xy = ({ x, y }) => [x, y]
  assert.deepEqual(map.state.cells.map(xy), g.systems.map(xy))
  assert.equal(map.state.units.length, g.fleets.length)
  assert.equal(map.state.cities.length, g.factions.length)
  const { id, ...city } = map.state.cities[0]
  map.city({ ...city, name: 'Westhaven', population: 95 }, id)
  const end = g.systems.length - 1
  assert.equal(map.hasLink(0, end), false)
  map.link(0, end)
  const edited = fromMap(map.save())
  assert.deepEqual(edited.systems.map(xy), map.state.cells.map(xy))
  assert.ok(neighbours(edited, 0).includes(end))
  assert.ok(neighbours(edited, end).includes(0))
  const hub = edited.systems[city.cell]
  assert.equal(hub.name, 'Westhaven')
  const colony = hub.planets.find((p) => p.owner >= 0)
  assert.equal(colony.population, 95)
  assert.equal(edited.factions[colony.owner].color.toLowerCase(), city.color.toLowerCase())
  reload(edited)
  map.generate('hex', 911, 10, 6)
  assert.throws(() => fromMap(map.save()))
})

test('save validation rejects malformed values and dangling references', () => {
  const g = generate(27)
  for (const [name, damage] of Object.entries({
    version: (d) => {
      d.version = 0
    },
    player: (d) => {
      d.player = d.factions.length
    },
    credits: (d) => {
      d.factions[0].credits = -1000000001
    },
    ore: (d) => {
      d.factions[0].ore = -0.5
    },
    observer: (d) => {
      d.observer = 1
    },
    extinct: (d) => {
      d.factions[0].extinct = 'no'
    },
    engine: (d) => {
      d.factions[0].design.drive = 6
    },
    leader: (d) => {
      d.factions[0].leaders[0].skill = 0
    },
    assignment: (d) => {
      const roster = d.factions[0].leaders
      roster.push({ ...roster.find((l) => l.active), name: 'Duplicate' })
    },
    troopCount: (d) => {
      d.systems[0].planets[0].troops[0] = -1
    },
    troopRoster: (d) => {
      d.systems[0].planets[0].troops.pop()
    },
    climate: (d) => {
      d.systems[0].planets[0].climate = 'Unknown'
    },
    orbit: (d) => {
      d.systems[0].planets[0].orbit = 0
    },
    owner: (d) => {
      d.systems[0].planets[0].owner = 100
    },
    planets: (d) => {
      d.systems[0].planets = []
    },
    systems: (d) => {
      d.systems.pop()
    },
    lane: (d) => {
      d.links.push([0, d.systems.length])
    },
    loop: (d) => {
      d.links.push([1, 1])
    },
    duplicate: (d) => {
      d.links.push([...d.links[0]].reverse())
    },
    route: (d) => {
      d.fleets[0].path = [-1]
    },
    fleet: (d) => {
      d.fleets[1].id = d.fleets[0].id
    },
    treaties: (d) => {
      d.treaties[0].pop()
    },
    unilateral: (d) => {
      d.treaties[0][1] = 'War'
    },
  })) {
    const damaged = structuredClone(g)
    damage(damaged)
    assert.throws(() => readGalaxy(JSON.stringify(damaged)), 'accepted damaged ' + name)
  }
  reload(g)
})

test('WaterfallScript can forecast expenses and commit several orders as one reversible edit', () => {
  const h = new Timeline(generate(7329))
  const script = automation(
    {
      system: 0,
      planet: 0,
      get game() {
        return h.value
      },
      edit(fn) {
        const draft = structuredClone(h.value)
        fn(draft)
        h.edit(draft, 'Script')
        return true
      },
    },
    advance,
  )
  try {
    const home = h.value.fleets[0].at
    assert.equal(JSON.parse(script.run('get_supply().rules.system')), 'Mixed')
    assert.ok(Number(script.run('quote_goods({good:"Energy",side:"Buy",lots:1}).credits')) < 0)
    assert.throws(() => script.run('set_economy({system:"Estates"}); set_economy({training:99})'))
    assert.equal(JSON.parse(script.run('get_supply().rules.system')), 'Mixed')
    assert.ok(Number(script.run('quote_ore({side:"Buy",lots:1}).credits')) < 0)
    assert.throws(() => script.run('treasury_bond({action:"Issue"}); set_budget({tax:11})'))
    assert.equal(h.steps.size, 0)
    const args = '{faction:0,system:0,planet:0,troops:10000}'
    assert.ok(Number(script.run('forecast(' + args + ').end.credits')) < 0)
    assert.equal(h.steps.size, 0)
    assert.throws(() => script.run('set_troops(' + args + '); advance({steps:12}); advance({steps:2})'))
    assert.equal(h.steps.size, 0)
    assert.equal(script.run('set_troops(' + args + '); advance(); get_economy().troops'), '10000')
    assert.equal(h.steps.size, 1)
    assert.equal(h.value.turn, 1)
    assert.ok(h.value.factions[0].credits < 0)
    h.undo()
    assert.deepEqual(h.value, h.root)
    h.redo()
    assert.deepEqual(Timeline.read(h.save()).value, h.value)
    assert.equal(script.run('set_budget({tax:20}); treasury_bond({action:"Issue"}); get_economy().bonds'), '100')
    assert.equal(script.run('get_ledger().total'), '2')
    assert.equal(h.steps.size, 2)
    assert.equal(h.value.factions[0].finance.budget.tax,20)
    const world='system:'+home+',planet:0'
    assert.equal(script.run(
      'set_economy({system:"Machine", training:3}); set_economy({faction:1, system:"Hive"}); '+
      'set_resource({'+world+',resource:"Power",grade:5}); set_job({'+world+',priority:"Generators"}); '+
      'trade_goods({good:"Water",side:"Sell",lots:1}); get_jobs({'+world+'}).resources.Power'
    ),'5')
    assert.equal(h.steps.size, 3)
    assert.equal(script.run('get_supply().rules.training'),'3')
    const byClass=JSON.parse(script.run('get_supply().employedByClass'))
    assert.equal(byClass.length,3)
    assert.equal(byClass.reduce((a,b)=>a+b),Number(script.run('get_supply().employed')))
    assert.equal(h.value.factions[1].finance.society.rules.system,'Hive')
    assert.equal(h.value.systems[home].planets[0].priority,'Generators')
    h.undo()
    assert.equal(h.value.factions[0].finance.society.rules.system,'Mixed')
    h.redo()
    assert.deepEqual(Timeline.read(h.save()).value,h.value)
  } finally {
    script.close()
  }
})

test('a five-year forecast leaves the starting galaxy intact and matches 60 live months', () => {
  const live = generate(7329)
  const base = structuredClone(live)
  const trial = new Experiment(live, 60)
  while (!trial.done) trial.tick()
  trial.tick()
  assert.deepEqual(live, base)
  assert.equal(trial.samples.length, 61)
  assert.ok(trial.events.length > 100)
  advance(live, 60)
  assert.deepEqual(trial.future, live)
  assert.deepEqual(trial.events.slice(-100).reverse(), live.log)
})

test('forecasts include leadership changes, taxes, transit and funded research once', () => {
  const g = sandbox()
  const f = g.factions[0], base = monthlyIncome(g)
  const governor = f.leaders.find(l => l.active && l.role === 'Governor')
  governor.skill = 4
  governor.experience = 99
  finance.setBudget(g, { tax: 30, services: 2, grants: 4, fare: 3 })
  finance.bond(g, 'Issue')
  const saved = structuredClone(g)
  const n = monthlyIncome(g)
  assert.deepEqual(g, saved)
  assert.equal(n.governance, 3)
  assert.equal(n.growth, base.growth - 1)
  assert.equal(n.science, base.science + 2)
  assert.equal(n.interest, 2)
  assert.equal(n.tickets, 3*n.passengers)
  assert.equal(n.credits, n.sales+n.trade+n.taxes+n.tickets-n.running-n.upkeepCredits-n.grants-n.services-n.interest)
  advance(g, 1)
  assert.equal(f.credits, n.closing)
  const b = finance.books(f)
  assert.deepEqual(finance.statements(b)[0], finance.statement(saved,0,n,1,finance.market(saved).ask))
  finance.bond(g, 'Repay')
  assert.equal(monthlyIncome(g).interest, 0)
  assert.equal(f.credits, saved.factions[0].credits - 100 + n.credits)
  reload(g)
})

test('all reserve movements reconcile across construction, markets, bonds and scenario edits', () => {
  const g = sandbox()
  const f = g.factions[0], home=g.fleets[0].at
  let cash=f.credits, ore=f.ore
  finance.bond(g,'Issue')
  colonize(g,home,1)
  upgrade(g,home,1)
  buildFleet(g,home,'Firefly',2)
  finance.deal(g,'Sell',2)
  finance.deal(g,'Buy',1)
  advance(g,2)
  finance.bond(g,'Repay')
  finance.setReserves(g,0,-250,-50)
  const rows=finance.journal(finance.books(f)).reverse()
  assert.deepEqual(rows.map(r=>r.category),['Bond issue','Settlement','Infrastructure','Shipyard','Ore sale',
    'Ore purchase','Operations','Operations','Bond repayment','Scenario'])
  for(const row of rows) {
    cash+=row.credits
    ore+=row.ore
    assert.equal(row.balance,cash)
  }
  assert.equal(cash,f.credits)
  assert.equal(ore,f.ore)
  assert.equal(monthlyIncome(g).growth,0)
  reload(g)
})

test('ore quotes walk the shared order book, split identically and reset next month', () => {
  const g=sandbox(), split=structuredClone(g)
  const f=g.factions[0], initial=f.credits, m=finance.market(g)
  const order=finance.quote(g,'Buy',6)
  assert.deepEqual(g,split)
  finance.deal(g,'Buy',6)
  for(let i=0;i<6;i++) finance.deal(split,'Buy',1)
  assert.equal(f.credits,initial+order.credits)
  assert.equal(f.credits,split.factions[0].credits)
  g.player=1
  assert.equal(finance.market(g).ask,m.ask+6)
  g.player=0
  finance.deal(g,'Sell',6)
  assert.equal(f.credits,initial-12)
  assert.equal(f.ore,10000)
  assert.throws(()=>finance.deal(g,'Sell',1),/limit/)
  advance(g,1)
  assert.equal(finance.market(g).orders,0)
  assert.equal(finance.books(f).volume,0)
  reload(g)
})

test('invalid orders and policies never alter a draft', () => {
  const g=sandbox()
  const f=g.factions[0]
  f.credits=f.ore=0
  const initial=structuredClone(g)
  for(const act of [
    ()=>finance.deal(g,'Buy',1),()=>finance.deal(g,'Sell',1),
    ()=>finance.deal(g,'Buy',0),()=>finance.deal(g,'Sell',1.5),()=>finance.deal(g,'Send',1),
    ()=>finance.setBudget(g,{tax:20,services:3}),()=>finance.setBudget(g,{unknown:2}),
    ()=>finance.bond(g,'Repay'),()=>finance.bond(g,'Unknown'),
  ]) {
    assert.throws(act)
    assert.deepEqual(g,initial)
  }
  for(let i=0;i<10;i++) finance.bond(g,'Issue')
  assert.throws(()=>finance.bond(g,'Issue'),/ten/)
  assert.equal(f.credits,1000)
  reload(g)
})

test('transit pools one port per system and reroutes around hostile fleets', () => {
  const g=sandbox()
  const a=g.fleets[0].at
  const [b,c,d]=g.systems.flatMap((s,i)=>s.planets.every(p=>p.owner===-1)?[i]:[])
  colonize(g,a,1)
  colonize(g,b,0)
  g.links=[[a,b],[a,c],[c,d],[d,b]]
  const destination=()=>finance.network(g,0).find(p=>p.system===b)
  assert.equal(finance.network(g,0).length,2)
  assert.equal(destination().hub,a)
  assert.equal(destination().distance,1)
  g.links.shift()
  assert.equal(destination().distance,3)
  treaty(g,1,'War')
  g.fleets[1].at=c
  assert.equal(destination().status,'Isolated')
  assert.equal(destination().tickets,0)
  g.fleets[1].at=a
  assert.equal(destination().status,'Blockaded')
  assert.equal(monthlyIncome(g).tickets,0)
  treaty(g,1,'Peace')
  assert.ok(monthlyIncome(g).tickets>0)
  reload(g)
})

test('balance limits still reconcile and a dissolved empire pays no interest or upkeep', () => {
  const g=sandbox(), f=g.factions[0]
  finance.bond(g,'Issue')
  finance.setReserves(g,0,1e9,1e9)
  const high=monthlyIncome(g)
  assert.ok(high.overflow>0)
  assert.equal(high.credits,0)
  assert.equal(high.ore,0)
  advance(g,1)
  finance.setReserves(g,0,-1e9,-1e9)
  g.systems[0].planets[0].troops[0]=1000000
  const low=monthlyIncome(g)
  assert.equal(low.credits,0)
  assert.equal(low.ore,0)
  assert.ok(low.overflow<0)
  advance(g,1)
  dissolveEmpire(g,0)
  assert.equal(monthlyIncome(g,0).interest,0)
  const last=structuredClone(f.finance)
  advance(g,3)
  assert.deepEqual(f.finance,last)
  reload(g)
})

test('finance history rolls over with deterministic saves and branching timelines', () => {
  const g=sandbox()
  const old=structuredClone(g)
  for(const f of old.factions) delete f.finance
  assert.deepEqual(readGalaxy(JSON.stringify(old)),g)
  const timeline=new Timeline(g)
  const a=structuredClone(g)
  finance.bond(a,'Issue')
  finance.setBudget(a,{tax:0})
  advance(a,110)
  timeline.edit(a,'Bonds')
  const b=a.factions[0].finance
  assert.deepEqual(finance.statements(b).map(r=>r.turn),Array.from({length:24},(_,i)=>110-i))
  assert.equal(finance.journal(b).length,96)
  timeline.undo()
  const c=structuredClone(timeline.value)
  finance.deal(c,'Buy',2)
  advance(c,2)
  timeline.edit(c,'Mining')
  const restored=Timeline.read(timeline.save())
  assert.deepEqual(restored.value,c)
  restored.go(1)
  assert.deepEqual(restored.value,a)
  const fresh=reload(a)
  advance(a,5)
  for(let i=0;i<5;i++) advance(fresh,1)
  assert.deepEqual(fresh,a)
})

test('corrupt finance settings, balances, journal and monthly totals are rejected', () => {
  const g=sandbox()
  advance(g,1)
  for(const damage of [
    b=>{b.budget.tax=11},b=>{b.budget.fare=0},b=>{b.orders=1},b=>{b.volume=13},
    b=>{b.next=-1},b=>{b.entries.pop()},b=>{b.entries[0].turn=9},b=>{b.debt=111},
    b=>{b.months[1].credits++},b=>{b.months[1].taxes=-10},b=>{b.entries[0].category='Bogus'},
  ]) {
    const copy=structuredClone(g)
    damage(copy.factions[0].finance)
    assert.throws(()=>readGalaxy(JSON.stringify(copy)))
  }
})

test('a twelve month tax comparison follows real AI decisions without affecting a live galaxy', () => {
  const g=generate(205)
  advance(g,7)
  const snapshot=structuredClone(g)
  const result=compareTaxes(g,30)
  assert.deepEqual(g,snapshot)
  for(const outcome of [result.baseline,result.alternative]){
    const copy=structuredClone(g)
    finance.setBudget(copy,{tax:outcome.tax})
    advance(copy,12)
    assert.equal(outcome.credits,copy.factions[0].credits)
    assert.equal(outcome.ore,copy.factions[0].ore)
    assert.equal(outcome.population,monthlyIncome(copy).population)
    assert.equal(outcome.receipts,finance.statements(copy.factions[0].finance).slice(0,12).reduce((sum,m)=>sum+m.taxes,0))
  }
  assert.notEqual(result.baseline.receipts,result.alternative.receipts)
  assert.throws(()=>compareTaxes(g,12))
  assert.deepEqual(g,snapshot)
})
test('all commodities settle independently, with consistent split orders, prices, and no round-trip profit', () => {
  for (const key of labor.commodities) {
    const g = sandbox(), f = g.factions[0], original = f.credits
    const split = structuredClone(g)
    const opening = finance.market(g,key).ask
    const quotes = labor.commodities.map(k=>finance.market(g,k).orders)
    const preview = finance.quoteGoods(g,key,'Buy',6)
    assert.deepEqual(g,split)
    finance.dealGoods(g,key,'Buy',6)
    for(let n=0;n<6;n++) finance.dealGoods(split,key,'Buy',1)
    assert.equal(f.credits,original+preview.credits)
    assert.equal(f.credits,split.factions[0].credits)
    assert.equal(finance.market(g,key).ask,opening+6)
    quotes[labor.commodities.indexOf(key)]=6
    assert.deepEqual(labor.commodities.map(k=>finance.market(g,k).orders),quotes)
    g.player=1
    assert.equal(finance.market(g,key).orders,6)
    g.player=0
    finance.dealGoods(g,key,'Sell',6)
    assert.equal(f.credits,original-12)
    assert.throws(()=>finance.dealGoods(g,key,'Buy',1),/limit/)
    reload(g)
    advance(g,1)
    assert.equal(finance.quoteGoods(g,key,'Buy',1).volume,0)
    assert.equal(finance.market(g,key).orders,0)
  }
  const g=sandbox(), copy=structuredClone(g)
  assert.throws(()=>finance.dealGoods(g,'Fake','Buy',1))
  assert.throws(()=>finance.dealGoods(g,'Food','Sell',12))
  assert.deepEqual(g,copy)
})

test('all six systems conserve workforce and goods under colony growth, orbital deposits and shortages', () => {
  for(const system of labor.systems) {
    const g=sandbox(), f=g.factions[0], home=g.fleets[0].at
    colonize(g,home,1)
    labor.configure(g,{system})
    const data=labor.society(f)
    const p=g.systems[home].planets[0]
    p.population=150
    for(let t=0;t<26;t++) {
      const copy=structuredClone(g)
      const plan=labor.supplyPlans(g)[0]
      const n=monthlyIncome(g)
      for(const c of plan.colonies) {
        const w=c.work
        assert.ok(w.trained<=data.rules.training)
        assert.equal(w.classes.reduce((a,b)=>a+b),w.n)
        assert.equal(w.n,w.employed+w.idle)
        assert.equal(w.n+w.dependents,c.p.population)
        assert.equal(w.filled.reduce((a,b)=>a+b),w.employed)
        assert.ok(w.filled.every((v,i)=>v>=0 && v<=w.caps[i]))
        assert.ok(w.occupied.every((v,i)=>v<=w.classes[i]))
      }
      assert.equal(plan.colonies.reduce((n,c)=>n+c.migration,0),0)
      for(const k of labor.goods) {
        assert.equal(plan.report.used[k]+plan.report.unmet[k],plan.needs[k])
        assert.equal(plan.closing[k],data.stores[k]+plan.report.made[k]-plan.report.used[k])
        assert.ok(plan.closing[k]>=0)
      }
      const asks=Object.fromEntries(labor.goods.map(k=>[k,finance.market(g,k).ask]))
      assert.deepEqual(g,copy)
      const ore=f.ore
      advance(g,1)
      assert.equal(f.credits,n.closing)
      assert.equal(f.ore,ore+n.ore)
      assert.equal(monthlyIncome(g).population,n.population+n.growth)
      assert.deepEqual(data.stores,plan.closing)
      assert.deepEqual(data.last,plan.report)
      assert.deepEqual(data.prices[g.turn%24],{turn:g.turn,asks})
    }
    reload(g)
  }
})

test('mobile populations relocate to open jobs while hereditary estates restrict class transfers and movement', () => {
  const g=sandbox(), home=g.fleets[0].at
  colonize(g,home,1)
  const [a,b]=g.systems[home].planets
  a.population=240
  b.population=14
  b.level=8
  labor.configure(g,{system:'Estates'})
  const plan=labor.supplyPlans(g)[0]
  assert.ok(plan.report.idle>0)
  assert.equal(plan.report.migrants,0)
  assert.equal(plan.report.trained,0)
  assert.deepEqual(plan.colonies.map(c=>c.migration),[0,0])
  advance(g,1)
  labor.configure(g,{migration:4,training:3})
  const after=labor.supplyPlans(g)[0]
  assert.equal(after.report.migrants,4)
  assert.ok(after.report.trained>0)
  assert.deepEqual(after.colonies.map(c=>c.migration),[-4,4])
  const before=monthlyIncome(g)
  advance(g,1)
  assert.equal(monthlyIncome(g).population,before.population+before.growth)
  assert.ok(g.log.some(line=>line.includes('for work')))
})

test('mineral grades and job priorities reshape yields, stockouts, and distribution by class', () => {
  const g=sandbox(), f=g.factions[0], home=g.fleets[0].at
  const p=g.systems[home].planets[0]
  p.population=75
  labor.setResource(g,home,0,'Soil',0)
  const absent=labor.workforce(p,f)
  assert.equal(absent.caps[0],0)
  assert.equal(absent.made.Food,0)
  labor.setResource(g,home,0,'Soil',5)
  const normal=labor.workforce(p,f)
  labor.setPriority(g,home,0,'Farming')
  const food=labor.workforce(p,f)
  assert.ok(food.filled[0]>normal.filled[0])
  assert.ok(food.made.Food>normal.made.Food)
  assert.ok(food.filled[3]<normal.filled[3])
  labor.setResource(g,home,0,'Soil',0)
  f.finance.society.stores.Food=4
  labor.configure(g,{distribution:'Rank'})
  const rank=labor.supplyPlans(g)[0]
  assert.ok(rank.access[2]>rank.access[0])
  const poor=monthlyIncome(g)
  labor.configure(g,{distribution:'Workers first'})
  const priority=labor.supplyPlans(g)[0]
  assert.ok(priority.access[0]>priority.access[2])
  finance.dealGoods(g,'Food','Buy',1)
  const healthy=monthlyIncome(g)
  assert.equal(healthy.supplied,100)
  assert.ok(healthy.growth>poor.growth)
  reload(g)
})

test('hive drones need meals and no wages, machines need power and alloys and assemble in foundries', () => {
  const g=sandbox(),f=g.factions[0],home=g.fleets[0].at
  const p=g.systems[home].planets[0]
  p.population=55
  labor.configure(g,{system:'Hive'})
  const hive=labor.supplyPlans(g)[0]
  assert.ok(hive.needs.Food>0 && hive.needs.Water>0)
  assert.equal(hive.payroll,0)
  assert.equal(monthlyIncome(g).taxes,0)
  labor.configure(g,{system:'Machine'})
  const robot=labor.supplyPlans(g)[0]
  assert.equal(robot.needs.Food+robot.needs.Water,0)
  assert.ok(robot.needs.Energy>hive.needs.Energy && robot.needs.Alloys>hive.needs.Alloys)
  assert.equal(robot.dependents,0)
  assert.ok(monthlyIncome(g).growth>0)
  f.finance.society.stores.Energy=0
  labor.setResource(g,home,0,'Power',0)
  const blackout=labor.supplyPlans(g)[0]
  assert.equal(blackout.refined,0)
  assert.ok(monthlyIncome(g).growth<=0)
  finance.dealGoods(g,'Energy','Buy',4)
  assert.ok(monthlyIncome(g).growth>0)
  const initial=f.ore
  const y=monthlyIncome(g)
  const ref=labor.supplyPlans(g)[0]
  assert.ok(ref.refined>0)
  assert.equal(ref.needs.Energy,ref.refined+ref.colonies[0].work.needs.Energy)
  advance(g,1)
  assert.equal(f.ore,initial+y.ore)
  assert.equal(f.finance.society.stores.Alloys,ref.closing.Alloys)
  reload(g)
})

test('older saves gain neutral rules, custom societies and mineral edits replay exactly on each branch',()=>{
  const g=sandbox(),home=g.fleets[0].at
  const old=structuredClone(g)
  for(const f of old.factions) delete f.finance.society
  assert.deepEqual(readGalaxy(JSON.stringify(old)),g)
  const h=new Timeline(g),a=structuredClone(g)
  labor.configure(a,{system:'Machine',participation:92,productivity:130,training:1})
  labor.setResource(a,home,0,'Power',5)
  labor.setPriority(a,home,0,'Generators')
  finance.dealGoods(a,'Alloys','Buy',1)
  advance(a,3)
  h.edit(a,'Automate')
  h.undo()
  const b=structuredClone(h.value)
  labor.configure(b,{system:'Planned'})
  h.edit(b,'Cooperate')
  const restored=Timeline.read(h.save())
  assert.deepEqual(restored.value,b)
  restored.go(1)
  assert.deepEqual(restored.value,a)
  for(const damage of [
    f=>{f.rules.system='Bad'},f=>{f.rules.participation=150},f=>{f.stores.Food=-1},
    f=>{f.volume.Energy=3},f=>{f.prices[1].asks.Water=100},f=>{f.last.idle=-1}
  ]) {
    const copy=structuredClone(a)
    damage(copy.factions[0].finance.society)
    assert.throws(()=>readGalaxy(JSON.stringify(copy)))
  }
  const invalid=structuredClone(a)
  invalid.systems[home].planets[0].cohorts.upper=5000
  assert.throws(()=>readGalaxy(JSON.stringify(invalid)))
  const original=structuredClone(g)
  assert.throws(()=>labor.configure(g,{training:-1}))
  assert.throws(()=>labor.configure(g,{system:'Invalid'}))
  assert.throws(()=>labor.configure(g,{training:2,unknown:4}))
  assert.deepEqual(original,g)
})

test('map grabs, pointer zoom and centering preserve the selected height plane',()=>{
 const camera=new MapCamera()
 camera.resize(1370,810)
 const star={x:.63,y:.53,z:.81}
 const close=(p,q)=>assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<1e-6)
 const initial=camera.project(star)
 assert.ok(initial.y<initial.plane.y)
 camera.rotate(.3,.4)
 const pivot=camera.project(star)
 camera.magnify(2.8,pivot,star.z)
 close(camera.project(star),pivot)
 const moved={x:pivot.x-103,y:pivot.y+62}
 camera.grab(pivot,moved,star.z)
 close(camera.project(star),moved)
 camera.focus(star)
 close(camera.project(star),{x:685,y:(810*.12+810-140)/2})
 camera.reset()
 assert.deepEqual(camera.project(star),initial)
})

test('hostile climates require habitats, installations have individual owners, upkeep and defence',()=>{
 const g=sandbox(), home=g.fleets[0].at, s=g.systems[home]
 const slot=s.planets.findIndex(p=>p.owner<0)
 const p=s.planets[slot]
 p.climate='Gas giant'
 assert.throws(()=>colonize(g,home,slot),/Habitat/)
 assert.throws(()=>improve(g,home,slot,'Mine'),/Colonize/)
 settlement.settlePod(g,home,slot,0,undefined,true)
 const before=monthlyIncome(g)
 improve(g,home,slot,'Mine')
 improve(g,home,undefined,'Observatory')
 const after=monthlyIncome(g)
 assert.equal(after.credits,before.credits-7)
 assert.equal(after.ore,before.ore+6)
 assert.equal(after.science,before.science+8)
 assert.throws(()=>improve(g,home,slot,'Mine'))
 assert.throws(()=>improve(g,home,undefined,'Mine'))
 const guard=defence(p,s)
 improve(g,home,slot,'Fortress')
 improve(g,home,undefined,'Bastion')
 assert.equal(defence(p,s),guard+30)
 advance(g,1)
 improve(g,home,slot,'Habitat',true)
 assert.ok(!liveable(p))
 const n=p.population
 advance(g,1)
 assert.ok(p.population<=n)
 reload(g)
 const h=new Timeline(g)
 const draft=structuredClone(g)
 dissolveEmpire(draft,0)
 h.edit(draft,'Dissolve')
 const file=Timeline.read(h.save())
 assert.equal(file.value.systems[home].works.length,0)
 file.go(0)
 assert.deepEqual(file.value,g)
})

test('science vessels need a scientist to move, survey once per empire, and resume after reassignment',()=>{
 const g=sandbox(), faction=g.factions[0],home=g.fleets[0].at
 const scientist=faction.leaders.findIndex(l=>l.role==='Scientist'&&!l.active)
 const to=neighbours(g,home).find(i=>!g.systems[i].surveyed.includes(0))
 spawnFleet(g,home,'Aster',8,true)
 const ship=g.fleets.at(-1)
 assert.equal(strength(g,ship),0)
 assert.throws(()=>order(g,ship.id,to),/scientist/)
 assert.throws(()=>fleetOps.assignCommand(g,ship.id,0),/Scientist/)
 fleetOps.assignCommand(g,ship.id,scientist)
 order(g,ship.id,to)
 fleetOps.assignCommand(g,ship.id,-1)
 fleetOps.fleetTurn(g)
 assert.equal(ship.at,home)
 assert.ok(!g.systems[to].surveyed.includes(0))
 fleetOps.assignCommand(g,ship.id,scientist)
 const before=faction.science
 fleetOps.fleetTurn(g)
 assert.equal(ship.at,to)
 assert.ok(g.systems[to].surveyed.includes(0))
 assert.ok(faction.science>before)
 const done=faction.science
 fleetOps.fleetTurn(g)
 assert.equal(faction.science,done)
 fleetOps.explore(g,ship.id)
 const loaded=reload(g)
 const surveys=game=>game.systems.filter(s=>s.surveyed.includes(0)).length
 advance(loaded,5)
 assert.ok(surveys(loaded)>surveys(g))
 fleetOps.retireShip(loaded,ship.id)
 assert.equal(loaded.factions[0].leaders[scientist].command,undefined)
 reload(loaded)
})

test('command assignments are exclusive and splitting, merging and losing stacks preserve hull and valid saves',()=>{
 const g=sandbox(),f=g.factions[0],general=f.leaders.findIndex(l=>l.role==='General')
 const a=g.fleets[0],power=a.power,base=strength(g,a)
 fleetOps.assignCommand(g,a.id,general)
 assert.ok(strength(g,a)>base)
 fleetOps.resizeStack(g,a.id,1)
 fleetOps.splitStack(g,a.id)
 const b=g.fleets.at(-1)
 assert.equal(a.power+b.power,power+8)
 assert.equal(fleetOps.shipCount(b),Math.ceil(b.power/8))
 fleetOps.assignCommand(g,b.id,general)
 assert.equal(fleetOps.commander(g,a),undefined)
 assert.equal(fleetOps.commander(g,b),f.leaders[general])
 fleetOps.mergeStack(g,a.id,b.id)
 assert.equal(a.power,power+8)
 assert.equal(f.leaders[general].command,undefined)
 fleetOps.assignCommand(g,a.id,general)
 const invalid=structuredClone(g)
 invalid.factions[0].leaders[general].command=99999
 assert.throws(()=>readGalaxy(JSON.stringify(invalid)),/command/)
 a.power=1;f.ore=-1
 fleetOps.fleetTurn(g)
 assert.equal(f.leaders[general].command,undefined)
 reload(g)
})


test('a family keeps marriages, birth status and legal descent across divorce and inheritance',()=>{
 const g=sandbox(),a=g.archive,t=a.titles.find(t=>t.realm===1)
 const k=t.holder,spouse=court.spouse(a,k)
 a.families=false;a.illness=false
 assert.ok(spouse>=0)
 assert.equal(court.line(a,t).length>=2,true)
 const heir=court.line(a,t)[0]
 court.conceive(g,k,spouse)
 court.divorce(g,k)
 advance(g,8)
 assert.equal(a.people[k].pregnancy.due,g.turn+1)
 const copy=reload(g)
 advance(g,1)
 advance(copy,1)
 assert.deepEqual(g,copy)
 const child=a.people.at(-1)
 assert.deepEqual(child.parents,[k,spouse])
 assert.ok(child.legitimate)
 assert.equal(a.unions.find(u=>u.a===k).reason,'Divorce')
 assert.equal(court.spouse(a,k),-1)
 assert.throws(()=>court.marry(g,k,heir))
 court.conceive(g,k,spouse)
 advance(g,9)
 const born=a.people.length-1
 assert.ok(!a.people[born].legitimate)
 assert.ok(!court.line(a,t).includes(born))
 court.adopt(g,k,born)
 assert.ok(court.line(a,t).includes(born))
 court.health(g,k,0)
 assert.equal(t.holder,heir)
 assert.equal(t.reigns.length,2)
 assert.ok(!g.factions[1].leaders.some(l=>l.person===k))
 assert.ok(a.people[k].died!==null)
 reload(g)
 const broken=structuredClone(g)
 broken.archive.people[k].parents=[born]
 assert.throws(()=>reload(broken),/ancestry/)
})

test('cross-realm marriages, office succession and leader replacement retain stable ancestry',()=>{
 const g=sandbox(),a=g.archive
 const pope=a.faiths[0]
 const old=pope.head
 const l=g.factions[0].leaders[1]
 const k=l.person
 const q=court.citizen(g,1)
 court.marry(g,k,q)
 assert.equal(court.spouse(a,q),k)
 court.death(g,k)
 assert.equal(court.spouse(a,q),-1)
 assert.equal(a.unions.at(-1).reason,'Widowed')
 court.death(g,old)
 assert.notEqual(pope.head,old)
 assert.ok(a.people[pope.head].faith===0)
 g.factions[0].ai=true
 advance(g,12)
 for(const f of g.factions)for(const member of f.leaders)assert.ok(a.people[member.person].parents.length)
 reload(g)
})

test('only a fit ruler can raise levies, armies cost upkeep in transit and land in stages',()=>{
 const g=sandbox(),ship=g.fleets[0],home=ship.at,world=g.systems[home].planets[0]
 const lord=military.levy(g,home,0).ruler
 lord.ill=true
 assert.throws(()=>military.muster(g,home,0),/unfit/)
 lord.ill=false
 military.muster(g,home,0)
 assert.throws(()=>military.muster(g,home,0),/Next levy/)
 world.troops[0]=100
 const bill=monthlyIncome(g).troopCredits
 military.embark(g,ship.id,home,0,100)
 assert.equal(monthlyIncome(g).troopCredits,bill)
 const target=g.fleets[1].at
 const colony=g.systems[target].planets[0]
 military.moveTo(g,g.fleets[1].id,target,-2)
 ship.at=target
 military.moveTo(g,ship.id,target,0)
 assert.throws(()=>military.embark(g,ship.id,target,0,-100),/Declare war/)
 treaty(g,1,'War')
 military.embark(g,ship.id,target,0,-100,2)
 advance(g,1)
 assert.ok(colony.siege.progress>0)
 assert.equal(colony.owner,1)
 const resumed=reload(g)
 advance(resumed,2)
 assert.equal(resumed.systems[target].planets[0].owner,0)
 assert.equal(resumed.systems[target].planets[0].siege,undefined)
 reload(resumed)
})

test('battles require a shared site, and deposits feed extraction at specific landmarks',()=>{
 const g=sandbox(),a=g.fleets[0],b=g.fleets[1],at=a.at,s=g.systems[at]
 b.at=at
 a.power=b.power=50
 military.moveTo(g,a.id,at,-2)
 military.moveTo(g,b.id,at,-3)
 treaty(g,1,'War')
 advance(g,1)
 assert.equal(a.power,50)
 assert.equal(b.power,50)
 s.deposits=[0,4,5,3,2]
 const before=supplyPlans(g)[0].report.made
 const ore=monthlyIncome(g).facilityOre
 improve(g,at,undefined,'Ice harvester')
 improve(g,at,undefined,'Asteroid refinery')
 improve(g,at,undefined,'Reliquary')
 assert.equal(supplyPlans(g)[0].report.made.Water,before.Water+6)
 assert.equal(supplyPlans(g)[0].report.made.Crystals,before.Crystals+8)
 assert.equal(monthlyIncome(g).facilityOre,ore+10)
 military.moveTo(g,b.id,at,-2)
 advance(g,1)
 assert.ok(a.power<50||b.power<50)
 reload(g)
})

test('species match starting capitals, prefer native orbits, and can adapt through the magic web',()=>{
 const g=sandbox(),f=g.factions[0],s=g.systems[g.fleets[0].at],p=s.planets[0]
 for(const [i,nation] of g.factions.entries()){
   const star=g.systems[g.fleets[i].at]
   assert.ok(liveable(star.planets[0],nation))
   assert.ok(habitability(star.planets[0],nation,star)>=90)
 }
 const start=habitability(p,f,s)
 p.orbit=98
 assert.ok(habitability(p,f,s)<start)
 p.climate='Ice'
 assert.ok(!liveable(p,f))
 assert.throws(()=>arcana.study(g,0,0,6))
 for(const n of [0,3])arcana.study(g,0,0,n,true)
 arcana.study(g,0,0,6)
 advance(g,10)
 assert.ok(liveable(p,f))
 assert.ok(habitability(p,f,s)>=60)
 const power=fleetOps.firepower(f)
 arcana.study(g,0,1,1,true)
 assert.ok(fleetOps.firepower(f)>power)
 reload(g)
})

test('subterfuge resolves deterministically and awards rewind on the same history branch',()=>{
 const start=sandbox(),g=structuredClone(start),history=new Timeline(start)
 const agent=g.factions[0].leaders[0].person
 arcana.scheme(g,0,1,agent,1)
 advance(g,2)
 const resumed=reload(g)
 advance(g,1)
 advance(resumed,1)
 assert.deepEqual(g,resumed)
 assert.equal(g.factions[0].codex.scheme,null)
 g.fleets[0].power=300
 advance(g,1)
 history.edit(g,'Armada')
 assert.ok(g.awards.includes(4))
 const h=Timeline.read(history.save())
 assert.deepEqual(h.value,g)
 h.undo()
 assert.deepEqual(h.value,start)
 h.redo()
 assert.deepEqual(h.value,g)
})

function polityFixture(regime='Standard'){
  const g=sandbox()
  const f=g.factions[0], home=g.fleets[0].at, p=g.systems[home].planets[0]
  Object.assign(p,{level:4,size:8,population:120})
  polity.reform(g,{regime})
  return {g,f,home,p,plan:()=>labor.supplyPlans(g)[0]}
}

test('commercial claims and payroll reconcile for every constitution with and without a crown',()=>{
  for(const regime of polity.regimes) for(const government of polity.governments) {
    const {g,f,p,home,plan}=polityFixture(regime)
    polity.reform(g,{government,trade:'Mercantilism'})
    polity.charter(g,home,0,{holder:'Meridian Navigation',rank:'County'})
    let receipts=0
    for(let n=1;n<=25;n++){
      const prior=structuredClone(g)
      const {totals:t,rows}=plan().households
      const y=monthlyIncome(g)
      assert.ok(polity.validTotals(t))
      assert.equal(t.crown,government==='Monarchy'?Math.ceil(t.gross/5):0)
      assert.equal(t.companies,Math.floor((t.gross-t.crown)*20/100))
      assert.equal(t.taxes,y.taxes)
      assert.equal(t.net,rows.reduce((s,r)=>s+r.net,0))
      assert.equal(t.excluded,rows.reduce((s,r)=>s+r.excluded,0))
      assert.ok(rows.every(row=>row.net>=0&&row.fees>=0&&row.excluded<=row.count))
      assert.deepEqual(g,prior)
      receipts+=t.companies
      advance(g,1)
      assert.equal(f.credits,y.closing)
      assert.equal(p.charter.receipts,receipts)
      assert.deepEqual(f.finance.society.institutions.history[n%24],{turn:n,regime,totals:t})
    }
    assert.equal(f.finance.society.institutions.history.filter(Boolean).length,24)
    reload(g)
  }
})
test('port fees, export premiums and bilateral protection affect executed trades and pact income',()=>{
  const {g,f}=polityFixture()
  treaty(g,1,'Trade')
  assert.equal(monthlyIncome(g).trade,5)
  const baseline=structuredClone(g)
  polity.reform(g,{trade:'Mercantilism'})
  assert.equal(monthlyIncome(g).trade,7)
  assert.equal(monthlyIncome(g,1).trade,3)
  polity.reform({...g,player:1},{trade:'Mercantilism'})
  assert.equal(monthlyIncome(g).trade,3)
  for(const good of labor.commodities){
    for(const side of ['Buy','Sell']){
      const q=finance.quoteGoods(g,good,side,2)
      const original=finance.quoteGoods(baseline,good,side,2)
      assert.equal(q.credits-original.credits,side==='Buy'?-8:2)
      const before=f.credits
      finance.dealGoods(g,good,side,2)
      finance.dealGoods(baseline,good,side,2)
      assert.equal(f.credits,before+q.credits)
      assert.match(finance.journal(f.finance)[0].memo,/port/)
    }
  }
  reload(g)
})
test('a title remains on the land and revocation ends both its royalty and local franchise charge',()=>{
  const {g,p,home,plan}=polityFixture('Chartered')
  const before=plan().households.totals
  polity.charter(g,home,0,{holder:'High Reach',rank:'Duchy'})
  const held=plan().households.totals
  assert.ok(held.companies>0 && held.billed>before.billed)
  p.owner=1
  assert.equal(plan().households.totals.companies,0)
  assert.throws(()=>polity.charter(g,home,0,null))
  g.player=1
  assert.equal(labor.supplyPlans(g)[1].households.totals.companies>0,true)
  polity.charter(g,home,0,null)
  assert.equal(labor.supplyPlans(g)[1].households.totals.companies,0)
  assert.ok(!Object.hasOwn(p,'charter'))
  reload(g)
})
test('one resident one vote, a council changes research, household income and growth',()=>{
  const {g,plan}=polityFixture('Marxism')
  const a=plan(),base=monthlyIncome(g)
  assert.deepEqual(a.colonies[0].work.pay,[3,3,3])
  assert.equal(a.result.winner,'Dividend')
  assert.equal(a.households.totals.dividend,a.households.totals.gross)
  assert.equal(a.result.counts.reduce((a,b)=>a+b),a.report.employed+a.report.idle)
  polity.vote(g,0,'Research')
  const b=plan()
  assert.equal(b.result.winner,'Research')
  assert.equal(b.households.totals.dividend,0)
  assert.ok(monthlyIncome(g).science>base.science)
  polity.vote(g,0,'Clinics')
  assert.equal(plan().result.winner,'Clinics')
  assert.equal(monthlyIncome(g).growth,base.growth+1)
  polity.reform(g,{regime:'Capitalism'})
  assert.throws(()=>polity.vote(g,0,'Clinics'))
  const owner=plan().households.totals
  assert.ok(owner.investors>0)
  polity.reform(g,{capture:0})
  assert.equal(plan().households.totals.public,owner.public+owner.investors)
})
test('job displacement, price barriers and public access are distinct from physical supply',()=>{
  for(const regime of ['Post-capitalism','Technofeudalism','Libertarian']){
    const {g,plan}=polityFixture(regime)
    const b=plan(), t=b.households.totals
    assert.ok(t.displaced>0 && t.fees>0)
    assert.equal(b.report.supplied,100)
    if(regime==='Post-capitalism') assert.ok(t.dividend>0&&t.fees>t.dividend)
    else assert.ok(t.excluded>0)
    const initial=monthlyIncome(g)
    polity.reform(g,{capture:0,fee:0})
    const after=plan()
    assert.equal(after.households.totals.excluded,0)
    assert.equal(after.households.totals.fees,0)
    assert.ok(after.households.totals.net>t.net)
    if(t.excluded>0)assert.ok(monthlyIncome(g).growth>initial.growth)
    polity.reform(g,{automation:0})
    assert.ok(plan().report.employed>b.report.employed)
  }
})
test('inheritance, local training and open classes work across constitutions, with replay and migration',()=>{
  const {g,home,plan}=polityFixture('Capitalism')
  const old=structuredClone(g)
  for(const f of old.factions) delete f.finance.society.institutions
  assert.equal(polity.policy(readGalaxy(JSON.stringify(old)).factions[0]).regime,'Standard')
  const h=new Timeline(structuredClone(g))
  polity.reform(g,{caste:'Hereditary',government:'Monarchy',dynasty:'House Olive'})
  assert.equal(plan().report.trained,0)
  polity.charter(g,home,0,{holder:'Far Tide',rank:'Barony'})
  advance(g,3)
  h.edit(structuredClone(g),'Grant')
  polity.reform(g,{caste:'Open'})
  assert.ok(plan().report.trained>0)
  polity.charter(g,home,0,null)
  h.edit(g,'Reform')
  const loaded=Timeline.read(h.save())
  assert.deepEqual(loaded.value,g)
  loaded.undo()
  assert.equal(loaded.value.systems[home].planets[0].charter.holder,'Far Tide')
  loaded.redo()
  assert.deepEqual(loaded.value,g)
  for(const bad of [{regime:'Bad'},{automation:101},{capture:1.5},{fee:-1},{dynasty:' '},{caste:'Missing'},{ballot:[]},{extra:true}])
    assert.throws(()=>polity.reform(g,bad))
  for(const damage of [b=>{b.policy.trade='No'},b=>{b.history[1].totals.net++},b=>{b.history[1].totals.crown++},b=>{b.history.length=4}]){
    const copy=structuredClone(g)
    damage(copy.factions[0].finance.society.institutions)
    assert.throws(()=>readGalaxy(JSON.stringify(copy)))
  }
  assert.deepEqual(loaded.value,g)
})
test('political script commands stage changes together and reject invalid charters atomically',()=>{
  const {g,home}=polityFixture()
  const h=new Timeline(g)
  const api=automation({system:home,planet:0,get game(){return h.value},edit(fn){
    const draft=structuredClone(h.value)
    fn(draft)
    h.edit(draft,'Political script')
    return true
  }},advance)
  try{
    assert.throws(()=>api.run('set_institutions({regime:"Capitalism"});grant_title({system:'+home+',planet:0,holder:"",rank:"County"})'))
    assert.equal(h.steps.size,0)
    const k='system:'+home+',planet:0'
    const script='set_institutions({regime:"Marxism",government:"Monarchy",caste:"Hereditary"});council_vote({bloc:0,motion:"Research"});grant_title({'+k+',holder:"Fable Co",rank:"County"});get_households().totals.labs'
    assert.ok(Number(api.run(script))>0)
    assert.equal(h.steps.size,1)
    assert.ok(Number(api.run('get_households().totals.companies'))>0)
    api.run('revoke_title({'+k+'})')
    assert.equal(api.run('get_households().totals.companies'),'0')
    h.undo()
    h.undo()
    assert.deepEqual(h.value,g)
  } finally {api.close()}
})

test('each planet reconciles employment, production, buildings, tax and upkeep with the empire',()=>{
  const {g,home,p}=polityFixture('Chartered')
  const q=g.systems[home].planets[1]
  Object.assign(q,{owner:0,population:77,climate:'Ocean',works:[{kind:'Mine',owner:0},{kind:'Laboratory',owner:0}]})
  q.troops[0]=142
  p.works=[{kind:'Market',owner:0}]
  const before=structuredClone(g)
  const worlds=[0,1].map(i=>planetAccount(g,home,i))
  assert.deepEqual(g,before)
  const r=monthlyIncome(g,0)
  assert.equal(r.colonies,2)
  const total=k=>worlds.reduce((n,v)=>n+v[k],0)
  for(const a of worlds){
    const w=a.colony.work
    assert.equal(w.employed+w.idle+w.dependents,a.colony.p.population)
    assert.equal(a.taxes,a.households.totals.taxes)
  }
  assert.equal(total('credits')+r.trade+r.tickets-r.running-r.interest-r.fleetCredits,r.credits)
  assert.equal(total('ore')-2*r.refined-r.fleetOre,r.ore)
  assert.equal(total('science'),r.science)
  assert.equal(total('growth'),r.growth)
  const foreign=monthlyIncome(g,1)
  q.troops[1]=4000
  assert.equal(monthlyIncome(g,1).credits,foreign.credits-1000)
  assert.deepEqual(planetAccount(g,home,1).cost,troopCost(142))
  advance(g,1)
  assert.equal(q.population,77+worlds[1].growth)
  reload(g)
})

test('the world inspector exposes the same residents and labour by script and rewinds the edit',()=>{
  const {g,home}=polityFixture()
  const wild=g.systems.findIndex(s=>s.planets[0].owner<0)
  assert.equal(planetAccount(g,wild,0),undefined)
  assert.throws(()=>setPopulation(g,wild,0,10))
  for(const n of [-1,.5,1001,NaN]) assert.throws(()=>setPopulation(g,home,0,n))
  const h=new Timeline(g)
  const api=automation({system:home,planet:0,get game(){return h.value},edit(fn){
    const draft=structuredClone(h.value)
    fn(draft)
    h.edit(draft,'World population')
    return true
  }},advance)
  try{
    const k='system:'+home+',planet:0'
    const result=JSON.parse(api.run('set_population({'+k+',population:230});get_jobs({'+k+'})'))
    assert.equal(result.employed+result.idle+result.dependents,230)
    assert.equal(result.credits,planetAccount(h.value,home,0).credits)
    assert.equal(result.households.taxes,result.taxes)
    h.undo()
    assert.deepEqual(h.value,g)
  } finally {api.close()}
})

test('trade follows marriage between courts, ends the bonus on divorce and still allows war',()=>{
  const g=sandbox()
  const a=court.citizen(g,0,29), b=court.citizen(g,1,30)
  treaty(g,1,'Trade')
  const start=g.factions.map((_,i)=>monthlyIncome(g,i).trade)
  court.marry(g,a,b)
  assert.equal(monthlyIncome(g,0).trade,start[0]+2)
  assert.equal(monthlyIncome(g,1).trade,start[1]+2)
  assert.equal(monthlyIncome(g,2).trade,start[2])
  treaty(g,1,'War')
  assert.equal(monthlyIncome(g,0).trade,0)
  treaty(g,1,'Trade')
  court.divorce(g,a)
  assert.equal(monthlyIncome(g,0).trade,start[0])
  reload(g)
})

test('a JSON batch stages a tournament, council and feudal actions as one reversible script',()=>{
 const g=sandbox(), [system,planet]=domains.capital(g,0), [enemy,objective]=domains.capital(g,1)
 const person=g.factions[0].leaders[0].person
 const h=new Timeline(g)
 const api=automation({system,planet,get game(){return h.value},edit(fn){
   const draft=structuredClone(h.value)
   fn(draft)
   h.edit(draft,'Two courts')
   return true
 }},advance)
 const run=rows=>api.run(scriptFromJSON(JSON.stringify(rows.map(([command,args])=>({command,args})))))
 try{
  assert.throws(()=>scriptFromJSON('[{"command":"advance();advance"}]'))
  assert.throws(()=>run([['set_capital',{system,planet}],['grant_fief',{system,planet,faction:0,person:12345,tax:40,levy:50}]]))
  assert.deepEqual(h.value,g)
  const result=JSON.parse(run([
   ['set_capital',{system,planet}],
   ['appoint_minister',{faction:0,office:'Marshal',person}],
   ['grant_fief',{system,planet,faction:0,person,tax:40,levy:50}],
   ['study_path',{faction:0,branch:'magic',node:14,grant:true}],
   ['court_journey',{faction:0,person,system,planet,purpose:'Space tournament',contest:'Arcane duel'}],
   ['advance',{steps:2}],
   ['get_court',{faction:0}]
  ]))
  assert.equal(result.games[0].contest,2)
  assert.equal(result.council[2].person,person)
  assert.equal(result.titles.find(t=>t.world===planet&&t.seat===system).oath.tax,40)
  const parties={attacker:0,defender:1}
  const state=JSON.parse(run([
    ['declare_war',{...parties,system:enemy,planet:objective,cause:'Planetary claim'}],
    ['sign_peace',{...parties,terms:'White peace',months:10}],
    ['get_wars']
  ]))
  assert.equal(state.results[0].terms,'White peace')
  assert.equal(state.results[0].truce,12)
  assert.deepEqual(Timeline.read(h.save()).value,h.value)
  h.undo()
  assert.equal(h.value.factions[0].games.length,1)
  h.undo()
  assert.deepEqual(h.value,g)
 }finally{api.close()}
})



test('war declarations require a valid objective and respect the full bilateral truce', () => {
  const g = sandbox()
  const home = domains.capital(g, 0)
  const target = domains.capital(g, 1)
  const before = structuredClone(g)
  assert.throws(() => fealty.declare(g, 0, 0, 0, ...home))
  assert.throws(() => fealty.declare(g, 0, 1, 0, ...home))
  assert.throws(() => fealty.declare(g, 0, 1, 3, ...target))
  assert.deepEqual(g, before)

  fealty.declare(g, 0, 1, 0, ...target)
  const war = fealty.warBetween(g, 1, 0)
  assert.deepEqual([war.attacker, war.defender, war.system, war.planet], [0, 1, ...target])
  assert.deepEqual([g.treaties[0][1], g.treaties[1][0]], ['War', 'War'])
  const active = structuredClone(g)
  assert.throws(() => fealty.declare(g, 1, 0, 0, ...home))
  assert.throws(() => fealty.peace(g, 0, 1, 1, 12))
  for (const months of [-1, 0.5, 241]) assert.throws(() => fealty.peace(g, 0, 1, 0, months))
  assert.deepEqual(g, active)

  fealty.peace(g, 1, 0, 0, 2)
  assert.deepEqual([g.treaties[0][1], g.treaties[1][0]], ['Peace', 'Peace'])
  assert.equal(fealty.warBetween(g, 0, 1), undefined)
  assert.equal(fealty.truce(g, 0, 1), 2)
  advance(g, 1)
  assert.equal(fealty.truce(g, 1, 0), 1)
  assert.throws(() => fealty.declare(g, 1, 0, 0, ...home))
  advance(g, 1)
  assert.equal(fealty.truce(g, 1, 0), 0)
  fealty.declare(g, 1, 0, 0, ...home)
  assert.deepEqual(reload(g).wars.map(w => [w.attacker, w.start, w.end]), [[1, 2, -1], [0, 0, 0]])
})

test('occupation changes the war score and white peace returns the objective', () => {
  for (const term of [0, 1, 3]) {
    const g = sandbox()
    const [i, j] = domains.capital(g, 1)
    fealty.declare(g, 0, 1, 0, i, j)
    const war = fealty.warBetween(g, 0, 1)
    assert.equal(fealty.acceptable(g, war, 1), false)
    const planet = g.systems[i].planets[j]
    planet.owner = 0
    assert.equal(fealty.warScore(g, war).held, true)
    assert.equal(fealty.acceptable(g, war, 1), true)
    fealty.peace(g, 0, 1, term, 12, term !== 1)
    assert.equal(planet.owner, term === 0 ? 1 : 0)
    assert.equal(war.settlement, term)
    assert.equal(war.end, g.turn)
  }
})

test('vassals pay monthly tribute until revolt and can win independence', () => {
  const g = sandbox()
  const home = domains.capital(g, 0)
  fealty.declare(g, 0, 1, 2, ...domains.capital(g, 1))
  fealty.peace(g, 0, 1, 1, 2, true)
  assert.equal(reload(g).factions[1].liege, 0)
  const tribute = id => finance.journal(g.factions[id].finance)
    .filter(entry => entry.memo === 'Vassal tribute')
    .map(entry => [entry.turn, entry.credits])
  advance(g, 2)
  assert.deepEqual(tribute(0), [[2, 8], [1, 8]])
  assert.deepEqual(tribute(1), [[2, -8], [1, -8]])
  assert.throws(() => fealty.declare(g, 1, 0, 2, ...home))
  fealty.declare(g, 1, 0, 3, ...home)
  advance(g, 1)
  assert.equal(g.factions[1].liege, 0)
  assert.equal(tribute(1).length, 2)
  fealty.peace(g, 0, 1, 1, 24, true)
  assert.equal(g.factions[1].liege, undefined)
  advance(g, 1)
  assert.equal(tribute(0).length, 2)
  assert.equal(tribute(1).length, 2)
  assert.equal(fealty.truce(reload(g), 1, 0), 23)
})

test('saved history undoes the first declaration and restores both sides of a peace payment', () => {
  const root = sandbox()
  const history = new Timeline(root)
  const active = structuredClone(root)
  fealty.declare(active, 0, 1, 1, ...domains.capital(active, 1))
  history.edit(active, 'Punitive expedition')
  const settled = reload(active)
  fealty.peace(settled, 1, 0, 1, 12, true)
  assert.equal(settled.factions[0].credits, root.factions[0].credits + 120)
  assert.equal(settled.factions[1].credits, root.factions[1].credits - 120)
  history.edit(settled, 'Enforce demands')
  const restored = Timeline.read(history.save())
  assert.deepEqual(restored.value, settled)
  restored.undo()
  assert.deepEqual(restored.value, active)
  restored.undo()
  assert.deepEqual(restored.value, root)
  restored.redo()
  restored.redo()
  assert.deepEqual(restored.value, settled)
})

test('save validation rejects duplicate wars, invalid objectives, broken dates and fealty cycles', () => {
  const g = sandbox()
  fealty.declare(g, 0, 1, 2, ...domains.capital(g, 1))
  for (const damage of [
    copy => copy.wars.push(structuredClone(copy.wars[0])),
    copy => { copy.wars[0].system = copy.systems.length },
    copy => { copy.wars[0].start = copy.turn + 1 },
    copy => { copy.treaties[0][1] = copy.treaties[1][0] = 'Peace' },
    copy => { copy.factions[0].liege = 1; copy.factions[1].liege = 0 },
  ]) {
    const copy = structuredClone(g)
    damage(copy)
    assert.throws(() => readGalaxy(JSON.stringify(copy)))
  }
})


test('a planetary grant sets the tax split and levy under the system lord', () => {
  const g = sandbox(), [i, j] = domains.capital(g, 0)
  const duke = court.citizen(g, 0), minor = court.citizen(g, 0, 17), foreign = court.citizen(g, 1)
  setPopulation(g, i, j, 127)
  const before = structuredClone(g)
  for (const [person, tax, levy] of [[minor, 40, 40], [foreign, 40, 40], [duke, -1, 40], [duke, 40, 101], [duke, 40.5, 40]])
    assert.throws(() => fealty.grantFief(g, 0, i, j, person, tax, levy))
  assert.throws(() => fealty.grantFief(g, 0, ...domains.capital(g, 1), duke, 40, 40))
  assert.deepEqual(g, before)

  const full = military.levy(g, i, j).force
  fealty.grantFief(g, 0, i, j, duke, 40, 40)
  const {t, force} = military.levy(g, i, j)
  assert.equal(t.holder, duke)
  assert.equal(fealty.superior(g, t), domains.lordship(g, i, 0))
  assert.equal(force, Math.ceil(full * 0.4))
  // The duke retains 60% of a 13-credit base, rounded up.
  assert.equal(fealty.dues(g, t), 8)
  const treasury = g.factions[0].credits
  fealty.feudalTurn(g)
  assert.equal(g.factions[0].credits, treasury - 8)
  assert.deepEqual(t.oath, {tax: 40, levy: 40, loyalty: 70, coffers: 8})
  fealty.grantFief(g, 0, i, j, duke, 100, 0)
  assert.equal(fealty.dues(g, t), 0)
  assert.equal(t.oath.coffers, 8)
  assert.equal(t.reigns.length, 1)
  assert.throws(() => military.muster(g, i, j), /No levies owed/)
  reload(g)
})

test('a system lord refuses taxes and levies below 25 loyalty until appeased', () => {
  const g = sandbox(), [i, j] = domains.capital(g, 0)
  const lord = court.citizen(g, 0)
  fealty.grantFief(g, 0, i, -1, lord, 80, 100)
  const t = domains.lordship(g, i, 0)
  assert.equal(t.holder, lord)
  assert.equal(fealty.superior(g, t).seat, -1)
  advance(g, 9)
  assert.equal(t.oath.loyalty, 25)
  assert.equal(military.levy(g, i, j).issue, '')
  advance(g, 1)
  assert.equal(t.oath.loyalty, 20)
  const p = g.systems[i].planets[j], troops = p.troops[0]
  assert.equal(fealty.dues(g, t), Math.ceil(p.population / 10))
  assert.throws(() => military.muster(g, i, j), /refuses service/)
  assert.equal(p.troops[0], troops)
  const treasury = g.factions[0].credits, coffers = t.oath.coffers
  fealty.appease(g, t)
  assert.equal(g.factions[0].credits, treasury - 40)
  assert.equal(t.oath.coffers, coffers + 40)
  assert.equal(t.oath.loyalty, 40)
  const force = military.levy(g, i, j).force
  military.muster(g, i, j)
  assert.equal(p.troops[0], troops + force)
  reload(g)
})

test('a hereditary fief passes its terms, loyalty and coffers to the heir across saves', () => {
  const g = sandbox(), [i, j] = domains.capital(g, 1)
  const duke = court.citizen(g, 1, 48), heir = court.citizen(g, 1, 23)
  court.adopt(g, duke, heir)
  fealty.grantFief(g, 1, i, j, duke, 30, 30)
  fealty.feudalTurn(g)
  const {t} = military.levy(g, i, j)
  assert.equal(court.line(g.archive, t)[0], heir)
  assert.ok(t.oath.coffers > 0)
  const resumed = reload(g)
  court.death(resumed, duke)
  const inherited = military.levy(resumed, i, j).t
  assert.equal(inherited.holder, heir)
  assert.deepEqual(inherited.reigns.map(r => r.person), [duke, heir])
  assert.deepEqual(inherited.oath, t.oath)
  const saved = reload(resumed)
  for (const invalid of [{tax: 101}, {levy: -1}, {loyalty: 1.5}, {coffers: -1}]) {
    const damaged = structuredClone(saved)
    Object.assign(military.levy(damaged, i, j).t.oath, invalid)
    assert.throws(() => reload(damaged), /feudal contract/)
  }
})


test('construction charges the colony owner once and refunds only unfinished work', () => {
  const g = sandbox()
  const { at, owner } = g.fleets.find(ship => ship.owner !== g.player)
  const { credits, ore } = g.factions[owner]
  settlement.enqueue(g, at, 0, 'Mine')
  settlement.enqueue(g, at, 0, 'Laboratory')
  assert.throws(() => settlement.enqueue(g, at, 0, 'Mine'), /queued/)
  settlement.manage(g, at, 0, 1, 'First')
  settlement.buildTurn(g)

  const resumed = reload(g)
  const p = resumed.systems[at].planets[0]
  const f = resumed.factions[owner]
  assert.deepEqual(p.construction, [
    { kind: 'Laboratory', remaining: 3 },
    { kind: 'Mine', remaining: 2 },
  ])
  assert.deepEqual([f.credits, f.ore], [credits - 105, ore - 59])
  assert.deepEqual(
    finance.journal(f.finance).map(entry => [entry.category, entry.credits, entry.ore]),
    [['Infrastructure', -75, -35], ['Infrastructure', -30, -24]],
  )
  assert.equal(finance.journal(resumed.factions[g.player].finance).length, 0)
  settlement.manage(resumed, at, 0, 0, 'Cancel')
  // Three quarters of 75 credits and 35 ore, rounded down independently.
  const afterRefund = [credits - 105 + 56, ore - 59 + 26]
  assert.deepEqual([f.credits, f.ore], afterRefund)
  settlement.enqueue(resumed, at, 0, 'Market')
  settlement.manage(resumed, at, 0, 1, 'Cancel')
  settlement.buildTurn(resumed)
  assert.equal(p.construction[0].remaining, 1)
  settlement.buildTurn(resumed)
  assert.equal(p.construction, undefined)
  assert.deepEqual(p.works, [{ kind: 'Mine', owner }])
  assert.throws(() => settlement.enqueue(resumed, at, 0, 'Mine'), /built/)
  assert.deepEqual([f.credits, f.ore], afterRefund)
  reload(resumed)
})

test('clearing a blocked sector opens one building site and adds ten housing spaces', () => {
  const g = sandbox()
  const at = g.fleets[0].at
  const p = g.systems[at].planets[0]
  const f = g.factions[p.owner]
  const housing = labor.housingSpace(p, f)
  const sites = settlement.spots(p)
  const blocked = settlement.geology(p).cells.filter(cell => cell.blocked)
  assert.equal(blocked.length, 2)
  const [first, second] = blocked
  const project = 'Clear ' + first.index
  settlement.enqueue(g, at, 0, 'Market')
  settlement.manage(g, at, 0, 0, 'Finish')
  settlement.enqueue(g, at, 0, 'Mine')
  settlement.enqueue(g, at, 0, project)
  settlement.manage(g, at, 0, 1, 'First')
  settlement.buildTurn(g)
  assert.throws(() => settlement.enqueue(g, at, 0, 'Fortress'), /building site/)
  assert.equal(labor.housingSpace(p, f), housing)
  settlement.buildTurn(g)
  assert.deepEqual(p.cleared, [first.index])
  assert.deepEqual(settlement.geology(p).cells.filter(cell => cell.blocked), [second])
  assert.equal(settlement.spots(p), sites + 1)
  assert.equal(labor.housingSpace(p, f), housing + 10)
  assert.throws(() => settlement.enqueue(g, at, 0, project), /blocked/)
  settlement.enqueue(g, at, 0, 'Fortress')
  assert.deepEqual(p.construction.map(task => task.kind), ['Mine', 'Fortress'])
  reload(g)
})

test('fleet mergers preserve prepaid colony pods and sealed landings charge only the habitat', () => {
  const g = sandbox()
  const { at, id, owner } = g.fleets[0]
  const { credits, ore } = g.factions[owner]
  spawnFleet(g, at, 'Settler convoy', 12)
  const convoy = g.fleets.at(-1).id
  settlement.loadPod(g, id)
  settlement.loadPod(g, convoy)
  fleetOps.mergeStack(g, id, convoy)
  const resumed = reload(g)
  const ship = fleetOps.vessel(resumed, id)
  const f = resumed.factions[owner]
  assert.ok(!resumed.fleets.some(v => v.id === convoy))
  assert.equal(ship.pods, 2)
  const prepaid = [credits - 2 * 65, ore - 2 * 40]
  assert.deepEqual([f.credits, f.ore], prepaid)

  const worlds = resumed.systems[at].planets
  worlds[1].climate = 'Garden'
  settlement.settlePod(resumed, at, 1, owner, id)
  assert.deepEqual([worlds[1].owner, worlds[1].population, ship.pods], [owner, 12, 1])
  const rim = worlds.length - 1
  assert.throws(() => settlement.settlePod(resumed, at, rim, owner, id), /sealed/)
  assert.deepEqual([worlds[rim].owner, ship.pods], [-1, 1])
  assert.deepEqual([f.credits, f.ore], prepaid)
  settlement.settlePod(resumed, at, rim, owner, id, true)
  assert.deepEqual(worlds[rim].works, [{ kind: 'Habitat', owner }])
  assert.deepEqual([worlds[rim].owner, worlds[rim].population, ship.pods], [owner, 12, 0])
  assert.throws(() => settlement.settlePod(resumed, at, 2, owner, id, true), /loaded fleet/)
  assert.deepEqual([f.credits, f.ore], [prepaid[0] - 60, prepaid[1] - 40])
  reload(resumed)
})


test('a scientist can map a charted system and unlock belt and planetary mining for one realm', () => {
  const g = sandbox(), f = g.factions[0]
  const at = g.systems.findIndex(s => s.planets.every(p => p.owner < 0))
  const star = g.systems[at], belt = voyages.deposit(star, -3), planet = voyages.deposit(star, 0)
  const miner = voyages.launch(g, at, 'Mining')
  const scout = voyages.launch(g, at, 'Science')
  assert.equal(fleetOps.strength(g, fleetOps.vessel(g, miner)), 0)
  assert.throws(() => fleetOps.explore(g, scout), /scientist/i)
  advance(g, 1)
  assert.ok(star.surveyed.includes(0))
  assert.equal(voyages.scanned(star, 0), false)
  assert.equal(voyages.delight(f), 0)

  const scientist = f.leaders.findIndex(l => l.role === 'Scientist' && !l.active)
  fleetOps.assignCommand(g, scout, scientist)
  fleetOps.explore(g, scout)
  const reward = 8 + 3 * f.leaders[scientist].skill
  const before = f.science
  fleetOps.fleetTurn(g)
  assert.equal(f.science, before + reward)
  assert.ok(voyages.scanned(star, 0))
  assert.equal(voyages.scanned(star, 1), false)
  fleetOps.directOrder(g, scout, at)
  fleetOps.fleetTurn(g)
  assert.equal(f.science, before + reward)

  voyages.voyageTurn(g)
  assert.equal(voyages.stores(f)[belt.type], belt.amount)
  const resumed = reload(g)
  military.moveTo(resumed, miner, at, 0)
  const stock = voyages.stores(resumed.factions[0]).slice()
  stock[planet.type] += planet.amount
  advance(resumed, 1)
  assert.deepEqual(voyages.stores(resumed.factions[0]), stock)
  fleetOps.directOrder(resumed, miner, g.fleets[0].at)
  voyages.voyageTurn(resumed)
  assert.deepEqual(voyages.stores(resumed.factions[0]), stock)
})

test('Dowsing increases extraction and Caravans raises the price paid by trade partners', () => {
  const start = sandbox(), home = start.fleets[0].at
  const { type, amount } = voyages.deposit(start.systems[home], -3)
  voyages.launch(start, home, 'Mining')
  advance(start, 1)
  const seller = start.factions[0], credits = seller.credits
  assert.equal(voyages.stores(seller)[type], amount)
  assert.throws(() => voyages.sell(start, 0, type, 1), /trade partner/i)
  assert.equal(voyages.stores(seller)[type], amount)
  voyages.sell(start, 0, type)
  assert.equal(seller.credits, credits + 8)
  assert.equal(voyages.stores(seller)[type], amount - 1)

  const codex = arcana.change(seller)
  for (const branch of [0, 1]) {
    assert.equal(arcana.paths[branch].length, 16)
    assert.throws(() => arcana.study(start, 0, branch, 11), /linked discoveries/i)
    arcana.study(start, 0, branch, 5, true)
    arcana.study(start, 0, branch, 11)
  }
  codex.lore = codex.renown = arcana.price(11)
  const g = reload(start), [f, buyer] = g.factions
  arcana.cultureTurn(g)
  const opening = voyages.stores(f)[type]
  advance(g, 1)
  assert.equal(voyages.stores(f)[type], opening + amount + 1)
  treaty(g, 1, 'Trade')
  const sellerCredits = f.credits, buyerCredits = buyer.credits
  voyages.sell(g, 0, type, 1)
  assert.equal(f.credits, sellerCredits + 11)
  assert.equal(buyer.credits, buyerCredits - 11)
  assert.equal(voyages.stores(buyer)[type], 1)
  assert.equal(voyages.stores(f)[type], opening + amount)
  assert.throws(() => voyages.sell(g, 0, (type + 1) % voyages.luxuries.length))
  reload(g)
})

test('colony bonuses count distinct luxuries and adjust after annual consumption', () => {
  const g = sandbox(), f = g.factions[0], home = g.fleets[0].at
  const account = () => planetAccount(g, home, 0)
  const base = account()
  f.luxuries = [9, 1, 1, 0, 0, 0, 0, 0]
  assert.equal(voyages.delight(f), 3)
  assert.equal(account().credits, base.credits + 3)
  assert.equal(account().growth, base.growth + 1)
  advance(g, 11)
  assert.deepEqual(voyages.stores(f), [9, 1, 1, 0, 0, 0, 0, 0])
  advance(g, 1)
  assert.deepEqual(voyages.stores(f), [8, 0, 0, 0, 0, 0, 0, 0])
  assert.equal(voyages.delight(f), 1)
  const copy = reload(g)
  delete copy.factions[0].luxuries
  const empty = planetAccount(copy, home, 0)
  assert.equal(account().credits, empty.credits + 1)
  assert.equal(account().growth, empty.growth)
})

test('final web discoveries require both links and improve armour and colony ore after reload', () => {
  const g = sandbox(), home = g.fleets[0].at
  const book = arcana.change(g.factions[0])
  for (const branch of [0, 1]) {
    arcana.study(g, 0, branch, 9, true)
    assert.throws(() => arcana.study(g, 0, branch, 15), /linked discoveries/i)
    arcana.study(g, 0, branch, 5, true)
    arcana.study(g, 0, branch, 15)
  }
  book.lore = book.renown = arcana.price(15)
  const resumed = reload(g), f = resumed.factions[0]
  const armour = fleetOps.armour(f), ore = planetAccount(resumed, home, 0).ore
  arcana.cultureTurn(resumed)
  assert.equal(fleetOps.armour(f), armour + 20)
  assert.equal(planetAccount(resumed, home, 0).ore, ore + 2)
  reload(resumed)
})


test('foreign court journeys resume in both directions and repeat audiences keep one acquaintance', () => {
  let g = sandbox()
  const visitor = court.citizen(g, 0, 29)
  const [system, planet] = domains.capital(g, 1)
  const host = military.levy(g, system, planet).t.holder
  const credits = g.factions[0].credits
  assert.throws(() => voyages.embarkTour(g, 0, host, system, planet, 0, 8))
  voyages.embarkTour(g, 0, visitor, system, planet, 0, 8)
  assert.throws(() => voyages.embarkTour(g, 0, visitor, system, planet, 0, 8))
  assert.equal(g.factions[0].credits, credits - 34)
  const path = g.factions[0].visits.legs.slice()
  assert.ok(path.length > 1)
  advance(g, 1)
  g = reload(g)
  const f = g.factions[0]
  assert.equal(f.visits.at, path[0])
  assert.deepEqual(f.visits.legs, path.slice(1))
  assert.ok(!f.contacts?.includes(host))
  const renown = f.codex.renown
  for (let i = 1; i < path.length; i++) voyages.voyageTurn(g)
  assert.equal(f.visits.at, system)
  assert.equal(f.visits.returning, true)
  assert.equal(f.codex.renown, renown + 12)
  assert.deepEqual(f.contacts, [host])
  g = reload(g)
  const home = g.factions[0]
  assert.equal(home.visits.legs.at(-1), domains.capital(g, 0)[0])
  advance(g, home.visits.legs.length)
  assert.equal(home.visits, undefined)
  const lore = home.codex.lore
  voyages.embarkTour(g, 0, visitor, system, planet, 2, 8)
  for (let i = 0; i < path.length; i++) voyages.voyageTurn(g)
  assert.equal(home.codex.lore, lore + 20)
  assert.deepEqual(reload(g).factions[0].contacts, [host])
  home.contacts[0] = g.archive.people.length
  assert.throws(() => reload(g), /contact identity/)
})

test('three tournament disciplines share standings with guests, award the winner and retain twelve results', () => {
  const g = sandbox(), f = g.factions[0]
  const [system, planet] = domains.capital(g, 0)
  const player = court.citizen(g, 0, 24)
  treaty(g, 3, 'War')
  assert.throws(() => voyages.embarkTour(g, 0, player, system, planet, 1, 0, 3))
  for (let round = 0; round < 13; round++) {
    const contest = round % 3
    const before = g.factions.map(r => ({ wins: r.laurels ?? 0, renown: r.codex.renown }))
    voyages.embarkTour(g, 0, player, system, planet, 1, 0, contest)
    voyages.voyageTurn(g)
    const result = f.games[0]
    assert.equal(result.contest, contest)
    assert.equal(result.venue, g.systems[system].planets[planet].name)
    const ids = result.standings.map(row => row.person)
    assert.ok(ids.includes(player))
    assert.equal(new Set(ids).size, ids.length)
    assert.deepEqual(new Set(ids.map(k => g.archive.people[k].realm)), new Set([0, 1, 2]))
    assert.ok(result.standings.every((row, i, rows) => !i || rows[i - 1].points >= row.points))
    const winner = g.archive.people[ids[0]].realm
    for (const [id, realm] of g.factions.entries()) {
      assert.equal(realm.laurels ?? 0, before[id].wins + Number(id === winner))
      assert.equal(realm.codex.renown, before[id].renown + (id === winner ? 30 : 0))
    }
    advance(g, 1)
    assert.equal(f.visits, undefined)
  }
  const saved = reload(g).factions
  assert.deepEqual(saved[0].games.map(game => game.turn), Array.from({ length: 12 }, (_, i) => 12 - i))
  for (const id of [1, 2]) assert.deepEqual(saved[id].games, saved[0].games)
  assert.equal(saved[3].games, undefined)
  assert.equal(saved.reduce((n, r) => n + (r.laurels ?? 0), 0), 13)
  saved[0].games[0].standings[0].person = g.archive.people.length
  assert.throws(() => reload({ ...g, factions: saved }), /contestant/)
})

test('council appointments affect income, research, levies and fleet strength and follow an officer between seats', () => {
  const g = sandbox(), f = g.factions[0], ship = g.fleets[0]
  const capital = domains.capital(g, 0)
  ship.power = 100
  for (let seat = 0; seat < 4; seat++) domains.appointMinister(g, 0, seat, -1)
  const income = monthlyIncome(g), force = military.levy(g, ...capital).force, power = strength(g, ship)
  const officers = domains.vocations.map(role => f.leaders.find(l => l.role === role))
  for (const [seat, officer] of officers.entries()) domains.appointMinister(g, 0, seat, officer.person)
  const [credits, science, levy, admiral] = officers.map(l => Math.ceil(l.skill / 2))
  const staffed = monthlyIncome(g)
  assert.equal(staffed.credits - income.credits, credits)
  assert.equal(staffed.science - income.science, science)
  assert.equal(military.levy(g, ...capital).force - force, levy)
  assert.equal(strength(g, ship) - power, 3 * admiral)
  assert.throws(() => domains.appointMinister(g, 0, 0, g.factions[1].leaders[0].person))
  domains.appointMinister(g, 0, 1, officers[0].person)
  const saved = reload(g).factions[0]
  assert.equal(domains.bonus(saved, 0), 0)
  assert.equal(domains.minister(saved, 1).person, officers[0].person)
  assert.equal(domains.bonus(saved, 1), Math.ceil(officers[0].skill / 4))
})

test('duchies remit to the system lord before the crown takes its share, with no double charge',()=>{
 const g=sandbox(),[i,j]=domains.capital(g,0)
 const lord=court.citizen(g,0),duke=court.citizen(g,0)
 const world=g.systems[i].planets[j]
 world.population=100
 fealty.grantFief(g,0,i,-1,lord,50,30)
 fealty.grantFief(g,0,i,j,duke,40,40)
 const barony=g.archive.titles.find(t=>t.realm===0&&t.seat===i&&t.world===j)
 const march=domains.lordship(g,i,0)
 const before=g.factions[0].credits
 fealty.feudalTurn(g)
 assert.equal(barony.oath.coffers,6)
 assert.equal(march.oath.coffers,2)
 assert.equal(g.factions[0].credits,before-8)
 reload(g)
})
test('a directed realm controls its own peace despite AI defaults and a generated galaxy drops old wars',()=>{
 const g=sandbox(),[i,j]=domains.capital(g,1)
 g.observer=false
 g.factions[0].ai=true
 g.factions[1].ai=true
 fealty.declare(g,0,1,0,i,j)
 g.turn=60
 fealty.feudalTurn(g)
 assert.equal(g.treaties[0][1],'War')
 const h=new Timeline(g)
 const api=automation({system:i,planet:j,get game(){return h.value},edit(fn){
   const draft=structuredClone(h.value)
   fn(draft)
   h.edit(draft,'New galaxy')
   return true
 }},advance)
 try{
   const result=JSON.parse(api.run(scriptFromJSON(JSON.stringify([
  {"command":"generate","args":{"seed":12292026,"columns":8,"rows":6,"count":3}},
  {"command":"set_project","args":{"project":"Habitats"}},
  {"command":"set_budget","args":{"tax":20,"grants":0}},
  {"command":"forecast","args":{"faction":0,"steps":6}},
  {"command":"set_budget","args":{"grants":4}},
  {"command":"advance","args":{"steps":6}},
  {"command":"get_economy","args":{"faction":0}}
   ]))))
   assert.equal(result.turn,6)
   assert.equal(h.value.wars?.some(w=>w.start===60)??false,false)
   const restored=Timeline.read(h.save())
   restored.undo()
   assert.equal(restored.value.wars[0].cause,0)
 }finally{api.close()}
})

test('run until tests every month, honors the calendar, records events and rewinds as one step', () => {
  const { deadline, interval, target } = chronometer
  const g = sandbox()
  assert.equal(deadline(11, 2401, 1), 1)
  assert.equal(deadline(0, 2500, 1), 1200)
  for (const [y, m] of [
    [2400, 0],
    [2400, 1],
    [2400, 13],
    [2500, 2],
  ])
    assert.throws(() => deadline(0, y, m))
  assert.throws(() => target(g, -1, 1))
  assert.throws(() => target(g, 0, 1201))
  const id = 0
  const before = Number(watches.observed(g, id, 2).split(' ')[1])
  decrees.schedule(g, id, 5, 3, 500)
  const original = structuredClone(g)
  const goal = target(g, id, 120, 2, before + 100)
  const history = new Timeline(original)
  assert.equal(interval(g, 3, goal).reason, '')
  history.edit(structuredClone(g), '', true)
  const stop = interval(g, 12, goal)
  history.edit(structuredClone(g), '', true)
  history.commit()
  assert.equal(stop.advanced, 2)
  assert.match(stop.reason, /Population/)
  assert.ok(stop.events.some(line => line.startsWith('T5 · ')))
  const reference = structuredClone(original)
  advance(reference, 5)
  assert.deepEqual(reference, g)
  const saved = Timeline.read(history.save())
  saved.undo()
  assert.deepEqual(saved.value, original)
  saved.redo()
  assert.deepEqual(saved.value, reference)
  const limit = target(g, 0, 7, 1, -1e9)
  assert.match(interval(g, 20, limit).reason, /Time limit reached/)
  assert.equal(g.turn, 12)
  assert.equal(interval(g, 8, undefined, 0).advanced, 1)
  assert.match(interval(g, 4, target(g, 0, 2)).reason, /Reached/)
  assert.equal(g.turn, 15)
})

test('a century runs in order, forwards the rolling log, and round-trips through a full save', () => {
  const g = generate(118, 6, 6, 2)
  const plan = chronometer.target(g, 0, 1200)
  const result = chronometer.interval(g, 1200, plan)
  assert.equal(result.advanced, 1200)
  assert.match(result.reason, /2500/)
  assert.ok(result.events.length > 100)
  assert.deepEqual(result.events.slice(-100), g.log.slice().reverse())
  reload(g)
})

test('decrees validate, sort and cancel, then grant exactly once before settlement', () => {
  const g = reload(sandbox())
  g.factions[1].autonomy = 5
  decrees.schedule(g, 1, 3, 0, 50)
  decrees.schedule(g, 1, 2, 1, 40)
  decrees.schedule(g, 1, 3, 0, 80)
  assert.deepEqual(
    g.factions[1].decrees.map(d => d.amount),
    [40, 50, 80],
  )
  decrees.cancel(g, 1, 1)
  for (const [turn, kind, amount] of [
    [0, 0, 2],
    [1, 4, 0],
    [1, 7, 1],
    [1201, 1, 20],
  ])
    assert.throws(() => decrees.schedule(g, 1, turn, kind, amount))
  const trial = reload(g)
  for (const change of [
    { autonomy: 64 },
    { autonomy: -1 },
    { decrees: [{ turn: 0, kind: 0, amount: 300 }] },
  ]) {
    const invalid = structuredClone(g)
    Object.assign(invalid.factions[1], change)
    assert.throws(() => readGalaxy(JSON.stringify(invalid)))
  }
  delete trial.factions[1].decrees
  for (const month of [1, 2, 3, 4]) {
    advance(g, 1)
    advance(trial, 1)
    assert.equal(g.factions[1].ore - trial.factions[1].ore, month >= 2 ? 40 : 0)
    assert.equal(g.factions[1].credits - trial.factions[1].credits, month >= 3 ? 80 : 0)
  }
  assert.equal(g.factions[1].decrees?.length ?? 0, 0)
  reload(g)
})

test('WaterfallScript schedules a conditional experiment in one reversible JSON submission', () => {
  const h = new Timeline(sandbox())
  const api = automation(
    {
      system: 0,
      planet: 0,
      get game() {
        return h.value
      },
      edit(fn) {
        const draft = structuredClone(h.value)
        fn(draft)
        h.edit(draft, 'Experiment')
        return true
      },
    },
    advance,
  )
  try {
    const run = rows =>
      api.run(scriptFromJSON(JSON.stringify(rows.map(([command, args]) => ({ command, args })))))
    const grant = ['schedule_decree', { faction: 0, after: 3, kind: 'Treasury grant', amount: 130 }]
    const before = h.save()
    assert.throws(() =>
      run([
        grant,
        ['advance', { steps: 11 }],
        ['advance_until', { faction: 0, steps: 2, signal: 'War begins' }],
      ]),
    )
    assert.equal(h.save(), before)
    const result = JSON.parse(
      run([
        ['set_autonomy', { faction: 0, mask: 12 }],
        grant,
        ['advance_until', { faction: 0, signal: 'Treasury below', threshold: 1e6 }],
      ]),
    )
    assert.equal(result.advanced, 1)
    const info = JSON.parse(api.run('get_experiment({faction:0})'))
    assert.equal(info.mask, 12)
    assert.equal(info.decrees[0].kind, 'Treasury grant')
    assert.equal(info.conditions.length, watches.signals.length)
    api.run('cancel_decree({faction:0,index:0})')
    assert.equal(h.value.factions[0].decrees.length, 0)
    h.undo()
    assert.equal(h.value.factions[0].decrees.length, 1)
    h.undo()
    assert.equal(h.value.turn, 0)
    assert.equal(h.value.factions[0].autonomy, undefined)
  } finally {
    api.close()
  }
})

test('empire templates change only the chosen design and never smuggle in balances, fleets or titles', () => {
  const g = sandbox()
  const original = structuredClone(g)
  const p = patterns.capture(g, 0)
  assert.deepEqual(g, original)
  for (const bad of [
    { ...p, credits: 1000 },
    { ...p, tech: { ...p.tech, Weapons: 100 } },
    { ...p, version: 2 },
  ]) {
    assert.throws(() => patterns.apply(g, 1, bad))
    assert.deepEqual(g, original)
  }
  patterns.apply(g, 1, JSON.stringify({ ...p, name: 'Orbital Wardens' }))
  assert.equal(g.factions[1].name, 'Orbital Wardens')
  assert.equal(g.factions[1].credits, original.factions[1].credits)
  assert.deepEqual(g.factions[0], original.factions[0])
  assert.deepEqual(g.fleets, original.fleets)
  assert.deepEqual(g.archive?.titles, original.archive?.titles)
  reload(g)
})

test('a founding family invests a neighboring ruler with legitimate heirs and triggers a succession watch', () => {
  const g = sandbox()
  court.ensureFamilies(g)
  const draft = houses.startingHouse(1, g.archive)
  const ruler = watches.watch(g, 1, watches.signals.indexOf('Ruler succession'), 0)
  const original = structuredClone(g)
  assert.throws(() => houses.foundHouse(g, 1, { ...draft, ruler: { ...draft.ruler, age: 19 } }))
  assert.deepEqual(g, original)
  const first = houses.foundHouse(g, 1, draft)
  assert.ok(ruler(g))
  assert.equal(g.player, original.player)
  assert.equal(g.archive.people.length, first + 4)
  assert.deepEqual(g.archive.people[first + 2].parents, [first, first + 1])
  assert.equal(g.archive.people[first].house, draft.house)
  reload(g)
})

test('plan a connected frontier without spending, then pay for exactly those colonies and allocate population', () => {
  const g = sandbox()
  const plan = { count: 2, shape: 'compact', sealed: true }
  const before = structuredClone(g)
  const report = frontiers.previewFrontier(g, 0, plan)
  assert.deepEqual(g, before)
  assert.equal(report.issue, '')
  assert.equal(report.sites.length, 2)
  const check = watches.watch(g, 0, watches.signals.indexOf('Colony gained or lost'), 0)
  frontiers.settleFrontier(g, 0, plan)
  assert.ok(check(g))
  for (const { system, planet } of report.sites) assert.equal(g.systems[system].planets[planet].owner, 0)
  assert.equal(g.factions[0].credits, before.factions[0].credits - report.credits)
  assert.equal(g.factions[0].ore, before.factions[0].ore - report.ore)
  assert.deepEqual(peoples.allocatePopulation(13, [1, 1, 1]), [5, 4, 4])
  assert.deepEqual(peoples.allocatePopulation(1700, [99, 1]), [1000, 700])
  assert.deepEqual(peoples.allocatePopulation(7, [0, 0]), [4, 3])
  reload(g)
})

test('treaty design keeps independent courts intact and restricted councils obey the permissions', () => {
  const g = sandbox()
  const changes = [
    { other: 0, status: 'Trade' },
    { other: 2, status: 'War' },
  ]
  const original = structuredClone(g)
  const preview = neighbors.pactIncome(g, 1, changes)
  assert.deepEqual(g, original)
  const war = watches.watch(g, 1, watches.signals.indexOf('War begins'), 0)
  neighbors.setNeighbors(g, 1, changes)
  assert.ok(war(g))
  assert.equal(g.treaties[2][1], 'War')
  assert.equal(g.treaties[0][2], original.treaties[0][2])
  assert.equal(monthlyIncome(g, 1).trade, preview.after)
  assert.equal(g.player, original.player)
  const realm = g.factions[1]
  realm.autonomy = 0
  realm.ai = true
  const before = structuredClone(g)
  assert.deepEqual(council.previewCouncil(g, 1), [])
  council.aiTurn(g)
  assert.deepEqual(g, before)
  reload(g)
})

test('the event stream retains more than a save log of simultaneous decrees from different realms', () => {
  const g = sandbox()
  for (let i = 0; i < 4; i++) for (let n = 0; n < 32; n++) decrees.schedule(g, i, 1, 1, n + 1)
  const { events } = chronometer.interval(g, 1)
  assert.equal(events.filter(line => line.includes('Decree · Realm')).length, 128)
  assert.equal(g.log.length, 100)
  assert.deepEqual(events.slice(-100).reverse(), g.log)
  assert.deepEqual(
    g.factions.map(f => f.decrees.length),
    [0, 0, 0, 0],
  )
  reload(g)
})

test('governing six parts of a foreign realm in one batch preserves the player and one undo restores everything', () => {
  const root = sandbox()
  const id = 1
  const [system, planet] = root.factions[id].capital
  const h = new Timeline(root)
  const events = []
  const script = automation(
    {
      system,
      planet,
      get game() {
        return h.value
      },
      edit(action, title, batch) {
        const draft = structuredClone(h.value)
        action(draft)
        h.edit(draft, title ?? 'Govern')
        events.push(...(batch ?? []))
        return true
      },
    },
    advance,
  )
  try {
    const run = calls =>
      script.run(
        scriptFromJSON(
          JSON.stringify(calls.map(([command, args]) => ({ command, args: { faction: id, ...args } }))),
        ),
      )
    const orders = [
      ['seat_council', { priority: 'Science' }],
      ['distribute_fiefs', { tax: 20, levy: 30 }],
      [
        'adopt_faith',
        { name: 'Dawn Chorus', office: 'High Cantor', doctrine: 'Inquiry', adoption: 'Capital only' },
      ],
      ['learn_path', { branch: 'magic', node: 9, grant: true }],
      ['launch_armada', { system, planet, wings: 1, ships: 2, science: 1, miners: 1, orders: 'hold' }],
      ['queue_works', { project: 'Market', second: 'Habitat' }],
    ]
    const before = h.save()
    assert.throws(() => run([...orders, ['learn_path', { branch: 'magic', node: 9 }]]))
    assert.equal(h.save(), before)
    assert.equal(events.length, 0)
    run(orders)
    const g = h.value
    assert.equal(g.player, root.player)
    assert.equal(g.fleets.length, root.fleets.length + 3)
    assert.equal(g.archive.faiths.at(-1).name, 'Dawn Chorus')
    assert.ok(g.factions[id].codex.magic.includes(9))
    assert.deepEqual(
      g.systems[system].planets[planet].construction.map(job => job.kind),
      ['Market', 'Habitat'],
    )
    assert.ok(g.archive.titles.some(t => t.realm === id && t.world === planet && t.oath?.tax === 20))
    assert.ok(events.some(s => s.includes('Dawn Chorus')))
    const reloaded = Timeline.read(h.save())
    reloaded.undo()
    assert.deepEqual(reloaded.value, root)
    reloaded.redo()
    assert.deepEqual(reloaded.value, g)
  } finally {
    script.close()
  }
})

test('Cabinet weighs a chosen house, swaps ministers and seats them in one realm', () => {
  const g = sandbox()
  const f = g.factions[1]
  const reserve = f.leaders[3].person
  const house = g.archive.people[reserve].house
  const before = structuredClone(g)
  const plan = cabinet.draftCouncil(g, 1, 'Balanced', house)
  assert.equal(plan[0], reserve)
  assert.equal(new Set(plan).size, 4)
  assert.ok(plan.every(id => id >= 0))
  const swap = cabinet.changeSeat(plan, 0, plan[2])
  assert.deepEqual(swap, [plan[2], plan[1], reserve, plan[3]])
  assert.deepEqual(g, before)
  cabinet.seatCouncil(g, 1, swap)
  assert.deepEqual(reload(g).factions[1].ministers, swap)
  assert.deepEqual(f.leaders, before.factions[1].leaders)
  assert.deepEqual(g.factions[0], before.factions[0])
  assert.equal(g.player, before.player)
})

test('Cabinet prioritizes a scarce leader and rejects duplicate or foreign appointments before writing', () => {
  const g = sandbox()
  const f = g.factions[0]
  f.leaders = f.leaders.slice(0, 1)
  const id = f.leaders[0].person
  assert.deepEqual(cabinet.draftCouncil(g, 0), [id, -1, -1, -1])
  const science = cabinet.draftCouncil(g, 0, 'Science')
  assert.deepEqual(science, [-1, id, -1, -1])
  const before = structuredClone(g)
  assert.throws(() => cabinet.seatCouncil(g, 0, [-1, id, id, -1]))
  assert.throws(() => cabinet.seatCouncil(g, 0, [-1, id, -1, g.factions[1].leaders[0].person]))
  assert.deepEqual(g, before)
  cabinet.seatCouncil(g, 0, science)
  advance(g, 1)
  advance(before, 1)
  assert.equal(f.science, before.factions[0].science + 1)
})

test('estate drafts rotate the court without changing land and revisions preserve sibling oaths', () => {
  const g = sandbox()
  const [seat, world] = g.factions[0].capital
  const planets = g.systems[seat].planets
  Object.assign(planets[1], { owner: 0, population: 32 })
  planets[world].population = 100
  const before = structuredClone(g)
  const plan = { estate: '', person: -1, tax: 40, levy: 40 }
  const preview = baronies.previewEstates(g, 0, plan)
  assert.deepEqual(g, before)
  assert.equal(preview.changes, 2)
  assert.equal(new Set(preview.grants.map(v => v.holder)).size, 2)
  assert.equal(preview.currentCost, 0)
  assert.equal(preview.proposedCost, 9)
  baronies.signEstates(g, 0, plan)
  const saved = reload(g)
  const signed = baronies.previewEstates(saved, 0, plan)
  assert.equal(signed.changes, 0)
  assert.equal(signed.currentCost, preview.proposedCost)
  assert.equal(signed.currentLevy, preview.proposedLevy)
  const sibling = saved.archive.titles.find(t => t.seat === seat && t.world === 1)
  const copy = structuredClone(sibling)
  const revision = { ...plan, estate: seat + '/' + world, person: -2, tax: 100 }
  baronies.signEstates(saved, 0, revision)
  assert.equal(baronies.previewEstates(saved, 0, plan).currentCost, 3)
  assert.deepEqual(
    saved.archive.titles.find(t => t.seat === seat && t.world === 1),
    copy,
  )
  reload(saved)
})

test('estate forecasts include the senior lord and expose refusal after a year of high demands', () => {
  const g = sandbox()
  const [seat, world] = g.factions[0].capital
  g.systems[seat].planets[world].population = 100
  const march = g.archive.titles.find(t => t.realm === 0 && t.seat === seat && t.world === -1)
  march.holder = g.factions[0].leaders[1].person
  march.reigns.push({ turn: g.turn, person: march.holder })
  march.oath = { tax: 50, levy: 30, loyalty: 70, coffers: 0 }
  const plan = { estate: seat + '/' + world, person: g.factions[0].leaders[2].person, tax: 80, levy: 100 }
  const preview = baronies.previewEstates(g, 0, plan)
  assert.equal(preview.currentCost, 5)
  assert.equal(preview.proposedCost, 6)
  assert.equal(preview.refusals, 1)
  assert.throws(() => baronies.signEstates(g, 0, { ...plan, person: g.factions[1].leaders[0].person }))
  baronies.signEstates(g, 0, plan)
  advance(g, 12)
  const signed = baronies.previewEstates(reload(g), 0, plan)
  assert.equal(signed.grants[0].loyalty, preview.grants[0].year)
  assert.equal(signed.currentLevy, 0)
  assert.equal(signed.grants[0].before.issue, 'Lord refuses service')
})

test('a new state faith can stop at the capital, leaving the frontier and the old church intact', () => {
  const g = sandbox()
  const [capital, frontier, shrine] = g.systems.find(s => s.planets[0].owner === 0).planets
  for (const p of [frontier, shrine]) {
    p.owner = 0
    p.population = 8
  }
  shrine.faith = 3
  const original = structuredClone(g)
  const order = { name: 'Lantern Abbey', office: 'Keeper of the Flame', doctrine: 'Inquiry' }
  const plan = creed.preview(g, 0, order, 'Capital only')
  assert.deepEqual(g, original)
  assert.equal(plan.aligned, 1)
  assert.equal(plan.converted, 1)
  assert.equal(plan.after.science - plan.before.science, 2)
  assert.equal(plan.after.credits - plan.before.credits, -4)
  creed.adopt(g, 0, order, 'Capital only')
  assert.equal(g.archive.states[0], original.archive.faiths.length)
  assert.deepEqual(g.archive.faiths.at(-1), { ...order, head: -1 })
  assert.deepEqual(g.archive.faiths.slice(0, -1), original.archive.faiths)
  assert.deepEqual(g.archive.people, original.archive.people)
  assert.equal(capital.faith, undefined)
  assert.equal(frontier.faith, 0)
  assert.equal(shrine.faith, 3)
  const applied = reload(g)
  assert.throws(() => creed.adopt(g, 0, order, 'All worlds'), /already exists/)
  assert.deepEqual(g, applied)
  advance(applied, 1)
  advance(original, 1)
  assert.equal(applied.factions[0].science - original.factions[0].science, 2)
  assert.equal(applied.factions[0].credits - original.factions[0].credits, -4)
})

test('a shared martial faith only rewards aligned colonies with a home garrison', () => {
  const g = sandbox()
  const [capital, shrine] = g.systems.find(s => s.planets[0].owner === 2).planets
  shrine.owner = 2
  shrine.population = 8
  shrine.faith = 3
  shrine.troops[2] = 7
  capital.troops[1] = 4
  const original = structuredClone(g)
  const plan = creed.preview(g, 2, 1, 'Keep local exceptions')
  assert.deepEqual(plan.peers, [g.factions[1].name])
  assert.equal(plan.aligned, 1)
  assert.equal(plan.eligible, 0)
  assert.equal(plan.after.science - plan.before.science, -2)
  assert.equal(plan.after.credits, plan.before.credits)
  const all = creed.preview(g, 2, 1, 'All worlds')
  assert.equal(all.eligible, 1)
  assert.equal(all.after.credits - all.before.credits, 2)
  creed.adopt(g, 2, 1, 'All worlds')
  assert.equal(shrine.faith, undefined)
  assert.deepEqual(g.archive.states, [0, 1, 1, 3])
  assert.deepEqual(g.archive.faiths, original.archive.faiths)
  assert.deepEqual(g.archive.people, original.archive.people)
  assert.equal(g.player, original.player)
  reload(g)
})

test('Grimoires counts shared prerequisites once and pays for the remaining web in one edit', () => {
  const g = sandbox()
  const f = g.factions[1]
  delete f.codex
  const before = structuredClone(g)
  const web = grimoires.plan(f, 0, 9)
  assert.deepEqual(web, { order: [0, 1, 4, 2, 5, 7, 3, 6, 8, 9], cost: 228 })
  assert.throws(() => grimoires.learnPath(g, 1, 0, 9, 'realm'), /213 more lore/)
  assert.deepEqual(g, before)
  grimoires.learnPath(g, 1, 0, 0, 'realm')
  assert.equal(f.codex.lore, 3)
  f.codex.study = 1
  f.codex.custom = 0
  f.codex.lore = 216
  grimoires.learnPath(g, 1, 0, 9, 'realm')
  assert.deepEqual(f.codex.magic, web.order)
  assert.equal(f.codex.lore, 0)
  assert.equal(f.codex.study, -1)
  assert.equal(f.codex.custom, 0)
  assert.deepEqual(g.factions[0], before.factions[0])
  const resumed = reload(g)
  assert.deepEqual(grimoires.plan(resumed.factions[1], 0, 9), { order: [], cost: 0 })
  advance(resumed, 1)
  assert.deepEqual(resumed.factions[1].codex.traditions, [0])
  reload(resumed)
})

test('A free tradition path respects the realm’s tree and existing direct grants', () => {
  const g = sandbox()
  const f = g.factions[0]
  grimoires.learnPath(g, 0, 1, 0, 'grant')
  const c = f.codex
  c.web = false
  c.traditions = [7]
  c.custom = 9
  const before = structuredClone(c)
  assert.deepEqual(grimoires.plan(f, 1, 15), { order: [9, 15], cost: 72 })
  grimoires.learnPath(g, 0, 1, 15, 'grant')
  assert.deepEqual(c, { ...before, traditions: [7, 9, 15], custom: -1 })
  const saved = structuredClone(g)
  assert.throws(() => grimoires.learnPath(g, 0, 1, 15, 'grant'), /Already learned/)
  assert.deepEqual(g, saved)
  reload(g)
})

test('a foreign armada keeps existing commands and pays the previewed upkeep after reload', () => {
  const g = sandbox()
  g.observer = false
  const id = 1
  const f = g.factions[id]
  const [system, planet] = f.capital
  const plan = { system, planet, wings: 2, ships: 4, science: 3, miners: 2, orders: 'survey' }
  armada.launchArmada(g, id, { ...plan, wings: 0, science: 1, miners: 0, orders: 'hold' })
  const reserved = f.leaders.find(l => l.command !== undefined)
  const previous = reserved.command
  const first = g.fleets.length
  const saved = structuredClone(g)
  const quote = armada.previewArmada(g, id, plan)
  assert.deepEqual(g, saved)
  assert.equal(quote.count, 13)
  assert.equal(quote.generals, 1)
  assert.equal(quote.scientists, 1)
  armada.launchArmada(g, id, plan)
  assert.equal(g.player, saved.player)
  assert.equal(g.observer, false)
  assert.equal(reserved.command, previous)
  assert.equal(f.credits, saved.factions[id].credits)
  assert.equal(f.ore, saved.factions[id].ore)
  const ships = g.fleets.slice(first)
  assert.equal(ships.length, 7)
  assert.ok(ships.every(v => v.owner === id && v.at === system && v.site === (v.mining ? -3 : planet)))
  assert.deepEqual(
    ships.slice(0, 2).map(v => v.power),
    [32, 32],
  )
  assert.equal(ships.filter(v => v.science && v.explore).length, 1)
  assert.equal(ships.filter(v => v.mining).length, 2)
  const resumed = reload(g)
  advance(resumed, 1)
  assert.equal(resumed.factions[id].credits, f.credits + quote.after.credits)
  assert.equal(resumed.factions[id].ore, f.ore + quote.after.ore)
  assert.equal(
    resumed.factions[id].luxuries.reduce((sum, n) => sum + n, 0),
    quote.yield,
  )
  reload(resumed)
})

test('armada forecasts respect per-wing rounding and reject a whole invalid batch before launch', () => {
  const g = sandbox()
  const [system, planet] = g.factions[1].capital
  const plan = { system, planet, wings: 1, ships: 3, science: 0, miners: 0, orders: 'vacant' }
  const together = armada.previewArmada(g, 1, plan)
  const split = armada.previewArmada(g, 1, { ...plan, wings: 3, ships: 1 })
  assert.equal(together.count, split.count)
  assert.ok(together.after.fleetOre < split.after.fleetOre)
  const saved = structuredClone(g)
  assert.throws(() => armada.launchArmada(g, 0, plan), /colony/)
  assert.throws(() => armada.launchArmada(g, 1, { ...plan, miners: 512 }), /slots/)
  assert.throws(() => armada.launchArmada(g, 1, { ...plan, ships: 1250 }), /warships/)
  assert.deepEqual(g, saved)
  g.nextFleet = Number.MAX_SAFE_INTEGER - 2
  assert.throws(() => armada.launchArmada(g, 1, { ...plan, science: 1 }), /IDs/)
  assert.equal(g.fleets.length, saved.fleets.length)
  assert.equal(g.nextFleet, Number.MAX_SAFE_INTEGER - 2)
})

test('public works charge the selected realm once and preserve each local queue', () => {
  const g = sandbox()
  const { at, owner } = g.fleets.find(f => f.owner !== g.player)
  const [home, outpost] = g.systems[at].planets
  Object.assign(outpost, { owner, size: 1, population: 12 })
  publicworks.queueWorks(g, owner, ['Market'], [at, 0])
  assert.equal(outpost.construction, undefined)
  const order = ['Market', 'Mine', 'Laboratory']
  const before = structuredClone(g)
  const plan = publicworks.previewWorks(g, owner, order)
  assert.deepEqual(g, before)
  assert.deepEqual([plan.credits, plan.ore, plan.upkeep, plan.revenue, plan.minerals], [78, 46, 3, 7, 6])
  assert.deepEqual(
    plan.sites.map(s => s.jobs.map(j => j.finish)),
    [[5], [3]],
  )
  publicworks.queueWorks(g, owner, order)
  assert.deepEqual(
    home.construction.map(w => w.kind),
    ['Market', 'Mine'],
  )
  assert.deepEqual(
    outpost.construction.map(w => w.kind),
    ['Market'],
  )
  assert.equal(g.factions[owner].credits, before.factions[owner].credits - plan.credits)
  assert.equal(g.factions[owner].ore, before.factions[owner].ore - plan.ore)
  assert.deepEqual(g.factions[g.player], before.factions[g.player])
  assert.throws(() => publicworks.queueWorks(g, owner, order), /No new work/)
  advance(g, plan.finish)
  const finished = reload(g).systems[at].planets
  assert.deepEqual(
    finished[0].works.map(w => w.kind),
    ['Market', 'Mine'],
  )
  assert.deepEqual(
    finished[1].works.map(w => w.kind),
    ['Market'],
  )
})

test('public works open sites only after clearance and round accelerated jobs separately', () => {
  const g = sandbox()
  const { at, owner } = g.fleets[0]
  const f = g.factions[owner]
  f.codex.magic.push(10)
  const order = ['Market', 'Fortress', 'Habitat', 'Clear land', 'Mine']
  const plan = publicworks.previewWorks(g, owner, order)
  assert.deepEqual(
    plan.sites[0].jobs.map(job => job.finish),
    [2, 5, 7, 8],
  )
  assert.deepEqual([plan.defence, plan.housing, plan.habitats], [18, 10, 1])
  publicworks.queueWorks(g, owner, order)
  const resumed = reload(g)
  advance(resumed, plan.finish - 1)
  assert.equal(publicworks.previewWorks(resumed, owner, ['Mine', 'Clear land']).jobs, 0)
  advance(resumed, 1)
  publicworks.queueWorks(resumed, owner, ['Mine'], [at, 0])
  assert.deepEqual(resumed.systems[at].planets[0].construction, [{ kind: 'Mine', remaining: 2 }])
  resumed.factions[owner].ore = -1e9
  const unchanged = structuredClone(resumed)
  assert.throws(() => publicworks.queueWorks(resumed, owner, ['Clear land']), /debt limit/)
  assert.deepEqual(resumed, unchanged)
})
