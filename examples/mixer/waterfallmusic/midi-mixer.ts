import { type NoteSource, ownSound } from '@waterfallmusic/sdk/chain-signal'
import { ChainSize } from '@waterfallmusic/sdk/chain-size'
import { channelKnob } from '@waterfallmusic/sdk/channel-strip'
import { channelHeading, channelTitles, players } from '@waterfallmusic/sdk/channel-title'
import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { DeviceWindows } from '@waterfallmusic/sdk/device-windows'
import { MidiLevels } from '@waterfallmusic/sdk/midi-meter'
import '@waterfallmusic/sdk/dropdown'
import type { MidiOutput } from '@waterfallmusic/sdk/midi-output'
import {
  audioLabel,
  audioLevel,
  channelRouting,
  midiInput,
  routingStyles,
} from '@waterfallmusic/sdk/midi-routing'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import type { AudioDestination, MusicProject } from '@waterfallmusic/sdk/project'
import {
  channelNumbers,
  type MidiDial,
  type MidiFeed,
  midiDials,
  midiFields,
} from '@waterfallmusic/sdk/sequence'
import { StripFocus } from '@waterfallmusic/sdk/strip-focus'
import { takeEditor } from '@waterfallmusic/sdk/take-editor'
import { type MusicTrackChain, undoDeviceButton } from '@waterfallmusic/sdk/track-chain'
import type { DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import { effectCount } from '@waterfallmusic/sdk/track-devices'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import { rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import {
  type ChannelRename,
  channelArm,
  firstTrack,
  type MonitorMode,
  trackControls,
} from '@waterfallsim/studio/ui/channel-controls'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { html, nothing, type PropertyValues } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { repeat } from 'lit/directives/repeat.js'
import styles from './midi-mixer.css'
import falls from './mixer-falls.webp'

const digits = (n: number, width = 2) => String(n).padStart(width, '0')
const name = (n: number) => 'MIDI channel ' + n
export class MidiChannelMixer extends SequencePanel {
  static override properties = {
    ...SequencePanel.properties,
    output: { attribute: false },
    transport: { attribute: false },
    input: { attribute: false },
    windows: { attribute: false },
    context: { attribute: false },
  }
  static override styles = [styles, routingStyles]
  declare output?: MidiOutput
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
  private readonly rotary = new RotaryDrag()
  private levels?: MidiLevels
  private latest?: ReturnType<MidiLevels['read']>
  /** Reads the sound of each track that has a device which needs no notes. */
  private sounds = new Map<number, ReturnType<typeof audioLevel>>()
  private unsubscribe?: (() => void) | undefined
  private timer?: number
  private readonly refreshOutput = () => this.requestUpdate()
  constructor() {
    super()
    new StripFocus(this, () => [...this.renderRoot.querySelectorAll<HTMLElement>('.strip')])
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
    this.output?.addEventListener('change', this.refreshOutput)
    this.transport?.project.addEventListener('change', this.refreshOutput)
    this.transport?.project.addEventListener('audio-name', this.refreshOutput)
    this.transport?.project.addEventListener('tracks', this.refreshOutput)
    this.watch()
    this.timer = window.setInterval(this.meters, 40)
  }
  override disconnectedCallback() {
    window.clearInterval(this.timer)
    this.unsubscribe?.()
    this.rotary.end()
    this.output?.removeEventListener('change', this.refreshOutput)
    this.transport?.project.removeEventListener('change', this.refreshOutput)
    this.transport?.project.removeEventListener('audio-name', this.refreshOutput)
    this.transport?.project.removeEventListener('tracks', this.refreshOutput)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    const project = this.transport?.project
    this.titles = project && channelTitles(project)
    this.sounds = new Map(
      this.channels.flatMap(n => {
        const bus = project && ownSound(project, n)
        return bus ? [[n, audioLevel(project, bus)]] : []
      }),
    )
    if (this.isConnected && changed.has('output')) {
      changed.get('output')?.removeEventListener('change', this.refreshOutput)
      this.output?.addEventListener('change', this.refreshOutput)
    }
    if (this.isConnected && changed.has('transport')) {
      changed.get('transport')?.project.removeEventListener('change', this.refreshOutput)
      changed.get('transport')?.project.removeEventListener('audio-name', this.refreshOutput)
      changed.get('transport')?.project.removeEventListener('tracks', this.refreshOutput)
      this.transport?.project.addEventListener('change', this.refreshOutput)
      this.transport?.project.addEventListener('audio-name', this.refreshOutput)
      this.transport?.project.addEventListener('tracks', this.refreshOutput)
    }
    if (changed.has('sequence') || this.errorAt !== this.sequence.version) this.routeError = ''
    if (changed.has('input') || changed.has('sequence')) this.watch()
  }
  private readonly meters = () => {
    if (!this.levels || !this.offsetWidth) return
    const values = this.levels.read(this.transport?.playing ? this.transport.position : undefined)
    this.latest = values
    this.renderRoot.querySelectorAll<HTMLElement>('.meter').forEach((row, i) => {
      const n = this.channels[i]!
      const { input, output: notes, active } = values[n - 1]!
      const sound = notes ? undefined : this.sounds.get(n)?.()
      // On the scale of a velocity, where 127 is full.
      const output = sound ? Math.round(127 * Math.min(1, Math.max(...sound))) : notes
      const key = [input, output, active].join('/')
      if (row.dataset.reading === key) return
      row.dataset.reading = key
      row.toggleAttribute('data-active', active)
      row.style.setProperty('--in', (input * 100) / 127 + '%')
      row.style.setProperty('--out', (output * 100) / 127 + '%')
      row.setAttribute('aria-valuenow', String(input))
      row.setAttribute('aria-valuetext', `In ${input}, ${sound ? 'sound' : 'out'} ${output}`)
      row.querySelector('b')!.textContent = digits(input, 3)
      row.querySelector('span')!.textContent = digits(output, 3)
    })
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
      this.renderRoot
        ?.querySelectorAll('.strip')
        [this.channels.indexOf(n)]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    this.sequence.selectChannel(n)
    this.field = field
    this.requestUpdate()
  }
  private knob(n: number, k: MidiDial) {
    return channelKnob(k, {
      label: name(n) + ' ' + midiDials[k][0],
      value: this.sequence.channel(n)[k],
      rotary: this.rotary,
      change: v => {
        this.select(n, k)
        this.sequence.setChannel(n, { [k]: v })
      },
    })
  }
  private strip(n: number) {
    const p = this.sequence.channel(n)
    const project = this.transport?.project
    const active = n === this.selected
    const chain = this.sequence.chain(n)
    const feed = this.sequence.routing(n).feed
    return html`<div class="strip" role="gridcell" aria-label=${name(n)} aria-selected=${active} ?data-selected=${active} @pointerdown=${() => this.select(n, this.field, false)}
      @show-chain=${() => {
        this.select(n)
        void this.updateComplete.then(() =>
          this.renderRoot.querySelector('.rack')?.scrollIntoView({ block: 'nearest' }),
        )
      }}>
      <button class="number" aria-pressed=${active} aria-label=${'Select ' + name(n)} @click=${() => this.select(n)}>${digits(n)}<small>FX ${project ? effectCount(project, n) : chain.order.length}</small></button>
      <mixer-channel-name kind="MIDI" .channel=${n} .value=${this.sequence.channelName(n)} .fallback=${this.titles?.get(n)}
        @channel-name-change=${(e: CustomEvent<ChannelRename>) => this.sequence.renameChannel(n, e.detail.name)}></mixer-channel-name>
      ${project ? this.inputControls(project, n, feed) : nothing}
      ${project ? channelRouting(project, n, name(n), action => this.editRoute(action), chain, this.readings) : nothing}
      <div class="knobs"><div class="dials">${this.knob(n, 'program')}${this.knob(n, 'pan')}${this.knob(n, 'expression')}</div></div>
      <div class="fader">
        <div class="meter" role="meter" aria-label=${name(n) + ' input velocity'} aria-valuemin="0" aria-valuemax="127" aria-valuenow="0"
          title="Notes in · Notes out, or the sound of a device that needs none">
          <div><i></i><i></i></div><b>000</b><span>000</span>
        </div>
        <label>${rangeInput({
          label: name(n) + ' Volume',
          value: p.volume,
          min: 0,
          max: 127,
          step: 1,
          unit: '',
          tip: 'Volume · CC 7',
          change: v => {
            this.select(n, 'volume')
            this.sequence.setChannel(n, { volume: v })
          },
        })}<b>${digits(p.volume, 3)}</b></label>
      </div>
      <div class="switches">${(['mute', 'solo'] as const).map(key => toggleButton({ text: key === 'mute' ? 'M' : 'S', label: name(n) + ' ' + key, pressed: p[key] }, () => this.sequence.setChannel(n, { [key]: !p[key] })))}
      ${feed ? channelArm(name(n), feed.armed, armed => this.setFeed(n, { ...feed, armed })) : nothing}
      </div>
    </div>`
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
  private setFeed(n: number, feed?: MidiFeed) {
    this.editRoute(() => {
      const route = this.sequence.routing(n)
      if (feed) route.feed = feed
      else delete route.feed
      this.sequence.setRouting(n, route)
    })
  }
  private titles?: ReadonlyMap<number, string> | undefined
  private heading(n: number) {
    const { transport } = this
    return transport
      ? channelHeading(transport.project, n, this.titles?.get(n))
      : this.sequence.channelLabel(n)
  }
  private readonly readings = () => ({
    levels: this.latest,
    position: this.transport?.playing ? this.transport.position : undefined,
  })
  // Future hardware input belongs in MIDI From as a port, followed by
  // its channel chooser. Gate incoming events through the same monitor
  // and arm state. Never request device permission while drawing a strip.
  private async addTrack(project: MusicProject) {
    const id = project.addMidiTrack()
    await this.updateComplete
    this.renderRoot
      .querySelectorAll('.strip')
      [this.channels.indexOf(id)]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  private inputControls(project: MusicProject, n: number, feed?: MidiFeed) {
    const label = name(n)
    return html`${midiInput(project, n, label, action => this.editRoute(action), this.readings)}
    <mixer-channel-monitor .label=${label} .mode=${feed?.monitor ?? 'auto'} ?disabled=${!feed}
      @monitor-change=${(e: CustomEvent<MonitorMode>) => feed && this.setFeed(n, { ...feed, monitor: e.detail })}>
    </mixer-channel-monitor>`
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
    if (!this.onDesk(source)) return
    const { kind, channel } = source
    this.select(channel!)
    await this.updateComplete
    if (kind === 'take') {
      const takes = this.renderRoot.querySelector<HTMLDetailsElement>('.takes')
      if (takes) takes.open = true
      takes?.scrollIntoView({ block: 'nearest' })
    } else if (kind !== 'track') {
      await this.chain.value?.updateComplete
      this.chain.value?.openSource(source)
    }
  }
  /** Open the picker of the selected track at a device or a folder. Returns the
   * way to close it. Without a track there is none. */
  async pick(at: string) {
    await this.updateComplete
    return this.chain.value?.pick(at)
  }
  /** The effects of the strip that a track plays into are in its chain. A host
   * with a mixer of its own can cancel the event and show them there. */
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
    // A bypassed instrument keeps its place and its strip.
    const attached =
      project && this.channels.length
        ? players(project, n)
            .map(({ title }) => title)
            .join(' + ')
        : ''
    const sends = this.output ? this.sends(this.output) : nothing
    // A channel, its instrument and its strip often share a name. Say it once.
    const title = this.titles?.get(n)
    const output = project ? audioLabel(project, n) : ''
    const strip = output === title || output === attached ? '' : output + ' · '
    // WaterfallMusic keeps its transport on the desktop. The transport slot
    // is for SDK hosts that place their own in the mixer.
    return html`<article style=${`--falls:url("${falls}")`}>
      <header><strong>WM<span>16</span></strong>
        <slot name="audition"></slot>
        <slot name="transport"></slot>
        ${
          project
            ? html`<div class="track-controls">${trackControls(
                'MIDI',
                this.channels.length,
                channelNumbers.length,
                this.channels.length ? this.heading(n) : undefined,
                () => this.addTrack(project),
                () => project.removeMidiTrack(n),
                {
                  label: project.removedTrack,
                  problem: project.undoProblem,
                  run: () => project.undoRemoveTrack(),
                },
              )}${undoDeviceButton(project)}</div>`
            : nothing
        }
        <div class="bank" ?hidden=${this.channels.length < 2}>
          <button aria-label="Previous channels" @click=${() => this.page(-1)}>‹</button>
          ${project ? nothing : html`<span>CH 1–16</span>`}
          <button aria-label="Next channels" @click=${() => this.page(1)}>›</button>
        </div>
        ${
          // Keep the row for a channel without an instrument, so selecting it moves nothing.
          project && this.channels.length
            ? html`<div class="receivers">
          <span title=${this.heading(n)}>${this.heading(n)}</span>
          ${attached === title ? nothing : html`<b title=${attached}>${attached || 'No instrument'}</b>`}
          <i class=${attached ? nothing : 'idle'} aria-hidden="true">→</i>
          <button type="button" class=${attached ? nothing : 'idle'} ?disabled=${!attached || project.audioTo(n) === 'source' || project.audioTo(n) === 'off'}
            title=${output + ' · Audio FX'} aria-label=${output + ' · Audio FX'}
            @click=${() => this.showEffects(project.audioTo(n))}>
            ${strip}Audio FX
          </button>
        </div>`
            : nothing
        }
        ${this.sequence.canUndoRouting ? html`<button class="undo" aria-label="Undo routing" @click=${() => this.editRoute(() => this.sequence.undoRouting())}>Undo</button>` : nothing}
        <span class="legend"><i></i>IN <i></i>OUT · VELOCITY</span>
      </header>
      ${this.routeError ? html`<div role="alert">${this.routeError}</div>` : nothing}
      <main ${ref(this.chainSize.strips)}>${
        this.channels.length
          ? html`<div role="grid" aria-label="MIDI tracks"><div class="strips" role="row">${repeat(
              this.channels,
              i => i + '/' + project?.trackId(i),
              i => this.strip(i),
            )}</div></div>`
          : project
            ? firstTrack('MIDI', () => this.addTrack(project))
            : nothing
      }</main>
      ${
        project && this.channels.length
          ? html`${this.chainSize.stripsLine()}<div class="bay" ${ref(this.chainSize.bay)}><div class="pane"><music-track-chain ${ref(this.chain)} .project=${project} .transport=${this.transport} .channel=${n}
        .windows=${this.windows} .context=${this.context} .input=${this.input} .apart=${this.chainSize.roomy}
        @open-note-source=${this.openSource}></music-track-chain><details class="takes">
        <summary>MIDI take · ${this.heading(n)}</summary>
        ${takeEditor(this.sequence, n)}
        ${this.sequence.armedInputs.length > 1 ? html`<button type="button" @click=${() => this.editRoute(() => this.sequence.printArmedInputs())}>Print all armed inputs</button>` : nothing}
      </details>${sends}</div>${this.chainSize.chainLine()}</div>`
          : sends
      }
    </article>`
  }
  private sends(out: MidiOutput) {
    const ports = out.ports()
    const { armed, connected } = out.describe()
    // Keep earlier port grants visible even when the loaded song has fewer tracks.
    const sends = channelNumbers.filter(n => this.channels.includes(n) || armed.includes(n))
    const selected = ports.findIndex(p => p.id === out.selected)
    return html`<div class="output">
      <strong>MIDI OUT <span>${out.error || (out.pending ? 'Connecting…' : connected ? (armed.length ? 'CH ' + armed.map(n => digits(n)).join(' · ') : 'Select channels') : 'Off')}</span></strong>
      <div class="ports">
        <button ?disabled=${out.pending} @click=${() => out.connect()}>${out.hasAccess ? 'Rescan outputs' : 'Connect MIDI output'}</button>
        ${out.hasAccess && !out.pending ? (ports.length ? choiceMenu(html, { label: 'MIDI output port', choices: ['Choose output', ...ports.map(p => p.name)] }, selected + 1, i => out.select(ports[i - 1]?.id)) : html`<span role="status">No outputs connected</span>`) : null}
        ${out.hasAccess || out.pending ? html`<button @click=${() => out.disconnect()}>Disconnect output</button>` : null}
      </div>
      ${
        connected
          ? html`<p>Choose channels to send notes, program and CC 7, 10 and 11 during playback. Use a dedicated output. Stop clears its queued messages.</p>
      <div class="sends" role="group" aria-label="MIDI sends">${sends.map(n => toggleButton({ text: digits(n), label: 'Send MIDI channel ' + n, pressed: armed.includes(n) }, () => out.arm(n, !armed.includes(n))))}</div>`
          : null
      }
    </div>`
  }
}
customElements.define('midi-channel-mixer', MidiChannelMixer)
