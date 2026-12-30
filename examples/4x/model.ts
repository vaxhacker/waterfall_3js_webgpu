import type { SurfaceState } from '@4xsimulator/sdk/surface'
import type { Caravan } from '@4xsimulator/sdk/caravans'
import type { Machine } from '@4xsimulator/sdk/privileges'
import type { Airship } from '@4xsimulator/sdk/airships'
import type { Title } from '@4xsimulator/sdk/institutions'
import type { Cohorts, Deposits, Priority } from '@4xsimulator/sdk/society'
import type { Codex } from '@4xsimulator/sdk/culture'
import type { Archive } from '@4xsimulator/sdk/lineage'
import { type Finance } from '@4xsimulator/sdk/finance'
export const specialWorlds = ['Gaia', 'Tomb', 'Machine', 'Ecumenopolis'] as const
export const specialColors = { Gaia: '#59f2a5', Tomb: '#cb9168', Machine: '#50d9f5', Ecumenopolis: '#ffba5e' }
// Species affinity is saved as a position in this list. Append new classes.
export const climates = [
  'Ocean',
  'Desert',
  'Garden',
  'Ice',
  'Volcanic',
  'Gas giant',
  'Barren',
  'Forest',
  'Tundra',
  'Crystal',
  'Toxic',
  ...specialWorlds,
] as const
export const starTypes = {
  Gold: 'Yellow dwarf',
  Blue: 'Blue giant',
  White: 'White main sequence',
  Red: 'Red dwarf',
  Amber: 'Red giant',
  Pulsar: 'Neutron star',
  Binary: 'Twin suns',
} as const
export const temperateRadius = {
  Gold: 1,
  Blue: 11.3,
  Red: 0.2,
  White: 2.28,
  Amber: 7,
  Pulsar: 0.12,
  Binary: 1.9,
}
export const economies = ['Industry', 'Research', 'Trade'] as const
export const policies = ['Pioneer', 'Scholar', 'Warlord', 'Merchant'] as const
export const research = ['Drives', 'Weapons', 'Habitats'] as const
export const relations = ['Peace', 'Trade', 'War'] as const
export interface Work {
  kind: string
  owner: number
}
export interface Planet {
  terrainSeed?: number
  surface?: SurfaceState
  luxury?: number
  construction?: { kind: string; remaining: number }[]
  cleared?: number[]
  subtype?: number
  levied?: number
  siege?: { attacker: number; progress: number; stance: number; round: number }
  faith?: number
  charter?: Title
  works?: Work[]
  resources?: Deposits
  priority?: Priority
  cohorts?: Cohorts
  name: string
  climate: (typeof climates)[number]
  size: number // 1..10
  richness: number // 1..5
  orbit: number // semi-major axis in AU, .1..100
  phase: number // radians 0..2π at turn 0
  owner: number // faction index, -1 unclaimed
  population: number // 0..1000
  focus: (typeof economies)[number]
  troops: number[]
  level: number // infrastructure 0..10
}
export interface System {
  claim?: number
  explored?: number[]
  deposits?: number[]
  works?: Work[]
  name: string
  x: number
  y: number // normalized MapSimulator coordinates
  z: number // depth -1..1
  star: keyof typeof starTypes
  planets: Planet[] // 1..8
  surveyed: number[] // faction indices
}
export interface Leader {
  person?: number
  name: string
  role: 'Governor' | 'Scientist' | 'Admiral' | 'General'
  command?: number
  age: number
  skill: number
  experience: number
  trait: string
  portrait: number
  active: boolean
}
export interface Faction {
  caravan?: Caravan
  vault?: number[]
  blend?: number[]
  ministers?: number[]
  nominee?: number
  lastFeast?: number
  charters?: number[]
  engine?: Machine
  airship?: Airship
  crossing?: number
  autonomy?: number
  decrees?: { turn: number; kind: number; amount: number }[]
  capital?: [number, number]
  // Officers can follow active commands automatically, independently of court appointments.
  council?: 'auto' | number[]
  luxuries?: number[]
  visits?: {
    traveler: number
    system: number
    planet: number
    at: number
    purpose: number
    returning: boolean
    legs: number[]
    guard: number
    contest?: number
  }
  contacts?: number[]
  liege?: number
  laurels?: number
  games?: { turn: number; venue: string; contest: number; standings: { person: number; points: number }[] }[]
  codex?: Codex
  finance?: Finance
  extinct: boolean
  leaders: Leader[]
  design: { hull: number; weapons: number; drive: number }
  name: string
  species: string
  government: string
  color: string // hex #rrggbb
  emblem: string
  policy: (typeof policies)[number]
  credits: number
  ore: number
  science: number
  tech: Record<(typeof research)[number], number> // 0..10
  project: (typeof research)[number]
  ai: boolean
}
export interface Fleet {
  passage?: number
  pods?: number
  mining?: boolean
  site?: number
  marines?: number
  banner?: string
  science?: boolean
  explore?: boolean
  id: number
  name: string
  owner: number
  at: number // current system index
  path: number[] // remaining hops, excludes current system
  power: number // 1..9999
}
export interface War {
  attacker: number
  defender: number
  system: number
  planet: number
  cause: number
  start: number
  end: number
  settlement: number
  truce: number
  initial: number
}
export interface Decade {
  start: number
  realm: number
  rival: number
  answers: number[]
  chronicle: string[]
}
export interface Galaxy {
  decade?: Decade
  wars?: War[]
  awards?: number[]
  archive?: Archive
  version: 1
  seed: number
  columns: number
  rows: number
  systems: System[]
  links: [number, number][]
  factions: Faction[]
  treaties: (typeof relations)[number][][]
  fleets: Fleet[]
  nextFleet: number
  turn: number // one month per turn
  log: string[] // newest first
  observer: boolean
  player: number // selected empire
}
export interface Desk {
  mapInset?(width: number): number
  tradeOverlay?: boolean
  borders?: boolean
  brush?: number | undefined
  stopPainting?(): void
  readonly game: Galaxy
  person?: number
  realm?: number
  titleIndex?: number
  faithIndex?: number
  ship?: number
  open?(app: string): unknown
  system: number // selected system index
  planet: number // selected planet index there
  speed: number // turns per second, 0 paused
  refresh(): void
  edit(action: (draft: Galaxy) => void, message?: string, batch?: readonly string[]): boolean // atomic, shows errors automatically
  select(system: number, planet?: number): void // no window effect
  inspect(planet: number): void // opens planet orbital app for current system
}
// A busy month can exceed the save's 100 entries. Keep the full stream
// outside the save until its enclosing action successfully commits. A cloned
// forecast has a different identity and cannot leak events to its parent.
const sinks = new WeakMap<Galaxy, (line: string) => void>()
export function collectNotes<T>(g: Galaxy, events: string[], run: () => T): T {
  const parent = sinks.get(g)
  sinks.set(g, line => {
    events.push(line)
    parent?.(line)
  })
  try {
    return run()
  } finally {
    if (parent) sinks.set(g, parent)
    else sinks.delete(g)
  }
}
export function note(g: Galaxy, text: string) {
  const line = 'T' + g.turn + ' · ' + text
  sinks.get(g)?.(line)
  g.log.unshift(line)
  g.log.length = Math.min(g.log.length, 100)
}
export function owner(s: System) {
  return s.planets.find(p => p.owner >= 0)?.owner ?? -1
}
export function neighbours(g: Galaxy, i: number) {
  return g.links.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : []))
}
export function date(turn: number) {
  return String(1600 + Math.floor(turn / 12)) + ' · ' + String(1 + (((turn % 12) + 12) % 12)).padStart(2, '0')
}
