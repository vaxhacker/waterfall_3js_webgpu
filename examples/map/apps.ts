import { html, nothing } from 'lit'
import {
  cellAddress,
  MapProject,
  terrains,
  type Atlas,
  type MapKind,
  type Cell,
  type Unit,
  type City,
} from '@mapsimulator/sdk/model'
import { brushColor, paintMap, type View } from '@mapsimulator/sdk/paint'
import type { MapDisplay, TouchMap } from '@mapsimulator/sdk/surface'
import { selectField } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { icon } from '@waterfallsim/studio/ui/icons'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { dialField } from '@waterfallsim/studio/ui/panel-dial'
import '@waterfallsim/studio/ui/slide-switch'
import '@mapsimulator/sdk/surface'

export const mapTypes: Record<MapKind, { title: string; detail: string; columns: number; rows: number }> = {
  hex: { title: 'Hex frontier', detail: 'Offset tiles · six neighbours', columns: 20, rows: 14 },
  square: { title: 'River valley', detail: 'Square grid · cardinal paths', columns: 18, rows: 12 },
  planet: { title: 'Planetary relief', detail: 'Ice caps · wrapped longitude', columns: 28, rows: 16 },
  stars: { title: 'Star chart', detail: 'Systems · jump lanes', columns: 12, rows: 8 },
  provinces: { title: 'Provinces', detail: 'Irregular districts · borders', columns: 13, rows: 9 },
  board: { title: 'Tactics board', detail: 'Two-tone · ranked pieces', columns: 10, rows: 10 },
  dungeon: { title: 'Dungeon', detail: 'Rooms · walls and passages', columns: 24, rows: 16 },
}
export const mapKinds = Object.keys(mapTypes) as MapKind[]
type Brush = Pick<Cell, 'terrain' | 'region' | 'elevation'>
type UnitDraft = Omit<Unit, 'id' | 'cell' | 'route'>
type CityDraft = Omit<City, 'id' | 'cell'>
export const starNames: Record<string, string> = {
  ocean: 'Blue',
  grass: 'Aqua',
  forest: 'Mint',
  sand: 'Gold',
  rock: 'Amber',
  snow: 'White',
  floor: 'Violet',
  wall: 'Blocked',
}
const dungeonMaterials = ['floor', 'wall', ...terrains.filter(t => t !== 'floor' && t !== 'wall')]
const names: Record<string, string> = { scout: 'Scout', guard: 'Guard', ship: 'Ship', knight: 'Knight' }
export const freshUnit = (): UnitDraft => ({
  name: 'Ranger',
  symbol: 'scout',
  color: '#ff995c',
  strength: 5,
  speed: 3,
})
export const freshCity = (): CityDraft => ({
  name: 'Highwater',
  color: '#89f2e6',
  population: 3200,
  radius: 2,
})
export type Tool = 'terrain' | 'units' | 'cities' | 'move' | 'routes'
type Animation = { id: string; start: number; duration: number }
type Plan = { atlas: Atlas; id: string; to: number; route: readonly number[]; reason: string }
type EditorDisplay = MapDisplay & Pick<View, 'preview'>

/** Each session owns its own cursors and uncommitted designs. The project is
 * the only source of saved data, including placement, routes and occupancy. */
