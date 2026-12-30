import { isName } from '@4xsimulator/sdk/institutions'
import { syncDomains } from '@4xsimulator/sdk/domains'
import { temperateRadius, climates, specialWorlds } from '@4xsimulator/sdk/model'
import { change } from '@4xsimulator/sdk/culture'
import { ensureFamilies } from '@4xsimulator/sdk/lineage'
import { newFinance } from '@4xsimulator/sdk/finance'
import { MapProject, type Cell } from '@mapsimulator/sdk/model'
import { initialLeaders } from '@4xsimulator/sdk/leaders'
import { economies, note, type Faction, type Galaxy, type Planet, type System } from '@4xsimulator/sdk/model'

// Name, species, government, colour, seal, policy and the capital of a new campaign.
const founders = [
  ['Tideward Union', 'Nerai', 'Island assembly', '#63f5da', '◈', 'Pioneer', 'First Harbour'],
  ['Cinder March', 'Vask', 'Hereditary marshalate', '#ff8365', '▲', 'Warlord', 'Kiln'],
  ['Prism Archive', 'Iri', 'Peer council', '#bc9cff', '✦', 'Scholar', 'Mirrorlake'],
  ['Golden Flotilla', 'Solaen', 'Merchant principality', '#ffcd64', '❖', 'Merchant', 'Crosswind'],
  ['Cloud Pact', 'Aurel', 'Aerie republic', '#7bbfff', '◇', 'Pioneer', 'High Water'],
  ['Moss Cantons', 'Luun', 'Root network', '#a2e06a', '✳', 'Scholar', 'Bramble'],
  ['Orchid Houses', 'Zethi', 'Elective monarchy', '#ff92d1', '♢', 'Merchant', 'Arbour'],
  ['Slate Guard', 'Korr', 'Fortress clans', '#ffad7d', '⬟', 'Warlord', 'Palisade'],
  ['Long Winter', 'Ossi', 'Seasonal senate', '#c4ebff', '✧', 'Scholar', 'Lantern'],
  ['Sunward League', 'Thessa', 'Caravan councils', '#efe882', '✹', 'Pioneer', 'Daybreak'],
  ['Ochre Combine', 'Avrit', 'Trade federation', '#d2a881', '◆', 'Merchant', 'Estuary'],
  ['Quiet Banner', 'Nym', 'Wardenship', '#989aff', '✶', 'Warlord', 'Stillwatch'],
] as const

function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

// Shuffle a vocabulary larger than the largest supported map. No duplicate
// addresses, retries or numeric suffixes competing with the planet numbers.
function names(roll: () => number) {
  const starts = 'Ar Bel Cor Dav El Fen Gal Hel Is Keth Lor Mor Nav Or Sel Vyr'.split(' ')
  const ends = 'a ae al an ar as ath ea en ia il io ir on ora um'.split(' ')
  const pool = starts.flatMap(start => ends.map(end => start + end))
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j]!, pool[i]!]
  }
  return pool
}

const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
const inner = ['Volcanic', 'Toxic', 'Barren', 'Desert'] as const
const temperate = ['Ocean', 'Garden', 'Desert', 'Forest', 'Tundra'] as const
const outer = ['Ice', 'Gas giant', 'Barren', 'Gas giant', 'Crystal', 'Tundra'] as const

// Approximate Earth-like irradiation radii in AU for the four stellar masses.
// These seed the climates. An authored climate stays put when an orbit changes.

function nextOrbit(planets: Planet[], radius: number, roll: () => number) {
  const edge = Math.max(0, ...planets.map(p => p.orbit))
  const next =
    edge === 0
      ? Math.max(0.1, Math.min(2, radius) * (0.42 + 0.2 * roll()))
      : edge * ((edge > 10 ? 1.2 : 1.68) + 0.18 * roll())
  if (next <= 100) return Math.round(next * 100) / 100
  // A designer may already have used the outermost orbit. Fit a new world
  // into the widest gap without reordering the existing planet addresses.
  const radii = [0.1, ...planets.map(p => p.orbit), 100].sort((a, b) => a - b)
  let gap = 0
  let middle = 0
  for (let i = 1; i < radii.length; i++) {
    const width = radii[i]! - radii[i - 1]!
    if (width > gap) {
      gap = width
      middle = radii[i]! - width / 2
    }
  }
  return Math.round(middle * 100) / 100
}

