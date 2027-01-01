import { ConfigHive } from '@waterfallsim/studio/app/config-hive'

export const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const
export type Corner = typeof corners[number]
export const edges = ['left', 'top', 'bottom', 'right'] as const
export type Edge = typeof edges[number]
export interface Place { x: number; y: number; edge?: Edge | undefined }
export const barNames = {
  apps: 'App dock', scene: 'Scenes', utilities: 'Utilities',
  tools: 'Interaction tools', readouts: 'Readouts', corner: 'View controls',
} as const
export type BarId = keyof typeof barNames
export const barIds = Object.keys(barNames) as BarId[]
export interface ToolbarLayout {
  orb?: Corner | undefined
  bars: Partial<Record<BarId, Place>>
}
export interface LayoutPreset { name: string; layout: ToolbarLayout }

const fraction = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1
export function isPlace(value: unknown): value is Place {
  if (!value || typeof value !== 'object') return false
  const { x, y, edge } = value as Place
  return fraction(x) && fraction(y) && (edge === undefined || edges.includes(edge))
}

function readLayout(value: unknown, legacy = false): ToolbarLayout {
  const invalid = () => Error('Invalid toolbar layout')
  if (!value || typeof value !== 'object') throw invalid()
  const { orb, bars } = value as ToolbarLayout
  if (orb !== undefined && !corners.includes(orb) || !bars || typeof bars !== 'object' || Array.isArray(bars)) throw invalid()
  const layout: ToolbarLayout = { bars: {} }
  if (orb) layout.orb = orb
  for (const [key, place] of Object.entries(bars)) {
    const id = barIds.find(id => (legacy ? barNames[id] : id) === key)
    if (!id || !isPlace(place)) throw invalid()
    layout.bars[id] = { x: place.x, y: place.y, ...(place.edge && { edge: place.edge }) }
  }
  return layout
}

const rail = (edge: Edge): Place => ({ edge, x: .5, y: .5 })
const builtins: LayoutPreset[] = [
  { name: 'Original', layout: { bars: {} } },
  { name: 'Tools left', layout: { orb: 'top-left', bars: { tools: rail('left'), apps: rail('right') } } },
  { name: 'Tools right', layout: { orb: 'top-right', bars: { tools: rail('right'), apps: rail('left') } } },
  { name: 'Low bar', layout: { orb: 'bottom-left', bars: { utilities: rail('bottom'), tools: rail('right'), apps: rail('left') } } },
]

export function sameLayout(a: ToolbarLayout, b: ToolbarLayout) {
  return a.orb === b.orb && barIds.every(id => {
    const x = a.bars[id], y = b.bars[id]
    return x?.edge === y?.edge && x?.x === y?.x && x?.y === y?.y
  })
}

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>
type PerBar<T> = Partial<Record<BarId, T>>
export interface ToolbarDefaults {
  readonly docked?: boolean
  readonly pins?: PerBar<readonly string[]>
}
interface Buttons { order: string[]; hidden: number[] }
interface Workspace {
  layout: ToolbarLayout
  saved: LayoutPreset[]
  docked: boolean
  pins: PerBar<string[]>
  buttons: PerBar<Buttons>
}

function knownBars(value: unknown) {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(id => Object.hasOwn(barNames, id))
}

function strings(values: unknown): string[] {
  if (!Array.isArray(values) || !values.every(value => typeof value === 'string')) throw Error('Invalid toolbar items')
  return [...new Set(values)]
}

function buttons(order: unknown, hidden: unknown): Buttons {
  if (!Array.isArray(hidden) || !hidden.every(index => Number.isInteger(index) && index >= 0))
    throw Error('Invalid hidden commands')
  return { order: strings(order), hidden: [...new Set<number>(hidden)] }
}

// Older Utilities strips kept the ranks on either side of the separator
// independently. Translate them once, before the first workspace write.
function oldButtons(source: StoragePort, id: BarId) {
  const key = 'waterfallsim.icons.' + id
  const order: unknown = JSON.parse(source.getItem(key) ?? 'null')
  const hidden: unknown = JSON.parse(source.getItem(key + '.hidden') ?? '[]')
  if (Array.isArray(order) && order.every(item => typeof item === 'string')) return buttons(order, hidden)
  const ranks = (raw: unknown, items: string[]) =>
    Array.isArray(raw) && raw.length === items.length && raw.every((_, i) => raw.includes(i))
      ? items.map((_, i) => items[raw.indexOf(i)]!) : items
  if (id === 'utilities') {
    const actions: unknown = JSON.parse(source.getItem('waterfallsim.icons.actions') ?? 'null')
    if (actions || order) return buttons([
      ...ranks(actions, ['0','1','2','3','4']), ...ranks(order, ['5','6','7','9','10','11']), '8',
    ], hidden)
  }
  return buttons(Array.isArray(order) ? ranks(order, order.map((_, i) => String(i))) : [], hidden)
}

/** One browser-local document per host. A position preset deliberately
 * cannot write application pins, icon order, scene settings or tour cues. */
export class ToolbarConfig {
  private data: Workspace = { layout: { bars: {} }, saved: [], docked: false, pins: {}, buttons: {} }
  private raw: string | null = null
  private writable = true
  private previous: ToolbarLayout | undefined
  private preferred: string | undefined
  message = ''
  catalog = new ConfigHive('global', builtins, readLayout)

