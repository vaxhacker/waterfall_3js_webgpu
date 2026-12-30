import { emptyVault, vein, extraction } from '@4xsimulator/sdk/caravans'
import { privileges, calculate } from '@4xsimulator/sdk/privileges'
import { grades, landmarks, liveable, habitability } from '@4xsimulator/sdk/works'
import {
  classPay,
  combine,
  incidence,
  mandate,
  newInstitutions,
  policy,
  recordMonth,
  workingRules,
  type RecordBook,
} from '@4xsimulator/sdk/institutions'
import { note, type Faction, type Galaxy, type Planet } from '@4xsimulator/sdk/model'

export const goods = ['Food', 'Water', 'Energy', 'Crystals', 'Alloys'] as const
export type Good = (typeof goods)[number]
export const commodities = ['Ore', ...goods] as const
export type Commodity = (typeof commodities)[number]
export type Basket = Record<Good, number>
export const basket = (n = 0): Basket => ({ Food: n, Water: n, Energy: n, Crystals: n, Alloys: n })
export const systems = ['Mixed', 'Market', 'Planned', 'Estates', 'Hive', 'Machine'] as const
export type SystemKind = (typeof systems)[number]
export const distributions = ['Equal', 'Rank', 'Workers first'] as const
export const jobs = [
  'Farming',
  'Waterworks',
  'Generators',
  'Mining',
  'Crystal pits',
  'Foundries',
  'Laboratories',
  'Logistics',
  'Coordination',
  'Planning',
] as const
export type Job = (typeof jobs)[number]
export const priorities = ['Balanced', ...jobs] as const
export type Priority = (typeof priorities)[number]
export type Tiers = [number, number, number]
export interface Cohorts {
  system: SystemKind
  size: number
  trained: number
  upper: number
}
export interface Rules {
  system: SystemKind
  distribution: (typeof distributions)[number]
  participation: number
  training: number
  migration: number
  productivity: number
  consumption: number
}
interface Profile {
  classes: [string, string, string]
  pay: Tiers
  shares: [number, number]
  rules: Omit<Rules, 'system'>
  description: string
}
const base = { participation: 70, training: 2, migration: 2, productivity: 100, consumption: 100 }
export const profiles: Record<SystemKind, Profile> = {
  Mixed: {
    classes: ['Workers', 'Specialists', 'Administrators'],
    pay: [2, 4, 6],
    shares: [28, 7],
    rules: { ...base, distribution: 'Equal' },
    description: 'Shared provisions and paid work. Training shifts workers into skilled vacancies.',
  },
  Market: {
    classes: ['Employees', 'Professionals', 'Owners'],
    pay: [2, 5, 10],
    shares: [34, 8],
    rules: { ...base, distribution: 'Rank', migration: 5, consumption: 115 },
    description: 'High management pay and commercial output. Owners have first claim on scarce essentials.',
  },
  Planned: {
    classes: ['Crews', 'Engineers', 'Planners'],
    pay: [3, 4, 5],
    shares: [33, 6],
    rules: { ...base, participation: 80, distribution: 'Workers first', training: 4, migration: 1 },
    description:
      'Priority for production crews. More technicians train each month and foundries process extra ore.',
  },
  Estates: {
    classes: ['Tenants', 'Guilds', 'Nobles'],
    pay: [1, 5, 14],
    shares: [18, 6],
    rules: { ...base, distribution: 'Rank', training: 0, migration: 0 },
    description:
      'Birth fixes class membership. Nobles eat first. Raise training or migration to relax caste boundaries.',
  },
  Hive: {
    classes: ['Forager drones', 'Weaver drones', 'Brood minds'],
    pay: [0, 0, 0],
    shares: [27, 5],
    rules: { ...base, participation: 95, training: 8, migration: 4, distribution: 'Equal', consumption: 120 },
    description:
      'Drones pool output. Fed colonies grow an extra resident each month. Food and water sustain the brood.',
  },
  Machine: {
    classes: ['Utility drones', 'Fabricators', 'Control cores'],
    pay: [0, 0, 0],
    shares: [37, 8],
    rules: {
      ...base,
      participation: 100,
      training: 10,
      migration: 5,
      distribution: 'Equal',
      productivity: 120,
    },
    description:
      'Power and alloys replace food and water. Staffed foundries assemble new units. Crystals supply compute nodes.',
  },
}
export const ranges = {
  participation: [40, 100],
  training: [0, 10],
  migration: [0, 5],
  productivity: [50, 200],
  consumption: [50, 200],
} as const
export const initialRules = (system: SystemKind): Rules => ({ system, ...profiles[system].rules })
export interface Society {
  institutions: RecordBook
  rules: Rules
  stores: Basket
  volume: Basket
  orders: Basket
  prices: ({ turn: number; asks: Basket } | null)[]
  last: {
    employed: number
    idle: number
    supplied: number
    migrants: number
    trained: number
    made: Basket
    used: Basket
    unmet: Basket
  } | null
}
export function newSociety(): Society {
  return {
    institutions: newInstitutions(),
    rules: initialRules('Mixed'),
    stores: basket(20),
    volume: basket(),
    orders: basket(),
    prices: Array(24).fill(null),
    last: null,
  }
}
export const society = (f: Faction) => f.finance?.society ?? newSociety()

