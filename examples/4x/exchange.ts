import { newInstitutions, regimes, titles, validPolicy, validTotals } from '@4xsimulator/sdk/institutions'
import { facilities } from '@4xsimulator/sdk/works'
import type { Work } from '@4xsimulator/sdk/model'
import {
  goods,
  newSociety,
  priorities,
  resources,
  systems,
  validRules,
  type Basket,
  type Society,
} from '@4xsimulator/sdk/society'
import {
  choices,
  categories,
  journal,
  limits,
  newFinance,
  type Budget,
  type Finance,
} from '@4xsimulator/sdk/finance'
import { MapProject, type Atlas } from '@mapsimulator/sdk/model'
import { populate } from '@4xsimulator/sdk/genesis'
import {
  climates,
  economies,
  note,
  owner,
  policies,
  relations,
  research,
  type Galaxy,
  type Leader,
} from '@4xsimulator/sdk/model'

function check(ok: boolean, field: string) {
  if (!ok) throw Error('Invalid 4XSimulator save · ' + field)
}

function record(value: object, fields: string, optional: string[] = []) {
  for (const key of optional) if (value && Object.hasOwn(value, key)) fields += ' ' + key
  const keys = fields.split(' ')
  check(
    !!value &&
      !Array.isArray(value) &&
      typeof value === 'object' &&
      Object.keys(value).length === keys.length &&
      keys.every(k => Object.hasOwn(value, k)),
    fields,
  )
}
function list(value: unknown[], min: number, max: number, field: string) {
  check(Array.isArray(value) && value.length >= min && value.length <= max, field)
}
function name(value: string) {
  check(typeof value === 'string' && !!value.trim() && value.length <= 48, 'name')
}
function between(n: number, min: number, max: number) {
  return Number.isFinite(n) && n >= min && n <= max
}
function integer(n: number, min: number, max: number) {
  return Number.isInteger(n) && between(n, min, max)
}

function checkWorks(works: Work[] | undefined, system: boolean, g: Galaxy) {
  if (works === undefined) return
  list(works, 0, facilities.length, 'installations')
  check(new Set(works.map(w => w.kind)).size === works.length, 'duplicate installations')
  for (const w of works) {
    record(w, 'kind owner')
    check(
      facilities.some(t => t.system === system && t.kind === w.kind) &&
        integer(w.owner, 0, g.factions.length - 1) &&
        !g.factions[w.owner]!.extinct,
      'installation',
    )
  }
}
function roster(leaders: Leader[]) {
  list(leaders, 0, 24, 'leaders')
  const active = new Set<Leader['role']>()
  for (const leader of leaders) {
    record(leader, 'name role age skill experience trait portrait active', ['command'])
    name(leader.name)
    name(leader.trait)
    check(
      ['Governor', 'Scientist', 'Admiral', 'General'].includes(leader.role) &&
        !(leader.role === 'General' && leader.active),
      'leader role',
    )
    check(integer(leader.age, 18, 200), 'leader age')
    check(integer(leader.skill, 1, 10) && integer(leader.experience, 0, 99), 'leader skill and experience')
    check(integer(leader.portrait, 0, 11), 'leader portrait')
    check(typeof leader.active === 'boolean', 'leader status')
    if (leader.active) {
      check(!active.has(leader.role), 'multiple active leaders for ' + leader.role)
      active.add(leader.role)
    }
  }
}

function checkBasket(items: Basket, min = 0, max = limits.balance) {
  record(items, goods.join(' '))
  check(
    goods.every(key => integer(items[key], min, max)),
    'commodity units',
  )
}
function checkSociety(s: Society, turn: number) {
  if (s && !Object.hasOwn(s, 'institutions')) s.institutions = newInstitutions()
  record(s, 'rules stores orders volume prices last institutions')
  const b = s.institutions
  record(b, 'policy history')
  check(validPolicy(b.policy), 'political economy')
  list(b.history, 24, 24, 'distribution history')
  for (const [index, m] of b.history.entries()) {
    if (m === null) continue
    record(m, 'regime turn totals')
    check(
      regimes.includes(m.regime) &&
        integer(m.turn, 1, turn) &&
        m.turn % 24 === index &&
        validTotals(m.totals),
      'household reconciliation',
    )
  }
  check(validRules(s.rules), 'economic rules')
  checkBasket(s.stores)
  checkBasket(s.orders, -limits.lots, limits.lots)
  checkBasket(s.volume, 0, limits.lots)
  for (const k of goods)
    check(Math.abs(s.orders[k]) <= s.volume[k] && (s.orders[k] - s.volume[k]) % 2 === 0, 'commodity orders')
  list(s.prices, 24, 24, 'commodity prices')
  for (const [i, row] of s.prices.entries()) {
    if (row === null) continue
    record(row, 'turn asks')
    check(integer(row.turn, 0, turn) && row.turn % 24 === i, 'commodity month')
    checkBasket(row.asks, 7, 61)
  }
  if (s.last !== null) {
    const a = s.last
    record(a, 'employed idle supplied migrants trained made used unmet')
    checkBasket(a.made)
    checkBasket(a.used)
    checkBasket(a.unmet)
    check(
      integer(a.supplied, 0, 100) &&
        integer(a.migrants, 0, 5) &&
        [a.employed, a.idle, a.trained].every(n => integer(n, 0, 2000000)),
      'workforce',
    )
  }
}

