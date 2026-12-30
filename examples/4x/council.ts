import { settlePod } from '@4xsimulator/sdk/colonies'
import { truce, warBetween, declare, peace } from '@4xsimulator/sdk/fealty'
import { capital } from '@4xsimulator/sdk/domains'
import { doctrine, elements, ruler } from '@4xsimulator/sdk/diet'
import { marriageTie } from '@4xsimulator/sdk/lineage'
import { liveable } from '@4xsimulator/sdk/works'
import { note, relations, research, type Galaxy, type Faction, type Planet } from '@4xsimulator/sdk/model'
import {
  fleetCost,
  monthlyIncome,
  settlementCost,
  troopCost,
  upgrade,
  upgradeCost,
} from '@4xsimulator/sdk/economy'
import { buildCost, buildFleet, order, strength } from '@4xsimulator/sdk/fleet'

// Saved bit positions. Older realms delegate every council decision.
export const councilPowers = {
  diplomacy: 1,
  priorities: 2,
  settlement: 4,
  construction: 8,
  orders: 16,
  garrisons: 32,
} as const
export const fullAutonomy = Object.values(councilPowers).reduce<number>((mask, bit) => mask | bit, 0)

export function treaty(g: Galaxy, other: number, status: (typeof relations)[number]): void {
  setRelation(g, g.player, other, status)
}

/** Edit two independent delegations without changing which empire is selected on the bridge. */
export function setRelation(
  g: Galaxy,
  me: number,
  other: number,
  status: (typeof relations)[number],
  announce = true,
) {
  if (!Number.isInteger(me) || !g.factions[me]) throw Error('Choose a delegation.')
  if (!Number.isInteger(other) || !g.factions[other] || me === other) throw Error('Choose another empire.')
  if (g.factions[me]!.extinct || g.factions[other]!.extinct) throw Error('Choose two active empires.')
  if (!relations.includes(status)) throw Error('Choose Peace, Trade or War.')
  if (g.treaties[me]![other] === status) return
  if (status === 'War') {
    const [i, j] = capital(g, other) ?? [-1, -1]
    declare(g, me, other, 5, i, j, true)
    return
  }
  if (warBetween(g, me, other)) peace(g, me, other, 3, 12, true)
  g.treaties[me]![other] = status
  g.treaties[other]![me] = status
  if (!announce) return
  const action = status === 'Trade' ? 'signed a trade pact with' : 'agreed to peace with'
  note(g, `${g.factions[me]!.name} ${action} ${g.factions[other]!.name}.`)
}

interface ContactPattern {
  name: string
  relation(a: number, b: number, count: number): (typeof relations)[number]
}

export const contactPatterns: readonly ContactPattern[] = [
  { name: 'Peace everywhere', relation: () => 'Peace' },
  {
    name: 'Trade ring',
    relation: (a, b, count) => (b === a + 1 || (a === 0 && b === count - 1) ? 'Trade' : 'Peace'),
  },
  {
    name: 'Rival blocs',
    relation: (a, b, count) => (a < Math.ceil(count / 2) && b >= Math.ceil(count / 2) ? 'War' : 'Trade'),
  },
]

export function designContacts(g: Galaxy, pattern: ContactPattern) {
  const ids = g.factions.flatMap((f, i) => (f.extinct ? [] : [i]))
  for (const [x, i] of ids.entries())
    for (let y = x + 1; y < ids.length; y++) {
      setRelation(g, i, ids[y]!, pattern.relation(x, y, ids.length), false)
    }
  note(g, 'Council adopted ' + pattern.name + ' across ' + ids.length + ' empires.')
}

export function delegationStats(g: Galaxy, index: number) {
  const holdings: { system: number; planet: number; p: Planet }[] = []
  for (const [system, s] of g.systems.entries())
    for (const [planet, p] of s.planets.entries()) {
      if (p.owner === index) holdings.push({ system, planet, p })
    }
  const fleets = g.fleets.filter(f => f.owner === index && !f.science && !f.mining)
  const systems = new Set(holdings.map(h => h.system))
  const power = fleets.reduce((total, f) => total + strength(g, f), 0)
  return { holdings, systems, fleets, power }
}

