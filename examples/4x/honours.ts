import { siteOf } from '@4xsimulator/sdk/fleet'
import { note, type Galaxy } from '@4xsimulator/sdk/model'
import { deposit, scanned } from '@4xsimulator/sdk/voyages'

// Campaign milestones belong to the active timeline. The desktop renders
// Waterfall's achievement cards but never writes to its global player profile.
// Saved unlock months and card IDs use these indices. Append new medals only.
export const medals = [
  ['Celestial atlas', 'Survey ten systems with one empire.', 10],
  ['Pillars of heaven', 'Install four facilities in the same star system.', 4],
  ['The long watch', 'Run the simulation for 120 months.', 120],
  ['A new banner', 'Pass a title to a successor.', 1],
  ['Constellation of kin', 'Welcome a child during the simulation.', 1],
  ['Court in shadow', 'Complete three successful schemes.', 3],
  ['The ninth circle', 'Learn every spell in one realm.', 16],
  ['A common song', 'Complete a tradition tree.', 16],
  ['Armada', 'Gather twenty combat ships in one stack.', 20],
  ['Across the void', 'Embark an army on a spelljammer.', 1],
  ['Council of stars', 'Sign three trade pacts with a single realm.', 3],
  ['From the ashes', 'Observe the dissolution of a realm.', 1],
  ['Crown of laurels', 'Win a space tournament.', 1],
  ['A familiar face', 'Meet three different court hosts with one realm.', 3],
  ['Rich seams', 'Mine two different luxuries at once with one realm.', 2],
  ['Oaths of fealty', 'Sign feudal contracts for two titles in one realm.', 2],
  ['Terms of victory', 'End a war by enforcing demands.', 1],
  ['Quiet borders', 'Sign a white peace with a truce of at least 24 months.', 24],
] as const
export function counts(g: Galaxy) {
  const best = (fn: (id: number) => number) => Math.max(...g.factions.map((_, id) => fn(id)))
  const mines = g.factions.map(() => new Set<number>())
  for (const ship of g.fleets) {
    if (!ship.mining || ship.path.length) continue
    const system = g.systems[ship.at]!
    const ore = deposit(system, siteOf(g, ship))
    if (ore && scanned(system, ship.owner)) mines[ship.owner]!.add(ore.type)
  }
  const contracts = g.factions.map(() => 0)
  for (const title of g.archive?.titles ?? []) if (title.oath && title.holder >= 0) contracts[title.realm]!++
  const wars = g.wars ?? []
  return [
    best(i => g.systems.filter(s => s.surveyed.includes(i)).length),
    Math.max(
      ...g.systems.map(
        s => (s.works?.length ?? 0) + s.planets.reduce((n, p) => n + (p.works?.length ?? 0), 0),
      ),
    ),
    g.turn,
    Number(g.archive?.titles.some(t => t.reigns.length > 1 && t.holder >= 0) ?? false),
    Number(g.archive?.people.some(p => p.born > 0 && p.parents.length === 2) ?? false),
    best(i => g.factions[i]!.codex?.secrets ?? 0),
    best(i => g.factions[i]!.codex?.magic.length ?? 0),
    best(i => g.factions[i]!.codex?.traditions.length ?? 0),
    Math.max(0, ...g.fleets.map(f => (f.science || f.mining ? 0 : Math.ceil(f.power / 8)))),
    Number(g.fleets.some(f => !!f.marines)),
    best(i => g.treaties[i]!.filter(v => v === 'Trade').length),
    Number(g.factions.some(v => v.extinct)),
    best(i => g.factions[i]!.laurels ?? 0),
    best(i => new Set(g.factions[i]!.contacts).size),
    best(i => mines[i]!.size),
    Math.max(...contracts),
    Number(wars.some(w => w.end >= 0 && w.settlement === 1)),
    Math.max(0, ...wars.map(w => (w.end >= 0 && w.settlement === 0 ? w.truce - w.end : 0))),
  ]
}
export function review(g: Galaxy) {
  const values = counts(g)
  medals.forEach(([name, _, target], i) => {
    if (values[i]! < target || (g.awards?.[i] ?? -1) >= 0) return
    // Older saves have shorter arrays. A gap would serialize as an invalid null month.
    g.awards ??= []
    while (g.awards.length < medals.length) g.awards.push(-1)
    g.awards[i] = g.turn
    note(g, 'Achievement · ' + name)
  })
}