function checkFinance(b: Finance, turn: number) {
  if (b && !Object.hasOwn(b, 'society')) b.society = newSociety()
  record(b, 'budget debt volume orders months entries next society')
  checkSociety(b.society, turn)
  record(b.budget, 'tax services grants fare')
  for (const key of Object.keys(choices) as (keyof Budget)[])
    check(choices[key].includes(b.budget[key]), 'budget')
  check(integer(b.debt, 0, 1000) && b.debt % 100 === 0, 'bonds')
  check(
    integer(b.volume, 0, limits.lots) &&
      integer(b.orders, -b.volume, b.volume) &&
      (b.volume - b.orders) % 2 === 0,
    'ore orders',
  )
  list(b.months, limits.months, limits.months, 'monthly accounts')
  for (const [i, m] of b.months.entries()) {
    if (m === null) continue
    record(
      m,
      'turn sales taxes trade tickets running fleet troops interest services grants overflow credits ore science population passengers price closing debt',
    )
    check(
      integer(m.turn, 0, turn) &&
        i === m.turn % limits.months &&
        Object.entries(m).every(
          ([key, n]) =>
            key === 'turn' ||
            integer(
              n,
              ['credits', 'ore', 'overflow', 'closing'].includes(key) ? -limits.balance : 0,
              limits.balance,
            ),
        ),
      'monthly amounts',
    )
    check(
      m.credits ===
        m.sales +
          m.taxes +
          m.trade +
          m.tickets -
          m.running -
          m.troops -
          m.fleet -
          m.interest -
          m.services -
          m.grants -
          m.overflow &&
        integer(m.closing - m.credits, -limits.balance, limits.balance) &&
        m.debt <= 1000 &&
        m.debt % 100 === 0 &&
        m.interest === m.debt / 50 &&
        integer(m.price, 7, 61),
      'monthly reconciliation',
    )
  }
  list(b.entries, limits.entries, limits.entries, 'journal')
  check(integer(b.next, 0, limits.entries - 1), 'journal cursor')
  let latest = turn
  for (const row of journal(b)) {
    record(row, 'turn category memo credits ore balance')
    name(row.memo)
    check(
      integer(row.turn, 0, latest) &&
        categories.includes(row.category) &&
        integer(row.balance, -limits.balance, limits.balance) &&
        integer(row.credits, -2 * limits.balance, 2 * limits.balance) &&
        integer(row.ore, -2 * limits.balance, 2 * limits.balance) &&
        integer(row.balance - row.credits, -limits.balance, limits.balance),
      'journal entry',
    )
    latest = row.turn
  }
}