type Standing = ReturnType<typeof delegationStats>

// Shortest jump distances for all potential orders, including edited and disconnected charts.
function distances(edges: number[][], sources: Iterable<number>) {
  const depth = edges.map(() => Infinity)
  const queue = Array.from(sources)
  for (const id of queue) depth[id] = 0
  for (const from of queue)
    for (const to of edges[from]!) {
      if (depth[to] !== Infinity) continue
      depth[to] = depth[from]! + 1
      queue.push(to)
    }
  return depth
}

// A sovereign steers delegated decisions in First Decade. The realm keeps
// its own policy (and economic bonuses) across elections and successions.
const ambitions = {
  Fe: ['Warlord', 'Arm the marches', 'Iron favours strong garrisons and contests weak borders.'],
  Sn: ['Merchant', 'Broker a lasting peace', 'Tin seeks peace and trade instead of starting wars.'],
  Ag: ['Pioneer', 'Open pilgrim roads', 'Silver favours fast drives and trade at pilgrim ports.'],
  Hg: ['Scholar', 'Endow the academies', 'Mercury turns new colonies into centres of research.'],
  Au: ['Merchant', 'Enrich the dynasty', 'Gold favours a single trading partner and wealthy new ports.'],
  Cu: ['Pioneer', 'Charter free towns', 'Copper favours fast expeditions and industrial colonies.'],
  P: ['Merchant', 'Link foreign ports', 'Phosphorus seeks up to three trading partners.'],
  Sb: ['Scholar', 'Keep the realm independent', 'Antimony avoids new treaties and foreign wars.'],
} as const

/** Read-only intent shared by the diplomatic desk, previews and monthly orders. */
export function councilIntent(
  g: Galaxy,
  id: number,
  atWar = g.treaties[id]!.includes('War') &&
    g.systems.some(s => s.planets.some(p => g.treaties[id]![p.owner] === 'War')),
) {
  const f = g.factions[id]!
  const holder = g.decade ? ruler(g, id) : -1
  const person = g.archive?.people[holder]
  const element = person && person.died === null ? elements[doctrine(g, holder)] : undefined
  const symbol = element?.[0]
  const ambition = symbol && ambitions[symbol]
  const style = ambition ? ambition[0] : f.policy
  const debt = f.credits < 0 || f.ore < 0
  const pacifist = symbol === 'Sn'
  const isolated = symbol === 'Sb'
  const armed = style === 'Warlord'
  const tradeLimit = style === 'Merchant' && symbol !== 'Au' ? 3 : 1
  const priority = atWar || armed ? 'Weapons' : style === 'Pioneer' ? 'Drives' : 'Habitats'
  const project =
    f.tech[priority] < 4 ? priority : research.reduce((a, b) => (f.tech[a] <= f.tech[b] ? a : b))
  let focus: Planet['focus'] =
    style === 'Scholar' ? 'Research' : style === 'Merchant' || symbol === 'Ag' ? 'Trade' : 'Industry'
  let aim: string = ambition?.[1] ?? f.policy + ' policy'
  let reason: string = ambition?.[2] ?? 'The standing policy directs the council.'
  if (debt) {
    aim = 'Restore reserves'
    if (ambition) focus = f.credits < f.ore ? 'Trade' : 'Industry'
    reason =
      'The treasury holds ' +
      f.credits +
      ' mana and ' +
      f.ore +
      ' ore. Debt halts growth and impairs research.'
  } else if (atWar) {
    aim = pacifist ? 'Seek a truce' : 'Defend the realm'
    reason = pacifist
      ? 'Tin favours peace at the next diplomatic review.'
      : 'War gives weapons research and the defence of frontier worlds precedence.'
    if (ambition) focus = 'Industry'
  }
  const review = g.turn + 12 - (((g.turn % 12) + id) % 12)
  return {
    holder,
    element,
    style,
    aim,
    reason,
    project,
    focus,
    armed,
    pacifist,
    isolated,
    debt,
    tradeLimit,
    review,
  }
}

