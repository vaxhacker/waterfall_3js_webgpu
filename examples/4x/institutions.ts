import { rule, hereditary } from '@4xsimulator/sdk/lineage'
import { note, type Galaxy, type Faction, type Planet } from '@4xsimulator/sdk/model'
import type { Tiers } from '@4xsimulator/sdk/society'

export const governments = ['Civil', 'Monarchy'] as const
export const customs = ['Open', 'Mercantilism'] as const
export const castes = ['Local', 'Open', 'Hereditary'] as const
export const titles = ['Barony', 'County', 'Duchy'] as const
export const mandates = ['Dividend', 'Clinics', 'Research'] as const
export const ranks = [0, 1, 2] as const
export type Title = { holder: string; rank: (typeof titles)[number]; receipts?: number }
type Ballot = (typeof mandates)[number]
type Names = [string, string, string]

export interface Constitution {
  screen?: 'investor' | 'council' | 'company' | 'fund' | 'platform' | 'franchise'
  pay?: Tiers
  allocation?: 'council' | 'dividend'
  networkPricing?: boolean
  banner: string
  accent: string
  classes: Names | null
  automation: number
  capture: number
  fee: number
  service: string
  critique: string
}
// The constitution sets who controls output. The labor model and the
// constitution can be changed independently in the same saved galaxy.
export const constitutions = {
  Standard: {
    banner: 'The common treasury',
    accent: '#9bddff',
    classes: null,
    automation: 0,
    capture: 0,
    fee: 0,
    service: 'Access',
    critique: 'The treasury reports what the state can spend. It says nothing about who can afford dinner.',
  },
  Capitalism: {
    screen: 'investor',
    pay: [2, 5, 10],
    banner: 'Court of Merchant Adventurers',
    accent: '#78edc8',
    classes: ['Journeymen', 'Factors', 'Merchant princes'],
    automation: 25,
    capture: 65,
    fee: 12,
    service: 'Housing rent',
    critique:
      'A factor dismisses fifty hands. His ledgers show a gain. Ask the baker how many loaves he sold that week.',
  },
  Marxism: {
    screen: 'council',
    pay: [3, 3, 3],
    allocation: 'council',
    banner: 'Assembly of Trades',
    accent: '#ffac92',
    classes: ['Artisans', 'Masters', 'Delegates'],
    automation: 15,
    capture: 0,
    fee: 0,
    service: 'Common services',
    critique: 'The assembly can vote for an infirmary. It can also vote down the sick at every sitting.',
  },
  Chartered: {
    screen: 'company',
    banner: 'Companies by Letters Patent',
    accent: '#ffc982',
    classes: ['Tenants', 'Factors', 'Directors'],
    automation: 10,
    capture: 35,
    fee: 15,
    service: 'Concession fees',
    critique:
      'The state signs away the port. The company charges the public to use the quay it already paid to build.',
  },
  'Post-capitalism': {
    screen: 'fund',
    allocation: 'dividend',
    banner: 'The Common Patrimony',
    accent: '#ccb3ff',
    classes: ['Commoners', 'Artificers', 'Trustees'],
    automation: 80,
    capture: 25,
    fee: 45,
    service: 'Engine dues',
    critique:
      'The commons own the engines. The trustees own the keys. On Monday they pay the people a dividend. On Friday they send the bailiff to collect the engine dues.',
  },
  Technofeudalism: {
    screen: 'platform',
    pay: [2, 4, 14],
    networkPricing: true,
    banner: 'The Iron Demesne',
    accent: '#9cbbff',
    classes: ['Petitioners', 'Computors', 'Engine barons'],
    automation: 65,
    capture: 85,
    fee: 80,
    service: 'Seals of passage',
    critique:
      'The barons hold the engines that reckon every cargo, wage and debt. Strike a name from their rolls and no ship will take its goods. The court calls this order. The docks call it the Brass Yoke.',
  },
  Libertarian: {
    screen: 'franchise',
    banner: 'Liberties of the Free Ports',
    accent: '#ffbc77',
    classes: ['Townsfolk', 'Contractors', 'Patentees'],
    automation: 30,
    capture: 80,
    fee: 95,
    service: 'Road, water and emergency cover',
    critique: 'A burgess may refuse the watchman’s levy. The watch may then refuse to put out his fire.',
  },
} satisfies Record<string, Constitution>
export type Regime = keyof typeof constitutions
export const stylesByRegime: Record<Regime, string> = {
  Standard: 'Common Treasury',
  Capitalism: 'Merchant Houses',
  Marxism: 'Commune of Trades',
  Chartered: 'Chartered Companies',
  'Post-capitalism': 'Common Patrimony',
  Technofeudalism: 'Iron Demesne',
  Libertarian: 'Free Ports',
}
export const constitution = (key: Regime): Constitution => constitutions[key]
export const regimes = Object.keys(constitutions) as Regime[]
export interface Policy {
  regime: Regime
  government: (typeof governments)[number]
  trade: (typeof customs)[number]
  caste: (typeof castes)[number]
  dynasty: string
  automation: number
  capture: number
  fee: number
  ballot: [Ballot, Ballot, Ballot]
}
export interface Totals {
  workers: number
  gross: number
  wages: number
  taxes: number
  public: number
  crown: number
  companies: number
  investors: number
  dividend: number
  clinics: number
  labs: number
  fees: number
  billed: number
  net: number
  excluded: number
  displaced: number
}
export type RecordBook = {
  policy: Policy
  history: ({ turn: number; regime: Regime; totals: Totals } | null)[]
}
export const defaults = (regime: Regime) => {
  const { automation, capture, fee } = constitutions[regime]
  return { regime, automation, capture, fee }
}
export const newInstitutions = (): RecordBook => ({
  policy: {
    ...defaults('Standard'),
    government: 'Civil',
    trade: 'Open',
    caste: 'Local',
    dynasty: 'House Vale',
    ballot: ['Dividend', 'Research', 'Clinics'],
  },
  history: Array(24).fill(null),
})
export const policy = (f: Faction) => f.finance?.society.institutions.policy ?? newInstitutions().policy
export const isName = (s: string) => typeof s === 'string' && s.length <= 48 && s.trim().length > 0
export function validPolicy(v: Policy) {
  return (
    !!v &&
    Object.keys(v).length === 9 &&
    regimes.includes(v.regime) &&
    governments.includes(v.government) &&
    customs.includes(v.trade) &&
    castes.includes(v.caste) &&
    isName(v.dynasty) &&
    [v.automation, v.capture, v.fee].every(x => Number.isInteger(x) && x >= 0 && x <= 100) &&
    Array.isArray(v.ballot) &&
    v.ballot.length === 3 &&
    v.ballot.every(x => mandates.includes(x))
  )
}
export function reform(g: Galaxy, patch: Partial<Policy>) {
  const f = g.factions[g.player]
  if (!f?.finance || f.extinct) throw Error('Choose an active empire.')
  if (!Object.keys(patch).length || (Object.hasOwn(patch, 'regime') && !regimes.includes(patch.regime!)))
    throw Error('Choose an economic constitution.')
  const b = f.finance.society.institutions
  const next = { ...b.policy, ...(patch.regime ? defaults(patch.regime) : {}), ...patch }
  if (!validPolicy(next)) throw Error('Check the economic constitution and percentages.')
  b.policy = { ...next, ballot: [...next.ballot] }
  if (patch.government && hereditary(f.government) !== (next.government === 'Monarchy')) {
    rule(g, g.player, next.government === 'Monarchy' ? 'Feudal monarchy' : 'Republic')
    if (patch.dynasty) b.policy.dynasty = patch.dynasty
  }
  note(
    g,
    f.name +
      ' · ' +
      stylesByRegime[next.regime] +
      ' · ' +
      next.government +
      ' · ' +
      next.trade +
      ' · ' +
      next.caste +
      ' mobility.',
  )
}
export function vote(g: Galaxy, rank: number, motion: Ballot) {
  if (!Number.isInteger(rank) || rank < 0 || rank > 2 || !mandates.includes(motion))
    throw Error('Choose a bloc and a motion.')
  const r = policy(g.factions[g.player]!)
  if (constitution(r.regime).allocation !== 'council') throw Error('Convene a workers’ council first.')
  const ballot: Policy['ballot'] = [...r.ballot]
  ballot[rank] = motion
  reform(g, { ballot })
  note(g, 'Council · bloc ' + (rank + 1) + ' backed ' + motion + '.')
}
export function charter(g: Galaxy, system: number, planet: number, title: Title | null) {
  const p = g.systems[system]?.planets[planet]
  if (!p || p.owner !== g.player || g.factions[g.player]!.extinct) throw Error('Choose an owned colony.')
  if (title === null) {
    if (!p.charter) throw Error('No outstanding title.')
    note(g, p.name + ' revoked the ' + p.charter.rank + ' held by ' + p.charter.holder + '.')
    delete p.charter
    return
  }
  if (!titles.includes(title.rank) || !isName(title.holder)) throw Error('Enter a company and a valid title.')
  p.charter = { holder: title.holder.trim(), rank: title.rank, receipts: 0 }
  note(g, p.charter.holder + ' received the ' + title.rank + ' of ' + p.name + '.')
}
export const titleRate = (title: Title | undefined) => (title ? (titles.indexOf(title.rank) + 1) * 10 : 0)
export function classPay(f: Faction, base: Tiers): Tiers {
  if (!base.some(Boolean)) return [0, 0, 0]
  return [...(constitution(policy(f).regime).pay ?? base)]
}
export function workingRules(f: Faction) {
  const r = policy(f)
  const training = f.finance?.society.rules.training ?? 2
  return {
    training:
      r.caste === 'Hereditary'
        ? 0
        : (r.caste === 'Open' ? Math.max(2, training) : training) + (f.blend?.[5] ?? 0),
    displaced: r.automation,
    factor: 1 + r.automation / 100,
  }
}
export function mandate(v: Policy, seats: Tiers) {
  const counts = mandates.map(m =>
    ranks.reduce<number>((sum, i) => sum + (v.ballot[i] === m ? seats[i] : 0), 0),
  )
  const winner = mandates[counts.indexOf(Math.max(...counts))]!
  return { counts, winner }
}
export const zeros = (): Totals => ({
  workers: 0,
  gross: 0,
  wages: 0,
  taxes: 0,
  public: 0,
  crown: 0,
  companies: 0,
  investors: 0,
  dividend: 0,
  clinics: 0,
  labs: 0,
  fees: 0,
  billed: 0,
  net: 0,
  excluded: 0,
  displaced: 0,
})
const pct = (amount: number, percent: number) => Math.floor((amount * percent) / 100)
function split(amount: number, weights: Tiers): Tiers {
  const n = weights[0] + weights[1] + weights[2]
  if (!n) return [0, 0, 0]
  const a = Math.floor((amount * weights[0]) / n)
  const ab = Math.floor((amount * (weights[0] + weights[1])) / n)
  return [a, ab - a, amount - ab]
}
interface Workplace {
  toll?: number
  classes: Tiers
  occupied: Tiers
  payroll: number
  pay: Tiers
  displaced: number
  commerce: number
}
// Wages are private earnings, independent of the commercial surplus. Only the
// public remainder and payroll tax go to the treasury. Fees are transfers.
export function incidence(f: Faction, p: Planet, w: Workplace, rate: number, decision: Ballot) {
  const v = policy(f)
  const t = zeros()
  t.workers = w.classes[0] + w.classes[1] + w.classes[2]
  t.wages = w.payroll
  t.displaced = w.displaced
  t.taxes = pct(w.payroll, f.finance?.budget.tax ?? 10)
  const grade = titleRate(p.charter)
  t.gross = pct(w.commerce + (p.charter ? 2 : 0) + w.displaced, rate)
  t.crown = v.government === 'Monarchy' ? Math.ceil(t.gross / 5) : 0
  t.companies = pct(t.gross - t.crown, grade)
  const free = t.gross - t.crown - t.companies
  const { allocation, networkPricing } = constitution(v.regime)
  t.investors = allocation === 'council' ? 0 : pct(free, v.capture)
  if (allocation && t.workers) {
    const pool = free - t.investors
    if (allocation === 'dividend' || decision === 'Dividend') t.dividend = pool
    else if (decision === 'Research') t.labs = pool
    else t.clinics = pool
  }
  t.public = free - t.investors - t.dividend - t.clinics - t.labs
  const wages: Tiers = [w.occupied[0] * w.pay[0], w.occupied[1] * w.pay[1], w.occupied[2] * w.pay[2]]
  const taxes = split(t.taxes, wages),
    dividends = split(t.dividend, w.classes)
  const pooled = f.finance?.society.rules.system === 'Machine' || f.finance?.society.rules.system === 'Hive'
  const rows = ranks.map(i => {
    const count = w.classes[i]
    const disposable = wages[i] - taxes[i] + dividends[i]
    // A uniform subscription per working-age resident falls hardest on low wages.
    const lockIn = networkPricing ? Math.min(100, Math.floor(p.population / 2)) : 0
    const charges = pooled
      ? 0
      : Math.floor((count * (Math.floor((v.fee * (300 + lockIn)) / 100) + grade + (w.toll ?? 0))) / 100)
    const fees = Math.min(disposable, charges)
    const excluded = charges ? Math.ceil((count * (charges - fees)) / charges) : 0
    t.fees += fees
    t.billed += charges
    t.excluded += excluded
    t.net += disposable - fees
    return {
      count,
      earned: wages[i],
      tax: taxes[i],
      dividend: dividends[i],
      fees,
      net: disposable - fees,
      excluded,
    }
  })
  const services = f.finance?.budget.services ?? 0
  const pressure = t.workers ? Math.ceil((4 * t.excluded) / t.workers) : 0
  const hardship = Math.max(0, pressure - services / 2)
  return { totals: t, rows, hardship, bonus: t.clinics >= 2 ? 1 : 0, science: Math.floor(t.labs / 2) }
}
export type Incidence = ReturnType<typeof incidence>
export function combine(lines: Incidence[]) {
  const totals = zeros()
  const fields = Object.keys(totals) as (keyof Totals)[]
  for (const line of lines) for (const key of fields) totals[key] += line.totals[key]
  const rows = ranks.map(i => {
    const a = { count: 0, earned: 0, tax: 0, dividend: 0, fees: 0, net: 0, excluded: 0 }
    for (const line of lines) for (const k of Object.keys(a) as (keyof typeof a)[]) a[k] += line.rows[i]![k]
    return a
  })
  return { totals, rows }
}
export function recordMonth(g: Galaxy, id: number, totals: Totals) {
  const f = g.factions[id]!,
    b = f.finance!.society.institutions
  const before = b.history[(g.turn - 1) % 24]
  if (totals.excluded && !before?.totals.excluded)
    note(g, f.name + ' · ' + totals.excluded + ' residents priced out of basic services.')
  if (!totals.excluded && before?.totals.excluded) note(g, f.name + ' restored basic access.')
  b.history[g.turn % 24] = { turn: g.turn, regime: b.policy.regime, totals: { ...totals } }
}
export function validTotals(t: Totals) {
  return (
    !!t &&
    Object.keys(t).length === Object.keys(zeros()).length &&
    Object.keys(zeros()).every(key => {
      const n = t[key as keyof Totals]
      return Number.isInteger(n) && n >= 0 && n <= 1e9
    }) &&
    t.gross === t.public + t.crown + t.companies + t.investors + t.dividend + t.clinics + t.labs &&
    t.net + t.fees + t.taxes === t.wages + t.dividend &&
    t.excluded <= t.workers &&
    t.fees <= t.billed &&
    t.displaced <= t.workers
  )
}
