import { type Galaxy, type War, note } from '@4xsimulator/sdk/model'
import { type Title, invest, adult } from '@4xsimulator/sdk/lineage'
import { lordship, capital, syncDomains } from '@4xsimulator/sdk/domains'
import { post } from '@4xsimulator/sdk/finance'
import { change } from '@4xsimulator/sdk/culture'

export const causes = [
  'Planetary claim',
  'Punitive expedition',
  'Vassalization',
  'Independence',
  'Holy war',
  'Border conflict',
] as const
export const terms = ['White peace', 'Enforce demands', 'Attacker concedes', 'Keep occupations'] as const
export const rewards = [
  'Annex the claimed world',
  'Receive 120 credits',
  'Collect 8 credits each month',
  'End tribute to the liege',
  'Convert the target world and gain 40 renown',
  'Receive 60 credits',
] as const
function opposing(w: War, a: number, b: number) {
  return (w.attacker === a && w.defender === b) || (w.attacker === b && w.defender === a)
}
export function warBetween(g: Galaxy, a: number, b: number) {
  return g.wars?.find(w => w.end < 0 && opposing(w, a, b))
}
export function truce(g: Galaxy, a: number, b: number) {
  return Math.max(0, ...(g.wars ?? []).map(w => (opposing(w, a, b) ? w.truce - g.turn : 0)))
}
function might(g: Galaxy, id: number) {
  let n = 0
  for (const f of g.fleets) if (f.owner === id && !f.science && !f.mining) n += f.power + (f.marines ?? 0)
  for (const s of g.systems) for (const p of s.planets) n += p.troops[id]!
  return n
}
function domination(g: Galaxy, a: number, b: number) {
  const left = might(g, a),
    right = might(g, b)
  return Math.round(((left - right) * 40) / Math.max(1, left + right))
}
export function warScore(g: Galaxy, w: War) {
  const held = g.systems[w.system]?.planets[w.planet]?.owner === w.attacker
  const years = Math.floor((g.turn - w.start) / 12)
  const strength = domination(g, w.attacker, w.defender)
  const score = (held ? 60 : -Math.min(30, years * 5)) + strength + Math.round((strength - w.initial) / 2)
  return { held, score: Math.min(100, Math.max(-100, score)), fatigue: Math.min(100, 2 * (g.turn - w.start)) }
}
function canVassalize(g: Galaxy, liege: number, subject: number) {
  let current: number | undefined = liege
  const seen = new Set<number>([subject])
  while (current !== undefined) {
    if (seen.has(current)) return false
    seen.add(current)
    current = g.factions[current]?.liege
  }
  return true
}
export function declare(g: Galaxy, a: number, b: number, cause: number, i: number, j: number, force = false) {
  const left = g.factions[a],
    right = g.factions[b],
    p = g.systems[i]?.planets[j]
  if (!left || !right || a === b || left.extinct || right.extinct || warBetween(g, a, b) || !causes[cause])
    throw Error('Choose two active realms without an ongoing war.')
  if (!force) {
    if (truce(g, a, b)) throw Error('A truce is in force.')
    if (!p || p.owner !== b) throw Error('Choose a colony of the defending realm.')
    if (cause === 3 && left.liege !== b) throw Error('Independence requires a liege.')
    if (cause === 4 && g.archive?.states[a] === g.archive?.states[b])
      throw Error('The state faiths are the same.')
  }
  if (cause === 2 && !canVassalize(g, a, b)) throw Error('Independence must come first.')
  g.treaties[a]![b] = g.treaties[b]![a] = 'War'
  const war = {
    attacker: a,
    defender: b,
    cause,
    system: i,
    planet: j,
    start: g.turn,
    end: -1,
    settlement: -1,
    truce: 0,
    initial: domination(g, a, b),
  }
  g.wars = [
    war,
    ...(g.wars ?? []).filter(w => w.end < 0),
    ...(g.wars ?? []).filter(w => w.end >= 0).slice(0, 63),
  ]
  note(g, left.name + ' declared war on ' + right.name + ' · ' + causes[cause] + (p ? ' · ' + p.name : ''))
}
function pay(g: Galaxy, from: number, to: number, n: number, label: string) {
  post(g, from, 'Operations', label, -n)
  post(g, to, 'Operations', label, n)
}
function close(g: Galaxy, w: War, term: number, months: number) {
  w.end = g.turn
  w.settlement = term
  w.truce = g.turn + months
  for (const s of g.systems)
    for (const p of s.planets) if (p.siege && opposing(w, p.owner, p.siege.attacker)) delete p.siege
  note(
    g,
    g.factions[w.attacker]!.name +
      ' and ' +
      g.factions[w.defender]!.name +
      ' signed peace · ' +
      terms[term] +
      ' · ' +
      months +
      ' month truce',
  )
}
export function acceptable(g: Galaxy, w: War, term: number) {
  const { score, fatigue } = warScore(g, w)
  return term === 1 ? score + Math.floor(fatigue / 3) >= 40 : term === 2 || Math.abs(score) <= 20 + fatigue
}
export function peace(g: Galaxy, a: number, b: number, term: number, months: number, force = false) {
  const w = warBetween(g, a, b)
  if (!w || !terms[term] || !Number.isInteger(months) || months < 0 || months > 240)
    throw Error('Choose an active war and a truce of up to 240 months.')
  if (!force && !acceptable(g, w, term))
    throw Error('Terms refused. Improve your position or impose a settlement.')
  const { attacker: x, defender: y, cause } = w,
    p = g.systems[w.system]?.planets[w.planet]
  if (term === 1 && (cause === 0 || cause === 4) && (!p || ![x, y].includes(p.owner)))
    throw Error('The objective is no longer held by a belligerent.')
  if (term === 1) {
    if (cause === 0) {
      p!.owner = x
      for (const work of p!.works ?? []) if (work.owner === y) work.owner = x
      delete p!.siege
    } else if (cause === 2) {
      if (!canVassalize(g, x, y)) throw Error('This oath would create a cycle.')
      g.factions[y]!.liege = x
    } else if (cause === 3) delete g.factions[x]!.liege
    else if (cause === 4) {
      p!.faith = g.archive!.states[x]!
      const c = change(g.factions[x]!)
      c.renown = Math.min(1e9, c.renown + 40)
    } else pay(g, y, x, cause === 1 ? 120 : 60, 'War indemnity')
    note(g, g.factions[x]!.name + ' · ' + rewards[cause])
  } else if (term === 2) pay(g, x, y, 60, 'Reparations')
  else if (term === 0 && p?.owner === x && w.system >= 0) {
    p.owner = y
    for (const work of p.works ?? []) if (work.owner === x) work.owner = y
  }
  g.treaties[x]![y] = g.treaties[y]![x] = 'Peace'
  close(g, w, term, months)
  syncDomains(g)
}
export function reconcileWars(g: Galaxy) {
  for (const w of g.wars ?? [])
    if (w.end < 0 && g.treaties[w.attacker]![w.defender] !== 'War') close(g, w, 3, 12)
  for (const [id, f] of g.factions.entries()) {
    if (f.liege !== undefined && (f.extinct || g.factions[f.liege]!.extinct)) delete f.liege
    for (let b = id + 1; b < g.factions.length; b++) {
      if (g.treaties[id]![b] !== 'War' || warBetween(g, id, b)) continue
      const [i, j] = capital(g, b) ?? [-1, -1]
      declare(g, id, b, 5, i, j, true)
    }
  }
}
export function superior(g: Galaxy, t: Title) {
  return t.world >= 0
    ? (lordship(g, t.seat, t.realm) ?? g.archive?.titles.find(v => v.realm === t.realm && v.seat < 0))
    : t.seat >= 0
      ? g.archive?.titles.find(v => v.realm === t.realm && v.seat < 0)
      : undefined
}
export function grantFief(
  g: Galaxy,
  id: number,
  i: number,
  j: number,
  person: number,
  tax: number,
  levy: number,
) {
  const a = g.archive,
    s = g.systems[i]
  if (!a || !s || !adult(g, person) || a.people[person]!.realm !== id)
    throw Error('Choose an adult from this realm.')
  if (j === -1 ? !s.planets.some(p => p.owner === id) : s.planets[j]?.owner !== id)
    throw Error('Choose a colony of this realm.')
  if (!Number.isInteger(tax) || !Number.isInteger(levy) || tax < 0 || tax > 100 || levy < 0 || levy > 100)
    throw Error('Use percentages from 0 to 100.')
  syncDomains(g)
  const crown = a.titles.find(v => v.realm === id && v.seat < 0)!
  let t = a.titles.find(v => v.realm === id && v.seat === i && v.world === j)
  if (!t) {
    t = {
      name: ('Duchy of ' + s.planets[j]!.name).slice(0, 48),
      holder: person,
      realm: id,
      seat: i,
      world: j,
      law: crown.law,
      reigns: [{ person, turn: g.turn }],
    }
    a.titles.push(t)
  }
  const same = t.holder === person
  if (!same) invest(g, t, person)
  t.oath = { tax, levy, loyalty: same ? (t.oath?.loyalty ?? 70) : 70, coffers: t.oath?.coffers ?? 0 }
  note(
    g,
    a.people[person]!.name + ' swore fealty for ' + t.name + ' · ' + tax + '% tax · ' + levy + '% levies',
  )
}
export function appease(g: Galaxy, t: Title) {
  if (!t.oath) throw Error('Sign a contract first.')
  post(g, t.realm, 'Operations', 'Gift · ' + t.name, -40)
  t.oath.loyalty = Math.min(100, t.oath.loyalty + 20)
  t.oath.coffers = Math.min(1e9, t.oath.coffers + 40)
  note(g, 'Gift to ' + t.name + ' · +20 loyalty')
}
export function dues(g: Galaxy, t: Title): number {
  const oath = t.oath
  if (!oath || t.holder < 0 || t.seat < 0 || t.holder === superior(g, t)?.holder) return 0
  const base = g.systems[t.seat]!.planets.reduce((n, p, j) => {
    if (p.owner !== t.realm || (t.world >= 0 && t.world !== j)) return n
    const share = Math.ceil(p.population / 10)
    const junior =
      t.world < 0
        ? g.archive?.titles.find(v => v.realm === t.realm && v.seat === t.seat && v.world === j)
        : undefined
    return n + share - (junior ? dues(g, junior) : 0)
  }, 0)
  return Math.ceil((base * (100 - (oath.loyalty < 25 ? 0 : oath.tax))) / 100)
}
export function feudalTurn(g: Galaxy) {
  reconcileWars(g)
  for (const [id, f] of g.factions.entries())
    if (f.liege !== undefined && g.treaties[id]![f.liege] !== 'War') pay(g, id, f.liege, 8, 'Vassal tribute')
  for (const t of g.archive?.titles ?? []) {
    const o = t.oath,
      retained = dues(g, t)
    if (!o || t.holder < 0 || t.holder === superior(g, t)?.holder) continue
    if (retained) {
      post(g, t.realm, 'Operations', t.name + ' · feudal share', -retained)
      o.coffers = Math.min(1e9, o.coffers + retained)
    }
    const before = o.loyalty
    o.loyalty = Math.min(100, Math.max(0, before + Math.round((80 - o.tax - o.levy) / 20)))
    if (before >= 25 && o.loyalty < 25) note(g, t.name + ' refused taxes and levies.')
    if (before < 25 && o.loyalty >= 25) note(g, t.name + ' renewed allegiance.')
  }
  for (const w of g.wars ?? []) {
    if (w.end >= 0) continue
    const { attacker: a, defender: b } = w
    const left = g.factions[a]!,
      right = g.factions[b]!
    if (!left.ai || !right.ai || (!g.observer && (a === g.player || b === g.player)) || g.turn - w.start < 12)
      continue
    const { score, fatigue } = warScore(g, w)
    if (score >= 50 || score <= -50 || fatigue >= 80)
      peace(g, a, b, score >= 50 && w.cause === 5 ? 1 : score <= -50 ? 2 : 3, 24, true)
  }
}
