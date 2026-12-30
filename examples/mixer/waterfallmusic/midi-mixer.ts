import '@waterfallsim/studio/ui/channel-controls'
import type { ChannelRename } from '@waterfallsim/studio/ui/channel-controls'
import { generators, generatorIds, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
import { previewPattern } from '@waterfallmusic/sdk/generators/panel'
import { devicePanel as voicePanel, deviceStyles } from '@waterfallmusic/sdk/elements'
import { devicePanel } from '@waterfallmusic/sdk/devices/panel'
import { deviceBank, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
import { isBasic, editMidiChain } from '@waterfallmusic/sdk/midi-effects'
import { html, svg, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { live } from 'lit/directives/live.js'
import { repeat } from 'lit/directives/repeat.js'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import {
  audioLabel,
  channelRouting,
  listeners,
  receiverCycle,
  routingStyles,
} from '@waterfallmusic/sdk/midi-routing'
import { indexedSelect, rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import type { RackDevice } from '@waterfallsim/studio/ui/rack-device'
import '@waterfallsim/studio/ui/rack-device'
import { bank, toolBank, type Entry } from '@waterfallmusic/sdk/browser'
import { midiStrips, stripControls, StripLayout } from '@waterfallmusic/sdk/strips'
import type { Patch } from '@waterfallmusic/sdk/devices/types'
import { devices as voices, fresh } from '@waterfallmusic/sdk/constellation/bank'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { MidiLevels } from '@waterfallmusic/sdk/midi-meter'
import { midiControls, midiDevices, type MidiControl, type MidiChain } from '@waterfallmusic/sdk/midi-effects'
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

const scenes = [dusk, firelight, ice, storm, amber].map((url, i) => `--cascade-${i}:url("${url}")`).join(';')

const digits = (n: number, width = 2) => String(n).padStart(width, '0')
const name = (n: number) => 'MIDI channel ' + n
const devices = [...Object.keys(midiDevices), ...deviceBank.keys()]
const title = (id: string) => (isBasic(id) ? midiDevices[id].name : deviceBank.get(id)!.title)
const kind = (id: string) => deviceBank.get(id)?.kind ?? 'transform'
// Each section uses the audio rack's keyboard and pointer picker. The
// preview receives an isolated patch and has no connection to transport.
const sections = [
  ['Generators', 'generator'],
  ['Instruments', 'instrument'],
  ['Audio FX', 'effect'],
  ['MIDI tools', 'transform'],
  ['Monitors', 'monitor'],
] as const
const previewDevice = (id: string, channel: number, tempo: number, length: number, program?: Patch) => {
  const d = deviceBank.get(id)
  if (isBasic(id)) {
    const { name, fields } = midiDevices[id]
    return html`<section style=${`padding:24px;font:20px/1.5 system-ui;color:white;background:#102832;box-shadow:inset 0 0 0 2px #7dd6bc;${scenes}`}>
      <h3 style="margin:0;color:#9dffe1">${name}</h3>
      ${fields.map(key => midiControls[key].label).join(' · ')}
    </section>`
  }
  if (!d) return nothing
  const patch = program ?? defaultsFor(d)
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
    layout: { attribute: false },
    output: { attribute: false },
    transport: { attribute: false },
    input: { attribute: false },
  }
  static override styles = [styles, rackStyles, routingStyles]
  declare layout: StripLayout
  constructor() {
    super()
    this.layout = new StripLayout()
  }
  declare output?: MidiOutput
  declare transport?: MusicTransport
  declare input?: MidiInputs
  private get selected() {
    return this.sequence.selectedChannel
  }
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
    this.layout.removeEventListener('change', this.refreshOutput)
    if (this.isConnected) this.layout.addEventListener('change', this.refreshOutput)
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
    this.watch()
    this.timer = window.setInterval(this.meters, 40)
  }
  override disconnectedCallback() {
    this.layout.removeEventListener('change', this.refreshOutput)
    window.clearInterval(this.timer)
    this.unsubscribe?.()
    this.rotary.end()
    this.output?.removeEventListener('change', this.refreshOutput)
    this.transport?.project.removeEventListener('change', this.refreshOutput)
    this.transport?.project.removeEventListener('audio-name', this.refreshOutput)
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
      this.transport?.project.addEventListener('change', this.refreshOutput)
      this.transport?.project.addEventListener('audio-name', this.refreshOutput)
    }
    if (changed.has('sequence') || this.errorAt !== this.sequence.version) this.routeError = ''
    changed.get('layout')?.removeEventListener('change', this.refreshOutput)
    if (changed.has('layout') || changed.has('input') || changed.has('sequence')) this.watch()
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
    this.renderRoot.querySelectorAll<HTMLElement>('.meter').forEach(row => {
      const { input, output, active } = values[Number(row.dataset.channel) - 1]!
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
    if (!this.visible.includes(n)) this.layout.change(this.layout.midi, n, true)
    if (n !== this.selected || !this.visible.includes(n))
      void this.updateComplete.then(() =>
        this.renderRoot
          .querySelector(`.strip[data-channel="${n}"]`)
          ?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
      )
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
  private visible: number[] = []
  private strip(n: number, root: string, track?: number) {
    const p = this.sequence.channel(n)
    const project = this.transport?.project
    const active = n === this.selected
    const chain = this.sequence.chain(n)
    const feed = this.sequence.routing(n).feed
    return html`<section class="strip" data-channel=${n} aria-label=${name(n)} ?data-selected=${active} @focusin=${() => this.select(n)} @pointerdown=${() => this.select(n)}>
      <button class="number" aria-pressed=${active} aria-label=${'Select ' + name(n)} @click=${() => this.select(n)}>${digits(n)}<small>FX ${chain.order.length}</small></button>
      <div class="root" title=${root}>${this.rootControls(n, root, chain, track)}</div>
      <mixer-channel-name kind="MIDI" .channel=${n} .value=${this.sequence.channelName(n)}
        @channel-name-change=${(e: CustomEvent<ChannelRename>) => this.sequence.renameChannel(n, e.detail.name)}></mixer-channel-name>
      ${project ? this.inputControls(n, feed) : nothing}
      ${project ? channelRouting(project, n, name(n), action => this.editRoute(action), chain) : nothing}
      ${this.knob(n, 'program')}${this.knob(n, 'pan')}${this.knob(n, 'expression')}
      <div class="fader">
        <div class="meter" data-channel=${n} role="meter" aria-label=${name(n) + ' input velocity'} aria-valuemin="0" aria-valuemax="127" aria-valuenow="0"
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
      ${feed ? toggleButton({ text: '●', label: name(n) + ' Arm', hint: 'Arm MIDI input for a take', pressed: feed.armed }, () => this.setFeed(n, { ...feed, armed: !feed.armed })) : nothing}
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
    const mode = (monitor: MidiFeed['monitor'], text: string) =>
      toggleButton(
        {
          text,
          label: label + ' Monitor ' + text,
          disabled: !feed,
          pressed: (feed?.monitor ?? 'auto') === monitor,
        },
        () => feed && this.setFeed(n, { ...feed, monitor }),
      )
    // Future hardware input belongs in MIDI From as a port, followed by
    // its channel chooser. Gate incoming events through the same monitor
    // and arm state. Never request device permission while drawing a strip.
    return html`<div class="input-stack">
      <label class="routing" title=${feed && channel ? song.channelLabel(feed.source) : nothing}>MIDI From
        <select aria-label=${label + ' MIDI From'} @change=${choose}>
          ${option('', 'No Input')}
          <optgroup label="MIDI channels">${channelNumbers.filter(i => i !== n).map(i => option('channel:' + i, song.channelLabel(i)))}</optgroup>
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
    <div class="monitor" role="group" aria-label=${label + ' Monitor'}>Monitor
      <div>${mode('in', 'In')}${mode('auto', 'Auto')}${mode('off', 'Off')}</div>
    </div>`
  }
  private cycle(n: number, id: string, by: number) {
    const chain = this.sequence.chain(n)
    const pool = devices.filter(key => kind(key) === kind(id) && (key === id || !chain.order.includes(key)))
    const index = chain.order.indexOf(id)
    if (index < 0 || pool.length < 2) return
    const next = pool[(pool.indexOf(id) + by + pool.length) % pool.length]!
    chain.order[index] = next
    chain.bypassed = chain.bypassed.map(key => (key === id ? next : key))
    const model = deviceBank.get(next)
    if (model) {
      chain.patches ??= {}
      chain.patches[next] ??= defaultsFor(model)
    }
    if (this.folded.delete(n + id)) this.folded.add(n + next)
    else this.folded.delete(n + next)
    this.sequence.setChain(n, chain)
    return next
  }
  private arrows(label: string, change: (by: number) => void, center?: string) {
    const step = (
      by: number,
    ) => html`<button type="button" class="step" title=${(by < 0 ? 'Previous ' : 'Next ') + label}
      aria-label=${(by < 0 ? 'Previous ' : 'Next ') + label} @click=${() => change(by)}>${by < 0 ? '‹' : '›'}</button>`
    return html`${step(-1)}${center ? html`<b>${center}</b>` : nothing}${step(1)}`
  }
  private rootControls(n: number, root: string, chain: MidiChain, track?: number) {
    if (track) return this.arrows('generator on ' + name(n), by => this.cycleTrack(track, by), root)
    const id = chain.order.find(key => title(key) === root)
    if (id && devices.some(key => kind(key) === kind(id) && !chain.order.includes(key)))
      return this.arrows('device on ' + name(n), by => this.cycle(n, id, by), root)
    const project = this.transport?.project
    const swap = project && receiverCycle(project, n, root)
    if (swap) return this.arrows('instrument on ' + name(n), swap, root)
    return html`<b>${root}</b>`
  }
  private cycleTrack(track: number, by: number) {
    const state = this.sequence.generator(track)
    if (!state.active) return
    state.active =
      generatorIds[(generatorIds.indexOf(state.active) + by + generatorIds.length) % generatorIds.length]!
    this.sequence.setGenerator(track, state)
  }
  private trackRow(track: number) {
    const state = this.sequence.generator(track)
    const id = state.active!
    const spec = generators[id]!
    return html`<div class="source-program">
      <span>PX ${digits(track)}</span>
      ${this.arrows('PX ' + track + ' generator', by => this.cycleTrack(track, by), spec.title)}
      <button type="button" aria-label=${'Remove ' + spec.title} @click=${() => this.sequence.setGenerator(track, { ...state, active: null })}>−</button>
      <music-programs model="track" .device=${id} .patch=${state.patches[id] ?? generatorDefaults(spec)}
        .apply=${(patch: Patch) => {
          const current = this.sequence.generator(track)
          if (current.active !== id) return
          current.patches[id] = patch
          this.sequence.setGenerator(track, current)
        }}></music-programs>
    </div>`
  }
  private catalog(n: number): Entry[] {
    const s = this.sequence,
      project = this.transport?.project
    const order = s.chain(n).order
    const list: Entry[] = []
    for (const [family, group] of sections)
      for (const id of devices) {
        if (order.includes(id) || kind(id) !== group) continue
        const d = deviceBank.get(id)
        const programs = (isBasic(id) ? toolBank(id) : bank('rack', id)).programs()
        list.push({
          id,
          title: title(id),
          family,
          programs,
          help: d?.help ?? 'Process incoming MIDI notes before the instrument.',
          ...(d ? { accent: d.accent } : {}),
          preview: i =>
            html`${previewDevice(id, n, s.tempo, s.length, i === undefined ? undefined : programs[i]!.read())}`,
          add: i => {
            let chain = editMidiChain(s.chain(n), { add: id })
            if (i !== undefined) {
              const patch = programs[i]!.read()
              chain = editMidiChain(chain, isBasic(id) ? { set: patch } : { configure: id, patch })
            }
            this.folded.delete(n + id)
            s.setChain(n, chain)
            void this.updateComplete.then(async () => {
              const row = this.renderRoot.querySelector<RackDevice>('rack-device[data-device="' + id + '"]')
              await row?.updateComplete
              if (row?.isConnected && this.selected === n) row.reveal()
            })
          },
        })
      }
    const track = s.editorSource
    if (track)
      for (const id of generatorIds) {
        const d = generators[id]!,
          programs = bank('track', id).programs()
        list.push({
          id: 'track:' + id,
          title: d.title,
          family: 'PX generators',
          help: d.help,
          accent: d.accent,
          programs,
          preview: i =>
            previewPattern(
              s,
              track,
              id,
              i === undefined
                ? (s.generator(track).patches[id] ?? generatorDefaults(d))
                : programs[i]!.read(),
            ),
          add: i => {
            if (s.track(track).channel !== n) throw Error('This PX track has moved.')
            const state = s.generator(track)
            state.active = id
            if (i !== undefined) state.patches[id] = programs[i]!.read()
            s.setGenerator(track, state)
          },
        })
      }
    if (project)
      for (const { id, channel } of project.constellationReceivers()) {
        if (channel && channel !== n) continue
        const d = voices[id]!,
          programs = bank('voice', id).programs()
        list.push({
          id: 'voice:' + id,
          title: d.title,
          family: 'Constellation',
          help: d.help,
          accent: d.accent,
          programs,
          preview: i => {
            const slot = project.constellation[id] ?? fresh(id)
            const patch = i === undefined ? slot.patch : programs[i]!.read()
            return html`<style>${deviceStyles.cssText}</style>${voicePanel({ [id]: { ...slot, patch } }, id, () => {})}`
          },
          add: i => {
            const rack = project.constellation,
              slot = rack[id] ?? fresh(id)
            if (slot.on && slot.channel && slot.channel !== n)
              throw Error('Already in use on another channel.')
            project.setConstellation({
              ...rack,
              [id]: {
                ...slot,
                channel: n,
                on: true,
                patch: i === undefined ? slot.patch : programs[i]!.read(),
              },
            })
          },
        })
      }
    return list
  }
  private deviceMenus(n: number) {
    return html`<div class="deviceMenus" role="group" aria-label="Add a device">
      <music-device-browser caption="Add Device" .destination=${name(n)} .catalog=${() => this.catalog(n)}></music-device-browser>
    </div>`
  }
  private rack(n: number, tracks: number[]) {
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
      <div class="rackbar"><h2>${this.sequence.channelLabel(n)} <span>Device chain</span>
        <small>${feeders.length ? 'PX ' + feeders.map(i => digits(i)).join(', ') : 'No PX tracks'}</small>
      </h2>
      ${guard([n, ...order], () => this.deviceMenus(n))}
      </div>
      ${tracks.map(track => this.trackRow(track))}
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
          <span slot="status" class="status" title=${off ? 'Bypassed' : 'On'}>
            ${
              devices.some(key => kind(key) === kind(id) && !order.includes(key))
                ? this.arrows(spec.name, by => {
                    const next = this.cycle(n, id, by)
                    if (next)
                      void this.updateComplete.then(() =>
                        this.renderRoot
                          .querySelectorAll<HTMLElement>(`rack-device[data-device="${next}"] .step`)
                          [by < 0 ? 0 : 1]?.focus({ preventScroll: true }),
                      )
                  })
                : off
                  ? 'Off'
                  : 'On'
            }
          </span>
          ${
            plugin
              ? html`<music-programs model="rack" .device=${id} .patch=${chain.patches?.[id] ?? defaultsFor(plugin)}
            .apply=${(patch: Patch) => this.sequence.editChain(n, { configure: id, patch })}></music-programs>`
              : isBasic(id)
                ? html`<music-programs .source=${toolBank(id)} .patch=${chain.values}
              .apply=${(set: Patch) => this.sequence.editChain(n, { set })}></music-programs>`
                : nothing
          }
          <div class="face" ?data-off=${off}>
          ${bypass}
          ${plugin ? devicePanel(plugin, this.sequence, n, tick, chain.patches?.[id] ?? defaultsFor(plugin), now) : spec.fields.map(field => this.control(n, chain, field))}
          </div>
        </rack-device>`
              },
            )
          : tracks.length
            ? nothing
            : html`<div class="empty">Empty chain</div>`
      }
    </section>`
  }
  private page(direction: number) {
    const bank = this.renderRoot.querySelector('main')!
    if (!this.visible.length) return
    const width = bank.querySelector('.strip')!.getBoundingClientRect().width + 1
    const count = Math.round((bank.clientWidth + 1) / width)
    const first = Math.round(bank.scrollLeft / width)
    const last = Math.max(0, this.visible.length - count)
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
    const { used, roots, tracks } = midiStrips(this.sequence, project, this.output?.describe().armed)
    const visible = channelNumbers.filter(i => used.has(i) || this.layout.midi.has(i))
    this.visible = visible
    const change = (id: number, add: boolean) => {
      if (add) this.select(id)
      else if (!used.has(id)) {
        this.layout.change(this.layout.midi, id, false)
        if (n === id) this.sequence.selectChannel(visible.find(i => i !== id) ?? 1)
      }
      this.requestUpdate()
    }
    const attached = project ? listeners(project, n).join(' + ') : ''
    return html`<article style=${scenes}>
      <slot name="transport"></slot>
      <header><strong>WM<span>16</span></strong>
        <slot name="audition"></slot>
        ${stripControls('MIDI', channelNumbers, visible, used, n, change)}
        <div class="bank" ?hidden=${visible.length < 3}>
          <button aria-label="Previous channels" @click=${() => this.page(-1)}>‹</button>

          <button aria-label="Next channels" @click=${() => this.page(1)}>›</button>
        </div>
        ${
          project && attached
            ? html`<div class="receivers">
          <span title=${this.sequence.channelLabel(n)}>${this.sequence.channelLabel(n)}</span>
          <b title=${attached}>${attached}</b>
          <i aria-hidden="true">→</i>
          <button type="button" ?disabled=${project.audioTo(n) === 'source' || project.audioTo(n) === 'off'}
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
      <div class="console" ?data-sparse=${visible.length > 0 && visible.length <= 3} style=${'--count:' + visible.length}>
      <main ?hidden=${!visible.length}><div class="strips">${repeat(
        visible,
        i => i,
        i => this.strip(i, roots.get(i)!, tracks.get(i)?.[0]),
      )}</div></main>
      ${this.rack(n, tracks.get(n) ?? [])}
      </div>
      ${
        project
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
