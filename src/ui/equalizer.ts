import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { eqEngines as engines, eqOversampling } from '@waterfallsim/studio/ui/catalog'
import { indexedSelect } from '@waterfallsim/sdk/controls/select'
import { editButtons } from '@waterfallsim/studio/ui/edit-buttons'
import { html, nothing, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import {
  bandFields,
  bandID,
  bands,
  eqCurve,
  eqDelay,
  eqPlan,
  eqResponse,
  eqKey,
  eqModes,
  eqPoints,
  filterChoices,
  hasGain,
  movingFields,
  slopeQ,
  outputEQDefaults,
  type EQBus,
  type EQField,
  type EQLane,
  type EQScope,
  type EQSolo,
  type TonePoint,
} from '@waterfallsim/sdk/audio/eq/bands'
import { compareEQ } from '@waterfallsim/studio/scene/eq-compare'
import { readEQCurve, writeEQCurve } from '@waterfallsim/studio/scene/eq-exchange'
import { canOversample, isLinearPhase } from '@waterfallsim/sdk/audio/mastering'
import { EditLinks } from '@waterfallsim/studio/scene/edit-links'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { RackConnection } from '@waterfallsim/studio/ui/rack-audio'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { type DialOptions, SettingsPanel, emit } from '@waterfallsim/studio/ui/fields'
import { equalizerAddress, eqScope } from '@waterfallsim/studio/ui/eq-address'
import { InsertLibrary } from '@waterfallsim/studio/ui/insert-library'
import { eqFields, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { effectPower } from '@waterfallsim/studio/ui/device-power'
import '@waterfallsim/studio/ui/face-picker'
import '@waterfallsim/studio/ui/preset-picker'
import { readEQZoom } from '@waterfallsim/studio/ui/third-octave'
import { bandColors, gainRange, plotFrequencies, zoomSteps, type EqPlot, type PointEdit } from '@waterfallsim/studio/ui/eq-plot'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import eqStyle from './styles/equalizer.css'
import faceStyle from './styles/eq-face.css'

const resetFields: readonly string[] = ['Hz', 'Gain', 'Q', 'Type']
const modeHelp = [
  'Use the first curve for both channels. Keep the second curve for later.',
  'Shape the center and stereo difference independently. Select Mid or Side to edit its curve.',
  'Shape the left and right channels independently. The second curve is shared with Side.',
]
// The filter picker and dials describe the authored shape. The readout
// beside the live channel must follow the filter actually on the graph.
function filterDetails(shape: number, mastering: boolean) {
  const [label, type] = filterChoices[shape]!
  const width = slopeQ(shape, mastering)
  return {
    label, gain: hasGain(type), limitedQ: width === 'limited', q: width !== 'fixed',
    // A Classic shelf has always hidden its dial without a note.
    fixedQ: width === 'fixed' && (mastering || !type.endsWith('shelf')),
  }
}

// Draw each miniature with the same coefficients and cascaded poles as the
// editor. A fixed example keeps the shapes legible even when the EQ is flat.
const exampleHz = Array.from({ length: 65 }, (_, i) => 1000 * 2 ** ((i - 32) * 3 / 32))
const filters = filterChoices.map(([label, type], index) => {
  const curve = eqCurve('audio', {
    ...outputEQDefaults, audioEqAType: index, audioEqAHz: 1000, audioEqAGain: 12, audioEqAQ: Math.SQRT1_2,
  }, exampleHz)
  const boost = hasGain(type)
  const points = curve.map((db, x) => {
    const y = boost ? 29 - db * 2 : 5 - db * 1.25
    return (x + 4) + ',' + Math.max(4, Math.min(32, y)).toFixed(1)
  }).join(' ')
  const icon = html`<svg aria-hidden="true" viewBox="0 0 72 36">
    <rect width="72" height="36" rx="4" fill="#091920"/>
    <path d="M4 18H68M20 4V32M36 4V32M52 4V32" stroke="#31525b" stroke-width="1"/>
    <polygon points=${'4,32 ' + points + ' 68,32'} fill="#77f2dd22"/>
    <polyline points=${points} fill="none" stroke="#89f9df" stroke-linejoin="round" stroke-width="2.8"/>
  </svg>`
  return { id: String(index), label, thumbnail: icon, diagram: icon }
})
// Songs save one number for a shape and its slope, in the order they were added.
// The panel shows them as two choices, with the slopes from gentle to steep.
const shapes = filterChoices.map(([label, , pairs], index) => ({ index, kind: label.split(' · ')[0]!, slope: 12 * pairs }))
const kinds = [...new Set(shapes.map(({ kind }) => kind))]
const slopes = new Map(kinds.map(kind => [kind, shapes.filter(shape => shape.kind === kind).sort((a, b) => a.slope - b.slope)]))
/** Another kind of filter with the slope that is set, or the closest one it has. */
function nearestShape(kind: string, slope: number) {
  const distance = (shape: typeof shapes[number]) => Math.abs(Math.log2(shape.slope / slope))
  return slopes.get(kind)!.reduce((best, shape) => distance(shape) < distance(best) ? shape : best).index
}
const filterKinds = shapes.map(({ slope }) => kinds.map(kind => ({ ...filters[nearestShape(kind, slope)]!, label: kind })))

// Preserve the same plot inputs across unrelated camera, meter and LFO
// updates. A modulation frame can be reused with new values.
function preview(bus: EQBus, book:ReturnType<typeof equalizerAddress>, settings: Settings, rate:number,lane:EQLane, monitor?:EQSolo) {
  const {data:s, matches} = book.snapshot(settings)
  const split = Math.round(s[eqKey(bus, 'Mode')]) !== 0
  const points = eqPoints(bus, s, lane)
  const partner = eqPoints(bus, s, lane ? 0 : 1)
  // Include exact centers, even when a narrow notch falls between samples.
  // At 48 kHz a fully wet 1007 Hz notch with Q = 16 reached only −16.7 dB on the
  // 721-point grid alone. Adding 1007 Hz took the computed response to its −120 dB
  // floor. Both lanes need those samples on the shared axis.
  const frequencies = plotFrequencies.concat([...points, ...partner].map((p) => p.hz)).sort((a, b) => a - b)
  // A pin or a search result may select the saved secondary curve while
  // linked. Preview that curve without changing the audible mode.
  const dormant = lane && !split
  const data = dormant ? { ...s, [eqKey(bus, 'Mode')]: 2 } : s
  const response = (channel: EQLane) => eqCurve(bus, data, frequencies, rate, channel, monitor)
  const responseAt = eqResponse(bus, data, rate, lane, monitor)
  const curve = frequencies.map(responseAt)
  const engine = bus === 'audio' ? Math.round(s.audioEqEngine) : 0
  // Compare the whole path at the selected band, including both dry and
  // wet. A requested +24 dB on one dial need not mean +24 dB at the output.
  // The eight extra minimum-phase samples avoid designing another FIR.
  const minimum = isLinearPhase(engine) && !monitor && !dormant
    ? eqCurve(bus, { ...data, audioEqEngine: 1 }, points.map(p => p.hz), rate, lane)
    : undefined
  return {
    points,
    frequencies,
    dials: book.dials[lane],
    responseAt,
    curve,
    comparison(index: number) {
      const point = points[index]!
      if (!minimum || !point.active || point.hz > .49 * rate) return
      const linear = curve[frequencies.indexOf(point.hz)]!
      const direct = minimum[index]!
      if (Math.abs(linear - direct) >= .25) return { hz: point.hz, linear, direct, engine }
    },
    other: (split || dormant) && !monitor ? response(lane ? 0 : 1) : undefined,
    matches(next: Settings, hz: number, index: EQLane, solo?: EQSolo) {
      return (
        rate === hz && lane === index && solo === monitor && matches(next)
      )
    },
  }
}

type Patch = Partial<Settings>
type History = { before: Patch; after: Patch; links: EditLinks }
/** A channel that this one can be compared with. */
export interface EQPeer { id: TrackId; name: string }
const modeNames = [['Stereo'], ['Mid', 'Side'], ['Left', 'Right']] as const
const auditions = new WeakMap<EQScope, Equalizer>()

export class Equalizer extends SettingsPanel {
  static override properties = {
    authored: { attribute: false },
    scene: { attribute: false },
    linked: { type: Boolean },
    bus: {},
    track: {},
    stripName: {attribute:false},
    peers: {attribute:false},
    peer: { state: true },
    selected: { state: true },
    lane: { state: true },
    floating: { type: Boolean, reflect: true },
    running: { type: Boolean },
    sampleRate: { type: Number },
    display: { state: true },
    pre: { state: true },
    frozen: { state: true },
    zoomDb: { state: true },
    frequencyLock: { state: true },
    snapOvertones: { state: true },
    pairEdits: { state: true },
    expanded: { type: Boolean, reflect: true },
  }
  declare authored?: Settings
  declare readAuthored?: (visit: object | undefined) => Settings | undefined
  declare scene?: object
  declare linked?: boolean
  declare bus: EQBus
  declare track:TrackId
  declare stripName?:string
  declare peers?: readonly EQPeer[]
  declare private peer: TrackId | undefined
  declare selected: number
  declare lane: EQLane
  declare floating?: boolean
  declare running?: boolean
  declare sampleRate?: number
  declare private display: string
  declare private pre: boolean
  declare private frozen: boolean
  declare private zoomDb: number
  declare private frequencyLock: boolean
  declare private snapOvertones: boolean
  declare private expanded: boolean
  static override styles = [...super.styles, faceStyle, eqStyle]
  private readonly memory = new InsertLibrary('EQ', eqFields, () => this.requestUpdate(), {
    read: readEQCurve,
    write: patch => writeEQCurve({ ...outputEQDefaults, ...patch }),
  })
  declare private pairEdits: boolean
  private chain?: Sidechain
  private readonly port = new RackConnection(this)
  private view: EQScope | undefined
  private comparison: { mine: EQScope; theirs: EQScope; session: ReturnType<typeof compareEQ>; ready: boolean; at: number } | undefined
  private monitor: EQSolo | undefined
  private lastMode = -1
  private lastPlayingMode = -1
  private observer: IntersectionObserver | undefined
  private plot: ReturnType<typeof preview> | undefined
  private history: History[] = []
  private cursor = 0
  private changing = false
  private gesture: History | undefined
  private pointer: number | undefined

  constructor() {
    super()
    this.bus = 'audio'
    this.track = 'Master'
    this.selected = 0
    this.lane = 0
    this.display = 'waterfall'
    this.pre = this.frozen = this.expanded = false
    this.zoomDb = readEQZoom()
    this.frequencyLock = this.snapOvertones = false
    this.compactSliders = true
    // A crossfade can create or retire this deck's processor without
    // changing any saved dials or the rack's visit.
    new VisibleMeter(this, 120, () => this.bus === 'audio' && this.running !== false, () => {
      if (this.view !== this.currentScope()) this.requestUpdate()
    })
    new VisibleMeter(this, 80, () => !!this.peer && !this.frozen, this.compare, () => this.endComparison())
    this.addEventListener('tune', this.remember)
    this.addEventListener(
      'pointerdown',
      event => {
        if (this.pointer !== undefined || !event.isPrimary) return
        const hunt = (event.button === 2 || event.ctrlKey) && this.mastering &&
          event.composedPath().some(node => node instanceof HTMLElement && node.localName === 'eq-plot')
        if ((!event.button && !event.ctrlKey) || hunt) this.pointer = event.pointerId
      },
      { capture: true },
    )
    this.addEventListener('lostpointercapture', this.release)
    this.addEventListener('keydown', inputDispatcher.focused(this.keys))
  }
  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (c: Sidechain) => {
      this.chain = c
    })
    this.chain?.addEventListener('status', this.refresh)
    window.addEventListener('pointerup', this.release, true)
    window.addEventListener('pointercancel', this.release, true)
    window.addEventListener('blur', this.stop)
    document.addEventListener('visibilitychange', this.stop)
    this.observer ??= new IntersectionObserver((entries) => {
      if (!entries.at(-1)?.isIntersecting) this.stop()
    })
    this.observer.observe(this)
  }
  override disconnectedCallback() {
    this.endComparison()
    this.memory.close()
    this.stop()
    this.observer?.disconnect()
    this.chain?.removeEventListener('status', this.refresh)
    window.removeEventListener('pointerup', this.release, true)
    window.removeEventListener('pointercancel', this.release, true)
    window.removeEventListener('blur', this.stop)
    document.removeEventListener('visibilitychange', this.stop)
    super.disconnectedCallback()
  }
  private refresh = () => this.requestUpdate()
  private get base() {
    // Input EQ follows the detector. A rack can be editing a different
    // bank from the picture, including while a route masks its saved gain.
    return this.authored ?? (this.bus === 'chain' ? this.chain?.base?.() : undefined) ?? this.writtenFor(this.settings)
  }
  protected override get writtenDials() { return this.base }
  protected override get sliderVisit() { return this.scene ?? this.editVisit }

  private readonly editPoints = () => eqPoints(this.bus, this.book.snapshot(this.base).data, this.lane)
  private get book(){return equalizerAddress(this.bus,this.track)}
  // Automation changes the audible split, never which curve is being edited.
  private get mode() {
    return Math.round(this.base[this.book.at('Mode')])
  }
  private get mastering() {
    return this.bus === 'audio' && Math.round(this.base[this.book.at('Engine')]) > 0
  }
  private get rate() {
    return this.view?.sampleRate ?? this.sampleRate ?? 48000
  }
  private get playingMode() {
    return Math.round(this.settings[this.book.at('Mode')])
  }
  private get bypass() {
    return this.settings[this.book.at('Bypass')] >= 0.5 || !this.settings[this.book.at('Mix')]
  }
  private release = (event?: PointerEvent) => {
    if (event && event.pointerId !== this.pointer) return
    this.pointer = undefined
    this.gesture = undefined
  }
  private stop = () => {
    this.release()
    this.stopMonitoring()
  }
  private stopMonitoring() {
    if (this.monitor) {
      this.monitor = undefined
      if (this.view && auditions.get(this.view) === this) {
        auditions.delete(this.view)
        this.view.monitor()
      }
      this.requestUpdate()
    }
  }
  private endComparison() {
    if (!this.comparison) return
    this.comparison.session.close()
    this.comparison = undefined
    this.showClashes()
    this.requestUpdate()
  }
  private showClashes(clashes?: EqPlot['clashes']) {
    const plot = this.renderRoot.querySelector<EqPlot>('eq-plot')
    if (plot) plot.clashes = clashes
  }
  private compare = () => {
    // A channel can leave the desk while it is being compared.
    const listed = this.peers?.some(({ id }) => id === this.peer)
    const mine = this.view, theirs = listed ? eqScope(this.port.current, this.peer!) : undefined
    if (this.comparison && (this.comparison.mine !== mine || this.comparison.theirs !== theirs)) this.endComparison()
    if (!mine || !theirs) return
    const now = performance.now()
    this.comparison ??= { mine, theirs, session: compareEQ(mine, theirs), ready: false, at: now }
    const { session, at } = this.comparison
    this.comparison.at = now
    this.showClashes(session.read((now - at) / 1000))
    if (session.ready !== this.comparison.ready) {
      this.comparison.ready = session.ready
      this.requestUpdate()
    }
  }
  private match() {
    this.compare()
    if (!this.comparison?.ready || this.bypass) return
    const patch: Patch = {}
    const { at, bounded } = this.book
    const tuning = this.comparison.session.match(this.rate, this.base[at('Engine')])
    if (!tuning) return
    for (const [key, value] of Object.entries(tuning)) {
      const field = at(key.slice('audioEq'.length) as EQField)
      patch[field] = bounded(field, value)
    }
    this.chooseLane(0)
    this.tune(patch)
  }
  private currentScope() {
    if (this.bus === 'chain') return this.chain?.eqScope
    return this.running === false ? undefined : eqScope(this.port.current, this.track)
  }
  private huntBand({ detail }: CustomEvent<number>) {
    if (detail < 0) {
      if (this.monitor?.hunt) this.stopMonitoring()
    } else if (this.mastering && (!this.lane || this.playingMode)) {
      this.selected = detail
      if (!this.monitor?.hunt) this.solo(true, true)
    }
  }
  private solo(band: boolean, hunt = false) {
    if (this.monitor && !this.monitor.filters && (this.monitor.band !== undefined) === band &&
        !!this.monitor.hunt === hunt) return this.stop()
    const monitor: EQSolo = band ? { lane: this.lane, band: this.selected } : { lane: this.lane }
    if (hunt) monitor.hunt = true
    this.listen(monitor)
  }
  private filterSolo(index: number) {
    const before = this.monitor?.filters ?? []
    const filters = before.includes(index) ? before.filter(i => i !== index) : [...before, index]
    if (!filters.length) return this.stop()
    if (!before.includes(index)) this.selected = index
    this.listen({ lane: this.lane, filters })
  }
  private listen(monitor: EQSolo) {
    if (!this.isConnected || this.view !== this.currentScope()) {
      this.stopMonitoring()
      this.requestUpdate()
      return
    }
    if (!this.view || this.bypass) return
    // The Mixer and instrument window may share this processor. Hand
    // over before retiring the previous editor so Solo never drops out.
    const previous = auditions.get(this.view)
    auditions.set(this.view, this)
    if (previous && previous !== this) previous.stopMonitoring()
    this.monitor = monitor
    this.view.monitor(monitor)
    this.requestUpdate()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    // A different scene can replace the active curve from outside this
    // editor. Do not undo the old scene into the new one.
    const visitChanged = changes.has('bus') || changes.has('track') || changes.has('scene') ||
      (!this.scene && changes.has('editVisit'))
    if (visitChanged) {
      this.stop()
      this.frozen = false
      this.lane=0
      this.pairEdits = false
      this.frequencyLock = this.snapOvertones = false
      this.memory.close()
      this.history.length=0
      this.cursor=0
      this.plot=undefined
      this.peer = undefined
      this.endComparison()
    }
    if (this.history.length && (changes.has('settings') || changes.has('authored'))) this.reconcile(true)
    const view = this.currentScope()
    const modeChanged = this.lastMode !== this.mode
    // A mounted rack survives a scene change. A broad reset belongs to
    // the original edit target, while moving playback values can carry on.
    if (this.hasUpdated && (visitChanged || modeChanged || changes.has('lane') || changes.has('selected'))) {
      this.clearResetScope()
    }
    if (modeChanged || !this.mastering) this.pairEdits = false
    if (modeChanged) {
      this.release()
      if (this.mode === 0 && this.lastMode > 0) this.lane = 0
      this.lastMode = this.mode
    }
    if (modeChanged || this.lastPlayingMode !== this.playingMode || this.view !== view || (this.monitor && this.bypass)) {
      this.stopMonitoring()
      this.lastPlayingMode = this.playingMode
      this.view = view
      this.frozen = false
    }
    if ((this.monitor?.hunt || this.monitor?.filters) && !this.mastering) this.stopMonitoring()
    if (this.monitor?.band !== undefined && this.monitor.band !== this.selected) {
      this.monitor = { ...this.monitor, lane: this.lane, band: this.selected }
      this.view?.monitor(this.monitor)
    }
  }

  // A rack can already be on the next visit before Lit commits this face.
  private get historyBase() {
    return this.readAuthored ? this.readAuthored(this.scene) : this.base
  }

  // An edit outside this EQ may have touched an older arm. Check both
  // edges of the cursor as they surface, keeping the other direction usable.
  private reconcile(accept = false) {
    const base = this.historyBase
    if (!base) {
      this.history.length = this.cursor = 0
      this.release()
      return
    }
    const undo = this.history[this.cursor - 1]
    const redo = this.history[this.cursor]
    const matches = (entry: History, side: 'before' | 'after') =>
      entry.links.matches(base, side) && matchesRecipe(base, entry.links.include(entry[side], side))
    if (undo && !(accept ? undo.links.current(base, undo.after) : matches(undo, 'after'))) {
      this.history.splice(0, this.cursor)
      this.cursor = 0
      this.gesture = undefined
    }
    if (redo && !matches(redo, 'before')) this.history.length = this.cursor
  }

  // Record only changed base values. A moving LFO must never become a saved
  // gain after Undo. Keep one history entry for the whole pointer gesture.
  private remember = (event: Event) => {
    if (this.changing) return
    const patch = (event as CustomEvent<Patch>).detail
    if (this.linked) return
    const base = this.historyBase
    if (!base) return
    const entry = this.gesture ?? { before: {}, after: {}, links: new EditLinks() }
    const changed: Patch = {}
    for (const field of Object.keys(patch) as (keyof Settings)[]) {
      if (!this.book.members.has(field) || patch[field] === base[field]) continue
      if (!(field in entry.before)) Object.assign(entry.before, { [field]: base[field] })
      Object.assign(changed, { [field]: patch[field] })
    }
    if (!Object.keys(changed).length) return
    Object.assign(entry.after, changed)
    entry.links.record(base, changed)
    if (this.gesture) return
    if (this.cursor) this.reconcile(true)
    this.history.splice(this.cursor)
    this.history.push(entry)
    if (this.history.length > 32) this.history.shift()
    this.cursor = this.history.length
    if (this.pointer !== undefined) this.gesture = entry
    this.requestUpdate()
  }
  private restore(redo: boolean) {
    if (!this.isConnected || this.linked) return
    this.reconcile()
    const entry = this.history[this.cursor - (redo ? 0 : 1)]
    if (!entry) return this.requestUpdate()
    this.stop()
    this.cursor += redo ? 1 : -1
    this.changing = true
    try {
      const side = redo ? 'after' : 'before'
      this.tune({ ...entry.links.include(entry[side], side) })
    } finally {
      this.changing = false
      this.requestUpdate()
    }
  }
  private keys = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && this.monitor) this.stop()
    else {
      if (this.linked || (!event.ctrlKey && !event.metaKey)) return
      const key = event.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      if (event.composedPath().some((node) => node instanceof HTMLInputElement && node.type !== 'range'))
        return
      this.restore(key === 'y' || event.shiftKey)
    }
    event.stopPropagation()
    event.preventDefault()
  }
  /** Every dial of one band. The detector's bands stand still. */
  private get fields() {
    return this.bus === 'audio' ? [...bandFields, ...movingFields] : bandFields
  }
  selectBand(field: string) {
    for (const lane of [0, 1] as const) {
      const index = bands.findIndex(({ id }) =>
        this.fields.some((suffix) => field === this.book.at(`${bandID(lane, id)}${suffix}`)),
      )
      if (index < 0) continue
      this.stop()
      this.selected = index
      this.lane = lane
      return
    }
  }
  /** The choice that brings back a control this shape or mode leaves out. */
  gate(field: string) {
    const { at } = this.book
    if (this.bus === 'audio' && field === at('Oversample'))
      return { focus: at('Engine'), hint: 'This engine does not oversample.' }
    if (field === at('Width')) return { focus: at('Mode'), hint: 'Choose Mid/Side to set its width.' }
    const id = bandID(this.lane, bands[this.selected]!.id)
    if (this.bus === 'audio' && movingFields.some(name => field === at(`${id}${name}`))) {
      return field === at(`${id}Range`)
        ? { focus: at(`${id}Type`), hint: 'Only a bell or a shelf can move with the level.' }
        : { focus: at(`${id}Range`), hint: 'Set a range to make this band move.' }
    }
    if (field === at(`${id}Gain`)) return { focus: at(`${id}Type`), hint: 'This filter has no gain. Choose a bell or a shelf to set it.' }
    if (field === at(`${id}Q`)) return {
      focus: at(`${id}Type`),
      hint: this.mastering ? 'The 12 dB cuts have fixed Q. Choose 24 dB to adjust it.'
        : 'A shelf has no Q. Choose a bell, notch, band-pass or cut to set it.',
    }
    return undefined
  }
  private exchange(swap: boolean) {
    const patch: Patch = {}
    const base = this.base
    for (const { id } of bands) {
      for (const field of this.fields) {
        const a = this.book.at(`${bandID(this.lane, id)}${field}`)
        const b = this.book.at(`${bandID(this.lane ? 0 : 1, id)}${field}`)
        patch[b] = this.book.bounded(b, base[a])
        if (swap) patch[a] = this.book.bounded(a, base[b])
      }
    }
    this.stop()
    this.tune(patch)
  }
  // Only hand edits and deliberate resets can mirror to the other
  // channel. Add automatic activation after linking. A frequency edit
  // must never bring back a muted boost on the opposite curve.
  private bandPatch(index: number, patch: Patch, wake = false) {
    const { at } = this.book
    const band = bands[index]!.id
    const id = bandID(this.lane, band)
    if (this.pairEdits && this.mastering && this.mode) {
      const other = bandID(this.lane ? 0 : 1, band)
      for (const field of this.fields) {
        const value = patch[at(`${id}${field}`)]
        const target = at(`${other}${field}`)
        if (value !== undefined) patch[target] = this.book.bounded(target, value)
      }
    }
    if (wake) patch[at(`${id}On`)] = 1
    return patch
  }
  private edit({ detail }: CustomEvent<PointEdit>) {
    const { hz, gain, q, index } = detail
    const id = bandID(this.lane, bands[index]!.id)
    const patch: Patch = {}
    const frequency = this.book.at(`${id}Hz`)
    const level = this.book.at(`${id}Gain`)
    if ((!this.mastering || !this.frequencyLock) && hz !== this.base[frequency]) patch[frequency] = this.book.bounded(frequency, hz)
    const width = this.book.at(`${id}Q`)
    if (q !== undefined) {
      if (q !== this.base[width]) patch[width] = this.book.bounded(width, q)
    } else if (gain !== this.base[level]) patch[level] = this.book.bounded(level, gain)
    if (!Object.keys(patch).length) return
    this.tune(this.bandPatch(index, patch, true))
  }
  // A band edited by hand wakes up. Presets, modulation and undo carry
  // their own enable bits and never pass through this handler.
  private editDial({ detail }: CustomEvent<Patch>) {
    if (this.mastering) this.bandPatch(this.selected, detail, true)
  }
  private clearResetScope() {
    const scope = this.renderRoot.querySelector<HTMLSelectElement>('.reset-scope select')
    if (scope) scope.selectedIndex = 0
  }
  private resetBand(index: number) {
    if (!index) return
    this.clearResetScope()
    const patch: Patch = {}
    for (const [i, band] of bands.entries()) {
      if (index === 1 && i !== this.selected) continue
      const id = bandID(this.lane, band.id)
      if (index === 6) patch[this.book.at(`${id}On`)] = 0
      else for (const suffix of this.fields) {
        if (index !== 1 && suffix !== resetFields[index - 2]) continue
        const field = this.book.at(`${id}${suffix}`)
        patch[field] = defaults[field]
      }
      this.bandPatch(i, patch)
    }
    this.stop()
    this.tune(patch)
  }
  private change(field: EQField, value: number) {
    this.tune({ [this.book.at(field)]: value })
  }
  // The strip shortcut is a request for the analyzer. In a short rack
  // reveal as much of the face as fits without cutting off the spectrum.
  revealPlot() {
    const options: ScrollIntoViewOptions = { block: 'nearest', inline: 'nearest', behavior: 'instant' }
    this.renderRoot.querySelector('.analyzer')?.scrollIntoView(options)
    this.renderRoot.querySelector('eq-plot')?.scrollIntoView(options)
  }
  private async expand() {
    this.expanded = !this.expanded
    await this.updateComplete
    if (!this.isConnected) return
    this.renderRoot.querySelector('.case')?.scrollIntoView({ block: 'start' })
    this.revealPlot()
  }
  private chooseLane(index: EQLane) {
    this.stop()
    this.lane = index
  }
  private laneKey(lane: EQLane, title: string) {
    // Only the Solo checkbox follows a different live channel assignment.
    // An edit key must never promise Side and audition Right (or vice versa).
    const mode = this.mode
    const listen = this.mastering && !!mode && mode === this.playingMode && !!this.view && !this.bypass
    return html`<button type="button" data-lane=${lane} aria-label=${'Edit ' + title} aria-pressed=${this.lane === lane}
      aria-description=${listen ? 'Click to edit. Right-click to listen to this channel alone.' : 'Select this curve for editing.'}
      @click=${() => this.chooseLane(lane)}
      @contextmenu=${(e: Event) => {
        if (!listen || this.mode !== mode || this.playingMode !== mode) return
        e.preventDefault()
        if (lane !== this.lane) this.chooseLane(lane)
        this.solo(false)
      }}><span class=${lane === this.lane ? '' : 'other'}>${title}</span></button>`
  }
  private get name() {
    if (this.localDials) return 'Haptics EQ'
    return this.bus==='chain'?'Input EQ':(this.stripName ?? trackName(this.track))+' EQ'
  }
  private get laneName() {
    return modeNames[this.mode]![this.lane] ?? 'Side / Right'
  }
  private get playingLane() {
    return modeNames[this.playingMode]![this.lane] ?? 'Side / Right'
  }
  private toolbar() {
    const at = this.book.at
    const monitor = this.monitor?.band !== undefined || this.monitor?.filters ? 'band' : this.monitor ? 'lane' : 'mix'
    const presets = this.book.presets
    return html`<header>
      <div class="identity" aria-hidden="true">
        <svg viewBox="0 0 36 44" fill="none" stroke="currentColor" stroke-width="5.5">
          <path d="M17 4H24C35 4 34 21 22 21H14C4 21 5 4 17 4ZM14 21H22C35 21 30 40 19 40H11C0 40 2 21 14 21Z"/>
          <path d="M2 11H23M13 31H34" stroke-width="3"/>
        </svg>
        <div>Equalizer<span>Spectrum</span></div>
      </div>
      <div class="power">
        ${effectPower({
          settings: this.base, field: at('Bypass'), mix: at('Mix'), label: 'EQ', onBypass: () => this.stop(),
          hint: 'Compare the filtered signal with the dry signal. Turning on a zero blend restores a full blend.',
        })}
        ${this.routing(at('Bypass'),'EQ bypass')}
      </div>
      <preset-picker instant compact .scene=${this.sliderVisit} .subject=${this.name} .recipes=${presets} .settings=${this.base}
        @recipe-applied=${()=>this.chooseLane(0)}></preset-picker>
      <div class="field mode">
        <label for="mode">Mode</label>
        ${indexedSelect({ id: 'mode', setting: at('Mode'), label: 'EQ mode', hint: modeHelp[this.mode] },
          eqModes, this.mode, mode => {
            this.chooseLane(0)
            this.change('Mode', mode)
          })}
        ${this.routing(at('Mode'),'EQ mode')}
      </div>
      <div class="field listen" ?data-solo=${!!this.monitor}>
        ${this.playingMode ? html`<label><input type="checkbox" aria-label="Solo curve"
          aria-description=${'Isolate ' + this.playingLane + ' during playback. Escape restores the complete signal.'}
          .checked=${live(monitor==='lane')} ?disabled=${!this.view || this.bypass}
          @change=${()=>this.solo(false)}>Solo ${this.playingLane}</label>` : nothing}
      </div>
      ${this.linked ? nothing : html`<div class="field history">
        <div class="row">
          ${editButtons({
            subject: 'EQ edit',
            undo: this.cursor ? () => this.restore(false) : undefined,
            redo: this.cursor === this.history.length ? undefined : () => this.restore(true),
            undoHint: 'Undo the last EQ edit, drag or preset. Use Ctrl or Command Z.',
            redoHint: 'Restore an edit. Use Ctrl or Command Shift Z.',
          })}
        </div>
      </div>`}
    </header>`
  }

  private curveTools() {
    const stereo = !this.mode && !this.lane
    const other = modeNames[this.mode]![this.lane ? 0 : 1]
    const playingOther = modeNames[this.playingMode]![this.lane ? 0 : 1]
    // Playback can modulate Mode. Keep the editor on its authored lane and
    // label the live traces separately whenever the two modes diverge.
    const names = modeNames[this.mode]!
    return html`<div class="strip">
      ${stereo || this.mode !== this.playingMode ? html`<div class="legend">
        <span>${this.playingLane}</span>
        ${playingOther && !this.monitor ? html`<span class="other">${playingOther}</span>` : nothing}
      </div>` : nothing}
      ${stereo ? nothing : html`<div class="legend" role="group" aria-label="Edit curve">
        Edit ${this.laneKey(0, names[0])}${this.laneKey(1, names[1] ?? 'Side / Right')}
      </div>`}
      ${this.mode && this.mastering ? html`<label>
        <input type="checkbox" aria-label="Link band edits"
          aria-description="Apply the control you edit to both curves. Other settings stay independent."
          .checked=${live(this.pairEdits)} @change=${() => {
            this.clearResetScope()
            this.pairEdits = !this.pairEdits
          }}>Link edits
      </label>` : nothing}
      ${this.mode ? html`<div class="row curve-actions">
        <button type="button" class="copy" aria-description="Replace the other curve. Each keeps its own automation."
          @click=${() => this.exchange(false)}>Copy ${this.laneName} to ${other}</button>
        <button type="button" aria-description="Exchange the curves. Each keeps its own automation."
          @click=${() => this.exchange(true)}>Swap curves</button>
      </div>`:nothing}
    </div>`
  }

  private processing() {
    const { at } = this.book
    const engine = at('Engine')
    const oversample = at('Oversample')
    const liveEngine = Math.round(this.settings[engine] || 0)
    const twice = canOversample(liveEngine) && !this.bypass && this.settings[oversample] >= .5
    const delay = this.bypass ? 0 : eqDelay(eqPlan(this.bus, this.book.snapshot(this.settings).data), this.rate)
    return html`<div class="processing" role="group" aria-label="Tideglass processing">
      <strong>TIDEGLASS</strong>
      <div class="field processor">
        <label for="engine">Engine</label>
        ${indexedSelect({
          id: 'engine', label: 'EQ engine', setting: engine,
          hint: 'Minimum phase for playing live. Linear phase keeps frequencies aligned but adds delay. Higher resolution improves bass detail.',
        }, engines, Math.round(this.base[engine]), i => { this.stop(); this.change('Engine', i) })}
        ${this.routing(engine, 'EQ engine')}
      </div>
      ${this.mastering ? html`<div class="field processor">
        <label for="oversample">Oversample</label>
        ${indexedSelect({
          id: 'oversample', label: 'EQ oversampling', setting: oversample,
          disabled: !canOversample(Math.round(this.base[engine])),
          hint: 'Design the filters at twice the sample rate to refine the high end. Playback stays at the mixer rate.',
        }, eqOversampling, Math.round(this.base[oversample]), i => this.change('Oversample', i))}
        ${this.routing(oversample, 'EQ oversampling')}
      </div>` : nothing}
      <button type="button" aria-expanded=${this.memory.open}
        @click=${() => this.memory.toggle()}>My EQs</button>
      <div class="timing">
        <span>${engines[liveEngine]} · ${this.rate / 1000} kHz${twice ? ' × 2' : ''}</span>
        <span>${delay ? (delay * 1000 / this.rate).toFixed(2) + ' ms' : '0 ms'} EQ delay</span>
      </div>
      ${this.memory.render(this.track, this.base, patch => {
        this.chooseLane(0)
        this.tune(patch)
      }, this.allowsFileImports)}
    </div>`
  }

  private filterStrip(disabled: boolean) {
    const { at } = this.book
    return html`<div class="filter-solo" role="group" aria-label="Filter solo">
      <span>Filter solo</span>
      ${bands.map(({ id }, i) => {
        const key = bandID(this.lane, id)
        const on = this.settings[at(`${key}On`)] >= .5
        const hz = Math.round(this.settings[at(`${key}Hz`)])
        const pressed = this.monitor?.filters?.includes(i) ?? false
        return html`<button type="button" aria-label=${'Solo filter ' + (i + 1)}
          aria-description=${'Hear only the selected filters. ' + hz + ' Hz. Escape restores the mix.'}
          style=${'--band:' + bandColors[i]} aria-pressed=${pressed} ?disabled=${disabled || (!on && !pressed)}
          @click=${() => this.filterSolo(i)}>${i + 1}</button>`
      })}
    </div>`
  }
  private huntTools(disabled: boolean) {
    return html`<div class="hunt-tools">
      <button type="button" aria-pressed=${!!this.monitor?.hunt} ?disabled=${disabled}
        aria-label="Hunt frequency" aria-description="Sweep a narrow band by dragging its point. Press again or Escape to end."
        @click=${() => this.solo(true, true)}>Hunt</button>
      <button type="button" aria-pressed=${this.snapOvertones} aria-label="Snap to overtones"
        aria-description="During a hunt, snap to harmonics of the starting frequency."
        @click=${() => { this.snapOvertones = !this.snapOvertones }}>Overtones</button>
      <button type="button" aria-pressed=${this.frequencyLock} aria-label="Lock graph frequency"
        aria-description="Keep frequency fixed while adjusting gain and Q on the graph."
        @click=${() => { this.frequencyLock = !this.frequencyLock }}>Lock Hz</button>
      <form class="reset-scope" @submit=${(e: SubmitEvent) => {
        e.preventDefault()
        const scope = (e.currentTarget as HTMLFormElement).querySelector('select')!
        this.resetBand(scope.selectedIndex + 1)
      }}>
        <select aria-label="Reset scope">
          <option>Band ${this.selected + 1}</option>
          <option>All frequencies</option><option>All gains</option><option>All Q</option><option>All shapes</option>
        </select>
        <button type="submit">Reset</button>
        <button type="button" @click=${() => this.resetBand(6)}>Disable all bands</button>
      </form>
    </div>`
  }

  private chooseShape(shape: number) {
    const field = `${bandID(this.lane, bands[this.selected]!.id)}Type` as const
    if (this.mastering) this.tune(this.bandPatch(this.selected, { [this.book.at(field)]: shape }, true))
    else this.change(field, shape)
  }
  /** The rest appears once the band has somewhere to go. */
  private movement(id: ReturnType<typeof bandID>) {
    const { at } = this.book
    const range = at(`${id}Range`)
    return html`${this.dial(range, 'Range')}
      ${this.base[range] || this.settings[range] ? html`
        ${this.dial(at(`${id}Threshold`), 'Threshold')}
        ${this.dial(at(`${id}Attack`), 'Attack')}
        ${this.dial(at(`${id}Release`), 'Release')}
        ${this.toggle('Spectral', at(`${id}Spectral`))}` : nothing}`
  }
  private comparing() {
    const peers = this.peers?.filter(({ id }) => id !== this.track) ?? []
    if (this.bus !== 'audio' || !peers.length) return nothing
    return html`<label><span>Compare</span>
      ${indexedSelect({ label: 'Compare with a channel', hint: 'Red shows where both channels fight for the same range.' },
        ['Off', ...peers.map(({ name }) => name)], peers.findIndex(({ id }) => id === this.peer) + 1, i => {
          this.endComparison()
          this.peer = peers[i - 1]?.id
        })}
    </label>
    ${this.peer ? html`<button type="button" ?disabled=${!this.comparison?.ready || this.bypass}
      aria-description="Set the bands to give this channel the tone of the other one."
      @click=${() => this.match()}>Match</button>` : nothing}`
  }

  private meter() {
    return html`<third-octave .zoomDb=${this.zoomDb} .scope=${this.view} .pre=${this.pre} .frozen=${this.frozen}></third-octave>`
  }
  private get meterOnly() { return this.display === 'meter' }
  private get octave() { return this.display === 'octave' || this.meterOnly }

  private displayTools() {
    const off = this.display === 'off'
    return html`${this.comparing()}${this.mastering ? html`<label>Zoom
      ${indexedSelect({ label: 'EQ graph zoom', hint: 'Auto keeps the active points in view.' },
        zoomSteps.map(db => db ? '±' + db + ' dB' : 'Auto'), zoomSteps.indexOf(this.zoomDb),
        i => { this.zoomDb = zoomSteps[i]! })}
    </label>` : nothing}
    <label><span>Meter</span>
      <select aria-label="EQ traces" aria-description="Waterfall shows four seconds of sound. Newest at the top, brighter where louder."
        .value=${live(this.display)}
        @change=${(e: Event) => {
          this.display = (e.currentTarget as HTMLSelectElement).value
          this.frozen = false
        }}>
        <option value="waterfall">Waterfall</option>
        <option value="fft">Spectrum</option>
        <option value="wave">Waveform</option>
        <option value="both">Spectrum + wave</option>
        <option value="octave">Third octave</option>
        <option value="meter">Analyzer only</option>
        <option value="off">Off</option>
      </select>
    </label>
    <select aria-label="EQ trace position" aria-description="Watch the signal before or after filtering. This only changes the meter."
      ?disabled=${off}
      @change=${(e:Event)=>{this.pre=(e.currentTarget as HTMLSelectElement).value==='pre'; this.frozen=false}}>
      <option value="pre" .selected=${this.pre}>Before EQ</option><option value="post" .selected=${!this.pre}>After EQ</option>
    </select>
    <label><input type="checkbox" aria-label="Hold traces" aria-description="Freeze the picture while audio continues."
      ?disabled=${!this.view || off}
      .checked=${this.frozen} @change=${(e:Event)=>{this.frozen=(e.currentTarget as HTMLInputElement).checked}}>Hold</label>
    ${this.floating?html`<button type="button" aria-label=${this.expanded?'Compact EQ graph':'Expand EQ graph'}
      aria-description="Resize the response graph in this editor." @click=${()=>this.expand()}>${this.expanded?'Compact':'Expand'}</button>`:nothing}`
  }
  private currentPlot() {
    const s = this.settings
    const lane = this.lane
    const rate = this.rate
    if (!this.plot?.matches(s, rate, lane, this.monitor))
      this.plot = preview(this.bus, this.book, s, rate, lane, this.monitor)
    return this.plot
  }

  /** Auto zoom has to hold a moving band at both ends of its way. */
  private reach(points: readonly TonePoint[]) {
    if (this.bus !== 'audio') return 0
    const { at } = this.book, scale = this.settings[at('Scale')] / 100
    return Math.max(0, ...points.map(({ active, gain, type }, i) => {
      const range = this.settings[at(`${bandID(this.lane, bands[i]!.id)}Range`)]
      return active && range && hasGain(type) ? Math.min(30, Math.abs(gain + range)) * Math.abs(scale) : 0
    }))
  }
  private response(plot: ReturnType<typeof preview>) {
    const { points, frequencies, curve, other } = plot
    return html`<div class="plot">
      <eq-plot studio ?secondary=${this.lane === 1} .points=${points} .selected=${this.selected}
        .scene=${this.sliderVisit} .lane=${this.lane} .editPoints=${this.editPoints}
        .dials=${plot.dials} .responseAt=${plot.responseAt}
        .frequencies=${frequencies} .curve=${curve} .other=${other} .sampleRate=${this.rate}
        .scope=${this.view} .pre=${this.pre} .frozen=${this.frozen}
        .wave=${this.display === 'both' || this.display === 'wave'}
        .fft=${!this.octave && this.display !== 'off' && this.display !== 'wave'}
        .waterfall=${this.display === 'waterfall'}
        .bypass=${this.bypass} .label=${this.name}
        .mastering=${this.mastering} .zoomDb=${this.zoomDb} .scaled=${this.settings[this.book.at('Scale')] / 100} .reach=${this.reach(points)}
        .huntDisabled=${!this.view || this.bypass || !!(this.lane && !this.playingMode)}
        @zoom-eq=${(e: CustomEvent<number>) => { this.zoomDb = e.detail }}
        .frequencyLock=${this.mastering && this.frequencyLock} .hunt=${!!this.monitor?.hunt}
        .snapOvertones=${this.mastering && this.snapOvertones}
        @hunt-band=${this.huntBand} @edit-point=${this.edit}></eq-plot>
    </div>`
  }
  protected override render() {
    const at=this.book.at
    const bus = this.bus
    const s = this.settings
    const saved = this.base
    const band = bands[this.selected]!
    const id = bandID(this.lane, band.id)
    const enabled = saved[at(`${id}On`)] >= 0.5
    const shape = Math.round(saved[at(`${id}Type`)])
    const { gain, limitedQ, fixedQ, q } = filterDetails(shape, this.mastering)
    const playing = filterDetails(Math.round(s[at(`${id}Type`)]), bus === 'audio' && Math.round(s[at('Engine')]) > 0)
    const dormant = this.lane && !this.playingMode
    const solo = this.monitor?.band !== undefined
    // The graph and the audio nodes both stop at 0.49 × sample rate. A stored 20
    // kHz band therefore acts at 15680 Hz at 32 kHz, and can return to 20 kHz at
    // 48 kHz with no edit.
    const limit = Math.round(this.rate * 0.49)
    const clipped = s[at(`${id}Hz`)] > limit
    const status = dormant
      ? 'Second curve stored. Stereo playback only uses the first curve.'
      : this.bypass
        ? 'Dry signal · ' + (s[at('Mix')] ? 'EQ bypassed' : 'EQ mix at zero')
        : this.monitor
          ? (bus === 'chain' ? 'Detector' : 'Monitor') +
            (this.monitor.hunt ? ' hunt · ' : ' solo · ') +
            this.playingLane +
            (solo ? ' · Band ' + (this.selected+1) : '') +
            (this.monitor.filters ? ' · Filters ' + this.monitor.filters.map(i => i + 1).join(', ') : '') +
            ' · Esc to end'
          : !this.view
            ? bus === 'chain'
              ? 'Connect an audio input for live traces.'
              : 'Enable audio and resume for live traces.'
            : clipped
              ? 'Filter limited to ' + limit + ' Hz at this sample rate'
              : this.frozen
                ? 'Traces held · Audio continues'
                : (this.pre ? 'Before EQ' : 'After EQ') + ' · ' + this.view.sampleRate / 1000 + ' kHz'
    const index = this.selected + 1
    const steps = slopes.get(shapes[shape]!.kind)!
    const vertical = gain ? 'Gain' : 'Q'
    const field = at(`${id}${vertical}`)
    const qOptions: DialOptions = {
      range: limitedQ ? [.35, 1.41, .01] : [.05, 20, this.mastering ? .01 : .05],
      exactOnDoubleClick: this.mastering,
    }
    const gainOptions: DialOptions = {
      range: gainRange(this.mastering), exactOnDoubleClick: this.mastering,
    }
    const plot = this.meterOnly ? undefined : this.currentPlot()
    const comparison = plot?.comparison(this.selected)
    const effectiveQ = Math.min(1.41, Math.max(.35, s[at(`${id}Q`)]))
    return html`<article class="case" aria-label=${this.name} ?data-side=${this.lane === 1} ?data-bypass=${this.bypass}
      @select-point=${(event: CustomEvent<number>) => { this.selected = event.detail }}>
      ${this.toolbar()}
      ${bus === 'audio' ? this.processing() : nothing}
      <section class=${this.expanded ? 'expanded' : ''}>
        <div class="analyzer">
          ${this.curveTools()}
          ${plot ? this.response(plot) : nothing}
          ${this.meterOnly ? this.meter() : nothing}
          ${this.mastering && !this.meterOnly ? this.filterStrip(!this.view || this.bypass || !!dormant) : nothing}
          <div class="tools">${this.displayTools()}</div>
        </div>
        <div class="selected">
          <div class="bar">
            <label class="field band">Band · Hz
              ${indexedSelect({
                label: 'EQ band', hint: 'Select one of eight filters. Use the numbered points on the graph to drag frequency and gain.',
              }, bands.map(({ id }, i) => `${i + 1} · ${Math.round(s[at(`${bandID(this.lane, id)}Hz`)])}`),
              this.selected, i => { this.selected = i })}
            </label>
            <div class="field shape">
              <span>Filter</span>
              <div class="shape-choice">
                <face-picker frames .setting=${at(`${id}Type`)} .label=${'Band ' + index + ' filter'}
                  .options=${filterKinds[shape]!} .value=${String(shape)}
                  hint="Choose a bell, shelf, notch, band-pass or cut."
                  @choose=${(event: CustomEvent<string>) => this.chooseShape(Number(event.detail))}></face-picker>
                ${indexedSelect({
                  label: 'Band ' + index + ' slope', hint: 'How steep the filter falls.', disabled: steps.length < 2,
                }, steps.map(({ slope }) => slope + ' dB/oct'), steps.findIndex(step => step.index === shape),
                i => this.chooseShape(steps[i]!.index))}
              </div>
              ${this.routing(at(`${id}Type`),'Band '+index+' shape')}
            </div>
            <div class="field active">
              <div class="audition">
                <label><input data-setting=${at(`${id}On`)} aria-description="Bypass this band's filter and keep its settings."
                  aria-label=${'Mute band '+index} type="checkbox" .checked=${live(!enabled)}
                  @change=${()=>{ this.stop(); this.tune(this.bandPatch(this.selected, { [at(`${id}On`)]: enabled ? 0 : 1 })) }}>Mute</label>
                <label><input type="checkbox" aria-label=${'Solo band '+index}
                  aria-description=${this.bus==='chain'?'Isolate this frequency range for the detector.':'Hear the selected frequencies on this channel. Escape restores the mix.'}
                  .checked=${live(solo && !this.monitor?.hunt)} ?disabled=${!this.view || this.bypass || !!dormant}
                  @change=${()=>this.solo(true)}>Solo</label>
              </div>
              ${this.routing(at(`${id}On`),'Band '+index+' enabled')}
            </div>
          </div>
          <div class="band-dials" role="group" aria-label=${this.laneName + ' band ' + index} @tune=${this.editDial}>
            <strong>${this.laneName} · Band ${index}</strong>
            ${this.dial(at(`${id}Hz`), 'Frequency',
              { kilohertz: this.mastering, exactOnDoubleClick: this.mastering })}
            <div class="field level">
              ${fixedQ && !gain ? html`<span class="fixed-q">Fixed Q</span>` : this.dial(field, vertical, gain ? gainOptions : qOptions)}
            </div>
            ${gain && q ? this.dial(at(`${id}Q`), 'Q', qOptions) : nothing}
            ${gain && bus === 'audio' ? this.movement(id) : nothing}
          </div>
          ${this.mastering ? this.huntTools(!this.view || this.bypass || !!dormant) : nothing}
          ${limitedQ ? html`<span class="q-range">Q ${effectiveQ.toFixed(2)} · 0.35–1.41</span>` : nothing}
        </div>
      </section>
      ${this.octave && !this.meterOnly ? this.meter() : nothing}
      ${comparison ? html`<div class="resolution" role="group" aria-label="Response at band center">
        <span>At ${comparison.hz} Hz · ${engines[comparison.engine]} ${comparison.linear.toFixed(2)} dB
          · Minimum ${comparison.direct.toFixed(2)} dB</span>
        <button type="button" aria-description="Change phase for the entire EQ, including both curves. Undo restores the previous engine."
          @click=${() => { this.stop(); this.change('Engine', 1) }}>Use minimum phase</button>
      </div>` : nothing}
      <div class="readout">
        <small role="status" class=${this.monitor || this.bypass ? 'monitoring' : ''}>${status}</small>
        ${this.mastering ? html`<small class="info">${this.playingLane} · ${index} ${playing.label}
          · ${Math.round(s[at(`${id}Hz`)])} Hz
          ${playing.gain ? '· ' + s[at(`${id}Gain`)].toFixed(2) + ' dB' : ''}
          ${playing.q ? '· Q ' + (playing.limitedQ ? effectiveQ : s[at(`${id}Q`)]).toFixed(2) : ''}
          · Out ${s[at('Trim')].toFixed(1)} dB</small>` : nothing}
        <small>${this.mastering ? 'Ctrl-drag to hunt · Shift for Q or overtones · Alt locks Hz · Try 6k8' : 'Shift for fine edits · Alt-drag for Q'}</small>
      </div>
      <div class="dials">
        <div class="global">
          ${this.dial(at('LowCut'), 'Low cut')}
          ${this.dial(at('HighCut'), 'High cut')}
          ${this.dial(at('Scale'), 'Gain scale')}
          ${this.dial(at('Adaptive'), 'Adaptive Q')}
          ${this.mode === 1 ? this.dial(at('Width'), 'M/S width') : nothing}
          ${this.dial(at('Trim'), 'Trim', { exactOnDoubleClick: this.mastering })}
          ${this.dial(at('Mix'), 'Mix')}
        </div>
      </div>
    </article>`
  }
}
customElements.define('eq-studio', Equalizer)
