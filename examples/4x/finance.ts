import { note, type Faction, type Galaxy } from '@4xsimulator/sdk/model'

export const limits = { balance: 1e9, months: 24, entries: 96, lots: 12 }
export const choices = {
  tax: [0, 10, 20, 30],
  services: [0, 2, 4],
  grants: [0, 2, 4],
  fare: [1, 2, 3, 4],
}
export type Budget = Record<keyof typeof choices, number>
export const categories = [
  'Operations',
  'Settlement',
  'Infrastructure',
  'Shipyard',
  'Ore purchase',
  'Ore sale',
  'Bond issue',
  'Bond repayment',
  'Scenario',
] as const
export interface Entry {
  turn: number
  category: (typeof categories)[number]
  memo: string
  credits: number
  ore: number
  balance: number
}
export interface Statement {
  turn: number
  sales: number
  taxes: number
  trade: number
  tickets: number
  running: number
  fleet: number
  troops: number
  interest: number
  services: number
  grants: number
  overflow: number
  credits: number
  ore: number
  science: number
  population: number
  passengers: number
  price: number
  closing: number
  debt: number
}
export interface Finance {
  budget: Budget
  debt: number
  volume: number
  orders: number
  months: (Statement | null)[]
  entries: (Entry | null)[]
  next: number
}

// A read of a pre-finance campaign must not create a history edit.
export function books(f: Faction): Finance {
  return f.finance ?? newFinance()
}

export function newFinance(): Finance {
  return {
    budget: { tax: 10, services: 0, grants: 0, fare: 2 },
    debt: 0,
    volume: 0,
    orders: 0,
    months: Array(limits.months).fill(null),
    entries: Array(limits.entries).fill(null),
    next: 0,
  }
}

// Fixed slots let the timeline record only the new month and new entries.
export function journal(b: Finance) {
  return b.entries
    .slice(b.next)
    .concat(b.entries.slice(0, b.next))
    .reverse()
    .filter((r): r is Entry => r !== null)
}

export function statements(b: Finance) {
  return b.months.filter((m): m is Statement => m !== null).sort((a, b) => b.turn - a.turn)
}

export function setBudget(g: Galaxy, patch: Partial<Budget>) {
  const f = g.factions[g.player]!
  const changes = Object.entries(patch)
  if (
    !changes.length ||
    changes.some(
      ([key, value]) => !Object.hasOwn(choices, key) || !choices[key as keyof Budget].includes(value),
    )
  )
    throw Error('Choose a listed tax rate, service level, research grant or ticket fare.')
  const b = books(f)
  b.budget = { ...b.budget, ...patch }
  f.finance = b
  note(
    g,
    f.name +
      ' set ' +
      changes.map(([key, value]) => key + ' ' + value + (key === 'tax' ? '%' : ' cr')).join(', ') +
      '.',
  )
}

/** All cash and ore movements post together. Science is tracked separately by Research. */
export function post(
  g: Galaxy,
  id: number,
  category: Entry['category'],
  memo: string,
  credits: number,
  ore = 0,
) {
  const f = g.factions[id]!
  const balance = reserve(f.credits + credits)
  const stock = reserve(f.ore + ore)
  credits = balance - f.credits
  ore = stock - f.ore
  const b = books(f)
  f.credits = balance
  f.ore = stock
  b.entries[b.next] = { turn: g.turn, category, memo, credits, ore, balance }
  b.next = (b.next + 1) % limits.entries
  f.finance = b
}

export function closeMonth(g: Galaxy, id: number, statement: Statement) {
  post(g, id, 'Operations', 'Monthly settlement', statement.credits, statement.ore)
  const b = g.factions[id]!.finance!
  b.orders = b.volume = 0
  b.months[statement.turn % limits.months] = statement
}

export function bondIssue(g: Galaxy, action: 'Issue' | 'Repay') {
  const f = g.factions[g.player]!
  const b = books(f)
  if (f.extinct) return 'Choose an active empire.'
  if (action === 'Repay')
    return !b.debt ? 'No bonds outstanding.' : f.credits < 100 ? 'Repayment needs 100 credits.' : ''
  if (action !== 'Issue') return 'Choose Issue or Repay.'
  if (!g.systems.some(s => s.planets.some(p => p.owner === g.player))) return 'A colony must back new bonds.'
  if (b.debt >= 1000) return 'All ten bonds are outstanding.'
  if (f.credits > limits.balance - 100) return 'The treasury has no room for another bond.'
  return ''
}

