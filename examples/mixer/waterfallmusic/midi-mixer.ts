import {
  trackControls,
  channelArm,
  type ChannelRename,
  type MonitorMode,
} from '@waterfallsim/studio/ui/channel-controls'
import { devicePanel } from '@waterfallmusic/sdk/devices/panel'
import { deviceBank, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
import { isBasic } from '@waterfallmusic/sdk/midi-effects'
import { html, svg, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import {
  audioLabel,
  channelRouting,
  listeners,
  midiInput,
  routingStyles,
} from '@waterfallmusic/sdk/midi-routing'
import { channelHeading, channelTitles } from '@waterfallmusic/sdk/channel-title'
import { StripFocus } from '@waterfallmusic/sdk/strip-focus'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { indexedSelect, rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import type { RackDevice } from '@waterfallsim/studio/ui/rack-device'
import '@waterfallsim/studio/ui/rack-device'
import '@waterfallsim/studio/ui/rack-add'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { MidiLevels } from '@waterfallmusic/sdk/midi-meter'
import {
  midiControls,
  midiDevices,
  type MidiControl,
  type MidiDevice,
  type MidiChain,
} from '@waterfallmusic/sdk/midi-effects'
import type { MidiOutput } from '@waterfallmusic/sdk/midi-output'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import { takeEditor } from '@waterfallmusic/sdk/take-editor'
import {
  channelNumbers,
  midiDials,
  midiFields,
  type MidiDial,
  type MidiFeed,
} from '@waterfallmusic/sdk/sequence'
import { rackStyles } from '@waterfallmusic/sdk/devices/styles'
import styles from './midi-mixer.css'
import dusk from './cascade-dusk.webp'
import firelight from './cascade-firelight.webp'
import ice from './cascade-ice.webp'
import storm from './cascade-storm.webp'
import amber from './cascade-amber.webp'
import falls from './mixer-falls.webp'

const scenes = [dusk, firelight, ice, storm, amber].map((url, i) => `--cascade-${i}:url("${url}")`).join(';')

const digits = (n: number, width = 2) => String(n).padStart(width, '0')
const name = (n: number) => 'MIDI channel ' + n
const devices = Object.keys(midiDevices) as MidiDevice[]
// Each section uses the audio rack's keyboard and pointer picker. The
// preview receives an isolated patch and has no connection to transport.
const sections = [
  ['Generators', 'generator'],
  ['Instruments', 'instrument'],
  ['Audio FX', 'effect'],
  ['MIDI tools', 'transform'],
  ['Monitors', 'monitor'],
] as const
const previewDevice = (id: string, channel: number, tempo: number, length: number) => {
  const d = deviceBank.get(id)
  if (isBasic(id)) {
    const { name, fields } = midiDevices[id]
    return html`<section style=${`padding:24px;font:20px/1.5 system-ui;color:white;background:#102832;box-shadow:inset 0 0 0 2px #7dd6bc;${scenes}`}>
      <h3 style="margin:0;color:#9dffe1">${name}</h3>
      ${fields.map(key => midiControls[key].label).join(' · ')}
    </section>`
  }
  if (!d) return nothing
  const patch = defaultsFor(d)
  const view = Array.from(id).reduce((value, letter) => (value * 31 + letter.charCodeAt(0)) % 5, 0)
  return html`<section style=${`color:white;font:18px/1.4 system-ui;padding:20px;background:${d.surface};--light:${d.accent};--surface:${d.surface};--cascade:var(--cascade-${view});border:2px solid ${d.accent};border-radius:12px;container-type:inline-size;${scenes}`}>
    <h3 style="margin:0 0 12px;font-size:28px;color:var(--light)">${d.title}</h3>
    <div class="art">${d.face({ notes: [], controls: [], channel, length, tempo, patch, tick: 0, html, svg, change: () => {}, now: () => -1 })}</div></section>`
}
const data = (n: number, k: MidiDial) =>
  k === 'pan' ? (n === 64 ? 'C' : n < 64 ? 'L' + digits(64 - n) : 'R' + digits(n - 64)) : digits(n, 3)

export class MidiChannelMixer extends SequencePanel {
  static override properties = {
    ...SequencePanel.properties,
    output: { attribute: false },
    transport: { attribute: false },
    input: { attribute: false },
  }
  static override styles = [styles, rackStyles, routingStyles]
  declare output?: MidiOutput
  declare transport?: MusicTransport
  declare input?: MidiInputs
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
  private readonly folded = new Set<string>()
  private levels?: MidiLevels
  private latest?: ReturnType<MidiLevels['read']>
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
    this.titles = this.transport && channelTitles(this.transport.project)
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
  private lastFrame = 0
  private readonly meters = () => {
    if (!this.levels || !this.offsetWidth) return
    if (
      this.transport?.playing &&
      this.renderRoot.querySelector('.unit') &&
      performance.now() - this.lastFrame > 110
    ) {
      this.lastFrame = performance.now()
      this.requestUpdate()
    }
    const values = this.levels.read(this.transport?.playing ? this.transport.position : undefined)
    this.latest = values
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
    const [label, cc, reset] = midiDials[k]
    const value = this.sequence.channel(n)[k]
    const formatted = data(value, k)
    const set = (v: number) => {
      this.select(n, k)
      this.sequence.setChannel(n, { [k]: v })
    }
    return html`<label class="knob" title=${label + ' · ' + (cc === null ? 'Program change' : 'CC ' + cc) + ' · Double-click to reset'}>
      <i style=${'--turn:' + (value - 64) * 2.1 + 'deg'}></i>
      <input type="range" min="0" max="127" step="1" aria-label=${name(n) + ' ' + label}
        aria-valuetext=${formatted} .value=${String(value)}
        @pointerdown=${(e: PointerEvent) => this.rotary.start(e, value)}
        @pointermove=${(e: PointerEvent) => this.rotary.move(e)}
        @lostpointercapture=${(e: PointerEvent) => this.rotary.end(e)}
        @wheel=${(e: WheelEvent) => this.rotary.wheel(e)}
        @dblclick=${() => set(reset)}
        @input=${(e: Event) => set((e.currentTarget as HTMLInputElement).valueAsNumber)}>
      <span>${k === 'program' ? 'PGM' : k === 'expression' ? 'EXP' : 'PAN'}<b>${formatted}</b></span>
    </label>`
  }
  private strip(n: number) {
    const p = this.sequence.channel(n)
    const project = this.transport?.project
    const active = n === this.selected
    const chain = this.sequence.chain(n)
    const feed = this.sequence.routing(n).feed
    return html`<section class="strip" aria-label=${name(n)} ?data-selected=${active} @pointerdown=${() => this.select(n, this.field, false)}
      @show-chain=${() => {
        this.select(n)
        void this.updateComplete.then(() =>
          this.renderRoot.querySelector('.rack')?.scrollIntoView({ block: 'nearest' }),
        )
      }}>
      <button class="number" aria-pressed=${active} aria-label=${'Select ' + name(n)} @click=${() => this.select(n)}>${digits(n)}<small>FX ${chain.order.length}</small></button>
      <mixer-channel-name kind="MIDI" .channel=${n} .value=${this.sequence.channelName(n)} .fallback=${this.titles?.get(n)}
        @channel-name-change=${(e: CustomEvent<ChannelRename>) => this.sequence.renameChannel(n, e.detail.name)}></mixer-channel-name>
      ${project ? this.inputControls(project, n, feed) : nothing}
      ${project ? channelRouting(project, n, name(n), action => this.editRoute(action), chain, this.readings) : nothing}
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
  private control(n: number, chain: MidiChain, key: MidiControl) {
    const field = midiControls[key]
    const value = chain.values[key]
    return html`<label class="param">${field.label}${rangeInput({
      ...field,
      label: name(n) + ' ' + field.label,
      value,
      step: 1,
      min: key === 'highNote' ? chain.values.lowNote : field.min,
      max: key === 'lowNote' ? chain.values.highNote : field.max,
      change: v => this.sequence.editChain(n, { set: { [key]: v } }),
    })}
      <output>${value} ${field.unit}</output></label>`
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
  private inputControls(project: MusicProject, n: number, feed?: MidiFeed) {
    const label = name(n)
    return html`${midiInput(project, n, label, action => this.editRoute(action), this.readings)}
    <mixer-channel-monitor .label=${label} .mode=${feed?.monitor ?? 'auto'} ?disabled=${!feed}
      @monitor-change=${(e: CustomEvent<MonitorMode>) => feed && this.setFeed(n, { ...feed, monitor: e.detail })}>
    </mixer-channel-monitor>`
  }
  // Keep an open picker and its inert preview stable during playhead updates.
  private deviceMenus(n: number, order: readonly MidiDevice[]) {
    const available = [...devices, ...deviceBank.keys()]
      .filter(id => !order.includes(id))
      .map(id => {
        const d = deviceBank.get(id)
        return { id, label: isBasic(id) ? midiDevices[id].name : d!.title, group: d?.kind ?? 'transform' }
      })
    return html`<div class="deviceMenus" role="group" aria-label="Add a device">
      ${sections.map(([caption, group]) => {
        const list = available.filter(d => d.group === group)
        if (!list.length) return nothing
        return html`<rack-add .channel=${name(n)} .caption=${caption}
          .choices=${list.map(({ id, label }) => ({ id, label }))}
          .preview=${(id: string) => previewDevice(id, n, this.sequence.tempo, this.sequence.length)}
          @add-effect=${(e: CustomEvent<MidiDevice>) => {
            const id = e.detail
            this.folded.delete(n + id)
            this.sequence.editChain(n, { add: id })
            void this.updateComplete.then(async () => {
              const row = this.renderRoot.querySelector<RackDevice>('rack-device[data-device="' + id + '"]')
              await row?.updateComplete
              if (row?.isConnected && this.selected === n) row.reveal()
            })
          }}></rack-add>`
      })}
    </div>`
  }
  private rack(n: number) {
    const chain = this.sequence.chain(n)
    const order = chain.order
    const feeders = channelNumbers.filter(
      i => this.sequence.track(i).channel === n || this.sequence.layerChannels(i).includes(n),
    )
    const now = () =>
      this.transport?.playing
        ? (this.sequence.patternTime(this.transport.position) * this.sequence.tempo) / 15
        : -1
    const tick = Math.max(0, now())
    return html`<section class="rack" aria-label=${name(n) + ' device chain'}>
      <div class="rackbar"><h2>${this.heading(n)} <span>Device chain</span>
        <small>${feeders.length ? 'PX ' + feeders.map(i => digits(i)).join(', ') : 'No PX tracks'}</small>
      </h2>
      ${guard([n, ...order], () => this.deviceMenus(n, order))}
      </div>
      ${
        order.length
          ? repeat(
              order,
              id => n + id,
              (id, index) => {
                const plugin = deviceBank.get(id)
                const spec = isBasic(id) ? midiDevices[id] : { name: plugin!.title, fields: [] }
                const off = chain.bypassed.includes(id)
                const bypass = toggleButton(
                  { text: 'Bypass', label: 'Bypass ' + spec.name, pressed: off },
                  () => this.sequence.editChain(n, { bypass: id, off: !off }),
                )
                return html`<rack-device role="region" data-device=${id} aria-label=${name(n) + ' · ' + spec.name}
          .heading=${spec.name} .number=${index + 1} .offset=${index} .length=${order.length} .folded=${this.folded.has(n + id)}
          @fold-device=${(e: CustomEvent<boolean>) => {
            if (e.detail) this.folded.add(n + id)
            else this.folded.delete(n + id)
            this.requestUpdate()
          }}
          @remove-device=${() => this.sequence.editChain(n, { remove: id })}
          @move-device=${(e: CustomEvent<number>) => this.sequence.editChain(n, { move: id, to: e.detail })}>
          <span slot="status" class="status">${off ? 'Bypassed' : 'On'}</span>
          <div class="face" ?data-off=${off}>
          ${bypass}
          ${plugin ? devicePanel(plugin, this.sequence, n, tick, chain.patches?.[id] ?? defaultsFor(plugin), now) : spec.fields.map(field => this.control(n, chain, field))}
          </div>
        </rack-device>`
              },
            )
          : html`<div class="empty"><span>Empty chain</span></div>`
      }
    </section>`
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
    return html`<article style=${scenes + `;--falls:url("${falls}")`}>
      <header><strong>WM<span>16</span></strong>
        <slot name="audition"></slot>
        ${
          project
            ? html`<div class="track-controls">${trackControls(
                'MIDI',
                this.channels.length,
                channelNumbers.length,
                this.channels.length ? this.heading(n) : undefined,
                async () => {
                  const id = project.addMidiTrack()
                  await this.updateComplete
                  this.renderRoot
                    .querySelectorAll('.strip')
                    [this.channels.indexOf(id)]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
                },
                () => project.removeMidiTrack(n),
                { label: project.removedTrack, run: () => project.undoRemoveTrack() },
              )}</div>`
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
      <main>${
        this.channels.length
          ? html`<div class="strips">${repeat(
              this.channels,
              i => i,
              i => this.strip(i),
            )}</div>`
          : html`<div class="empty"><span>No MIDI tracks · Use + to add a track.</span></div>`
      }</main>
      ${this.channels.length ? this.rack(n) : nothing}
      ${
        project && this.channels.length
          ? html`<details class="takes">
        <summary>MIDI take · ${this.heading(n)}</summary>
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