export function validRules(r: Rules) {
  return (
    !!r &&
    systems.includes(r.system) &&
    distributions.includes(r.distribution) &&
    Object.keys(r).length === 7 &&
    Object.entries(ranges).every(([field, [min, max]]) => {
      const n = r[field as keyof typeof ranges]
      return Number.isInteger(n) && n >= min && n <= max
    })
  )
}
export function configure(g: Galaxy, patch: Partial<Rules>) {
  const f = g.factions[g.player]!
  const b = f.finance
  if (!b || f.extinct) throw Error('Select an active empire.')
  if (!Object.keys(patch).length || (Object.hasOwn(patch, 'system') && !systems.includes(patch.system!)))
    throw Error('Select an economic system or change a rule.')
  const r = { ...(patch.system ? initialRules(patch.system) : b.society.rules), ...patch }
  if (!validRules(r)) throw Error('Invalid economic rules.')
  b.society.rules = r
  note(
    g,
    f.name +
      ' · ' +
      r.system +
      ' economy · ' +
      r.distribution +
      ' distribution, ' +
      r.participation +
      '% participation.',
  )
}

export const resources = ['Soil', 'Aquifers', 'Power', 'Geodes'] as const
export type Resource = (typeof resources)[number]
export type Deposits = Record<Resource, number>
const geology: Record<Planet['climate'], [number, number, number, number]> = {
  Garden: [5, 4, 3, 1],
  Ocean: [4, 5, 2, 1],
  Desert: [1, 1, 5, 2],
  Ice: [0, 5, 1, 4],
  Volcanic: [0, 0, 5, 4],
  'Gas giant': [0, 2, 5, 1],
  Barren: [0, 0, 3, 3],
  Forest: [5, 3, 2, 1],
  Tundra: [1, 4, 2, 1],
  Crystal: [0, 1, 3, 5],
  Toxic: [0, 0, 5, 2],
  Gaia: [5, 5, 4, 2],
  Tomb: [0, 1, 2, 4],
  Machine: [0, 0, 5, 4],
  Ecumenopolis: [0, 1, 4, 2],
}
export function deposits(p: Planet): Deposits {
  if (p.resources) return { ...p.resources }
  const [Soil, Aquifers, Power, geodes] = geology[p.climate]
  return { Soil, Aquifers, Power, Geodes: Math.min(5, geodes + Math.floor(p.richness / 4)) }
}
export function setPriority(g: Galaxy, system: number, planet: number, priority: Priority, owner = g.player) {
  const p = g.systems[system]?.planets[planet]
  if (!p || owner < 0 || p.owner !== owner || !priorities.includes(priority))
    throw Error('Choose a job on an owned world.')
  p.priority = priority
  note(g, p.name + ' · staffing priority set to ' + priority + '.')
}
export function setResource(g: Galaxy, system: number, planet: number, resource: Resource, grade: number) {
  const p = g.systems[system]?.planets[planet]
  if (!p || !resources.includes(resource) || !Number.isInteger(grade) || grade < 0 || grade > 5)
    throw Error('Choose a resource grade from 0 to 5.')
  p.resources = { ...deposits(p), [resource]: grade }
  note(g, p.name + ' · ' + resource + ' grade set to ' + grade + '.')
}

