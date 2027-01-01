import { DocumentHistory } from '@waterfallsim/sdk/history'

export type MapKind = 'hex' | 'square' | 'stars' | 'provinces' | 'dungeon' | 'planet' | 'board'
export const terrains: readonly string[] = Object.freeze([
  'ocean',
  'grass',
  'forest',
  'sand',
  'rock',
  'snow',
  'floor',
  'wall',
])

/** Cell addresses are zero-based, row first. Centers and elevations are normalized to 0..1. */
export interface Cell {
  elevation: number
  terrain: string
  region: number
  x: number
  y: number
}
export interface Unit {
  id: string
  name: string
  cell: number
  color: string
  symbol: string
  speed: number
  strength: number
  /** Last traced path, including both endpoints. The unit already occupies its destination. */
  route: number[]
}
export interface City {
  id: string
  name: string
  cell: number
  color: string
  population: number
  radius: number
}
export interface Atlas {
  kind: MapKind
  columns: number
  rows: number
  seed: number
  stacking: boolean
  cells: Cell[]
  units: Unit[]
  cities: City[]
  links: [number, number][]
}

const kinds: MapKind[] = ['hex', 'square', 'stars', 'provinces', 'dungeon', 'planet', 'board']
type Brush = Partial<Pick<Cell, 'elevation' | 'terrain' | 'region'>>

function range(label: string, value: number, min: number, max: number, integer = false) {
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value)))
    throw RangeError(`${label} must be ${integer ? 'an integer ' : ''}from ${min} to ${max}`)
}

function dimensions({ kind, seed, columns, rows }: Pick<Atlas, 'kind' | 'seed' | 'columns' | 'rows'>) {
  if (!kinds.includes(kind)) throw RangeError('Unknown map kind')
  range('Seed', seed, -2147483648, 4294967295, true)
  range('Columns', columns, 6, 42, true)
  range('Rows', rows, 6, 28, true)
}