  constructor(private readonly storage: () => StoragePort = () => localStorage,
    private readonly key = 'waterfallsim.workspace.v1', initial: ToolbarDefaults = {}) {
    this.data.docked = initial.docked ?? false
    for (const id of barIds) {
      const pins = initial.pins?.[id]
      if (pins) this.data.pins[id] = [...pins]
    }
    try {
      const source = storage()
      this.raw = source.getItem(key)
      const legacy = this.raw === null && this.key === 'waterfallsim.workspace.v1'
      if (this.raw === null && !legacy) return
      const oldDock = legacy ? source.getItem('waterfallsim.app-dock') : null
      const oldPins = legacy ? source.getItem('waterfallsim.bar-apps.v1') : null
      const stored = legacy ? {
        layout: this.legacyLayout(source),
        docked: oldDock === null ? this.data.docked : oldDock === 'true',
        pins: JSON.parse(oldPins ?? '{}'),
        saved: JSON.parse(source.getItem('waterfallsim.toolbar-layouts.v1') ?? '[]'),
      } : JSON.parse(this.raw!)
      const layout = this.catalog.read(stored.layout)
      if (!Array.isArray(stored.saved)) throw Error('Invalid saved layouts')
      const names = new Set(builtins.map(p => p.name.toLowerCase()))
      const saved = stored.saved.map((item: LayoutPreset) => {
        const { name } = item
        if (typeof name !== 'string' || !name.trim() || name.length > 40 || names.has(name.toLowerCase()))
          throw Error('Invalid layout name')
        names.add(name.toLowerCase())
        return { name, layout: readLayout(item.layout, legacy) }
      })
      const shortcuts: PerBar<string[]> = {}, commands: PerBar<Buttons> = {}
      if (typeof stored.docked !== 'boolean' || !stored.pins || typeof stored.pins !== 'object' || Array.isArray(stored.pins))
        throw Error('Invalid toolbar preferences')
      if (!legacy && (!knownBars(stored.pins) || !knownBars(stored.buttons)))
        throw Error('Invalid workspace bars')
      for (const id of barIds) {
        const pins = legacy && oldPins === null ? this.data.pins[id] : stored.pins[legacy ? barNames[id] : id]
        if (pins !== undefined) shortcuts[id] = strings(pins)
        if (legacy) commands[id] = oldButtons(source, id)
        else if (stored.buttons[id] !== undefined) commands[id] = buttons(stored.buttons[id].order, stored.buttons[id].hidden)
      }
      this.data = { layout, saved, docked: stored.docked, pins: shortcuts, buttons: commands }
      this.catalog = new ConfigHive('global', [...builtins, ...saved], readLayout)
    } catch {
      this.writable = false
      this.message = 'Saved layouts unavailable. Changes will last for this visit.'
    }
  }

  private legacyLayout(source: StoragePort) {
    const layout: ToolbarLayout = { bars: {} }
    const orb = source.getItem('waterfallsim.orb')
    layout.orb = corners.find(corner => corner === orb)
    for (const id of barIds) {
      const place: unknown = JSON.parse(source.getItem('waterfallsim.dock.' + barNames[id]) ?? 'null')
      if (isPlace(place)) layout.bars[id] = place
    }
    return layout
  }

  get current() { return this.data.layout }
  get docked() { return this.data.docked }
  set docked(docked: boolean) { this.commit({ ...this.data, docked }, '') }
  pins(id: BarId): readonly string[] { return this.data.pins[id] ?? [] }
  pin(pins: PerBar<string[]>) { this.commit({ ...this.data, pins }, '') }
  commands(id: BarId) { return this.data.buttons[id] }
  order(id: BarId, order: string[], hidden: number[]) {
    this.commit({ ...this.data, buttons: { ...this.data.buttons, [id]: buttons(order, hidden) } }, '')
  }
  reset() { this.commit({ ...this.data, layout: { bars: {} }, buttons: {} }, '') }

  get canUndo() { return !!this.previous }
  get selected() {
    const last = this.preferred && this.catalog.named(this.preferred)
    return last && sameLayout(last.layout, this.current) ? last :
      this.catalog.presets.find(p => sameLayout(p.layout, this.current))
  }
  get personal() { return this.data.saved }
  private commit(next: Workspace, message: string) {
    if (this.data.saved !== next.saved) this.catalog = new ConfigHive('global', [...builtins, ...next.saved], readLayout)
    this.data = next
    if (!this.writable) return
    try {
      const storage = this.storage()
      if (storage.getItem(this.key) !== this.raw) {
        this.message = 'Layouts changed in another tab. Reload to use those changes.'
        return
      }
      const raw = JSON.stringify(next)
      storage.setItem(this.key, raw)
      this.raw = raw
      this.message = message
    } catch { this.message = 'Changes will last for this visit.' }
  }

  move(layout: ToolbarLayout) {
    const next = this.catalog.read(layout)
    if (!sameLayout(this.current, next)) this.commit({ ...this.data, layout: next }, '')
  }
  choose(name: string) {
    const preset = this.catalog.named(name)
    if (!preset) return
    if (!sameLayout(this.current, preset.layout)) this.previous = this.current
    this.preferred = name
    this.commit({ ...this.data, layout: this.catalog.read(preset.layout) }, name + ' applied')
  }
  undo() {
    if (!this.previous) return
    const layout = this.previous
    this.previous = undefined
    this.commit({ ...this.data, layout }, 'Previous positions restored')
  }
  save(name: string) {
    if (!name || name !== name.trim() || name.length > 40) return 'Choose a name of up to 40 characters.'
    if (this.catalog.presets.some(p => p.name.toLowerCase() === name.toLowerCase())) return 'That name is taken.'
    this.preferred = name
    const saved = [...this.personal, { name, layout: this.catalog.read(this.current) }]
    this.commit({ ...this.data, saved }, name + ' saved')
    return undefined
  }
  remove(preset: LayoutPreset) {
    if (!this.personal.includes(preset)) return
    this.commit({ ...this.data, saved: this.personal.filter(p => p !== preset) }, preset.name + ' removed')
  }
}
