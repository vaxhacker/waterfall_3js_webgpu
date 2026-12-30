import { html, LitElement, nothing } from 'lit'
import { selectField, toggleButton, rangeInput } from '@waterfallsim/sdk/controls'
import type { WaterfallScriptHost } from '@waterfallsim/sdk/script'
import { calculatorAutomation } from '@calculatorsimulator/sdk/automation'
import { DocumentHistory } from '@waterfallsim/sdk/history'
import { type DotMatrix, defineDotMatrix, type MatrixButton } from '@waterfallsim/sdk/dot-matrix'
import { matrixControls } from '@waterfallsim/sdk/dot-matrix/controls'
import { DotFrame } from '@waterfallsim/sdk/dot-matrix/frame'
import { defineKeys, type CalculatorKeys, type CalculatorKey } from '@calculatorsimulator/sdk/keys'
import { compile, format, operations, type Operation } from '@calculatorsimulator/sdk/math'
import {
  analyze,
  table,
  scatterPlot,
  windows,
  windowBounds,
  type WindowName,
} from '@calculatorsimulator/sdk/graph'
import { CalculationTape, registers } from '@calculatorsimulator/sdk/home'
import type { Value } from '@waterfallsim/sdk/script/runtime'
import { runScript, samples, reference, type Session } from '@calculatorsimulator/sdk/script'
import {
  modes,
  curve,
  domain,
  initial,
  presets,
  series,
  validateDisplay,
  zoom,
  validateBounds,
  variable,
  maxRows,
  nameOf,
  validateInterval,
  readWorkspace,
  scriptLimit,
  type Workspace,
  colors,
  defaults,
  strokes,
  tau,
  type Bounds,
  type Display,
  type Curve,
  type Mode,
  type Graph,
} from '@calculatorsimulator/sdk/model'
import { draw, light, palette } from '@calculatorsimulator/sdk/plot'
import { matrix, statistics } from '@calculatorsimulator/sdk/tools'
import { icon, type Icon } from '@calculatorsimulator/sdk/icons'
import { styles } from '@calculatorsimulator/sdk/style'

type Position = Pick<Session, 'phase' | 'cursor'>
interface Sheet extends Omit<Session, keyof Position> {
  position?: { before: Position; after: Position }
}
export type Panel =
  | 'graph'
  | 'home'
  | 'window'
  | 'zoom'
  | 'mode'
  | 'display'
  | 'table'
  | 'script'
  | 'calc'
  | 'style'
  | 'math'
  | 'matrix'
  | 'stat'
  | 'vars'
  | 'draw'
const titles: Record<Panel, string> = {
  graph: 'Graph',
  home: 'Home · Calculate',
  window: 'Window',
  zoom: 'Zoom',
  mode: 'Mode',
  display: 'Display',
  table: 'Table',
  script: 'WaterfallScript',
  calc: 'Calculate on graph',
  style: 'Curve style',
  math: 'Math',
  matrix: 'Matrix',
  stat: 'Statistics',
  vars: 'Memory',
  draw: 'Draw points',
}
const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e))
const value = (e: Event) => (e.currentTarget as HTMLInputElement).value
const glyph = (id: Icon, label: string, action: () => void, disabled = false) =>
  html`<button title=${label} aria-label=${label} ?disabled=${disabled} @click=${action}>${icon(id)}</button>`

export class CalculatorSimulator extends LitElement implements WaterfallScriptHost {
  static override styles = styles
  private history = new DocumentHistory<Sheet>({ graph: initial, points: [], display: defaults })
  private get g() {
    return this.history.value.graph
  }
  private rows = series(initial)
  private active = 0
  private horizontal = false
  private panel: Panel = 'graph'
  private get display() {
    return this.history.value.display
  }
  private phase = 0
  private cursor = 1.5
  private tracing = true
  private playing = false
  private expanded = false
  private off = false
  private entry = ''
  private target: 'formula' | 'entry' = 'entry'
  private replace = false
  private readonly tape = new CalculationTape()
  private get ans() {
    return this.tape.ans
  }
  private get graphState() {
    return { graph: this.g, phase: this.phase, ans: this.ans, cursor: this.cursor }
  }
  private error = ''
  private output = ''
  private example: string = 'Wave bank'
  private script = samples['Wave bank']
  private operation: Operation = 'Zero'
  private low = -3
  private high = 3
  private guess = 1.5
  private second = 1
  private tableStart = 0
  private step = 1
  private list1 = '1, 2, 3, 4, 5'
  private list2 = '2, 5, 6, 8, 11'
  private cells = '2 1\n5 3'
  private picture = ''
  private documentRead = 0
  private pictureRead = 0
  private previewSurface = new DotFrame(1, 1)
  private preview = 'Graph'
  private size = { w: 660, h: 400 }
  private observer?: ResizeObserver
  private animation = 0
  private last = 0
  private drag: { id: number; x: number; y: number; bounds: Bounds; pan: boolean } | undefined
  private surface = new DotFrame(2, 2)
  private remembered: Bounds | undefined
  private homeBounds: Bounds = initial.bounds
  private get selected() {
    return this.g.curves[this.active]!
  }
  private get row() {
    return this.rows[this.active]!
  }

