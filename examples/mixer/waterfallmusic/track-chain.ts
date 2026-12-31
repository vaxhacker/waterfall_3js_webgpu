import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import type { RackDevice } from '@waterfallsim/studio/ui/rack-device'
import { revealEffect } from '@waterfallsim/studio/ui/reveal-effect'
import { html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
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
  devicesOn,
  isSource,
  laneOf,
  onStrip,
  parseKey,
  placeExists,
  effectLocations,
  placeLabel,
  sharedWith,
  stripOf,
} from '@waterfallmusic/sdk/chain-place'
import { ChainLevels, type NoteSource, noteSources, type Tap } from '@waterfallmusic/sdk/chain-signal'
import '@waterfallmusic/sdk/channel-strip'
import '@waterfallmusic/sdk/device-browser'
import { channelHeading, channelTitle } from '@waterfallmusic/sdk/channel-title'
import '@waterfallmusic/sdk/column-stack'
import type { DeviceChoice, MusicAddDevice } from '@waterfallmusic/sdk/device-browser'
import { takeOff } from '@waterfallmusic/sdk/device-removal'
import type { ChainApp, DeviceWindow, DeviceWindows } from '@waterfallmusic/sdk/device-windows'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { rackStyles } from '@waterfallmusic/sdk/devices/styles'
import type { MusicNoteMeter } from '@waterfallmusic/sdk/note-meter'
import '@waterfallmusic/sdk/note-meter'
import { catalogPreview } from '@waterfallmusic/sdk/catalog-stage'
import { trackFit } from '@waterfallmusic/sdk/device-fit'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { DevicePrograms, programNames, programsFor } from '@waterfallmusic/sdk/programs'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { type DeviceContext, deviceView, scenes } from '@waterfallmusic/sdk/track-device-view'
import type { DeviceKind, TrackDevice } from '@waterfallmusic/sdk/track-devices'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import mixerStyles from './midi-mixer.css'
import falls from './mixer-falls.webp'
import styles from './track-chain.css'

const effects: readonly DeviceKind[] = ['effect']
/** From this width, in pixels, a view has room for two devices next to each other. */
export const twoColumns = 1160

function windowKey(open: () => void) {
  const label = 'Open the device chain in its own window'
  return html`<button type="button" class="square" aria-label=${label} title=${label}
    @click=${open}>${icon('open', 15)}</button>`
}

/** One button that adds any device. It stands over the falls while nothing is
 * here. It is one element all along, so the first device leaves its picker open. */