function generator(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function landscape(kind: MapKind, columns: number, rows: number, random: () => number): Cell[] {
  const turn = Math.PI * 2
  const [a, b, c] = [random() * turn, random() * turn, random() * turn] as const
  // Scatter district centers within a 3 × 2 grid, then bend the boundaries with the relief.
  const districts = Array.from({ length: 6 }, (_, i) => ({
    x: ((i % 3) + 0.2 + 0.6 * random()) / 3,
    y: (Math.floor(i / 3) + 0.2 + 0.6 * random()) / 2,
  }))
  const jitter = kind === 'stars' ? 0.84 : kind === 'provinces' ? 0.68 : 0
  return Array.from({ length: columns * rows }, (_, i) => {
    const col = i % columns
    const row = Math.floor(i / columns)
    const offset = kind === 'hex' && row % 2 ? 0.5 : 0
    const x = (col + 0.5 + offset + jitter * (random() - 0.5)) / (columns + (kind === 'hex' ? 0.5 : 0))
    const y = (row + 0.5 + jitter * (random() - 0.5)) / rows
    const u = x * turn
    const v = y * turn
    // Integer longitude frequencies keep the two sides of the planetary seam continuous.
    const ridge = Math.sin(u * 2 + a + Math.cos(v + b))
    const hills = 0.13 * Math.cos(v * 2 + b) + 0.09 * Math.sin(3 * u + 2 * v + c) + 0.08 * (random() - 0.5)
    let h = 0.5 + 0.22 * ridge + hills
    if (kind === 'hex') h += 0.26 - 1.45 * ((x - 0.5) ** 2 + (y - 0.5) ** 2)
    if (kind === 'square') h = 0.29 + 0.96 * Math.abs(y - 0.5 + 0.16 * ridge) + hills
    if (kind === 'provinces') h = 0.59 + 0.12 * Math.sin(u + v + a) + hills
    if (kind === 'planet') h += 0.46 * Math.abs(2 * y - 1) ** 5
    if (kind === 'stars') h = random() ** 2
    let region = 0
    let distance = Infinity
    for (const [index, center] of districts.entries()) {
      const d = (x - center.x + 0.18 * hills) ** 2 + (y - center.y + 0.04 * ridge) ** 2
      if (d < distance) {
        region = index + 1
        distance = d
      }
    }
    const dry = Math.sin(u + b) + Math.sin(2 * v + c)
    let terrain =
      h < 0.37
        ? 'ocean'
        : h < 0.43
          ? 'sand'
          : h > 0.86
            ? 'snow'
            : h > 0.73
              ? 'rock'
              : dry > 1.4
                ? 'sand'
                : dry < -0.3
                  ? 'forest'
                  : 'grass'
    if (kind === 'planet' && Math.abs(y - 0.5) > 0.42) terrain = 'snow'
    if (kind === 'board') {
      terrain = (row + col) % 2 ? 'grass' : 'sand'
      h = 0.5
    }
    if (kind === 'dungeon') {
      terrain = 'wall'
      h = 0.75
    }
    return { x, y, region, terrain, elevation: Math.max(0, Math.min(1, h)) }
  })
}

// Each room joins a previously carved room to its left or above, even on the smallest sheet.
function excavate({ cells, columns, rows }: Atlas, random: () => number) {
  const across = Math.max(2, Math.floor(columns / 6))
  const down = Math.max(2, Math.floor(rows / 5))
  const centers: { x: number; y: number }[] = []
  function dig(x: number, y: number) {
    const cell = cells[x + y * columns]!
    cell.terrain = 'floor'
    cell.elevation = 0.25
  }
  for (let i = 0; i < across * down; i++) {
    const col = i % across
    const row = Math.floor(i / across)
    const x = 1 + Math.floor(((col + 0.5) * (columns - 2)) / across)
    const y = 1 + Math.floor(((row + 0.5) * (rows - 2)) / down)
    const width = 1 + Math.floor(random() * 2)
    const height = 1 + Math.floor(random() * 2)
    for (let r = Math.max(1, y - height); r <= Math.min(rows - 2, y + height - 1); r++)
      for (let q = Math.max(1, x - width); q <= Math.min(columns - 2, x + width - 1); q++) dig(q, r)
    if (i) {
      const neighbor = centers[i - (col && (!row || random() < 0.5) ? 1 : across)]!
      for (let q = neighbor.x; q <= x; q++) dig(q, y)
      for (let r = neighbor.y; r <= y; r++) dig(x, r)
    }
    centers.push({ x, y })
  }
}

// A new star joins its nearest local predecessor. This guarantees one connected graph
// without a quadratic search or a regular lattice of identical four-way intersections.
function lanes({ cells, columns, rows, links }: Atlas, random: () => number) {
  for (let i = 1; i < cells.length; i++) {
    const here = cells[i]!
    const candidates: { cell: number; distance: number }[] = []
    const col = i % columns
    for (let j = Math.max(0, i - columns - 1); j < i; j++) {
      if (Math.abs((j % columns) - col) > 1 || Math.floor(i / columns) - Math.floor(j / columns) > 1) continue
      const there = cells[j]!
      candidates.push({
        cell: j,
        distance: ((here.x - there.x) * columns) ** 2 + ((here.y - there.y) * rows) ** 2,
      })
    }
    candidates.sort((a, b) => a.distance - b.distance)
    links.push([candidates[0]!.cell, i])
    if (candidates[1] && random() < 0.18) links.push([candidates[1].cell, i])
  }
}

function generate(kind: MapKind, seed: number, columns: number, rows: number): Atlas {
  dimensions({ kind, seed, columns, rows })
  const random = generator(seed)
  const cells = landscape(kind, columns, rows, random)
  const atlas: Atlas = { kind, columns, rows, seed, stacking: false, cells, units: [], cities: [], links: [] }
  if (kind === 'dungeon') excavate(atlas, random)
  if (kind === 'stars') lanes(atlas, random)

  const occupied = new Set<number>()
  function place(x: number, y: number) {
    let index = -1
    let score = Infinity
    cells.forEach((cell, i) => {
      if (occupied.has(i) || cell.terrain === 'wall') return
      const coast = cell.terrain === 'ocean' && kind !== 'stars' ? 0.1 : 0
      const d = (x - cell.x) ** 2 + (y - cell.y) ** 2 + coast
      if (d < score) {
        index = i
        score = d
      }
    })
    occupied.add(index)
    return index
  }
  const west = place(0.26, 0.36)
  const east = place(0.73, 0.64)
  const scout = place(0.41, 0.58)
  const courier = place(0.61, 0.32)
  const gold = '#ffc568'
  const blue = '#65dced'
  atlas.cities = [
    { id: 'c1', name: 'Amberwick', cell: west, color: gold, population: 8400, radius: 2 },
    { id: 'c2', name: 'Vel Quay', cell: east, color: blue, population: 5700, radius: 2 },
  ]
  atlas.units = [
    {
      id: 'u1',
      name: 'Surveyor',
      cell: scout,
      symbol: 'scout',
      color: gold,
      speed: 3,
      strength: 6,
      route: [],
    },
    {
      id: 'u2',
      name: 'Courier',
      cell: courier,
      symbol: 'knight',
      color: blue,
      speed: 5,
      strength: 2,
      route: [],
    },
  ]
  // A dungeon starts with corridors only. A designer can add an explicit
  // shortcut later, even between rooms separated by a wall.
  if (kind !== 'stars' && kind !== 'dungeon') atlas.links.push([west, scout], [east, courier])
  return atlas
}

// Undirected extra links act as shortcuts on grids. In space they are the entire network.
// A wall temporarily closes every incident edge without deleting the authored links.
function network({ kind, columns, cells, links }: Atlas): number[][] {
  const edges = cells.map((): number[] => [])
  function join(a: number, b: number) {
    if (cells[a]!.terrain === 'wall' || cells[b]!.terrain === 'wall') return
    edges[a]!.push(b)
    edges[b]!.push(a)
  }
  if (kind !== 'stars') {
    for (let i = 0; i < cells.length; i++) {
      const col = i % columns
      if (col) join(i, i - 1)
      else if (kind === 'planet') join(i, i + columns - 1)
      if (i < columns) continue
      join(i, i - columns)
      if (kind === 'hex') {
        const side = Math.floor(i / columns) % 2 ? 1 : -1
        if (col + side >= 0 && col + side < columns) join(i, i - columns + side)
      }
    }
  }
  for (const [a, b] of links) join(a, b)
  return edges
}

function path(atlas: Atlas, from: number, to: number): number[] {
  const edges = network(atlas)
  const previous = new Int32Array(edges.length).fill(-1)
  previous[from] = from
  const queue = [from]
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i]!
    if (at === to) {
      const route = [to]
      for (let n = to; n !== from; n = previous[n]!) route.push(previous[n]!)
      return route.reverse()
    }
    for (const next of edges[at]!) {
      if (previous[next] !== -1) continue
      previous[next] = at
      queue.push(next)
    }
  }
  throw RangeError('No route to that cell. Open a passage or add a link.')
}

