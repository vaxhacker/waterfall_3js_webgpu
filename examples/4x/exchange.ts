import { validBlend } from '@4xsimulator/sdk/diet'
import { checkDecrees } from '@4xsimulator/sdk/decrees'
import { validSurface } from '@4xsimulator/sdk/surface'
import { plans, cost } from '@4xsimulator/sdk/colonies'
import { readCodex } from '@4xsimulator/sdk/culture'
import { hereditary, laws, doctrines } from '@4xsimulator/sdk/lineage'
import { cards, decks, validTree } from '@4xsimulator/sdk/privileges'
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
    record(leader, 'name role age skill experience trait portrait active', ['command', 'person'])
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
    ['archive', 'awards', 'wars', 'decade'],
  )
  if (g.awards !== undefined) {
    list(g.awards, 0, 64, 'achievements')
    check(
      g.awards.every(n => integer(n, -1, g.turn)),
      'earned date',
    )
  }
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
  const n = g.columns * g.rows
  const count = g.factions.length
  if (g.decade !== undefined) {
    const d = g.decade
    record(d, 'start realm rival answers chronicle')
    check(integer(d.start, 0, g.turn), 'decade start')
    check(
      integer(d.realm, 0, count - 1) && integer(d.rival, 0, count - 1) && d.realm !== d.rival,
      'decade realms',
    )
    list(d.answers, 0, 10, 'decade answers')
    check(
      d.answers.every(answer => integer(answer, 0, 2)),
      'petition choice',
    )
    list(d.chronicle, 0, 160, 'decade chronicle')
    check(
      d.chronicle.every(line => typeof line === 'string' && line.length >= 1 && line.length <= 500),
      'decade entry',
    )
  }
  if (g.wars !== undefined) {
    list(g.wars, 0, 130, 'wars')
    const active = new Set<string>()
    for (const w of g.wars) {
      record(w, 'attacker defender system planet cause start end settlement truce initial')
      const key = [w.attacker, w.defender].sort().join('/')
      check(
        integer(w.attacker, 0, count - 1) &&
          integer(w.defender, 0, count - 1) &&
          w.attacker !== w.defender &&
          integer(w.cause, 0, 5) &&
          integer(w.initial, -40, 40),
        'war parties',
      )
      check(
        (w.system === -1 && w.planet === -1) ||
          (integer(w.system, 0, n - 1) &&
            integer(w.planet, 0, 7) &&
            !!g.systems[w.system]?.planets[w.planet]),
        'war goal',
      )
      check(
        integer(w.start, 0, g.turn) &&
          integer(w.truce, 0, Number.MAX_SAFE_INTEGER) &&
          (w.end === -1
            ? w.settlement === -1 &&
              w.truce === 0 &&
              g.treaties[w.attacker]?.[w.defender] === 'War' &&
              !active.has(key)
            : integer(w.end, w.start, g.turn) && integer(w.settlement, 0, 3) && w.truce >= w.end),
        'war dates',
      )
      if (w.end === -1) active.add(key)
    }
  }
  const legacy = g.factions.map(f => !f?.finance?.society?.institutions)
  check(integer(g.player, 0, count - 1), 'selected empire')
  check(typeof g.observer === 'boolean', 'observer mode')
  list(g.treaties, count, count, 'treaties')
  for (const row of g.treaties) list(row, count, count, 'treaty row')
  for (const [i, f] of g.factions.entries()) {
    if (f && !Object.hasOwn(f, 'finance')) f.finance = newFinance()
    record(
      f,
      'name species government color emblem policy credits ore science tech project ai extinct design leaders finance',
      [
        'codex',
        'charters',
        'engine',
        'airship',
        'crossing',
        'ministers',
        'nominee',
        'blend',
        'lastFeast',
        'vault',
        'caravan',
        'capital',
        'luxuries',
        'council',
        'visits',
        'contacts',
        'laurels',
        'games',
        'liege',
        'autonomy',
        'decrees',
      ],
    )
    if (f.charters !== undefined) check(validTree(f.charters), 'realm civics')
    if (f.crossing !== undefined) check([1, 3, 6, 12].includes(f.crossing), 'crossing')
    if (f.engine !== undefined) {
      record(f.engine, 'deck cards')
      list(f.engine.cards, 4, 4, 'punch cards')
      check(
        integer(f.engine.deck, 0, decks.length - 1) &&
          f.engine.cards.every(k => integer(k, 0, cards.length - 1)),
        'analytical engine',
      )
    }
    if (f.autonomy !== undefined) check(integer(f.autonomy, 0, 63), 'autonomy permissions')
    checkDecrees(g, i)
    if (f.liege !== undefined) {
      const seen = new Set([i])
      let current: number | undefined = f.liege
      while (current !== undefined) {
        check(
          integer(current, 0, count - 1) && !seen.has(current) && !g.factions[current]!.extinct && !f.extinct,
          'fealty cycle or inactive realm',
        )
        seen.add(current)
        current = g.factions[current]!.liege
      }
    }
    if (f.capital !== undefined) {
      list(f.capital, 2, 2, 'capital')
      check(integer(f.capital[0], 0, n - 1) && integer(f.capital[1], 0, 7), 'capital address')
    }
    if (f.luxuries !== undefined) {
      list(f.luxuries, 8, 8, 'luxuries')
      check(
        f.luxuries.every(v => integer(v, 0, 1e9)),
        'luxury stock',
      )
    }
    if (f.laurels !== undefined) check(integer(f.laurels, 0, 1e9), 'tournament wins')
    // Before the two office lists were separated, saves with capitals stored
    // their officer council in ministers. Court-only saves had no capitals.
    if (f.council === undefined && f.capital !== undefined) {
      if (f.ministers !== undefined) list(f.ministers, 4, 4, 'legacy council')
      f.council = f.ministers ?? 'auto'
      delete f.ministers
    }
    if (f.council !== undefined && f.council !== 'auto') {
      list(f.council, 4, 4, 'council')
      const ids = f.council.filter(v => v !== -1)
      check(ids.every(v => integer(v, 0, 1e6)) && new Set(ids).size === ids.length, 'council appointments')
    }
    if (f.contacts !== undefined) {
      list(f.contacts, 0, 100000, 'contacts')
      check(
        f.contacts.every(v => integer(v, 0, 100000)),
        'contact',
      )
    }
    if (f.visits !== undefined) {
      const v = f.visits
      record(v, 'traveler system planet at purpose returning legs guard', ['contest'])
      if (v.contest !== undefined) check(integer(v.contest, 0, 2), 'tournament discipline')
      list(v.legs, 0, n, 'itinerary')
      check(
        integer(v.traveler, 0, 1e6) &&
          integer(v.system, 0, n - 1) &&
          integer(v.planet, 0, 7) &&
          integer(v.at, 0, n - 1) &&
          integer(v.purpose, 0, 2) &&
          integer(v.guard, 0, 8) &&
          typeof v.returning === 'boolean' &&
          v.legs.every(k => integer(k, 0, n - 1)),
        'court journey',
      )
    }
    if (f.codex !== undefined) readCodex(g, i, f.codex)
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

  list(g.systems, n, n, 'systems')
  const centers = new Set<string>()
  for (const s of g.systems) {
    record(s, 'name x y z star planets surveyed', ['works', 'deposits', 'claim', 'explored'])
    if (s.claim !== undefined) check(integer(s.claim, -1, count - 1), 'territory')
    if (s.explored !== undefined) {
      list(s.explored, 0, count, 'explored')
      check(
        s.explored.every(v => integer(v, 0, count - 1)) && new Set(s.explored).size === s.explored.length,
        'survey reports',
      )
    }
    if (s.deposits !== undefined) {
      list(s.deposits, 5, 5, 'system resources')
      check(
        s.deposits.every(n => integer(n, 0, 5)),
        'system grade',
      )
    }
    checkWorks(s.works, true, g)
    name(s.name)
    check(between(s.x, 0, 1) && between(s.y, 0, 1) && between(s.z, -1, 1), 'star position')
    centers.add(s.x + ',' + s.y)
    check(['Gold', 'Blue', 'Red', 'White', 'Amber', 'Pulsar', 'Binary'].includes(s.star), 'star class')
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
      if (p && Object.hasOwn(p, 'luxury')) {
        fields += ' luxury'
        check(integer(p.luxury!, 0, 3), 'luxury deposit')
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
      record(p, fields, [
        'works',
        'faith',
        'levied',
        'siege',
        'subtype',
        'construction',
        'cleared',
        'surface',
        'terrainSeed',
      ])
      if (p.terrainSeed !== undefined) check(integer(p.terrainSeed, 0, 4294967295), 'terrain seed')
      if (p.surface !== undefined) check(validSurface(p.surface, p.climate), 'planet surface')
      if (p.subtype !== undefined) check(integer(p.subtype, 0, 1), 'terrain type')
      if (p.cleared !== undefined) {
        list(p.cleared, 0, 6, 'cleared')
        check(
          p.cleared.every(k => integer(k, 1, 6)) && new Set(p.cleared).size === p.cleared.length,
          'cleared terrain',
        )
      }
      if (p.siege !== undefined) {
        record(p.siege, 'attacker progress stance round')
        const { attacker, progress, stance, round } = p.siege
        check(
          integer(attacker, 0, count - 1) &&
            integer(progress, 0, 99) &&
            integer(stance, 0, 2) &&
            integer(round, 0, g.turn),
          'siege',
        )
      }

      if (p.levied !== undefined) check(integer(p.levied, 0, g.turn), 'levy month')
      if (p.faith !== undefined)
        check(integer(p.faith, 0, (g.archive?.faiths.length ?? 0) - 1), 'planetary faith')
      checkWorks(p.works, false, g)
      if (p.construction !== undefined) {
        list(p.construction, 0, 11, 'building queue')
        const kinds = new Set(p.works?.map(v => v.kind) ?? [])
        for (const item of p.construction) {
          record(item, 'kind remaining')
          check(
            p.owner >= 0 &&
              plans.some(k => k === item.kind) &&
              !kinds.has(item.kind) &&
              integer(item.remaining, 1, cost(item.kind).months) &&
              !p.cleared?.includes(Number(item.kind.slice(6))),
            'building queue',
          )
          kinds.add(item.kind)
        }
      }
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
    record(f, 'id name owner at path power', [
      'science',
      'explore',
      'site',
      'marines',
      'banner',
      'passage',
      'pods',
      'mining',
    ])
    if (f.passage !== undefined) check(integer(f.passage, 0, 11), 'passage')
    if (f.mining !== undefined) check(f.mining === true && !f.science && !f.pods && !f.marines, 'mining ship')
    if (f.pods !== undefined) check(integer(f.pods, 0, 99) && !f.science, 'colony pods')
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
    if (f.site !== undefined)
      check(integer(f.site, -5, g.systems[f.at]!.planets.length - 1), 'fleet location')
    if (f.marines !== undefined) check(integer(f.marines, 0, 1e9), 'troop transport')
    if (f.banner !== undefined) name(f.banner)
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
  for (const [i, f] of g.factions.entries()) {
    const v = f.visits
    if (v)
      check(
        !!g.systems[v.system]?.planets[v.planet] && g.archive?.people[v.traveler]?.realm === i,
        'journey endpoint',
      )
    if (f.games !== undefined) {
      list(f.games, 0, 12, 'tournament history')
      for (const game of f.games) {
        record(game, 'turn venue contest standings')
        name(game.venue)
        check(integer(game.turn, 0, g.turn) && integer(game.contest, 0, 2), 'tournament date or discipline')
        list(game.standings, 1, 8, 'standings')
        for (const row of game.standings) {
          record(row, 'person points')
          check(
            integer(row.person, 0, 100000) && !!g.archive?.people[row.person] && integer(row.points, 0, 1000),
            'contestant',
          )
        }
      }
    }
    if (f.contacts)
      check(
        f.contacts.every(id => !!g.archive?.people[id]),
        'contact identity',
      )
    if (Array.isArray(f.council))
      check(
        f.council.every(
          id => id === -1 || (g.archive?.people[id]?.realm === i && f.leaders.some(l => l.person === id)),
        ),
        'council identity',
      )
  }
  if (g.archive !== undefined) {
    checkArchive(g)
    for (const t of g.archive.titles) {
      const f = g.factions[t.realm]!
      if (t.seat >= 0 || !legacy[t.realm] || !hereditary(f.government)) continue
      const v = f.finance!.society.institutions.policy
      v.government = 'Monarchy'
      if (t.holder >= 0) v.dynasty = ('House ' + g.archive.people[t.holder]!.house).slice(0, 48)
    }
  }
  for (const [i, f] of g.factions.entries()) {
    if (f.vault !== undefined) {
      list(f.vault, 4, 4, 'luxuries')
      check(
        f.vault.every(n => integer(n, 0, 1e9)),
        'luxury reserves',
      )
    }
    if (f.caravan !== undefined) {
      const c = f.caravan
      record(c, 'partner out back progress deliveries losses')
      check(
        integer(c.partner, 0, count - 1) &&
          c.partner !== i &&
          integer(c.out, 0, 3) &&
          integer(c.back, 0, 3) &&
          c.back !== c.out &&
          integer(c.progress, 0, 720) &&
          integer(c.deliveries, 0, g.turn) &&
          integer(c.losses, 0, g.turn),
        'trade route',
      )
    }
    const subject = (k: number) =>
      Number.isInteger(k) &&
      g.archive?.people[k]?.realm === i &&
      g.archive.people[k]!.died === null &&
      g.turn - g.archive.people[k]!.born >= 216
    if (f.ministers !== undefined) {
      list(f.ministers, 4, 4, 'ministries')
      const filled = f.ministers.filter(k => k !== -1)
      check(new Set(filled).size === filled.length && filled.every(subject), 'appointments')
    }
    if (f.nominee !== undefined) check(subject(f.nominee), 'nominee')
    if (f.lastFeast !== undefined) check(integer(f.lastFeast, 0, g.turn), 'feast')
    if (f.blend !== undefined) check(validBlend(f.blend), 'elements')
    const ship = f.airship
    if (ship === undefined) continue
    record(ship, 'name at home host passenger stage elapsed months path')
    name(ship.name)
    list(ship.path, 0, n - 1, 'airship itinerary')
    const star = (k: number) => integer(k, 0, n - 1)
    const docked = ship.stage === 'Docked'
    check(
      !f.extinct &&
        star(ship.at) &&
        star(ship.home) &&
        ship.path.every(star) &&
        new Set([ship.at, ...ship.path]).size === ship.path.length + 1 &&
        ['Docked', 'Outward', 'Audience', 'Returning'].includes(ship.stage) &&
        integer(ship.months, 2, 12) &&
        integer(ship.elapsed, 0, ship.months - 1) &&
        (docked
          ? ship.host === -1 && ship.passenger === -1 && ship.at === ship.home
          : integer(ship.host, 0, count - 1) &&
            ship.host !== i &&
            ((ship.passenger === -1 && ship.stage === 'Returning') ||
              (Number.isInteger(ship.passenger) &&
                g.archive?.people[ship.passenger]?.realm === i &&
                g.turn - g.archive.people[ship.passenger]!.born >= 216 &&
                !f.leaders.some(l => l.person === ship.passenger && l.command !== undefined)))) &&
        (!(docked || ship.stage === 'Audience') || (!ship.path.length && !ship.elapsed)),
      'airship',
    )
  }
  return g
}

const terrain = {
  Amber: 'rock',
  Pulsar: 'ocean',
  Binary: 'sand',
  Gold: 'sand',
  Blue: 'ocean',
  Red: 'rock',
  White: 'snow',
}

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

function checkArchive(g: Galaxy) {
  const a = g.archive!
  record(a, 'people unions titles states faiths illness inheritance families', ['courtship'])
  if (a.courtship !== undefined) check(a.courtship === 'realm' || a.courtship === 'galaxy', 'courtship')
  const valid = (id: number) => integer(id, 0, a.people.length - 1)
  const realm = (id: number) => integer(id, 0, g.factions.length - 1)
  const turn = (n: number) => integer(n, 0, g.turn)
  const faith = (id: number) => integer(id, 0, a.faiths.length - 1)
  const flag = (b: boolean) => typeof b === 'boolean'
  check([a.families, a.illness, a.inheritance].every(flag), 'dynasty options')
  list(a.people, 1, 100000, 'family records')
  list(a.states, g.factions.length, g.factions.length, 'state faiths')
  list(a.faiths, 1, 256, 'religions')
  check(a.states.every(faith), 'state religion')
  for (const item of a.faiths) {
    record(item, 'name doctrine head office')
    name(item.name)
    name(item.office)
    check(doctrines.includes(item.doctrine) && (item.head === -1 || valid(item.head)), 'faith')
  }
  for (const [id, p] of a.people.entries()) {
    record(p, 'name house realm born died portrait faith parents adopted legitimate health ill pregnancy', [
      'virtues',
      'memories',
      'element',
    ])
    if (p.element !== undefined) check(integer(p.element, 0, 7), 'personal element')
    if (p.memories !== undefined) {
      list(p.memories, 0, 16, 'memories')
      for (const m of p.memories) {
        record(m, 'of change reason turn')
        name(m.reason)
        check(valid(m.of) && integer(m.turn, 0, g.turn) && integer(m.change, -100, 100), 'memory')
      }
    }
    if (p.virtues !== undefined) check(validTree(p.virtues), 'ruler civics')
    name(p.name)
    name(p.house)
    check(
      realm(p.realm) &&
        integer(p.born, -100000, g.turn) &&
        (p.died === null || integer(p.died, p.born, g.turn)) &&
        integer(p.portrait, 0, 11) &&
        faith(p.faith) &&
        flag(p.legitimate) &&
        flag(p.ill) &&
        integer(p.health, 0, 100) &&
        (p.died === null) === p.health > 0,
      'person',
    )
    for (const pair of [p.parents, p.adopted]) {
      list(pair, 0, 2, 'parents')
      check(new Set(pair).size === pair.length && pair.every(n => valid(n) && n !== id), 'family ties')
    }
    const b = p.pregnancy
    if (b !== null) {
      record(b, 'other due legitimate')
      check(
        p.died === null &&
          valid(b.other) &&
          b.other !== id &&
          flag(b.legitimate) &&
          integer(b.due, g.turn + 1, g.turn + 9),
        'pregnancy',
      )
    }
  }
  const visited = new Set<number>(),
    path = new Set<number>()
  function visit(k: number) {
    if (visited.has(k)) return
    check(!path.has(k) && path.size < 512, 'ancestry cycle')
    path.add(k)
    const p = a.people[k]!
    for (const i of [...p.parents, ...p.adopted]) visit(i)
    path.delete(k)
    visited.add(k)
  }
  for (const i of a.people.keys()) visit(i)
  const roster = new Set<number>()
  g.factions.forEach((f, i) => {
    for (const l of f.leaders) {
      const k = l.person
      check(
        k !== undefined &&
          valid(k) &&
          !roster.has(k) &&
          a.people[k]!.realm === i &&
          a.people[k]!.died === null,
        'officer identity',
      )
      roster.add(k!)
    }
  })
  const married = new Set<number>()
  list(a.unions, 0, 100000, 'marriages')
  for (const u of a.unions) {
    record(u, 'a b from end reason')
    check(
      valid(u.a) &&
        valid(u.b) &&
        u.a !== u.b &&
        turn(u.from) &&
        (u.end === null
          ? u.reason === ''
          : turn(u.end) && u.end >= u.from && ['Divorce', 'Widowed'].includes(u.reason)),
      'marriage',
    )
    if (u.end === null)
      for (const id of [u.a, u.b]) {
        check(!married.has(id) && a.people[id]!.died === null, 'spouse')
        married.add(id)
      }
  }
  list(a.titles, 0, 10000, 'titles')
  for (const t of a.titles) {
    record(t, 'name realm holder law seat world reigns', ['oath'])
    if (t.oath !== undefined) {
      record(t.oath, 'tax levy loyalty coffers')
      check(
        t.seat >= 0 &&
          [t.oath.tax, t.oath.levy, t.oath.loyalty].every(n => integer(n, 0, 100)) &&
          integer(t.oath.coffers, 0, 1e9),
        'feudal contract',
      )
    }
    name(t.name)
    check(
      realm(t.realm) &&
        laws.includes(t.law) &&
        (t.holder === -1 || (valid(t.holder) && a.people[t.holder]!.died === null)) &&
        (t.seat === -1
          ? t.world === -1
          : !!g.systems[t.seat] && (t.world === -1 || !!g.systems[t.seat]?.planets[t.world])),
      'title',
    )
    list(t.reigns, 1, 100000, 'reigns')
    for (const r of t.reigns) {
      record(r, 'person turn')
      check((r.person === -1 || valid(r.person)) && turn(r.turn), 'reign')
    }
    check(t.reigns.at(-1)!.person === t.holder, 'last ruler')
  }
}