export class MapSession extends EventTarget {
  grid = true
  labels = true
  readonly recipe: Pick<Atlas, 'kind' | 'seed' | 'columns' | 'rows'>
  // Restore the chosen tool on return to each type of sheet.
  private readonly palettes = new Map<MapKind, { brush: Brush; layer: keyof Brush }>()
  private get palette() {
    const { kind } = this.project.state
    let current = this.palettes.get(kind)
    if (!current) {
      current = {
        brush: {
          terrain: kind === 'dungeon' ? 'floor' : kind === 'stars' ? 'ocean' : 'forest',
          elevation: 0.7,
          region: 3,
        },
        layer: kind === 'planet' ? 'elevation' : kind === 'provinces' ? 'region' : 'terrain',
      }
      this.palettes.set(kind, current)
    }
    return current
  }
  get brush() {
    return this.palette.brush
  }
  get layer() {
    return this.palette.layer
  }
  set layer(value: keyof Brush) {
    this.palette.layer = value
  }
  radius = 0
  unit = freshUnit()
  city = freshCity()
  unitId = ''
  cityId = ''
  private moverId = ''
  private plan: Plan | undefined
  get mover() {
    return this.moverId
  }
  set mover(id: string) {
    this.moverId = id
    this.cursors.move = this.moving?.cell ?? 0
  }
  cursors: Record<Tool, number> = { terrain: 0, units: 0, cities: 0, move: 0, routes: 0 }
  anchor: number | undefined
  motion: Animation | undefined
  message = ''
  private stroke: Set<number> | undefined
  private preview: Atlas | undefined
  private previous: Atlas
  private fileRequest = 0
  constructor(readonly project = new MapProject()) {
    super()
    const { kind, columns, rows, seed } = project.state
    this.recipe = { kind, columns, rows, seed }
    this.previous = project.state
    this.mover = project.state.units[0]?.id ?? ''
    project.addEventListener('change', this.observe)
  }
  dispose() {
    this.cancelOpen()
    this.project.removeEventListener('change', this.observe)
  }
  cancelOpen() {
    this.fileRequest++
  }
  async openFile(file: File) {
    const request = ++this.fileRequest
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error('Map file exceeds 8 MB')
      const text = await file.text()
      if (request === this.fileRequest) this.run(() => this.project.load(text))
    } catch (error) {
      if (request === this.fileRequest) this.report(error)
    }
  }
  get atlas() {
    return this.preview ?? this.project.state
  }
  get moving() {
    return this.atlas.units.find(u => u.id === this.mover)
  }
  /** Only a cursor or a document change needs a new path, never a frame. */
  get plannedMove(): Plan | undefined {
    const atlas = this.project.state
    const id = this.mover
    const to = this.cursors.move
    if (!id) return undefined
    if (this.plan?.atlas === atlas && this.plan.id === id && this.plan.to === to) return this.plan
    try {
      const route = this.project.previewMove(id, to)
      this.plan = { atlas, id, to, route, reason: route.length === 1 ? 'Pick another space to move.' : '' }
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      this.plan = { atlas, id, to, route: [], reason: error.message }
    }
    return this.plan
  }
  chooseUnit(id: string) {
    const item = this.atlas.units.find(u => u.id === id)
    this.unitId = item?.id ?? ''
    this.unit = item
      ? {
          name: item.name,
          symbol: item.symbol,
          color: item.color,
          strength: item.strength,
          speed: item.speed,
        }
      : freshUnit()
    if (item) this.cursors.units = item.cell
    this.refresh()
  }
  chooseCity(id: string) {
    const item = this.atlas.cities.find(c => c.id === id)
    this.cityId = item?.id ?? ''
    this.city = item
      ? { name: item.name, color: item.color, population: item.population, radius: item.radius }
      : freshCity()
    if (item) this.cursors.cities = item.cell
    this.refresh()
  }
  refresh() {
    this.dispatchEvent(new Event('change'))
  }
  report(error: unknown) {
    this.message = error instanceof Error ? error.message : String(error)
    this.refresh()
  }
  run(action: () => void) {
    this.message = ''
    try {
      action()
    } catch (error) {
      this.report(error)
      return
    }
    this.refresh()
  }
  private readonly observe = () => {
    this.cancelOpen()
    const a = this.project.state
    this.stroke = this.preview = this.motion = undefined
    const old = this.previous
    this.previous = a
    if (a.cells !== old.cells) {
      this.anchor = undefined
      for (const key of Object.keys(this.cursors) as Tool[])
        if (!a.cells[this.cursors[key]]) this.cursors[key] = 0
      const { kind, seed, columns, rows } = a
      if (kind !== old.kind || seed !== old.seed || columns !== old.columns || rows !== old.rows)
        Object.assign(this.recipe, { kind, seed, columns, rows })
    }
    if (!this.moving) this.mover = a.units[0]?.id ?? ''
    else if (this.moving !== old.units.find(unit => unit.id === this.mover))
      this.cursors.move = this.moving.cell
    if (this.unitId && a.units.find(u => u.id === this.unitId) !== old.units.find(u => u.id === this.unitId))
      this.chooseUnit(this.unitId)
    if (
      this.cityId &&
      a.cities.find(c => c.id === this.cityId) !== old.cities.find(c => c.id === this.cityId)
    )
      this.chooseCity(this.cityId)
    this.refresh()
  }
  saveUnit() {
    const id = this.project.unit({ ...this.unit, cell: this.cursors.units }, this.unitId || undefined)
    this.chooseUnit(id)
    this.mover = id
    this.message = this.unit.name + ' placed'
  }
  saveCity() {
    this.chooseCity(this.project.city({ ...this.city, cell: this.cursors.cities }, this.cityId || undefined))
    this.message = this.city.name + ' placed'
  }
  move(id: string, to: number) {
    this.project.move(id, to)
    this.mover = id
    this.cursors.move = to
    this.replay(id)
  }
  replay(id: string) {
    const item = this.project.state.units.find(u => u.id === id)
    if (!item || item.route.length < 2) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.motion = undefined
      this.refresh()
      return
    }
    this.motion = {
      id,
      start: performance.now(),
      duration: Math.max(420, Math.min(20000, (1000 * (item.route.length - 1)) / item.speed)),
    }
    this.refresh()
  }
  display(tool?: Tool, now = performance.now()): EditorDisplay {
    const opts: EditorDisplay = { grid: this.grid, labels: this.labels }
    if (tool) opts.selected = this.cursors[tool]
    if (this.motion) {
      const { id, start, duration } = this.motion
      const progress = Math.max(0, (now - start) / duration)
      if (progress >= 1) this.motion = undefined
      else opts.motion = { id, progress }
    }
    if (tool === 'move' && !opts.motion) {
      const plan = this.plannedMove
      if (plan) opts.preview = { id: plan.id, route: plan.route }
    }
    return opts
  }
  private extendStroke(cells: number[]) {
    const a = this.project.state
    const pending = this.stroke
    if (!pending) return
    for (const index of cells) {
      const col = index % a.columns
      for (let y = -this.radius; y <= this.radius; y++)
        for (let x = -this.radius; x <= this.radius; x++) {
          if (x * x + y * y > (this.radius + 0.25) ** 2 || col + x < 0 || col + x >= a.columns) continue
          const at = index + y * a.columns + x
          if (a.cells[at]) pending.add(at)
        }
    }
    const key = this.layer
    this.preview = {
      ...a,
      cells: a.cells.map((cell, i) => (pending.has(i) ? { ...cell, [key]: this.brush[key] } : cell)),
    }
  }
  touch(tool: Tool, { phase, cells }: TouchMap) {
    if (phase === 'cancel') {
      if (tool !== 'terrain') return
      this.preview = this.stroke = undefined
      this.refresh()
      return
    }
    this.run(() => {
      const last = cells.at(-1)
      if (last !== undefined) this.cursors[tool] = last
      if (tool !== 'terrain') return
      if (phase === 'start') {
        this.cancelOpen()
        this.stroke = new Set()
      }
      this.extendStroke(cells)
      if (phase === 'finish' && this.stroke) {
        const addresses = [...this.stroke]
        this.preview = this.stroke = undefined
        this.project.paint(addresses, { [this.layer]: this.brush[this.layer] })
      }
    })
  }
  paintCursor() {
    const index = this.cursors.terrain
    this.touch('terrain', { phase: 'start', cells: [index] })
    this.touch('terrain', { phase: 'finish', cells: [index] })
  }
  point(tool: Tool, column: number, row: number) {
    const { columns, rows } = this.atlas
    if (
      !Number.isInteger(column) ||
      !Number.isInteger(row) ||
      column < 0 ||
      row < 0 ||
      column >= columns ||
      row >= rows
    )
      return
    this.cursors[tool] = row * columns + column
    this.message = ''
    this.refresh()
  }
  key(tool: Tool, e: KeyboardEvent) {
    const index = this.cursors[tool]
    const x = index % this.atlas.columns,
      y = Math.floor(index / this.atlas.columns)
    switch (e.key) {
      case 'ArrowRight':
        this.point(tool, x + 1, y)
        break
      case 'ArrowLeft':
        this.point(tool, x - 1, y)
        break
      case 'ArrowUp':
        this.point(tool, x, y - 1)
        break
      case 'ArrowDown':
        this.point(tool, x, y + 1)
        break
      case 'Enter':
      case ' ':
        if (tool !== 'terrain') return
        this.paintCursor()
        break
      default:
        return
    }
    e.preventDefault()
  }
}

