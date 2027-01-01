import { glazeKeys, readStrokes, sameStrokes, type Stroke } from '@calastudio/sdk/ink'
import { DocumentHistory } from '@waterfallsim/sdk/history'
import { settings } from '@calastudio/sdk/parameters'
import { readDialPatch } from '@waterfallsim/sdk/parameters'

import { index, copies, side } from '@calastudio/sdk/grid'
import { lights, type Light } from '@calastudio/sdk/flow'
export { address, columns, copies, placements, position, rows, side, sourceCell } from '@calastudio/sdk/grid'
export const pinLimit = 12
export const titleLimit = 56
export function validTitle(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= titleLimit &&
    !/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/u.test(value)
  )
}

export const motifs = Object.freeze([
  'Grove',
  'Ripple',
  'Starling',
  'Ginkgo',
  'Spool',
  'Petal',
  'Plain',
] as const)
export type Motif = (typeof motifs)[number]
export const inks = Object.freeze([...glazeKeys, 'Grout'] as const)
export type Ink = (typeof inks)[number]
export type Colors = Readonly<Record<Ink, string>>
export type Design = Readonly<{
  title: string
  motif: Motif
  turns: readonly number[]
  colors: Colors
  strokes: readonly Stroke[]
  grout: number
  inlet: number
  speed: number
  glow: number
  shade: number
  light: Light
}>
export type Folio = Readonly<{ design: Design; pins: readonly Design[] }>
export type Layout = Readonly<{ name: string; turns: readonly number[] }>
export { settings } from '@calastudio/sdk/parameters'

const palette = (name: string, Field: string, Band: string, Accent: string, Leaf: string, Grout: string) =>
  Object.freeze({ name, colors: Object.freeze({ Field, Band, Accent, Leaf, Grout }) })
export const palettes = Object.freeze([
  palette('Capri', '#FAF2D8', '#12538C', '#F7B92C', '#0D887B', '#B8AB91'),
  palette('Paprika', '#FAE4BD', '#AC3B2B', '#EC9229', '#155C58', '#A8896F'),
  palette('Delft', '#EDF4F1', '#25469A', '#569AD5', '#183478', '#B1BCC2'),
  palette('Juniper', '#F4E6C7', '#1C674F', '#B65B2B', '#9F9D47', '#9A917C'),
  palette('Cassis', '#F8DDD6', '#633564', '#E47B61', '#AB5381', '#A38A91'),
  palette('Lagoon', '#096C77', '#FAEACC', '#FFE44D', '#68D6C8', '#174B53'),
  palette('Nocturne', '#132C45', '#F2CE82', '#EB7B58', '#86D4BF', '#233B4B'),
  palette('Coal', '#F4EEDC', '#2C2D30', '#615855', '#7E8072', '#A49D8D'),
])

function layout(name: string, cells: string): Layout {
  return Object.freeze({ name, turns: Object.freeze(Array.from(cells, Number)) })
}
export const layouts = Object.freeze([
  layout('Rings', '2323101023231010'),
  layout('Tide', '0011223300112233'),
  layout('Maze', '3012121212210220'),
  layout('Braid', '0123321001233210'),
  layout('Fans', '0000000000000000'),
  layout('Arcade', '3020112023232020'),
])

/** A seed makes a shuffle reproducible. Each position advances independently. */
export function shuffled(seed: number): readonly number[] {
  if (!Number.isSafeInteger(seed)) throw new TypeError('Expected an integer shuffle seed')
  let s = seed >>> 0
  return Object.freeze(
    Array.from({ length: side * side }, () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0
      return s >>> 30
    }),
  )
}

function invalid(field: string): never {
  throw new TypeError(`Invalid ${field} in the design.`)
}
function record(value: unknown, fields: readonly string[], name: string) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid(name)
  const keys = Reflect.ownKeys(value)
  if (
    keys.length !== fields.length ||
    fields.some(
      key => !Object.hasOwn(value, key) || !('value' in (Object.getOwnPropertyDescriptor(value, key) ?? {})),
    )
  )
    invalid(name)
  return value as Record<string, unknown>
}
export function pigment(value: unknown): string {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) invalid('color')
  return value.toUpperCase()
}
export function readDesign(input: unknown): Design {
  const fields = ['title', 'motif', 'turns', 'colors', 'grout']
  for (const key of ['strokes', 'inlet', 'speed', 'glow', 'light', 'shade']) {
    if (input && typeof input === 'object' && Object.hasOwn(input, key)) fields.push(key)
  }
  const {
    title,
    motif,
    turns,
    colors,
    grout,
    strokes = [],
    inlet = settings.defaults.inlet,
    speed = settings.defaults.speed,
    glow = settings.defaults.glow,
    light = 'Noon',
    shade = settings.defaults.shade,
  } = record(input, fields, 'fields')
  if (!validTitle(title)) invalid('name')
  if (typeof motif !== 'string' || !motifs.includes(motif as Motif)) invalid('motif')
  if (!Array.isArray(turns) || turns.length !== side * side) invalid('repeat size')
  const orientation = Array.from(turns, (value: unknown) => {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 3)
      invalid('quarter turn')
    return value
  })
  const swatches = record(colors, inks, 'palette')
  const pigments = Object.fromEntries(inks.map(ink => [ink, pigment(swatches[ink])])) as Colors
  readDialPatch(settings, { grout, inlet, speed, glow, shade })
  if (typeof shade !== 'number' || !Number.isInteger(shade)) invalid('shade')
  if (typeof inlet !== 'number' || !Number.isInteger(inlet)) invalid('inlet')
  if (typeof speed !== 'number' || !Number.isInteger(speed)) invalid('speed')
  if (typeof glow !== 'number' || !Number.isInteger(glow)) invalid('glow')
  if (typeof light !== 'string' || !lights.includes(light as Light)) invalid('light')
  if (typeof grout !== 'number' || !Number.isInteger(grout)) invalid('grout width')
  return Object.freeze({
    title,
    inlet,
    speed,
    glow,
    shade,
    light: light as Light,
    motif: motif as Motif,
    strokes: readStrokes(strokes),
    turns: Object.freeze(orientation),
    colors: Object.freeze(pigments),
    grout,
  })
}