export function bond(g: Galaxy, action: 'Issue' | 'Repay') {
  const issue = bondIssue(g, action)
  if (issue) throw Error(issue)
  const f = g.factions[g.player]!
  const issueNew = action === 'Issue'
  const amount = issueNew ? 100 : -100
  post(g, g.player, issueNew ? 'Bond issue' : 'Bond repayment', 'Treasury bond', amount)
  f.finance!.debt += amount
  note(g, f.name + (issueNew ? ' issued' : ' retired') + ' a 100-credit bond.')
}

// Outside merchants absorb orders. Each lot walks the price curve by one credit.
// Use the same edge on a reversal, less the two-credit dealer spread.
export function market(g: Galaxy) {
  let supply = 0,
    demand = 0,
    orders = 0
  for (const s of g.systems)
    for (const p of s.planets)
      if (p.owner >= 0) {
        supply += p.richness * (p.focus === 'Industry' ? 2 : 1) + (p.climate === 'Volcanic' ? 2 : 0)
        demand += 3 + p.level + Math.ceil(p.population / 30)
      }
  for (const fleet of g.fleets) demand += Math.ceil(fleet.power / 24)
  for (const f of g.factions) orders += f.finance?.orders ?? 0
  const base = 12 + Math.round((24 * (demand + 1)) / (supply + demand + 2))
  const price = (offset: number) => Math.max(6, Math.min(60, base + orders + offset))
  return { supply, demand, orders, bid: price(-1) - 1, ask: price(0) + 1, price }
}

export function quote(g: Galaxy, side: 'Buy' | 'Sell', lots: number) {
  if (!Number.isInteger(lots) || lots < 1 || lots > limits.lots || !['Buy', 'Sell'].includes(side))
    throw Error('Choose Buy or Sell and 1–12 lots.')
  const f = g.factions[g.player]!
  const { price } = market(g)
  const buy = side === 'Buy'
  let credits = 0
  for (let i = 0; i < lots; i++) credits += buy ? -price(i) - 1 : price(-i - 1) - 1
  const ore = (buy ? 10 : -10) * lots
  const issue = f.extinct
    ? 'Choose an active empire.'
    : lots + books(f).volume > limits.lots
      ? 'Monthly limit of 12 lots. Trade again next month.'
      : buy && f.credits + credits < 0
        ? 'Insufficient credits.'
        : !buy && f.ore + ore < 0
          ? 'Insufficient ore.'
          : Math.max(f.credits + credits, f.ore + ore) > limits.balance
            ? 'Storage limit reached.'
            : ''
  return { credits, ore, issue }
}

export function deal(g: Galaxy, side: 'Buy' | 'Sell', lots: number) {
  const { credits, ore, issue } = quote(g, side, lots)
  if (issue) throw Error(issue)
  post(g, g.player, side === 'Buy' ? 'Ore purchase' : 'Ore sale', lots + ' × 10 ore', credits, ore)
  const b = g.factions[g.player]!.finance!
  b.volume += lots
  b.orders += ore / 10
  note(
    g,
    g.factions[g.player]!.name +
      (side === 'Buy' ? ' bought ' : ' sold ') +
      Math.abs(ore) +
      ' ore for ' +
      Math.abs(credits) +
      ' credits.',
  )
  return { credits, ore }
}

export interface Port {
  system: number
  population: number
  berths: number
  visitors: number
}

/** One passenger and freight concession per settled system. A multi-world port
 * pools capacity. Find shortest safe paths to the largest settlement cluster. */
export function transit(g: Galaxy, id: number, ports: Port[], fare: number) {
  const hostile = (owner: number) => g.treaties[id]![owner] === 'War'
  const blocked = g.systems.map(s => s.planets.some(p => hostile(p.owner)))
  for (const ship of g.fleets) if (hostile(ship.owner)) blocked[ship.at] = true
  if (!ports.length) return []
  const hub = ports.reduce((a, b) => (b.population > a.population ? b : a), ports[0]!)
  const edges = g.systems.map((): number[] => [])
  for (const [a, b] of g.links) {
    if (blocked[a] || blocked[b]) continue
    edges[a]!.push(b)
    edges[b]!.push(a)
  }
  const hops = g.systems.map(() => -1)
  if (hub && !blocked[hub.system]) {
    hops[hub.system] = 0
    const queue = [hub.system]
    for (const from of queue)
      for (const to of edges[from]!) {
        if (hops[to] !== -1) continue
        hops[to] = hops[from]! + 1
        queue.push(to)
      }
  }
  const drives = g.factions[id]!.tech.Drives
  return ports.map(port => {
    const distance = hops[port.system]!
    const capacity = port.berths + Math.floor(drives / 2)
    const demand = Math.ceil(((port.visitors + Math.ceil(port.population / 12)) * (5 - fare)) / 4)
    const load = Math.min(capacity, demand)
    const cost = 1 + Math.max(0, distance - Math.floor(drives / 4)) + Math.ceil(load / 4)
    const status =
      distance < 0
        ? blocked[port.system] || blocked[hub.system]
          ? 'Blockaded'
          : 'Isolated'
        : load * fare < cost
          ? 'Too costly'
          : distance === 0
            ? 'Hub'
            : 'Running'
    const passengers = distance >= 0 && load * fare >= cost ? load : 0
    const tickets = passengers * fare
    const running = passengers ? cost : 0
    return {
      system: port.system,
      hub: hub.system,
      distance,
      status,
      capacity,
      demand,
      passengers,
      tickets,
      running,
    }
  })
}