/** Validate a complete private draft before the host replaces its live history entry. */
export function readGalaxy(json: string): Galaxy {
  const g: Galaxy = JSON.parse(json)
  record(
    g,
    'version seed columns rows systems links factions treaties fleets nextFleet turn log player observer',
  )
  check(g.version === 1, 'version')
  check(integer(g.seed, -2147483648, 4294967295), 'seed')
  check(integer(g.turn, 0, Number.MAX_SAFE_INTEGER - 1), 'turn')
  check(integer(g.columns, 6, 20) && integer(g.rows, 6, 12), 'chart dimensions')
  list(g.log, 0, 100, 'events')
  check(
    g.log.every(line => typeof line === 'string' && line.length <= 2000),
    'event text',
  )
  list(g.factions, 1, 12, 'factions')
  const count = g.factions.length
  check(integer(g.player, 0, count - 1), 'selected empire')
  check(typeof g.observer === 'boolean', 'observer mode')
  list(g.treaties, count, count, 'treaties')
  for (const row of g.treaties) list(row, count, count, 'treaty row')
  for (const [i, f] of g.factions.entries()) {
    if (f && !Object.hasOwn(f, 'finance')) f.finance = newFinance()
    record(
      f,
      'name species government color emblem policy credits ore science tech project ai extinct design leaders finance',
    )
    checkFinance(f.finance!, g.turn)
    for (const value of [f.name, f.species, f.government, f.emblem]) name(value)
    check(typeof f.color === 'string' && /^#[0-9a-f]{6}$/i.test(f.color), 'faction colour')
    check(policies.includes(f.policy) && typeof f.ai === 'boolean', 'faction policy')
    check(typeof f.extinct === 'boolean', 'empire status')
    check(
      integer(f.credits, -1e9, 1e9) && integer(f.ore, -1e9, 1e9) && integer(f.science, 0, 1e9),
      'resources',
    )
    record(f.design, 'hull weapons drive')
    check(
      Object.values(f.design).every(v => integer(v, 1, 5)),
      'ship design',
    )
    roster(f.leaders)
    record(f.tech, research.join(' '))
    check(research.includes(f.project) && research.every(key => integer(f.tech[key], 0, 10)), 'research')
    check(
      g.treaties[i]!.every(
        (r, j) => relations.includes(r) && r === g.treaties[j]![i] && (i !== j || r === 'Peace'),
      ),
      'bilateral treaties',
    )
  }

  const n = g.columns * g.rows
  list(g.systems, n, n, 'systems')
  const centers = new Set<string>()
  for (const s of g.systems) {
    record(s, 'name x y z star planets surveyed', ['works'])
    checkWorks(s.works, true, g)
    name(s.name)
    check(between(s.x, 0, 1) && between(s.y, 0, 1) && between(s.z, -1, 1), 'star position')
    centers.add(s.x + ',' + s.y)
    check(['Gold', 'Blue', 'Red', 'White'].includes(s.star), 'star class')
    list(s.surveyed, 0, count, 'surveys')
    check(
      s.surveyed.every(i => integer(i, 0, count - 1)) && new Set(s.surveyed).size === s.surveyed.length,
      'survey owners',
    )
    list(s.planets, 1, 8, 'planets')
    for (const p of s.planets) {
      let fields = 'name climate size richness orbit phase owner population focus level troops'
      if (p && Object.hasOwn(p, 'charter')) {
        fields += ' charter'
        record(p.charter!, 'holder rank', ['receipts'])
        check(p.charter!.receipts === undefined || integer(p.charter!.receipts, 0, 1e9), 'charter proceeds')
        name(p.charter!.holder)
        check(titles.includes(p.charter!.rank), 'corporate title')
      }
      if (p && Object.hasOwn(p, 'resources')) {
        fields += ' resources'
        record(p.resources!, resources.join(' '))
        check(
          resources.every(k => integer(p.resources![k], 0, 5)),
          'deposit grades',
        )
      }
      if (p && Object.hasOwn(p, 'priority')) {
        fields += ' priority'
        check(priorities.includes(p.priority!), 'job priority')
      }
      if (p && Object.hasOwn(p, 'cohorts')) {
        fields += ' cohorts'
        const c = p.cohorts!
        record(c, 'system size trained upper')
        check(
          systems.includes(c.system) &&
            integer(c.size, 0, 1000) &&
            integer(c.upper, 0, c.size) &&
            integer(c.trained, 0, c.size - c.upper),
          'class membership',
        )
      }
      record(p, fields, ['works'])
      checkWorks(p.works, false, g)
      name(p.name)
      list(p.troops, count, count, 'garrisons')
      check(
        p.troops.every(t => integer(t, 0, 1_000_000)),
        'troop count',
      )
      check(
        climates.includes(p.climate) && integer(p.size, 1, 10) && integer(p.richness, 1, 5),
        'world properties',
      )
      check(between(p.orbit, 0.1, 100) && between(p.phase, 0, 2 * Math.PI), 'orbit')
      check(
        integer(p.owner, -1, count - 1) &&
          integer(p.population, 0, 1000) &&
          economies.includes(p.focus) &&
          integer(p.level, 0, 10),
        'colony',
      )
    }
  }
  check(centers.size === n, 'overlapping star positions')

  const edges = g.systems.map(() => new Set<number>())
  list(g.links, 0, (n * (n - 1)) / 2, 'lanes')
  for (const pair of g.links) {
    list(pair, 2, 2, 'lane endpoints')
    const [a, b] = pair
    check(
      integer(a, 0, n - 1) && integer(b, 0, n - 1) && a !== b && !edges[a]!.has(b),
      'duplicate or invalid lane',
    )
    edges[a]!.add(b)
    edges[b]!.add(a)
  }
  list(g.fleets, 0, 512, 'fleets')
  check(integer(g.nextFleet, 1, Number.MAX_SAFE_INTEGER - 1), 'next fleet ID')
  const ids = new Set<number>()
  for (const f of g.fleets) {
    record(f, 'id name owner at path power', ['science', 'explore'])
    check(
      (f.science === undefined || f.science === true) &&
        (f.explore === undefined || (!!f.science && typeof f.explore === 'boolean')),
      'ship role',
    )
    name(f.name)
    check(integer(f.id, 1, g.nextFleet - 1) && !ids.has(f.id), 'fleet ID')
    ids.add(f.id)
    check(integer(f.owner, 0, count - 1) && integer(f.power, 1, 9999), 'fleet')
    check(integer(f.at, 0, n - 1), 'fleet location')
    list(f.path, 0, n - 1, 'route')
    check(new Set([f.at, ...f.path]).size === f.path.length + 1, 'cyclic route')
    let at = f.at
    for (const hop of f.path) {
      check(edges[at]!.has(hop), 'route crosses a missing lane')
      at = hop
    }
  }
  const assigned = new Set<number>()
  for (const [i, f] of g.factions.entries())
    for (const l of f.leaders) {
      if (l.command === undefined) continue
      const ship = g.fleets.find(v => v.id === l.command)
      check(
        ship?.owner === i && l.role === (ship.science ? 'Scientist' : 'General') && !assigned.has(l.command),
        'ship command',
      )
      assigned.add(l.command)
    }
  return g
}

const terrain = { Gold: 'sand', Blue: 'ocean', Red: 'rock', White: 'snow' }

/** MapSimulator has one city per cell. Display the first settlement and every ship.
 * Campaign-only data stays in the full 4XSimulator save. */
export function toMap(g: Galaxy): string {
  const atlas: Atlas = {
    kind: 'stars',
    columns: g.columns,
    rows: g.rows,
    seed: g.seed,
    stacking: true,
    links: g.links,
    cells: g.systems.map(s => ({
      x: s.x,
      y: s.y,
      elevation: ((s.z + 1) / 2) ** 2,
      terrain: terrain[s.star],
      region: owner(s) + 1,
    })),
    cities: [],
    units: [],
  }
  for (const [i, f] of g.factions.entries()) {
    for (const [cell, s] of g.systems.entries()) {
      if (owner(s) !== i) continue
      const p = s.planets.find(world => world.owner === i)!
      atlas.cities.push({
        id: 'c' + cell,
        cell,
        name: s.name,
        color: f.color,
        population: p.population,
        radius: 1 + p.level,
      })
    }
    for (const fleet of g.fleets) {
      if (fleet.owner !== i) continue
      atlas.units.push({
        id: 'u' + fleet.id,
        cell: fleet.at,
        name: fleet.name,
        color: f.color,
        symbol: 'ship',
        speed: 1 + f.tech.Drives,
        strength: fleet.power,
        route: [],
      })
    }
  }
  const map = new MapProject()
  map.load(JSON.stringify(atlas))
  return map.save()
}

/** Start a scenario from a MapSimulator star chart. A piece's colour identifies its side.
 * A side with ships alone can spend its starting budget to settle. A chart without
 * any pieces keeps the seeded starting factions and fleets. */
export function fromMap(json: string): Galaxy {
  const map = new MapProject()
  map.load(json)
  const { cities, units } = map.state
  if (units.length > 512) throw Error('Use at most 512 units.')
  const colors = [...new Set([...cities, ...units].map(p => p.color.toLowerCase()))]
  if (colors.length > 12) throw Error('Use at most 12 different city and unit colours.')
  const g = populate(map, colors.length || 4)
  if (colors.length) {
    for (const s of g.systems) {
      s.surveyed = []
      for (const p of s.planets) {
        p.owner = -1
        p.population = p.level = 0
      }
    }
    const label = (text: string) => text.trim().slice(0, 48)
    const survey = (at: number, side: number) => {
      const visited = g.systems[at]!.surveyed
      if (!visited.includes(side)) visited.push(side)
    }
    g.fleets = []
    g.nextFleet = 1
    colors.forEach((color, i) => {
      g.factions[i]!.color = color
    })
    for (const city of cities) {
      const s = g.systems[city.cell]!
      const p = s.planets[0]!
      s.name = label(city.name)
      p.owner = colors.indexOf(city.color.toLowerCase())
      p.population = Math.max(1, Math.min(city.population, 1000))
      p.level = Math.max(0, Math.min(10, Math.round(city.radius) - 1))
      survey(city.cell, p.owner)
    }
    for (const unit of units) {
      const side = colors.indexOf(unit.color.toLowerCase())
      g.fleets.push({
        id: g.nextFleet++,
        name: label(unit.name),
        owner: side,
        at: unit.cell,
        power: Math.max(1, Math.min(9999, Math.round(unit.strength))),
        path: [],
      })
      survey(unit.cell, side)
    }
    g.log = []
  }
  note(g, 'MapSimulator chart imported · ' + g.systems.length + ' systems and ' + g.links.length + ' lanes.')
  return readGalaxy(JSON.stringify(g))
}
