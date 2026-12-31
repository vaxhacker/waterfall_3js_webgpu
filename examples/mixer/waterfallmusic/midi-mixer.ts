import {
  trackControls,
  channelArm,
  type ChannelRename,
  type MonitorMode,
} from '@waterfallsim/studio/ui/channel-controls'
import { generators } from '@waterfallmusic/sdk/generators/bank'
import { html, nothing, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import { ref } from 'lit/directives/ref.js'
import { repeat } from 'lit/directives/repeat.js'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import { audioLabel, channelRouting, listeners, routingStyles } from '@waterfallmusic/sdk/midi-routing'
import { indexedSelect, rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { MidiLevels } from '@waterfallmusic/sdk/midi-meter'
import { channelKnob } from '@waterfallmusic/sdk/channel-strip'
import type { NoteSource } from '@waterfallmusic/sdk/chain-signal'
import type { DeviceWindows } from '@waterfallmusic/sdk/device-windows'
import { undoDeviceButton } from '@waterfallmusic/sdk/track-chain'
import type { DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import type { MidiOutput } from '@waterfallmusic/sdk/midi-output'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import { ChainSize } from '@waterfallmusic/sdk/chain-size'
import { takeEditor } from '@waterfallmusic/sdk/take-editor'
import {
  channelNumbers,
  midiDials,
  midiFields,
  type MidiDial,
  type MidiFeed,
} from '@waterfallmusic/sdk/sequence'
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
  private unsubscribe?: (() => void) | undefined
  private timer?: number
  private readonly refreshOutput = () => this.requestUpdate()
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
    if (changed.has('output')) {
      changed.get('output')?.removeEventListener('change', this.refreshOutput)
      this.output?.addEventListener('change', this.refreshOutput)
    }
    if (changed.has('transport')) {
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
    this.renderRoot.querySelectorAll<HTMLElement>('.meter').forEach((row, i) => {
      const { input, output, active } = values[this.channels[i]! - 1]!
      const key = [input, output, active].join('/')
      if (row.dataset.reading === key) return
      row.dataset.reading = key
      row.toggleAttribute('data-active', active)
      row.style.setProperty('--in', (input * 100) / 127 + '%')
      row.style.setProperty('--out', (output * 100) / 127 + '%')
      row.setAttribute('aria-valuenow', String(input))
      row.setAttribute('aria-valuetext', `In ${input}, out ${output}`)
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
    return html`<section class="strip" aria-label=${name(n)} ?data-selected=${active} @focusin=${() => this.select(n, this.field, false)} @pointerdown=${() => this.select(n, this.field, false)}>
      <button class="number" aria-pressed=${active} aria-label=${'Select ' + name(n)} @click=${() => this.select(n)}>${digits(n)}<small>FX ${chain.order.length}</small></button>
      <mixer-channel-name kind="MIDI" .channel=${n} .value=${this.sequence.channelName(n)}
        @channel-name-change=${(e: CustomEvent<ChannelRename>) => this.sequence.renameChannel(n, e.detail.name)}></mixer-channel-name>
      ${project ? this.inputControls(n, feed) : nothing}
      ${project ? channelRouting(project, n, name(n), action => this.editRoute(action), chain) : nothing}
      ${this.knob(n, 'program')}${this.knob(n, 'pan')}${this.knob(n, 'expression')}
      <div class="fader">
        <div class="meter" role="meter" aria-label=${name(n) + ' input velocity'} aria-valuemin="0" aria-valuemax="127" aria-valuenow="0"
          title="Input velocity · Output velocity after MIDI effects">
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
    </section>`
  }
  private editRoute(edit: () => void) {
    this.routeError = ''
    try {
      edit()
    } catch (error) {
      this.errorAt = this.sequence.version
      this.routeError = error instanceof Error ? error.message : 'Invalid MIDI route'
    }
    // Even failed edits must restore the select's actual DOM value.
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
  private inputControls(n: number, feed?: MidiFeed) {
    const song = this.sequence
    const label = name(n)
    const channel = feed?.stage.startsWith('channel')
    const value = feed ? (channel ? 'channel:' : 'track:') + feed.source : ''
    const choose = (event: Event) => {
      const select = event.currentTarget as HTMLSelectElement
      const [kind, id] = select.value.split(':')
      select.value = value
      const source = Number(id)
      if (!source) return this.setFeed(n)
      if (kind === 'layer')
        return this.editRoute(() => {
          const layers = song.layerChannels(source)
          song.setLayers(source, layers.includes(n) ? layers.filter(i => i !== n) : [...layers, n])
        })
      this.setFeed(n, {
        source,
        stage: kind === 'channel' ? 'channel' : 'post',
        monitor: feed?.monitor ?? 'auto',
        armed: feed?.armed ?? false,
        onStrip: true,
      })
    }
    const option = (id: string, title: string) =>
      html`<option value=${id} .selected=${live(id === value)}>${title}</option>`
    const tap = (e: Event) => {
      if (!feed) return
      const pre = (e.currentTarget as HTMLSelectElement).value === 'pre'
      this.setFeed(n, { ...feed, stage: channel ? (pre ? 'channel-pre' : 'channel') : pre ? 'pre' : 'post' })
    }
    // Future hardware input belongs in MIDI From as a port, followed by
    // its channel chooser. Gate incoming events through the same monitor
    // and arm state. Never request device permission while drawing a strip.
    return html`<div class="input-stack">
      <label class="routing" title=${feed && channel ? song.channelLabel(feed.source) : nothing}>MIDI From
        <select aria-label=${label + ' MIDI From'} @change=${choose}>
          ${option('', 'No Input')}
          <optgroup label="MIDI channels">${this.channels.filter(i => i !== n).map(i => option('channel:' + i, song.channelLabel(i)))}</optgroup>
          <optgroup label="PX tracks">${channelNumbers
            .filter(i => i !== n)
            .map(i => {
              const id = song.generator(i).active
              return option('track:' + i, 'PX ' + digits(i) + (id ? ' · ' + generators[id]!.title : ''))
            })}</optgroup>
          <optgroup label="Layer PX after track FX">${channelNumbers
            .filter(i => song.track(i).channel !== n)
            .map(i =>
              option(
                'layer:' + i,
                (song.layerChannels(i).includes(n) ? 'Remove ' : 'Add ') + 'PX ' + digits(i),
              ),
            )}</optgroup>
        </select>
      </label>
      ${
        feed
          ? html`<label class="routing tap">
        <select aria-label=${label + ' MIDI tap'} @change=${tap}>
          <option value="pre" .selected=${live(feed.stage === 'pre' || feed.stage === 'channel-pre')}>Pre FX</option>
          <option value="post" .selected=${live(feed.stage === 'post' || feed.stage === 'channel')}>Post FX</option>
        </select></label>`
          : nothing
      }
    </div>
    <mixer-channel-monitor .label=${label} .mode=${feed?.monitor ?? 'auto'} ?disabled=${!feed}
      @monitor-change=${(e: CustomEvent<MonitorMode>) => feed && this.setFeed(n, { ...feed, monitor: e.detail })}>
    </mixer-channel-monitor>`
  }
  private readonly openSource = (event: CustomEvent<NoteSource>) => {
    const { kind, channel } = event.detail
    if (kind === 'take') {
      const takes = this.renderRoot.querySelector<HTMLDetailsElement>('.takes')
      if (takes) takes.open = true
      takes?.scrollIntoView({ block: 'nearest' })
    } else if (kind === 'track' && channel && this.channels.includes(channel)) this.select(channel)
    else return
    event.stopPropagation()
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
    const attached = project && this.channels.length ? listeners(project, n).join(' + ') : ''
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
                this.channels.length ? this.sequence.channelLabel(n) : undefined,
                async () => {
                  const id = project.addMidiTrack()
                  await this.updateComplete
                  this.renderRoot
                    .querySelectorAll('.strip')
                    [this.channels.indexOf(id)]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
                },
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
          <span title=${this.sequence.channelLabel(n)}>${this.sequence.channelLabel(n)}</span>
          <b title=${attached}>${attached || 'No instrument'}</b>
          <i class=${attached ? nothing : 'idle'} aria-hidden="true">→</i>
          <button type="button" class=${attached ? nothing : 'idle'} ?disabled=${!attached || project.audioTo(n) === 'source' || project.audioTo(n) === 'off'}
            title=${audioLabel(project, n) + ' · Audio FX'}
            @click=${() => this.dispatchEvent(new CustomEvent('open-audio-strip', { detail: project.audioTo(n) }))}>
            ${audioLabel(project, n)} · Audio FX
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
          ? html`<div class="strips">${repeat(
              this.channels,
              i => i,
              i => this.strip(i),
            )}</div>`
          : html`<div class="empty"><span>No MIDI tracks · Use + to add a track.</span></div>`
      }</main>
      ${
        project && this.channels.length
          ? html`${this.chainSize.stripsLine()}<div class="bay" ${ref(this.chainSize.bay)}><div class="pane"><music-track-chain .project=${project} .transport=${this.transport} .channel=${n}
        .windows=${this.windows} .context=${this.context} .input=${this.input}
        @open-note-source=${this.openSource}></music-track-chain></div>${this.chainSize.chainLine()}</div>`
          : nothing
      }
      ${
        project && this.channels.length
          ? html`<details class="takes">
        <summary>MIDI take · ${this.sequence.channelLabel(n)}</summary>
        ${takeEditor(this.sequence, n)}
        ${this.sequence.armedInputs.length > 1 ? html`<button type="button" @click=${() => this.editRoute(() => this.sequence.printArmedInputs())}>Print all armed inputs</button>` : nothing}
      </details>`
          : nothing
      }
      ${this.output ? this.sends(this.output) : nothing}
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
        ${out.hasAccess && !out.pending ? (ports.length ? indexedSelect({ label: 'MIDI output port' }, ['Choose output', ...ports.map(p => p.name)], selected + 1, i => out.select(ports[i - 1]?.id)) : html`<span role="status">No outputs connected</span>`) : null}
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