function reserve(n: number) {
  if (!Number.isInteger(n)) throw Error('Use whole credits and ore.')
  return Math.min(limits.balance, Math.max(-limits.balance, n))
}

export function wages(p: { population: number; level: number }) {
  return 10 + Math.floor(p.population / 3) + 2 * p.level
}

export function tax(p: { population: number; level: number }, f: Faction) {
  return Math.floor((wages(p) * books(f).budget.tax) / 100)
}

export function network(g: Galaxy, id: number, fare = books(g.factions[id]!).budget.fare) {
  const ports: Port[] = []
  if (!g.factions[id]!.extinct)
    for (const [system, s] of g.systems.entries()) {
      const port = { system, population: 0, berths: 0, visitors: 0 }
      for (const p of s.planets)
        if (p.owner === id) {
          port.population += p.population
          port.berths += 3 + p.level
          port.visitors += 2 + (p.focus === 'Trade' ? 4 : 0) + (p.climate === 'Garden' ? 2 : 0)
        }
      if (port.berths) ports.push(port)
    }
  return transit(g, id, ports, fare)
}

export function receipts(lines: ReturnType<typeof network>) {
  const passengers = lines.reduce((n, l) => n + l.passengers, 0)
  const tickets = lines.reduce((n, l) => n + l.tickets, 0)
  const running = lines.reduce((n, l) => n + l.running, 0)
  return { passengers, tickets, running }
}

// The base economy owns all production and military costs. This step accepts
// those totals once and returns only signed, storage-adjusted monthly deltas.
interface Operations {
  facilityCost?: number
  credits: number
  ore: number
  science: number
  population: number
  trade: number
  troopCredits: number
  fleetCredits: number
  colonies: number
  taxes: number
}

export function settle(g: Galaxy, id: number, base: Operations) {
  const f = g.factions[id]!
  const b = books(f)
  const { tickets, running, passengers } = receipts(network(g, id))
  const services = b.budget.services * base.colonies + (base.facilityCost ?? 0)
  const grants = b.budget.grants * base.colonies
  const interest = f.extinct ? 0 : b.debt / 50
  const cash = f.credits + base.credits + base.taxes + tickets - running - interest - services - grants
  const closing = reserve(cash)
  const overflow = cash - closing
  const ore = reserve(f.ore + base.ore) - f.ore
  const science = Math.min(limits.balance - f.science, base.science)
  const sales = base.credits - base.trade + base.fleetCredits + base.troopCredits
  return {
    sales,
    services,
    grants,
    interest,
    tickets,
    running,
    passengers,
    overflow,
    closing,
    credits: closing - f.credits,
    ore,
    science,
  }
}

export function statement(
  g: Galaxy,
  id: number,
  totals: Operations & ReturnType<typeof settle>,
  turn: number,
  price: number,
): Statement {
  const {
    sales,
    taxes,
    trade,
    tickets,
    running,
    fleetCredits: fleet,
    troopCredits: troops,
    interest,
    services,
    grants,
    overflow,
    credits,
    ore,
    science,
    population,
    passengers,
    closing,
  } = totals
  return {
    turn,
    sales,
    taxes,
    trade,
    tickets,
    running,
    fleet,
    troops,
    interest,
    services,
    grants,
    overflow,
    credits,
    ore,
    science,
    population,
    passengers,
    price,
    closing,
    debt: books(g.factions[id]!).debt,
  }
}

export function setReserves(g: Galaxy, id: number, credits: number, ore: number) {
  const f = g.factions[id]!
  if (credits !== f.credits || ore !== f.ore)
    post(g, id, 'Scenario', 'Reserve edit', credits - f.credits, ore - f.ore)
}
