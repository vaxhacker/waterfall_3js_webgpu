import { html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { toggleButton } from '@waterfallsim/sdk/controls'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import { RackDevice } from '@waterfallsim/studio/ui/rack-device'
import '@waterfallsim/studio/ui/stereo-meter'
import type { RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import {
  addable,
  addTo,
  canBypass,
  canMoveTo,
  canRemove,
  devicesOn,
  isSource,
  laneOf,
  onStrip,
  parseKey,
  placeExists,
  placeLabel,
  sharedWith,
  stripOf,
  type ChainPlace,
} from '@waterfallmusic/sdk/chain-place'
import {
  ChainLevels,
  noteSources,
  silence,
  type NoteSource,
  type Tap,
} from '@waterfallmusic/sdk/chain-signal'
import '@waterfallmusic/sdk/channel-strip'
import '@waterfallmusic/sdk/device-browser'
import type { DeviceChoice } from '@waterfallmusic/sdk/device-browser'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { rackStyles } from '@waterfallmusic/sdk/devices/styles'
import type { DeviceWindow, DeviceWindows } from '@waterfallmusic/sdk/device-windows'
import type { MusicNoteMeter } from '@waterfallmusic/sdk/note-meter'
import '@waterfallmusic/sdk/note-meter'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { catalogPreview, catalogPrograms } from '@waterfallmusic/sdk/catalog-stage'
import { trackFit } from '@waterfallmusic/sdk/device-fit'
import { DevicePrograms, type ProgramView } from '@waterfallmusic/sdk/programs'
import { deviceView, scenes, type DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import type { DeviceKind, TrackDevice } from '@waterfallmusic/sdk/track-devices'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import mixerStyles from './midi-mixer.css'
import styles from './track-chain.css'
import falls from './mixer-falls.webp'

// Until the shared titlebar has a power button and a window button, the chain
// draws both beside the device. Delete `plainBar` once it does.
const plainBar = !('power' in RackDevice.prototype)

const effects: readonly DeviceKind[] = ['effect']

/** What a person did with the devices of a song in this session. */
interface Views {
  readonly folded: Set<string>
  /** Opened by hand, so adding another device leaves it open. */
  readonly kept: Set<string>
  /** The devices each chain had when it was last drawn. */
  readonly seen: Map<ChainPlace, ReadonlySet<string>>
}
const sessions = new WeakMap<MusicProject, Views>()
function viewsOf(project: MusicProject) {
  const views = sessions.get(project) ?? { folded: new Set(), kept: new Set(), seen: new Map() }
  sessions.set(project, views)
  return views
}

interface Removal {
  readonly title: string
  readonly run: () => void
}
const removals = new WeakMap<MusicProject, Removal>()
/** The last device taken off a track, while it can still come back. */
export const removedDevice = (project: MusicProject): Removal | undefined => removals.get(project)
export function undoDeviceButton(project: MusicProject) {
  const removed = removals.get(project)
  return removed
    ? html`<button type="button" class="undo-remove" title=${'Bring back ' + removed.title + ' with its settings'}
        @click=${removed.run}>Undo remove ${removed.title}</button>`
    : nothing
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
    context: { attribute: false },
    input: { attribute: false },
    programs: { attribute: false },
    windowed: { type: Boolean, reflect: true },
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
  declare context?: DeviceContext | undefined
  declare input?: MidiInputs | undefined
  /** The presets of each device. The chain keeps its own when this is absent. */
  declare programs?: { view(device: TrackDevice): ProgramView | undefined } | undefined
  private readonly bank = new DevicePrograms(this)
  /** This view fills a window. */
  declare windowed: boolean
  /** Show one device, by uid, and leave out the rest of the chain. */
  declare only?: string | undefined
  /** The device in this window shows its bar only. The chain has its own state. */
  declare private shut?: boolean
  /** Why the last device could not be added. */
  declare private refusal?: string
  private levels?: ChainLevels
  private subscription: AbortController | undefined
  private timer: number | undefined
  private drawn = 0
  private stale = true
  private sources: readonly NoteSource[] = []
  private reason = ''
  /** Where the devices with one copy for the whole song are now. */
  private away: ReadonlyMap<string, string> = new Map()
  /** The devices that another window draws. */
  private out: ReadonlyMap<string, DeviceWindow> = new Map()

  private readonly renew = () => {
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
    watch(this.transport.midi, 'change')
    watch(this.windows, 'change')
    this.levels = new ChainLevels(this.project.sequence)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.stale = true
    this.subscribe()
    this.timer = window.setInterval(this.tick, 40)
  }
  override disconnectedCallback() {
    window.clearInterval(this.timer)
    this.subscription?.abort()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('project')) this.sequence = this.project.sequence
    super.willUpdate(changed)
    if (changed.has('channel') || changed.has('bus')) this.refusal = ''
    if (changed.has('project') || changed.has('transport') || changed.has('windows')) this.subscribe()
    if (!this.stale && !changed.has('channel') && !changed.has('bus')) return
    this.stale = false
    this.notice()
    this.out = this.windows?.elsewhere(this.place, this.windowed) ?? new Map()
    const { project, channel, transport } = this
    if (this.bus || !placeExists(project, channel)) return
    this.sources = noteSources(project, channel)
    this.away = new Map(
      project.tracks.midi
        .filter(n => n !== channel)
        .flatMap(n =>
          devicesOn(project, n)
            .filter(device => device.entry.scope === 'song')
            .map(device => [device.entry.key, project.sequence.channelLabel(n)] as const),
        ),
    )
    const { connected, armed } = transport.midi.describe()
    this.reason = transport.playing
      ? (silence(project, channel, connected && armed.includes(channel)) ?? '')
      : ''
  }

  /** A device that somebody just added, here or from another menu, opens. The
   * others fold, except the ones a person opened, so a chain stays short. */
  private notice() {
    const { folded, kept, seen } = viewsOf(this.project)
    const uids = this.devices.map(device => device.uid)
    const known = seen.get(this.place)
    seen.set(this.place, new Set(uids))
    if (!known || !uids.some(uid => !known.has(uid))) return
    for (const uid of uids)
      if (!known.has(uid)) folded.delete(uid)
      else if (!kept.has(uid)) folded.add(uid)
  }

  private readonly tick = () => {
    if (!this.levels || !this.offsetWidth) return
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
  private fold(uid: string, folded: boolean) {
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
    if (program !== undefined && added) this.presetsOf(added)?.load(program)
    // Steps that a generator had replaced were here all along.
    viewsOf(this.project).folded.delete(uid)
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
  private takeOff(device: TrackDevice) {
    const { project, windows, place } = this
    const { uid, entry } = device
    const out = !!windows?.isOut(place, uid)
    const restore: unknown = device.remove()
    if (typeof restore !== 'function') return
    const forget = () => {
      if (removals.get(project) !== removal) return
      removals.delete(project)
      this.requestUpdate()
    }
    const removal: Removal = {
      title: entry.title,
      run: () => {
        forget()
        restore()
        if (out) void windows?.open(place, uid)
      },
    }
    removals.set(project, removal)
    // A song or a track that comes or goes changes what it would return to.
    project.addEventListener('tracks', forget, { once: true })
  }
  /** Bring the device that plays the notes into view. */
  private open(source: NoteSource) {
    const { key, channel } = source
    const device = channel === this.channel && this.devices.find(d => d.entry.key === key)
    if (!device) return emit(this, 'open-note-source', source)
    if (this.out.has(device.uid)) return this.breakOut(device.uid)
    viewsOf(this.project).folded.delete(device.uid)
    this.requestUpdate()
    void this.show(device.uid)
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
      const covered = sequence.routing(lane).take?.active || sequence.monitoring(lane)
      return mixed || covered ? undefined : { lane }
    }
    if (bank !== 'chain' || (device.entry.kind !== 'midi' && !deviceBank.get(id)?.process)) return
    // The chain can draw a note tool ahead of its stored place. Ask by that.
    const { order } = sequence.chain(this.channel)
    return { before: order[order.indexOf(id) + 1] }
  }

  /** The titlebar, folded or open, and the picker all read these. */
  private presetsOf(device: TrackDevice) {
    return (this.programs ?? this.bank).view(device)
  }

  /** The bar and face of one device. `group` is the part of the chain it can move in. */
  private device(device: TrackDevice, devices: readonly TrackDevice[], group: readonly TrackDevice[]) {
    const index = devices.indexOf(device)
    const { uid, entry, bypassed } = device
    const { title, key } = entry
    const alone = this.only !== undefined
    const drawn = alone ? undefined : this.out.get(uid)
    const out = !!drawn
    const folded = out || (alone ? !!this.shut : viewsOf(this.project).folded.has(uid))
    const tap = this.tap(devices, index)
    const removable = canRemove(device)
    const presets = this.presetsOf(device)
    return html`<rack-device role="region" data-uid=${uid} data-device=${key.slice(key.indexOf(':') + 1)}
      aria-label=${`${this.name} · ${title}`} .heading=${title} .number=${index + 1}
      .offset=${alone ? undefined : device.index} .length=${group.filter(d => d.index !== undefined).length}
      .folded=${folded} .windowed=${true} .power=${canBypass(device) ? !bypassed : undefined} .removable=${removable} 
      .program=${presets?.program} .programs=${presets?.programs} .programActions=${presets?.actions}
      .brokenOut=${alone || !this.windows ? undefined : out}
      @fold-device=${(e: CustomEvent<boolean>) => {
        // The controls of this device are in its window.
        if (out) this.breakOut(uid)
        else if (alone) this.shut = e.detail
        else this.fold(uid, e.detail)
      }}
      @remove-device=${() => removable && this.takeOff(device)}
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
                : 'Open in ' + placeLabel(this.project, drawn.chain)
            }</span>`
          : nothing
      }${this.sharing(device)}${this.level(device)}${
        tap === undefined
          ? nothing
          : html`<music-note-meter data-tap .tap=${tap} .label=${title + ' notes out'} .tone=${'out'}></music-note-meter>`
      }${plainBar ? this.bar(device, out) : nothing}</div>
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
    const { title, key } = device.entry
    const effect = key.slice('strip:'.length) as RackEffect
    // An old EQ+ sits before the first insert and shares the tap there.
    const stage = effect === 'EQ+' && this.project.settings.vintageEQ?.[track] ? 'Channel' : effect
    return html`<stereo-meter compact .bus=${track} .stage=${stage} .label=${title + ' output'}
      title=${title + ' output · L/R peak in dBFS'} .reader=${this.reader}></stereo-meter>`
  }
  private get reader() {
    const { audio } = this.project
    return this.transport.playing && audio.enabled ? audio.meterLevels : undefined
  }
  private bar(device: TrackDevice, out: boolean) {
    const { uid, bypassed } = device
    const { title } = device.entry
    return html`${
      canBypass(device)
        ? toggleButton({ text: 'Bypass', label: 'Bypass ' + title, pressed: bypassed }, () =>
            device.setBypassed(!bypassed),
          )
        : nothing
    }${this.windows && this.only === undefined ? this.windowKey(title, out, uid) : nothing}`
  }
  private windowKey(title: string, out: boolean, uid?: string) {
    const label = out ? `Show the ${title} window` : `Open ${title} in its own window`
    return html`<button type="button" class="square" aria-label=${label} title=${label}
      @click=${() => this.breakOut(uid)}>${icon('open', 15)}</button>`
  }

  /** One button that adds any device. */
  private adder() {
    const { project, transport, place, bus, context } = this
    const entries = addable(place)
    if (!entries.length) return nothing
    const here = this.devices.map(device => device.entry.key)
    // A circuit inside an effect, such as `strip:EQ+:classic`, goes with it.
    const taken = (key: string) =>
      here.some(one => key === one || (one.startsWith('strip:') && key.startsWith(one + ':')))
    const present = new Set(entries.map(({ key }) => key).filter(taken))
    return html`<music-add-device .entries=${entries} .kinds=${bus ? effects : undefined} .target=${placeLabel(project, place)}
      .present=${present} .elsewhere=${bus ? undefined : this.away}
      .preview=${(key: string, program?: string) => catalogPreview(transport, key, context, program)}
      .programs=${catalogPrograms} .fit=${typeof place === 'number' ? trackFit(project, place) : undefined}
      @add-device=${(event: CustomEvent<DeviceChoice>) => {
        event.stopPropagation()
        void this.add(event.detail)
      }}></music-add-device>`
  }

  private header(empty: boolean) {
    const { project, windows, bus } = this
    const [sources, reason] = bus ? [[], ''] : [this.sources, this.reason]
    const undo = this.windowed ? undoDeviceButton(project) : nothing
    return html`<div class="rackbar">
      ${this.windowed ? nothing : html`<h2>${bus ? placeLabel(project, bus) : 'Device chain'}</h2>`}
      <div class="from">${sources.length ? html`<span>Notes from</span>` : nothing}${sources.map(source =>
        source.channel === undefined
          ? html`<b>${source.title}</b>`
          : html`<button type="button" aria-label=${`Show ${source.title}, the note source`}
              @click=${() => this.open(source)}>${source.title}${source.empty ? html` <small>empty</small>` : nothing}</button>`,
      )}</div>
      <p class="reason" role="status">${this.refusal || reason}</p>
      <div class="keys">${undo}${empty ? nothing : this.adder()}${
        windows && !this.windowed ? this.windowKey('the device chain', false) : nothing
      }</div>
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
  private output(strip: TrackId) {
    const label = placeLabel(this.project, strip)
    return html`<div class="divider"><span>${label}</span>
      <stereo-meter compact .bus=${strip} .stage=${'Source'} .label=${label + ' input'}
        title=${`All the audio that enters ${label} · L/R peak in dBFS`} .reader=${this.reader}></stereo-meter></div>`
  }

  protected override render() {
    const { project, transport, channel, bus, input, only } = this
    if (!project || !transport || !placeExists(project, this.place)) return nothing
    const label = this.name + ' device chain'
    const { devices } = this
    const art = `${scenes};--falls:url("${falls}")`
    const list = (rows: readonly TrackDevice[]) =>
      repeat(
        rows,
        device => device.uid,
        device => this.device(device, devices, rows),
      )
    if (only !== undefined)
      return html`<section class="rack" style=${art}>${list(devices.filter(({ uid }) => uid === only))}</section>`
    if (!this.windowed && this.windows?.isOut(this.place))
      return html`<section class="rack" aria-label=${label} style=${art}><div class="rackbar">
        <h2>Device chain</h2><p class="out">In its own window</p>
        <div class="keys"><button type="button" @click=${() => this.breakOut()}>Show window</button></div></div></section>`
    return html`<section class="rack" aria-label=${label} style=${art}>
      ${
        bus
          ? nothing
          : html`<music-channel-strip .project=${project} .transport=${transport} .channel=${channel}
              .input=${input}></music-channel-strip>`
      }
      ${this.header(!devices.length)}
      ${
        devices.length
          ? html`<div class="group">${list(devices.filter(device => !onStrip(device)))}</div>
              ${repeat(
                bus ? [bus] : this.strips,
                strip => strip,
                strip => html`${bus ? nothing : this.output(strip)}
                  <div class="group">${list(devices.filter(device => stripOf(device) === strip))}</div>`,
              )}`
          : html`<div class="empty">${this.adder()}</div>`
      }
    </section>`
  }
}
if (!customElements.get('music-track-chain')) customElements.define('music-track-chain', MusicTrackChain)
