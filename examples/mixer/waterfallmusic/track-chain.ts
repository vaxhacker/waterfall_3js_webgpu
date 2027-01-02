import { isField } from '@waterfallsim/studio/ui/catalog'
import { deviceControl, landOn } from '@waterfallmusic/sdk/explorer-jump'
import { deviceControls } from '@waterfallmusic/sdk/explorer-controls'
import { sourceKey } from '@waterfallmusic/sdk/sequence'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import { revealInstrument } from '@waterfallsim/studio/ui/instrument-jump'
import type { InstrumentView } from '@waterfallsim/studio/ui/instrument-view'
import type { RackDevice } from '@waterfallsim/studio/ui/rack-device'
import { revealEffect } from '@waterfallsim/studio/ui/reveal-effect'
import { html, noChange, nothing, type PropertyValues } from 'lit'
import { AsyncDirective, directive } from 'lit/async-directive.js'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
import { live } from 'lit/directives/live.js'
import { repeat } from 'lit/directives/repeat.js'
import '@waterfallsim/studio/ui/rack-device'
import '@waterfallsim/studio/ui/stereo-meter'
import { sampleTogether, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import type { RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import {
  addable,
  addTo,
  type ChainPlace,
  canBypass,
  canMoveTo,
  canRemove,
  deviceReader,
  devicesOn,
  isSource,
  laneOf,
  onStrip,
  parseKey,
  placeExists,
  placeLabel,
  sharedWith,
  stripOf,
} from '@waterfallmusic/sdk/chain-place'
import {
  canShowSource,
  ChainLevels,
  type NoteSource,
  noteSources,
  type Tap,
} from '@waterfallmusic/sdk/chain-signal'
import '@waterfallmusic/sdk/channel-strip'
import '@waterfallmusic/sdk/device-browser'
import { channelHeading, channelTitles } from '@waterfallmusic/sdk/channel-title'
import '@waterfallmusic/sdk/column-stack'
import type { DeviceChoice, MusicAddDevice } from '@waterfallmusic/sdk/device-browser'
import type { ChainApp, DeviceWindow, DeviceWindows } from '@waterfallmusic/sdk/device-windows'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { rackStyles } from '@waterfallmusic/sdk/devices/styles'
import { isBasic } from '@waterfallmusic/sdk/midi-effects'
import type { MusicNoteMeter } from '@waterfallmusic/sdk/note-meter'
import '@waterfallmusic/sdk/note-meter'
import { catalogPreview } from '@waterfallmusic/sdk/catalog-stage'
import { trackFit } from '@waterfallmusic/sdk/device-fit'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { DevicePrograms, pickerProgramNames, pickerProgramsFor, takeOff } from '@waterfallmusic/sdk/programs'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { type DeviceContext, prepareDeviceView, scenes } from '@waterfallmusic/sdk/track-device-view'
import { trackDevices, type DeviceKind, type TrackDevice } from '@waterfallmusic/sdk/track-devices'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import mixerStyles from './midi-mixer.css'
import { audioPlate, midiPlate } from '@waterfallmusic/sdk/mixer-plate'
import styles from './track-chain.css'

const audioRack = `${scenes};${audioPlate}`
const midiRack = `${scenes};${midiPlate}`
const effects: readonly DeviceKind[] = ['effect']

// A playback sample only changes the open faces. Let Lit update those parts
// in place, without rebuilding the picker, preset menus and device list.
const liveFace = directive(
  class extends AsyncDirective {
    private faces: Set<() => void> | undefined
    private draw!: ReturnType<typeof prepareDeviceView>
    private readonly refresh = () => this.setValue(this.draw())
    render(faces: Set<() => void> | undefined, draw: ReturnType<typeof prepareDeviceView>) {
      this.draw = draw
      if (faces !== this.faces) {
        this.faces?.delete(this.refresh)
        this.faces = faces
        if (this.isConnected) faces?.add(this.refresh)
      }
      return draw()
    }
    protected override disconnected() {
      this.faces?.delete(this.refresh)
    }
    protected override reconnected() {
      this.faces?.add(this.refresh)
    }
  },
)
type TapMeter = MusicNoteMeter & { tap?: Tap }

function windowKey(open: () => void) {
  const label = 'Open the device chain in its own window'
  return html`<button type="button" class="square" aria-label=${label} title=${label}
    @click=${open}>${icon('open', 15)}</button>`
}

/** Where the devices with one copy for the whole song are now. */
function locations(project: MusicProject, place: ChainPlace) {
  if (typeof place !== 'number') return new Map<string, string>()
  const titles = channelTitles(project)
  const away = new Map<string, string>()
  for (const n of project.tracks.midi) {
    if (n === place) continue
    for (const { entry } of trackDevices(project, n, false))
      if (entry.scope === 'song') away.set(entry.key, channelHeading(project, n, titles.get(n)))
  }
  return away
}

/** One button that adds any device. It stands over the falls while nothing is
 * here. It is one element all along, so the first device leaves its picker open. */
function adder(
  transport: MusicTransport,
  place: ChainPlace,
  context: DeviceContext | undefined,
  add: (choice: DeviceChoice) => void,
  target?: string,
) {
  const { project } = transport
  const bus = typeof place !== 'number'
  // Every existing track or strip accepts repeat devices. Only resolve
  // the available choices when the picker actually opens.
  const entries = () => addable(place, project)
  return html`<music-add-device .groupEQ=${true} .entries=${entries} .kinds=${bus ? effects : undefined} .target=${target ?? placeLabel(project, place)}
    .locations=${() => locations(project, place)}
    .preview=${(key: string, program?: string) => catalogPreview(transport, place, key, context, program)}
    .programs=${(key: string) => pickerProgramsFor(place, key)} .names=${(key: string) => pickerProgramNames(place, key)} .fit=${typeof place === 'number' ? trackFit(project, place) : undefined}
    @add-device=${(event: CustomEvent<DeviceChoice>) => {
      event.stopPropagation()
      add(event.detail)
    }}></music-add-device>`
}

/** The strip and its device list share one bar in the mixer. */
export function stripTools(
  transport: MusicTransport,
  track: TrackId,
  context: DeviceContext,
  windows: DeviceWindows,
  add: (choice: DeviceChoice) => void,
) {
  const open = () => void windows.open(track)
  if (windows.isOut(track)) return html`<button type="button" @click=${open}>Show window</button>`
  if (!placeExists(transport.project, track)) return nothing
  return html`${adder(transport, track, context, add)}${windowKey(open)}`
}

/** What a person did with the devices of a song in this session. */
interface Views {
  readonly folded: Set<string>
  /** Opened by hand, so adding another device leaves it open. */
  readonly kept: Set<string>
  /** The devices each chain had when it was last drawn. */
  readonly seen: Map<ChainPlace, ReadonlySet<string>>
}
const sessions = new WeakMap<object, Views>()
// A replacement track can have the same device uids.
const viewKey = ({ uid, id }: TrackDevice) => uid + '/' + id
function viewsOf(project: MusicProject) {
  const views = sessions.get(project.scene) ?? { folded: new Set(), kept: new Set(), seen: new Map() }
  sessions.set(project.scene, views)
  return views
}

/** The devices of one MIDI track, in the order the signal passes them. The
 * mixer shows the selected track. A window stays on its own. With a `bus` it
 * shows the effects of that audio strip, return or Master instead.
 *
 * @fires open-note-source {@link NoteSource}, when another view has to show it
 */
export class MusicTrackChain extends SequencePanel {
  static override properties = {
    ...SequencePanel.properties,
    project: { attribute: false },
    transport: { attribute: false },
    channel: { type: Number },
    bus: { attribute: false },
    windows: { attribute: false },
    app: { attribute: false },
    context: { attribute: false },
    input: { attribute: false },
    windowed: { type: Boolean, reflect: true },
    only: { attribute: false },
    shut: { state: true },
    inspected: { state: true },
    refusal: { state: true },
  }
  static override styles = [mixerStyles, rackStyles, styles]
  declare project: MusicProject
  declare transport: MusicTransport
  declare channel: number
  declare bus?: TrackId | undefined
  /** Lets a device, or the chain, open in a window of its own. */
  declare windows?: DeviceWindows | undefined
  /** The app whose window this chain is a part of, if other views may point there. */
  declare app?: ChainApp | undefined
  declare context?: DeviceContext | undefined
  declare input?: MidiInputs | undefined
  /** This view fills a window. */
  declare windowed: boolean
  /** Show one device, by uid, and leave out the rest of the chain. */
  declare only?: string | undefined
  /** The device in this window shows its bar only. The chain has its own state. */
  declare private shut?: boolean
  declare private inspected: { uid: string; key: string; scene: MusicProject['scene'] } | undefined
  /** Why the last device could not be added. */
  declare private refusal?: string
  private readonly presets = new DevicePrograms(this)
  private levels?: ChainLevels
  private readonly faces = new Set<() => void>()
  private readonly cursors = new Set<() => void>()
  private meters: NodeListOf<TapMeter> | undefined
  private subscription: AbortController | undefined
  private drawn = 0
  private stale = true
  private sources: readonly NoteSource[] = []
  // A single snapshot for automatic folding and drawing. Gesture handlers
  // still look up current devices, even between an edit and its next render.
  private rows: readonly TrackDevice[] = []
  private tapOrder: readonly string[] | undefined
  private fallback = ''
  /** The devices that another window draws. */
  private out: ReadonlyMap<string, DeviceWindow> = new Map()
  private wide = false
  private readonly observer = new ResizeObserver(() => {
    // A hidden view keeps the last width for its folding policy.
    if (this.offsetWidth) this.wide = this.offsetWidth >= 1160
  })

  constructor() {
    super()
    new VisibleMeter(
      this,
      40,
      () =>
        !!this.transport?.playing && (this.cursors.size > 0 || this.faces.size > 0 || this.taps.length > 0),
      this.tick,
      undefined,
      sampleTogether,
    )
  }
  private revisiting = false
  private readonly renew = () => {
    this.revisiting ||= !!this.project?.revisiting
    this.stale = true
    this.requestUpdate()
  }
  private subscribe() {
    this.subscription?.abort()
    if (!this.isConnected || !this.transport) return
    this.stale = true
    this.subscription = new AbortController()
    const { signal } = this.subscription
    const watch = (target: EventTarget | undefined, ...events: string[]) => {
      for (const event of events) target?.addEventListener(event, this.renew, { signal })
    }
    watch(this.project, 'change', 'tracks', 'audio-name')
    watch(this.project.sequence, 'change', 'pattern-edit', 'generator-patch', 'channel-name')
    watch(this.transport, 'change')
    watch(this.windows, 'change')
    this.levels = new ChainLevels(this.project.sequence)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.stale = true
    this.subscribe()
    this.observer.observe(this)
  }
  override disconnectedCallback() {
    this.observer.disconnect()
    this.subscription?.abort()
    if (this.app) this.windows?.hosted(this.app)
    super.disconnectedCallback()
  }
  protected override updated() {
    if (this.app && this.isConnected) this.windows?.hosted(this.app, this.place)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    this.meters = undefined
    this.tapOrder = undefined
    if (changed.has('project')) this.sequence = this.project.sequence
    super.willUpdate(changed)
    const moved = changed.has('channel') || changed.has('bus')
    if (moved) this.refusal = ''
    if (changed.has('project') || changed.has('transport') || changed.has('windows')) this.subscribe()
    const away = this.only === undefined && !this.windowed && this.windows?.isOut(this.place)
    this.rows = away || !this.project ? [] : this.devices
    if (!this.stale && !moved && !changed.has('only') && !changed.has('windowed')) return
    this.stale = false
    this.notice()
    this.revisiting = false
    if (this.only !== undefined) return
    this.out = this.windows?.elsewhere(this.place, this.windowed) ?? new Map()
    const { project, channel } = this
    if (this.bus || (!this.windowed && this.windows?.isOut(channel)) || !placeExists(project, channel)) return
    this.sources = noteSources(project, channel)
    this.fallback = channelTitles(project).get(channel)!
  }

  /** A device that somebody just added, here or from another menu, opens. In a
   * narrow view the others fold, except the ones a person opened, so the chain
   * stays short. */
  private notice() {
    // Only the view drawing this stack knows how much room it has.
    // Neither a single editor nor the old mixer's Show window button
    // should consume the addition before the detached chain sees it.
    if (this.only !== undefined || (!this.windowed && this.windows?.isOut(this.place))) return
    const { folded, kept, seen } = viewsOf(this.project)
    const uids = this.rows.map(viewKey)
    const known = seen.get(this.place)
    seen.set(this.place, new Set(uids))
    if (this.revisiting || !known || !uids.some(uid => !known.has(uid))) return
    for (const uid of uids)
      if (!known.has(uid)) folded.delete(uid)
      else if (!this.wide && !kept.has(uid)) folded.add(uid)
  }

  private get taps() {
    this.meters ??= this.renderRoot.querySelectorAll<TapMeter>('[data-tap]')
    return this.meters
  }
  private readonly tick = () => {
    if (!this.levels || this.isUpdatePending) return
    if (this.taps.length) {
      const sample = this.levels.sample(this.channel, this.transport.elapsed)
      for (const meter of this.taps) meter.value = meter.tap ? sample(meter.tap) : 0
    }
    if (!this.transport.playing) return
    // Reuse the visible meter's 40 ms pulse. Waiting for the slower rack
    // refresh moved the playhead nearly a sixteenth at a time at 120 BPM.
    // One Wave only touches its moving markers, even in the Warp view.
    for (const refresh of this.cursors) refresh()
    if (!this.faces.size) return
    const now = performance.now()
    if (now - this.drawn < 110) return
    this.drawn = now
    for (const refresh of this.faces) refresh()
  }

  private get place(): ChainPlace {
    return this.bus ?? this.channel
  }
  private get devices() {
    if (!this.bus && this.only === undefined && this.windows?.openAudio)
      return trackDevices(this.project, this.channel, false)
    return devicesOn(this.project, this.place)
  }
  private fold(device: TrackDevice, folded: boolean) {
    const uid = viewKey(device)
    const views = viewsOf(this.project)
    views.folded[folded ? 'add' : 'delete'](uid)
    views.kept[folded ? 'delete' : 'add'](uid)
    this.requestUpdate()
  }

  private install(key: string) {
    this.refusal = ''
    try {
      return addTo(this.project, this.place, key)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      this.refusal = error.message
      return
    }
  }
  /** Put a device here and show it. A song can refuse one and says why. */
  async add({ key, program }: DeviceChoice) {
    const uid = this.install(key)
    if (uid === undefined) return
    const added = devicesOn(this.project, this.place).find(device => device.uid === uid)
    if (program !== undefined && added) this.presets.view(added)?.load(program)
    // Steps that a generator had replaced were here all along.
    if (added) viewsOf(this.project).folded.delete(viewKey(added))
    this.renew()
    if (!this.bus && added?.bus && this.windows?.openAudio) return this.windows.openAudio(this.channel, uid)
    await this.show(uid)
  }
  private async show(uid: string, whole = true, current = () => true) {
    await this.updateComplete
    const row = this.row(uid)
    await row?.updateComplete
    if (!row?.isConnected || !current()) return
    row.reveal()
    if (!whole) return
    // The face fills in after its title bar. Without a second look, a tall
    // instrument would show nothing but that bar at the bottom of the mixer.
    this.ownerDocument.defaultView?.requestAnimationFrame?.(() => {
      if (row.isConnected && current())
        row.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    })
  }
  private row(uid: string) {
    return Array.from(this.renderRoot.querySelectorAll<RackDevice>('rack-device')).find(
      row => row.dataset.uid === uid,
    )
  }
  /** Unfold a device and bring it into view, in the window that has it. Without
   * `whole` the caller goes on to one of its settings. */
  private async find(device: TrackDevice, whole = true, current = () => true) {
    const { uid } = device
    const drawn = this.only === undefined ? this.out.get(uid) : undefined
    if (drawn) {
      await this.windows?.focus(drawn.id, (chain, active) => chain.find(device, whole, active))
      return
    }
    if (this.only !== undefined) this.shut = false
    else viewsOf(this.project).folded.delete(viewKey(device))
    this.requestUpdate()
    await this.show(uid, whole, current)
  }
  /** Bring the device that plays the notes into view. */
  openSource(source: NoteSource) {
    const { uid, channel } = source
    if (!canShowSource(source, this.project)) return
    if (channel !== this.channel || !uid) return emit(this, 'open-note-source', source)
    // A source that went away while this track opened cannot be found by asking the mixer again.
    const device = this.devices.find(device => device.uid === uid)
    if (!device) return
    if (!this.elsewhere(chain => chain.openSource(source))) void this.find(device)
  }
  /** Do this in the window of the whole chain, when it is in one. */
  private elsewhere(ready: (chain: MusicTrackChain) => unknown) {
    if (this.windowed || !this.windows?.isOut(this.place)) return false
    void this.windows.open(this.place, undefined, ready)
    return true
  }
  /** Open the picker at a device, or at a folder such as `midi/Melodies`.
   * Nothing is added until somebody picks it. */
  async pick(at: string): Promise<(() => void) | undefined> {
    await this.updateComplete
    if (!this.windowed && this.windows?.isOut(this.place)) {
      let close: (() => void) | undefined
      await this.windows.open(this.place, undefined, async chain => {
        close = await chain.pick(at)
      })
      return close
    }
    // In a hosted audio strip the picker sits in the mixer's title bar.
    const host = this.getRootNode()
    const root = this.bus && this.app && host instanceof ShadowRoot ? host : this.renderRoot
    const picker = root.querySelector<MusicAddDevice>('music-add-device')
    await picker?.show(at)
    return picker?.closer()
  }
  async showDevices() {
    await this.updateComplete
    if (this.elsewhere(chain => chain.showDevices())) return
    this.renderRoot.querySelector('.rack')?.scrollIntoView({ block: 'start', inline: 'nearest' })
  }
  /** Reveal the added effect, or the first insert on a normal jump. Keep the
   * remaining folds intact. A popped-out editor stays in its own window. */
  async revealAudio(uid: string | undefined, current: () => boolean) {
    await this.updateComplete
    if (!this.bus || !this.isConnected || !current()) return
    const devices = this.devices
    const target = devices.find(device =>
      uid === undefined ? !this.out.has(device.uid) : device.uid === uid,
    )
    if (target) await this.find(target, true, current)
    else this.renderRoot.querySelector('.rack')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  /** Jump to the output. An embedded SDK chain without a mixer still shows its own effects. */
  async showOutput() {
    if (this.windows?.openAudio) return this.windows.openAudio(this.channel)
    await this.updateComplete
    if (this.elsewhere(chain => chain.showOutput())) return
    const line = this.renderRoot.querySelector<HTMLElement>('.divider')
    line?.scrollIntoView({ block: 'start', inline: 'nearest' })
    line?.focus({ preventScroll: true })
  }
  /** Native Music controls have local names, scoped by the window's UID. */
  async revealDeviceControl(key: string, label: string, current: () => boolean) {
    if (!this.only || !current()) return false
    this.shut = false
    this.inspected = undefined
    await this.updateComplete
    const row = this.row(this.only)
    if (!row || !current()) return false
    // Effect copies share the dial names but own their own editable frame.
    const slot = this.project.copies[this.only]
    if (slot && 'effect' in slot && isField(key)) {
      const found = await this.revealDeviceField(key, current)
      if (found || !current()) return found
    }
    if (await deviceControl(row, key, label, current)) return true
    if (!current() || !row.isConnected) return false
    // Some graphical faces only expose an edit by changing the saved mode
    // or lane first. Keep that state intact and show its exact editor here.
    this.inspected = { uid: this.only, key, scene: this.project.scene }
    await this.updateComplete
    return landOn(row.querySelector('.inspected .field'), current)
  }
  private inspect(device: TrackDevice) {
    const { inspected } = this
    if (!inspected || inspected.uid !== device.uid || inspected.scene !== this.project.scene) return nothing
    const field = deviceControls(this.project, device).find(c => c.key === inspected.key)
    if (!field) return nothing
    return html`<div class="inspected">
      <div class="field" data-control=${field.key}>${field.view()}</div>
      <button
        type="button"
        aria-label="Close parameter"
        @click=${() => {
          this.inspected = undefined
        }}
      >
        ${icon('close', 16)}
      </button>
    </div>`
  }
  /** Explorer opens one device by uid. Unfold its face even if its window was already open. */
  async revealDeviceField(field: Field, current: () => boolean) {
    if (this.only === undefined) return
    this.shut = false
    this.inspected = undefined
    await this.updateComplete
    if (!current()) return
    const view = this.renderRoot.querySelector<InstrumentView>('instrument-view')
    if (view) return revealInstrument(view, view.app, field, () => this.project.settings, current)
    const reverb = this.renderRoot.querySelector('reverb-device')
    return revealEffect(this, field, reverb ? 'reverb-device' : undefined)
  }
  /** Bring a setting of an effect into view. An effect that is not here is
   * offered in the picker. */
  async revealSetting(key: string, field: Field) {
    await this.updateComplete
    if (this.elsewhere(chain => chain.revealSetting(key, field))) return true
    const device = this.devices.find(({ entry, uid }) => entry.key === key && !this.project.copies[uid])
    if (!device) {
      await this.pick(key)
      return false
    }
    const drawn = this.only === undefined ? this.out.get(device.uid) : undefined
    if (drawn) {
      await this.windows?.focus(drawn.id, chain => chain.revealSetting(key, field))
      return true
    }
    await this.find(device, false)
    return revealEffect(this, field)
  }
  private breakOut(uid?: string) {
    const drawn = uid !== undefined && this.out.get(uid)
    void (drawn ? this.windows?.focus(drawn.id) : this.windows?.open(this.place, uid))
  }

  /** Where to read the notes that leave a device. Undefined when nothing can
   * tell them from the notes of its neighbour. */
  private tap(devices: readonly TrackDevice[], index: number): Tap | undefined {
    const { sequence } = this.project
    const device = devices[index]!
    const { bank, id } = parseKey(device.entry.key)
    if (isSource(device)) {
      const lane = laneOf(device)
      const { pianoRoll, feed } = sequence.routeSummary(lane)
      const overlay = sequence.overlays(lane)
      if (bank === 'roll' && !overlay) return pianoRoll ? { lane } : undefined
      if (bank === 'roll' && !pianoRoll) return
      const { drawn, placed, mixed: implicit } = sequence.sourceSummary(lane)
      // Implicit voices still enter together. There is no separate PX tap.
      if (bank === 'px' && implicit) return
      const replacement = pianoRoll && !overlay
      if (replacement && (bank === 'px' || drawn.includes(id))) return
      if (feed && !replacement && bank === 'px' && !sequence.lite(lane)) return
      if (placed || overlay) return this.tapAfter(sourceKey(lane, id || bank))
      const next = devices[index + 1]
      // Steps and a generator beside them play as one part. A take or a
      // monitored input speaks over both.
      const mixed = next && isSource(next) && next.entry.key !== 'roll' && laneOf(next) === lane
      const covered = replacement || feed
      return mixed || covered ? undefined : { lane }
    }
    if (bank !== 'chain' || (device.entry.kind !== 'midi' && !deviceBank.get(id)?.process)) return
    // The chain can draw a note tool ahead of its stored place. Ask by that.
    return this.tapAfter(device.chainId ?? id)
  }
  private tapAfter(id: string): Tap | undefined {
    this.tapOrder ??= this.sequence.noteOrder(this.channel)
    const at = this.tapOrder.indexOf(id)
    return at < 0 ? undefined : { before: this.tapOrder[at + 1] }
  }

  /** The bar and face of one device. `group` is the part of the chain it can move in. */
  private device(
    device: TrackDevice,
    devices: readonly TrackDevice[],
    group: readonly TrackDevice[],
    name: string,
  ) {
    const index = devices.indexOf(device)
    const { uid, entry, bypassed } = device
    const { title, key } = entry
    const alone = this.only !== undefined
    const drawn = alone ? undefined : this.out.get(uid)
    const out = !!drawn
    const folded = alone ? !!this.shut : out || viewsOf(this.project).folded.has(viewKey(device))
    const tap = this.tap(devices, index)
    // Constellation, generator and piano roll panels have their own visible playback
    // clocks. Basic MIDI controls only change on edits. All still draw on renew.
    const { bank, id } = parseKey(key)
    const refresh =
      (bank === 'constellation' && bypassed) ||
      (bank !== 'constellation' &&
        bank !== 'generator' &&
        bank !== 'roll' &&
        !(bank === 'chain' && isBasic(id)))
    const updates = bank === 'chain' && id === 'onewave' && !bypassed ? this.cursors : this.faces
    // Beside the × that closes a device's own window, a second one would only be hit by mistake.
    const removable = !alone && canRemove(device)
    const presets = this.presets.view(device)
    // End goes to the last legal slot. A lone instrument below the MIDI
    // devices has nowhere to move, so it needs no drag handle.
    const last =
      alone || device.index === undefined
        ? -1
        : (group
            .filter(d => d.moveGroup === device.moveGroup && d.bus === device.bus)
            .map(d => d.index ?? -1)
            .findLast(i => i >= 0 && i !== device.index && canMoveTo(device, i)) ?? -1)
    const offset = last < 0 ? undefined : device.index
    // A second click, a move or even a replacement track can precede the next render.
    const { project, place } = this
    const read = deviceReader(project, device)
    const current = (event: Event) => {
      if (!(event.currentTarget as RackDevice).isConnected || this.project !== project) return
      if (this.place === place) return read()
    }
    return html`<rack-device role="region" data-group=${stripOf(device) ?? 'notes'} data-uid=${uid} data-device=${key.slice(key.indexOf(':') + 1)}
      aria-label=${`${name} · ${title}`} .heading=${title} .number=${index + 1}
      .moveGroup=${device.moveGroup} .offset=${offset} .canMoveTo=${device.canMoveTo}
      .length=${offset === undefined ? 0 : Math.max(offset, last) + 1}
      .folded=${folded} .windowed=${true} .power=${canBypass(device) ? !bypassed : undefined} .removable=${removable}
      .program=${presets?.program} .programs=${presets?.programs} .programActions=${presets?.actions}
      .brokenOut=${alone || !this.windows ? undefined : out}
      @fold-device=${(e: CustomEvent<boolean>) => {
        // The controls of this device are in its window.
        if (out) this.breakOut(uid)
        else if (alone) this.shut = e.detail
        else this.fold(device, e.detail)
      }}
      @remove-device=${(e: Event) => {
        const row = current(e)
        if (removable && row && canRemove(row)) takeOff(row)
      }}
      @move-device=${(e: CustomEvent<number>) => {
        const row = current(e)
        if (row && canMoveTo(row, e.detail)) row.moveTo?.(e.detail)
      }}
      @power-device=${(e: Event) => {
        const row = current(e)
        if (row && canBypass(row)) row.setBypassed(!row.bypassed)
      }}
      @step-program=${(e: CustomEvent<1 | -1>) => current(e) && presets?.step(e.detail)}
      @choose-program=${(e: CustomEvent<string>) => current(e) && presets?.load(e.detail)}
      @program-action=${(e: CustomEvent<string>) => current(e) && presets?.act(e.detail, e.currentTarget as RackDevice)}
      @break-out=${() => this.breakOut(uid)}>
      <div slot="status" class="state">${
        drawn
          ? html`<span class="out">${
              drawn.chain === undefined
                ? 'In its own window'
                : 'Open in ' + (drawn.app ?? placeLabel(this.project, drawn.chain))
            }</span>`
          : nothing
      }${this.sharing(device)}${this.level(device)}${
        tap === undefined
          ? nothing
          : html`<music-note-meter data-tap .tap=${tap} .value=${this.transport.playing ? noChange : live(0)}
              .label=${title + ' notes out'} .tone=${'out'}></music-note-meter>`
      }</div>
      ${
        out
          ? nothing
          : html`<div class="face" ?data-off=${bypassed}>${alone ? this.inspect(device) : nothing}${guard(
              folded ? [uid] : [{}],
              () =>
                liveFace(
                  folded || !refresh ? undefined : updates,
                  prepareDeviceView(this.project, this.transport, device, this.context),
                ),
            )}</div>`
      }
    </rack-device>`
  }
  /** An effect works on everything its strip carries. */
  private sharing(device: TrackDevice) {
    const others = this.bus ? [] : sharedWith(device)
    return others.length
      ? html`<span class="shared">Also changes MIDI ${others.map(n => String(n).padStart(2, '0')).join(', ')}</span>`
      : nothing
  }
  /** Every strip effect has a tap behind it. */
  private level(device: TrackDevice) {
    const track = stripOf(device)
    if (!track) return nothing
    if (device.index === undefined) return nothing
    const { title, key } = device.entry
    const stage = this.project.copies[device.uid]
      ? (`host:${device.uid}` as const)
      : key.startsWith('strip:')
        ? (key.slice(6) as RackEffect)
        : (`host:${key}` as const)
    return html`<stereo-meter compact .bus=${track} .stage=${stage} .label=${title + ' output'}
      title=${title + ' output · L/R peak in dBFS'} .reader=${this.reader}></stereo-meter>`
  }
  private get reader() {
    const { audio } = this.project
    return this.transport.playing && audio.enabled ? audio.meterLevels : undefined
  }
  private header(name: string) {
    const { project, windows, bus } = this
    if (bus && this.app)
      return this.refusal ? html`<p class="reason" role="status">${this.refusal}</p>` : nothing
    const sources = bus ? [] : this.sources
    return html`<div class="rackbar">
      ${this.windowed ? nothing : html`<h2>${bus ? name : 'Device chain'}</h2>`}
      <div class="from">${sources.length ? html`<span>Notes from</span>` : nothing}${sources.map(source =>
        source.channel === undefined
          ? html`<b>${source.title}</b>`
          : html`<button type="button" aria-label=${`Show ${source.title}, the note source`}
              @click=${() => this.openSource(source)}>${source.title}${source.empty ? html` <small>empty</small>` : nothing}</button>`,
      )}</div>
      <p class="reason" role="status">${this.refusal}</p>
      <div class="keys">${adder(this.transport, this.place, this.context, choice => void this.add(choice), bus ? name : channelHeading(project, this.channel, this.fallback))}${windows && !this.windowed ? windowKey(() => this.breakOut()) : nothing}</div>
    </div>`
  }
  /** Where the notes end and the audio begins, with the level that arrives there. */
  private output(strip: TrackId) {
    const label = placeLabel(this.project, strip)
    return html`<div class="divider" tabindex="-1"><span>${label}</span>
      <stereo-meter compact .bus=${strip} .stage=${'Source'} .label=${label + ' input'}
        title=${`All the audio that enters ${label} · L/R peak in dBFS`} .reader=${this.reader}></stereo-meter></div>`
  }

  /** Keep title bars, editors and the audio divider in signal order at every width. */
  private stack(devices: readonly TrackDevice[], name: string) {
    const { bus } = this
    // The strip behind the notes, or the one that this chain is about.
    const strip = bus || this.windows?.openAudio ? undefined : this.project.destination(this.channel)
    type Row = { device: TrackDevice; group: readonly TrackDevice[] } | { strip: TrackId }
    const part = (group: readonly TrackDevice[]): Row[] => group.map(device => ({ device, group }))
    const rows = [
      ...part(devices.filter(device => !onStrip(device))),
      ...(strip ? [{ strip }] : []),
      ...part(devices.filter(onStrip)),
    ]
    return html`<column-stack>${repeat(
      rows,
      row => ('device' in row ? viewKey(row.device) : 'line:' + row.strip),
      row => ('device' in row ? this.device(row.device, devices, row.group, name) : this.output(row.strip)),
    )}</column-stack>`
  }

  protected override render() {
    const { project, place } = this
    if (!project || !this.transport || !placeExists(project, place)) return nothing
    // Drafts and the open picker belong to the track that opened them.
    return keyed(place + '/' + project.trackId(place), this.rack())
  }
  private rack() {
    const { project, transport, channel, bus, input, only, rows: devices } = this
    // A strip name can depend on all of its inputs. Resolve it once for the stack.
    const name = bus ? placeLabel(project, bus) : 'MIDI channel ' + channel
    const label = name + ' device chain'
    const art = bus ? audioRack : midiRack
    if (only !== undefined) {
      const shown = devices.filter(({ uid }) => uid === only)
      return html`<section class="rack" style=${art}>${repeat(shown, viewKey, device => this.device(device, devices, shown, name))}</section>`
    }
    if (bus && this.app && this.windows?.isOut(this.place)) return nothing
    if (!this.windowed && this.windows?.isOut(this.place))
      return html`<section class="rack" aria-label=${label} style=${art}><div class="rackbar">
        <h2>Device chain</h2>
        <div class="keys"><button type="button" @click=${() => this.breakOut()}>Show window</button></div></div></section>`
    const output = !bus && this.windows?.openAudio ? project.destination(channel) : undefined
    return html`<section class="rack" aria-label=${label} style=${art}>
      ${
        bus
          ? nothing
          : html`<music-channel-strip .fallback=${this.fallback} .project=${project} .transport=${transport} .channel=${channel}
              .program=${project.receiver.channel === channel} .input=${input}></music-channel-strip>`
      }
      ${this.header(name)}
      ${devices.length ? this.stack(devices, name) : nothing}
      ${
        output && project.hasStrip(output)
          ? html`<div class="audio-link">
            <span id="destination">${placeLabel(project, output)}</span>
            <button type="button" data-open-audio aria-describedby="destination"
              @click=${() => this.showOutput()}>Open in Audio Mixer</button>
          </div>`
          : nothing
      }
      ${devices.length ? nothing : html`<div class="empty"></div>`}
    </section>`
  }
}
if (!customElements.get('music-track-chain')) customElements.define('music-track-chain', MusicTrackChain)
