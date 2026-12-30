import { note, type Galaxy, type Planet } from '@4xsimulator/sdk/model'
import { post } from '@4xsimulator/sdk/finance'
import { route } from '@4xsimulator/sdk/fleet'
import { port } from '@4xsimulator/sdk/airships'

export const luxuries = ['Gold', 'Silk', 'Amber', 'Spices'] as const
export type Caravan = {
  partner: number
  out: number
  back: number
  progress: number
  deliveries: number
  losses: number
}
export const vein = (p: Planet) =>
  p.luxury ??
  (['Volcanic', 'Barren', 'Crystal'].includes(p.climate)
    ? 0
    : ['Garden', 'Ocean'].includes(p.climate)
      ? 1
      : ['Forest', 'Tundra', 'Ice'].includes(p.climate)
        ? 2
        : 3)
export const extraction = (p: Planet, filled: number[]) =>
  Math.min(
    5,
    Math.ceil(
      ((filled[vein(p) === 0 ? 3 : vein(p) === 1 ? 5 : vein(p) === 2 ? 4 : 0] ?? 0) * p.richness) / 20,
    ),
  )
export const emptyVault = () => [0, 0, 0, 0]
export function assay(g: Galaxy, i: number, quantity: number) {
  const f = g.factions[i]!,
    vault = f.vault ?? emptyVault()
  const price = quantity > 0 ? 8 : 6
  if (
    f.extinct ||
    Math.abs(quantity) !== 1 ||
    vault[0]! + quantity < 0 ||
    vault[0]! + quantity > 1e9 ||
    (quantity > 0 && f.credits < price) ||
    f.credits - quantity * price > 1e9
  )
    throw Error('Check mana and gold reserves.')
  post(g, i, quantity > 0 ? 'Goods purchase' : 'Goods sale', 'Gold bullion', -quantity * price)
  vault[0]! += quantity
  f.vault = vault
}
export function corridor(g: Galaxy, i: number, partner: number) {
  const origin = port(g, i),
    destination = port(g, partner)
  const legs = origin >= 0 && destination >= 0 ? route(g, origin, destination) : null
  const path = legs ? [origin, ...legs] : []
  const risk = path.filter(
    at => !g.fleets.some(f => !f.science && f.at === at && (f.owner === i || f.owner === partner)),
  )
  const issue =
    g.treaties[i]![partner] !== 'Trade' ? 'Requires a trade pact' : !legs ? 'No connected ports' : ''
  return { path, risk, issue, months: Math.max(1, path.length - 1) * 3 }
}
export function openRoute(g: Galaxy, i: number, partner: number, out: number, back: number) {
  const f = g.factions[i]!
  if (
    !Number.isInteger(partner) ||
    i === partner ||
    !g.factions[partner] ||
    f.extinct ||
    corridor(g, i, partner).issue ||
    out === back ||
    ![out, back].every(n => Number.isInteger(n) && luxuries[n])
  )
    throw Error('Choose two different wares and a trading partner with a route.')
  f.caravan = { partner, out, back, progress: 0, deliveries: 0, losses: 0 }
  note(g, f.name + ' opened a ' + luxuries[out] + ' route to ' + g.factions[partner]!.name + '.')
}
export function caravanTurn(g: Galaxy) {
  for (const [i, f] of g.factions.entries()) {
    const line = f.caravan
    if (!line || f.extinct) continue
    const { path, risk, issue, months } = corridor(g, i, line.partner)
    if (issue) continue
    const other = g.factions[line.partner]!
    const a = f.vault,
      b = other.vault
    if (!a?.[line.out] || !b?.[line.back]) continue
    line.progress++
    if (line.progress < months) continue
    if (a[line.back]! >= 1e9 || b[line.out]! >= 1e9) {
      line.progress = 0
      continue
    }
    line.progress = 0
    const roll = ((Math.imul(line.deliveries + line.losses + 1, 37) + g.seed + i) >>> 0) % 100
    a[line.out]!--
    if (roll < Math.ceil((60 * risk.length) / path.length)) {
      line.losses++
      note(
        g,
        f.name +
          ' lost ' +
          luxuries[line.out] +
          ' to raiders near ' +
          g.systems[risk[roll % risk.length]!]!.name +
          '.',
      )
      continue
    }
    b[line.out]!++
    b[line.back]!--
    a[line.back]!++
    line.deliveries++
    note(
      g,
      f.name + ' traded ' + luxuries[line.out] + ' for ' + luxuries[line.back] + ' with ' + other.name + '.',
    )
  }
}
