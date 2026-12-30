import { devicePanel } from '@waterfallmusic/sdk/devices/panel'
import { deviceBank, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
import { isBasic } from '@waterfallmusic/sdk/midi-effects'
import { html, nothing, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import { repeat } from 'lit/directives/repeat.js'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import { audioLabel, channelRouting, listeners, routingStyles } from '@waterfallmusic/sdk/midi-routing'
import { indexedSelect, rangeInput, selectField, toggleButton } from '@waterfallsim/sdk/controls'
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
import styles from './midi-mixer.css'

const digits = (n: number, width = 2) => String(n).padStart(width, '0')
const name = (n: number) => 'MIDI channel ' + n
const devices = Object.keys(midiDevices) as MidiDevice[]
const data = (n: number, k: MidiDial) =>
  k === 'pan' ? (n === 64 ? 'C' : n < 64 ? 'L' + digits(64 - n) : 'R' + digits(n - 64)) : digits(n, 3)

export class MidiChannelMixer extends SequencePanel {
  static override properties = {
    ...SequencePanel.properties,
    output: { attribute: false },
    transport: { attribute: false },
    input: { attribute: false },
  }
  static override styles = [styles, routingStyles]
  declare output?: MidiOutput
  declare transport?: MusicTransport
  declare input?: MidiInputs
  private selected = 1
  // Several PX tracks can feed the same strip. Keep the two selections independent.
  private pxTrack = 1
  private routeError = ''
  private errorAt = -1
  private field: MidiDial = 'volume'
  private readonly rotary = new RotaryDrag()
  private readonly folded = new Set<string>()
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
    this.watch()
    this.timer = window.setInterval(this.meters, 40)
  }
  override disconnectedCallback() {
    window.clearInterval(this.timer)
    this.unsubscribe?.()
    this.rotary.end()
    this.output?.removeEventListener('change', this.refreshOutput)
    this.transport?.project.removeEventListener('change', this.refreshOutput)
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
      this.transport?.project.addEventListener('change', this.refreshOutput)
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
    this.renderRoot.querySelectorAll<HTMLElement>('.meter').forEach((row, i) => {
      const { input, output, active } = values[i]!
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
  select(n: number, field: MidiDial = this.field) {
    this.sequence.channel(n)
    if (!midiFields.includes(field)) throw RangeError('Unknown MIDI dial')
    if (n !== this.selected)
      this.renderRoot
        ?.querySelectorAll('.strip')
        [n - 1]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    this.selected = n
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
    return html`<section class="strip" ?data-selected=${active} @focusin=${() => this.select(n)} @pointerdown=${() => this.select(n)}>
      <button class="number" aria-pressed=${active} aria-label=${'Select ' + name(n)} @click=${() => this.select(n)}>${digits(n)}<small>FX ${chain.order.length}</small></button>
      ${project ? channelRouting(project, n) : nothing}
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
      <div class="switches">${(['mute', 'solo'] as const).map(key => toggleButton({ text: key === 'mute' ? 'M' : 'S', label: name(n) + ' ' + key, pressed: p[key] }, () => this.sequence.setChannel(n, { [key]: !p[key] })))}</div>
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
    // Even failed edits must restore the select's actual DOM value.
    this.requestUpdate()
  }
  private trackRouting() {
    const sequence = this.sequence
    const track = this.pxTrack
    const target = sequence.track(track).channel
    const project = this.transport?.project
    const destination = project ? listeners(project, target).join(' · ') || 'No local listener' : ''
    const { feed, take } = sequence.routing(track)
    const channelTap = feed?.stage === 'channel'
    const setFeed = (next?: MidiFeed) =>
      this.editRoute(() => {
        const route = sequence.routing(track)
        if (next) route.feed = next
        else delete route.feed
        sequence.setRouting(track, route)
      })
    const source = (kind: 'channel' | 'track', n: number) => html`<option
      value=${kind + ':' + n} .selected=${live(feed?.source === n && channelTap === (kind === 'channel'))}>
      ${kind === 'track' ? 'PX ' : 'CH '}${digits(n)}
    </option>`
    const choose = (value: string) => {
      if (!value) return setFeed()
      const [kind, n] = value.split(':')
      setFeed({
        source: Number(n),
        stage: kind === 'channel' ? 'channel' : feed?.stage === 'pre' ? 'pre' : 'post',
        monitor: feed?.monitor ?? 'in',
        armed: feed?.armed ?? false,
      })
    }
    const mode = (value: MidiFeed['monitor'], text: string, hint: string) =>
      toggleButton(
        {
          text,
          hint,
          label: 'Monitor ' + text,
          disabled: !feed,
          pressed: (feed?.monitor ?? 'auto') === value,
        },
        () => feed && setFeed({ ...feed, monitor: value }),
      )
    const state = () => {
      if (!sequence.enabled(track, true)) return 'PX track muted or excluded by solo'
      if (!sequence.enabled(track)) return 'Channel muted or excluded by solo'
      if (take?.active) return 'Take replaces input and pattern'
      if (!feed) return 'Local pattern'
      if (feed.monitor === 'in') return 'Input replaces pattern'
      if (feed.monitor === 'off') return 'Local pattern · Input monitoring off'
      return feed.armed ? 'Input when pattern is idle' : 'Local pattern · Input unarmed'
    }
    return html`<section class="patch" aria-label="PX track routing">
      <div class="patch-controls">
        <label class="routing">PX track
          ${indexedSelect(
            { label: 'PX track' },
            channelNumbers.map(n => 'PX ' + digits(n)),
            track,
            n => {
              this.pxTrack = n
              this.routeError = ''
              this.requestUpdate()
            },
            1,
          )}
        </label>
        <label class="routing">MIDI From
          ${selectField(
            { label: 'MIDI From' },
            html`
            <option value="" .selected=${live(!feed)}>No Input</option>
            <optgroup label="PX tracks">${channelNumbers.map(n => source('track', n))}</optgroup>
            <optgroup label="MIDI channels">${channelNumbers.map(n => source('channel', n))}</optgroup>
          `,
            choose,
          )}
        </label>
        <label class="routing">Tap
          <select aria-label="MIDI tap" ?disabled=${!feed || channelTap}
            @change=${(e: Event) =>
              feed &&
              setFeed({
                ...feed,
                stage: (e.currentTarget as HTMLSelectElement).value === 'pre' ? 'pre' : 'post',
              })}>
            ${
              !feed
                ? html`<option value="">None</option>`
                : channelTap
                  ? html`<option value="channel">After Channel FX</option>`
                  : html`<option value="pre" .selected=${live(feed?.stage === 'pre')}>Pre Track FX</option>
                <option value="post" .selected=${live(feed?.stage !== 'pre')}>After Track FX</option>`
            }
          </select>
        </label>
        <div class="patch-monitor" role="group" aria-label="Monitor">
          Monitor
          <div>
            ${mode('in', 'In', 'Play the incoming MIDI instead of this pattern')}
            ${mode('auto', 'Auto', 'Monitor the armed input when the pattern is idle')}
            ${mode('off', 'Off', 'Keep the pattern audible while capturing input')}
          </div>
        </div>
        <div class="patch-arm">
          ${toggleButton(
            {
              text: 'Arm',
              label: 'Arm MIDI input',
              pressed: !!feed?.armed,
              disabled: !feed,
              hint: 'Arm this track for an input take',
            },
            () => feed && setFeed({ ...feed, armed: !feed.armed }),
          )}
        </div>
        <label class="routing">Send to
          ${selectField(
            { label: 'PX send channel' },
            channelNumbers.map(
              n => html`
            <option value=${n} .selected=${live(n === target)}>CH ${digits(n)}</option>`,
            ),
            value => this.editRoute(() => sequence.setTrack(track, { channel: Number(value) })),
          )}
        </label>
        <button type="button" aria-label="Undo routing" ?disabled=${!sequence.canUndoRouting}
          @click=${() => this.editRoute(() => sequence.undoRouting())}>Undo</button>
      </div>
      ${
        this.routeError
          ? html`<div class="patch-note" role="alert">${this.routeError}</div>`
          : html`<div class="patch-note" role="status">PX ${digits(track)} · ${state()} · CH ${digits(target)}
            ${destination ? '· ' + destination : nothing}</div>`
      }
      ${takeEditor(sequence, track)}
    </section>`
  }
  private rack(n: number) {
    const chain = this.sequence.chain(n)
    const order = chain.order
    const feeders = channelNumbers.filter(i => this.sequence.track(i).channel === n)
    const available = [...devices, ...deviceBank.keys()]
      .filter(id => !order.includes(id))
      .map(id => {
        const d = deviceBank.get(id)
        return { id, label: isBasic(id) ? midiDevices[id].name : d!.title, group: d?.kind ?? 'MIDI' }
      })
    const now = () =>
      this.transport?.playing
        ? (this.sequence.patternTime(this.transport.position) * this.sequence.tempo) / 15
        : -1
    const tick = Math.max(0, now())
    const project = this.transport?.project
    return html`<section class="rack" aria-label=${name(n) + ' device chain'}>
      <div class="rackbar"><h2>CH ${digits(n)} <span>Device chain</span>
        <small>${feeders.length ? 'PX ' + feeders.map(i => digits(i)).join(', ') : 'No PX tracks'}</small>
      </h2>
      <rack-add .channel=${name(n)} .choices=${available}
        @add-effect=${(e: CustomEvent<MidiDevice>) => {
          const id = e.detail
          this.folded.delete(n + id)
          this.sequence.editChain(n, { add: id })
          void this.updateComplete.then(async () => {
            const row = this.renderRoot.querySelector<RackDevice>('rack-device[data-device="' + id + '"]')
            await row?.updateComplete
            if (row?.isConnected && this.selected === n) row.reveal()
          })
        }}></rack-add></div>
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
          <div class="face" ?data-panel=${!!plugin} ?data-off=${off}>
          ${plugin ? nothing : bypass}
          ${plugin ? devicePanel(plugin, this.sequence, n, tick, chain.patches?.[id] ?? defaultsFor(plugin), now, bypass) : spec.fields.map(field => this.control(n, chain, field))}
          </div>
        </rack-device>`
              },
            )
          : html`<div class="empty">No MIDI effects</div>`
      }
      ${project ? html`<div class="receivers"><span>Listening</span>${listeners(project, n).join(' · ') || 'No instrument'}<span>Audio To</span>${audioLabel(project, n)}</div>` : nothing}
    </section>`
  }
  private page(direction: number) {
    const bank = this.renderRoot.querySelector('main')!
    const width = bank.querySelector('.strip')!.getBoundingClientRect().width + 1
    const count = Math.round((bank.clientWidth + 1) / width)
    const first = Math.round(bank.scrollLeft / width)
    const last = channelNumbers.length - count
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
    return html`<article>
      <header><strong>WM<span>16</span></strong><span class="channel-title">CHANNELS</span>
        <div class="bank">
          <button aria-label="Previous channels" @click=${() => this.page(-1)}>‹</button>
          <span>CH 1–16</span>
          <button aria-label="Next channels" @click=${() => this.page(1)}>›</button>
        </div>
        <span class="legend"><i></i>IN <i></i>OUT · VELOCITY</span>
        <small>${this.sequence.tempo} BPM</small></header>
      <main><div class="strips">${channelNumbers.map(i => this.strip(i))}</div></main>
      ${this.trackRouting()}
      ${this.rack(n)}
      ${this.output ? this.sends(this.output) : nothing}
    </article>`
  }
  private sends(out: MidiOutput) {
    const ports = out.ports()
    const { armed, connected } = out.describe()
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
      <div class="sends" role="group" aria-label="MIDI sends">${channelNumbers.map(n => toggleButton({ text: digits(n), label: 'Send MIDI channel ' + n, pressed: armed.includes(n) }, () => out.arm(n, !armed.includes(n))))}</div>`
          : null
      }
    </div>`
  }
}
customElements.define('midi-channel-mixer', MidiChannelMixer)