export async function mapImage(
  atlas: Atlas,
  width = 2048,
  height = 1360,
  display: MapDisplay = { grid: true, labels: true },
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paintMap(canvas.getContext('2d')!, atlas, { width, height, ...display })
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Could not export this map')))),
  )
}
function download(name: string, file: Blob) {
  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.download = name
  anchor.href = url
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

function toggle(label: string, checked: boolean, off: string, on: string, apply: (n: boolean) => void) {
  return html`<slide-switch .label=${label} .checked=${checked} off=${off} on=${on}
    @switch-change=${(e: CustomEvent<boolean>) => apply(e.detail)}></slide-switch>`
}

function precision(s: MapSession, tool: Tool) {
  const a = s.atlas
  const index = s.cursors[tool]
  const { columns, rows } = a
  const x = index % columns,
    y = Math.floor(index / columns)
  const address = cellAddress(a, index)
  const board = a.kind === 'board'
  const directions = [
    ['left', -1, 0],
    ['right', 1, 0],
    ['up', 0, -1],
    ['down', 0, 1],
  ] as const
  return html`<div class="position" aria-label="Exact position">
    ${
      board
        ? html`<label>File${selectField(
            { label: 'File' },
            Array.from(
              { length: columns },
              (_, col) =>
                html`<option value=${col} .selected=${x === col}>${cellAddress(a, col).column}</option>`,
            ),
            (_, col) => s.point(tool, col, y),
          )}</label>`
        : numberField('Column', x + 1, 1, columns, 'Space from the left', n => s.point(tool, n - 1, y), true)
    }
    ${numberField(board ? 'Rank' : 'Row', address.row, 1, rows, board ? 'Count from the bottom' : 'Count from the top', n => s.point(tool, x, board ? rows - n : n - 1), true)}
    <div class="nudges">${directions.map(
      ([direction, dx, dy]) => html`<button
      ?disabled=${x + dx < 0 || y + dy < 0 || x + dx >= columns || y + dy >= rows}
      aria-label=${'Nudge ' + direction} @click=${() => s.point(tool, x + dx, y + dy)}>${icon(direction, 16)}</button>`,
    )}</div>
  </div>`
}

function sheet(s: MapSession, tool: Tool, hint: string) {
  const { cells, units, cities, kind } = s.atlas
  const at = s.cursors[tool],
    cell = cells[at]!
  const here = [...cities, ...units].filter(p => p.cell === at)
  return html`<div class="sheet">
    <map-surface editable data-tool=${tool} label=${hint}
      @keydown=${(e: KeyboardEvent) => s.key(tool, e)}
      @map-touch=${(e: CustomEvent<TouchMap>) => s.touch(tool, e.detail)}></map-surface>
    <div class="readout"><b>${cellAddress(s.atlas, at).label}</b> ${kind === 'stars' ? starNames[cell.terrain] : cell.terrain} · ${Math.round(cell.elevation * 100)}% · Region ${cell.region}
    ${tool === 'terrain' ? html`<button @click=${() => s.paintCursor()}>Paint</button>` : nothing}</div>
    ${precision(s, tool)}
    ${tool === 'terrain' ? nothing : html`<div class="occupants" aria-label="Occupants">${here.length ? here.map(item => html`<span><i style=${'background:' + item.color}></i>${item.name} · ${item.id}</span>`) : 'Unoccupied'}</div>`}
    <p>${hint}</p></div>`
}
function choose(
  atlas: Atlas,
  label: string,
  items: readonly (City | Unit)[],
  id: string,
  placeholder: string,
  apply: (id: string) => void,
) {
  const counts = new Map<string, number>()
  for (const item of items) counts.set(item.name, (counts.get(item.name) ?? 0) + 1)
  function caption(item: City | Unit) {
    if (counts.get(item.name) === 1) return item.name
    const symbol = 'symbol' in item ? (names[item.symbol] ?? item.symbol) : 'City'
    return [item.name, symbol, cellAddress(atlas, item.cell).label, item.id].join(' · ')
  }
  const options = html`
    ${placeholder ? html`<option value="" .selected=${!id}>${placeholder}</option>` : nothing}
    ${items.map(i => html`<option value=${i.id} .selected=${id === i.id}>${caption(i)}</option>`)}`
  return html`<label>${label}${selectField({ label }, options, apply)}</label>`
}

// Draft changes do not emit project events. Render the committed number so
// numberField can compare the next input with the latest value.
function draftNumber<K extends string>(
  s: MapSession,
  label: string,
  draft: Record<NoInfer<K>, number>,
  key: K,
  min: number,
  max: number,
  hint: string,
  integer = false,
) {
  return numberField(
    label,
    draft[key],
    min,
    max,
    hint,
    n => {
      draft[key] = n
      s.refresh()
    },
    integer,
  )
}

function charts(s: MapSession) {
  const r = s.recipe
  return html`<div class="charts">
    ${mapKinds.map(
      kind => html`<button class="chart" data-kind=${kind} aria-pressed=${kind === r.kind}
      @click=${() =>
        s.run(() => {
          const { columns, rows } = mapTypes[kind]
          Object.assign(r, { kind, columns, rows })
        })}>
      <canvas data-sample=${kind} width="162" height="92" aria-hidden="true"></canvas>
      <span>${mapTypes[kind].title}<small>${mapTypes[kind].detail}</small></span></button>`,
    )}
  </div>
  <div class="settings">
    ${draftNumber(s, 'Columns', r, 'columns', 6, 42, 'Spaces across', true)}
    ${draftNumber(s, 'Rows', r, 'rows', 6, 28, 'Spaces down', true)}
    ${draftNumber(s, 'Seed', r, 'seed', -2147483648, 4294967295, 'Recreate a landscape', true)}
    <button aria-label="Random seed" @click=${() =>
      s.run(() => {
        r.seed = Math.floor(Math.random() * 999999)
      })}>${icon('die', 20)}</button></div>
  <button class="primary" @click=${() => s.run(() => s.project.generate(r.kind, r.seed, r.columns, r.rows))}>Create map</button>
  <small>Replaces the whole map in one undoable step.</small>`
}

function land(s: MapSession) {
  const b = s.brush
  const layer = s.layer
  const { kind } = s.atlas
  const stars = kind === 'stars'
  const materials = kind === 'dungeon' ? dungeonMaterials : terrains
  const tabs = [
    ['terrain', stars ? 'Colour' : 'Terrain'],
    ['elevation', stars ? 'Light' : 'Relief'],
    ['region', 'Region'],
  ] as const
  return html`<div class="split">
    ${sheet(s, 'terrain', 'Draw on the map, or move with arrows and press Space to paint.')}
    <div class="stack">
    <div class="row">${tabs.map(
      ([key, title]) =>
        html`<button aria-pressed=${layer === key} @click=${() =>
          s.run(() => {
            s.layer = key
          })}>${title}</button>`,
    )}</div>
    ${
      layer === 'terrain'
        ? html`<div class="paints">${materials.map(
            id => html`<button aria-pressed=${id === b.terrain}
        @click=${() =>
          s.run(() => {
            b.terrain = id
          })}><i style=${'background:' + brushColor(kind, id)}></i>${stars ? starNames[id] : id}</button>`,
          )}</div>`
        : layer === 'region'
          ? html`${numberField(
              'Region',
              b.region,
              0,
              255,
              'Paint a district number',
              n =>
                s.run(() => {
                  b.region = n
                }),
              true,
            )}
      <p>Assign the same number to join cells into a district.</p>`
          : html`<div class="profile" style=${'--level:' + b.elevation * 100 + '%'}></div>
        ${dialField(
          stars ? 'Brightness %' : 'Height %',
          Math.round(b.elevation * 100),
          0,
          100,
          stars ? 'Set star brightness independently of colour' : 'Set elevation independently of terrain',
          v =>
            s.run(() => {
              b.elevation = v / 100
            }),
        )}`
    }
    ${dialField('Brush radius', s.radius, 0, 4, 'Zero paints one space', v =>
      s.run(() => {
        s.radius = v
      }),
    )}
    </div>
  </div>`
}

function designer(s: MapSession, unit: boolean) {
  const id = unit ? s.unitId : s.cityId
  const word = unit ? 'unit' : 'city'
  const piece = unit ? s.unit : s.city
  const select = (v: string) => (unit ? s.chooseUnit(v) : s.chooseCity(v))
  return html`<div class="split">${sheet(s, unit ? 'units' : 'cities', 'Select a space for this ' + word + '. Use the arrows for fine placement.')}
  <div class="stack">
    ${choose(s.atlas, unit ? 'Unit' : 'City', unit ? s.atlas.units : s.atlas.cities, id, '+ New ' + word, select)}
    <div class="row"><label class="fill">Name<input maxlength="80" .value=${piece.name}
      @input=${(e: Event) => {
        piece.name = (e.target as HTMLInputElement).value
      }}></label>
    <label>Colour<input type="color" .value=${piece.color} @input=${(e: Event) => {
      piece.color = (e.target as HTMLInputElement).value
    }}></label></div>
    ${
      unit
        ? html`<div class="tokens">${Object.entries(names).map(
            ([key, title], i) => html`<button title=${title}
        aria-label=${title} aria-pressed=${s.unit.symbol === key} @click=${() =>
          s.run(() => {
            s.unit.symbol = key
          })}>${['▲', '◆', '⚓', '♞'][i]}</button>`,
          )}</div>
      <div class="row">${draftNumber(s, 'Speed', s.unit, 'speed', 0.01, 1000, 'Spaces per second')}
        ${draftNumber(s, 'Strength', s.unit, 'strength', 0, 1000000, 'Design value')}</div>
      ${stacking(s)}`
        : html`
      ${draftNumber(s, 'Population', s.city, 'population', 0, 1000000000, 'Residents', true)}
      ${dialField(
        'Radius',
        s.city.radius,
        0,
        42,
        'Area around the city in spaces',
        v =>
          s.run(() => {
            s.city.radius = v
          }),
        0.5,
      )}`
    }
    <button class="primary" @click=${() => s.run(() => (unit ? s.saveUnit() : s.saveCity()))}>${id ? 'Update' : 'Place'} ${word}</button>
    ${
      id
        ? html`<div class="row">
      <button @click=${() =>
        s.run(() => {
          if (unit) s.unitId = ''
          else s.cityId = ''
        })}>Duplicate</button>
      <button @click=${() => s.run(() => s.project.remove(id))}>Remove</button></div>`
        : nothing
    }
  </div></div>`
}

function stacking(s: MapSession) {
  return toggle('Unit stacking', s.atlas.stacking, 'Single', 'Stacks', v =>
    s.run(() => s.project.stacking(v)),
  )
}
function movement(s: MapSession) {
  const unit = s.moving
  const plan = s.plannedMove
  return html`<div class="split">
    ${sheet(s, 'move', 'Select a destination, then send the unit. Walls block movement.')}
    <div class="stack">
      ${choose(s.atlas, 'Moving unit', s.atlas.units, s.mover, unit ? '' : 'No units on this map', id =>
        s.run(() => {
          s.mover = id
        }),
      )}
      ${stacking(s)}
      ${
        unit
          ? html`<div class="card"><strong>${unit.name}</strong>
        <p>${unit.speed} spaces/s · Strength ${unit.strength}</p>
        <p>${unit.route.length ? unit.route.length - 1 + ' steps on last route' : 'No recorded route'}</p></div>
      <button class="primary" ?disabled=${!plan || !!plan.reason}
        @click=${() => s.run(() => s.move(unit.id, s.cursors.move))}>Move unit</button>
      <small aria-live="polite">${plan ? plan.reason || ('Proposed route · ' + (plan.route.length - 1) + (plan.route.length === 2 ? ' step' : ' steps')) : nothing}</small>
      <button ?disabled=${!unit.route.length} @click=${() => s.run(() => s.replay(unit.id))}>${icon('replay', 18)} Replay route</button>
      `
          : html`<p>Place a unit before choosing its route.</p>`
      }
    </div></div>`
}

function routes(s: MapSession) {
  const selected = s.cursors.routes
  const anchor = s.anchor
  const same = anchor === selected
  const exists = anchor !== undefined && s.project.hasLink(anchor, selected)
  return html`<div class="split">
    ${sheet(s, 'routes', 'Select two endpoints to add or remove a connection.')}
    <div class="stack"><strong>${s.atlas.links.length} ${s.atlas.kind === 'stars' ? 'jump lanes' : 'roads'}</strong>
    <p>${anchor === undefined ? 'Choose the starting space.' : 'Starting at ' + cellAddress(s.atlas, anchor).label + '. Pick the other end.'}</p>
    <button class="primary" ?disabled=${same} @click=${() =>
      s.run(() => {
        if (anchor === undefined) s.anchor = selected
        else {
          s.project.link(anchor, selected)
          s.anchor = undefined
        }
      })}>${anchor === undefined ? 'Set start' : exists ? 'Remove link' : 'Add link'}</button>
    ${
      anchor !== undefined
        ? html`<button @click=${() =>
            s.run(() => {
              s.anchor = undefined
            })}>Cancel start</button>`
        : nothing
    }
    </div></div>`
}

function archive(s: MapSession) {
  const read = (e: Event) => {
    const input = e.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (file) return s.openFile(file)
  }
  const png = async () => {
    try {
      const a = s.project.state
      const width = 2400
      const height = Math.min(3000, Math.max(640, Math.round((width * a.rows) / a.columns)))
      download('MapSimulator.png', await mapImage(a, width, height, { grid: s.grid, labels: s.labels }))
    } catch (error) {
      s.report(error)
    }
  }
  return html`<div class="stack">
    <strong>${mapTypes[s.atlas.kind].title} · ${s.atlas.columns} × ${s.atlas.rows}</strong>
    <p>${s.atlas.units.length} units · ${s.atlas.cities.length} cities · ${s.atlas.links.length} links</p>
    <button class="primary" @click=${() => download('MapSimulator.json', new Blob([s.project.save()], { type: 'application/json' }))}>Save map</button>
    <label>Open a saved map<input type="file" accept="application/json,.json" @change=${read}></label>
    <button @click=${png}>${icon('share', 18)} Export PNG</button>
    <small>Save a JSON file to keep editing after closing this page.</small></div>`
}

export function mapApps(s: MapSession): DesktopApp[] {
  const apps: DesktopApp[] = [
    {
      id: 'atlas',
      title: 'Atlas',
      icon: 'gallery',
      description: 'Map types, size and seed',
      width: 432,
      view: () => charts(s),
    },
    {
      id: 'terrain',
      title: 'Landform',
      icon: 'layers',
      description: 'Terrain, elevation and regions',
      width: 820,
      view: () => land(s),
      closed: () => s.touch('terrain', { phase: 'cancel', cells: [] }),
    },
    {
      id: 'cities',
      title: 'City Designer',
      icon: 'pin',
      description: 'Settlements and influence',
      width: 810,
      view: () => designer(s, false),
    },
    {
      id: 'units',
      title: 'Unit Designer',
      icon: 'die',
      description: 'Pieces, ranks and stacking',
      width: 810,
      view: () => designer(s, true),
    },
    {
      id: 'move',
      title: 'Movement',
      icon: 'replay',
      description: 'Move units and replay paths',
      width: 810,
      view: () => movement(s),
    },
    {
      id: 'routes',
      title: 'Connections',
      icon: 'link',
      description: 'Roads and star lanes',
      width: 790,
      view: () => routes(s),
    },
    {
      id: 'view',
      title: 'Projection',
      icon: 'scene',
      description: 'Grid and labels',
      width: 328,
      view: () => html`<div class="stack">
      ${toggle('Show grid', s.grid, 'Clean', 'Grid', v =>
        s.run(() => {
          s.grid = v
        }),
      )}
      ${toggle('Show labels', s.labels, 'Marks', 'Labels', v =>
        s.run(() => {
          s.labels = v
        }),
      )}
      <p>These layers also appear in exported pictures.</p></div>`,
    },
    {
      id: 'archive',
      title: 'Map Files',
      icon: 'share',
      description: 'Save, open and export PNG',
      width: 350,
      view: () => archive(s),
      closed: () => s.cancelOpen(),
    },
  ]
  return apps.map(app => ({
    ...app,
    view: () => html`<section class="instrument" data-panel=${app.id}>${app.view()}
    ${s.message ? html`<div class="message" role="status">${s.message}</div>` : nothing}</section>`,
  }))
}