/** Derive the new planet from its address so undoing and retrying gives the same world. */
export function addPlanet(g: Galaxy, system: number): void {
  const s = g.systems[system]
  if (!Number.isInteger(system) || !s) throw Error('Choose an existing system.')
  const n = s.planets.length
  if (n >= numerals.length) throw Error('A system can have up to eight planets.')
  const roll = random(g.seed ^ Math.imul(8 * system + n + 1, 0x9e3779b1))
  const radius = temperateRadius[s.star]
  const orbit = nextOrbit(s.planets, radius, roll)
  const zone = orbit < 0.75 * radius ? inner : orbit < 2 * radius ? temperate : outer
  // Stagger adjacent worlds on the opening chart. Once time advances, the
  // orbital viewer evolves each angle independently at its Keplerian rate.
  const angle = random(g.seed ^ Math.imul(system + 1, 0x6639a17d))()
  const climate = zone[Math.floor(roll() * zone.length)]!
  s.planets.push({
    name: s.name.slice(0, 43).trimEnd() + ' ' + numerals[n],
    orbit,
    phase: ((angle + 0.382 * n + 0.05 * roll()) % 1) * Math.PI * 2,
    climate,
    size: climate === 'Gas giant' ? 8 + Math.floor(roll() * 3) : 1 + Math.floor(roll() * 7),
    richness: 1 + Math.floor(roll() * 5),
    focus: economies[Math.floor(roll() * economies.length)]!,
    owner: -1,
    population: 0,
    troops: g.factions.map(() => 0),
    level: 0,
  })
}

// Seed a few rare worlds without consuming the chart's random stream or
// changing capital systems. Only machines can thrive far from the warm belt.
function placeSpecialWorlds(g: Galaxy) {
  const choose = random(g.seed ^ 0x6d569337)
  const sites = g.systems.flatMap(s =>
    s.planets.some(p => p.owner >= 0)
      ? []
      : s.planets
          .filter(p => p.climate !== 'Gas giant')
          .map(p => ({
            p,
            distance: Math.abs(Math.log2(p.orbit / temperateRadius[s.star])),
            order: choose(),
          })),
  )
  const copies = Math.max(1, Math.round(sites.length / 180))
  for (let n = 0; n < copies; n++) {
    for (const climate of specialWorlds) {
      if (!sites.length) return
      const score = (site: (typeof sites)[number]) => site.order + (climate === 'Machine' ? 0 : site.distance)
      const best = sites.reduce((a, b) => (score(a) <= score(b) ? a : b))
      sites.splice(sites.indexOf(best), 1)
      best.p.climate = climate
    }
  }
}

/** Place a new polity without moving the camera or taking command away from the player. */
export function addFaction(g: Galaxy, system: number, planet: number, customName?: string): void {
  const index = g.factions.length
  const founder = founders[index]
  if (!founder) throw Error('A galaxy can have up to twelve factions.')
  if (g.nextFleet >= Number.MAX_SAFE_INTEGER - 1) throw Error('No fleet identifiers remain.')
  if (g.fleets.length >= 512) throw Error('A founding expedition needs a free fleet slot.')
  const s = g.systems[system]
  const world = s?.planets[planet]
  if (!Number.isInteger(system) || !Number.isInteger(planet) || !s || !world || world.owner !== -1)
    throw Error('Choose an unclaimed planet for the new capital.')
  const [defaultName, species, government, color, emblem, policy] = founder
  const name = customName?.trim() ?? defaultName
  if (!isName(name)) throw Error('Choose an empire name of 1–48 characters.')
  const faction: Faction = {
    finance: newFinance(),
    name,
    species,
    government,
    color,
    emblem,
    policy,
    credits: 300,
    ore: 200,
    science: 0,
    tech: { Drives: 0, Weapons: 0, Habitats: 0 },
    project: policy === 'Warlord' ? 'Weapons' : policy === 'Scholar' ? 'Habitats' : 'Drives',
    ai: true,
    extinct: false,
    leaders: initialLeaders(index),
    design: { hull: 1, weapons: 1, drive: 1 },
  }
  change(faction).climate = climates.indexOf(world.climate)
  change(faction).portrait = index % 12
  g.factions.push(faction)
  ensureFamilies(g)
  // Every planet keeps a garrison slot per empire, including dissolved empires.
  for (const star of g.systems) for (const p of star.planets) p.troops.push(0)
  for (const row of g.treaties) row.push('Peace')
  g.treaties.push(g.factions.map(() => 'Peace' as const))
  world.owner = index
  world.population = 12
  world.level = 1
  s.surveyed.push(index)
  g.fleets.push({
    id: g.nextFleet++,
    name: species + ' Vanguard',
    owner: index,
    at: system,
    path: [],
    power: 12,
  })
  note(g, name + ' founded on ' + world.name + ' in ' + s.name + '.')
}

