import { html, LitElement } from 'lit'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { divisions, initialPattern, position, steps, target, valueAt, type Lane, type Pattern } from '../sim/px24'
import { searchSettings, sliderLabel } from './catalog'
import { emit } from './events'
import { VisibleMeter } from './visible-meter'
import styles from './styles/px24.css'

const labels = ['A', 'B', 'C', 'D']
const rates = ['1/4', '1/8', '1/8 T', '1/16', '1/16 T', '1/32']
const quick: Parameter[] = ['audioRoar', 'audioSpray', 'audioCutoff', 'audioEcho', 'audioRoom', 'audioWidth',
  'mist', 'bloom', 'flow', 'spray', 'tintWaterHue', 'exposure',
  'vtHue', 'vtChroma', 'vtMosaic', 'vtFeedback', 'vtPaint', 'vtVideo']
const pad = (n: number) => String(n).padStart(2, '0')
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const audio = (key: Parameter) => key.startsWith('audio')
const starter = initialPattern()

class PX24Studio extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, readTime: { attribute: false }, running: { type: Boolean }, readTick: { attribute: false },
    selected: { state: true }, query: { state: true }, step: { state: true },
  }
  declare settings: Settings
  declare readTime?: () => number
  declare readTick?: () => number | undefined
  declare running?: boolean
  declare private selected: number
  declare private step: number
  declare private query: string | undefined
  private drag: undefined | { id: number; index: number; values: number[]; last: number }
  private clipboard?: readonly number[]

  constructor() {
    super()
    this.selected = 0
    this.step = 0
    new VisibleMeter(this, 32, () => !!this.running && this.pattern.on, () => this.meters())
  }

  private get pattern() { return this.settings.px24 ?? starter }
  private get time() { return this.readTime?.() ?? this.settings.lfoClock.time }
  private patch(changes: Partial<Pattern>) {
    emit(this, 'tune', { px24: { ...this.pattern, ...changes } })
  }
  private laneEdit(i: number, patch: Partial<Lane>) {
    this.patch({ lanes: this.pattern.lanes.map((lane, j) => i === j ? { ...lane, ...patch } : lane) })
  }

  // The moving readouts never replace a step under the pointer or a focused field.
  protected override updated() { this.meters() }
  private meters() {
    const p = this.pattern
    const phase = position(p, this.settings.audioTempo, this.time, p.sync ? this.readTick?.() : undefined)
    this.renderRoot.querySelectorAll<HTMLElement>('.lane').forEach((row, i) => {
      const lane = p.lanes[i]
      const cells = row.querySelector('.bars')?.children
      const meter = row.querySelector('output')
      if (!lane || !cells || !meter) return
      const playing = p.on && !lane.muted
      const head = playing ? Math.floor(phase) % lane.length : -1
      const last = row.querySelector('[data-head]')
      if (last !== cells[head]) {
        last?.removeAttribute('data-head')
        cells[head]?.setAttribute('data-head', '')
      }
      const [, , , increment, unit] = controls[lane.key]
      const digits = String(increment).split('.')[1]?.length ?? 0
      const value = playing ? valueAt(lane, phase) : this.settings[lane.key]
      const text = value.toFixed(digits) + unit
      if (meter.textContent !== text) meter.textContent = text
    })
  }

  private field(name: string, value: number, min: number, max: number, change: (n: number) => void, increment = 1) {
    return html`<label>${name}<input type="number" .value=${String(value)} min=${min} max=${max} step=${increment}
      @keydown=${(e: KeyboardEvent) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
      @change=${(e: Event) => {
        const input = e.target as HTMLInputElement, raw = input.valueAsNumber
        const n = Number.isFinite(raw) ? clamp(increment === 1 ? Math.round(raw) : raw, min, max) : value
        input.value = String(n)
        if (n !== value) change(n)
      }}></label>`
  }
  private selectLane(i: number) {
    this.selected = i
    this.query = undefined
  }
  private async map(i: number) {
    this.selected = i
    this.query = ''
    await this.updateComplete
    this.renderRoot.querySelector<HTMLInputElement>('[type=search]')?.focus()
  }
  private picker() {
    const query = this.query ?? ''
    const matches = query.trim() ? searchSettings(query).filter(target).slice(0, 36) : quick
    return html`<section class="picker">
      <div><strong>Map ${labels[this.selected]}</strong>
        <input type="search" placeholder="Find an audio or visual control" aria-label="Search controls"
          .value=${query} @input=${(e: Event) => { this.query = (e.target as HTMLInputElement).value }}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key === 'Escape') { e.stopPropagation(); this.query = undefined }
          }}>
        <button @click=${() => { this.query = undefined }}>Cancel</button>
      </div>
      <div class="matches">${matches.length ? matches.map(key => {
        const used = this.pattern.lanes.findIndex(l => l.key === key)
        return html`<button ?disabled=${used >= 0 && used !== this.selected} @click=${() => {
          const [, low, high] = controls[key]
          if (used < 0) this.laneEdit(this.selected, { key, low, high })
          this.query = undefined
        }}><b>${audio(key) ? 'AUD' : 'VIS'}</b> ${sliderLabel(key)} ${used >= 0 ? '· ' + labels[used] : ''}
        <small>${key}</small></button>`
      }) : 'No assignable controls found.'}</div>
    </section>`
  }

  private paint(e: PointerEvent, index: number) {
    if (e.type === 'pointermove' && this.drag?.id !== e.pointerId) return
    const bars = e.currentTarget as HTMLElement
    const rect = bars.getBoundingClientRect()
    const step = clamp(Math.floor((e.clientX - rect.left) * steps / rect.width), 0, steps - 1)
    const value = clamp(Math.round(100 * (rect.bottom - e.clientY) / rect.height), 0, 100)
    if (e.type === 'pointerdown') {
      if (e.button !== 0 || !e.isPrimary) return
      const lane = this.pattern.lanes[index]
      if (!lane) return
      this.selectLane(index)
      bars.setPointerCapture(e.pointerId)
      this.drag = { id: e.pointerId, index, last: step, values: [...lane.values] }
    }
    const d = this.drag
    if (!d || d.id !== e.pointerId || d.index !== index) return
    this.step = step
    const start = d.values[d.last]!, distance = Math.abs(step - d.last)
    if (!distance && start === value) return
    for (let n = 1; n < distance; n++)
      d.values[d.last + Math.sign(step - d.last) * n] = Math.round(start + (value - start) * n / distance)
    d.values[step] = value
    d.last = step
    this.laneEdit(index, { values: [...d.values] })
  }

  private changeStep(i: number, step: number, amount: number) {
    const lane = this.pattern.lanes[i]
    if (!lane) return
    const values = [...lane.values]
    values[step] = clamp(amount, 0, 100)
    this.laneEdit(i, { values })
  }
  private keyStep(e: KeyboardEvent, index: number, step: number, v: number) {
    const jump = e.shiftKey ? 10 : 1
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const next = (step + (e.key === 'ArrowRight' ? 1 : -1) + steps) % steps
      const row = (e.currentTarget as HTMLElement).parentElement
      const cell = row?.children[next]
      if (cell instanceof HTMLElement) cell.focus()
    } else if (e.key === 'Home' || e.key === 'End') this.changeStep(index, step, e.key === 'Home' ? 0 : 100)
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
      this.changeStep(index, step, v + (e.key === 'ArrowUp' ? jump : -jump))
    else return
    e.preventDefault()
    e.stopPropagation()
  }

  private row(lane: Lane, i: number) {
    const id = labels[i], selected = this.selected === i, label = sliderLabel(lane.key)
    return html`<section class="lane" aria-label=${'Lane ' + id} ?data-selected=${selected}
        ?data-audio=${audio(lane.key)} ?data-muted=${lane.muted}>
      <div class="routing">
        <button class="id" aria-pressed=${selected} aria-label=${'Edit lane ' + id}
          @click=${() => this.selectLane(i)}>${id}</button>
        <button class="map" aria-label=${'Map lane ' + id + ' · ' + label}
          title=${'Choose destination · ' + lane.key} @click=${() => this.map(i)}>${label} ▾</button>
        <button class="mute" aria-label=${'Mute lane ' + id} aria-pressed=${lane.muted}
          @click=${() => this.laneEdit(i, { muted: !lane.muted })}>M</button>
        <small>${audio(lane.key) ? 'AUD' : 'VIS'} · ${pad(lane.length)}</small><output aria-live="off"></output>
      </div>
      <div class="bars" @pointerdown=${(e: PointerEvent) => this.paint(e, i)}
        @pointermove=${(e: PointerEvent) => this.paint(e, i)}
        @lostpointercapture=${() => { this.drag = undefined }}>
        ${lane.values.map((v, j) => html`<div role="slider" tabindex=${j === (selected ? this.step : 0) ? 0 : -1}
          aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow=${v}
          aria-label=${id + ' step ' + (j + 1)} ?data-tail=${j >= lane.length}
          ?data-edit=${selected && this.step === j} title=${pad(j + 1) + ' · ' + v + '%'}
          @focus=${() => { this.selectLane(i); this.step = j }}
          @keydown=${(e: KeyboardEvent) => this.keyStep(e, i, j, v)}><i style=${'height:' + v + '%'}></i></div>`)}
      </div>
    </section>`
  }

  private tools() {
    const i = this.selected, lane = this.pattern.lanes[i]
    if (!lane) return
    const clipboard = this.clipboard
    const [, min, max, increment, unit] = controls[lane.key]
    const transform = (fn: (v: number, j: number) => number) =>
      this.laneEdit(i, { values: lane.values.map((v, j) => j < lane.length ? fn(v, j) : v) })
    const rotate = (by: number) => transform((_, j) => lane.values[(j + by + lane.length) % lane.length]!)
    return html`<section class="tools">
      <div class="fields">
        <strong>Lane ${labels[i]}</strong>
        ${this.field('Length', lane.length, 1, steps, length => this.laneEdit(i, { length }))}
        ${this.field('From ' + unit, lane.low, min, max, low => this.laneEdit(i, { low }), increment)}
        ${this.field('To ' + unit, lane.high, min, max, high => this.laneEdit(i, { high }), increment)}
        ${this.field('Glide %', lane.glide, 0, 100, glide => this.laneEdit(i, { glide }))}
        ${this.field('Step', this.step + 1, 1, steps, n => { this.step = n - 1 })}
        ${this.field('Value %', lane.values[this.step]!, 0, 100, n => this.changeStep(i, this.step, n))}
      </div>
      <div class="commands">
        <button aria-label="Rotate left" @click=${() => rotate(1)}>◀</button>
        <button aria-label="Rotate right" @click=${() => rotate(-1)}>▶</button>
        <button @click=${() => transform(v => 100 - v)}>Invert</button>
        <button @click=${() => transform(() => Math.round(100 * Math.random()))}>Random</button>
        <button @click=${() => transform(() => 0)}>Clear</button>
        <button @click=${() => { this.clipboard = lane.values; this.requestUpdate() }}>Copy</button>
        <button ?disabled=${!clipboard} @click=${() => clipboard && this.laneEdit(i, { values: clipboard })}>Paste</button>
      </div>
    </section>`
  }

  protected override render() {
    const p = this.pattern
    return html`<article>
      <header>
        <h2>PX-24</h2><span>Parameter sequencer</span>
        <button class="run" aria-pressed=${p.on} @click=${() => this.patch({ on: !p.on, start: this.time, offset: 0 })}>
          ${p.on ? '■ Stop' : '▶ Run'}</button>
        <div class="clock">
          <button aria-label="Restart at step one" ?disabled=${!p.on || p.sync}
            @click=${() => this.patch({ start: this.time, offset: 0 })}>|◀</button>
          <button aria-pressed=${p.sync} title="Follow the audio transport. With sound off, follow scene time."
            @click=${() => this.patch({ sync: !p.sync, start: this.time, offset: 0 })}>Sync</button>
        </div>
        ${this.field('Audio BPM', this.settings.audioTempo, 40, 200, audioTempo => emit(this, 'tune', { audioTempo }))}
        <label>Rate<select @change=${(e: Event) => this.patch({ division: Number((e.target as HTMLSelectElement).value) })}>
          ${divisions.map((n, i) => html`<option value=${n} .selected=${p.division === n}>${rates[i]}</option>`)}
        </select></label>
        ${this.field('Swing %', p.swing, 0, 75, swing => this.patch({ swing }))}
      </header>
      <div class="matrix">
        <div class="ruler"><strong>${p.on ? this.running ? 'Running' : 'Paused' : 'Stopped'}</strong>
          <div>${Array.from({ length: steps }, (_, i) => html`<span>${pad(i + 1)}</span>`)}</div>
        </div>
        ${p.lanes.map((lane, i) => this.row(lane, i))}
      </div>
      ${this.query === undefined ? this.tools() : this.picker()}
      <footer>Drag across a row to draw. Select its name to map a control. M mutes the lane.</footer>
    </article>`
  }
}
customElements.define('px24-studio', PX24Studio)
