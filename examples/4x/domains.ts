import { hereditary, type Title } from '@4xsimulator/sdk/lineage'
import { note, type Galaxy, type Faction } from '@4xsimulator/sdk/model'
export const ministries = ['Steward', 'Archmage', 'Marshal', 'High admiral'] as const
export const vocations = ['Governor', 'Scientist', 'General', 'Admiral'] as const
export function seats(f: Faction) {
  if (Array.isArray(f.council)) return f.council
  return vocations.map(role => f.leaders.find(l => l.role === role && l.active)?.person ?? -1)
}
export function minister(f: Faction, seat: number) {
  const id = seats(f)[seat]
  return f.leaders.find(l => l.person !== undefined && l.person === id)
}
export function bonus(f: Faction, seat: number) {
  const l = minister(f, seat)
  if (!l || f.extinct) return 0
  return Math.ceil(l.skill / (l.role === vocations[seat] ? 2 : 4))
}
export function appointMinister(g: Galaxy, id: number, seat: number, person: number) {
  const f = g.factions[id]
  if (!f || !ministries[seat] || f.extinct) throw Error('Choose a living realm and office.')
  const l = f.leaders.find(l => l.person === person)
  if (person !== -1 && !l) throw Error('Choose an officer from this realm.')
  f.council = seats(f).map(n => (n === person ? -1 : n))
  f.council[seat] = person
  note(g, f.name + ' · ' + ministries[seat] + ' · ' + (l?.name ?? 'Seat vacated'))
}
export function capital(g: Galaxy, id: number): [number, number] | undefined {
  const seat = g.factions[id]?.capital
  if (seat && g.systems[seat[0]]?.planets[seat[1]]?.owner === id) return seat
  for (const [i, s] of g.systems.entries()) {
    const j = s.planets.findIndex(p => p.owner === id)
    if (j >= 0) return [i, j]
  }
  return
}
export function moveCapital(g: Galaxy, system: number, planet: number) {
  const p = g.systems[system]?.planets[planet]
  if (!p || p.owner < 0) throw Error('Choose a settled world.')
  const f = g.factions[p.owner]!
  f.council ??= 'auto'
  f.capital = [system, planet]
  note(g, p.name + ' became the capital of ' + f.name)
}
export function lordship(g: Galaxy, system: number, id: number) {
  return g.archive?.titles.find(t => t.realm === id && t.seat === system && t.world === -1)
}
export function territorialTitle(g: Galaxy, i: number, id: number) {
  const s = g.systems[i]!
  return (
    lordship(g, i, id)?.name ??
    ((hereditary(g.factions[id]!.government) ? 'March of ' : 'Province of ') + s.name).slice(0, 48)
  )
}
// One title per realm present in a system. A world duchy takes precedence.
export function syncDomains(g: Galaxy) {
  const a = g.archive
  if (!a) return
  const occupied = new Set<string>()
  for (const [i, s] of g.systems.entries())
    for (const p of s.planets) {
      if (p.owner >= 0) occupied.add(i + '/' + p.owner)
      if (p.owner < 0) delete p.construction
    }
  const keep: Title[] = []
  for (const t of a.titles) {
    if (t.seat < 0) {
      keep.push(t)
      continue
    }
    if (t.world < 0) {
      if (!occupied.delete(t.seat + '/' + t.realm)) continue
    } else if (g.systems[t.seat]?.planets[t.world]?.owner !== t.realm) continue
    keep.push(t)
  }
  a.titles = keep
  for (const key of occupied) {
    const [i, id] = key.split('/').map(Number) as [number, number]
    const crown = a.titles.find(t => t.realm === id && t.seat < 0)
    if (!crown) continue
    a.titles.push({
      seat: i,
      world: -1,
      name: territorialTitle(g, i, id),
      realm: id,
      holder: crown.holder,
      law: crown.law,
      reigns: [{ turn: g.turn, person: crown.holder }],
    })
  }
  for (const [id, f] of g.factions.entries()) {
    const c = capital(g, id)
    if (c) f.capital = c
    else delete f.capital
    f.council ??= 'auto'
    if (f.council !== 'auto') f.council = f.council.map(n => (f.leaders.some(l => l.person === n) ? n : -1))
    if (
      f.visits &&
      (f.extinct ||
        !c ||
        !g.systems[f.visits.system]?.planets[f.visits.planet] ||
        a.people[f.visits.traveler]?.died !== null)
    ) {
      note(g, f.name + ' ended its court journey.')
      delete f.visits
    }
  }
}
