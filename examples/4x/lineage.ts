import { ballotRule, election } from '@4xsimulator/sdk/diet'
import { note, type Galaxy, type Leader, type Planet } from '@4xsimulator/sdk/model'

export const laws = ['Eldest branch', 'Youngest branch', 'House seniority', 'Appointment'] as const
export const doctrines = ['Pilgrimage', 'Inquiry', 'Stewardship', 'Martial order'] as const
export const governments = [
  'Feudal monarchy',
  'Hereditary marshalate',
  'Merchant principality',
  'Elective monarchy',
  'Temple council',
  'Republic',
  'Council of Syndics',
  'Chancery of Engines',
  'Arcane Despotate',
  'Theocracy',
  'Imperial Diet',
  'Democracy',
] as const
export interface Person {
  element?: number
  memories?: { of: number; turn: number; reason: string; change: number }[]
  virtues?: number[]
  name: string
  house: string
  realm: number
  born: number
  died: number | null
  portrait: number
  faith: number
  parents: number[]
  adopted: number[]
  legitimate: boolean
  health: number
  ill: boolean
  pregnancy: { other: number; due: number; legitimate: boolean } | null
}
export interface Title {
  oath?: { tax: number; levy: number; loyalty: number; coffers: number }
  name: string
  realm: number
  holder: number
  law: (typeof laws)[number]
  seat: number
  world: number
  reigns: { person: number; turn: number }[]
}
export interface Archive {
  people: Person[]
  unions: { a: number; b: number; from: number; end: number | null; reason: string }[]
  titles: Title[]
  faiths: { name: string; doctrine: (typeof doctrines)[number]; head: number; office: string }[]
  states: number[]
  families: boolean
  courtship?: 'realm' | 'galaxy'
  illness: boolean
  inheritance: boolean
}
const names = [
  'Eris',
  'Ysolde',
  'Cael',
  'Rook',
  'Elian',
  'Solenne',
  'Imri',
  'Bryn',
  'Myr',
  'Cassian',
  'Fara',
  'Oren',
  'Tamsin',
  'Aster',
  'Aurel',
  'Selene',
  'Dara',
  'Niall',
  'Lucan',
  'Petra',
  'Alois',
  'Orla',
  'Valen',
]
const houses = [
  'Corvin',
  'Luneth',
  'Halcyon',
  'Vesper',
  'Ashvale',
  'Mirren',
  'Caldera',
  'Arquet',
  'Sorrel',
  'Flint',
  'Talus',
  'Rime',
  'Sable',
]
const pick = (seed: number, id: number, n: number) =>
  ((Math.imul(id + 7, 2654435761) ^ Math.imul(seed, 2246822519)) >>> 0) % n