function fields(label: string, data: object, keys: string[]) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw TypeError('Expected ' + label)
  for (const key of Object.keys(data))
    if (!keys.includes(key)) throw TypeError('Unknown ' + label + ' field ' + key)
}

function address(a: Atlas, index: number) {
  range('Cell', index, 0, a.cells.length - 1, true)
}

/** Board ranks count up from the bottom edge. Other sheets count from the top left. */
export function cellAddress(a: Atlas, index: number) {
  address(a, index)
  const column = index % a.columns
  const row = Math.floor(index / a.columns)
  if (a.kind === 'board') {
    const file = (column >= 26 ? 'A' : '') + String.fromCharCode(65 + (column % 26))
    const rank = a.rows - row
    return { column: file, row: rank, label: file + rank }
  }
  return { column: String(column + 1), row: row + 1, label: column + 1 + ' · ' + (row + 1) }
}

function checkText(label: string, text: string, limit: number) {
  if (typeof text !== 'string' || !text.trim() || text.length > limit)
    throw TypeError(`${label} needs 1 to ${limit} characters`)
}

function checkBrush(patch: Brush) {
  if ('terrain' in patch && !terrains.includes(patch.terrain)) throw RangeError('Unknown terrain')
  if ('region' in patch) range('Region', patch.region, 0, 255, true)
  if ('elevation' in patch) range('Elevation', patch.elevation, 0, 1)
}

