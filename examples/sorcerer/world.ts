import { validPixels } from '@sorcerersimulator/sdk/pixels'
/** Row-major plans. Catalog references are zero-based and local to the world. */
export const tiles = [
  'floor',
  'wall',
  'door',
  'lock',
  'key',
  'enemy',
  'cache',
  'trap',
  'spring',
  'inscription',
  'market',
  'event',
  'down',
  'up',
  'relic',
] as const
export type Tile = (typeof tiles)[number]
export const glyphs: Record<Tile, string> = {
  floor: '·',
  wall: '■',
  door: '╫',
  lock: '▣',
  key: '⚿',
  enemy: '☠',
  cache: '▤',
  trap: '▲',
  spring: '✧',
  inscription: '¶',
  market: '⚖',
  event: '?',
  down: '▼',
  up: '△',
  relic: '✦',
}
export const directions = ['North', 'East', 'South', 'West'] as const
export const shapes = ['wraith', 'sentinel', 'moth'] as const
export const effects = ['blast', 'mend', 'drain'] as const
export const goods = ['blade', 'armor', 'tonic', 'ether', 'gold'] as const
export const palettes = ['Drowned basalt', 'Red cathedral', 'Moss vault', 'Amethyst'] as const
export interface Cell {
  kind: Tile
  ref: number
}
export interface Floor {
  name: string
  width: number
  height: number
  cells: Cell[]
  palette: (typeof palettes)[number]
  light: number
}
export interface Hero {
  name: string
  role: string
  hp: number
  mana: number
  might: number
  focus: number
  spell: number
}
export interface Enemy {
  name: string
  shape: (typeof shapes)[number]
  color: string
  hp: number
  attack: number
  bounty: number
  armor: number
  behavior: 'guard' | 'leech' | 'berserk'
}
export interface Item {
  pixels?: string
  name: string
  effect: (typeof goods)[number]
  power: number
  price: number
  weight: number
  bulk: number
}
export interface Spell {
  pixels?: string
  name: string
  effect: (typeof effects)[number]
  power: number
  cost: number
  color: string
}
export const rewards = ['gold', 'heal', 'lore', 'truce', 'key', 'harm'] as const
export interface Choice {
  label: string
  reward: (typeof rewards)[number]
  amount: number
  cost: number
  reply: string
  next: number
}
export interface EventCard {
  speaker: string
  line: string
  choices: Choice[]
}
export interface World {
  events: EventCard[]
  faction: string
  rival: string
  income: number
  pressure: number
  name: string
  relic: string
  quest: string
  ending: string
  start: number
  facing: number
  floors: Floor[]
  heroes: Hero[]
  enemies: Enemy[]
  items: Item[]
  spells: Spell[]
  inscriptions: string[]
  hazard: number
  danger: number
  torch: string
  stride: number
  startingGold: number
}
export const cell = (kind: Tile = 'floor', ref = 0): Cell => ({ kind, ref })
export function address(f: Floor, x: number, y: number) {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < f.width && y < f.height
    ? y * f.width + x
    : -1
}
export function neighbor(f: Floor, i: number, d: number) {
  return address(
    f,
    (i % f.width) + (d === 1 ? 1 : d === 3 ? -1 : 0),
    Math.floor(i / f.width) + (d === 2 ? 1 : d === 0 ? -1 : 0),
  )
}
export function catalog(w: World, k: Tile): string[] {
  switch (k) {
    case 'enemy':
      return w.enemies.map(v => v.name)
    case 'cache':
      return w.items.map(v => v.name)
    case 'event':
      return w.events.map(e => e.speaker)
    case 'inscription':
      return w.inscriptions
    default:
      return []
  }
}
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message)
}
export function number(n: number, max = 999, min = 0) {
  check(Number.isInteger(n) && n >= min && n <= max, `Expected a whole number from ${min} to ${max}`)
}
export function words(s: string, max = 48) {
  check(typeof s === 'string' && s.trim() && s.length <= max, `Enter 1–${max} characters`)
}
function color(s: string) {
  check(typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s), 'Choose a six-digit hex color')
}
function list(a: unknown[], limit = 32) {
  check(Array.isArray(a) && a.length >= 1 && a.length <= limit, `Expected 1–${limit} entries`)
}
export function validateWorld(w: World) {
  words(w.name)
  words(w.quest, 240)
  words(w.ending, 240)
  words(w.relic)
  number(w.hazard)
  number(w.danger, 300)
  number(w.stride, 100)
  number(w.startingGold)
  color(w.torch)
  list(w.heroes, 6)
  list(w.items)
  list(w.enemies)
  list(w.spells)
  list(w.inscriptions)
  list(w.floors, 12)
  words(w.faction)
  words(w.rival)
  number(w.income, 50)
  number(w.pressure, 50)
  list(w.events)
  for (const e of w.events) {
    words(e.speaker)
    words(e.line, 240)
    list(e.choices, 6)
    check(
      e.choices.some(v => v.cost === 0 && v.next === -1),
      'Leave one free way to end the discussion',
    )
    for (const c of e.choices) {
      words(c.label, 90)
      words(c.reply, 240)
      number(c.cost)
      number(c.amount)
      number(c.next, w.events.length - 1, -1)
      check(rewards.includes(c.reward), 'Unknown reward')
    }
  }
  for (const h of w.heroes) {
    words(h.name)
    words(h.role)
    number(h.hp, 999, 1)
    number(h.mana)
    number(h.might, 999, 1)
    number(h.focus)
    number(h.spell, w.spells.length - 1)
  }
  for (const m of w.enemies) {
    words(m.name)
    number(m.hp, 9999, 1)
    number(m.attack)
    number(m.bounty)
    number(m.armor)
    color(m.color)
    check(['guard', 'leech', 'berserk'].includes(m.behavior), 'Unknown behavior')
    check(shapes.includes(m.shape), 'Unknown creature shape')
  }
  for (const s of w.spells) {
    if (s.pixels !== undefined) check(validPixels(s.pixels), 'Invalid icon pixels')
    words(s.name)
    color(s.color)
    number(s.cost)
    number(s.power, 999, 1)
    check(effects.includes(s.effect), 'Unknown spell')
  }
  for (const t of w.items) {
    if (t.pixels !== undefined) check(validPixels(t.pixels), 'Invalid icon pixels')
    words(t.name)
    number(t.price)
    number(t.weight, 99)
    number(t.bulk, 99)
    number(t.power, 999, 1)
    check(goods.includes(t.effect), 'Unknown item')
  }
  for (const t of w.inscriptions) words(t, 240)
  for (const f of w.floors) {
    words(f.name)
    number(f.width, 31, 5)
    number(f.height, 31, 5)
    number(f.light, 160, 30)
    check(palettes.includes(f.palette), 'Unknown stone')
    check(Array.isArray(f.cells) && f.cells.length === f.width * f.height, 'Incomplete floor')
    for (const c of f.cells) {
      check(tiles.includes(c.kind), 'Unknown tile')
      number(c.ref, Math.max(0, catalog(w, c.kind).length - 1))
    }
  }
  const entry = w.floors[0]!
  number(w.start, entry.cells.length - 1)
  number(w.facing, 3)
  check(entry.cells[w.start]!.kind === 'floor', 'The entrance needs clear floor')
}

