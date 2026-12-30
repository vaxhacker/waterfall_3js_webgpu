import { devicePanel } from '@waterfallmusic/sdk/devices/panel'
import { deviceBank, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
import { isBasic } from '@waterfallmusic/sdk/midi-effects'
import { css, html, svg, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import { mixerBuses } from '@waterfallsim/studio/scene/mixer'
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
import { audioDestinations } from '@waterfallmusic/sdk/project'
import { channelNumbers, midiDials, midiFields, type MidiDial } from '@waterfallmusic/sdk/sequence'
import styles from './midi-mixer.css'
import dusk from './cascade-dusk.webp'
import firelight from './cascade-firelight.webp'
import ice from './cascade-ice.webp'
import storm from './cascade-storm.webp'
import amber from './cascade-amber.webp'

const scenes = [dusk, firelight, ice, storm, amber].map((url, i) => `--cascade-${i}:url("${url}")`).join(';')

const digits = (n: number, width = 2) => String(n).padStart(width, '0')
const name = (n: number) => 'MIDI channel ' + n
const choices = ['Instrument', ...mixerBuses.map(({ name }, i) => digits(i + 1) + ' · ' + name)]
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
      ${fields.map(key => html`<p>${midiControls[key].tip}</p>`)}
    </section>`
  }
  if (!d) return nothing
  const patch = defaultsFor(d)
  const view = Array.from(id).reduce((value, letter) => (value * 31 + letter.charCodeAt(0)) % 5, 0)
  return html`<section style=${`color:white;font:18px/1.4 system-ui;padding:20px;background:${d.surface};--light:${d.accent};--surface:${d.surface};--cascade:var(--cascade-${view});border:2px solid ${d.accent};border-radius:12px;container-type:inline-size;${scenes}`}>
    <h3 style="margin:0 0 12px;font-size:28px;color:var(--light)">${d.title}</h3>
    <div class="art">${d.face({ notes: [], controls: [], channel, length, tempo, patch, tick: 0, html, svg, change: () => {}, now: () => -1 })}</div>
    <p style="margin:12px 0 0">${d.help}</p></section>`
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
  static override styles = [
    styles,
    css`
    .deviceMenus {display:flex;flex-wrap:wrap;gap:6px;max-width:100%}
    .deviceMenus rack-add {--desk-field-bg:linear-gradient(#223641,#102730);--desk-field-ink:#c7f7ee;--desk-field:inset 0 1px #ffffff25,0 2px 3px #0007}
    .deviceMenus rack-add:first-child {--desk-field-ink:#ffd195;}
    @container (width<590px) {
      .deviceMenus {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;--ui-label:12px}
    }
  `,
  ]
  declare output?: MidiOutput
  declare transport?: MusicTransport
  declare input?: MidiInputs
  private selected = 1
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
    const target = project ? audioDestinations.indexOf(project.audioTo(n)) : 0
    const active = n === this.selected
    const chain = this.sequence.chain(n)
    return html`<section class="strip" ?data-selected=${active} @focusin=${() => this.select(n)} @pointerdown=${() => this.select(n)}>
      <button class="number" aria-pressed=${active} aria-label=${'Select ' + name(n)} @click=${() => this.select(n)}>${digits(n)}<small>Rack ${chain.order.length}</small></button>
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
      ${
        project
          ? html`<label class="routing" title=${choices[target]} data-route=${target ? `Strip ${digits(target)}` : 'Native'}>Audio To
        ${indexedSelect({ label: name(n) + ' Audio To' }, choices, target, i => project.routeAudio(n, audioDestinations[i]!))}
      </label>`
          : nothing
      }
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
  private rack(n: number) {
    const chain = this.sequence.chain(n)
    const order = chain.order
    const available = [...devices, ...deviceBank.keys()]
      .filter(id => !order.includes(id))
      .map(id => {
        const d = deviceBank.get(id)
        return { id, label: isBasic(id) ? midiDevices[id].name : d!.title, group: d?.kind ?? 'transform' }
      })
    const now = () =>
      this.transport?.playing
        ? (this.sequence.patternTime(this.transport.position) * this.sequence.tempo) / 15
        : -1
    const tick = Math.max(0, now())
    const project = this.transport?.project
    const receivers = project
      ? [
          ...order.flatMap(id => {
            const d = deviceBank.get(id)
            return d?.render && d.kind !== 'effect' && !chain.bypassed.includes(id) ? [d.title] : []
          }),
          ...(project.receiver.channel === n ? ['WF-33'] : []),
          ...(project.sampler.routing.channel === n ? ['Sampler'] : []),
          ...mixerBuses.filter(b => project.gateRouting().get(b.id) === n).map(b => b.name + ' gate'),
        ]
      : []
    return html`<section class="rack" aria-label=${name(n) + ' device chain'}>
      <div class="rackbar"><h2>CH ${digits(n)} <span>Device chain</span></h2>
      <div class="deviceMenus" role="group" aria-label="Add a device">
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
      </div></div>
      ${
        order.length
          ? repeat(
              order,
              id => n + id,
              (id, index) => {
                const plugin = deviceBank.get(id)
                const spec = isBasic(id) ? midiDevices[id] : { name: plugin!.title, fields: [] }
                const off = chain.bypassed.includes(id)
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
          ${toggleButton({ text: 'Bypass', label: 'Bypass ' + spec.name, pressed: off }, () => this.sequence.editChain(n, { bypass: id, off: !off }))}
          ${plugin ? devicePanel(plugin, this.sequence, n, tick, chain.patches?.[id] ?? defaultsFor(plugin), now) : spec.fields.map(field => this.control(n, chain, field))}
          </div>
        </rack-device>`
              },
            )
          : html`<div class="empty">Start with a generator or an instrument. For a MIDI-only generator, add an instrument to hear its notes. Put audio effects after the sound source.</div>`
      }
      ${project ? html`<div class="receivers"><span>Listening</span>${receivers.join(' · ') || 'No instrument'}<span>Audio To</span>${choices[audioDestinations.indexOf(project.audioTo(n))]}</div>` : nothing}
    </section>`
  }
  protected override render() {
    const n = this.selected
    return html`<article style=${scenes}>
      <header><strong>WM<span>16</span></strong> MIDI MIXER
        <span class="legend"><i></i>IN <i></i>OUT · VELOCITY</span>
        <small>${this.sequence.tempo} BPM</small></header>
      <main><div class="strips">${channelNumbers.map(i => this.strip(i))}</div></main>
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
