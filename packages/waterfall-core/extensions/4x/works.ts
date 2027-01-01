import { spell } from '@4xsimulator/sdk/culture'
import {
  temperateRadius,
  climates,
  type Faction,
  type Galaxy,
  type Planet,
  type System,
  note,
} from '@4xsimulator/sdk/model'

// A site can host one of each installation. The builder pays its costs
// even when the world is unclaimed or changes hands.
export const landmarks = [
  { name: 'Star gate', resource: '', work: '' },
  { name: 'Moon abbey', resource: 'Crystals', work: 'Reliquary' },
  { name: 'Asteroid belt', resource: 'Ore', work: 'Asteroid refinery' },
  { name: 'Ice comet', resource: 'Water', work: 'Ice harvester' },
  { name: 'Solar prominence', resource: 'Energy', work: 'Solar array' },
] as const
export function grades(s: System) {
  return (
    s.deposits ?? [
      0,
      Math.floor(Math.abs(s.z) * 5),
      Math.round(s.x * 5),
      Math.round(s.y * 5),
      s.star === 'Blue' ? 5 : s.star === 'White' ? 4 : s.star === 'Gold' ? 3 : 2,
    ]
  )
}
export const facilities = [
  ...['Reliquary', 'Ice harvester'].map(kind => ({
    kind,
    system: true,
    credits: 0,
    ore: 0,
    science: 0,
    cost: 2,
    defence: 0,
  })),
  { kind: 'Habitat', system: false, credits: 0, ore: 0, science: 0, cost: 4, defence: 0 },
  { kind: 'Mine', system: false, credits: 0, ore: 6, science: 0, cost: 2, defence: 0 },
  { kind: 'Laboratory', system: false, credits: 0, ore: 0, science: 5, cost: 3, defence: 0 },
  { kind: 'Market', system: false, credits: 7, ore: 0, science: 0, cost: 1, defence: 0 },
  { kind: 'Fortress', system: false, credits: 0, ore: 0, science: 0, cost: 3, defence: 18 },
  { kind: 'Observatory', system: true, credits: 0, ore: 0, science: 8, cost: 5, defence: 0 },
  { kind: 'Solar array', system: true, credits: 9, ore: 0, science: 0, cost: 2, defence: 0 },
  { kind: 'Asteroid refinery', system: true, credits: 0, ore: 0, science: 0, cost: 4, defence: 0 },
  { kind: 'Bastion', system: true, credits: 0, ore: 0, science: 0, cost: 6, defence: 12 },
]
export function habitable(p: Planet) {
  return ['Garden', 'Ocean', 'Desert', 'Forest', 'Tundra', 'Gaia', 'Ecumenopolis'].includes(p.climate)
}
function automated(p: Planet, f?: Faction) {
  return p.climate === 'Machine' && f?.finance?.society.rules.system === 'Machine'
}
export function liveable(p: Planet, f?: Faction) {
  if (f && (climates[f.codex?.climate ?? 2] === p.climate || (p.climate === 'Ice' && spell(f, 6))))
    return true
  return automated(p, f) || habitable(p) || !!p.works?.some(w => w.kind === 'Habitat')
}
export function habitability(p: Planet, f?: Faction, s?: System) {
  const match = climates[f?.codex?.climate ?? 2] === p.climate
  const radiation = s
    ? Math.min(
        28,
        Math.round(Math.abs(Math.log2(p.orbit / temperateRadius[s.star])) * 6) +
          (s.star === 'Pulsar' ? 10 : 0),
      )
    : 0
  const base =
    match || p.climate === 'Gaia' || automated(p, f)
      ? 100
      : p.climate === 'Ecumenopolis'
        ? 90
        : habitable(p)
          ? p.climate === 'Garden'
            ? 84
            : 69
          : p.climate === 'Gas giant' || p.climate === 'Machine'
            ? 0
            : p.climate === 'Tomb'
              ? 10
              : 21
  const floor = p.works?.some(w => w.kind === 'Habitat')
    ? 70
    : p.climate === 'Ice' && f && spell(f, 6)
      ? 66
      : 0
  return Math.max(floor, Math.min(100, base - radiation + 2 * (f?.tech.Habitats ?? 0)))
}
export function climateStatus(p: Planet, f?: Faction, s?: System) {
  const status = !liveable(p, f)
    ? 'Needs habitat'
    : climates[f?.codex?.climate ?? 2] === p.climate
      ? 'Native'
      : automated(p, f)
        ? 'Automated'
        : habitable(p)
          ? 'Habitable'
          : p.works?.some(w => w.kind === 'Habitat')
            ? 'Habitat'
            : 'Adapted'
  return habitability(p, f, s) + '% · ' + status
}
export function fortification(site: Planet | System | undefined, id: number) {
  return (
    site?.works?.reduce(
      (n, w) => n + (w.owner === id ? facilities.find(f => f.kind === w.kind)!.defence : 0),
      0,
    ) ?? 0
  )
}
export function improve(
  g: Galaxy,
  system: number,
  planet: number | undefined,
  kind: string,
  remove = false,
  builder = g.player,
) {
  const s = g.systems[system]
  const site = planet === undefined ? s : s?.planets[planet]
  const f = g.factions[builder]
  if (!site || !facilities.some(v => v.system === (planet === undefined) && v.kind === kind))
    throw Error('Choose a valid site and facility.')
  if (
    planet !== undefined &&
    !remove &&
    (s!.planets[planet]!.owner < 0 || s!.planets[planet]!.owner !== builder)
  )
    throw Error('Colonize this planet before building here.')
  const existing = site.works?.find(w => w.kind === kind)
  if (remove) {
    if (!existing) throw Error('No such installation here.')
    site.works = site.works!.filter(w => w !== existing)
    note(g, g.factions[existing.owner]!.name + ' removed ' + kind + ' at ' + site.name)
  } else {
    if (!f || f.extinct || existing) throw Error('Select an active empire and a vacant site.')
    site.works ??= []
    site.works.push({ kind, owner: builder })
    note(g, f.name + ' installed ' + kind + ' at ' + site.name)
  }
}