export function hereditary(gov: string) {
  return (
    !/elective/i.test(gov) &&
    /monarch|feudal|kingdom|dynast|hereditary|principalit|sultanate|imperial|duchy|empire|clans/i.test(gov)
  )
}
export function years(g: Galaxy, p: Person) {
  return Math.floor(((p.died ?? g.turn) - p.born) / 12)
}
export function spouse(a: Archive, id: number) {
  const u = a.unions.find(u => u.end === null && (u.a === id || u.b === id))
  return u ? (u.a === id ? u.b : u.a) : -1
}
export const living = (p: Person) => p.died === null
export const legal = (p: Person) => (p.adopted.length ? p.adopted : p.legitimate ? p.parents : [])
export function children(a: Archive, id: number) {
  return a.people.flatMap((p, k) => (p.parents.includes(id) || p.adopted.includes(id) ? [k] : []))
}
export function line(a: Archive, t: Title) {
  if (t.law === 'Appointment' || t.holder < 0) return []
  const kin = new Map<number, number[]>()
  a.people.forEach((p, k) => {
    for (const parent of legal(p)) {
      const group = kin.get(parent) ?? []
      group.push(k)
      kin.set(parent, group)
    }
  })
  const order = (i: number, j: number) =>
    (a.people[i]!.born - a.people[j]!.born) * (t.law === 'Youngest branch' ? -1 : 1) || i - j
  const seen = new Set([t.holder]),
    heirs: number[] = []
  function branch(k: number) {
    if (seen.has(k)) return
    seen.add(k)
    if (living(a.people[k]!)) heirs.push(k)
    for (const c of (kin.get(k) ?? []).sort(order)) branch(c)
  }
  if (t.law !== 'House seniority') {
    for (const c of (kin.get(t.holder) ?? []).sort(order)) branch(c)
    const queue = legal(a.people[t.holder]!).slice()
    for (const parent of queue) {
      if (seen.has(parent)) continue
      branch(parent)
      queue.push(...legal(a.people[parent]!))
    }
  }
  const house = a.people[t.holder]!.house
  for (const k of a.people
    .flatMap((p, i) =>
      p.house === house && p.realm === t.realm && living(p) && (p.legitimate || p.adopted.length) ? [i] : [],
    )
    .sort(order))
    if (!seen.has(k)) heirs.push(k)
  return heirs
}
export function adult(g: Galaxy, k: number) {
  const p = g.archive?.people[k]
  return !!p && living(p) && years(g, p) >= 18
}
function make(g: Galaxy, realm: number, age: number, house?: string) {
  const a = g.archive!,
    id = a.people.length
  const family = house ?? houses[pick(g.seed, id, houses.length)]!
  const name = names[pick(g.seed + 31, id, names.length)]! + ' ' + family
  const p: Person = {
    name: name.slice(0, 48),
    house: family,
    realm,
    born: g.turn - age * 12,
    died: null,
    portrait: pick(g.seed, id, 12),
    faith: a.states[realm] ?? 0,
    parents: [],
    adopted: [],
    legitimate: true,
    health: 100,
    ill: false,
    pregnancy: null,
  }
  a.people.push(p)
  return id
}
export function citizen(g: Galaxy, realm: number, age = 25, house?: string) {
  const a = g.archive!
  const id = make(g, realm, age, house)
  const p = a.people[id]!
  for (const n of [25, 28]) {
    const parent = make(g, realm, age + n, n === 25 ? p.house : undefined)
    const q = a.people[parent]!
    if (age + n >= 88) {
      q.died = q.born + 87 * 12
      q.health = 0
    }
    p.parents.push(parent)
  }
  return id
}
export function register(g: Galaxy, i: number, l: Leader) {
  const a = g.archive!
  if (l.person === undefined) l.person = citizen(g, i, l.age, l.name.split(' ').at(-1) || undefined)
  const p = a.people[l.person]!
  p.name = l.name
  p.portrait = l.portrait
  if (years(g, p) !== l.age) p.born = g.turn - (g.turn % 12) - l.age * 12
}
export function ensureFamilies(g: Galaxy) {
  g.archive ??= {
    people: [],
    unions: [],
    titles: [],
    states: [],
    families: true,
    illness: true,
    inheritance: true,
    faiths: [
      { name: 'Space Catholics', doctrine: 'Pilgrimage', head: -1, office: 'Space Pope' },
      { name: 'Order of the Comet', doctrine: 'Martial order', head: -1, office: 'Grand Master' },
      { name: 'The Astral Library', doctrine: 'Inquiry', head: -1, office: 'First Reader' },
      { name: 'Keepers of the Grove', doctrine: 'Stewardship', head: -1, office: 'High Druid' },
    ],
  }
  const a = g.archive
  for (let i = a.states.length; i < g.factions.length; i++) {
    const f = g.factions[i]!
    a.states.push(i % 4)
    for (const l of f.leaders) register(g, i, l)
    const holder = f.leaders[0]?.person ?? citizen(g, i, 42)
    const title = hereditary(f.government)
    a.titles.push({
      name: title ? 'High Crown' : 'First Speaker',
      realm: i,
      holder,
      seat: -1,
      world: -1,
      law: title ? 'Eldest branch' : 'Appointment',
      reigns: [{ person: holder, turn: g.turn }],
    })
    if (title && adult(g, holder)) {
      const partner = citizen(g, i, Math.max(24, years(g, a.people[holder]!) - 2))
      a.unions.push({ a: holder, b: partner, from: g.turn, end: null, reason: '' })
      for (const n of [20, 25]) {
        const age = years(g, a.people[partner]!) - n
        if (age < 0) continue
        const id = make(g, i, age, a.people[holder]!.house)
        a.people[id]!.parents = [holder, partner]
      }
    }
    if (title) rule(g, i, f.government)
    const faith = a.faiths[a.states[i]!]!
    if (faith.head < 0) faith.head = citizen(g, i, 59)
  }
  return a
}
function ancestry(a: Archive, id: number) {
  const family = new Set([id])
  for (const i of family) {
    const p = a.people[i]!
    for (const parent of [...p.parents, ...p.adopted]) family.add(parent)
  }
  return family
}
export function eligible(g: Galaxy, id: number, k: number) {
  if (k === id || !adult(g, id) || !adult(g, k)) return false
  const a = g.archive!,
    anc = ancestry(a, id)
  return ![...ancestry(a, k)].some(i => anc.has(i))
}
export function marry(g: Galaxy, id: number, k: number) {
  const a = g.archive!
  if (!eligible(g, id, k) || spouse(a, id) >= 0 || spouse(a, k) >= 0)
    throw Error('Choose two unmarried, unrelated adults.')
  a.unions.push({ a: id, b: k, from: g.turn, end: null, reason: '' })
  note(g, a.people[id]!.name + ' married ' + a.people[k]!.name + '.')
}
export function divorce(g: Galaxy, id: number, reason = 'Divorce') {
  const a = g.archive!,
    u = a.unions.find(u => u.end === null && (u.a === id || u.b === id))
  if (!u) throw Error('No current marriage.')
  u.end = g.turn
  u.reason = reason
  if (reason === 'Divorce') note(g, a.people[u.a]!.name + ' and ' + a.people[u.b]!.name + ' divorced.')
}
export function conceive(g: Galaxy, id: number, k: number) {
  const a = g.archive!,
    p = a.people[id]!
  if (!eligible(g, id, k) || p.pregnancy)
    throw Error('Choose unrelated adults and a parent without a current pregnancy.')
  p.pregnancy = { other: k, due: g.turn + 9, legitimate: spouse(a, id) === k }
  note(g, p.name + ' and ' + a.people[k]!.name + ' expect a child in nine months.')
}
export function adopt(g: Galaxy, id: number, child: number) {
  const a = g.archive!,
    p = a.people[child]!,
    q = a.people[id]!
  if (
    !adult(g, id) ||
    !p ||
    !living(p) ||
    p.born - q.born < 216 ||
    ancestry(a, id).has(child) ||
    spouse(a, id) === child ||
    q.parents.some(n => p.parents.includes(n))
  )
    throw Error('Select a younger person outside the direct ancestral line.')
  const partner = spouse(a, id)
  p.adopted = [id]
  if (partner >= 0 && p.born - a.people[partner]!.born >= 216 && !ancestry(a, partner).has(child))
    p.adopted.push(partner)
  p.house = q.house
  note(g, q.name + ' adopted ' + p.name + ' into House ' + p.house + '.')
}
export function invest(g: Galaxy, t: Title, k: number) {
  if (k !== -1 && (!g.archive?.people[k] || !living(g.archive.people[k]!)))
    throw Error('Choose a living title holder.')
  if (t.holder === k) return
  t.holder = k
  t.reigns.push({ person: k, turn: g.turn })
  const p = g.archive!.people[k]
  const policy = g.factions[t.realm]!.finance?.society.institutions.policy
  if (t.seat < 0 && policy?.government === 'Monarchy' && p) policy.dynasty = ('House ' + p.house).slice(0, 48)
  note(
    g,
    t.name +
      ' of ' +
      g.factions[t.realm]!.name +
      (p ? ' passed to ' + p.name + (years(g, p) < 18 ? ' under a regency.' : '.') : ' fell vacant.'),
  )
}
export function rule(g: Galaxy, r: number, government: string) {
  const f = g.factions[r]!
  f.government = government
  const dynastic = hereditary(government)
  const office = g.archive?.titles.find(t => t.realm === r && t.seat < 0)
  const ruler = g.archive?.people[office?.holder ?? -1]
  const policy = f.finance?.society.institutions.policy
  if (policy) {
    policy.government = dynastic ? 'Monarchy' : 'Civil'
    if (ruler && dynastic) policy.dynasty = ('House ' + ruler.house).slice(0, 48)
  }
  for (const t of g.archive?.titles ?? [])
    if (t.realm === r) {
      t.law = dynastic ? 'Eldest branch' : 'Appointment'
      if (t.seat === -1 && ['High Crown', 'First Speaker'].includes(t.name))
        t.name = dynastic ? 'High Crown' : 'First Speaker'
    }
}
export function succession(g: Galaxy, t: Title) {
  const a = g.archive!,
    f = g.factions[t.realm]!
  if (t.seat === -1 && ballotRule(f)) {
    const result = election(g, t)
    note(
      g,
      f.name +
        ' · ' +
        ballotRule(f) +
        ' ballot at succession · ' +
        result.totals.map(v => a.people[v.id]!.name + ' ' + v.votes).join(', '),
    )
    invest(g, t, result.winner)
    return
  }
  const role =
    f.government === 'Arcane Despotate' || f.government === 'Chancery of Engines'
      ? 'Scientist'
      : f.government === 'Council of Syndics'
        ? 'Governor'
        : undefined
  const eligible = f.leaders.filter(
    l => l.person !== t.holder && l.person !== undefined && adult(g, l.person),
  )
  const candidate =
    f.government === 'Theocracy'
      ? a.people.findIndex(
          (p, k) => k !== t.holder && p.realm === t.realm && p.faith === a.states[t.realm] && adult(g, k),
        )
      : role
        ? eligible.find(l => l.role === role)?.person
        : undefined
  const next =
    a.inheritance && hereditary(f.government) && t.law !== 'Appointment'
      ? line(a, t)[0]
      : candidate !== undefined && candidate >= 0
        ? candidate
        : eligible.find(l => l.active)?.person
  invest(g, t, next ?? -1)
}
export function death(g: Galaxy, k: number, cause = 'died') {
  const a = g.archive!,
    p = a.people[k]!
  if (!living(p)) return
  p.died = g.turn
  p.health = 0
  p.ill = false
  p.pregnancy = null
  if (spouse(a, k) >= 0) divorce(g, k, 'Widowed')
  const f = g.factions[p.realm]!
  f.leaders = f.leaders.filter(l => l.person !== k)
  if (f.ministers) f.ministers = f.ministers.map(id => (id === k ? -1 : id))
  if (f.nominee === k) delete f.nominee
  if (p.parents.length || a.titles.some(t => t.holder === k) || a.faiths.some(v => v.head === k))
    note(g, p.name + ' ' + cause + ' at age ' + years(g, p) + '.')
  for (const t of a.titles) if (t.holder === k) succession(g, t)
  for (const faith of a.faiths)
    if (faith.head === k) {
      const next = a.people.findIndex((q, id) => q.faith === p.faith && adult(g, id) && years(g, q) >= 35)
      faith.head = next
      note(
        g,
        faith.name + ' · ' + faith.office + (next >= 0 ? ' elected · ' + a.people[next]!.name : ' vacant'),
      )
    }
}
export function health(g: Galaxy, k: number, n: number) {
  const p = g.archive!.people[k]!
  if (!living(p)) throw Error('This person is deceased.')
  if (n <= 0) {
    death(g, k)
    return
  }
  p.health = Math.min(100, Math.round(n))
  if (p.health >= 80) p.ill = false
  note(g, p.name + ' · Health ' + p.health + '/100')
}
export function faithAt(g: Galaxy, p: Planet) {
  const a = g.archive
  if (!a || p.owner < 0) return undefined
  const state = a.states[p.owner]!
  return (p.faith ?? state) === state ? a.faiths[state] : undefined
}
export function setCourtship(g: Galaxy, mode: 'off' | 'rulers' | 'realm' | 'galaxy') {
  if (!['off', 'rulers', 'realm', 'galaxy'].includes(mode)) throw Error('Choose a courtship mode.')
  const a = ensureFamilies(g)
  a.families = mode !== 'off'
  if (mode === 'realm' || mode === 'galaxy') a.courtship = mode
  else delete a.courtship
}

