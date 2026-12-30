import type { Galaxy } from '@4xsimulator/sdk/model'

// A point of view changes the same command seat used by AI, saves and scripts.
// Looking at another planet never gives its owner control of the simulation.
export function takeSeat(g: Galaxy, id: number) {
  if (id === -1) {
    g.observer = true
    return
  }
  const realm = g.factions[id]
  if (!realm || realm.extinct) throw Error('Choose a living empire.')
  g.observer = false
  g.player = id
}

export const commands = (g: Galaxy, owner: number) => g.observer || g.player === owner

export function contact(g: Galaxy, at: number) {
  const star = g.systems[at]
  return (
    !!star &&
    (g.observer ||
      star.surveyed.includes(g.player) ||
      star.explored?.includes(g.player) ||
      star.planets.some(p => p.owner === g.player) ||
      g.fleets.some(v => v.owner === g.player && v.at === at))
  )
}

export function outliner(g: Galaxy) {
  const worlds = g.systems.flatMap((s, system) =>
    s.planets.flatMap((p, planet) => (p.owner >= 0 && commands(g, p.owner) ? [{ system, planet, p }] : [])),
  )
  worlds.sort((a, b) => a.p.owner - b.p.owner || b.p.population - a.p.population)
  return {
    worlds,
    population: worlds.reduce((sum, entry) => sum + entry.p.population, 0),
    fleets: g.fleets.filter(f => commands(g, f.owner)),
  }
}
