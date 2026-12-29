import { leadersTurn } from '@4xsimulator/sdk/leaders'
import { research, type Galaxy } from '@4xsimulator/sdk/model'
import { economyTurn } from '@4xsimulator/sdk/economy'
import { fleetTurn } from '@4xsimulator/sdk/fleet'
import { aiTurn } from '@4xsimulator/sdk/council'

export function standings(g: Galaxy) {
  const scores = g.factions.map((f, id) => ({
    id,
    faction: f,
    systems: 0,
    worlds: 0,
    power: 0,
    tech: research.reduce((sum, key) => sum + f.tech[key], 0),
  }))
  for (const star of g.systems) {
    const owners = new Set<number>()
    for (const p of star.planets)
      if (p.owner >= 0) {
        scores[p.owner]!.worlds++
        owners.add(p.owner)
      }
    // A shared system supplies both colonies, but counts for neither border.
    if (owners.size === 1) for (const id of owners) scores[id]!.systems++
  }
  for (const f of g.fleets) scores[f.owner]!.power += f.power
  return scores
}

/** One shared clock for the UI, offline simulation and WaterfallScript. */
export function advance(g: Galaxy, steps: number) {
  if (!Number.isInteger(steps) || steps < 1 || steps > 1200)
    throw Error('Advance 1 to 1200 months at a time.')
  for (let i = 0; i < steps; i++) {
    if (g.turn >= Number.MAX_SAFE_INTEGER - 1) throw Error('End of calendar.')
    g.turn++
    leadersTurn(g)
    economyTurn(g)
    aiTurn(g)
    fleetTurn(g)
  }
}
