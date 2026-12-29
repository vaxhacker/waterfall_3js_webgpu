import { type Galaxy, type Planet, type System, note } from '@4xsimulator/sdk/model'

// A site can host one of each installation. The builder pays its costs
// even when the world is unclaimed or changes hands.
export const facilities = [
  { kind: 'Habitat', system: false, credits: 0, ore: 0, science: 0, cost: 4, defence: 0 },
  { kind: 'Mine', system: false, credits: 0, ore: 6, science: 0, cost: 2, defence: 0 },
  { kind: 'Laboratory', system: false, credits: 0, ore: 0, science: 5, cost: 3, defence: 0 },
  { kind: 'Market', system: false, credits: 7, ore: 0, science: 0, cost: 1, defence: 0 },
  { kind: 'Fortress', system: false, credits: 0, ore: 0, science: 0, cost: 3, defence: 18 },
  { kind: 'Observatory', system: true, credits: 0, ore: 0, science: 8, cost: 5, defence: 0 },
  { kind: 'Solar array', system: true, credits: 9, ore: 0, science: 0, cost: 2, defence: 0 },
  { kind: 'Asteroid refinery', system: true, credits: 0, ore: 10, science: 0, cost: 4, defence: 0 },
  { kind: 'Bastion', system: true, credits: 0, ore: 0, science: 0, cost: 6, defence: 12 },
]
export function habitable(p: Planet) {
  return ['Garden', 'Ocean', 'Desert'].includes(p.climate)
}
export function liveable(p: Planet) {
  return habitable(p) || !!p.works?.some(w => w.kind === 'Habitat')
}
export function climateStatus(p: Planet) {
  return habitable(p) ? 'Habitable' : liveable(p) ? 'Enclosed habitat' : 'Needs habitat'
}
export function fortification(site: Planet | System | undefined, id: number) {
  return (
    site?.works?.reduce(
      (n, w) => n + (w.owner === id ? facilities.find(f => f.kind === w.kind)!.defence : 0),
      0,
    ) ?? 0
  )
}
export function improve(g: Galaxy, system: number, planet: number | undefined, kind: string, remove = false) {
  const s = g.systems[system]
  const site = planet === undefined ? s : s?.planets[planet]
  const f = g.factions[g.player]!
  if (!site || !facilities.some(v => v.system === (planet === undefined) && v.kind === kind))
    throw Error('Choose a valid site and facility.')
  const existing = site.works?.find(w => w.kind === kind)
  if (remove) {
    if (!existing) throw Error('No such installation here.')
    site.works = site.works!.filter(w => w !== existing)
    note(g, g.factions[existing.owner]!.name + ' removed ' + kind + ' at ' + site.name)
  } else {
    if (f.extinct || existing) throw Error('Select an active empire and a vacant site.')
    ;(site.works ??= []).push({ kind, owner: g.player })
    note(g, f.name + ' installed ' + kind + ' at ' + site.name)
  }
}