  private catalog: ReturnType<typeof calculatorAutomation> | undefined
  /** Local clients share this instance. Only the standalone launcher offers page-wide tools. */
  get automation() {
    if (!this.isConnected) throw Error('Connect to a mounted calculator.')
    this.catalog ??= calculatorAutomation(this)
    return this.catalog
  }
  get waterfallScript() {
    return this.automation.waterfallScript
  }
  override connectedCallback() {
    super.connectedCallback()
    this.addEventListener('keydown', this.keyboard)
    void this.updateComplete.then(() => {
      if (!this.isConnected) return
      this.observer?.disconnect()
      this.observer = new ResizeObserver(entries => {
        const box = entries[0]!.contentRect
        this.size = { w: box.width, h: box.height }
        this.requestUpdate()
      })
      this.observer.observe(this.renderRoot.querySelector('.stage')!)
      this.scheduleFrame()
    })
  }
  override disconnectedCallback() {
    this.documentRead++
    this.pictureRead++
    this.drag = undefined
    this.history.commit()
    this.catalog?.close()
    this.catalog = undefined
    this.observer?.disconnect()
    this.removeEventListener('keydown', this.keyboard)
    cancelAnimationFrame(this.animation)
    this.animation = 0
    super.disconnectedCallback()
  }
  private scheduleFrame() {
    if (
      this.animation ||
      !this.isConnected ||
      this.off ||
      (!this.playing && !(this.panel === 'display' && this.preview !== 'Graph'))
    )
      return
    this.animation = requestAnimationFrame(now => {
      this.animation = 0
      if (now - this.last >= 40) {
        if (this.playing) this.phase = (this.phase + Math.min(0.1, (now - this.last) / 1000)) % tau
        this.last = now
        this.requestUpdate()
      }
      this.scheduleFrame()
    })
  }
  private refresh(position?: Position) {
    if (position) {
      this.phase = position.phase
      this.cursor = position.cursor
    }
    this.active = Math.min(this.active, this.g.curves.length - 1)
    this.rows = series(this.g, this.ans)
    this.error = this.output = ''
    this.requestUpdate()
    this.dispatchEvent(new CustomEvent('calculator-change', { bubbles: true, composed: true }))
  }
  private edit(graph: Graph, group?: string, points = this.history.value.points, display = this.display) {
    this.history.edit({ graph, points, display }, group)
    this.refresh()
  }
  private get session(): Session {
    const { graph, points, display } = this.history.value
    return { graph, points, display, phase: this.phase, cursor: this.cursor }
  }
  // Playback and direct tracing stay live. A script or load that moves them
  // records the actual position on both sides of that one edit.
  private applySession({ graph, points, display, phase, cursor }: Session) {
    const before = { phase: this.phase, cursor: this.cursor }
    const after = { phase, cursor }
    const moved = phase !== before.phase || cursor !== before.cursor
    if (moved || JSON.stringify({ graph, points, display, phase, cursor }) !== JSON.stringify(this.session)) {
      const sheet: Sheet = { graph, points, display }
      if (moved) sheet.position = { before, after }
      this.history.edit(sheet)
    }
    this.refresh(after)
  }
  private change(change: Partial<Curve>, i = this.active, group?: string) {
    this.edit(
      { ...this.g, curves: this.g.curves.map((row, j) => (j === i ? { ...row, ...change } : row)) },
      group,
    )
  }
  get canUndo() {
    return this.history.canUndo
  }
  get canRedo() {
    return this.history.canRedo
  }
  undo() {
    if (!this.canUndo) return
    const position = this.history.value.position?.before
    this.history.undo()
    this.refresh(position)
  }
  redo() {
    if (!this.canRedo) return
    this.history.redo()
    this.refresh(this.history.value.position?.after)
  }
  get view() {
    return this.panel
  }
  show(panel: Panel) {
    if (!Object.hasOwn(titles, panel)) throw RangeError('Unknown panel.')
    this.history.commit()
    this.error = this.output = ''
    this.panel = panel
    if (panel !== 'graph') this.playing = false
    if (panel === 'display') this.scheduleFrame()
    if (panel === 'calc') {
      const [lo, hi] = domain(this.g)
      this.low = lo
      this.high = hi
      this.guess = this.cursor
      this.second = this.active === 0 ? 1 : 0
      if (this.g.mode !== 'Function') this.operation = 'Value'
    }
    if (panel === 'home') this.target = 'entry'
    this.requestUpdate()
    void this.updateComplete.then(() => {
      const node = this.renderRoot.querySelector<HTMLElement>(
        panel === 'home' ? '#entry' : panel === 'graph' ? '.stage' : '.overlay .cap button',
      )
      node?.focus({ preventScroll: true })
      if (panel === 'home') {
        if (this.replace && node instanceof HTMLInputElement) node.select()
        node?.scrollIntoView({ block: 'nearest' })
      }
    })
  }
  loadPreset(name: string) {
    const g = presets.get(name)
    if (!g) throw RangeError('Unknown graph preset.')
    this.load(g)
  }
  private load(g: Graph) {
    this.documentRead++
    this.modeGraphs.set(this.g.mode, this.g)
    this.homeBounds = g.bounds
    this.active = 0
    this.horizontal = false
    this.target = 'entry'
    this.playing = false
    this.step = g.mode === 'Polar' || g.mode === 'Parametric' ? 0.2 : 1
    this.tableStart = 0
    this.applySession({
      graph: g,
      points: [],
      display: this.display,
      phase: 0,
      cursor: g.mode === 'Function' ? 1.5 : 0,
    })
    this.show('graph')
  }

