import { note, type Galaxy } from '@4xsimulator/sdk/model'

// Campaign milestones belong to the active timeline. The desktop renders
// Waterfall's achievement cards but never writes to its global player profile.
export const medals = [
  ['Celestial atlas', 'Survey ten systems with one empire.', 10],
  ['Pillars of heaven', 'Install four facilities in the same star system.', 4],
  ['The long watch', 'Run the simulation for 120 months.', 120],
  ['A new banner', 'Pass a title to a successor.', 1],
  ['Constellation of kin', 'Welcome a child during the simulation.', 1],
  ['Court in shadow', 'Complete three successful schemes.', 3],
  ['The ninth circle', 'Learn every spell in one realm.', 10],
  ['A common song', 'Complete a tradition tree.', 10],
  ['Armada', 'Gather twenty combat ships in one stack.', 20],
  ['Across the void', 'Embark an army on a spelljammer.', 1],
  ['Council of stars', 'Sign three trade pacts with a single realm.', 3],
  ['From the ashes', 'Observe the dissolution of a realm.', 1],
] as const
export function counts(g: Galaxy) {
  const best = (fn: (id: number) => number) => Math.max(...g.factions.map((_, id) => fn(id)))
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
    Math.max(0, ...g.fleets.map(f => (f.science ? 0 : Math.ceil(f.power / 8)))),
    Number(g.fleets.some(f => !!f.marines)),
    best(i => g.treaties[i]!.filter(v => v === 'Trade').length),
    Number(g.factions.some(v => v.extinct)),
  ]
}
export function review(g: Galaxy) {
  const values = counts(g)
  medals.forEach(([name, _, target], i) => {
    if (values[i]! < target || (g.awards?.[i] ?? -1) >= 0) return
    g.awards ??= medals.map(() => -1)
    g.awards[i] = g.turn
    note(g, 'Achievement · ' + name)
  })
}
