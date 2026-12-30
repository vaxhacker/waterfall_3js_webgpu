import { decadeTurn } from '@4xsimulator/sdk/decade'
import { caravanTurn } from '@4xsimulator/sdk/caravans'
import { voyageTurn as airshipTurn } from '@4xsimulator/sdk/airships'
import { decreeTurn } from '@4xsimulator/sdk/decrees'
import { surfaceTurn } from '@4xsimulator/sdk/surface'
import { feudalTurn } from '@4xsimulator/sdk/fealty'
import { syncDomains } from '@4xsimulator/sdk/domains'
import { buildTurn } from '@4xsimulator/sdk/colonies'
import { voyageTurn } from '@4xsimulator/sdk/voyages'
import { review } from '@4xsimulator/sdk/honours'
import { cultureTurn } from '@4xsimulator/sdk/culture'
import { siegeTurn } from '@4xsimulator/sdk/muster'
import { ensureFamilies, familyTurn } from '@4xsimulator/sdk/lineage'
import { books, setBudget, statements } from '@4xsimulator/sdk/finance'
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
  for (const f of g.fleets) if (!f.science && !f.mining) scores[f.owner]!.power += f.power
  return scores
}

/** One shared clock for the UI, offline simulation and WaterfallScript. */
export function advance(g: Galaxy, steps: number) {
  if (!Number.isInteger(steps) || steps < 1 || steps > 1200)
    throw Error('Advance 1 to 1200 months at a time.')
  if (!g.archive) ensureFamilies(g)
  for (let i = 0; i < steps; i++) {
    if (g.turn >= Number.MAX_SAFE_INTEGER - 1) throw Error('End of calendar.')
    g.turn++
    decreeTurn(g)
    leadersTurn(g)
    economyTurn(g)
    surfaceTurn(g)
    caravanTurn(g)
    buildTurn(g)
    aiTurn(g)
    fleetTurn(g)
    siegeTurn(g)
    familyTurn(g)
    syncDomains(g)
    feudalTurn(g)
    airshipTurn(g)
    voyageTurn(g)
    cultureTurn(g)
    review(g)
    decadeTurn(g)
  }
}

/** Replay the same starting positions, orders and AI settings under two rates.
 * The results include decisions made after settlement, such as fleet purchases. */
export function compareTaxes(g: Galaxy, alternative: number) {
  const id = g.player
  const run = (tax: number) => {
    const draft = structuredClone(g)
    setBudget(draft, { tax })
    advance(draft, 12)
    const f = draft.factions[id]!
    const year = statements(books(f)).filter(m => m.turn > g.turn)
    let population = 0
    for (const system of draft.systems)
      for (const p of system.planets) if (p.owner === id) population += p.population
    return {
      tax,
      credits: f.credits,
      ore: f.ore,
      population,
      receipts: year.reduce((total, m) => total + m.taxes, 0),
      research: year.reduce((total, m) => total + m.science, 0),
      operations: year.reduce((total, m) => total + m.credits, 0),
    }
  }
  return {
    turn: g.turn,
    empire: g.factions[id]!.name,
    baseline: run(books(g.factions[id]!).budget.tax),
    alternative: run(alternative),
  }
}