function negotiate(g: Galaxy, edges: number[][], nation: Standing, protectedRealm: number) {
  const me = g.player
  const { tradeLimit, debt, pacifist, isolated, armed } = councilIntent(g, me)
  const states = g.treaties[me]!
  // A rival can declare war unilaterally. In First Decade both courts must
  // delegate diplomacy before the simulation can sign a pact or truce.
  const consents = (other: number, trade: boolean) => {
    if (!g.decade) return true
    const f = g.factions[other]!
    if (!councilActive(g, other, protectedRealm) || !((f.autonomy ?? fullAutonomy) & councilPowers.diplomacy))
      return false
    const partner = councilIntent(g, other, false)
    return !trade || partner.debt || !partner.isolated
  }
  const depth = distances(edges, nation.systems)
  const rivals = g.factions
    .flatMap((envoy, other) => {
      if (other === me || envoy.extinct) return []
      const rival = delegationStats(g, other)
      const hops = Math.min(...Array.from(rival.systems, id => depth[id]!))
      return Number.isFinite(hops) ? [{ other, hops, rival, linked: !!marriageTie(g, me, other) }] : []
    })
    .sort((a, b) => a.hops - b.hops || a.rival.power - b.rival.power)
  const front = rivals.find(r => states[r.other] === 'War')
  if (front) {
    if (front.other === protectedRealm || !g.factions[front.other]!.ai || !consents(front.other, false))
      return
    if (front.linked || pacifist || debt || nation.power * 3 < front.rival.power)
      treaty(g, front.other, 'Peace')
    return
  }
  if (isolated && !debt) return
  const partner = rivals.find(v => v.linked && states[v.other] === 'Peace' && consents(v.other, true))
  if (partner) {
    treaty(g, partner.other, 'Trade')
    return
  }
  // Respect trading partners. Warlords contest borders, others check runaway expansion.
  const target = rivals.find(
    ({ other, hops, rival }) =>
      states[other] === 'Peace' &&
      !truce(g, me, other) &&
      hops <= 3 &&
      nation.power >= rival.power &&
      nation.power > 0 &&
      (armed || rival.systems.size >= g.systems.length / 4),
  )
  if (!debt && !pacifist && target && g.turn >= 6) treaty(g, target.other, 'War')
  else if ((debt || !armed) && states.filter(s => s === 'Trade').length < tradeLimit) {
    const ally = rivals.find(
      ({ other }) =>
        states[other] === 'Peace' && consents(other, true) && (debt || !councilIntent(g, other, false).armed),
    )
    if (ally) treaty(g, ally.other, 'Trade')
  }
}

function canPay(f: Faction, cost: { credits: number; ore: number }) {
  return f.credits >= cost.credits && f.ore >= cost.ore
}

// A deficit prompts a gradual shift toward the missing resource. Preserve the
// designer's deployments. Debt is serviced by production or outside aid.
function rebalance(g: Galaxy, nation: Standing, income: ReturnType<typeof monthlyIncome>) {
  const f = g.factions[g.player]!
  const credits = Math.min(0, f.credits) + 3 * Math.min(0, income.credits - 1)
  const ore = Math.min(0, f.ore) + 3 * Math.min(0, income.ore - 1)
  if (!credits && !ore) return
  const focus = credits < ore ? 'Trade' : 'Industry'
  const { holdings } = nation
  const site =
    holdings.find(({ p }) => p.focus === 'Research') ??
    (holdings.length > 1 && credits && ore && holdings.filter(({ p }) => p.focus !== focus).length === 1
      ? undefined
      : holdings.find(({ p }) => p.focus !== focus))
  if (site) {
    site.p.focus = focus
    note(g, f.name + ' redirected ' + site.p.name + ' to ' + focus + ' to cover a shortfall.')
  }
}