// Hire within a class. A pinned job takes precedence. Stable largest
// remainders keep every fractional allocation deterministic on replay.
function hire(caps: number[], workers: number, first: number) {
  const slots = caps.slice()
  const seats = slots.map(() => 0)
  if (first >= 0 && first < slots.length) {
    seats[first] = Math.min(workers, slots[first]!)
    workers -= seats[first]!
    slots[first] = 0
  }
  const total = slots.reduce((a, b) => a + b, 0)
  if (!total || !workers) return seats
  const count = Math.min(workers, total)
  let remaining = count
  const order = slots
    .map((cap, i) => {
      const n = Math.floor((cap * count) / total)
      seats[i] = seats[i]! + n
      remaining -= n
      return { i, remainder: (cap * count) % total }
    })
    .sort((a, b) => b.remainder - a.remainder)
  for (const { i } of order.slice(0, remaining)) seats[i] = seats[i]! + 1
  return seats
}
export function workforce(p: Planet, f: Faction, focus = p.focus) {
  const r = society(f).rules
  const profile = profiles[r.system]
  const rules = workingRules(f)
  const machine = r.system === 'Machine'
  const n = Math.ceil((p.population * r.participation) / 100)
  const res = deposits(p)
  const scale = 2 + p.level * 2 + Math.ceil(p.size / 2)
  const raw = [res.Soil, res.Aquifers, res.Power, p.richness, res.Geodes]
  const caps = raw.map((grade, i) =>
    grade === 0 || (machine && i < 2)
      ? 0
      : scale + grade + (i === 3 && focus === 'Industry' ? scale : 0) + (i === 2 && machine ? scale : 0),
  )
  caps.push(
    scale + (focus === 'Industry' ? scale : 0),
    scale + (focus === 'Research' ? scale : 0),
    scale + (focus === 'Trade' ? scale : 0) + (p.climate === 'Ecumenopolis' ? scale : 0),
    1 + p.level + Math.floor(p.size / 3),
    1 + Math.floor(p.level / 2) + (focus === 'Research' ? 2 : 0),
  )
  const prior = p.cohorts?.system === r.system && p.cohorts.size ? p.cohorts : null
  const start = prior ? prior.size : 100
  let upper = Math.round((n * (prior ? prior.upper : profile.shares[1])) / start)
  let trained = Math.min(n - upper, Math.round((n * (prior ? prior.trained : profile.shares[0])) / start))
  const old = trained + upper
  const target = Math.min(caps[8]! + caps[9]!, Math.round((n * profile.shares[1]) / 100))
  const direct = Math.max(-rules.training, Math.min(rules.training, target - upper, trained))
  upper += direct
  trained -= direct
  const goal = Math.min(caps[5]! + caps[6]! + caps[7]!, Math.round((n * profile.shares[0]) / 100) + p.level)
  const room = rules.training - Math.abs(direct)
  trained += Math.max(-room, Math.min(room, goal - trained, n - trained - upper))
  const classes: Tiers = [n - trained - upper, trained, upper]
  const first = jobs.findIndex(j => j === p.priority)
  const displaced = Math.floor(
    (Math.min(
      classes[0],
      caps.slice(0, 5).reduce((a, b) => a + b, 0),
    ) *
      rules.displaced) /
      200,
  )
  const filled = [
    ...hire(
      caps.slice(0, 5),
      Math.min(
        classes[0],
        caps.slice(0, 5).reduce((a, b) => a + b, 0),
      ) - displaced,
      first,
    ),
    ...hire(caps.slice(5, 8), trained, first - 5),
    ...hire(caps.slice(8), upper, first - 8),
  ]
  const occupied: Tiers = [
    filled.slice(0, 5).reduce((a, b) => a + b),
    filled.slice(5, 8).reduce((a, b) => a + b),
    filled[8]! + filled[9]!,
  ]
  const employed = occupied.reduce((a, b) => a + b)
  const pay = classPay(f, profile.pay)
  const payroll = occupied.reduce((sum, count, i) => sum + count * pay[i]!, 0)
  const output = (i: number, coefficient: number) =>
    Math.ceil((filled[i]! * coefficient * r.productivity * rules.factor) / 100)
  const power = output(2, res.Power / 2)
  const capacity = output(5, (r.system === 'Planned' ? 1.5 : 1) * (p.climate === 'Machine' ? 2 : 1))
  const made = {
    Food: output(0, res.Soil / 2),
    Water: output(1, res.Aquifers / 2),
    Energy: power,
    Crystals: output(4, res.Geodes / 3),
    Alloys: capacity,
  }
  const need = (k: number) => Math.ceil((p.population * r.consumption) / (k * 100))
  const needs = {
    Food: machine ? 0 : need(10),
    Water: machine ? 0 : need(12),
    Energy: need(machine ? 6 : 18) + p.level + Math.ceil(displaced / 4),
    Crystals: Math.ceil(filled[6]! / 4) + (machine ? need(32) : 0),
    Alloys: machine ? need(16) : 0,
  }
  return {
    n,
    pay,
    displaced,
    classes,
    occupied,
    employed,
    idle: n - employed,
    dependents: p.population - n,
    trained: Math.abs(direct) + Math.abs(trained + upper - old),
    cohorts: { system: r.system, size: n, trained, upper },
    caps,
    filled,
    payroll,
    toll: 0,
    made,
    needs,
    ore: output(3, (p.richness + (p.climate === 'Volcanic' ? 2 : 0)) / 3),
    science: output(6, 0.6) + output(9, 1),
    commerce: output(7, r.system === 'Market' ? 1.5 : 0.8) + output(8, 1),
  }
}