  /** Public, instance-local bridge. No document keyboard hooks or desktop dependencies. */
  run(source: string, report?: (value: Value) => void) {
    const { state, output, changed, result } = runScript(this.session, source, this.ans)
    report?.(result)
    if (!changed) return output
    this.active = 0
    this.homeBounds = state.graph.bounds
    this.applySession(state)
    this.tracing = true
    return output
  }
  get snapshot(): Workspace {
    return structuredClone({
      version: 1,
      ...this.session,
      ans: this.ans,
      script: this.script,
    })
  }
  restore(data: unknown) {
    const w = readWorkspace(data)
    this.documentRead++
    this.pictureRead++
    this.picture = ''
    this.tape.ans = w.ans
    this.script = w.script
    this.homeBounds = w.graph.bounds
    this.active = 0
    this.target = 'entry'
    this.applySession(w)
    this.show('graph')
  }
  private save() {
    if (this.script.length > scriptLimit) {
      this.error = 'Shorten the script to ' + scriptLimit + ' characters before saving.'
      this.requestUpdate()
      return
    }
    const file = new Blob([JSON.stringify(this.snapshot, null, 2)], { type: 'application/json' })
    this.download(file, 'CalculatorSimulator.json')
  }
  private download(file: Blob, filename: string) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = filename
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  /** Export the graph independently of the currently selected panel. */
  async toPNG() {
    if (!this.isConnected) throw Error('Mount the calculator before exporting.')
    await this.updateComplete
    const panel = this.renderRoot.querySelector<DotMatrix>('.main')!
    this.paintGraph(panel)
    return panel.toPNG()
  }
  private async capture() {
    try {
      this.download(await this.toPNG(), 'CalculatorSimulator.png')
    } catch (e) {
      this.error = errorText(e)
      this.requestUpdate()
    }
  }
  private async read(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    input.value = ''
    const request = ++this.documentRead
    try {
      if (file.size > 500000) throw Error('Choose a calculator file under 500 KB.')
      const source = await file.text()
      if (request === this.documentRead) this.restore(JSON.parse(source))
    } catch (err) {
      if (request !== this.documentRead) return
      this.error = 'Cannot open. ' + errorText(err)
      this.requestUpdate()
    }
  }
  private attempt(fn: () => void) {
    this.error = ''
    try {
      fn()
    } catch (e) {
      this.error = errorText(e)
    }
    this.requestUpdate()
  }
  setWindow(bounds: Bounds, group?: string) {
    this.edit({ ...this.g, bounds: validateBounds([...bounds]) }, group)
  }
  private bounds(bounds: Bounds) {
    this.attempt(() => {
      this.setWindow(bounds)
      this.show('graph')
    })
  }
  trace(u: number, row = this.active + 1) {
    if (!Number.isFinite(u) || !Number.isInteger(row) || row < 1 || row > this.rows.length)
      throw RangeError('Invalid trace position.')
    this.active = row - 1
    this.tracing = true
    this.cursor = this.g.mode === 'Sequence' ? Math.round(u) : u
    this.output = ''
    this.requestUpdate()
    return this.row.point(this.cursor, this.phase)
  }
  get isPlaying() {
    return this.playing
  }
  setPlaying(play: boolean) {
    if (play && this.off) throw Error('Power on the calculator first.')
    if (play && this.panel !== 'graph') this.show('graph')
    this.playing = play
    this.scheduleFrame()
    this.requestUpdate()
  }
  seek(radians: number) {
    if (!Number.isFinite(radians)) throw RangeError('Expected a finite angle.')
    this.phase = radians >= 0 && radians <= tau ? radians : ((radians % tau) + tau) % tau
    this.requestUpdate()
  }
  /** Send a physical key, including second-function and alpha modifiers. */
  async press(key: CalculatorKey) {
    if (!this.isConnected) throw Error('Mount the calculator before pressing keys.')
    await this.updateComplete
    this.renderRoot.querySelector<CalculatorKeys>('calculator-keys')!.press(key)
    await this.updateComplete
  }
  private pointer(e: PointerEvent, start = false) {
    const target = e.currentTarget as DotMatrix
    if (e.composedPath().some(n => n instanceof HTMLButtonElement)) return
    if (start) {
      if (!e.isPrimary || this.drag) return
      this.drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        bounds: this.g.bounds,
        pan: !this.tracing || e.shiftKey,
      }
      target.setPointerCapture(e.pointerId)
      this.renderRoot.querySelector<HTMLElement>('.stage')!.focus({ preventScroll: true })
    }
    if (this.drag?.id !== e.pointerId || !target.hasPointerCapture(e.pointerId)) return
    const box = target.getBoundingClientRect()
    const {
      x,
      y,
      bounds: [l, r, b, t],
      pan,
    } = this.drag
    if (pan) {
      const dx = ((e.clientX - x) * (r - l)) / box.width,
        dy = ((e.clientY - y) * (t - b)) / box.height
      this.attempt(() => this.setWindow([l - dx, r - dx, b + dy, t + dy], 'drag'))
    } else {
      const u = (e.clientX - box.left) / box.width
      if (this.g.mode === 'Function' || this.g.mode === 'Sequence') this.trace(l + u * (r - l))
      else {
        const [a, z] = domain(this.g)
        let best = Infinity,
          chosen = a
        for (let i = 0; i <= 800; i++) {
          const arg = a + ((z - a) * i) / 800
          const point = this.row.point(arg, this.phase)
          const distance = Math.hypot(
            (point.x - l) / (r - l) - u,
            (t - point.y) / (t - b) - (e.clientY - box.top) / box.height,
          )
          if (distance < best) {
            best = distance
            chosen = arg
          }
        }
        this.trace(chosen)
      }
    }
  }
  private move(key: string) {
    if (key === 'up' || key === 'down') {
      const n = this.rows.length
      for (let i = 1; i <= n; i++) {
        const next = (this.active + (key === 'up' ? -i : i) + n) % n
        if (this.rows[next]!.curve.enabled) {
          this.active = next
          break
        }
      }
    } else {
      const [a, b] = domain(this.g)
      const delta = this.g.mode === 'Sequence' ? 1 : (b - a) / Math.max(1, this.surface.width - 1)
      this.trace(this.cursor + (key === 'left' ? -delta : delta))
    }
    this.requestUpdate()
  }
  private keyboard = (e: KeyboardEvent) => {
    const node = e.composedPath()[0]
    if (this.off) return
    if (e.key === 'Escape') {
      if (this.panel === 'graph') this.expanded = false
      this.show('graph')
      return
    }
    if (
      node instanceof HTMLInputElement ||
      node instanceof HTMLTextAreaElement ||
      node instanceof HTMLSelectElement
    )
      return
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) this.redo()
        else this.undo()
      }
      return
    }
    if (e.key.startsWith('Arrow') && this.panel === 'graph') {
      this.move(e.key.slice(5).toLowerCase())
      e.preventDefault()
    } else if (e.key === 'Enter' && node instanceof HTMLButtonElement) return
    else if (/^[0-9.+*/^()=-]$/.test(e.key) || e.key === 'Backspace' || e.key === 'Enter') {
      e.preventDefault()
      this.key(e.key === 'Backspace' ? 'del' : e.key === 'Enter' || e.key === '=' ? 'enter' : e.key)
    }
  }
  private focusRow(i: number, horizontal = false, select = false) {
    this.active = i
    this.horizontal = horizontal
    this.target = 'formula'
    this.requestUpdate()
    void this.updateComplete.then(() => {
      const input = this.renderRoot.querySelector<HTMLInputElement>('#' + (horizontal ? 'x' : 'y') + i)
      input?.focus({ preventScroll: true })
      input?.scrollIntoView({ block: 'nearest' })
      if (select) input?.select()
    })
  }
  private paste(text: string) {
    const formula = this.target === 'formula' && this.panel === 'graph'
    const axis = this.horizontal && this.g.mode === 'Parametric' ? 'horizontal' : 'text'
    const old = formula ? this.selected[axis] : this.entry
    const el = this.renderRoot.querySelector<HTMLInputElement>(
      formula ? '#' + (axis === 'text' ? 'y' : 'x') + this.active : '#entry',
    )
    const cut = text === 'del'
    let a = el?.selectionStart ?? old.length,
      b = el?.selectionEnd ?? old.length
    if (cut && a === b) a = Math.max(0, a - 1)
    if (text === 'clear' || (!formula && this.replace)) {
      a = 0
      b = old.length
    }
    if (!formula && this.replace && ['+', '-', '−', '×', '÷', '/', '*', '^', '^2', '^(-1)'].includes(text))
      text = 'Ans' + text
    this.replace = false
    const insert = cut || text === 'clear' ? '' : text
    const next = old.slice(0, a) + insert + old.slice(b)
    if (next.length > 320) return
    if (formula) this.change({ [axis]: next }, this.active, 'input-' + this.active + axis)
    else {
      this.entry = next
      if (this.panel !== 'home') this.show('home')
    }
    this.error = ''
    this.requestUpdate()
    void this.updateComplete.then(() => {
      const field = el ?? this.renderRoot.querySelector<HTMLInputElement>('#entry')
      field?.focus({ preventScroll: true })
      field?.setSelectionRange(a + insert.length, a + insert.length)
    })
  }
  get calculations() {
    return this.tape.history
  }
  store(name: string, amount = this.ans) {
    this.tape.store(name, amount)
    this.requestUpdate()
  }
  recall(name: string) {
    return this.tape.recall(name)
  }
  /** Calculate without recording, or submit to update Ans and the tape. */
  evaluate(expression: string) {
    return this.tape.evaluate(expression, { degrees: this.g.degrees, cursor: this.cursor, phase: this.phase })
  }
  submit(expression: string) {
    const result = this.tape.submit(expression, {
      degrees: this.g.degrees,
      cursor: this.cursor,
      phase: this.phase,
    })
    this.entry = format(result, 12)
    this.replace = true
    this.refresh()
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLInputElement>('#entry')?.select())
    return result
  }
  private compute() {
    this.attempt(() => {
      this.submit(this.replace || !this.entry ? this.tape.lastExpression : this.entry)
    })
  }
  private key(k: string) {
    if (k === 'on' || k === 'off') {
      if (k === 'on' && !this.off) {
        this.show('home')
        return
      }
      this.off = k === 'off'
      this.playing = false
      this.requestUpdate()
      return
    }
    if (this.off) return
    const pages: Record<string, Panel> = {
      mode: 'mode',
      window: 'window',
      zoom: 'zoom',
      graph: 'graph',
      quit: 'graph',
      format: 'display',
      table: 'table',
      tblset: 'table',
      calc: 'calc',
      math: 'math',
      stat: 'stat',
      'stat plot': 'stat',
      matrix: 'matrix',
      prgm: 'script',
      script: 'script',
      vars: 'vars',
      store: 'vars',
      recall: 'vars',
      'sto→': 'vars',
      home: 'home',
      draw: 'draw',
    }
    if (Object.hasOwn(pages, k)) {
      if (k === 'graph' || k === 'quit') this.target = 'entry'
      this.show(pages[k]!)
      return
    }
    if (k === 'Y=') {
      this.show('graph')
      this.focusRow(this.active, false, true)
      return
    }
    if (k === 'trace') {
      this.tracing = true
      this.show('graph')
      this.target = 'entry'
      return
    }
    if (['left', 'right', 'up', 'down'].includes(k)) {
      const editor = this.renderRoot.querySelector<HTMLInputElement>('input:focus')
      if (editor && editor.selectionStart !== null && (k === 'left' || k === 'right')) {
        const at = Math.max(0, editor.selectionStart + (k === 'left' ? -1 : 1))
        editor.setSelectionRange(at, at)
      } else if (this.panel === 'table') {
        this.tableWindow(this.tableStart + (k === 'left' || k === 'up' ? -1 : 1) * this.step, this.step)
      } else if (this.panel === 'graph') this.move(k)
      return
    }
    if (k === 'enter') {
      if (this.panel === 'home') {
        this.compute()
        return
      }
      if (this.panel !== 'graph') {
        this.renderRoot.querySelector<HTMLButtonElement>('.panel button.primary')?.click()
        return
      }
      this.target = 'entry'
      this.show('graph')
      return
    }
    if (k === 'entry') {
      this.entry = this.tape.lastExpression
      this.replace = false
      this.show('home')
      return
    }
    if (k === 'ins') {
      const el = this.renderRoot.querySelector<HTMLInputElement>('input:focus')
      if (el) el.setSelectionRange(el.selectionStart, el.selectionStart)
      return
    }
    const map: Record<string, string> = {
      X: variable(this.g.mode),
      'x⁻¹': '^(-1)',
      'x²': '^2',
      'x³': '^3',
      '(−)': '−',
      'sin⁻¹': 'asin(',
      'cos⁻¹': 'acos(',
      'tan⁻¹': 'atan(',
      '10ˣ': '10^(',
      eˣ: 'e^(',
      '√': 'sqrt(',
      EE: 'E',
      nCr: ' nCr ',
      nPr: ' nPr ',
      ans: 'Ans',
      '{': '(',
      '}': ')',
    }
    const text =
      map[k] ??
      ([
        'sin',
        'cos',
        'tan',
        'log',
        'ln',
        'abs',
        'min',
        'max',
        'mod',
        'round',
        'int',
        'iPart',
        'fPart',
      ].includes(k)
        ? k + '('
        : k)
    const input = this.renderRoot.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      '.panel input:focus,.panel textarea:focus',
    )
    if (input && this.panel !== 'home' && input.selectionStart !== null) {
      const start = input.selectionStart,
        end = input.selectionEnd ?? start
      if (k === 'clear') input.value = ''
      else
        input.setRangeText(
          k === 'del' ? '' : text,
          k === 'del' && start === end ? Math.max(0, start - 1) : start,
          end,
          'end',
        )
      input.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    this.paste(text)
  }
  private options<T extends string>(
    label: string,
    items: readonly T[],
    selected: T,
    change: (item: T) => void,
  ) {
    const choices = items.map(v => html`<option .selected=${selected === v}>${v}</option>`)
    return html`<label>${label}${selectField({ label }, choices, (_, i) => change(items[i]!))}</label>`
  }
  setDisplay(part: Partial<Display>) {
    const next = validateDisplay({ ...this.display, ...structuredClone(part) })
    if (part.background) {
      this.pictureRead++
      this.picture = ''
    }
    this.edit(this.g, 'display-' + Object.keys(part)[0], this.history.value.points, next)
  }
  async setBackground(image?: Blob) {
    const request = ++this.pictureRead
    if (!image) {
      this.picture = ''
      this.requestUpdate()
      return
    }
    if (image.size > 8_000_000 || !['image/png', 'image/jpeg', 'image/webp'].includes(image.type))
      throw Error('Choose a PNG, JPEG or WebP under 8 MB.')
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => (request === this.pictureRead ? reject(reader.error) : resolve(''))
      reader.readAsDataURL(image)
    })
    if (request !== this.pictureRead) return
    this.setDisplay({ background: 'Plain' })
    this.picture = data
  }
  private showDisplay() {
    const d = this.display
    const patch = (part: Partial<Display>) => this.setDisplay(part)
    return html`<div class="line">
      ${['Graph', 'Waveform', 'Spectrum', 'XY', 'Video'].map(v =>
        toggleButton({ text: v, pressed: v === this.preview }, () => {
          this.preview = v
          this.scheduleFrame()
          this.requestUpdate()
        }),
      )}
      <button @click=${() => {
        patch(defaults)
      }}>Reset</button>
      <button class="primary" @click=${() => this.show('graph')}>Done</button></div>
      <div class="preview">${this.matrixView(true)}</div>
      <div class="fields">
        ${matrixControls(d, patch)}
        ${this.options('Side buttons', ['Left', 'Right', 'Off'] as const, d.rails, rails => patch({ rails }))}
      </div>
      <div class="line">${(['grid', 'axes', 'labels'] as const).map(
        k => html`<label>
        <input type="checkbox" .checked=${d[k]} @change=${() => patch({ [k]: !d[k] })}>
        ${k}</label>`,
      )}</div>
      <div class="line"><button @click=${this.capture}>${icon('save')} Save graph PNG</button>
      <span>Dots only, without imported artwork</span></div>
      <label>Background image <input type="file" accept="image/png,image/jpeg,image/webp" @change=${(
        e: Event,
      ) => {
        const file = (e.target as HTMLInputElement).files?.[0]
        if (!file) return
        void this.setBackground(file).catch(error => {
          this.error = errorText(error)
          this.requestUpdate()
        })
      }}></label> ${this.picture ? html`<button @click=${() => this.setBackground()}>Remove</button>` : nothing}
      <p>Drag on the graph to trace. Turn trace off or hold Shift to pan. Use A in a formula to animate.</p>`
  }
  private showWindow() {
    const param = this.g.mode !== 'Function'
    return html`<form @submit=${(e: SubmitEvent) => {
      e.preventDefault()
      this.attempt(() => {
        const data = new FormData(e.currentTarget as HTMLFormElement)
        const nums = [...data.values()].map(n => compile(String(n))(0))
        const bounds = validateBounds(nums.slice(0, 4) as Bounds)
        const interval = param ? (nums.slice(4, 7) as Graph['interval']) : this.g.interval
        validateInterval(this.g.mode, interval)
        this.edit({ ...this.g, bounds, interval })
        this.show('graph')
      })
    }}><div class="fields">${[...this.g.bounds, ...(param ? this.g.interval : [])].map(
      (n, i) => html`<label>
      ${['X min', 'X max', 'Y min', 'Y max', 'Start', 'End', 'Step'][i]}
      <input required name=${i} .value=${String(n)}></label>`,
    )}</div>
      <button class="primary">Apply window</button></form>`
  }
  private showZoom() {
    const [l, r, b, t] = this.g.bounds
    const options: [WindowName | 'Previous', () => Bounds][] = windows.map(name => [
      name,
      () => windowBounds(this.graphState, name, this.size.w / this.size.h),
    ])
    options.push(['Previous', () => this.remembered ?? this.g.bounds])
    return html`<div class="line">${options.map(
      ([name, get]) => html`<button ?disabled=${name === 'Previous' && !this.remembered}
      @click=${() =>
        this.attempt(() => {
          const next = get()
          this.remembered = this.g.bounds
          this.bounds(next)
        })}>${name}</button>`,
    )}</div>
      <p>X [${format(l)}, ${format(r)}]  Y [${format(b)}, ${format(t)}]</p>`
  }
  private tableWindow(start: number, step: number) {
    this.attempt(() => {
      if (!step || ![start, step, start + 11 * step].every(Number.isFinite))
        throw RangeError('Use a finite table range and a nonzero step.')
      this.tableStart = start
      this.step = step
    })
  }
  private showTable() {
    const param = this.g.mode === 'Parametric'
    const { columns, samples } = table(this.graphState, { start: this.tableStart, step: this.step })
    return html`<div class="line">${(['tableStart', 'step'] as const).map(
      (k, i) => html`<label>${i ? 'ΔTbl' : 'TblStart'}
      <input type="number" step="any" .value=${String(this[k])} @change=${(e: Event) => {
        const n = (e.currentTarget as HTMLInputElement).valueAsNumber
        this.tableWindow(i ? this.tableStart : n, i ? n : this.step)
      }}></label>`,
    )}
      ${glyph('left', 'Previous values', () => {
        this.tableWindow(this.tableStart - 12 * this.step, this.step)
      })}
      ${glyph('right', 'Next values', () => {
        this.tableWindow(this.tableStart + 12 * this.step, this.step)
      })}
      </div>
      <table><thead><tr><th>${variable(this.g.mode)}</th>${columns.map(({ row, label }) => html`${param ? html`<th>X${row}</th>` : nothing}<th>${label}</th>`)}</tr></thead>
      <tbody>${samples.map(({ input: n, values }) => {
        return html`<tr><td><button @click=${() => {
          this.trace(n)
          this.show('graph')
        }}>${format(n)}</button></td>
        ${values.map(p => {
          return html`${param ? html`<td>${format(p?.x ?? NaN)}</td>` : nothing}<td>${format(p?.value ?? NaN)}</td>`
        })}</tr>`
      })}</tbody></table>`
  }
  private showCalc() {
    const op = this.operation
    const choose = (index: number, change: (i: number) => void) =>
      selectField(
        { label: 'Equation' },
        this.g.curves.map(
          (c, i) =>
            html`<option value=${i} .selected=${i === index}>${nameOf(this.g.mode, i)} = ${c.text}</option>`,
        ),
        (_, i) => {
          change(i)
          this.requestUpdate()
        },
      )
    return html`<div class="line">
      ${this.options('Operation', this.g.mode === 'Function' ? operations : ['Value'], op, v => {
        this.operation = v
        this.requestUpdate()
      })}
      ${choose(this.active, i => (this.active = i))}
      ${op === 'Intersect' ? choose(this.second, i => (this.second = i)) : nothing}</div>
      <div class="fields">${(['low', 'high', 'guess'] as const).map((k, i) => {
        if (i < 2 && (op === 'Value' || op === 'dy/dx')) return nothing
        if (i === 2 && (op === 'Integral' || op === 'Minimum' || op === 'Maximum')) return nothing
        return html`<label>${['Left bound', 'Right bound', op === 'Zero' || op === 'Intersect' ? 'Guess' : variable(this.g.mode)][i]}
          <input type="number" step="any" .value=${String(this[k])} @input=${(e: Event) => (this[k] = (e.currentTarget as HTMLInputElement).valueAsNumber)}></label>`
      })}</div>
      <button class="primary" @click=${() =>
        this.attempt(() => {
          const { x, value: v } = analyze(this.graphState, {
            operation: op,
            row: this.active + 1,
            other: this.second + 1,
            low: this.low,
            high: this.high,
            guess: this.guess,
          })
          this.trace(x)
          this.show('graph')
          this.output =
            op +
            '   ' +
            variable(this.g.mode) +
            ' = ' +
            format(x) +
            '   ' +
            (op === 'Integral' ? '∫' : op === 'dy/dx' ? 'dy/dx' : nameOf(this.g.mode, this.active)) +
            ' = ' +
            format(v)
        })}>Calculate</button>`
  }
  private showData(stat: boolean) {
    const key = stat ? 'list1' : 'cells'
    return html`<p>${stat ? 'L1 and optional L2 · separate values with commas' : 'Square matrix · one row per line'}</p>
      <textarea rows="3" aria-label=${stat ? 'L1' : 'Matrix'} .value=${this[key]} @input=${(e: Event) => (this[key] = value(e))}></textarea>
      ${stat ? html`<textarea rows="2" aria-label="L2" .value=${this.list2} @input=${(e: Event) => (this.list2 = value(e))}></textarea>` : nothing}
      <div class="line"><button class="primary" @click=${() =>
        this.attempt(() => {
          if (stat) {
            const { summary } = statistics(this.list1, this.list2)
            this.output = Object.entries(summary)
              .map(([k, n]) => k + ' = ' + format(n))
              .join('   ')
          } else {
            const m = matrix(this.cells)
            this.output =
              'det = ' +
              format(m.det) +
              '\n' +
              (m.det
                ? 'Inverse\n' + m.inverse.map(r => r.map(n => format(n)).join('  ')).join('\n')
                : 'Singular')
          }
        })}>${stat ? 'Statistics & linear fit' : 'Determinant & inverse'}</button>
      ${
        stat
          ? html`<button @click=${() =>
              this.attempt(() => {
                const { graph, points } = scatterPlot(this.list1, this.list2)
                this.homeBounds = graph.bounds
                this.edit(graph, undefined, points)
                this.active = 0
                this.show('graph')
              })}>Plot data</button>`
          : nothing
      }</div><output>${this.output}</output>`
  }
  private contents() {
    switch (this.panel) {
      case 'matrix':
      case 'stat':
        return this.showData(this.panel === 'stat')
      case 'display':
        return this.showDisplay()
      case 'window':
        return this.showWindow()
      case 'zoom':
        return this.showZoom()
      case 'table':
        return this.showTable()
      case 'calc':
        return this.showCalc()
      case 'mode':
        return html`<div class="line">${modes.map(mode =>
          toggleButton({ text: mode, pressed: mode === this.g.mode }, () => {
            if (mode !== this.g.mode)
              this.load(this.modeGraphs.get(mode) ?? [...presets.values()].find(g => g.mode === mode)!)
          }),
        )}</div><div class="line">${['Radian', 'Degree'].map((text, i) =>
          toggleButton({ text, pressed: !!i === this.g.degrees }, () => {
            this.edit({ ...this.g, degrees: !!i })
          }),
        )}</div>
        <p>Use X for functions, T for parametric curves, θ for polar graphs and n for sequences. A is the animation angle. In sequences, prev starts at the seed and holds the last term.</p>
        <div class="line"><button @click=${this.save}>${icon('save')} Save graph</button>
        <label>Open <input type="file" accept=".json,application/json" @change=${this.read}></label></div>
        <p>Includes formulas, display settings, points and script text. The background image stays on this device.</p>`
      case 'style':
        return html`<div class="line">${colors.map(
          (
            color,
            i,
          ) => html`<button class="chip" aria-label=${'Ink ' + (i + 1)} aria-pressed=${this.selected.color === i}
        style=${'background:' + color} @click=${() => this.change({ color: i })}></button>`,
        )}</div>
        <div class="line">${strokes.map(stroke => toggleButton({ text: stroke, pressed: this.selected.stroke === stroke }, () => this.change({ stroke })))}</div>
        ${
          this.g.mode === 'Sequence'
            ? html`<label>Seed <input type="number" step="any" .value=${String(this.selected.seed)}
          @change=${(e: Event) => this.change({ seed: Number(value(e)) })}></label>`
            : nothing
        }
        <p>Use Play to move a Path or Animate marker. Monochrome palettes map colors to shades.</p>`
      case 'math':
        return html`<div class="line">${[
          'abs(',
          'sqrt(',
          'cbrt(',
          'ln(',
          'log(',
          'exp(',
          'min(',
          'max(',
          'hypot(',
          'floor(',
          'ceil(',
          'round(',
          'sign(',
          'mod(',
          'sinh(',
          'cosh(',
          'tanh(',
          'atan2(',
          '!',
          ' nCr ',
          ' nPr ',
          'π',
          'e',
          'A',
          'prev',
        ].map(
          s => html`<button
        @click=${() => {
          this.show(this.target === 'entry' ? 'home' : 'graph')
          this.paste(s)
        }}>${s}</button>`,
        )}</div>
        <p>2nd + trace opens graph calculations. Log uses base 10. Enter powers with ^.</p>
        <div class="line"><button @click=${() => this.show('calc')}>Graph calculations</button><button @click=${() => this.show('matrix')}>Matrix</button></div>`
      case 'draw':
        return html`<form class="line" @submit=${(e: SubmitEvent) => {
          e.preventDefault()
          const [x, y] = [...new FormData(e.currentTarget as HTMLFormElement).values()].map(Number)
          if (this.history.value.points.length < 1024)
            this.edit(this.g, undefined, [...this.history.value.points, [x!, y!]])
        }}><label>X<input name="x" type="number" step="any" required></label>
        <label>Y<input name="y" type="number" step="any" required></label>
        <button class="primary">Draw point</button></form>
        <button @click=${() => this.edit(this.g, undefined, [])}>Clear ${this.history.value.points.length} points</button>`
      case 'vars':
        return html`<p>Ans = ${format(this.ans)} · Use these variables in Home.</p>
        ${[...registers].map(
          k => html`<div class="line">${k} = ${format(this.recall(k))}
          <button @click=${() => {
            this.store(k)
          }}>Store Ans</button>
          <button @click=${() => {
            this.show('home')
            this.paste(k)
          }}>Recall</button></div>`,
        )}`
      case 'home':
        return html`<form class="entry" @submit=${(e: Event) => {
          e.preventDefault()
          this.compute()
        }}>
        <input id="entry" aria-label="Calculation" placeholder="Enter a calculation" autocomplete="off" maxlength="320"
          .value=${this.entry} @input=${(e: Event) => {
            this.entry = value(e)
            this.replace = false
          }}>
        <button class="primary">Enter</button></form><p>Ans = ${format(this.ans, 12)}</p>
        <div class="tape">${this.calculations.reverse().map(
          r => html`<button @click=${() => {
            this.entry = r.expression
            this.replace = false
            this.show('home')
          }}>
          ${r.expression}<b>${format(r.result, 12)}</b></button>`,
        )}</div>`
      case 'script':
        return html`<div class="line">${this.options('Example', Object.keys(samples), this.example, v => {
          this.example = v
          this.script = samples[v as keyof typeof samples]
          this.output = ''
          this.requestUpdate()
        })}<button class="primary" @click=${() =>
          this.attempt(() => {
            const result = this.run(this.script)
            this.show('graph')
            this.output = result
          })}>Run script</button></div>
      <textarea rows="8" aria-label="WaterfallScript editor" .value=${this.script} spellcheck="false"
        @input=${(e: Event) => (this.script = value(e))}></textarea>
      <pre>${reference}</pre>`
    }
    return nothing
  }
  private modeGraphs = new Map<Mode, Graph>()
  private overlay() {
    if (this.panel === 'graph') return nothing
    return html`<section role="region" aria-label=${titles[this.panel]} class="overlay">
      <div class="cap"><h2>${titles[this.panel]}</h2>${glyph('close', 'Back to graph', () => this.show('graph'))}</div>
      ${this.error ? html`<div class="message" role="alert">${this.error}</div>` : nothing}
      <div class="panel">${this.contents()}</div>
    </section>`
  }
  private matrixView(preview = false) {
    const d = this.display
    const buttons: MatrixButton[] =
      d.rails !== 'Off' && !preview
        ? [
            { id: 'in', face: icon('plus'), label: 'Zoom in' },
            { id: 'out', face: icon('minus'), label: 'Zoom out' },
            { id: 'reset', face: icon('home'), label: 'Reset view' },
            {
              id: 'full',
              face: icon(this.expanded ? 'exit' : 'full'),
              label: this.expanded ? 'Exit full view' : 'Full view',
            },
          ]
        : []
    if (d.rails === 'Left') for (const button of buttons) button.side = 'left'
    const pal = palette(d)
    return html`<wf-dot-matrix class=${preview ? 'sample' : 'main'} .label=${
      'Graph of ' +
      this.g.curves
        .filter(c => c.enabled)
        .map(c => c.text)
        .join(', ')
    }
      .pattern=${d.background} .shape=${d.shape} .glow=${light(d) ? 0 : d.glow} .scanlines=${d.lines} .size=${d.size}
      style=${light(d) ? '--matrix-glass:#c6c8b6' : ''}
      .palette=${pal} .buttons=${buttons}
      @pointerdown=${(e: PointerEvent) => this.pointer(e, true)} @pointermove=${(e: PointerEvent) => this.pointer(e)}
      @lostpointercapture=${(e: PointerEvent) => {
        if (this.drag?.id !== e.pointerId) return
        this.drag = undefined
        this.history.commit()
      }}
      @wheel=${(e: WheelEvent) => {
        if (e.ctrlKey || e.metaKey) return
        e.preventDefault()
        const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
        this.attempt(() =>
          this.setWindow(
            zoom(
              this.g.bounds,
              e.deltaY > 0 ? 1.15 : 1 / 1.15,
              (e.clientX - box.left) / box.width,
              1 - (e.clientY - box.top) / box.height,
            ),
            'wheel',
          ),
        )
      }}
      @matrix-action=${(e: CustomEvent<string>) =>
        this.attempt(() => {
          if (e.detail === 'full') {
            this.expanded = !this.expanded
            return
          }
          this.setWindow(
            e.detail === 'reset' ? this.homeBounds : zoom(this.g.bounds, e.detail === 'in' ? 0.5 : 2),
          )
        })}>
      ${this.picture ? html`<img slot="background" alt="" style="opacity:.65" src=${this.picture}>` : nothing}
    </wf-dot-matrix>`
  }
  private paintGraph(main: DotMatrix) {
    const d = this.display
    const w = Math.min(768, Math.max(64, Math.round(this.size.w / d.pitch)))
    const h = Math.min(576, Math.max(44, Math.round(this.size.h / d.pitch)))
    if (this.surface.width !== w || this.surface.height !== h) this.surface = new DotFrame(w, h)
    const options = {
      g: this.g,
      rows: this.rows,
      display: d,
      phase: this.phase,
      active: this.active,
      cursor: this.tracing ? this.cursor : undefined,
      points: this.history.value.points,
    }
    draw(this.surface, options)
    if (main.frame !== this.surface) main.frame = this.surface
    else if (!main.isUpdatePending) main.present()
    return options
  }
  protected override updated() {
    if (this.off || (this.panel !== 'graph' && this.panel !== 'display')) return
    const d = this.display
    const options = this.paintGraph(this.renderRoot.querySelector<DotMatrix>('.main')!)
    const sample = this.renderRoot.querySelector<DotMatrix>('.sample')
    if (sample) {
      const width = Math.max(32, Math.round(sample.clientWidth / d.pitch))
      const height = Math.max(16, Math.round(116 / d.pitch))
      if (this.previewSurface.width !== width || this.previewSurface.height !== height)
        this.previewSurface = new DotFrame(width, height)
      const f = this.previewSurface.clear()
      if (this.preview === 'Graph') draw(f, options)
      else if (this.preview === 'Waveform') {
        f.waveform(
          Float32Array.from(
            { length: 1024 },
            (_, i) => 0.6 * Math.sin(i / 40 + this.last / 500) + 0.3 * Math.cos(i / 16),
          ),
          5,
        )
      } else if (this.preview === 'Spectrum') {
        f.bars(
          Float32Array.from(
            { length: 32 },
            (_, i) =>
              0.55 + 0.3 * Math.cos(i / 4 + this.last / 350) + 0.15 * Math.sin(i * 5 + this.last / 140),
          ),
          [7, 5, 5, 6, 8],
        )
      } else if (this.preview === 'XY') {
        f.xy(
          Float32Array.from({ length: 360 }, (_, i) => 0.72 * Math.sin((i * Math.PI) / 60)),
          Float32Array.from({ length: 360 }, (_, i) => 0.92 * Math.cos((i * Math.PI) / 45 + this.last / 700)),
          6,
        )
      } else {
        const data = new Uint8ClampedArray(f.pixels.length * 4)
        for (let i = 0; i < f.pixels.length; i++) {
          const x = i % f.width,
            y = Math.floor(i / f.width)
          const gray =
            127 +
            65 * Math.sin(Math.hypot(x - f.width / 2, y - f.height / 2) / 4 - this.last / 300) +
            60 * Math.sin(y / 5 + x / 9)
          data.fill(gray, i * 4, i * 4 + 3)
          data[i * 4 + 3] = 255
        }
        f.image({ width: f.width, height: f.height, data }, [0, 1, 2, 7, 6, 5, 4])
      }
      if (sample.frame !== f) sample.frame = f
      else if (!sample.isUpdatePending) sample.present()
    }
  }
  private equations() {
    return html`<div class="equations" ?inert=${this.off}><div class="cap">
      <span class="label">Equations</span>
      <div class="tools"><button @click=${() => this.show('calc')}>${icon('calc')} Calculate</button>
      <button ?disabled=${this.rows.length >= maxRows(this.g.mode)} @click=${() => {
        const i = this.rows.length
        this.edit({ ...this.g, curves: [...this.g.curves, curve('', i)] })
        this.focusRow(i, this.g.mode === 'Parametric')
      }}>${icon('plus')} Add</button></div></div>
      <div class="rows">${this.rows.map(({ curve: c, error }, i) => {
        const label = nameOf(this.g.mode, i)
        const input = (axis: 'text' | 'horizontal', name: string) => html`<label>${name} =
          <input id=${(axis === 'text' ? 'y' : 'x') + i} aria-label=${name} maxlength="320" spellcheck="false" autocapitalize="off"
            .value=${c[axis]} @focus=${() => {
              this.active = i
              this.target = 'formula'
              this.horizontal = axis === 'horizontal'
              this.requestUpdate()
            }}
            @input=${(e: Event) => this.change({ [axis]: value(e) }, i, 'input-' + i + axis)}
            @change=${() => this.history.commit()} @keydown=${(e: KeyboardEvent) => {
              if (e.key === 'Enter') this.key('enter')
            }}>
        </label>`
        return html`<div class=${'row' + (this.active === i ? ' selected' : '')}>
          <button class="ink" title=${'Show ' + label} aria-label=${'Show ' + label} aria-pressed=${c.enabled}
            @click=${() => this.change({ enabled: !c.enabled }, i)}><i style=${'background:' + colors[c.color]}></i></button>
          ${this.g.mode === 'Parametric' ? input('horizontal', 'X' + (i + 1)) : nothing}
          ${input('text', label)}
          ${glyph('dots', label + ' style', () => {
            this.active = i
            this.show('style')
          })}
          ${glyph('close', 'Remove ' + label, () => {
            const curves = this.g.curves.filter((_, j) => j !== i)
            this.edit({ ...this.g, curves: curves.length ? curves : [curve('', 0)] })
          })}
        </div>${error ? html`<div class="problem" role="alert">${error}</div>` : nothing}`
      })}</div></div>`
  }
  override render() {
    const g = this.g
    const selected = [...presets].find(([, p]) => p.curves === g.curves)?.[0] ?? 'Custom'
    const point = this.row.point(this.cursor, this.phase)
    const current = nameOf(g.mode, this.active)
    return html`<main class=${'case' + (this.expanded ? ' expanded' : '')}>
      <header ?inert=${this.off}><h1>
        <svg class="logo" viewBox="0 0 36 36" aria-hidden="true">
          <rect x="0" y="0" width="36" height="36" rx="8" fill="#f6652e"/>
          <path d="M5 19h4l4-10 7 18 5-14 2 6h4" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        </svg>CalculatorSimulator</h1>
        <nav aria-label="Calculator tools">
          ${glyph('undo', 'Undo', () => this.undo(), !this.canUndo)}
          ${glyph('redo', 'Redo', () => this.redo(), !this.canRedo)}
          <div class="divider"></div>
          <button aria-label="WaterfallScript" title="WaterfallScript" @click=${() => this.show('script')}>${icon('script')}<span>WaterfallScript</span></button>
          <button aria-label="Display" title="Display" @click=${() => this.show('display')}>${icon('display')}<span>Display</span></button>
          <div class="grille" aria-hidden="true">${Array.from({ length: 9 }, () => html`<i></i>`)}</div>
        </nav>
      </header>
      <div class="deck">
        <section class="work" aria-label="Graphing calculator">
          <div class="glass" ?inert=${this.off}>
            <div class="lcd-top">
              <div class="preset">${icon('wave')}<b>${selected}</b>${icon('down')}
                ${selectField(
                  { label: 'Graph preset' },
                  html`
                  <option disabled .selected=${selected === 'Custom'}>Custom</option>
                  ${[...presets.keys()].map(v => html`<option .selected=${v === selected}>${v}</option>`)}
                `,
                  name => this.loadPreset(name),
                )}
              </div>
              <div class="tools"><button class="mode" @click=${() => this.show('mode')}>${g.mode}</button><span class="sep"></span>
                <button aria-label="Angle unit" @click=${() => this.edit({ ...g, degrees: !g.degrees })}>${g.degrees ? 'DEG' : 'RAD'}</button>
                <span class="sep"></span><button @click=${() => this.show('table')}>TABLE</button>
                ${
                  this.display.rails === 'Off' || this.expanded
                    ? glyph(this.expanded ? 'exit' : 'full', this.expanded ? 'Exit' : 'Full view', () => {
                        this.expanded = !this.expanded
                        this.requestUpdate()
                      })
                    : nothing
                }
              </div>
            </div>
            <div class="stage" tabindex="0" role="group" aria-label="Plot. Arrow keys trace. Shift drag pans.">
              ${this.matrixView()}
              ${
                (this.output || this.error) && this.panel === 'graph'
                  ? html`<button class="result" @click=${() => {
                      this.output = this.error = ''
                      this.requestUpdate()
                    }}>${this.error || this.output} ${icon('close')}</button>`
                  : nothing
              }
            </div>
            <div class="foot">
              <div class="coords">
                <button aria-pressed=${this.tracing} aria-label="Trace" title="Trace on or off · drag to pan when off"
                  @click=${() => {
                    this.tracing = !this.tracing
                    this.requestUpdate()
                  }}>${icon('trace')}</button>
                ${
                  this.tracing && this.selected.enabled
                    ? html`<span>X <b>${format(point.x, 6)}</b></span>
                  <span style=${'color:' + colors[this.selected.color]}>${current} ${format(point.value, 6)}</span>
                  ${g.mode === 'Polar' || g.mode === 'Parametric' ? html`<span>${variable(g.mode)} ${format(this.cursor, 5)}${g.mode === 'Polar' ? '  Y ' + format(point.y, 5) : ''}</span>` : nothing}`
                    : html`<span>${this.tracing ? 'Curve hidden' : 'Drag to pan'}</span>`
                }
              </div>
              <div class="run">
                ${glyph(this.playing ? 'pause' : 'play', this.playing ? 'Pause' : 'Play', () => {
                  this.setPlaying(!this.playing)
                })}
                ${rangeInput({
                  label: 'Animation angle',
                  min: 0,
                  max: tau,
                  step: 0.01,
                  unit: 'rad',
                  tip: 'Parameter A',
                  value: this.phase,
                  change: n => this.seek(n),
                })}
                <span>A ${this.phase.toFixed(2)}</span>
              </div>
            </div>
            ${this.overlay()}
            ${this.off ? html`<div class="off"></div>` : nothing}
          </div>
          ${this.equations()}
        </section>
        <calculator-keys .variable=${variable(g.mode)} .view=${this.panel} @calculator-key=${(e: CustomEvent<string>) => this.key(e.detail)}></calculator-keys>
      </div>
    </main>`
  }
}
export function defineCalculator() {
  defineDotMatrix()
  defineKeys()
  if (!customElements.get('calculator-simulator'))
    customElements.define('calculator-simulator', CalculatorSimulator)
}

declare global {
  interface HTMLElementTagNameMap {
    'calculator-simulator': CalculatorSimulator
  }
}