function reinforce(
  g: Galaxy,
  nation: Standing,
  edges: number[][],
  front: boolean[],
  armed: boolean,
  income: ReturnType<typeof monthlyIncome>,
) {
  const me = g.player
  const f = g.factions[me]!
  let best = 0
  let choice: Standing['holdings'][number] | undefined
  for (const site of nation.holdings) {
    const { system, p } = site
    const border = front[system] || edges[system]!.some(i => front[i])
    // Soldiers cannot outnumber the local population in AI deployments.
    const goal = Math.min(p.population, border ? 36 : armed ? 16 : 8)
    const remaining = p.population - p.troops.reduce((sum, count) => sum + count, 0)
    const priority = Math.min(remaining, goal - p.troops[me]!)
    if (priority > best) {
      best = priority
      choice = site
    }
  }
  if (!choice) return
  const p = choice.p
  const deployed = p.troops[me]!
  const addition = Math.min(8, best)
  const previous = troopCost(deployed)
  const next = troopCost(deployed + addition)
  // Cover three months of the added cost even without any new local trade.
  const credits = next.credits - previous.credits,
    ore = next.ore - previous.ore
  if (income.credits <= credits || income.ore <= ore || !canPay(f, { credits: credits * 3, ore: ore * 3 }))
    return
  p.troops[me] = deployed + addition
  note(g, f.name + ' sent ' + addition + ' troops to ' + p.name + '.')
}

function govern(g: Galaxy, edges: number[][], protectedRealm: number) {
  const me = g.player
  const f = g.factions[me]!
  const powers = f.autonomy ?? fullAutonomy
  if (!powers) return
  const nation = delegationStats(g, me)
  const { systems, fleets, holdings } = nation
  if (!systems.size && !fleets.length) return
  const month = (g.turn % 12) + me
  if (powers & councilPowers.diplomacy && systems.size && month % 12 === 0)
    negotiate(g, edges, nation, protectedRealm)
  const enemy = (i: number) => g.treaties[me]![i] === 'War'
  const front = g.systems.map(s => s.planets.some(p => enemy(p.owner)))
  const atWar = front.includes(true)
  const intent = councilIntent(g, me, atWar)
  if (powers & councilPowers.priorities) f.project = intent.project
  // Release the colony reserve when the council cannot spend it.
  const cost = powers & councilPowers.settlement ? settlementCost(f) : { credits: 0, ore: 0 }
  const build = !!(powers & councilPowers.construction)
  const recruit = !!(powers & councilPowers.garrisons)
  // Avoid ordering a fleet on top of a new troop deployment in the same budget.
  const limit = Math.min(8, (atWar || intent.armed ? 3 : 1) + Math.ceil(systems.size / 4))
  if (
    systems.size &&
    (build || recruit || powers & councilPowers.priorities) &&
    (month % 3 === 0 || !fleets.length)
  ) {
    const income = monthlyIncome(g, me)
    if (powers & councilPowers.priorities) rebalance(g, nation, income)
    const expand =
      build && fleets.length < limit && g.fleets.length < 512 && g.nextFleet < Number.MAX_SAFE_INTEGER - 1
    let groups = 0
    if (expand)
      for (let n = atWar ? 3 : 1; n > 0; n--) {
        const upkeep = fleetCost(f, n * buildCost.power)
        if (income.credits < upkeep.credits || income.ore < upkeep.ore) continue
        const reserve = fleets.length > 0 && !atWar
        if (
          canPay(f, {
            credits: n * buildCost.credits + (reserve ? cost.credits : 0),
            ore: n * buildCost.ore + (reserve ? cost.ore : 0),
          })
        ) {
          groups = n
          break
        }
      }
    if (groups) {
      const yard = holdings.reduce((a, b) => (a.p.level >= b.p.level ? a : b))
      buildFleet(g, yard.system, 'Flotilla ' + g.nextFleet, groups)
    } else if (recruit) reinforce(g, nation, edges, front, intent.armed, income)
  }

  if (fleets.length && powers & (councilPowers.orders | councilPowers.settlement))
    expeditions(g, edges, nation, front, powers, intent.focus)
  if (build && holdings.length && month % 3 === 0) {
    const site = holdings.reduce((a, b) => (a.p.level <= b.p.level ? a : b))
    if (site.p.level >= 10) return
    const bill = upgradeCost(site.p)
    if (canPay(f, { credits: bill.credits + cost.credits, ore: bill.ore + cost.ore }))
      upgrade(g, site.system, site.planet)
  }
}

