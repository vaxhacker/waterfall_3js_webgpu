import { type Faction, type Galaxy, climates, note } from '@4xsimulator/sdk/model'
import { adult } from '@4xsimulator/sdk/lineage'
export const traits = ['Adaptable', 'Long-lived', 'Fecund', 'Artificers', 'Stargazers'] as const
export const rigs = ['Astral barque', 'Sun cutter', 'Siege galleon', 'Ward ark'] as const
export const missions = ['Chart theft', 'Steal research', 'Disrupt supply', 'Expose secrets'] as const
export const paths = [
  [
    ['Aether sight', '+1 science per colony'],
    ['Star sails', '+1 jump'],
    ['Ward script', '+20% armour'],
    ['Living soil', '+1 growth'],
    ['Moonfire', '+25% firepower'],
    ['Deep sight', '+10 science per survey'],
    ['Silver vines', 'Ice colonies need no habitat'],
    ['Star forge', '+3 ore per colony'],
    ['Shadow gate', '+20 intrigue'],
    ['Worldsong', '+4 science per colony'],
    ['Stoneweave', '+1 construction progress per month'],
    ['Dowsing', '+1 luxury per miner'],
    ['Fair winds', '−6 points of storm risk'],
    ['Astral ink', '+2 lore per month'],
    ['Duelling runes', '+3 points per contest round'],
    ['Star mantle', '+20% armour'],
  ],
  [
    ['Council rites', '+1 mana per colony'],
    ['Knight orders', '+10% firepower'],
    ['Guild charter', '+2 mana per colony'],
    ['Pilgrim road', '+1 lore per month'],
    ['Shield oath', '+20% armour'],
    ['Great fairs', '+1 ore per colony'],
    ['Bard colleges', '+2 science per colony'],
    ['Royal levy', '+4 soldiers per muster'],
    ['Veiled court', '+15 intrigue'],
    ['Grand concord', '+4 mana per colony'],
    ['Masons', '+1 construction progress per month'],
    ['Caravans', '+3 mana per luxury sale'],
    ['Wayhouses', '−6 points of storm risk'],
    ['Minstrels', '+2 renown per month'],
    ['Lists', '+3 points per contest round'],
    ['Crown ports', '+2 ore per colony'],
  ],
] as const
export interface Codex {
  portrait: number
  climate: number
  trait: number
  rig: number
  magic: number[]
  traditions: number[]
  lore: number
  renown: number
  study: number
  custom: number
  web: boolean
  free: boolean
  scheme: { target: number; agent: number; kind: number; due: number } | null
  secrets: number
}
export function codex(f: Faction): Codex {
  return (
    f.codex ?? {
      portrait: 0,
      climate: 2,
      trait: 0,
      rig: 0,
      magic: [],
      traditions: [],
      lore: 15,
      renown: 15,
      study: -1,
      custom: -1,
      web: true,
      free: false,
      scheme: null,
      secrets: 0,
    }
  )
}
export function change(f: Faction) {
  const c = codex(f)
  f.codex = c
  return c
}
export const spell = (f: Faction, n: number) => Number(f.codex?.magic.includes(n) ?? false)
export const tradition = (f: Faction, n: number) => Number(f.codex?.traditions.includes(n) ?? false)
export const trait = (f: Faction, n: number) => Number((f.codex?.trait ?? 0) === n)
export const rig = (f: Faction, n: number) => Number((f.codex?.rig ?? 0) === n)
export const topics = ['magic', 'traditions'] as const
export const projects = ['study', 'custom'] as const
export const funds = ['lore', 'renown'] as const
export function requires(n: number, web: boolean): number[] {
  const tree = [[], [0], [0], [0], [1], [2], [3], [4], [6], [7], [4], [5], [6], [7], [8], [9]]
  if (web && n >= 10) return [[4], [5], [6], [7, 4], [8, 6], [9, 5]][n - 10] ?? []
  if (web && n >= 7) return n === 9 ? [7, 8] : n === 7 ? [4, 5] : [5, 6]
  return tree[n] ?? []
}
export function price(n: number) {
  return 12 + 6 * Math.ceil(n / 3)
}
export function study(g: Galaxy, i: number, branch: 0 | 1, n: number, grant = false) {
  const f = g.factions[i]!,
    c = change(f),
    list = c[topics[branch]],
    project = projects[branch]
  if (!paths[branch][n] || list.includes(n) || f.extinct)
    throw Error('Choose a new discovery for a living realm.')
  if (!grant && !c.free && !requires(n, c.web).every(q => list.includes(q)))
    throw Error('Complete the linked discoveries first.')
  if (grant || c.free) {
    list.push(n)
    if (c[project] === n) c[project] = -1
    note(g, f.name + ' learned ' + paths[branch][n]![0])
  } else {
    c[project] = n
    note(g, f.name + ' began studying ' + paths[branch][n]![0])
  }
}
export function odds(g: Galaxy, i: number, target: number, agent: number) {
  const f = g.factions[i]!,
    q = g.factions[target]!,
    p = g.archive?.people[agent]
  return Math.max(
    5,
    Math.min(
      95,
      45 +
        (f.leaders.find(l => l.person === agent)?.skill ?? 1) * 4 +
        20 * spell(f, 8) +
        15 * tradition(f, 8) -
        15 * tradition(q, 8) -
        (p?.ill ? 25 : 0),
    ),
  )
}
export function scheme(g: Galaxy, i: number, target: number, agent: number, kind: number) {
  const f = g.factions[i]!,
    q = g.factions[target]
  if (
    !q ||
    i === target ||
    f.extinct ||
    q.extinct ||
    !missions[kind] ||
    !adult(g, agent) ||
    g.archive!.people[agent]!.realm !== i ||
    f.codex?.scheme
  )
    throw Error('Choose a free court, adult agent and foreign target.')
  change(f).scheme = { target, agent, kind, due: g.turn + 3 }
  note(g, f.name + ' sent ' + g.archive!.people[agent]!.name + ' on ' + missions[kind] + ' against ' + q.name)
}
export function cultureTurn(g: Galaxy) {
  for (const [i, f] of g.factions.entries()) {
    if (f.extinct) {
      if (f.codex) f.codex.scheme = null
      continue
    }
    const c = change(f)
    c.lore = Math.min(
      1e9,
      c.lore +
        2 +
        2 * spell(f, 13) +
        tradition(f, 3) +
        Number(f.leaders.some(l => l.role === 'Scientist' && l.active)),
    )
    c.renown = Math.min(
      1e9,
      c.renown + 1 + 2 * tradition(f, 13) + g.treaties[i]!.filter(t => t === 'Trade').length,
    )
    for (const branch of [0, 1] as const) {
      const n = c[projects[branch]],
        key = funds[branch]
      if (n >= 0 && c[key] >= price(n)) {
        c[key] -= price(n)
        study(g, i, branch, n, true)
      }
    }
    const s = c.scheme
    if (!s) continue
    const q = g.factions[s.target]!
    if (!adult(g, s.agent) || q.extinct) {
      c.scheme = null
      note(g, f.name + ' abandoned ' + missions[s.kind])
      continue
    }
    if (s.due > g.turn) continue
    c.scheme = null
    const die = (Math.imul(g.seed + g.turn + 31 * s.agent, 2654435761) >>> 0) % 100
    if (die >= odds(g, i, s.target, s.agent)) {
      const agent = g.archive!.people[s.agent]!
      agent.health = Math.max(1, agent.health - 25)
      if (g.treaties[i]![s.target] === 'Trade') g.treaties[i]![s.target] = g.treaties[s.target]![i] = 'Peace'
      note(g, q.name + ' exposed ' + agent.name + ' · −25 health. Trade suspended.')
      continue
    }
    c.secrets++
    if (s.kind === 0)
      for (const star of g.systems)
        if (star.surveyed.includes(s.target) && !star.surveyed.includes(i)) star.surveyed.push(i)
    if (s.kind === 1) {
      const stolen = Math.min(50, q.science, 1e9 - f.science)
      q.science -= stolen
      f.science += stolen
    }
    if (s.kind === 2) {
      for (const v of g.fleets)
        if (v.owner === s.target) {
          delete v.passage
          v.path = []
          v.power = Math.max(1, Math.floor(v.power * 0.8))
        }
    }
    if (s.kind === 3) {
      change(q).renown = Math.max(0, change(q).renown - 30)
      c.renown = Math.min(1e9, c.renown + 15)
    }
    note(g, f.name + ' succeeded at ' + missions[s.kind] + ' in ' + q.name)
  }
}
export function readCodex(g: Galaxy, i: number, c: Codex) {
  const range = (v: number, n: number, min = 0) => Number.isInteger(v) && v >= min && v < n
  const fields = Object.keys(codex({} as Faction))
  if (
    !c ||
    Object.keys(c).length !== fields.length ||
    fields.some(k => !Object.hasOwn(c, k)) ||
    !range(c.portrait, 12) ||
    !range(c.climate, climates.length) ||
    !range(c.trait, traits.length) ||
    !range(c.rig, rigs.length) ||
    typeof c.free !== 'boolean' ||
    typeof c.web !== 'boolean' ||
    ![c.renown, c.lore, c.secrets].every(n => range(n, 1e9 + 1)) ||
    ![c.study, c.custom].every(n => range(n, paths[0].length, -1)) ||
    ![c.magic, c.traditions].every(
      a => Array.isArray(a) && new Set(a).size === a.length && a.every(n => range(n, paths[0].length)),
    )
  )
    throw Error('Invalid magic or traditions.')
  const s = c.scheme
  if (
    s !== null &&
    (!s ||
      Object.keys(s).length !== 4 ||
      !range(s.target, g.factions.length) ||
      s.target === i ||
      !range(s.kind, missions.length) ||
      !range(s.due, g.turn + 4, g.turn + 1) ||
      g.archive?.people[s.agent]?.realm !== i)
  )
    throw Error('Invalid intrigue.')
}
