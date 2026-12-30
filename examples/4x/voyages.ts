import { capital, lordship } from '@4xsimulator/sdk/domains'
import { adult } from '@4xsimulator/sdk/lineage'
import { change, spell, tradition } from '@4xsimulator/sdk/culture'
import { route, siteOf, spawnFleet, hull } from '@4xsimulator/sdk/fleet'
import { post } from '@4xsimulator/sdk/finance'
import { note, climates, type Galaxy, type Faction, type System } from '@4xsimulator/sdk/model'
export const luxuries = [
  'Star amber',
  'Void silk',
  'Moon pearls',
  'Fire opals',
  'Frostwine',
  'Sun spice',
  'Dragon glass',
  'Aether salt',
] as const
export function deposit(s: System, site: number) {
  const p = s.planets[site]
  if (!p && site !== -3) return
  const key = p
    ? climates.indexOf(p.climate) + p.size + Math.floor(p.phase * 2)
    : Math.floor(s.x * 983 + s.y * 97)
  return {
    type: key % luxuries.length,
    amount: p ? Math.ceil(p.richness / 2) : 1 + Math.floor(Math.abs(s.z) * 2),
  }
}
export function scanned(s: System, id: number) {
  return !!s.explored?.includes(id) || s.planets.some(p => p.owner === id)
}
export const stores = (f: Faction) => f.luxuries ?? luxuries.map(() => 0)
export const delight = (f: Faction) => stores(f).filter(n => n > 0).length
export function launch(g: Galaxy, at: number, kind: 'Science' | 'Mining' | 'Fleet') {
  const id = g.nextFleet
  spawnFleet(g, at, kind + ' ' + id, kind === 'Fleet' ? 3 * hull : hull, kind === 'Science')
  if (kind === 'Mining') {
    const v = g.fleets.at(-1)!
    v.mining = true
    v.site = -3
  }
  return id
}
export function reveal(g: Galaxy, at: number, id: number) {
  const s = g.systems[at]!
  if (!s.surveyed.includes(id)) s.surveyed.push(id)
  s.explored ??= []
  if (!s.explored.includes(id)) s.explored.push(id)
  note(
    g,
    g.factions[id]!.name +
      ' mapped the deposits in ' +
      s.name +
      ' · ' +
      luxuries[deposit(s, -3)!.type] +
      ' in the belt',
  )
}
export function sell(g: Galaxy, id: number, k: number, to = -1) {
  const f = g.factions[id]!
  if (!f || f.extinct || !luxuries[k] || !f.luxuries?.[k]) throw Error('Choose an available luxury.')
  const price = 8 + tradition(f, 11) * 3
  if (to !== -1) {
    const buyer = g.factions[to]
    if (!buyer || buyer.extinct || g.treaties[id]![to] !== 'Trade') throw Error('Select a trade partner.')
    buyer.luxuries = stores(buyer)
    if (buyer.luxuries[k]! >= 1e9) throw Error('Stockpile full.')
    buyer.luxuries[k]!++
    post(g, to, 'Operations', luxuries[k]!, -price)
  }
  post(g, id, 'Operations', luxuries[k]!, price)
  f.luxuries[k]!--
  note(
    g,
    f.name +
      ' sold ' +
      luxuries[k] +
      ' to ' +
      (g.factions[to]?.name ?? 'local traders') +
      ' for ' +
      price +
      ' credits.',
  )
}
export const contests = ['Orbital joust', 'Spelljammer regatta', 'Arcane duel'] as const
export const favored = ['General', 'Admiral', 'Scientist'] as const
export const purposes = ['Court visit', 'Space tournament', 'Pilgrimage'] as const
export const stormRisk = (f: Faction, guard: number) =>
  Math.max(0, 16 - 2 * guard - 6 * (spell(f, 12) + tradition(f, 12)))