export const opening = readDesign({
  title: 'Lemon court',
  motif: 'Grove',
  turns: layouts[5]!.turns,
  colors: palettes[0]!.colors,
  grout: settings.defaults.grout,
})

export function sameColors(a: Colors, b: Colors) {
  return a === b || inks.every(key => a[key] === b[key])
}
export function sameTurns(a: readonly number[], b: readonly number[]) {
  return a === b || (a.length === b.length && a.every((v, i) => v === b[i]))
}
export function sameDesign(a: Design, b: Design) {
  return (
    a === b ||
    (a.title === b.title &&
      a.inlet === b.inlet &&
      a.speed === b.speed &&
      a.glow === b.glow &&
      a.shade === b.shade &&
      a.light === b.light &&
      a.motif === b.motif &&
      a.grout === b.grout &&
      sameStrokes(a.strokes, b.strokes) &&
      sameColors(a.colors, b.colors) &&
      sameTurns(a.turns, b.turns))
  )
}
export function update(base: Design, patch: Partial<Design>) {
  const next = readDesign({ ...base, ...patch })
  if (sameDesign(base, next)) return base
  return Object.freeze({
    ...next,
    strokes: sameStrokes(base.strokes, next.strokes) ? base.strokes : next.strokes,
    turns: sameTurns(base.turns, next.turns) ? base.turns : next.turns,
    colors: sameColors(base.colors, next.colors) ? base.colors : next.colors,
  })
}
export function turn(base: Design, cell: number, quarterTurns = 1) {
  index(cell, side * side)
  if (!Number.isSafeInteger(quarterTurns)) throw new TypeError('Expected whole quarter turns')
  const turns = base.turns.slice()
  turns[cell] = (turns[cell]! + (quarterTurns % 4) + 4) % 4
  return update(base, { turns })
}
export function counts(design: Design) {
  const result = [0, 0, 0, 0]
  for (const a of design.turns) result[a] = result[a]! + copies
  return result
}

export function writeFolio(value: Folio) {
  return `${JSON.stringify({ kind: 'cala-folio', version: 1, folio: readFolio(value) })}\n`
}
export function parseFolio(text: string) {
  if (typeof text !== 'string' || text.length > 262144) invalid('folio size')
  const project = record(JSON.parse(text), ['kind', 'version', 'folio'], 'folio')
  if (project.kind !== 'cala-folio' || project.version !== 1) invalid('folio type or version')
  return readFolio(project.folio)
}

export function writeDesign(design: Design): string {
  return `${JSON.stringify({ kind: 'cala-design', version: 1, design: readDesign(design) })}\n`
}
export function parseDesign(text: string): Design {
  if (typeof text !== 'string' || text.length > 16384) invalid('file size')
  const project = record(JSON.parse(text), ['kind', 'version', 'design'], 'project')
  if (project.kind !== 'cala-design' || project.version !== 1) invalid('file type or version')
  return readDesign(project.design)
}
function folio(design: Design, pins: readonly Design[]): Folio {
  return Object.freeze({ design, pins: Object.freeze(pins) })
}
export function readFolio(input: unknown): Folio {
  const { design, pins } = record(input, ['design', 'pins'], 'folio')
  if (!Array.isArray(pins) || pins.length > pinLimit) invalid('pin count')
  return folio(readDesign(design), Array.from(pins, readDesign))
}

/** A single captured pointer owns the preview until release, interruption or
 * another edit. A stale pointer can never finish or discard a newer preview. */
export interface Gesture {
  readonly base: Design
  readonly active: boolean
  preview: (patch: Partial<Design>) => void
  commit: () => void
  cancel: () => void
}