type Work = ReturnType<typeof workforce>
export interface Colony {
  comfort: number
  system: number
  planet: number
  p: Planet
  work: Work
  migration: number
  change: number
}
function district(p: Planet, system: number, planet: number, f: Faction, comfort: number): Colony {
  return { p, system, planet, comfort, work: workforce(p, f), migration: 0, change: 0 }
}
export const housingSpace = (p: Planet, f: Faction) =>
  Math.min(
    1000,
    (30 + p.size * 30 + p.level * 20 + f.tech.Habitats * 25 + (p.cleared?.length ?? 0) * 10) *
      (p.climate === 'Ecumenopolis' ? 2 : 1),
  )

/** Plan all withdrawals against the same opening stocks. Colonies share freight
 * inside an empire. Household power has priority over industrial smelting. */
function distribute(g: Galaxy, id: number, colonies: Colony[], ships: number, extracted: Basket) {
  const f = g.factions[id]!
  const court = privileges(g, id)
  const harvest = emptyVault()
  const variety = f.vault?.filter(n => n >= 1).length ?? 0
  for (const c of colonies) harvest[vein(c.p)]! += extraction(c.p, c.work.filled)
  const data = society(f)
  const { rules: r, stores } = data
  const machine = r.system === 'Machine'
  const made = extracted,
    needs = basket(),
    closing = basket(),
    used = basket(),
    unmet = basket()
  const classes: Tiers = [0, 0, 0]
  const occupied: Tiers = [0, 0, 0]
  let employed = 0,
    idle = 0,
    trained = 0,
    dependents = 0,
    payroll = 0
  for (const { work: w } of colonies) {
    for (const key of goods) {
      made[key] += w.made[key]
      needs[key] += w.needs[key]
    }
    for (const i of [0, 1, 2] as const) {
      classes[i] += w.classes[i]
      occupied[i] += w.occupied[i]
    }
    employed += w.employed
    idle += w.idle
    dependents += w.dependents
    trained += w.trained
    payroll += w.payroll
  }
  needs.Alloys += ships
  const capacity = made.Alloys
  const refined = Math.max(
    0,
    Math.min(capacity, Math.floor(f.ore / 2), stores.Energy + made.Energy - needs.Energy),
  )
  made.Alloys = refined
  needs.Energy += refined
  for (const k of goods) {
    const available = stores[k] + made[k]
    used[k] = Math.min(available, needs[k])
    unmet[k] = needs[k] - used[k]
    closing[k] = Math.min(1e9, available - used[k])
  }
  // Use only the spares left after feeding homes, foundries and ships.
  const staff = (job: number) => colonies.reduce((n, c) => n + c.work.filled[job]!, 0)
  const mill = calculate(f, staff(9), staff(6), court.turns, closing.Energy, closing.Alloys)
  for (const key of ['Energy', 'Alloys'] as const) {
    const load = key === 'Energy' ? mill.energy : mill.alloys
    used[key] += load
    needs[key] += load
    closing[key] -= load
  }
  for (const [index, c] of colonies.entries()) {
    const landed =
      court.fiefs &&
      g.archive?.titles.some(
        t => t.realm === id && t.seat === c.system && t.world === c.planet && t.holder >= 0,
      )
    c.work.commerce += court.commerce + (index === 0 ? mill.commerce : 0)
    c.work.science += court.science + (index === 0 ? mill.science : 0)
    c.work.ore += court.ore + (landed ? 3 : 0) + (index === 0 ? mill.ore : 0)
    c.work.toll = court.toll
  }
  const coverage = (key: Good) => (needs[key] ? used[key] / needs[key] : 1)
  const supplied = Math.floor(
    100 *
      Math.min(
        coverage('Energy'),
        machine ? coverage('Alloys') : Math.min(coverage('Food'), coverage('Water')),
      ),
  )
  const access: Tiers = [supplied, supplied, supplied]
  if (r.distribution !== 'Equal') {
    let portions = (employed + idle) * supplied
    const order = r.distribution === 'Rank' ? ([2, 1, 0] as const) : ([0, 1, 2] as const)
    for (const i of order) {
      if (!classes[i]) continue
      const units = Math.min(portions, classes[i] * 100)
      access[i] = Math.floor(units / classes[i])
      portions -= units
    }
  }
  const stress = Math.ceil((100 - access[0]) / 30)
  const scienceRate = Math.floor(((50 + coverage('Crystals') * 50) * (50 + access[1] / 2)) / 100)
  const outputRate = 50 + Math.floor(access[0] * 0.4 + access[2] * 0.1)
  const result = mandate(policy(f), classes)
  const accounts = colonies.map(c => incidence(f, c.p, c.work, outputRate, result.winner))
  const households = combine(accounts)
  for (const [i, c] of colonies.entries()) {
    const impact = accounts[i]!
    const w = c.work
    const scarce = stress || supplied < 100
    const unemployment = w.idle > 0 ? Math.ceil((3 * w.idle) / w.n) : 0
    c.change =
      (machine
        ? scarce || !w.filled[5] || !refined
          ? 0
          : 1 + Math.floor(w.filled[5]! / 5)
        : r.system === 'Hive' && !scarce
          ? 1
          : 0) -
      stress -
      unemployment +
      (machine ? 0 : impact.bonus) -
      Math.max(
        0,
        impact.hardship -
          Math.floor(variety / 2) -
          court.relief -
          Number(court.faith !== undefined && (c.p.faith ?? court.faith) === court.faith),
      )
  }
  // Relocate residents from the most crowded labour market. No births,
  // deaths or ownership changes occur during the transfer itself.
  let migrants = 0
  if (r.migration && colonies.length > 1 && f.credits >= 0 && f.ore >= 0) {
    const score = (c: Colony) => c.work.idle + Math.max(0, c.p.population - housingSpace(c.p, f))
    const donor = colonies.reduce((a, b) => (score(b) > score(a) ? b : a))
    const room = (c: Colony) =>
      Math.min(housingSpace(c.p, f) - c.p.population - 16, c.work.caps.reduce((n, v) => n + v, 0) - c.work.n)
    const targets = colonies.filter(c => c !== donor && liveable(c.p, f) && !c.work.idle && room(c) > 0)
    const to = targets.sort((a, b) => room(b) - room(a))[0]
    if (to) {
      migrants = Math.max(0, Math.min(r.migration, room(to), score(donor), donor.p.population - 12))
      donor.migration = -migrants
      to.migration = migrants
    }
  }
  const report = { employed, idle, supplied, migrants, trained, made, used, unmet }
  return {
    result,
    accounts,
    households,
    mill,
    harvest,
    variety,
    court,
    colonies,
    classes,
    occupied,
    access,
    dependents,
    payroll,
    needs,
    closing,
    capacity,
    refined,
    report,
    scienceRate,
    outputRate,
  }
}
export type Plan = ReturnType<typeof distribute>
export function supplyPlans(g: Galaxy): Plan[] {
  const rows = g.factions.map(() => [] as Colony[])
  for (const [system, s] of g.systems.entries())
    for (const [planet, p] of s.planets.entries()) {
      if (p.owner >= 0 && !g.factions[p.owner]!.extinct)
        rows[p.owner]!.push(
          district(p, system, planet, g.factions[p.owner]!, habitability(p, g.factions[p.owner], s)),
        )
    }
  const gathered = g.factions.map(() => basket())
  for (const s of g.systems)
    for (const [i, item] of landmarks.entries()) {
      const w = s.works?.find(v => v.kind === item.work)
      if (w && item.resource && item.resource !== 'Ore')
        gathered[w.owner]![item.resource] += grades(s)[i]! * 2
    }
  const tonnage = g.factions.map(() => 0)
  for (const ship of g.fleets) tonnage[ship.owner] = tonnage[ship.owner]! + ship.power
  return g.factions.map((f, i) =>
    distribute(g, i, rows[i]!, f.extinct ? 0 : Math.ceil(tonnage[i]! / 60), gathered[i]!),
  )
}
export function commitSupply(g: Galaxy, id: number, plan: Plan, asks: Basket) {
  const f = g.factions[id]!
  const s = f.finance!.society
  for (const [i, c] of plan.colonies.entries()) {
    const title = c.p.charter
    if (title) title.receipts = Math.min(1e9, (title.receipts ?? 0) + plan.accounts[i]!.totals.companies)
  }
  recordMonth(g, id, plan.households.totals)
  const prior = s.last
  f.vault = (f.vault ?? emptyVault()).map((n, k) => Math.min(1e9, Math.max(0, n - 1) + plan.harvest[k]!))
  s.stores = plan.closing
  s.orders = basket()
  s.volume = basket()
  s.last = plan.report
  s.prices[g.turn % 24] = { turn: g.turn, asks: { ...asks } }
  if ((prior?.supplied ?? 100) === 100 && plan.report.supplied < 100)
    note(g, f.name + ' · shortages reduce basic coverage to ' + plan.report.supplied + '%.')
  if (prior && prior.supplied < 100 && plan.report.supplied === 100)
    note(g, f.name + ' restored essential supplies.')
  if (plan.report.migrants) {
    const from = plan.colonies.find(c => c.migration < 0)!
    const to = plan.colonies.find(c => c.migration > 0)!
    note(
      g,
      f.name +
        ' · ' +
        plan.report.migrants +
        ' moved from ' +
        from.p.name +
        ' to ' +
        to.p.name +
        ' for work.',
    )
  }
}
