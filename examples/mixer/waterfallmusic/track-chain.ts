import { html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { toggleButton } from '@waterfallsim/sdk/controls'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Action } from '@waterfallsim/studio/ui/action-menu'
import { icon } from '@waterfallsim/studio/ui/icons'
import { RackDevice } from '@waterfallsim/studio/ui/rack-device'
import '@waterfallsim/studio/ui/rack-add'
import '@waterfallsim/studio/ui/stereo-meter'
import { availableEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import { editRack } from '@waterfallsim/studio/scene/rack-edit'
import {
  canBypass,
  canMoveTo,
  canRemove,
  devicesOn,
  goesOnTrack,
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
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { rackStyles } from '@waterfallmusic/sdk/devices/styles'
import type { DeviceWindows } from '@waterfallmusic/sdk/device-windows'
import type { MusicNoteMeter } from '@waterfallmusic/sdk/note-meter'
import '@waterfallmusic/sdk/note-meter'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { deviceView, previewDevice, scenes, type DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import {
  addDevice,
  catalog,
  type CatalogEntry,
  type Program,
  type TrackDevice,
} from '@waterfallmusic/sdk/track-devices'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import mixerStyles from './midi-mixer.css'
import styles from './track-chain.css'
import falls from './mixer-falls.webp'

// Until the shared titlebar has a power button and a window button, the chain
// draws both beside the device. Delete `plainBar` once it does.
const plainBar = !('power' in RackDevice.prototype)

/** The presets of a device as its titlebar shows them. */
export interface PresetView {
  readonly program: { readonly name: string; readonly edited: boolean; readonly id?: string | undefined }
  readonly programs: readonly Program[]
  readonly actions: readonly Action[]
  step(by: 1 | -1): void
  load(id: string): void
  act(id: string, bar: EventTarget | null): Promise<void>
}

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
  /** The presets of each device. */
  declare programs?: { view(device: TrackDevice): PresetView | undefined } | undefined
  /** This view fills a window. */
  declare windowed: boolean
  /** Show one device, by uid, and leave out the rest of the chain. */
  declare only?: string | undefined
  /** The device in this window shows its bar only. The chain has its own state. */
  declare private shut?: boolean
  private levels?: ChainLevels
  private subscription: AbortController | undefined
  private timer: number | undefined
  private drawn = 0
  private stale = true
  private sources: readonly NoteSource[] = []
  private reason = ''

  private readonly renew = () => {
    this.stale = true
    this.requestUpdate()
  }
  private subscribe() {
    this.subscription?.abort()
    if (!this.isConnected || !this.transport) return
    const { signal } = (this.subscription = new AbortController())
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
    if (changed.has('project') || changed.has('transport') || changed.has('windows')) this.subscribe()
    if (!this.stale && !changed.has('channel') && !changed.has('bus')) return
    this.stale = false
    this.notice()
    const { project, channel, transport } = this
    if (this.bus || !placeExists(project, channel)) return
    this.sources = noteSources(project, channel)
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
  private isOut(uid?: string) {
    return !!this.windows?.isOut(this.place, uid)
  }
  private fold(uid: string, folded: boolean) {
    const views = viewsOf(this.project)
    views.folded[folded ? 'add' : 'delete'](uid)
    views.kept[folded ? 'delete' : 'add'](uid)
    this.requestUpdate()
  }

  private install(key: string) {
    const { project, bus } = this
    if (!bus) return addDevice(project, this.channel, key)
    const patch = editRack(project.settings, bus, { add: key.slice('strip:'.length) as RackEffect })
    if (patch) project.tune(patch)
    return this.devices.find(device => device.entry.key === key)?.uid
  }
  /** Put a device here and show it. */
  async add({ key, program }: { key: string; program?: string }) {
    const uid = this.install(key)
    if (uid === undefined) return
    const added = this.devices.find(device => device.uid === uid)
    if (program !== undefined && added) this.programs?.view(added)?.load(program)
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
    return Array.from(this.renderRoot.querySelectorAll('rack-device')).find(row => row.dataset.uid === uid)
  }
  private remove(device: TrackDevice) {
    const { project, windows, place } = this
    const { uid, entry } = device
    const out = this.isOut(uid)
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
    if (this.isOut(device.uid)) return this.breakOut(device.uid)
    viewsOf(this.project).folded.delete(device.uid)
    this.requestUpdate()
    void this.show(device.uid)
  }
  private breakOut(uid?: string) {
    void this.windows?.open(this.place, uid)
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

  /** The bar and face of one device. `group` is the part of the chain it can move in. */
  private device(device: TrackDevice, devices: readonly TrackDevice[], group: readonly TrackDevice[]) {
    const index = devices.indexOf(device)
    const { uid, entry, bypassed } = device
    const { title, key } = entry
    const alone = this.only !== undefined
    const out = !alone && this.isOut(uid)
    const folded = out || (alone ? !!this.shut : viewsOf(this.project).folded.has(uid))
    const tap = this.tap(devices, index)
    const removable = canRemove(device)
    const presets = this.programs?.view(device)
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
      @remove-device=${() => removable && this.remove(device)}
      @move-device=${(e: CustomEvent<number>) => canMoveTo(device, e.detail) && device.moveTo?.(e.detail)}
      @power-device=${(e: CustomEvent<boolean>) => device.setBypassed(!e.detail)}
      @step-program=${(e: CustomEvent<1 | -1>) => presets?.step(e.detail)}
      @choose-program=${(e: CustomEvent<string>) => presets?.load(e.detail)}
      @program-action=${(e: CustomEvent<string>) => presets?.act(e.detail, e.currentTarget)}
      @break-out=${() => this.breakOut(uid)}>
      <div slot="status" class="state">${out ? html`<span class="out">In its own window</span>` : nothing}${this.sharing(
        device,
      )}${this.level(device)}${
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
    const track = onStrip(device) && stripOf(this.project, device)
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

  /** One button that adds any device. The five menus stand in until the
   * package has `music-add-device`. */
  private adder(empty: boolean) {
    const { project, transport, place, bus } = this
    const present = new Set(this.devices.map(device => device.entry.key))
    const preview = (key: string) => previewDevice(project, transport, place, key)
    const entries = bus
      ? catalog().filter(({ key }) => availableEffects(bus).some(effect => key === 'strip:' + effect))
      : catalog().filter(goesOnTrack)
    if (!entries.length) return nothing
    if (customElements.get('music-add-device'))
      return html`<music-add-device .entries=${entries} .target=${placeLabel(project, place)} .present=${present}
        .elsewhere=${this.elsewhere()} .preview=${preview}
        @add-device=${(e: CustomEvent<{ key: string; program?: string }>) => {
          e.stopPropagation()
          void this.add(e.detail)
        }}></music-add-device>`
    return guard([place, empty, ...present], () => {
      const menu = (caption: string, group: string, fits: (entry: CatalogEntry) => boolean) => {
        const choices = entries
          .filter(entry => fits(entry) && !present.has(entry.key))
          .map(({ key, title }) => ({ id: key, label: title }))
        return choices.length
          ? html`<rack-add data-group=${group} .channel=${this.name} .caption=${caption} .choices=${choices}
              .preview=${preview} @add-effect=${(e: CustomEvent<string>) => this.add({ key: e.detail })}></rack-add>`
          : nothing
      }
      if (empty) return menu('Device', 'all', () => true)
      return html`<div class="deviceMenus" role="group" aria-label="Add a device">${sections.map(
        ([caption, group]) => menu(caption, group, entry => groupOf(entry) === group),
      )}</div>`
    })
  }
  /** Where a device with one copy for the whole song is now. */
  private elsewhere() {
    const { tracks, sequence } = this.project
    if (this.bus) return new Map<string, string>()
    return new Map(
      tracks.midi
        .filter(n => n !== this.channel)
        .flatMap(n =>
          trackDevices(this.project, n)
            .filter(device => device.entry.scope === 'song')
            .map(device => [device.entry.key, sequence.channelLabel(n)] as const),
        ),
    )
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
      <p class="reason" role="status">${reason}</p>
      <div class="keys">${undo}${empty && !plainBar ? nothing : this.adder(false)}${
        windows && !this.windowed ? this.windowKey('the device chain', false) : nothing
      }</div>
    </div>`
  }
  /** Where the notes end and the audio begins, with the level that arrives there. */
  private output() {
    const { project, bus } = this
    const strip = bus ?? project.audioTo(this.channel)
    if (bus || strip === 'source' || strip === 'off') return nothing
    const label = project.audioLabel(strip)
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
    if (!this.windowed && this.isOut())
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
              ${this.output()}
              <div class="group">${list(devices.filter(onStrip))}</div>`
          : html`<div class="empty">${this.adder(true)}</div>`
      }
    </section>`
  }
}
function groupOf(entry: CatalogEntry) {
  const { bank, id } = parseKey(entry.key)
  if (bank === 'px' || bank === 'generator') return 'generator'
  if (bank === 'chain') return deviceBank.get(id)?.kind ?? 'transform'
  return entry.kind === 'modulator' ? 'monitor' : entry.kind
}
const sections = [
  ['Generators', 'generator'],
  ['Instruments', 'instrument'],
  ['Audio FX', 'effect'],
  ['MIDI tools', 'transform'],
  ['Monitors', 'monitor'],
] as const
if (!customElements.get('music-track-chain')) customElements.define('music-track-chain', MusicTrackChain)