/** Exact reachability for persistent keys, opened doors and paired stairs. Ignores combat and trap damage. */
export function survey(w: World) {
  const seen = new Set<string>()
  const queue: [[number, number]] = [[0, w.start]]
  let key = false,
    won = false
  const locked: [number, number][] = []
  for (let i = 0; i < queue.length; i++) {
    const [z, p] = queue[i]!,
      f = w.floors[z]!,
      kind = f.cells[p]!.kind,
      id = z + '/' + p
    if (seen.has(id) || kind === 'wall') continue
    if (kind === 'lock' && !key) {
      locked.push([z, p])
      continue
    }
    seen.add(id)
    if (kind === 'key' && !key) {
      key = true
      queue.push(...locked)
    }
    if (kind === 'relic') won = true
    if (kind === 'down' || kind === 'up') {
      const j = z + (kind === 'down' ? 1 : -1),
        to = w.floors[j]?.cells.findIndex(c => c.kind === (kind === 'down' ? 'up' : 'down')) ?? -1
      if (to >= 0) queue.push([j, to])
    }
    for (let d = 0; d < 4; d++) {
      const dest = neighbor(f, p, d)
      if (dest >= 0) queue.push([z, dest])
    }
  }
  return { reachable: won, tiles: seen.size, key }
}