export function embarkTour(
  g: Galaxy,
  id: number,
  traveler: number,
  system: number,
  planet: number,
  purpose: number,
  guard: number,
  contest = 0,
) {
  const f = g.factions[id]!,
    a = g.archive,
    c = capital(g, id),
    p = g.systems[system]?.planets[planet]
  if (!a || !f || f.extinct || !c || !adult(g, traveler) || a.people[traveler]!.realm !== id || f.visits)
    throw Error('Choose an available adult and a realm with a capital.')
  if (
    !p ||
    p.owner < 0 ||
    !contests[contest] ||
    !purposes[purpose] ||
    !Number.isInteger(guard) ||
    guard < 0 ||
    guard > 8
  )
    throw Error('Choose a settled destination and escort.')
  const legs = route(g, c[0], system)
  if (!legs) throw Error('No route to that court.')
  f.visits = { traveler, system, planet, purpose, at: c[0], legs, returning: false, guard, contest }
  post(g, id, 'Operations', purposes[purpose]!, -(purpose === 1 ? 40 : 10) - guard * 3)
  note(g, a.people[traveler]!.name + ' departed for ' + p.name + ' · ' + purposes[purpose])
}
function visit(g: Galaxy, id: number) {
  const f = g.factions[id]!,
    v = f.visits,
    a = g.archive,
    c = capital(g, id)
  if (!v || !a || !c) return
  const person = a.people[v.traveler]!,
    p = g.systems[v.system]?.planets[v.planet]
  if (!p || p.owner < 0 || person.died !== null) {
    delete f.visits
    note(g, f.name + ' cancelled a journey.')
    return
  }
  const legs = route(g, v.at, v.returning ? c[0] : v.system)
  if (!legs) {
    note(g, person.name + ' returned by charter after the lanes closed.')
    delete f.visits
    return
  }
  const next = legs.shift()
  v.legs = legs
  if (next !== undefined) {
    v.at = next
    const star = g.systems[next]!
    const roll = (Math.imul(g.turn + v.traveler + g.seed, 2654435761) >>> 0) % 100
    if (roll < stormRisk(f, v.guard)) {
      person.health = Math.max(1, person.health - 6)
      note(g, person.name + ' lost 6 health crossing the storms of ' + star.name)
    }
  }
  if (legs.length) return
  if (v.returning) {
    note(g, person.name + ' returned to ' + g.systems[c[0]]!.planets[c[1]]!.name)
    delete f.visits
    return
  }
  const t =
    a.titles.find(t => t.realm === p.owner && t.seat === v.system && t.world === v.planet) ??
    lordship(g, v.system, p.owner)
  const court = a.people.flatMap((q, k) =>
    q.realm === p.owner && k !== v.traveler && adult(g, k) ? [k] : [],
  )
  const host = t && court.includes(t.holder) ? t.holder : court[(g.turn + v.traveler) % court.length]
  const reward = change(f)
  if (host !== undefined) {
    f.contacts ??= []
    if (!f.contacts.includes(host)) f.contacts.push(host)
    note(
      g,
      person.name +
        ' met ' +
        a.people[host]!.name +
        ' of House ' +
        a.people[host]!.house +
        ' at ' +
        p.name +
        '.',
    )
  }
  if (v.purpose === 1) {
    const contest = v.contest ?? 0
    const guests = g.factions.flatMap((realm, i) => {
      if (realm.extinct || i === p.owner || i === id || g.treaties[p.owner]![i] === 'War') return []
      const champion = a.people.findIndex((q, k) => q.realm === i && adult(g, k))
      return champion < 0 ? [] : [champion]
    })
    const entrants = [v.traveler, ...court.slice(0, 4), ...guests].slice(0, 8)
    const standings = entrants
      .map(k => {
        const who = a.people[k]!,
          leader = g.factions[who.realm]!.leaders.find(l => l.person === k)
        const skill = (leader?.skill ?? 0) * (leader?.role === favored[contest] ? 3 : 1)
        let points = 0
        for (let r = 0; r < 3; r++) {
          const roll = (Math.imul(g.seed + 31 * k + g.turn + 13 * r + contest, 2654435761) >>> 0) % 24
          points +=
            Math.floor(who.health / 10) +
            skill +
            roll +
            3 * (spell(g.factions[who.realm]!, 14) + tradition(g.factions[who.realm]!, 14))
        }
        return { person: k, points }
      })
      .sort((x, y) => y.points - x.points)
    const winner = standings[0]!.person
    const champion = a.people[winner]!,
      side = g.factions[champion.realm]!
    const result = { turn: g.turn, venue: p.name, contest, standings }
    for (const realm of new Set(entrants.map(k => g.factions[a.people[k]!.realm]!))) {
      realm.games = [result, ...(realm.games ?? [])].slice(0, 12)
    }
    side.laurels = Math.min(1e9, (side.laurels ?? 0) + 1)
    const record = change(side)
    record.renown = Math.min(1e9, record.renown + 30)
    note(
      g,
      champion.name +
        ' won the ' +
        contests[contest] +
        ' at ' +
        p.name +
        ' against ' +
        (entrants.length - 1) +
        ' challengers · +30 renown',
    )
    if (contest === 0 && standings.length > 1 && standings.at(-1)!.points % 3 === 0) {
      const injured = a.people[standings.at(-1)!.person]!
      injured.health = Math.max(1, injured.health - 5)
      note(g, injured.name + ' was unseated in the joust · −5 health')
    }
  } else if (v.purpose === 2) reward.lore = Math.min(1e9, reward.lore + 20)
  else reward.renown = Math.min(1e9, reward.renown + 12)
  v.returning = true
  v.legs = route(g, v.at, c[0]) ?? []
}
export function voyageTurn(g: Galaxy) {
  for (const f of g.fleets) {
    if (!f.mining || f.path.length) continue
    const s = g.systems[f.at]!,
      d = deposit(s, siteOf(g, f))
    if (!d || !scanned(s, f.owner)) continue
    const realm = g.factions[f.owner]!
    realm.luxuries = stores(realm)
    const n = d.amount + spell(realm, 11)
    if (!realm.luxuries[d.type])
      note(g, f.name + ' began extracting ' + luxuries[d.type] + ' in ' + s.name + ' · ' + n + ' / month')
    realm.luxuries[d.type] = Math.min(1e9, realm.luxuries[d.type]! + n)
  }
  for (const id of g.factions.keys()) {
    visit(g, id)
    const f = g.factions[id]!
    if (!f.luxuries || f.extinct) continue
    if (g.turn % 12 === 0) f.luxuries = f.luxuries.map(n => Math.max(0, n - 1))
  }
}