function expeditions(
  g: Galaxy,
  edges: number[][],
  nation: Standing,
  front: boolean[],
  powers: number,
  focus: Planet['focus'],
) {
  const me = g.player
  const f = g.factions[me]!
  const { systems, fleets } = nation
  const settle = !!(powers & councilPowers.settlement)
  const dispatch = !!(powers & councilPowers.orders)
  const atWar = front.includes(true)
  // Without settlement, scouts move on once surveyed instead of revisiting the same worlds.
  const vacant = g.systems.map(s =>
    !settle && s.surveyed.includes(me)
      ? -1
      : s.planets.reduce(
          (best, p, i) =>
            p.owner < 0 && liveable(p, f) && (best < 0 || p.richness > s.planets[best]!.richness) ? i : best,
          -1,
        ),
  )
  const frontier = new Set(
    g.systems.flatMap((s, i) => (vacant[i]! >= 0 && s.planets.every(p => p.owner < 0) ? [i] : [])),
  )
  // Once the frontier fills, visit the unoccupied planets of settled systems.
  const infill = !frontier.size || !dispatch
  if (infill) for (const id of systems) if (vacant[id]! >= 0) frontier.add(id)
  for (const ship of fleets) frontier.delete(ship.path.at(-1) ?? ship.at)
  const routes = new Map<number, number[]>()
  let settled = false
  for (const ship of fleets) {
    const here = ship.at
    if (ship.path.length || front[here]) continue
    // Keep one expedition active while other forces converge on the nearest hostile colony.
    const attack = dispatch && atWar && systems.size > 0 && (ship !== fleets[0] || fleets.length === 1)
    if (
      settle &&
      !attack &&
      (infill || !systems.has(here)) &&
      vacant[here]! >= 0 &&
      g.systems[here]!.surveyed.includes(me)
    ) {
      if (settled || (!ship.pods && !canPay(f, settlementCost(f)))) continue
      const slot = vacant[here]!
      settlePod(g, here, slot, me, ship.pods ? ship.id : undefined)
      const colony = g.systems[here]!.planets[slot]!
      if (powers & councilPowers.priorities) colony.focus = focus
      systems.add(here)
      settled = true
    }

    if (!dispatch || (!attack && !frontier.size)) continue
    const depth = routes.get(here) ?? distances(edges, [here])
    routes.set(here, depth)
    let best = Infinity,
      goal = -1
    for (const [id, hops] of depth.entries()) {
      if (!hops || !Number.isFinite(hops)) continue
      const target = front[id]
      if (target && !attack) continue
      if (!target && !frontier.has(id)) continue
      const score = hops - (target ? g.systems.length : 0)
      if (score < best) {
        best = score
        goal = id
      }
    }
    if (goal >= 0) {
      order(g, ship.id, goal)
      frontier.delete(goal)
    }
  }
}

function councilLanes(g: Galaxy) {
  const edges = g.systems.map((): number[] => [])
  for (const [a, b] of g.links) {
    edges[a]!.push(b)
    edges[b]!.push(a)
  }
  return edges
}

export function councilActive(g: Galaxy, index: number, player = g.player) {
  const f = g.factions[index]
  return !!f && !f.extinct && f.ai && (g.observer || index !== player)
}

/** Ask just this council what it would do next month with today's holdings and treasury. */
export function previewCouncil(g: Galaxy, index: number) {
  if (!councilActive(g, index) || g.turn >= Number.MAX_SAFE_INTEGER - 1) return []
  const draft = structuredClone(g)
  draft.log = []
  draft.turn++
  draft.player = index
  govern(draft, councilLanes(draft), g.observer ? -1 : g.player)
  const project = draft.factions[index]!.project
  if (project !== g.factions[index]!.project) note(draft, 'Switch research to ' + project + '.')
  const prefix = 'T' + draft.turn + ' · '
  return draft.log.reverse().map(line => line.slice(prefix.length))
}

/** Run normal faction actions on this turn's draft. No wall clock, private stockpile or extra movement. */
export function aiTurn(g: Galaxy): void {
  const player = g.player
  const edges = councilLanes(g)
  try {
    for (const index of g.factions.keys()) {
      if (!councilActive(g, index, player)) continue
      g.player = index
      govern(g, edges, g.observer ? -1 : player)
    }
  } finally {
    g.player = player
  }
}
