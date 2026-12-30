import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

// Exercise the simulation without mounting a desktop or starting a browser.
const { outputFiles } = await build({
  stdin: {
    contents: `
      export * as perspective from '@4xsimulator/sdk/perspective'
      export * as privileges from '@4xsimulator/sdk/privileges'
      export * as diet from '@4xsimulator/sdk/diet'
      export * as voyages from '@4xsimulator/sdk/airships'
      export * as caravans from '@4xsimulator/sdk/caravans'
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
  court, military, arcana, grades,habitability, supplyPlans,
  perspective, diet, privileges, voyages, caravans, fleetOps, improve, liveable, MapCamera,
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
    assert.equal(finance.market(g,key).ask,key==="Energy"?10:opening+6)
    quotes[labor.commodities.indexOf(key)]=6
    assert.deepEqual(labor.commodities.map(k=>finance.market(g,k).orders),quotes)
    g.player=1
    assert.equal(finance.market(g,key).orders,6)
    g.player=0
    finance.dealGoods(g,key,'Sell',6)
    assert.equal(f.credits,key==="Energy"?original:original-12)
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
 const before=monthlyIncome(g)
 improve(g,home,slot,'Habitat')
 improve(g,home,slot,'Mine')
 improve(g,home,undefined,'Observatory')
 const after=monthlyIncome(g)
 assert.equal(after.credits,before.credits-11)
 assert.equal(after.ore,before.ore+6)
 assert.equal(after.science,before.science+8)
 assert.throws(()=>improve(g,home,slot,'Mine'))
 assert.throws(()=>improve(g,home,undefined,'Mine'))
 colonize(g,home,slot)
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
      assert.equal(q.credits-original.credits,good==='Energy'?0:side==='Buy'?-8:2)
      const before=f.credits
      finance.dealGoods(g,good,side,2)
      finance.dealGoods(baseline,good,side,2)
      assert.equal(f.credits,before+q.credits)
      assert.match(finance.journal(f.finance)[0].memo,good==='Energy'?/energy/:/port/)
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

test('orbit keeps a raised target fixed, including edge-on pan and cursor zoom',()=>{
 const camera=new MapCamera()
 camera.resize(1330,900)
 const star={x:.45,y:.6,z:.7}
 camera.focus(star)
 const center=camera.project(star)
 for(const tilt of [Math.PI/2,Math.PI,1.5*Math.PI,2*Math.PI,-Math.PI/2,0]){
   camera.rotate(.8,tilt-camera.tilt)
   const next=camera.project(star)
   assert.ok(Math.hypot(next.x-center.x,next.y-center.y)<1e-6)
   const target={x:center.x+30,y:center.y-25}
   camera.grab(center,target,star)
   camera.magnify(1.4,target,star)
   const moved=camera.project(star)
   assert.ok(Math.hypot(moved.x-target.x,moved.y-target.y)<1e-6)
   camera.focus(star)
 }
})

test('ministers must be local adults and their posts stop contributing on voyages, dismissal or death', () => {
  const g = sandbox(), f = g.factions[0]
  const cabinet = f.leaders.filter(l => !l.active).slice(0, 4).map(l => l.person)
  const before = privileges.privileges(g, 0), guns = fleetOps.firepower(f)
  const minor = court.citizen(g, 0, 17)
  assert.throws(() => diet.appoint(g, 0, 0, minor))
  assert.throws(() => diet.appoint(g, 0, 0, diet.ruler(g, 1)))
  for (const [slot,id] of cabinet.entries()) diet.appoint(g, 0, slot, id)
  assert.throws(() => diet.appoint(g, 0, 1, cabinet[0]))
  assert.deepEqual(f.ministers, cabinet)
  const staffed = privileges.privileges(g, 0)
  for (const key of ['commerce', 'science', 'ore']) assert.equal(staffed[key], before[key] + 2)
  assert.equal(fleetOps.firepower(f), guns + 10)
  voyages.buildPacket(g, 0, 'Queen of Dawn')
  voyages.depart(g, 0, 1, cabinet[1])
  assert.equal(fleetOps.firepower(f), guns)
  reload(g)
  voyages.recall(g, 0)
  assert.equal(fleetOps.firepower(f), guns + 10)
  diet.appoint(g, 0, 1, -1)
  assert.equal(fleetOps.firepower(f), guns)
  assert.deepEqual(g.archive.people[cabinet[1]].memories.map(m => m.change), [-24, 20])
  f.nominee = cabinet[0]
  court.death(g, cabinet[0])
  assert.equal(f.ministers[0], -1)
  assert.equal(f.nominee, undefined)
  assert.equal(privileges.privileges(g, 0).commerce, before.commerce)
  reload(g)
})

test('banquet choices change directed opinions, cost mana and respect the three-month interval', () => {
  const g = sandbox(), f = g.factions[0], lord = diet.ruler(g, 0)
  const guest = court.citizen(g, 0), rival = court.citizen(g, 0)
  diet.appoint(g, 0, 0, rival)
  const regard = (who, of = lord) => diet.opinion(g, who, of).value
  const start = regard(guest), other = regard(rival), reverse = regard(lord, guest)
  const balance = f.credits
  diet.feast(g, 0, guest, 0)
  assert.equal(f.credits, balance - 12)
  assert.equal(regard(guest), start + 24)
  assert.equal(regard(rival), other - 8)
  assert.equal(regard(lord, guest), reverse)
  advance(g, 2)
  const blocked = structuredClone(g)
  assert.throws(() => diet.feast(g, 0, guest, 1))
  assert.deepEqual(g, blocked)
  advance(g, 1)
  diet.feast(g, 0, guest, 1)
  assert.equal(regard(guest), start + 34)
  assert.equal(regard(lord, guest), reverse + 10)
  advance(g, 3)
  diet.feast(g, 0, guest, 2)
  assert.equal(regard(guest), start + 6)
  assert.equal(regard(rival), other + 2)
  for (let i = 1; i <= 17; i++) diet.remember(g, guest, lord, -10, 'Insult ' + i)
  const history = reload(g).archive.people[guest].memories
  assert.equal(history.length, 16)
  assert.equal(history[0].reason, 'Insult 17')
  assert.equal(history.at(-1).reason, 'Insult 2')
  assert.equal(regard(guest), -100)
  assert.equal(diet.opinion(g, guest, lord).bond, 'Rival')
})

test('electors can be persuaded to choose a minister outside the ruling house', () => {
  for (const form of ['Elective monarchy', 'Imperial Diet']) {
    const g = sandbox(), f = g.factions[0], title = privileges.seat(g, 0)
    court.rule(g, 0, form)
    const outsider = court.citizen(g, 0, 32, 'Rose')
    diet.appoint(g, 0, 0, outsider)
    f.nominee = outsider
    for (const person of g.archive.people) if (person.realm === 0) person.element = 0
    const split = diet.election(g, title)
    assert.equal(split.popular, false)
    assert.ok(!split.totals.some(c => c.id === title.holder))
    assert.notEqual(split.winner, outsider)
    for (const { k } of split.ballots) diet.remember(g, k, outsider, 80, 'Rescued at sea')
    const saved = structuredClone(g)
    const vote = diet.election(g, title)
    assert.deepEqual(g, saved)
    assert.ok(vote.ballots.length > 1 && vote.ballots.every(b => b.weight === 1 && b.top.support === 12))
    assert.deepEqual(vote.totals[0], { id: outsider, votes: vote.ballots.length })
    court.succession(g, title)
    assert.equal(title.holder, outsider)
    assert.deepEqual(title.reigns.at(-1), { person: outsider, turn: g.turn })
    reload(g)
  }
})

test('opposed elements respond to trade and appointments while consent counts each worker once', () => {
  const {g, f, p} = polityFixture()
  const envoy = f.leaders[1].person
  g.archive.people[envoy].element = 6
  const blocs = () => diet.factions(g, 0)
  const support = () => blocs().slice(6).map(b => b.approval)
  assert.deepEqual(support(), [35, 65])
  f.blend = [0, 0, 0, 0, 0, 0, 2, 0]
  assert.deepEqual(support(), [65, 35])
  treaty(g, 1, 'Trade')
  assert.deepEqual(support(), [95, 5])
  diet.appoint(g, 0, 0, envoy)
  assert.deepEqual(support(), [100, 5])
  const voters = Math.ceil(p.population * 0.7)
  assert.equal(blocs().reduce((sum, b) => sum + b.people, 0), voters)
  const consent = Math.round(blocs().reduce((sum, b) => sum + b.approval * b.people, 0) / voters)
  assert.equal(privileges.privileges(g, 0).consent, consent)
  reload(g)
})

test('a democracy counts its workforce at month 48 and elects the same challenger after reloading', () => {
  const g = sandbox(), f = g.factions[0], title = privileges.seat(g, 0)
  const incumbent = title.holder
  court.rule(g, 0, 'Democracy')
  advance(g, 47)
  assert.equal(title.holder, incumbent)
  const challenger = f.leaders[1]
  for (const l of f.leaders) g.archive.people[l.person].element = 4
  challenger.skill = 10
  const contest = diet.election(g, title, true)
  assert.ok(contest.ballots.some(b => b.weight > 0 && b.top.candidate.id === incumbent && b.top.trust > 0))
  f.nominee = challenger.person
  diet.appoint(g, 0, 0, challenger.person)
  const vote = diet.election(g, title, true)
  assert.equal(vote.popular, true)
  assert.ok(vote.totals.some(c => c.id === incumbent))
  assert.deepEqual(vote.ballots.map(b => b.weight), diet.factions(g, 0).map(b => b.people))
  const workers = g.systems[g.fleets[0].at].planets[0].cohorts.size
  assert.ok(workers > 0)
  assert.deepEqual(vote.totals[0], { id: challenger.person, votes: workers })
  const copy = reload(g)
  advance(g, 1)
  advance(copy, 1)
  assert.equal(title.holder, challenger.person)
  assert.equal(title.reigns.at(-1).turn, 48)
  assert.deepEqual(g, copy)
})

test('a hereditary successor keeps the realm charter but loses the former sovereign’s personal bonuses', () => {
  const g = sandbox(), f = g.factions[1], title = privileges.seat(g, 1)
  const old = title.holder, heir = court.line(g.archive, title)[0]
  const base = privileges.privileges(g, 1)
  privileges.enact(g, 1, false, 0)
  privileges.enact(g, 1, true, 0)
  privileges.enact(g, 1, true, 2)
  assert.equal(privileges.privileges(g, 1).commerce, base.commerce + 3)
  assert.equal(privileges.privileges(g, 1).ore, base.ore + 3)
  court.death(g, old)
  assert.equal(title.holder, heir)
  assert.deepEqual(f.charters, [0])
  assert.deepEqual(g.archive.people[old].virtues, [0, 2])
  assert.equal(g.archive.people[heir].virtues, undefined)
  const after = privileges.privileges(reload(g), 1)
  assert.equal(after.commerce, base.commerce + 1)
  assert.equal(after.ore, base.ore)
})

test('court saves reject broken appointments, memories, conflicting elements and orphaned civics', () => {
  const g = sandbox(), id = g.factions[0].leaders[1].person, foreign = diet.ruler(g, 1)
  diet.appoint(g, 0, 0, id)
  g.factions[0].nominee = id
  diet.feast(g, 0, id, 1)
  reload(g)
  for (const damage of [
    f => { f.ministers[1] = id },
    f => { f.ministers[0] = foreign },
    f => { f.nominee = foreign },
    f => { f.lastFeast = g.turn + 1 },
    f => { f.blend = [1, 1, 0, 0, 0, 0, 0, 0] },
    f => { f.blend = [2, 0, 2, 0, 0, 0, 0, 0] },
    f => { f.charters = [2] },
    (_, p) => { p.virtues = [4] },
    (_, p) => { p.element = 8 },
    (_, p) => { p.memories[0].of = g.archive.people.length },
    (_, p) => { p.memories[0].change = 101 },
    (_, p) => { p.memories[0].turn = g.turn + 1 },
    (_, p) => { p.memories = Array(17).fill(p.memories[0]) },
  ]) {
    const copy = structuredClone(g)
    damage(copy.factions[0], copy.archive.people[id])
    assert.throws(() => readGalaxy(JSON.stringify(copy)), /Invalid 4XSimulator save/)
  }
})

function twoLaneCourt() {
  // This seed puts the first shipment at risk with the middle system undefended.
  const g = generate(63, 6, 6, 2)
  for (const f of g.factions) f.ai = false
  const home = voyages.port(g, 0), host = voyages.port(g, 1)
  const via = g.systems.findIndex(s => s.planets.every(p => p.owner < 0))
  g.links = [[home, via], [via, host]]
  return { g, home, via, host }
}

test('slow fleets retain passage on the same lane, reset on diversion and survey only on arrival', () => {
  const { g, home, via, host } = twoLaneCourt()
  const f = g.factions[0], ship = g.fleets[0]
  f.crossing = 3
  order(g, ship.id, host)
  assert.equal(fleetOps.travelMonths(f, ship.path.length), 6)
  advance(g, 2)
  assert.deepEqual([ship.at, ship.passage], [home, 2])
  assert.ok(!g.systems[via].surveyed.includes(0))
  order(g, ship.id, via)
  assert.equal(ship.passage, 2)
  order(g, ship.id, host)
  const saved = reload(g), moving = saved.fleets[0]
  advance(saved, 2)
  assert.deepEqual([moving.at, moving.passage], [via, 1])
  assert.ok(saved.systems[via].surveyed.includes(0))
  assert.equal(fleetOps.travelMonths(saved.factions[0], moving.path.length, moving.passage), 2)
  const diverted = reload(saved)
  order(diverted, ship.id, home)
  advance(diverted, 2)
  assert.equal(diverted.fleets[0].at, via)
  advance(diverted, 1)
  assert.equal(diverted.fleets[0].at, home)
  advance(saved, 2)
  assert.equal(moving.at, host)
  assert.equal(moving.passage, undefined)
  assert.deepEqual(moving.path, [])
  reload(saved)
})

test('a general travels without a command, settles a wartime audience once and returns to service', () => {
  const { g, home, via, host } = twoLaneCourt()
  const f = g.factions[0], id = g.fleets[0].id
  const officer = f.leaders.findIndex(l => l.role === 'General')
  const envoy = f.leaders[officer].person
  treaty(g, 1, 'War')
  voyages.buildPacket(g, 0, 'The Astrolabe')
  assert.throws(() => voyages.buildPacket(g, 0, 'Second ship'))
  fleetOps.assignCommand(g, id, officer)
  assert.ok(!voyages.envoys(g, 0).includes(envoy))
  assert.throws(() => voyages.depart(g, 0, 1, envoy))
  fleetOps.assignCommand(g, id, -1)
  const { eta, fare } = voyages.journey(g, 0, 1)
  assert.equal(eta, 6)
  const before = f.credits
  voyages.depart(g, 0, 1, envoy)
  assert.equal(f.credits, before - fare)
  assert.throws(() => fleetOps.assignCommand(g, id, officer))
  assert.throws(() => voyages.decide(g, 0, 0))
  advance(g, eta - 1)
  const saved = reload(g)
  const [visitor, courtHost] = saved.factions, ship = visitor.airship
  assert.deepEqual([ship.stage, ship.at, ship.elapsed], ['Outward', via, 2])
  advance(saved, 2)
  assert.deepEqual([ship.stage, ship.at, ship.passenger], ['Audience', host, envoy])
  const { price, standing } = voyages.audience(saved, 0)
  assert.ok(price > 0)
  const waiting = structuredClone(saved)
  assert.throws(() => voyages.decide(saved, 0, 1))
  assert.deepEqual(saved, waiting)
  voyages.decide(saved, 0, 0)
  assert.equal(visitor.credits, waiting.factions[0].credits - price)
  assert.equal(courtHost.credits, waiting.factions[1].credits + price)
  assert.equal(saved.treaties[0][1], 'Peace')
  assert.equal(saved.treaties[1][0], 'Peace')
  assert.equal(diet.opinion(saved, privileges.sovereign(saved, 1), envoy).value, standing + 18)
  assert.throws(() => voyages.decide(saved, 0, 0))
  assert.equal(ship.stage, 'Returning')
  const back = reload(saved)
  advance(back, eta)
  const docked = back.factions[0].airship
  assert.deepEqual([docked.stage, docked.at, docked.passenger], ['Docked', home, -1])
  fleetOps.assignCommand(back, id, officer)
  reload(back)
})

test('a royal packet shortens the voyage and the same saved audience supports three different replies', () => {
  const { g, home, host } = twoLaneCourt()
  const envoy = privileges.sovereign(g, 0)
  for (const personal of [false, true]) {
    privileges.enact(g, 0, personal, 3)
    privileges.enact(g, 0, personal, 5)
  }
  const atCourt = privileges.privileges(g, 0).science
  voyages.buildPacket(g, 0, 'The Swan')
  assert.equal(voyages.journey(g, 0, 1).eta, 4)
  voyages.depart(g, 0, 1, envoy)
  assert.equal(privileges.privileges(g, 0).science, atCourt - 2)
  advance(g, 4)
  assert.equal(voyages.audience(g, 0).price, 0)
  const charts = reload(g), refusal = reload(g)
  const balance = g.factions.map(f => f.credits)
  voyages.decide(g, 0, 0)
  assert.deepEqual(g.factions.map(f => f.credits), balance)
  assert.equal(g.treaties[0][1], 'Trade')
  voyages.decide(charts, 0, 1)
  for (const at of [home, host]) assert.deepEqual([...charts.systems[at].surveyed].sort(), [0, 1])
  assert.equal(charts.treaties[0][1], 'Peace')
  const ruler = privileges.sovereign(refusal, 1)
  const standing = diet.opinion(refusal, ruler, envoy).value
  voyages.decide(refusal, 0, 2)
  assert.equal(diet.opinion(refusal, ruler, envoy).value, standing - 15)
  assert.deepEqual(refusal.systems[host].surveyed, [1])
  assert.equal(refusal.treaties[0][1], 'Peace')
  advance(g, 4)
  assert.equal(privileges.privileges(g, 0).science, atCourt)
  reload(g)
})

test('a recalled embassy waits for a closed lane and completes its return after a reload', () => {
  const { g, home, via } = twoLaneCourt()
  voyages.buildPacket(g, 0, 'The Comet')
  voyages.depart(g, 0, 1, privileges.sovereign(g, 0))
  advance(g, 4)
  g.links = []
  voyages.recall(g, 0)
  advance(g, 3)
  const saved = reload(g), ship = saved.factions[0].airship
  assert.deepEqual([ship.at, ship.stage, ship.elapsed], [via, 'Returning', 0])
  saved.links.push([home, via])
  advance(saved, 3)
  assert.deepEqual([ship.at, ship.stage], [home, 'Docked'])
})

test('trade requires a pact and both wares, and escorts prevent a raid on the same shipment', () => {
  const { g, home, via, host } = twoLaneCourt()
  const [a, b] = g.factions
  // Separate local harvests from the gold and silk being exchanged.
  for (const at of [home, host]) g.systems[at].planets[0].luxury = 3
  a.vault = [20, 0, 0, 0]
  b.vault = caravans.emptyVault()
  assert.throws(() => caravans.openRoute(g, 0, 1, 0, 1))
  treaty(g, 1, 'Trade')
  assert.throws(() => caravans.openRoute(g, 0, 1, 0, 0))
  caravans.openRoute(g, 0, 1, 0, 1)
  spawnFleet(g, via, 'Surveyor', 1, true)
  const line = caravans.corridor(g, 0, 1)
  assert.deepEqual(line.path, [home, via, host])
  assert.deepEqual(line.risk, [via])
  assert.equal(line.months, 6)
  advance(g, 1)
  assert.equal(a.caravan.progress, 0)
  b.vault[1] = 20
  advance(g, 5)
  assert.equal(a.caravan.progress, 5)
  treaty(g, 1, 'Peace')
  advance(g, 1)
  assert.equal(a.caravan.progress, 5)
  treaty(g, 1, 'Trade')
  const safe = reload(g)
  spawnFleet(safe, via, 'Escort', 8)
  assert.deepEqual(caravans.corridor(safe, 0, 1).risk, [])
  const gold = a.vault[0], silk = b.vault[1]
  advance(g, 1)
  advance(safe, 1)
  // Each country consumes one unit of each stocked luxury before shipping.
  const cargo = state => state.factions.map(f => f.vault.slice(0, 2))
  assert.deepEqual(cargo(g), [[gold - 2, 0], [0, silk - 1]])
  assert.deepEqual(cargo(safe), [[gold - 2, 1], [1, silk - 2]])
  assert.deepEqual([a.caravan.losses, a.caravan.deliveries], [1, 0])
  const delivered = safe.factions[0].caravan
  assert.deepEqual([delivered.losses, delivered.deliveries, delivered.progress], [0, 1, 0])
  reload(g)
  reload(safe)
})

test('engine cards calculate in sequence and need both staff, spare power and repair alloys', () => {
  const { g } = twoLaneCourt()
  const f = g.factions[0]
  privileges.commission(g, 0)
  assert.throws(() => privileges.commission(g, 0))
  f.engine.cards = [0, 2, 1, 3]
  const run = (energy, alloys) => privileges.calculate(f, 4, 6, 2, energy, alloys)
  const limited = run(11, 2)
  assert.deepEqual(limited.trace, [4, 8, 14, 7])
  assert.deepEqual([limited.turns, limited.science, limited.energy, limited.alloys], [5, 5, 10, 2])
  assert.equal(run(20, 1).turns, 4)
  for (const inputs of [[0, 6, 20, 2], [4, 0, 20, 2], [4, 6, 1, 2], [4, 6, 20, 0]]) {
    const [clerks, scholars, energy, alloys] = inputs
    const off = privileges.calculate(f, clerks, scholars, 2, energy, alloys)
    assert.deepEqual([off.turns, off.energy, off.alloys], [0, 0, 0])
  }
  for (const [deck, expected] of [[0, [6, 0, 0]], [1, [0, 12, 0]], [2, [0, 0, 6]], [3, [0, 0, 0]]]) {
    f.engine.deck = deck
    const result = run(20, 2)
    assert.deepEqual([result.science, result.commerce, result.ore], expected)
  }
})

test('the engine leaves homes and foundries first claim on power and settles the forecast after loading', () => {
  const { g, f, p, plan } = polityFixture()
  p.focus = 'Research'
  p.priority = 'Planning'
  p.resources = { ...labor.deposits(p), Power: 0 }
  f.finance.society.stores = labor.basket(100)
  privileges.enact(g, 0, false, 3)
  privileges.enact(g, 0, false, 4)
  privileges.commission(g, 0)
  f.engine.cards = [0, 1, 2, 5]
  f.engine.deck = 3
  const idle = plan()
  f.engine.deck = 0
  const active = plan()
  assert.equal(active.mill.turns, 6)
  assert.equal(idle.closing.Energy - active.closing.Energy, 12)
  assert.equal(idle.closing.Alloys - active.closing.Alloys, 2)
  assert.equal(active.colonies[0].work.science - idle.colonies[0].work.science, 6)
  const saved = reload(g)
  advance(saved, 1)
  assert.deepEqual(labor.society(saved.factions[0]).stores, active.closing)
  f.finance.society.stores.Energy = idle.needs.Energy + 1
  const spare = plan()
  assert.equal(spare.refined, idle.refined)
  assert.equal(spare.closing.Energy, 1)
  assert.equal(spare.mill.turns, 0)
})

test('saves reject invalid passages, foreign passengers, punch cards and luxury routes', () => {
  const { g, host } = twoLaneCourt()
  const f = g.factions[0]
  f.crossing = 3
  f.vault = [9, 8, 0, 0]
  treaty(g, 1, 'Trade')
  caravans.openRoute(g, 0, 1, 0, 1)
  privileges.commission(g, 0)
  voyages.buildPacket(g, 0, 'The Crown')
  voyages.depart(g, 0, 1, privileges.sovereign(g, 0))
  order(g, g.fleets[0].id, host)
  advance(g, 1)
  reload(g)
  for (const damage of [
    (realm, draft) => { draft.fleets[0].passage = 12 },
    realm => { realm.crossing = 5 },
    realm => { realm.airship.elapsed = realm.airship.months },
    realm => { realm.airship.passenger = privileges.sovereign(g, 1) },
    realm => { realm.airship.path.push(host) },
    realm => { realm.engine.cards[1] = privileges.cards.length },
    realm => { realm.engine.deck = -1 },
    realm => { realm.vault[2] = -1 },
    realm => { realm.caravan.partner = 0 },
    realm => { realm.caravan.back = realm.caravan.out },
  ]) {
    const copy = structuredClone(g)
    damage(copy.factions[0], copy)
    assert.throws(() => readGalaxy(JSON.stringify(copy)), /Invalid 4XSimulator save/)
  }
})

test('mana moves between physical energy and the treasury without customs arbitrage',()=>{
  const g=sandbox(), f=g.factions[0],s=f.finance.society.stores
  polity.reform(g,{trade:'Mercantilism'})
  const total=s.Energy+f.credits
  for(const side of ['Buy','Sell']){
    const before=f.credits
    finance.dealGoods(g,'Energy',side,2)
    assert.equal(f.credits-before,side==='Buy'?-20:20)
    assert.equal(f.credits+s.Energy,total)
    assert.equal(finance.market(g,'Energy').bid,10)
    assert.equal(finance.market(g,'Energy').ask,10)
  }
  reload(g)
})
test('drawing territory never changes ownership and survives save, undo and redo',()=>{
 const g=sandbox(), timeline=new Timeline(g),copy=structuredClone(g)
 copy.systems[0].claim=1
 copy.systems[1].claim=-1
 timeline.edit(copy,'Paint borders')
 const t=Timeline.read(timeline.save())
 assert.deepEqual(t.value,copy)
 t.undo();assert.deepEqual(t.value,g)
 t.redo();assert.deepEqual(t.value.systems[0].planets,g.systems[0].planets)
 copy.systems[0].claim=999
 assert.throws(()=>readGalaxy(JSON.stringify(copy)))
})

test('WaterfallScript handles court choices, engine cards, disputed allegiances and foreign voyages atomically',()=>{
  const g=sandbox(),h=new Timeline(g)
  const api=automation({system:0,planet:0,get game(){return h.value},edit(fn){
    const draft=structuredClone(h.value)
    fn(draft)
    h.edit(draft,'Court script')
    return true
  }},advance)
  try{
    assert.throws(()=>api.run('set_element({element:"Fe",intensity:1});set_element({element:"Sn",intensity:1})'))
    assert.deepEqual(h.value,g)
    api.run('set_element({element:"Fe",intensity:1}); set_civic({civic:"Charter of the Boroughs",enabled:true}); appoint_minister({office:"Chancellor",person:get_court().people.results[0].id})')
    assert.equal(h.value.factions[0].blend[0],1)
    assert.equal(h.value.factions[0].ministers[0],g.factions[0].leaders[0].person)
    api.run('commission_engine();set_engine({deck:"Customs roll",slot:0,card:"Add scholars"});get_supply().engine')
    assert.equal(h.value.factions[0].engine.deck,1)
    api.run('trade_gold({side:"Buy"});build_packet({name:"Star of Orsa"});send_envoy({host:1,person:get_voyage().envoys[0]})')
    assert.equal(h.value.factions[0].airship.stage,'Outward')
    api.run('recall_envoy()')
    assert.equal(h.value.factions[0].airship.stage,'Docked')
    assert.deepEqual(Timeline.read(h.save()).value,h.value)
  }finally{api.close()}
})

test('Perspective gives each of twelve empires its own colonies, contacts and commands', () => {
  const g = generate(432,20,12,12)
  const { takeSeat, contact, outliner, commands } = perspective
  const original = structuredClone(g)
  assert.equal(outliner(g).worlds.length,12)
  assert.ok(g.systems.every((_,at)=>contact(g,at)))
  for (const i of g.factions.keys()) {
    takeSeat(g,i)
    const list = outliner(g)
    assert.equal(list.worlds.length,1)
    assert.equal(list.fleets.length,1)
    assert.equal(list.worlds[0].p.owner,i)
    assert.equal(list.fleets[0].owner,i)
    assert.equal(list.population,list.worlds[0].p.population)
    assert.equal(g.systems.filter((_,at)=>contact(g,at)).length,1)
    assert.ok(contact(g,list.worlds[0].system))
    assert.ok(commands(g,i))
    assert.ok(!commands(g,(i+1)%12))
    assert.equal(g.player,i)
    assert.ok(!g.observer)
    reload(g)
  }
  takeSeat(g,0)
  takeSeat(g,-1)
  assert.deepEqual(g,original)
  assert.throws(()=>takeSeat(g,12))
  g.factions[1].extinct=true
  assert.throws(()=>takeSeat(g,1))
  assert.ok(g.observer)
})

test('a player surveys a frontier, transfers command and returns to God view without altering AI settings', () => {
  const g = sandbox()
  const { takeSeat, contact, outliner } = perspective
  takeSeat(g,1)
  const fleet=outliner(g).fleets[0]
  const to=neighbours(g,fleet.at)[0]
  assert.equal(contact(g,to),false)
  order(g,fleet.id,to)
  advance(g,1)
  assert.ok(contact(g,to))
  takeSeat(g,2)
  assert.ok(!outliner(g).fleets.includes(fleet))
  assert.throws(()=>order(g,fleet.id,to))
  takeSeat(g,-1)
  assert.ok(g.factions.every(f=>!f.ai))
  assert.equal(outliner(g).fleets.length,g.fleets.length)
  reload(g)
})

test('the map reserves space for the planet bar and keeps a centered star fixed while orbiting', () => {
  const map=new MapCamera()
  const focus={x:.13,y:.9,z:.64}
  map.resize(1280,800,222)
  map.focus(focus)
  const before=map.project(focus)
  assert.equal(before.x,751)
  map.rotate(2.4,1.2)
  assert.equal(map.project(focus).x,before.x)
  assert.equal(map.project(focus).y,before.y)
  map.resize(1280,800)
  assert.equal(map.project(focus).x,640)
})
