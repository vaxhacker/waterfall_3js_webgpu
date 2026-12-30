import { note, type Planet, type Galaxy } from '@4xsimulator/sdk/model'
import { improve, liveable } from '@4xsimulator/sdk/works'
import { post } from '@4xsimulator/sdk/finance'
import { settlementCost, colonize } from '@4xsimulator/sdk/economy'
import { vessel } from '@4xsimulator/sdk/fleet'
import { spell, tradition } from '@4xsimulator/sdk/culture'

export const terrain = {
  Garden: [
    'River delta',
    'Highland prairie',
    'Floodplains',
    'Foothills',
    'Woodland',
    'Sinkholes',
    'Wildwood',
  ],
  Ocean: ['Atoll chain', 'Abyssal sea', 'Reef', 'Lagoon', 'Shoal', 'Typhoon', 'Razor coral'],
  Forest: ['Cloud forest', 'Ancient canopy', 'Rainforest', 'Glade', 'Wetland', 'Thorn maze', 'Spore bloom'],
  Ice: ['Glacial shelf', 'Subglacial sea', 'Ice sheet', 'Fjord', 'Frost vent', 'Crevasse', 'Icefall'],
  Tundra: ['Moss steppe', 'Polar basin', 'Steppe', 'Taiga', 'Bog', 'Permafrost', 'Whiteout'],
  Volcanic: ['Magma ocean', 'Basalt desert', 'Lava tubes', 'Caldera', 'Obsidian', 'Lava flow', 'Ash storm'],
  Desert: ['Salt wastes', 'Dune sea', 'Mesa', 'Salt flat', 'Oasis', 'Sandstorm', 'Quicksand'],
  Crystal: ['Prism caverns', 'Glass spires', 'Geode', 'Prism', 'Quartz', 'Shard field', 'Resonance'],
  Gaia: ['Living archipelago', 'Evergreen basin', 'Grove', 'Spring', 'Reef', 'Thorn wall', 'Root tangle'],
  Tomb: ['Shattered capital', 'Ash basin', 'Vault', 'Ruins', 'Salvage yard', 'Fallout', 'Minefield'],
  Machine: ['Forge lattice', 'Memory bank', 'Foundry', 'Relay', 'Reactor', 'Jammed gate', 'Grid fault'],
  Ecumenopolis: [
    'Spire city',
    'Orbital port',
    'Arcology',
    'Plaza',
    'Transit hub',
    'Debris',
    'Collapsed tier',
  ],
  Toxic: ['Acid marsh', 'Sulfur cloud', 'Brine', 'Sulfur', 'Fumarole', 'Acid pool', 'Gas plume'],
  Barren: ['Impact basin', 'Airless moon', 'Crater', 'Regolith', 'Ridge', 'Rubble', 'Radiation'],
  'Gas giant': [
    'Ammonia bands',
    'Hydrogen sea',
    'Cloud deck',
    'Updraft',
    'Vortex',
    'Lightning',
    'Great storm',
  ],
} as const
export function geology(p: Planet) {
  const t = terrain[p.climate],
    v = p.subtype ?? (p.richness + Math.round(p.orbit * 100)) % 2
  const cells = Array.from({ length: 7 }, (_, i) => {
    const hazard = i === 1 + (p.richness % 3) ? 5 : i === 4 + ((p.size + v) % 3) ? 6 : 0
    const blocked = !!hazard && !p.cleared?.includes(i)
    return { name: blocked ? t[hazard] : t[2 + ((i + v + p.size) % 3)]!, blocked, index: i }
  })
  return { name: t[v]!, cells }
}
export const projects = {
  Habitat: [4, 60, 40],
  Mine: [2, 30, 24],
  Laboratory: [4, 75, 35],
  Market: [3, 48, 22],
  Fortress: [5, 80, 68],
  'Clear 1': [2, 18, 8],
  'Clear 2': [2, 18, 8],
  'Clear 3': [2, 18, 8],
  'Clear 4': [3, 26, 14],
  'Clear 5': [3, 26, 14],
  'Clear 6': [3, 26, 14],
} as const
export const plans = Object.keys(projects) as (keyof typeof projects)[]
export function cost(kind: string) {
  if (!Object.hasOwn(projects, kind)) throw Error('Unknown construction project.')
  const [months, credits, ore] = projects[kind as keyof typeof projects]
  return { months, credits, ore }
}
export function spots(p: Planet) {
  return Math.min(5, 1 + Math.floor(p.size / 4) + (p.cleared?.length ?? 0))
}
export function enqueue(g: Galaxy, i: number, j: number, kind: string) {
  const p = g.systems[i]?.planets[j]
  if (!p || p.owner < 0) throw Error('Colonize this planet first.')
  const { months, credits, ore } = cost(kind)
  const q = p.construction ?? []
  if (q.some(v => v.kind === kind) || p.works?.some(v => v.kind === kind))
    throw Error('Already built or queued.')
  if (kind.startsWith('Clear ')) {
    const cell = geology(p).cells[Number(kind.slice(6))]
    if (!cell?.blocked) throw Error('Choose a blocked terrain tile.')
  } else if (
    kind !== 'Habitat' &&
    (p.works ?? []).filter(w => w.kind !== 'Habitat').length +
      q.filter(v => !v.kind.startsWith('Clear') && v.kind !== 'Habitat').length >=
      spots(p)
  )
    throw Error('Clear terrain to open another building site.')
  post(g, p.owner, 'Infrastructure', p.name + ' · ' + kind, -credits, -ore)
  p.construction = [...q, { kind, remaining: months }]
  note(g, p.name + ' queued ' + kind + ' · ' + months + ' months')
}
export function manage(
  g: Galaxy,
  i: number,
  j: number,
  index: number,
  action: 'Cancel' | 'First' | 'Finish',
) {
  const p = g.systems[i]?.planets[j],
    q = p?.construction,
    task = q?.[index]
  if (!p || p.owner < 0 || !q || !task) throw Error('Select a queued project.')
  q.splice(index, 1)
  const { kind, remaining } = task
  if (action === 'First') {
    q.unshift(task)
    note(g, p.name + ' prioritized ' + kind)
    return
  }
  if (action === 'Cancel') {
    const c = cost(kind)
    post(
      g,
      p.owner,
      'Infrastructure',
      'Refund · ' + kind,
      Math.floor((c.credits * remaining) / c.months),
      Math.floor((c.ore * remaining) / c.months),
    )
    note(g, p.name + ' cancelled ' + kind)
  } else if (kind.startsWith('Clear ')) {
    const n = Number(kind.slice(6))
    p.cleared = [...(p.cleared ?? []), n]
    note(g, p.name + ' cleared sector ' + n + ' · +1 building site and +10 housing')
  } else improve(g, i, j, kind, false, p.owner)
  if (!q.length) delete p.construction
}
export function buildTurn(g: Galaxy) {
  for (const [i, s] of g.systems.entries())
    for (const [j, p] of s.planets.entries()) {
      const t = p.construction?.[0]
      if (!t || p.owner < 0) continue
      const f = g.factions[p.owner]!
      t.remaining -= 1 + spell(f, 10) + tradition(f, 10)
      if (t.remaining <= 0) manage(g, i, j, 0, 'Finish')
    }
}
export function loadPod(g: Galaxy, id: number) {
  const f = vessel(g, id)
  if (f.science || f.mining || !g.systems[f.at]!.planets.some(p => p.owner === f.owner))
    throw Error('Load at a friendly colony with a transport fleet.')
  if ((f.pods ?? 0) >= 99) throw Error('Pod hold full.')
  const c = settlementCost(g.factions[f.owner]!)
  post(g, f.owner, 'Settlement', 'Colony pod · ' + f.name, -c.credits, -c.ore)
  f.pods = (f.pods ?? 0) + 1
  note(g, f.name + ' loaded a colony pod with 12 settlers.')
}
export function settlePod(g: Galaxy, i: number, j: number, owner: number, id?: number, sealed = false) {
  const p = g.systems[i]?.planets[j],
    f = g.factions[owner],
    ship = id === undefined ? undefined : vessel(g, id)
  if (!p || p.owner >= 0 || !f || f.extinct) throw Error('Choose an unclaimed planet and an active realm.')
  if (ship && (!ship.pods || ship.owner !== owner || ship.at !== i))
    throw Error('Bring a loaded fleet to this system.')
  if (!liveable(p, f)) {
    if (!sealed) throw Error('Use a sealed habitat pod for this world.')
    post(g, owner, 'Settlement', 'Sealed habitat · ' + p.name, -60, -40)
    p.works = [...(p.works ?? []), { kind: 'Habitat', owner }]
  }
  colonize(g, i, j, owner, !!ship)
  if (ship) ship.pods!--
  note(g, (ship?.name ?? f.name) + ' landed a colony pod at ' + p.name)
}