function adder(
  transport: MusicTransport,
  place: ChainPlace,
  context: DeviceContext | undefined,
  add: (choice: DeviceChoice) => void,
  away?: ReadonlyMap<string, string>,
) {
  const { project } = transport
  const bus = typeof place !== 'number'
  const entries = addable(place)
  if (!entries.length) return nothing
  const here = devicesOn(project, place)
    .filter(({ entry, bypassed }) => entry.key !== 'px' || !bypassed)
    .map(device => device.entry.key)
  // A circuit inside an effect, such as `strip:EQ+:classic`, goes with it.
  const taken = (key: string) =>
    here.some(one => key === one || (one.startsWith('strip:') && key.startsWith(one + ':')))
  const present = new Set(entries.map(({ key }) => key).filter(taken))
  return html`<music-add-device .entries=${entries} .kinds=${bus ? effects : undefined} .target=${placeLabel(project, place)}
    .present=${present} .elsewhere=${effectLocations(project, away)}
    .preview=${(key: string, program?: string) => catalogPreview(transport, place, key, context, program)}
    .programs=${(key: string) => programsFor(place, key)} .names=${(key: string) => programNames(place, key)} .fit=${typeof place === 'number' ? trackFit(project, place) : undefined}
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
    apart: { attribute: false },
    only: { attribute: false },
    shut: { state: true },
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
  /** The mixer around this chain has room beside itself for a second column.
   * Without a value that column stands next to the first, once this view is wide
   * enough. The attribute `beside` tells the mixer when the column is in use. */
  declare apart?: boolean | undefined
  /** Show one device, by uid, and leave out the rest of the chain. */
  declare only?: string | undefined
  /** The device in this window shows its bar only. The chain has its own state. */
  declare private shut?: boolean
  /** Why the last device could not be added. */
  declare private refusal?: string
  private readonly presets = new DevicePrograms(this)
  private levels?: ChainLevels
  private subscription: AbortController | undefined
  private drawn = 0
  private stale = true
  private sources: readonly NoteSource[] = []
  /** Where the devices with one copy for the whole song are now. */
  private away: ReadonlyMap<string, string> = new Map()
  /** The devices that another window draws. */
  private out: ReadonlyMap<string, DeviceWindow> = new Map()
  private wide = false
  private readonly observer = new ResizeObserver(() => {
    // A hidden view has no width and keeps its columns.
    if (!this.offsetWidth || this.wide === this.offsetWidth >= twoColumns) return
    this.wide = !this.wide
    if (this.apart === undefined) this.requestUpdate()
  })

  constructor() {
    super()
    new VisibleMeter(this, 40, () => !!this.levels, this.tick, undefined, sampleTogether)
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
  private split = false
  /** The chain of another track needs the second column. It stays then, so the
   * strips hold still under the pointer that selects a track. */
  private reserved = false
  protected override updated() {
    this.toggleAttribute('beside', (this.split || this.reserved) && !!this.apart)
    if (this.app && this.isConnected) this.windows?.hosted(this.app, this.place)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('project')) this.sequence = this.project.sequence
    super.willUpdate(changed)
    if (changed.has('channel') || changed.has('bus')) this.refusal = ''
    if (changed.has('project') || changed.has('transport') || changed.has('windows')) this.subscribe()
    if (!this.stale && !changed.has('channel') && !changed.has('bus')) return
    this.stale = false
    this.notice()
    this.revisiting = false
    this.out = this.windows?.elsewhere(this.place, this.windowed) ?? new Map()
    const { project, channel } = this
    if (this.bus || !placeExists(project, channel)) return
    this.sources = noteSources(project, channel)
    const others = project.tracks.midi
      .filter(n => n !== channel)
      .map(n => [n, devicesOn(project, n)] as const)
    this.away = new Map(
      others.flatMap(([n, devices]) =>
        devices
          .filter(device => device.entry.scope === 'song')
          .map(device => [device.entry.key, channelHeading(project, n)] as const),
      ),
    )
    this.reserved = others.some(([n, devices]) => {
      const out = this.windows?.elsewhere(n, this.windowed)
      const open = devices.findIndex(device => !out?.has(device.uid) && !this.isFolded(device))
      return open >= 0 && open < devices.length - 1
    })
  }

  /** Two columns can stand. */
  private get roomy() {
    return this.apart ?? this.wide
  }
  /** A device that somebody just added, here or from another menu, opens. In a
   * single column the others fold, except the ones a person opened, so the chain
   * stays short. */
  private notice() {
    const { folded, kept, seen } = viewsOf(this.project)
    const uids = this.devices.map(viewKey)
    const known = seen.get(this.place)
    seen.set(this.place, new Set(uids))
    if (this.revisiting || !known || !uids.some(uid => !known.has(uid))) return
    for (const uid of uids)
      if (!known.has(uid)) folded.delete(uid)
      else if (!this.roomy && !kept.has(uid)) folded.add(uid)
  }

  private readonly tick = () => {
    if (!this.levels) return
    const { transport } = this
    const position = transport.playing ? transport.position : undefined
    for (const meter of this.renderRoot.querySelectorAll<MusicNoteMeter & { tap?: Tap }>('[data-tap]'))
      meter.value = meter.tap ? this.levels.read(this.channel, meter.tap, position) : 0
    // The open faces follow the song. A folded one waits.
    if (!transport.playing || performance.now() - this.drawn < 110) return
    if (!this.renderRoot.querySelector('rack-device:not([folded])')) return
    this.drawn = performance.now()
    this.requestUpdate()
  }

  /** For names a person hears. It stays the same when the track is renamed. */
  private get name() {
    return this.bus ? placeLabel(this.project, this.bus) : 'MIDI channel ' + this.channel
  }
  private get place(): ChainPlace {
    return this.bus ?? this.channel
  }
  private get devices() {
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
    const added = this.devices.find(device => device.uid === uid)
    if (program !== undefined && added) this.presets.view(added)?.load(program)
    // Steps that a generator had replaced were here all along.
    if (added) viewsOf(this.project).folded.delete(viewKey(added))
    this.renew()
    await this.show(uid)
  }
  private async show(uid: string) {
    await this.updateComplete
    const row = this.row(uid)
    await row?.updateComplete
    if (row?.isConnected) row.reveal()
  }
  private row(uid: string) {
    return Array.from(this.renderRoot.querySelectorAll<RackDevice>('rack-device')).find(
      row => row.dataset.uid === uid,
    )
  }
  /** Unfold a device and bring it into view, in the window that has it. */
  private async find(device: TrackDevice) {
    const { uid } = device
    const drawn = this.only === undefined ? this.out.get(uid) : undefined
    if (drawn) {
      await this.windows?.focus(drawn.id, chain => chain.find(device))
      return
    }
    if (this.only !== undefined) this.shut = false
    else viewsOf(this.project).folded.delete(viewKey(device))
    this.requestUpdate()
    await this.show(uid)
  }
  /** Bring the device that plays the notes into view. */
  openSource(source: NoteSource) {
    const { uid, channel } = source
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
  /** Bring the audio end of the chain into view: the strip and its effects. */
  async showOutput() {
    await this.updateComplete
    if (this.elsewhere(chain => chain.showOutput())) return
    const line = this.renderRoot.querySelector<HTMLElement>('.divider')
    line?.scrollIntoView({ block: 'start', inline: 'nearest' })
    line?.focus({ preventScroll: true })
  }
  /** Bring a setting of an effect into view. An effect that is not here is
   * offered in the picker. */
  async revealSetting(key: string, field: Field) {
    await this.updateComplete
    if (this.elsewhere(chain => chain.revealSetting(key, field))) return true
    const device = this.devices.find(({ entry }) => entry.key === key)
    if (!device) {
      await this.pick(key)
      return false
    }
    const drawn = this.only === undefined ? this.out.get(device.uid) : undefined
    if (drawn) {
      await this.windows?.focus(drawn.id, chain => chain.revealSetting(key, field))
      return true
    }
    await this.find(device)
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
      const next = devices[index + 1]
      // Steps and a generator beside them play as one part. A take or a
      // monitored input speaks over both.
      const mixed = next && isSource(next) && laneOf(next) === lane
      const { take, feed } = sequence.routing(lane)
      const covered = take?.active || feed
      return mixed || covered ? undefined : { lane }
    }
    if (bank !== 'chain' || (device.entry.kind !== 'midi' && !deviceBank.get(id)?.process)) return
    // The chain can draw a note tool ahead of its stored place. Ask by that.
    const { order } = sequence.chain(this.channel)
    return { before: order[order.indexOf(id) + 1] }
  }

  /** A device shows its bar only, here or because a window has the rest. */
  private barOnly(device: TrackDevice) {
    return this.out.has(device.uid) || this.isFolded(device)
  }
  private isFolded(device: TrackDevice) {
    return viewsOf(this.project).folded.has(viewKey(device))
  }
  /** The bar and face of one device. `group` is the part of the chain it can move in. */
  private device(
    device: TrackDevice,
    devices: readonly TrackDevice[],
    group: readonly TrackDevice[],
    side = false,
  ) {
    const index = devices.indexOf(device)
    const { uid, entry, bypassed } = device
    const { title, key } = entry
    const alone = this.only !== undefined
    const drawn = alone ? undefined : this.out.get(uid)
    const out = !!drawn
    const folded = alone ? !!this.shut : this.barOnly(device)
    const tap = this.tap(devices, index)
    // Beside the × that closes a device's own window, a second one would only be hit by mistake.
    const removable = !alone && canRemove(device)
    const presets = this.presets.view(device)
    return html`<rack-device role="region" slot=${side ? 'side' : nothing} data-group=${stripOf(device) ?? 'notes'} data-uid=${uid} data-device=${key.slice(key.indexOf(':') + 1)}
      aria-label=${`${this.name} · ${title}`} .heading=${title} .number=${index + 1}
      .moveGroup=${device.moveGroup} .offset=${alone ? undefined : device.index}
      .length=${group.filter(d => d.index !== undefined && d.moveGroup === device.moveGroup).length}
      .folded=${folded} .windowed=${true} .power=${canBypass(device) ? !bypassed : undefined} .removable=${removable}
      .program=${presets?.program} .programs=${presets?.programs} .programActions=${presets?.actions}
      .brokenOut=${alone || !this.windows ? undefined : out}
      @fold-device=${(e: CustomEvent<boolean>) => {
        // The controls of this device are in its window.
        if (out) this.breakOut(uid)
        else if (alone) this.shut = e.detail
        else this.fold(device, e.detail)
      }}
      @remove-device=${() => removable && takeOff(this.project, device)}
      @move-device=${(e: CustomEvent<number>) => canMoveTo(device, e.detail) && device.moveTo?.(e.detail)}
      @power-device=${(e: CustomEvent<boolean>) => device.setBypassed(!e.detail)}
      @step-program=${(e: CustomEvent<1 | -1>) => presets?.step(e.detail)}
      @choose-program=${(e: CustomEvent<string>) => presets?.load(e.detail)}
      @program-action=${(e: CustomEvent<string>) => presets?.act(e.detail, e.currentTarget as RackDevice)}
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
          : html`<music-note-meter data-tap .tap=${tap} .label=${title + ' notes out'} .tone=${'out'}></music-note-meter>`
      }</div>
      ${
        out
          ? nothing
          : html`<div class="face" ?data-off=${bypassed}>${guard(folded ? [uid] : [{}], () =>
              deviceView(this.project, this.transport, device, this.context),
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
    const effect = key.startsWith('strip:') ? (key.slice(6) as RackEffect) : (`host:${key}` as const)
    // An old EQ+ sits before the first insert and shares the tap there.
    const stage = effect === 'EQ+' && this.project.settings.vintageEQ?.[track] ? 'Channel' : effect
    return html`<stereo-meter compact .bus=${track} .stage=${stage} .label=${title + ' output'}
      title=${title + ' output · L/R peak in dBFS'} .reader=${this.reader}></stereo-meter>`
  }
  private get reader() {
    const { audio } = this.project
    return this.transport.playing && audio.enabled ? audio.meterLevels : undefined
  }
  /** Give the track back to its pattern, generator or input. */
  private dropNotes(track: number, title: string) {
    const label = `Remove the ${title} notes`
    return html`<button type="button" class="off" aria-label=${label} title=${label}
      @click=${() => this.project.sequence.setNotes(track, undefined)}>${icon('close', 12)}</button>`
  }
  private rollKey() {
    const label = 'Piano Roll'
    return html`<button type="button" class="square" aria-label=${label} title=${label}
      @click=${() => emit<NoteSource>(this, 'open-note-source', { kind: 'notes', title: label, channel: this.channel })}>${icon('piano', 17)}</button>`
  }
  private header() {
    const { project, windows, bus } = this
    if (bus && this.app)
      return this.refusal ? html`<p class="reason" role="status">${this.refusal}</p>` : nothing
    const sources = bus ? [] : this.sources
    // The source opens the Piano Roll already. A strip has no notes, and no channel.
    const own = bus ? undefined : project.sequence.rollTrack(this.channel)
    const rolls = own !== undefined && !sources.some(({ track }) => track === own)
    return html`<div class="rackbar">
      ${this.windowed ? nothing : html`<h2>${bus && !this.app ? placeLabel(project, bus) : 'Device chain'}</h2>`}
      <div class="from">${sources.length ? html`<span>Notes from</span>` : nothing}${sources.map(source =>
        source.channel === undefined
          ? html`<b>${source.title}</b>`
          : html`<button type="button" aria-label=${`Show ${source.title}, the note source`}
              @click=${() => this.openSource(source)}>${source.title}${source.empty ? html` <small>empty</small>` : nothing}</button>${source.track ? this.dropNotes(source.track, source.title) : nothing}`,
      )}</div>
      <p class="reason" role="status">${this.refusal}</p>
      <div class="keys">${rolls ? this.rollKey() : nothing}${adder(this.transport, this.place, this.context, choice => void this.add(choice), bus ? undefined : this.away)}${windows && !this.windowed ? windowKey(() => this.breakOut()) : nothing}</div>
    </div>`
  }
  /** The strips behind the notes. Only a song from before Audio To has more
   * than one. */
  private get strips() {
    const to = this.project.audioTo(this.channel)
    const behind = this.devices.flatMap(device => stripOf(device) ?? [])
    return [...new Set<TrackId>(to === 'source' || to === 'off' ? behind : [to, ...behind])]
  }
  /** Where the notes end and the audio begins, with the level that arrives there. */
  private output(strip: TrackId, side: boolean) {
    const label = placeLabel(this.project, strip)
    return html`<div class="divider" tabindex="-1" slot=${side ? 'side' : nothing}><span>${label}</span>
      <stereo-meter compact .bus=${strip} .stage=${'Source'} .label=${label + ' input'}
        title=${`All the audio that enters ${label} · L/R peak in dBFS`} .reader=${this.reader}></stereo-meter></div>`
  }

  /** All devices one after the other, the way the signal takes. The first column
   * ends after the first open device. What follows starts a second one. */
  private stack(devices: readonly TrackDevice[]) {
    const { bus, roomy } = this
    type Row = { device: TrackDevice; group: readonly TrackDevice[] } | { strip: TrackId }
    const part = (group: readonly TrackDevice[]): Row[] => group.map(device => ({ device, group }))
    const rows = [
      ...part(devices.filter(device => !onStrip(device))),
      ...(bus ? [bus] : this.strips).flatMap(strip => [
        ...(bus ? [] : [{ strip }]),
        ...part(devices.filter(device => stripOf(device) === strip)),
      ]),
    ]
    const open = rows.findIndex(row => 'device' in row && !this.barOnly(row.device))
    // The line above an empty strip starts no column of its own.
    const split = roomy && open >= 0 && rows.slice(open + 1).some(row => 'device' in row)
    this.split = split
    return html`<column-stack ?split=${split} ?apart=${!!this.apart}>${repeat(
      rows,
      row => ('device' in row ? viewKey(row.device) : 'line:' + row.strip),
      (row, i) => {
        const side = split && i > open
        return 'device' in row
          ? this.device(row.device, devices, row.group, side)
          : this.output(row.strip, side)
      },
    )}</column-stack>`
  }

  protected override render() {
    this.split = false
    const { project, place } = this
    if (!project || !this.transport || !placeExists(project, place)) return nothing
    // Drafts and the open picker belong to the track that opened them.
    return keyed(place + '/' + project.trackId(place), this.rack())
  }
  private rack() {
    const { project, transport, channel, bus, input, only } = this
    const label = this.name + ' device chain'
    const { devices } = this
    const art = `${scenes};--falls:url("${falls}")`
    if (only !== undefined) {
      const shown = devices.filter(({ uid }) => uid === only)
      return html`<section class="rack" style=${art}>${repeat(shown, viewKey, device => this.device(device, devices, shown))}</section>`
    }
    if (bus && this.app && this.windows?.isOut(this.place)) return nothing
    if (!this.windowed && this.windows?.isOut(this.place))
      return html`<section class="rack" aria-label=${label} style=${art}><div class="rackbar">
        <h2>Device chain</h2>
        <div class="keys"><button type="button" @click=${() => this.breakOut()}>Show window</button></div></div></section>`
    return html`<section class="rack" aria-label=${label} style=${art}>
      ${
        bus
          ? nothing
          : html`<music-channel-strip .fallback=${channelTitle(project, channel)} .project=${project} .transport=${transport} .channel=${channel}
              .program=${project.receiver.channel === channel} .input=${input}></music-channel-strip>`
      }
      ${this.header()}
      ${devices.length ? this.stack(devices) : html`<div class="empty"></div>`}
    </section>`
  }
}
if (!customElements.get('music-track-chain')) customElements.define('music-track-chain', MusicTrackChain)