type Listener = (session: Workshop) => void
/** State lives here, independent of any Desktop, DOM or storage. A drag is a transient
 * overlay. Canceling it leaves the history cursor and its redo branch untouched. */
export class Workshop {
  private readonly history: DocumentHistory<Folio>
  private listeners = new Set<Listener>()
  private draft: Design | undefined
  private owner: symbol | undefined
  /** Where the current run of grouped edits began. */
  private start: { group: string; value: Folio } | undefined
  private disposed = false
  constructor(design: Design = opening, pins: readonly Design[] = []) {
    this.history = new DocumentHistory(readFolio({ design, pins }))
  }
  get design() {
    return this.draft ?? this.history.value.design
  }
  get saved() {
    return this.history.value
  }
  get pins() {
    return this.saved.pins
  }
  get previewing() {
    return !!this.draft || this.owner !== undefined
  }
  get canUndo() {
    return this.history.canUndo
  }
  get canRedo() {
    return this.history.canRedo
  }
  get revision() {
    return this.history.snapshot().at
  }
  subscribe(listener: Listener) {
    if (this.disposed) throw Error('This workshop has closed')
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
  private emit() {
    for (const fn of this.listeners) fn(this)
  }
  private change(next: Folio, group?: string) {
    if (this.disposed) throw Error('This workshop has closed')
    const refresh = this.previewing
    this.owner = undefined
    this.draft = undefined
    if (next === this.saved) {
      if (refresh) this.emit()
      return false
    }
    if (group === undefined) this.start = undefined
    else if (this.start?.group !== group) this.start = { group, value: this.saved }
    // A run that comes back to where it began leaves no step behind.
    const { value } = this.start ?? {}
    const back = value && value.pins === next.pins && sameDesign(value.design, next.design)
    this.history.edit(back ? value : next, group)
    this.emit()
    return true
  }
  private step(kind: 'commit' | 'undo' | 'redo') {
    this.start = undefined
    this.history[kind]()
  }
  private replace(design: Design, group?: string) {
    return this.change(sameDesign(design, this.saved.design) ? this.saved : folio(design, this.pins), group)
  }
  load(design: Design) {
    return this.replace(readDesign(design))
  }
  patch(patch: Partial<Design>, group?: string) {
    return this.replace(update(this.saved.design, patch), group)
  }
  turn(cell: number, steps = 1) {
    return this.replace(turn(this.saved.design, cell, steps))
  }
  beginGesture(): Gesture | undefined {
    if (this.disposed) throw Error('This workshop has closed')
    if (this.previewing) return undefined
    this.step('commit')
    const token = Symbol('preview')
    this.owner = token
    const active = () => this.owner === token
    return {
      base: this.saved.design,
      get active() {
        return active()
      },
      preview: patch => {
        if (active()) this.applyPreview(patch)
      },
      commit: () => {
        if (active()) {
          this.owner = undefined
          this.commit()
        }
      },
      cancel: () => {
        if (active()) this.cancel()
      },
    }
  }
  preview(patch: Partial<Design>) {
    if (this.owner !== undefined) throw Error('A pointer already owns the preview')
    this.applyPreview(patch)
  }
  private applyPreview(patch: Partial<Design>) {
    if (this.disposed) throw Error('This workshop has closed')
    const next = update(this.saved.design, patch)
    if (this.draft && sameDesign(next, this.draft)) return
    this.step('commit')
    this.draft = next
    this.emit()
  }
  commit() {
    if (this.owner !== undefined) return
    this.step('commit')
    if (this.draft) this.replace(this.draft)
  }
  cancel() {
    this.owner = undefined
    if (this.draft) {
      this.draft = undefined
      this.emit()
    }
  }
  undo() {
    if (this.disposed) throw Error('This workshop has closed')
    this.owner = undefined
    this.draft = undefined
    this.step('undo')
    this.emit()
  }
  redo() {
    if (this.disposed) throw Error('This workshop has closed')
    this.owner = undefined
    this.draft = undefined
    this.step('redo')
    this.emit()
  }
  pin() {
    if (this.pins.length >= pinLimit) throw Error('Folio is full. Remove a design first.')
    return this.change(folio(this.saved.design, [this.saved.design, ...this.pins]))
  }
  recall(i: number) {
    return this.replace(this.pins[index(i, this.pins.length)]!)
  }
  loadFolio(value: Folio) {
    if (this.disposed) throw Error('This workshop has closed')
    const next = readFolio(value)
    if (
      sameDesign(next.design, this.saved.design) &&
      next.pins.length === this.pins.length &&
      next.pins.every((d, i) => sameDesign(d, this.pins[i]!))
    )
      return this.change(this.saved)
    return this.change(next)
  }
  unpin(i: number) {
    index(i, this.pins.length)
    return this.change(
      folio(
        this.saved.design,
        this.pins.filter((_, n) => n !== i),
      ),
    )
  }
  dispose() {
    this.cancel()
    this.listeners.clear()
    this.disposed = true
  }
}