// Start near the centre of the bridge display. Spread subsequent capitals
// apart, favouring systems with an open choice of routes and room to expand.
function capitals(g: Galaxy, count: number) {
  const exits = g.systems.map(() => 0)
  for (const [a, b] of g.links) {
    exits[a]!++
    exits[b]!++
  }
  const homes: number[] = []
  while (homes.length < count) {
    let best = -Infinity
    let next = 0
    for (const [i, s] of g.systems.entries()) {
      if (homes.includes(i)) continue
      const edge = Math.min(s.x, s.y, 1 - s.x, 1 - s.y)
      const distance = homes.length
        ? Math.min(
            ...homes.map(id => {
              const other = g.systems[id]!
              return Math.hypot((s.x - other.x) * g.columns, (s.y - other.y) * g.rows)
            }),
          )
        : -Math.hypot((s.x - 0.42) * g.columns, (s.y - 0.5) * g.rows)
      // A short orbital year makes the first orbital preview move visibly.
      const slow = !homes.length && s.star === 'Blue' ? 2 : 0
      const score = distance - slow - (exits[i] === 1 ? 2 : 0) - Math.max(0, 0.13 - edge) * 16
      if (score > best) {
        next = i
        best = score
      }
    }
    homes.push(next)
  }
  return homes
}

// MapSimulator stores star brightness as a squared sample. Use the same
// conversion for a generated chart and a chart arriving through Map Files.
function mapStar({ x, y, elevation, terrain }: Cell): Pick<System, 'x' | 'y' | 'z' | 'star'> {
  const star =
    terrain === 'sand' || terrain === 'grass'
      ? 'Gold'
      : terrain === 'rock'
        ? 'Red'
        : terrain === 'snow' || terrain === 'forest'
          ? 'White'
          : 'Blue'
  return { x, y, z: Math.sqrt(elevation) * 2 - 1, star }
}

export function generate(seed: number, columns = 10, rows = 6, count = 4): Galaxy {
  const map = new MapProject()
  map.generate('stars', seed, columns, rows)
  return populate(map, count)
}

// Long passages in new desktop campaigns. Existing saves and SDK callers
// retain their original calendar unless a realm changes its sailing rules.
export function courtGalaxy(seed: number, columns = 10, rows = 6, count = 4) {
  const g = generate(seed, columns, rows, count)
  for (const f of g.factions) f.crossing = 3
  return g
}

// Populate the actual chart so edited stars influence their planets' climates
// and edited lanes influence the starting locations on charts without pieces.
export function populate(map: MapProject, count: number): Galaxy {
  const { kind, seed, columns, rows, cells, links } = map.state
  if (kind !== 'stars') throw Error('Choose a MapSimulator star chart.')
  if (columns > 20 || rows > 12) throw Error('Use a chart up to 20 columns by 12 rows.')
  if (cells.some(cell => cell.terrain === 'wall')) throw Error('Clear blocked stars before importing.')
  if (!Number.isInteger(count) || count < 1 || count > founders.length)
    throw Error('Choose one to twelve factions.')
  const roll = random(seed ^ 0x5f12be3a)
  const pool = names(roll)
  const systems = cells.map(
    (cell, i): System => ({
      name: pool[i]!,
      ...mapStar(cell),
      planets: [],
      surveyed: [],
    }),
  )
  const galaxy: Galaxy = {
    version: 1,
    seed,
    columns,
    rows,
    systems,
    links: structuredClone(links),
    factions: [],
    fleets: [],
    treaties: [],
    log: [],
    turn: 0,
    player: 0,
    observer: true,
    nextFleet: 1,
  }
  const homes = capitals(galaxy, count)
  for (const [i, s] of systems.entries()) {
    const capital = homes.includes(i)
    if (!capital && i % 7 === 0) s.star = (['Binary', 'Amber', 'Pulsar'] as const)[i % 3]!
    const length = Math.max(capital ? 4 : 3, 3 + Math.floor(roll() * 5))
    addPlanet(galaxy, i)
    if (capital) s.planets[0]!.orbit = temperateRadius[s.star]
    while (s.planets.length < length) addPlanet(galaxy, i)
  }
  for (const [index, id] of homes.entries()) {
    const s = systems[id]!
    const home = s.planets[0]!
    home.name = founders[index]![6]
    home.climate = climates[[2, 4, 9, 0, 3, 7, 10, 6, 8, 1, 5, 2][index]!]!
    home.size = 7
    home.richness = 4
    home.focus = 'Industry'
    const rim = s.planets.at(-1)!
    rim.climate = 'Gas giant'
    rim.size = 10
    addFaction(galaxy, id, 0)
  }
  placeSpecialWorlds(galaxy)
  syncDomains(galaxy)
  return galaxy
}