function arrangeFamilies(g: Galaxy) {
  const a = g.archive!
  // Reserve places for pending births, including those arranged by the player.
  const expecting = new Set<number>()
  const counts = new Map<number, number>()
  let room = 100000 - a.people.length
  for (const [id, p] of a.people.entries()) {
    if (p.pregnancy) {
      expecting.add(id).add(p.pregnancy.other)
      room--
    }
    for (const k of new Set([...p.parents, ...p.adopted])) counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  const ready = (id: number) => {
    const p = a.people[id]!
    return living(p) && !p.ill && !expecting.has(id) && years(g, p) >= 21 && (counts.get(id) ?? 0) < 2
  }
  const expect = (id: number, other: number) => {
    conceive(g, id, other)
    expecting.add(id).add(other)
    room--
  }

  // Hereditary titles retain their own three-year calendar, even in a small court.
  const rulers = new Set<number>()
  for (const t of a.titles) {
    const f = g.factions[t.realm]!
    const id = t.holder
    if (f.extinct || !hereditary(f.government) || id < 0 || rulers.has(id)) continue
    rulers.add(id)
    if (!ready(id)) continue
    let other = spouse(a, id)
    if (other < 0) {
      if (room < 3 || a.unions.length >= 100000) continue
      other = citizen(g, a.people[id]!.realm, 27)
      room -= 3
      marry(g, id, other)
    }
    if (room <= 0 || g.turn % 36 !== 0 || expecting.has(other) || a.people[other]!.ill) continue
    if (eligible(g, id, other)) expect(id, other)
  }
  if (!a.courtship) return

  const married = new Set<number>()
  const exes = new Set<string>()
  for (const u of a.unions) {
    if (u.end === null) married.add(u.a).add(u.b)
    else if (u.reason === 'Divorce') exes.add(u.a + '/' + u.b).add(u.b + '/' + u.a)
  }
  const available = (id: number) => {
    const p = a.people[id]!
    return (
      !rulers.has(id) && !g.factions[p.realm]!.extinct && ready(id) && p.health >= 35 && years(g, p) <= 45
    )
  }
  // Rotate a bounded guest list so a large archive need not compare every pair.
  const guests: number[] = []
  const seats = g.factions.map(() => 12)
  const start = pick(g.seed + g.turn, 0, a.people.length)
  for (let i = 0; i < a.people.length; i++) {
    const id = (start + i) % a.people.length
    const realm = a.people[id]!.realm
    if (seats[realm]! > 0 && !married.has(id) && available(id)) {
      guests.push(id)
      seats[realm] = seats[realm]! - 1
    }
  }
  const matched = new Set<number>()
  for (const id of guests) {
    if (a.unions.length >= 100000) break
    const realm = a.people[id]!.realm
    if (matched.has(realm)) continue
    const match = (foreign: boolean) =>
      guests.find(k => {
        const other = a.people[k]!.realm
        if ((realm !== other) !== foreign || matched.has(other) || exes.has(id + '/' + k)) return false
        return eligible(g, id, k)
      })
    const other = (a.courtship === 'galaxy' ? match(true) : undefined) ?? match(false)
    if (other === undefined) continue
    marry(g, id, other)
    matched.add(realm).add(a.people[other]!.realm)
  }

  const births = new Set<number>()
  for (const u of a.unions) {
    if (room <= 0) break
    if (u.end !== null || Math.floor((g.turn - u.from) / 12) % 3 !== 0) continue
    const realm = a.people[u.a]!.realm
    if (a.courtship === 'realm' && a.people[u.b]!.realm !== realm) continue
    if (births.has(realm) || !available(u.a) || !available(u.b) || !eligible(g, u.a, u.b)) continue
    expect(u.a, u.b)
    births.add(realm)
  }
}

export function familyTurn(g: Galaxy) {
  const a = g.archive
  if (!a) return
  const annual = g.turn % 12 === 0
  const officers = new Set(g.factions.flatMap(f => f.leaders.map(l => l.person)))
  for (const [id, p] of a.people.slice().entries()) {
    if (!living(p)) continue
    const pregnancy = p.pregnancy
    if (pregnancy && pregnancy.due <= g.turn) {
      const child = make(g, p.realm, 0, p.house),
        baby = a.people[child]!
      baby.parents = [id, pregnancy.other]
      baby.legitimate = pregnancy.legitimate
      baby.faith = p.faith
      p.pregnancy = null
      note(
        g,
        baby.name +
          ' was born to ' +
          p.name +
          ' and ' +
          a.people[pregnancy.other]!.name +
          (baby.legitimate ? '.' : ' outside marriage.'),
      )
    }
    if (!annual) continue
    const age = years(g, p)
    if (
      !officers.has(id) &&
      age >= 81 + pick(g.seed, id, 18) + (g.factions[p.realm]!.codex?.trait === 1 ? 20 : 0)
    ) {
      death(g, id)
      continue
    }
    if (a.illness) {
      const roll = pick(g.seed + g.turn, id, 100)
      if (p.ill) {
        p.health -= age > 70 ? 28 : 14
        if (p.health <= 0) {
          death(g, id, 'died after illness')
          continue
        }
        if (roll < 54) {
          p.ill = false
          note(g, p.name + ' recovered from illness.')
        }
      } else {
        p.health = Math.min(100, p.health + 8)
        if (roll < (age > 70 ? 9 : 3)) {
          p.ill = true
          note(g, p.name + ' fell ill.')
        }
      }
    }
  }
  if (g.turn % 48 === 0)
    for (const t of a.titles) {
      const f = g.factions[t.realm]!
      if (t.seat !== -1 || f.extinct || f.government !== 'Democracy' || t.reigns.at(-1)?.turn === g.turn)
        continue
      const result = election(g, t, true)
      if (result.winner >= 0) {
        note(
          g,
          f.name +
            ' · popular election · ' +
            a.people[result.winner]!.name +
            ' won ' +
            result.totals[0]!.votes +
            ' votes.',
        )
        invest(g, t, result.winner)
      }
    }
  if (a.families && annual) arrangeFamilies(g)
}

/** One active marriage is enough to link two courts. The benefit never stacks. */
export function marriageTie(g: Galaxy, left: number, right: number) {
  const a = g.archive
  if (!a || left === right) return
  return a.unions.find(u => {
    if (u.end !== null) return false
    const x = a.people[u.a]!.realm,
      y = a.people[u.b]!.realm
    return (x === left && y === right) || (x === right && y === left)
  })
}