function checkPieces(a: Atlas) {
  const ids = new Set<string>()
  const unitCells = new Set<number>()
  const cityCells = new Set<number>()
  function common(piece: Unit | City) {
    if (typeof piece.id !== 'string' || !/^[\w-]{1,64}$/.test(piece.id) || ids.has(piece.id))
      throw TypeError('Invalid or duplicate piece ID')
    ids.add(piece.id)
    checkText('Name', piece.name, 80)
    if (typeof piece.color !== 'string' || !/^#[a-f\d]{6}$/i.test(piece.color))
      throw TypeError('Expected a six-digit color such as #ff8040')
    address(a, piece.cell)
    if (a.cells[piece.cell]!.terrain === 'wall') throw RangeError('Move the piece or clear the wall first')
  }
  for (const u of a.units) {
    fields('unit', u, ['id', 'name', 'color', 'cell', 'symbol', 'speed', 'strength', 'route'])
    common(u)
    if (!a.stacking && unitCells.has(u.cell)) throw RangeError('Separate the units or enable stacking')
    unitCells.add(u.cell)
    checkText('Symbol', u.symbol, 12)
    range('Speed', u.speed, 0.01, 1000)
    range('Strength', u.strength, 0, 1000000)
    if (!Array.isArray(u.route) || u.route.length > a.cells.length) throw TypeError('Invalid route')
    for (const index of u.route) address(a, index)
  }
  for (const city of a.cities) {
    fields('city', city, ['id', 'name', 'color', 'cell', 'population', 'radius'])
    common(city)
    if (cityCells.has(city.cell)) throw RangeError('Only one city fits in a cell')
    cityCells.add(city.cell)
    range('Population', city.population, 0, 1000000000, true)
    range('Radius', city.radius, 0, 42)
  }
}

function checkRoutes(a: Atlas, topologyChanged: boolean) {
  if (!a.units.some(u => u.route.length)) return
  const edges = network(a)
  a.units = a.units.map(u => {
    const route = u.route
    if (
      route.length === 0 ||
      (route.length > 1 &&
        route.at(-1) === u.cell &&
        new Set(route).size === route.length &&
        route.every((n, i) => i === 0 || edges[route[i - 1]!]!.includes(n)))
    )
      return u
    // Editing a wall or cutting a lane can invalidate a previous trace. Never repair a bad import.
    if (topologyChanged) return { ...u, route: [] }
    throw RangeError('Invalid route for ' + u.name)
  })
}

// Imported files and edits cross the same validation boundary before a history entry exists.
// Snapshots share unchanged cells. Freezing protects both the current render and undo history.
function snapshot(a: Atlas, topologyChanged = false): Atlas {
  fields('atlas', a, ['kind', 'seed', 'columns', 'rows', 'stacking', 'cells', 'units', 'cities', 'links'])
  dimensions(a)
  if (typeof a.stacking !== 'boolean') throw TypeError('Stacking must be on or off')
  if (!Array.isArray(a.cells) || a.cells.length !== a.columns * a.rows)
    throw RangeError('Cell count must match rows and columns')
  if (!Array.isArray(a.units) || !Array.isArray(a.cities) || !Array.isArray(a.links))
    throw TypeError('Expected arrays of units, cities and links')
  const centers = new Set<string>()
  for (const cell of a.cells) {
    fields('cell', cell, ['terrain', 'region', 'elevation', 'x', 'y'])
    if (!('terrain' in cell && 'region' in cell && 'elevation' in cell))
      throw TypeError('Missing terrain, region or elevation')
    checkBrush(cell)
    range('Cell x', cell.x, 0, 1)
    range('Cell y', cell.y, 0, 1)
    const center = cell.x + ',' + cell.y
    if (centers.has(center)) throw RangeError('Two cells share a center')
    centers.add(center)
  }
  const linked = new Set<number>()
  for (const pair of a.links) {
    if (!Array.isArray(pair) || pair.length !== 2) throw TypeError('A link needs two cell addresses')
    const [from, to] = pair
    address(a, from)
    address(a, to)
    if (from === to) throw RangeError('Link two different cells')
    const key = Math.min(from, to) * a.cells.length + Math.max(from, to)
    if (linked.has(key)) throw RangeError('Duplicate link')
    linked.add(key)
  }
  checkPieces(a)
  checkRoutes(a, topologyChanged)
  for (const u of a.units) Object.freeze(u.route)
  for (const items of [a.cells, a.units, a.cities, a.links]) {
    for (const item of items) Object.freeze(item)
    Object.freeze(items)
  }
  return Object.freeze(a)
}

function findPiece<T extends Unit | City>(pieces: T[], id: string): T {
  const current = pieces.find(piece => piece.id === id)
  if (!current) throw RangeError('No such piece in this collection')
  return current
}

function replace<T extends Unit | City>(pieces: T[], next: T, old?: T): T[] {
  if (!old) return [...pieces, next]
  const keys = Object.keys(next) as (keyof T)[]
  if (keys.length === Object.keys(old).length && keys.every(key => next[key] === old[key])) return pieces
  return pieces.map(p => (p === old ? next : p))
}

/** A headless map document. Subscribe to change for one notification per completed edit.
 * Read state as an immutable snapshot. Each project has its own undo and redo path. */
export class MapProject extends EventTarget {
  private readonly history: DocumentHistory<Atlas>

  /** A copy starts with the same immutable document and a fresh history. */
  constructor(source?: MapProject) {
    super()
    this.history = new DocumentHistory(source ? source.history.value : snapshot(generate('hex', 173, 20, 14)))
  }

  /** Stage several edits as one. Keeping shared objects intact also keeps
   * unrelated drafts in editors that observe piece identity. */
  beginEdit() {
    const initial = this.state
    const project = new MapProject(this)
    const changed = () => project.state !== initial && project.save() !== JSON.stringify(initial)
    return {
      project,
      changed,
      commit: () => {
        if (initial !== this.state) throw Error('The map changed during this edit. Try again.')
        if (!changed()) return
        this.history.edit(project.state)
        this.changed()
      },
    }
  }

  get state(): Atlas {
    return this.history.value
  }

  get canUndo(): boolean {
    return this.history.canUndo
  }
  get canRedo(): boolean {
    return this.history.canRedo
  }

  private changed() {
    this.dispatchEvent(new Event('change'))
  }

  private edit(next: Atlas, topologyChanged = false) {
    this.history.edit(snapshot(next, topologyChanged))
    this.changed()
  }

  generate(kind: MapKind, seed: number, columns: number, rows: number): void {
    const next = generate(kind, seed, columns, rows)
    if (JSON.stringify(next) !== this.save()) this.edit(next)
  }

  stacking(value: boolean): void {
    if (this.state.stacking !== value) this.edit({ ...this.state, stacking: value })
  }

  /** Submit all touched addresses in one call to make one undoable stroke. */
  paint(indices: number[], patch: Brush): void {
    if (!Array.isArray(indices)) throw TypeError('Expected cell addresses')
    fields('brush', patch, ['terrain', 'elevation', 'region'])
    checkBrush(patch)
    const cells = this.state.cells.slice()
    let changed = false
    for (const index of indices) {
      address(this.state, index)
      const old = cells[index]!
      const next = { ...old, ...patch }
      if (next.terrain === old.terrain && next.region === old.region && next.elevation === old.elevation)
        continue
      cells[index] = next
      changed = true
    }
    if (changed) this.edit({ ...this.state, cells }, patch.terrain === 'wall')
  }

  private nextId(prefix: string) {
    const used = new Set([...this.state.units, ...this.state.cities].map(piece => piece.id))
    let n = 1
    while (used.has(prefix + n)) n++
    return prefix + n
  }

  unit(data: Omit<Unit, 'id' | 'route'>, id?: string): string {
    const a = this.state
    const old = id === undefined ? undefined : findPiece(a.units, id)
    const route = old && old.cell === data.cell ? old.route : []
    const next = { ...data, id: old?.id ?? this.nextId('u'), route }
    const units = replace(a.units, next, old)
    if (units !== a.units) this.edit({ ...a, units })
    return next.id
  }

  city(data: Omit<City, 'id'>, id?: string): string {
    const a = this.state
    const old = id === undefined ? undefined : findPiece(a.cities, id)
    const next = { ...data, id: old?.id ?? this.nextId('c') }
    const cities = replace(a.cities, next, old)
    if (cities !== a.cities) this.edit({ ...a, cities })
    return next.id
  }

  remove(id: string): void {
    const a = this.state
    const units = a.units.filter(u => u.id !== id)
    const cities = a.cities.filter(c => c.id !== id)
    if (units.length === a.units.length && cities.length === a.cities.length)
      throw RangeError('No such unit or city')
    this.edit({ ...a, units, cities })
  }

  /** Plan the exact path a move would take, without changing a piece or its history. */
  previewMove(id: string, to: number): number[] {
    const a = this.state
    const unit = findPiece(a.units, id)
    address(a, to)
    if (unit.cell === to) return [to]
    if (!a.stacking && a.units.some(other => other.cell === to))
      throw RangeError('Separate the units or enable stacking')
    return path(a, unit.cell, to)
  }

  move(id: string, to: number): void {
    const a = this.state
    const route = this.previewMove(id, to)
    if (route.length < 2) return
    const unit = findPiece(a.units, id)
    const next = { ...unit, cell: to, route }
    this.edit({ ...a, units: replace(a.units, next, unit) })
  }

  /** Includes open shortcuts and natural neighbours. Stacking only limits destinations. */
  neighbours(index: number): number[] {
    address(this.state, index)
    return [...new Set(network(this.state)[index]!)]
  }

  hasLink(from: number, to: number): boolean {
    address(this.state, from)
    address(this.state, to)
    return this.state.links.some(([x, y]) => (x === from && y === to) || (x === to && y === from))
  }

  /** Drawing the same connection in either direction a second time removes it. */
  link(from: number, to: number): void {
    const a = this.state
    const links = a.links.slice()
    const i = links.findIndex(([x, y]) => (x === from && y === to) || (x === to && y === from))
    if (i === -1) links.push([from, to])
    else links.splice(i, 1)
    this.edit({ ...a, links }, i !== -1)
  }

  undo(): void {
    if (!this.canUndo) return
    this.history.undo()
    this.changed()
  }
  redo(): void {
    if (!this.canRedo) return
    this.history.redo()
    this.changed()
  }

  save(): string {
    return JSON.stringify(this.state)
  }
  load(json: string): void {
    const next: Atlas = JSON.parse(json)
    if (JSON.stringify(next) !== this.save()) this.edit(next)
  }
}
