import { stripControl } from '@waterfallmusic/sdk/explorer-jump'
import { canShowSource, type NoteSource, ownSound } from '@waterfallmusic/sdk/chain-signal'
import { ChainSize } from '@waterfallmusic/sdk/chain-size'
import { channelKnob, endChannelKnobs } from '@waterfallmusic/sdk/channel-strip'
import { channelHeading, players } from '@waterfallmusic/sdk/channel-title'
import { keyButton } from '@waterfallmusic/sdk/choice'
import type { DeviceWindows } from '@waterfallmusic/sdk/device-windows'
import { MidiLevels } from '@waterfallmusic/sdk/midi-meter'
import '@waterfallmusic/sdk/dropdown'
import '@waterfallmusic/sdk/key'
import {
  audioLabel,
  audioLevel,
  channelRouting,
  midiInput,
  mixerRoutes,
  routingStyles,
} from '@waterfallmusic/sdk/midi-routing'
import { midiPlate } from '@waterfallmusic/sdk/mixer-plate'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import type { AudioDestination, MusicProject } from '@waterfallmusic/sdk/project'
import { channelNumbers, type MidiDial, midiDials, midiFields } from '@waterfallmusic/sdk/sequence'
import { StripFocus } from '@waterfallmusic/sdk/strip-focus'
import type { MusicTrackChain } from '@waterfallmusic/sdk/track-chain'
import type { DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import { effectCount } from '@waterfallmusic/sdk/track-devices'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import { rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import { type ChannelRename, firstTrack, trackControls } from '@waterfallsim/studio/ui/channel-controls'
import { sampleTogether, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { repeat } from 'lit/directives/repeat.js'
import styles from './midi-mixer.css'

const digits = (n: number, width = 2) => String(n).padStart(width, '0')
const name = (n: number) => 'MIDI channel ' + n

interface EffectBadge {
  output: AudioDestination
  inserts: MusicProject['inserts']['order'] | undefined
  order: readonly string[]
  count: number
}

export class MidiChannelMixer extends SequencePanel {
  static override properties = {
    ...SequencePanel.properties,
    transport: { attribute: false },
    input: { attribute: false },
    windows: { attribute: false },
    context: { attribute: false },
  }
  static override styles = [styles, routingStyles]
  declare transport?: MusicTransport
  declare input?: MidiInputs
  /** Lets a device, or the whole chain, open in a window of its own. */
  declare windows?: DeviceWindows
  /** What the desk supplies to the devices on a track. */
  declare context?: DeviceContext
  private readonly chainSize = new ChainSize(this)
  private readonly chain = createRef<MusicTrackChain>()
  private get channels(): readonly number[] {
    return this.transport?.project.tracks.midi ?? channelNumbers
  }
  private get selected() {
    const n = this.sequence.selectedChannel
    return this.channels.includes(n) ? n : (this.channels[0] ?? 1)
  }
  private routeError = ''
  private errorAt = -1
  private field: MidiDial = 'volume'
  private readonly held = new Map<number, HTMLElement>()
  private levels?: MidiLevels
  // Key by channel, just like the strips. Lit clears each ref on removal and
  // supplies the replacement if a new track takes the same slot.
  private readonly rows = channelNumbers.map(() => ({
    inputRevision: 0,
    strip: createRef<HTMLElement>(),
    meter: createRef<HTMLElement>(),
    before: createRef<HTMLElement>(),
    after: createRef<HTMLElement>(),
  }))
  private latest?: ReturnType<MidiLevels['read']>
  // A new track can reuse a channel number but needs a complete first paint.
  private readonly painted = new WeakMap<
    HTMLElement,
    { input: number; output: number; active: boolean; sound: boolean }
  >()
  private menuInputs: readonly unknown[] = []
  /** Reads the sound of each track that has a device which needs no notes. */
  private readonly sounds = new Map<number, ReturnType<typeof audioLevel> | undefined>()
  private unsubscribe?: (() => void) | undefined
  private bindings?: AbortController
  private readonly refreshOutput = () => this.requestUpdate()
  private readonly stripFocus = new StripFocus(this, () =>
    this.channels.flatMap(n => this.rows[n - 1]!.strip.value ?? []),
  )
  private bankMeter?: VisibleMeter
  protected override firstUpdated() {
    // The strip bank and the device chain can be covered independently.
    // Register once the stable main element exists, including on empty desks.
    const strips = this.chainSize.strips.value!
    this.bankMeter = new VisibleMeter(
      this,
      40,
      () => !!this.levels && this.channels.length > 0,
      this.meters,
      undefined,
      sampleTogether,
      () => strips,
    )
  }
  private watch() {
    this.unsubscribe?.()
    if (this.sequence && this.isConnected) {
      this.levels = new MidiLevels(this.sequence)
      this.unsubscribe = this.input?.monitor(this.levels.observe)
    }
  }
  override connectedCallback() {
    super.connectedCallback()
    this.follow()
    this.watch()
  }
  private follow() {
    this.bindings?.abort()
    this.held.clear()
    this.bindings = new AbortController()
    const { signal } = this.bindings
    const release = (e: PointerEvent) => this.held.delete(e.pointerId)
    this.ownerDocument.addEventListener('lostpointercapture', release, { signal, capture: true })
    this.ownerDocument.addEventListener('pointerup', release, { signal })
    this.ownerDocument.addEventListener('pointercancel', release, { signal })
    this.ownerDocument.defaultView?.addEventListener(
      'blur',
      () => {
        this.held.clear()
        endChannelKnobs(this.renderRoot)
      },
      { signal },
    )
    for (const type of ['change', 'audio-name', 'tracks'])
      this.transport?.project.addEventListener(type, this.refreshOutput, { signal })
  }
  override disconnectedCallback() {
    this.bindings?.abort()
    this.unsubscribe?.()
    this.held.clear()
    endChannelKnobs(this.renderRoot)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (changed.has('sequence')) {
      this.held.clear()
      endChannelKnobs(this.renderRoot)
    }
    this.sounds.clear()
    if (this.isConnected && changed.has('transport')) this.follow()
    if (changed.has('sequence') || this.errorAt !== this.sequence.version) this.routeError = ''
    if (changed.has('input') || changed.has('sequence')) this.watch()
  }
  private sound(n: number) {
    // Only a visible meter with no outgoing note needs to inspect the
    // devices and their output routes. Several edits can precede a sample.
    const project = this.transport?.project
    if (!project) return
    if (!this.sounds.has(n)) {
      const bus = ownSound(project, n)
      this.sounds.set(n, bus ? audioLevel(project, bus) : undefined)
    }
    return this.sounds.get(n)?.()
  }
  private readonly meters = () => {
    if (!this.levels) return
    const values = this.levels.read(this.transport?.elapsed)
    this.latest = values
    for (const n of this.channels) {
      const { meter, before, after } = this.rows[n - 1]!
      const row = meter.value
      if (!row) continue
      const { input, output: notes, active } = values[n - 1]!
      const sound = notes ? undefined : this.sound(n)
      // On the scale of a velocity, where 127 is full.
      const output = sound ? Math.round(127 * Math.min(1, Math.max(...sound))) : notes
      const last = this.painted.get(row)
      const changed = !last || last.input !== input || last.output !== output || last.sound !== !!sound
      if (!changed && last.active === active) continue
      if (last?.active !== active) row.toggleAttribute('data-active', active)
      if (last?.input !== input) {
        row.style.setProperty('--in', (input * 100) / 127 + '%')
        row.setAttribute('aria-valuenow', String(input))
        before.value!.textContent = digits(input, 3)
      }
      if (last?.output !== output) {
        row.style.setProperty('--out', (output * 100) / 127 + '%')
        after.value!.textContent = digits(output, 3)
      }
      if (changed) row.setAttribute('aria-valuetext', `In ${input}, ${sound ? 'sound' : 'out'} ${output}`)
      row.dataset.reading = `${input}/${output}/${active}/${!!sound}`
      this.painted.set(row, { input, output, active, sound: !!sound })
    }
  }
  get channel() {
    return this.selected
  }
  get parameter() {
    return this.field
  }
  /** A press on a strip passes reveal = false. The strip is already on screen,
   * and scrolling would put another control under the finger. */
  select(n: number, field: MidiDial = this.field, reveal = true) {
    this.sequence.channel(n)
    if (!midiFields.includes(field)) throw RangeError('Unknown MIDI dial')
    if (reveal && n !== this.selected)
      this.rows[n - 1]!.strip.value?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    this.sequence.selectChannel(n)
    this.field = field
    this.requestUpdate()
  }
  /** Selecting an Explorer result must not turn, toggle or audition it. */
  async revealControl(n: number, key: string, current: () => boolean) {
    if (!this.channels.includes(n) || !current()) return false
    this.select(
      n,
      midiFields.find(id => key === id),
    )
    await this.updateComplete
    const strip = this.renderRoot.querySelector<HTMLElement>('.strip[data-selected]')
    if (!strip || this.selected !== n || !current()) return false
    return stripControl(strip, key, current)
  }
  private press(n: number, e: PointerEvent) {
    if (e.button === 0 && (e.target as Element).matches('input[type=range]'))
      this.held.set(e.pointerId, e.currentTarget as HTMLElement)
    this.select(n, this.field, false)
  }
  private dial(n: number, key: MidiDial, value: number) {
    // Native sliders move before input fires. A hold can mask the authored
    // edit, so refresh this strip even when its performed value is unchanged.
    this.rows[n - 1]!.inputRevision++
    this.requestUpdate()
    // An older finger can still mix its channel without repeatedly
    // scrolling back to it and replacing the newly selected device rack.
    const strip = this.rows[n - 1]!.strip.value
    if (n !== this.selected && strip && this.held.size) {
      for (const held of this.held.values()) {
        if (held === strip) return this.sequence.setChannel(n, { [key]: value })
      }
    }
    this.select(n, key, false)
    this.sequence.setChannel(n, { [key]: value })
  }
  private knob(n: number, k: MidiDial) {
    return channelKnob(k, {
      label: name(n) + ' ' + midiDials[k][0],
      value: this.sequence.channel(n)[k],
      change: v => this.dial(n, k, v),
    })
  }
  // A fader changes neither the MIDI effects nor the rack on the output.
  // Keep counts with the settings snapshot so a closed view never pins it.
  private readonly badges = new WeakMap<object, Map<number, EffectBadge>>()
  private effects(project: MusicProject, n: number, output: AudioDestination, order: readonly string[]) {
    // A disconnected strip has no rack. Avoid reading all Studio settings for it.
    const key = output === 'off' ? project : project.settings
    const inserts = output === 'off' ? undefined : project.inserts.order
    let rows = this.badges.get(key)
    if (!rows) {
      rows = new Map()
      this.badges.set(key, rows)
    }
    const last = rows.get(n)
    if (
      last?.output === output &&
      last.inserts === inserts &&
      last.order.length === order.length &&
      order.every((id, i) => id === last.order[i])
    )
      return last.count
    const count = effectCount(project, n)
    rows.set(n, { output, inserts, order, count })
    return count
  }
  private strip(n: number, active: boolean, bank?: ReturnType<typeof mixerRoutes>) {
    const refs = this.rows[n - 1]!
    const p = this.sequence.channel(n)
    const project = this.transport?.project
    const row = project?.sequence === this.sequence ? bank?.read(n) : undefined
    const chain = row?.chain ?? this.sequence.chainLayout(n)
    const output = project?.audioTo(n)
    const fx = !project
      ? chain.order.length
      : row && output
        ? this.effects(project, n, output, chain.order)
        : effectCount(project, n)
    // A channel retains its own program even when WF-33 is elsewhere.
    // Show the requested dial without moving the receiver to this strip.
    const program = project?.receiver.channel === n || (active && this.field === 'program')
    const attached = row?.attached ?? (project ? players(project, n, chain) : [])
    const routes = [
      this.sequence,
      n,
      output,
      this.menuInputs,
      ...attached.flatMap(({ title, bypassed }) => [title, bypassed]),
    ]
    const inputs = [
      ...routes,
      refs.inputRevision,
      active,
      fx,
      program,
      this.sequence.channelName(n),
      p.volume,
      p.pan,
      p.expression,
      p.program,
      p.mute,
      p.solo,
    ]
    // The tab order only changes when menus or the Program dial appear or
    // disappear. Keep the other controls in place during a fader drag.
    const controls = guard([program, !!project, ...routes], () =>
      ref(strip => this.stripFocus.rendered(strip)),
    )
    return guard(
      inputs,
      () => html`<div class="strip" ${ref(refs.strip)} ${controls} role="gridcell" aria-label=${name(n)} aria-selected=${active} ?data-selected=${active} @pointerdown=${(e: PointerEvent) => this.press(n, e)}
      @show-chain=${() => {
        this.select(n)
        void this.updateComplete.then(() => this.chain.value?.showDevices())
      }}>
      ${keyButton(
        html,
        { label: 'Select ' + name(n), class: 'number', pressed: active },
        html`${digits(n)}<small>FX ${fx}</small>`,
        () => this.select(n),
      )}
      <mixer-channel-name kind="MIDI" .channel=${n} .value=${this.sequence.channelName(n)} .fallback=${bank?.titles.get(n)}
        @channel-name-change=${(e: CustomEvent<ChannelRename>) => this.sequence.renameChannel(n, e.detail.name)}></mixer-channel-name>
      ${
        project
          ? guard(routes, () => {
              const edit = (action: () => void) => this.editRoute(action)
              return html`${midiInput(project, n, name(n), edit, this.readings, bank)}
                ${channelRouting(project, n, name(n), edit, chain, this.readings, bank)}`
            })
          : nothing
      }
      <div class="knobs"><div class="dials">${program ? this.knob(n, 'program') : nothing}${this.knob(n, 'pan')}${this.knob(n, 'expression')}</div></div>
      <div class="fader">
        <div class="meter" ${ref(refs.meter)} role="meter" aria-label=${name(n) + ' input velocity'} aria-valuemin="0" aria-valuemax="127" aria-valuenow="0">
          <div><i></i><i></i></div><b ${ref(refs.before)}>000</b><span ${ref(refs.after)}>000</span>
        </div>
        <label data-control="volume">${rangeInput({
          response: 'slider',
          label: name(n) + ' Volume',
          value: p.volume,
          min: 0,
          max: 127,
          step: 1,
          unit: '',
          tip: 'Volume · CC 7',
          change: v => this.dial(n, 'volume', v),
        })}<b>${digits(p.volume, 3)}</b></label>
      </div>
      <div class="switches">${(['mute', 'solo'] as const).map(key => toggleButton({ text: key === 'mute' ? 'M' : 'S', label: name(n) + ' ' + key, setting: key, pressed: p[key] }, () => this.sequence.setChannel(n, { [key]: !p[key] })))}
      </div>
    </div>`,
    )
  }
  private editRoute(edit: () => void) {
    this.routeError = ''
    try {
      edit()
    } catch (error) {
      this.errorAt = this.sequence.version
      this.routeError = error instanceof Error ? error.message : 'Invalid MIDI route'
    }
    this.requestUpdate()
  }
  private menuSample = false
  private readonly readings = () => {
    const position = this.transport?.elapsed
    // A floating routing menu may remain visible above a covered bank.
    // Share one sample across its rows without painting the hidden strips.
    if (!this.bankMeter?.shown && !this.menuSample && this.levels) {
      this.latest = this.levels.read(position)
      this.menuSample = true
      queueMicrotask(() => {
        this.menuSample = false
      })
    }
    return { levels: this.latest, position }
  }
  private async addTrack(project: MusicProject) {
    const id = project.addMidiTrack()
    await this.updateComplete
    this.rows[id - 1]!.strip.value?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  private readonly openSource = (event: CustomEvent<NoteSource>) => {
    if (!this.onDesk(event.detail)) return
    event.stopPropagation()
    void this.showSource(event.detail)
  }
  private onDesk({ channel }: NoteSource) {
    return channel !== undefined && this.channels.includes(channel)
  }
  /** Select the track that a source belongs to and show what plays there. */
  async showSource(source: NoteSource) {
    if (!this.onDesk(source) || !canShowSource(source, this.transport?.project)) return
    const { kind, channel } = source
    this.select(channel!)
    await this.updateComplete
    if (this.selected !== channel) return
    if (kind !== 'track') {
      await this.chain.value?.updateComplete
      const chain = this.chain.value
      if (chain && this.selected === channel && chain.channel === channel) chain.openSource(source)
    }
  }
  /** Open the picker of the selected track at a device or a folder. Returns the
   * way to close it. Without a track there is none. */
  async pick(at: string) {
    await this.updateComplete
    return this.chain.value?.pick(at)
  }
  /** A host can take over the jump before the chain shows its audio output. */
  private showEffects(bus: AudioDestination) {
    const event = new CustomEvent('open-audio-strip', { detail: bus, cancelable: true })
    if (this.dispatchEvent(event)) void this.chain.value?.showOutput()
  }
  private page(direction: number) {
    const bank = this.renderRoot.querySelector('main')!
    const strip = bank.querySelector('.strip')
    if (!strip) return
    const gap = parseFloat(getComputedStyle(strip.parentElement!).columnGap)
    const width = strip.getBoundingClientRect().width + gap
    const count = Math.round((bank.clientWidth + gap) / width)
    const first = Math.round(bank.scrollLeft / width)
    const last = Math.max(0, this.channels.length - count)
    const start =
      direction > 0
        ? first >= last
          ? 0
          : Math.min(last, first + count)
        : first <= 0
          ? last
          : Math.max(0, first - count)
    bank.scrollLeft = start * width
  }
  protected override render() {
    const n = this.selected
    const project = this.transport?.project
    const bank = project && this.channels.length ? mixerRoutes(project) : undefined
    // Compare the shared routing inputs once. A fader drag otherwise copies and
    // compares every channel's routing data in each strip's three Lit guards.
    const inputs = bank?.dependencies ?? []
    if (inputs.length !== this.menuInputs.length || inputs.some((v, i) => v !== this.menuInputs[i]))
      this.menuInputs = inputs
    // A bypassed instrument keeps its place and its strip.
    const attached = bank
      ? bank
          .read(n)
          .attached.map(({ title }) => title)
          .join(' + ')
      : ''
    // A channel, its instrument and its strip often share a name. Say it once.
    const title = bank?.titles.get(n)
    const heading = project && bank ? channelHeading(project, n, title) : ''
    const output = project && bank ? audioLabel(project, n, bank.strips) : ''
    const destination = project && bank ? project.destination(n) : undefined
    const strip = output === title || output === attached ? '' : output + ' · '
    // WaterfallMusic keeps its transport on the desktop. The transport slot
    // is for SDK hosts that place their own in the mixer.
    return html`<article style=${midiPlate}>
      <header><strong>WM<span>16</span></strong>
        <slot name="audition"></slot>
        <slot name="transport"></slot>
        ${
          project
            ? html`<div class="track-controls">${trackControls(
                'MIDI',
                this.channels.length,
                channelNumbers.length,
                this.channels.length ? heading : undefined,
                () => this.addTrack(project),
                () => project.removeMidiTrack(n),
              )}</div>`
            : nothing
        }
        <div class="bank" ?hidden=${this.channels.length < 2}>
          ${keyButton(html, { label: 'Previous channels' }, '‹', () => this.page(-1))}
          ${project ? nothing : html`<span>CH 1–16</span>`}
          ${keyButton(html, { label: 'Next channels' }, '›', () => this.page(1))}
        </div>
        ${
          // Keep the row for a channel without an instrument, so selecting it moves nothing.
          project && this.channels.length
            ? html`<div class="receivers">
          <span title=${heading}>${heading}</span>
          ${attached === title ? nothing : html`<b title=${attached}>${attached || 'No instrument'}</b>`}
          <i class=${attached ? nothing : 'idle'} aria-hidden="true">→</i>
          ${keyButton(
            html,
            {
              label: output + ' · Audio FX',
              class: attached ? undefined : 'idle',
              disabled:
                !attached || !destination || (!!this.windows?.openAudio && !project.hasStrip(destination)),
            },
            html`${strip}Audio FX`,
            () => this.showEffects(project.audioTo(n)),
          )}
        </div>`
            : nothing
        }
        <span class="legend"><i></i>IN <i></i>OUT</span>
      </header>
      ${this.routeError ? html`<div role="alert">${this.routeError}</div>` : nothing}
      <main ${ref(this.chainSize.strips)}>${
        this.channels.length
          ? html`<div role="grid" aria-label="MIDI tracks"><div class="strips" role="row" style=${`--used:${this.channels.length}`}>${repeat(
              this.channels,
              i => i + '/' + project?.trackId(i),
              i => this.strip(i, i === n, bank),
            )}</div></div>`
          : project
            ? firstTrack('MIDI', () => this.addTrack(project))
            : nothing
      }</main>
      ${
        project && this.channels.length
          ? html`${this.chainSize.stripsLine()}<div class="bay" ${ref(this.chainSize.bay)}><div class="pane"><music-track-chain ${ref(this.chain)} .project=${project} .transport=${this.transport} .channel=${n}
        .windows=${this.windows} .context=${this.context} .input=${this.input}
        @open-note-source=${this.openSource}></music-track-chain></div>${this.chainSize.chainLine()}</div>`
          : nothing
      }
    </article>`
  }
}
customElements.define('midi-channel-mixer', MidiChannelMixer)
