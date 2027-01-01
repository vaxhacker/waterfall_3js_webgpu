import { note, type Galaxy, type Faction } from '@4xsimulator/sdk/model'
import { adult, spouse, type Title } from '@4xsimulator/sdk/lineage'
import { post } from '@4xsimulator/sdk/finance'

export const elements = [
  ['Fe', 'Iron', 'Martial', 'War or a standing army', '#ff997b'],
  ['Sn', 'Tin', 'Pacifist', 'Peace on every frontier', '#b4e7ee'],
  ['Ag', 'Silver', 'Spiritualist', 'Theocracy or temple council', '#e4eaff'],
  ['Hg', 'Mercury', 'Materialist', 'A working analytical establishment', '#92ccff'],
  ['Au', 'Gold', 'Hierarchist', 'A hereditary throne', '#ffcb65'],
  ['Cu', 'Copper', 'Egalitarian', 'A popular election or open classes', '#ee9961'],
  ['P', 'Phosphorus', 'Cosmopolitan', 'A foreign trade pact', '#99f1c7'],
  ['Sb', 'Antimony', 'Isolationist', 'No foreign trade pacts', '#dec2ff'],
] as const
export const ministries = [
  ['Chancellor', '2 commerce per colony'],
  ['Lord Marshal', '10% more fleet firepower'],
  ['Royal Astronomer', '2 science per colony'],
  ['Master of Works', '2 ore per colony'],
] as const
export const ballotRule = (f: Faction) =>
  f.government === 'Imperial Diet' || f.government === 'Elective monarchy'
    ? 'Electors'
    : f.government === 'Democracy'
      ? 'Popular'
      : ''
export const doctrine = (g: Galaxy, id: number) =>
  g.archive!.people[id]!.element ?? (id * 5 + (g.seed >>> 0)) % 8
export const ministry = (f: Faction, n: number) =>
  Number((f.ministers?.[n] ?? -1) >= 0 && f.airship?.passenger !== f.ministers?.[n])
export const ruler = (g: Galaxy, i: number) =>
  g.archive?.titles.find(t => t.realm === i && t.seat === -1)?.holder ?? -1
