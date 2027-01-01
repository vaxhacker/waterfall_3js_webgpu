import { html, LitElement, nothing, type PropertyValues } from 'lit'
import {
  avenueDefaults,
  avenueDials,
  avenueEdit,
  avenueProgram,
  avenuePrograms,
  avenueTracks,
  monitors,
  orders,
  readAvenue,
  stages,
  type AvenueTrack,
  type AvenueRack,
  type Stage,
} from '@waterfallsim/studio/scene/avenue'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { StripReading } from '@waterfallsim/studio/scene/strip-worklet'
import { emit } from '@waterfallsim/studio/ui/events'
import { waterfallMark } from '@waterfallsim/studio/ui/waterfall-mark'
import { VisibleMeter, peakDb } from '@waterfallsim/studio/ui/visible-meter'
import { avenueBend, avenueKnob } from '@waterfallsim/studio/ui/avenue-panel'
import '@waterfallsim/studio/ui/avenue-bridge'
import style from './styles/avenue.css'

export class AvenueStudio extends LitElement {
  static override styles = style
  static override properties = {
    settings: { attribute: false },
    running: { type: Boolean },
    avenueMeter: { attribute: false },
    scene: { attribute: false },
  }
  declare settings: { avenue: AvenueRack | null }
  declare running?: boolean
  declare avenueMeter?: (track: TrackId) => StripReading | undefined
  /** Stands for the scene that was opened last. */
  declare scene?: object
  private track: TrackId = 'Master'
  private meterTrack: TrackId = 'Master'
  private expanded: Stage | undefined
  private bridge = false
  private zoom = 100
  private bank = 0
  private histories = new Map<
    TrackId,
    { back: AvenueTrack[]; next: AvenueTrack[]; other: AvenueTrack; bank: number }
  >()
  private message = ''
  private grab = -1
  private dragKey = ''
  private original = avenueDefaults()
  constructor() {
    super()
    new VisibleMeter(this, 50, () => !!this.running && !!this.avenueMeter)
  }
  // Undo and the A and B slots belong to the scene they were made in.
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.get('scene')) return
    this.histories.clear()
    this.bank = 0
    this.message = ''
  }
  private get unit(): AvenueTrack {
    return this.settings?.avenue?.[this.track] ?? { name: this.track, patch: this.original }
  }
  private get p() {
    return this.unit.patch
  }
  private get history() {
    let h = this.histories.get(this.track)
    if (!h) {
      h = { back: [], next: [], other: { name: this.unit.name, patch: avenueDefaults() }, bank: 0 }
      this.histories.set(this.track, h)
    }
    return h
  }
  private send(unit: AvenueTrack, remember = true) {
    if (remember) {
      const h = this.history
      if (!this.dragKey || !this.matchesGesture) {
        h.back.push(this.unit)
        if (h.back.length > 80) h.back.shift()
      }
      h.next = []
      this.matchesGesture = !!this.dragKey
    }
    this.message = ''
    const avenue = { ...this.settings?.avenue, [this.track]: unit }
    emit(this, 'tune', { avenue })
    this.requestUpdate()
  }
  private matchesGesture = false
  private undo(redo = false) {
    const h = this.history,
      from = redo ? h.next : h.back,
      to = redo ? h.back : h.next,
      previous = from.pop()
    if (!previous) return
    to.push(this.unit)
    this.send(previous, false)
  }
  private compare(b: number) {
    const h = this.history
    if (h.bank === b) return
    const v = h.other
    h.other = this.unit
    h.bank = b
    this.bank = b
    // Compare the settings, never Avenue with its own bypass.
    this.send({ ...v, patch: { ...v.patch, power: this.p.power! } }, false)
  }
  private readonly change = (key: string, value: number, group = '') => {
    if (!Number.isFinite(value)) return
    const linked = group === 'out' ? !!this.p.outLink : !!group && !!this.p[group + 'Link']
    const patch = avenueEdit(this.p, key, value, linked)
    if (patch[key] === this.p[key] && !linked) return
    this.send({ ...this.unit, patch })
  }
  private button(key: string, label: string, group = '', style = 'lamp') {
    return html`<button type="button" class=${style} aria-label=${(key[0] === 'L' || key[0] === 'R' ? key[0] + ' ' : '') + avenueDials[key]!.label}
    aria-pressed=${!!this.p[key]} @click=${() => this.change(key, +!this.p[key], group)}>${label}</button>`
  }
  private move(index: number, to: number) {
    const order = [...orders[this.p.order!]!]
    const from = order.indexOf(index)
    if (from < 0 || to < 0 || to > 2 || from === to) return
    order.splice(from, 1)
    order.splice(to, 0, index)
    this.change(
      'order',
      orders.findIndex(row => row.every((x, i) => x === order[i])),
    )
  }
  private module(stage: Stage) {
    const ex = this.expanded === stage,
      idx = stages.indexOf(stage),
      pos = orders[this.p.order!]!.indexOf(idx)
    const mode = this.p[stage + 'Mode']!
    const bank = (s: 'L' | 'R') => {
      const knob = (k: string, label: string, c?: string) =>
        avenueKnob(this.p, this.change, s + k, stage, label, c)
      const lamp = (k: string, label: string) => this.button(s + k, label, stage)
      if (stage === 'Input')
        return html`<div class="input-bank bank">
     ${knob('trim', 'Input', 'silver')}${knob('tape', 'Tape EQ', 'red')}
     <div class="keyrow">${this.button(s + 'pole', 'Pole ' + s)}${s === 'L' ? this.button('swap', 'Transpose') : nothing}</div>
     ${s === 'L' ? avenueKnob(this.p, this.change, 'balance', '', 'Balance') : nothing}
     ${s === 'L' ? avenueKnob(this.p, this.change, 'phase', '', 'Phase', 'red') : nothing}
    </div>`
      if (stage === 'Tone')
        return html`<div class="tone-bank bank">${[3, 2, 1, 0].map(
          i => html`<div class="tone-row">
      <div>${this.button(s + 'on' + i, String(i + 1), stage, 'band')}${ex ? this.button(s + 'solo' + i, 'S', stage, 'band solo') : nothing}</div>
      ${knob('hz' + i, 'Freq', 'silver')}${knob('gain' + i, 'Gain')}${knob('shape' + i, 'Shape', 'silver')}
    </div>`,
        )}</div>`
      if (stage === 'Limiter')
        return html`<div class="dynamics bank">
     ${s === 'L' ? avenueKnob(this.p, this.change, 'style', '', 'Type', 'red') : nothing}${knob('recovery', 'Recovery')}
     ${knob('make', 'Make up')}${knob('ratio', 'Ratio')}
     ${lamp('sc', 'SC filters')}${this.reduction(s)}${knob('mix', 'Mix', 'blue')}
     ${
       ex
         ? html`<div class="detector">
       <div class="keyrow">${lamp('hpOn', 'HP')}${lamp('bellOn', 'Bell')}${lamp('lpOn', 'LP')}${lamp('listen', 'Listen')}</div>
       ${knob('hp', 'High pass', 'silver')}${knob('lp', 'Low pass', 'silver')}${knob('bell', 'Bell', 'silver')}${knob('boost', 'Bell gain')}
      </div>`
         : nothing
     }
    </div>`
      return html`<div class="filter-bank bank">${knob('lowPass', 'Low pass')}${knob('presence', 'Presence', 'silver')}${knob('lift', 'Gain')}${knob('highPass', 'High pass')}</div>`
    }
    return html`<section class="module ${stage} ${ex ? 'large' : ''}" aria-label=${stage + ' module'}
    @dragover=${(e: DragEvent) => {
      if (idx && this.grab > 0) e.preventDefault()
    }}
    @drop=${(e: DragEvent) => {
      e.preventDefault()
      this.move(this.grab, pos)
      this.grab = -1
    }}>
    <header>${this.button(stage + 'On', this.p[stage + 'On'] ? 'ON' : 'OFF', '', 'power')}
     <strong draggable=${idx && !ex ? 'true' : 'false'} @dragstart=${() => {
       this.grab = idx
     }} @dragend=${() => {
       this.grab = -1
     }}
      title=${stage}>${stage}</strong>
     <button class="expand" aria-label=${(ex ? 'Collapse ' : 'Expand ') + stage} @click=${() => {
       this.expanded = ex ? undefined : stage
       this.requestUpdate()
     }}>${ex ? '−' : '⧉'}</button></header>
    <div class="modes">${['ST', 'DUO', 'MS'].map((label, i) => html`<button aria-pressed=${mode === i} aria-label=${stage + ' ' + label} @click=${() => this.change(stage + 'Mode', i)}><i></i>${label}</button>`)}</div>
    ${this.button(stage + 'Link', 'Link ' + (mode === 2 ? 'M / S' : 'L / R'), '', 'link')}
    <div class="channels">${ex ? html`<div><b>${mode === 2 ? 'MID' : 'LEFT'}</b>${bank('L')}</div><div><b>${mode === 2 ? 'SIDE' : 'RIGHT'}</b>${bank('R')}</div>` : bank('L')}</div>
    <footer><span>WA ${11 + idx}</span>${idx ? html`<button ?disabled=${!pos} @click=${() => this.move(idx, pos - 1)} aria-label=${'Move ' + stage + ' left'}>◀</button>` : nothing}
      <i class="screw"></i>${idx ? html`<button ?disabled=${pos === 2} @click=${() => this.move(idx, pos + 1)} aria-label=${'Move ' + stage + ' right'}>▶</button>` : nothing}
    <span>${stage}</span></footer>
  </section>`
  }
  private reading: StripReading | undefined
  private reduction(side: string) {
    const v = this.reading?.values[side === 'L' ? 5 : 6]
    return html`<div class="gr"><div style=${'--reduction:' + Math.min(100, (v ?? 0) * 5) + '%'}>${[0, 5, 10, 15, 20].map(x => html`<span>${-x}</span>`)}</div>
    <b>GR ${v === undefined ? '—' : v.toFixed(1)}</b></div>`
  }
  private output() {
    return html`<section class="module Output" aria-label="Output module">
   <div class="brand"><i class="screw"></i><div>${waterfallMark}<strong>Avenue</strong><span>MASTERING CHAIN</span></div><i class="screw"></i></div>
   ${avenueKnob(this.p, this.change, 'spread', '', 'Spreader', 'red')}
   <div class="monitors">${monitors.map((label, i) => html`<button aria-pressed=${this.p.monitor === i} @click=${() => this.change('monitor', i)}>${label}</button>`)}</div>
   ${this.button('outLink', 'Link faders', '', 'link')}
   <div class="faders">${['L', 'R'].map(
     s => html`<label>${s}<input aria-label=${s + ' output'} type="range" min="-24" max="12" step="0.1" .value=${String(this.p[s + 'fader'])}
     @input=${(e: Event) => this.change(s + 'fader', (e.currentTarget as HTMLInputElement).valueAsNumber, 'out')}/><output>${this.p[s + 'fader']!.toFixed(1)}</output></label>`,
   )}
     <div class="ruler">${[12, 6, 0, -6, -12, -18, -24].map(x => html`<span>${x}</span>`)}</div>
     ${[10, 11].map(i => {
       const v = this.reading?.values[i],
         level = peakDb(v)
       return html`<div class="peak"><b>${i === 10 ? 'L' : 'R'}</b><i style=${'--peak:' + (((60 + level) / 66) * 100) + '%'}></i><span>${v ? level.toFixed(1) : '—'}</span></div>`
     })}
   </div>
   <footer><i class="screw"></i><span>OUTPUT · dB</span><i class="screw"></i></footer>
  </section>`
  }
  private save() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(this.unit, null, 2)], { type: 'application/json' }))
    a.download = 'Waterfall-Avenue.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 15000)
  }
  private async load(e: Event) {
    const input = e.currentTarget as HTMLInputElement,
      file = input.files?.[0],
      id = this.track,
      rack = this.settings.avenue
    if (!file) return
    input.value = ''
    try {
      if (file.size > 64000) throw Error()
      const unit = readAvenue({ [id]: JSON.parse(await file.text()) })![id]!
      if (id === this.track && this.settings.avenue === rack) this.send(unit)
    } catch {
      this.message = 'Invalid Avenue preset'
      this.requestUpdate()
    }
  }
  protected override render() {
    const id = this.track,
      p = this.p,
      h = this.history
    this.reading = p.power ? this.avenueMeter?.(id) : undefined
    const meters = this.meterTrack === id ? this.reading : this.avenueMeter?.(this.meterTrack)
    const order = orders[p.order!]!
    return html`<article style=${'--zoom:' + this.zoom + '%'}
    @pointerdown=${(e: PointerEvent) => {
      this.dragKey = (e.target as Element).closest('.rotor,input[type=range]') ? 'drag' : ''
      this.matchesGesture = false
    }}
    @pointerup=${() => {
      this.dragKey = ''
    }} @pointercancel=${() => {
      this.dragKey = ''
    }}>
    ${avenueBend(
      p,
      this.change,
      this.reading?.state === 'active' ? this.reading.values : undefined,
      () => this.change('turbo', +!this.p.turbo),
    )}<div class="tools">${this.button('power', 'Power', '', 'master')}
     <select aria-label="Avenue strip" @change=${(e: Event) => {
       this.track = (e.target as HTMLSelectElement).value as TrackId
       this.meterTrack = this.track
       this.bank = this.history.bank
       this.requestUpdate()
     }}>
     ${avenueTracks.map(k => html`<option value=${k} .selected=${k === id}>${k}${this.settings?.avenue?.[k]?.patch.power ? ' •' : ''}</option>`)}</select>
     <select aria-label="Avenue program" @change=${(e: Event) => {
       const select = e.target as HTMLSelectElement
       this.send({ ...this.unit, patch: { ...avenueProgram(select.value), power: p.power! } })
       select.selectedIndex = 0
     }}>
      <option disabled selected>Programs</option>${avenuePrograms.map(n => html`<option>${n}</option>`)}</select>
     <button ?disabled=${!h.back.length} @click=${() => this.undo()}>Undo</button><button ?disabled=${!h.next.length} @click=${() => this.undo(true)}>Redo</button>
     <span class="ab">${['A', 'B'].map((v, i) => html`<button aria-pressed=${i === this.bank} @click=${() => this.compare(i)}>${v}</button>`)}
     </span><button @click=${() => {
       h.other = this.unit
       this.message = 'Copied to ' + (this.bank ? 'A' : 'B')
       this.requestUpdate()
     }}>Copy</button>
     <button @click=${this.save}>Save patch</button><button @click=${() => this.renderRoot.querySelector<HTMLInputElement>('#load')?.click()}>Load patch</button>
     <input hidden type="file" id="load" accept=".json" @change=${this.load}>
     ${this.button('quality', p.quality ? 'Full' : 'Live', '', 'speed')}${this.button('mono', p.mono ? 'Mono' : 'Stereo', '', 'speed')}
     ${this.button('rounded', 'Rounded Tone', '', 'speed')}
     <button aria-pressed=${this.bridge} @click=${() => {
       this.bridge = !this.bridge
       this.requestUpdate()
     }}>Meter bridge</button>
     <select aria-label="Console scale" @change=${(e: Event) => {
       this.zoom = Number((e.target as HTMLSelectElement).value)
       this.requestUpdate()
     }}>
     ${[75, 90, 100, 110, 125].map(v => html`<option .selected=${v === this.zoom} value=${v}>${v}%</option>`)}</select>
    </div>
    ${
      this.bridge
        ? html`<avenue-bridge .values=${meters?.state === 'active' ? meters.values.slice() : undefined}
      .track=${this.meterTrack} .names=${Object.fromEntries(Object.entries(this.settings?.avenue ?? {}).map(([k, v]) => [k, v.name]))}
      @meter-track=${(e: CustomEvent<TrackId>) => {
        this.meterTrack = e.detail
        this.requestUpdate()
      }}></avenue-bridge>`
        : nothing
    }
    ${
      this.expanded
        ? html`<nav><button @click=${() => {
            this.expanded = undefined
            this.requestUpdate()
          }}>All modules</button>
     ${[0, ...order].map(
       i =>
         html`<button aria-pressed=${this.expanded === stages[i]} @click=${() => {
           this.expanded = stages[i]
           this.requestUpdate()
         }}>${stages[i]}</button>`,
     )}</nav>`
        : nothing
    }
    <main class=${this.expanded ? 'expanded' : ''}>
     ${this.expanded ? this.module(this.expanded) : [0, ...order].map(i => this.module(stages[i]!))}
     ${this.output()}
    </main>
    <div class="rail"><i class="screw"></i><label>Track name <input maxlength="48" .value=${this.unit.name} @change=${(e: Event) => this.send({ ...this.unit, name: (e.target as HTMLInputElement).value.trim() || id })}></label>
    <span role="status">${this.message || (!p.power ? 'Bypassed' : this.reading?.state === 'active' ? 'Processing' : this.reading?.state === 'unavailable' ? 'Worklet unavailable' : 'Waiting for audio')}</span>
    <span>${p.quality ? 'Full' : 'Live'} · IIR key</span><i class="screw"></i></div>
   </article>`
  }
}
if (!customElements.get('avenue-studio')) customElements.define('avenue-studio', AvenueStudio)
