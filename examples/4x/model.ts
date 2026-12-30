import type { Title } from '@4xsimulator/sdk/institutions'
import type { Cohorts, Deposits, Priority } from '@4xsimulator/sdk/society'
import { type Finance } from '@4xsimulator/sdk/finance'
export const climates = ['Ocean', 'Desert', 'Garden', 'Ice', 'Volcanic', 'Gas giant', 'Barren'] as const
export const economies = ['Industry', 'Research', 'Trade'] as const
export const policies = ['Pioneer', 'Scholar', 'Warlord', 'Merchant'] as const
export const research = ['Drives', 'Weapons', 'Habitats'] as const
export const relations = ['Peace', 'Trade', 'War'] as const
export interface Work {
  kind: string
  owner: number
}
export interface Planet {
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
  works?: Work[]
  name: string
  x: number
  y: number // normalized MapSimulator coordinates
  z: number // depth -1..1
  star: 'Gold' | 'Blue' | 'Red' | 'White'
  planets: Planet[] // 1..8
  surveyed: number[] // faction indices
}
export interface Leader {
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
  science?: boolean
  explore?: boolean
  id: number
  name: string
  owner: number
  at: number // current system index
  path: number[] // remaining hops, excludes current system
  power: number // 1..9999
}
export interface Galaxy {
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
  readonly game: Galaxy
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
export function note(g: Galaxy, text: string) {
  g.log.unshift('T' + g.turn + ' · ' + text)
  g.log.length = Math.min(g.log.length, 100)
}
export function owner(s: System) {
  return s.planets.find(p => p.owner >= 0)?.owner ?? -1
}
export function neighbours(g: Galaxy, i: number) {
  return g.links.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : []))
}
export function date(turn: number) {
  return String(2400 + Math.floor(turn / 12)) + ' · ' + String(1 + (turn % 12)).padStart(2, '0')
}