export function opinion(g: Galaxy, who: number, of: number) {
  const a = g.archive!,
    p = a.people[who]!,
    q = a.people[of]!
  const same = doctrine(g, who),
    other = doctrine(g, of)
  const parts: [string, number][] = [
    ['Kin', p.house === q.house ? 15 : 0],
    ['Marriage', spouse(a, who) === of ? 30 : 0],
    ['Creed', p.faith === q.faith ? 6 : -6],
    ['Element', same === other ? 16 : (same ^ 1) === other ? -18 : 0],
    ['Self', who === of ? 12 : 0],
    ...(p.memories ?? []).filter(m => m.of === of).map(m => [m.reason, m.change] as [string, number]),
  ]
  const value = Math.max(
    -100,
    Math.min(
      100,
      parts.reduce((n, [, v]) => n + v, 0),
    ),
  )
  return {
    value,
    parts: parts.filter(([, v]) => v !== 0),
    bond:
      value >= 40
        ? 'Friend'
        : value <= -25
          ? 'Rival'
          : value > 10
            ? 'Ally'
            : value < 0
              ? 'Wary'
              : 'Acquaintance',
  }
}
export function remember(g: Galaxy, who: number, of: number, change: number, reason: string) {
  const p = g.archive?.people[who]
  if (!p || who === of || !g.archive!.people[of]) return
  p.memories = [{ of, change, reason, turn: g.turn }, ...(p.memories ?? [])].slice(0, 16)
}
export function appoint(g: Galaxy, i: number, index: number, id: number) {
  const f = g.factions[i]!
  if (
    f.extinct ||
    !ministries[index] ||
    !Number.isInteger(index) ||
    (id !== -1 && (!adult(g, id) || g.archive!.people[id]!.realm !== i))
  )
    throw Error('Choose an adult of the realm.')
  f.ministers ??= [-1, -1, -1, -1]
  const m = f.ministers
  if (m[index] === id) return
  if (id !== -1 && m.includes(id)) throw Error('Relieve this minister of the other post first.')
  const lord = ruler(g, i)
  remember(g, m[index]!, lord, -24, 'Dismissed from office')
  m[index] = id
  remember(g, id, lord, 20, 'Granted office')
  note(g, ministries[index]![0] + ' · ' + (g.archive!.people[id]?.name ?? 'office vacant'))
}
export function feast(g: Galaxy, i: number, guest: number, action: number) {
  const f = g.factions[i]!,
    lord = ruler(g, i)
  if (
    !adult(g, lord) ||
    !adult(g, guest) ||
    guest === lord ||
    f.extinct ||
    [lord, guest].includes(f.airship?.passenger ?? -1) ||
    g.archive!.people[guest]!.realm !== i ||
    ![0, 1, 2].includes(action)
  )
    throw Error('Choose two adults at court.')
  if (f.credits < 12 || (f.lastFeast ?? -12) > g.turn - 3)
    throw Error('A feast costs 12 mana. Allow three months between banquets.')
  const name = g.archive!.people[guest]!.name
  const other = f.ministers?.find(k => k !== guest && k !== lord && k >= 0)
  post(g, i, 'Operations', 'Court banquet', -12)
  f.lastFeast = g.turn
  if (action === 0) {
    remember(g, guest, lord, 24, 'Seat of honour')
    if (other !== undefined) remember(g, other, lord, -8, 'Passed over at supper')
  } else if (action === 1) {
    remember(g, guest, lord, 10, 'Shared the high table')
    remember(g, lord, guest, 10, 'Shared the high table')
  } else {
    remember(g, guest, lord, -28, 'Public humiliation')
    if (other !== undefined) remember(g, other, lord, 10, 'Favoured at the feast')
  }
  note(
    g,
    name +
      [' was given the seat of honour.', ' shared the high table.', ' was shamed before the court.'][action],
  )
}
export function validBlend(blend: number[]) {
  return (
    Array.isArray(blend) &&
    blend.length === 8 &&
    blend.every((v, k) => Number.isInteger(v) && v >= 0 && v <= 2 && (!v || !blend[k ^ 1])) &&
    blend.reduce((a, b) => a + b, 0) <= 3
  )
}
export function factions(g: Galaxy, i: number) {
  const f = g.factions[i]!,
    v = f.finance?.society.institutions.policy
  const relations = g.treaties[i]!,
    war = relations.includes('War'),
    pact = relations.includes('Trade')
  const aims = [
    war || g.fleets.some(x => x.owner === i && !x.science),
    !war,
    ['Theocracy', 'Temple council'].includes(f.government),
    !!f.engine && f.engine.deck !== 3,
    v?.government === 'Monarchy',
    f.government === 'Democracy' || v?.caste === 'Open',
    pact,
    !pact,
  ]
  const counts = elements.map(() => 0)
  for (const s of g.systems)
    for (const p of s.planets)
      if (p.owner === i) {
        const members = p.cohorts
        const n = members?.size ?? Math.ceil(0.7 * p.population),
          guilds = members?.trained ?? Math.floor(n / 4),
          lords = members?.upper ?? Math.floor(n / 10)
        const weights = [
          1 + p.troops[i]! / 10,
          2 + (n - guilds - lords) / 8,
          1 + n / 12,
          1 + guilds / 2,
          1 + lords,
          1 + (n - guilds - lords) / 6,
          1 + guilds / 3,
          1 + n / 15,
        ].map((x, k) => x * (1 + 0.6 * (f.blend?.[k] ?? 0)))
        const total = weights.reduce((a, b) => a + b, 0)
        let sum = 0,
          assigned = 0
        weights.forEach((w, k) => {
          sum += w
          const end = Math.round((sum * n) / total)
          counts[k]! += end - assigned
          assigned = end
        })
      }
  return counts.map((people, k) => {
    const minister = f.ministers?.some(id => id >= 0 && doctrine(g, id) === k)
    const intensity = f.blend?.[k] ?? 0
    const approval = Math.max(
      0,
      Math.min(
        100,
        (aims[k] ? 65 : 35) + 15 * intensity - 15 * (f.blend?.[k ^ 1] ?? 0) + (minister ? 10 : 0),
      ),
    )
    return { people, approval, intensity, met: aims[k], minister }
  })
}
export function election(g: Galaxy, t: Title, includeRuler = false) {
  const i = t.realm,
    f = g.factions[i]!,
    a = g.archive!,
    popular = ballotRule(f) === 'Popular'
  const pool = [
    ...new Set([
      ...f.leaders.map(l => l.person ?? -1),
      ...(f.ministers ?? []),
      ...a.titles.filter(x => x.realm === i).map(x => x.holder),
      ...a.people.flatMap((p, id) => (p.realm === i && p.parents.includes(t.holder) ? [id] : [])),
    ]),
  ].filter(id => adult(g, id) && a.people[id]!.realm === i)
  const candidates = pool.filter(id => includeRuler || id !== t.holder).slice(0, 32)
  const totals = candidates.map(id => ({ id, votes: 0 }))
  const electors = [
    ...new Set([
      ...a.titles.filter(x => x.realm === i && x.seat >= 0).map(x => x.holder),
      ...(f.ministers ?? []),
      ...pool,
    ]),
  ]
    .filter(id => adult(g, id) && id !== t.holder)
    .slice(0, 7)
  const blocks = factions(g, i)
  const ballots = (popular ? blocks.map((_, k) => k) : electors).map(k => {
    const element = popular ? k : doctrine(g, k)
    const weight = popular ? blocks[k]!.people : 1
    const scores = totals
      .map(candidate => {
        const id = candidate.id,
          part = doctrine(g, id)
        const affinity = part === element ? 32 : (element ^ 1) === part ? -24 : 0
        const trust = popular ? (id === t.holder ? blocks[k]!.approval - 50 : 0) : opinion(g, k, id).value
        const merit =
          2 * (f.leaders.find(l => l.person === id)?.skill ?? 0) + (f.ministers?.includes(id) ? 6 : 0)
        const support = id === f.nominee ? 12 : 0
        const score = affinity + trust + merit + support
        return { candidate, score, affinity, trust, merit, support }
      })
      .sort((x, y) => y.score - x.score || x.candidate.id - y.candidate.id)
    const top = scores[0]
    if (top) top.candidate.votes += weight
    return { k, element, weight, top }
  })
  totals.sort((x, y) => y.votes - x.votes || x.id - y.id)
  return { popular, ballots, totals, winner: totals[0]?.votes ? totals[0].id : -1 }
}
