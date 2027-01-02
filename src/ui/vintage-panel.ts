import { knobHost, rangeKey } from '@waterfallsim/studio/ui/knob-response'
import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { guard } from 'lit/directives/guard.js'
import type { VintageFX } from '@waterfallsim/studio/scene/vintage-effects'
import type { RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { starting, vintageUnits, type Dial, type Unit, type Vintage, type VintageRack } from '@waterfallsim/studio/scene/vintage-design'
import { boards } from '@waterfallsim/studio/scene/vintage-circuit'
import { vintageResponse } from '@waterfallsim/studio/scene/vintage-filter'
import { freqLabel } from '@waterfallsim/studio/ui/vintage-engraving'
import { vintageChoices } from '@waterfallsim/studio/ui/vintage-dial-pictures'
import { emit } from '@waterfallsim/studio/ui/events'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { valveBank } from '@waterfallsim/studio/ui/valve-bank'
import { TitledFace } from '@waterfallsim/studio/ui/titled-face'
import valveStyles from './styles/valve-bank.css'
import styles from './styles/vintage-panel.css'

const format = (d: Dial, x: number) => {
  if (d.titles) return d.titles[d.stops!.indexOf(x)]
  if (d.unit === 'Hz' && x === 0) return 'Off'
  if (d.stops && x >= 1000 && (d.unit === 'Hz' || d.unit === 'Ω')) return x / 1000 + 'k' + d.unit
  return x + (d.unit ? ' ' + d.unit : '')
}
// The plot shows the nominal filter and output trim. Electronics change
// the audio, but do not change this trace. Circuit still changes its rate.
const colorOnly = new Set(['pre', 'drive', 'bias', 'core', 'wear', 'spread', 'tube', 'cathode', 'sag'])
const unitFor = (v?: Vintage) => vintageUnits.find((u) => u.id === v?.id) ?? vintageUnits[0]!
const initial = (u: Unit): Vintage => ({ id: u.id, on: false, values: starting(u) })

// A handle edits the labeled control pair. Its height follows the total
// response, so a passive lift can move differently under another load.
type Handle = { x: Dial; y?: Dial; multiple: number; sign: number; name: string }
function handles(u: Unit, v: Vintage) {
  const list: Handle[] = []
  const p = v.values
  function add(x: string, y?: string, multiple = 1, sign = 1) {
    const group = u.groups.find(([, ...d]) => d.some((a) => a.key === x))
    const freq = u.dials.find((d) => d.key === x)
    if (!group || !freq || !p[x]) return
    const amount = u.dials.find((d) => d.key === y)
    list.push({
      x: freq,
      ...(amount ? { y: amount } : {}),
      multiple,
      sign,
      name: group[0] + ' · ' + freq.label + (amount ? ' / ' + amount.label : ''),
    })
  }
  if (p.eq === 0) return list
  if (u.id === 'programEx') {
    if (p.bassIn) add('bass', 'lift')
    if (p.midMode) add('midHz', 'mid', 1, p.midMode === 2 ? -1 : 1)
    if (p.peakMode) add('air', 'peak', 1, p.peakMode === 2 ? -1 : 1)
    if (p.shelfMode) add('roll', 'shelf', 1, p.shelfMode === 2 ? -1 : 1)
  } else if (u.id === 'program') {
    add('bass', 'lift')
    add('air', 'peak')
    add('roll', 'shelf')
  } else if (u.id === 'mid') {
    add('body', 'chest')
    add('hollow', 'scoop', 1, -1)
    add('edge', 'bite')
  } else if (u.id === 'line') {
    add('rumble')
    add('hiss')
  } else if (u.id === 'tilt') {
    add('pivot', 'tilt')
    add('focus', 'contour', 1, -1)
  } else {
    for (const k of ['a', 'b', 'c', 'd', 'e']) {
      if (p[k + 'In'] !== 0) add(k + 'Hz', k, k === 'c' && p.ten ? 10 : 1)
    }
  }
  if (p.hp) add('hpHz')
  if (p.lp) add('lpHz')
  return list
}

const snap = (d: Dial, n: number) => {
  const x = Math.max(d.min, Math.min(d.max, n))
  if (d.stops)
    return d.stops
      .filter((v) => v > 0)
      .reduce((a, b) => (Math.abs(Math.log(x / a)) < Math.abs(Math.log(x / b)) ? a : b))
  return Number((d.min + d.step * Math.round((x - d.min) / d.step)).toFixed(4))
}

const families = [...new Set(vintageUnits.map(u => u.family))]

export class VintagePanel extends LitElement {
  static override properties = {
    inline: { type: Boolean },
    scene: { attribute: false },
    track: {},
    rack: { attribute: false },
    effect: {},
    fx: { attribute: false },
    rate: { type: Number },
    opened: { state: true },
    memory: { state: true },
    response: { state: true },
  }
  static override styles = [styles, valveStyles]
  private readonly titled = new TitledFace(this)
  declare inline: boolean
  declare scene?: object | undefined
  private adjust: ((event: PointerEvent) => void) | undefined
  declare track: TrackId
  declare rack: VintageRack
  declare effect?: RackEffect
  declare fx?: VintageFX
  declare rate?: number
  declare private opened: boolean
  declare private memory: Vintage | undefined
  private readonly drag = new RotaryDrag()
  private readonly slots = new Map<string, Vintage>()
  declare private response: boolean
  private get dialog() {
    return this.renderRoot.querySelector('dialog')!
  }
  private get fitted() {
    return this.effect ? this.fx?.[this.track]?.[this.effect] : this.rack?.[this.track]
  }
  private get current() {
    return this.fitted ?? initial(this.effect && !this.inline ? vintageUnits.find((u) => u.id === 'soft')! : vintageUnits[0]!)
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    // Keep the latest complete bank for the next edit without repainting
    // every neighboring device when one board moves.
    if (changed.size === 1 && this.hasUpdated) {
      if (this.effect && changed.has('fx')) return this.fitted !== changed.get('fx')?.[this.track]?.[this.effect]
      if (!this.effect && changed.has('rack')) return this.fitted !== changed.get('rack')?.[this.track]
    }
    return true
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if ((!this.inline && changed.has('effect')) || changed.has('track') || changed.has('scene')) {
      this.adjust = undefined
      this.drag.end()
      this.memory = undefined
      this.slots.clear()
      this.response = false
      if (this.opened) this.dialog.close()
    }
  }
  private write(v?: Vintage) {
    if (this.effect) {
      const fx = { ...this.fx },
        row = { ...fx[this.track] }
      if (v) row[this.effect] = v
      else delete row[this.effect]
      if (Object.keys(row).length) fx[this.track] = row
      else delete fx[this.track]
      emit(this, 'tune', { vintageFX: Object.keys(fx).length ? fx : null })
      return
    }
    const rack = { ...this.rack }
    if (v) rack[this.track] = v
    else delete rack[this.track]
    emit(this, 'tune', { vintageEQ: Object.keys(rack).length ? rack : null })
  }
  private select(id: string) {
    const prev = this.current
    this.slots.set(prev.id, prev)
    const next = this.slots.get(id) ?? initial(vintageUnits.find((u) => u.id === id)!)
    this.write({ ...next, on: this.fitted?.on ?? true })
    if (!this.inline) this.dialog.scrollTop = 0
  }
  private startHandle(e: PointerEvent, h: Handle, v: Vintage) {
    if (e.button || !e.isPrimary) return
    const target = e.currentTarget as SVGCircleElement
    const box = target.ownerSVGElement!.getBoundingClientRect()
    const span = Math.log(Math.min((this.rate ?? 48000) * 0.48, 20000) / 20)
    if (!box.width || !box.height) return
    const { x, y } = h
    const fine = 1 / (knobHost(this)?.response?.fine ?? 7)
    let left = e.clientX, top = e.clientY
    let frequency = v.values[x.key]!, amount = y ? v.values[y.key]! : 0
    const scene = this.scene
    e.preventDefault()
    target.setPointerCapture(e.pointerId)
    this.adjust = (move: PointerEvent) => {
      const latest = this.current
      if (move.pointerId !== e.pointerId || v.id !== latest.id || this.scene !== scene) return
      const values = { ...latest.values }
      const multiplier = move.shiftKey ? fine : 1
      const dx = ((move.clientX - left) * 780) / (720 * box.width)
      const dy = (top - move.clientY) / Math.max(120, box.height * 1.3)
      left = move.clientX
      top = move.clientY
      // Retain fractional motion between detents. A lock consumes the
      // movement while held so releasing it never jumps to a new tap.
      if (dx && !move.altKey) {
        frequency = Math.max(x.min, Math.min(x.max, frequency * Math.exp(dx * span * multiplier)))
        values[x.key] = snap(x, frequency)
      }
      if (y && dy && !move.ctrlKey) {
        amount = Math.max(y.min, Math.min(y.max, amount + dy * (y.max - y.min) * h.sign * multiplier))
        values[y.key] = snap(y, amount)
      }
      if (values[x.key] !== latest.values[x.key] || (y && values[y.key] !== latest.values[y.key])) {
        this.write({ ...latest, values })
      }
    }
  }

  private plot(v: Vintage) {
    const rate = this.rate ?? 48000,
      max = Math.min(rate * 0.48, 20000),
      span = Math.log(max / 20)
    const hz = (t: number) => 20 * Math.exp(span * t)
    const grips = handles(unitFor(v), v)
    const position = (f: number) => Math.max(0, Math.min(1, Math.log(f / 20) / span))
    const center = (h: Handle) => Math.min(max, Math.max(20, v.values[h.x.key]! * h.multiple))
    // A high-Q bell at the top of the plot can fit entirely between two
    // points on the log grid. Keep that grid cheap while dragging. Add the
    // exact band centers and a few points on either side of each peak so
    // the line, vertical scale and handle all use the same measurement.
    const frequencies = Array.from({ length: 361 }, (_, i) => hz(i / 360))
    for (const h of grips) {
      const f = center(h)
      frequencies.push(f)
      for (const offset of [0.001, 0.004, 0.01]) {
        if (f * (1 - offset) > 20) frequencies.push(f * (1 - offset))
        if (f * (1 + offset) < max) frequencies.push(f * (1 + offset))
      }
    }
    frequencies.sort((a, b) => a - b)
    const data = vintageResponse(v, rate, frequencies)
    const range = Math.max(6, Math.ceil(Math.min(36, Math.max(...data.map((x) => Math.abs(x.db)))) / 6) * 6)
    const path = data
      .map(({ db }, i) => (40 + 720 * position(frequencies[i]!)).toFixed(3) + ',' +
        (68 - 56 * Math.max(-1, Math.min(1, db / range))).toFixed(2))
      .join(' ')
    const inspect = (e: PointerEvent) => {
      this.adjust?.(e)
      const box = (e.currentTarget as SVGElement).getBoundingClientRect()
      // The pointer is continuous. Rounding to a column before evaluating
      // the gain could report the shoulder of a notch at its exact center.
      const f = hz(Math.max(0, Math.min(1, (((e.clientX - box.left) / box.width) * 780 - 40) / 720)))
      const point = vintageResponse(this.current, rate, [f])[0]!
      const text = this.renderRoot.querySelector('output')!
      text.textContent =
        Math.round(f) +
        ' Hz  ·  ' +
        point.db.toFixed(2) +
        ' dB  ·  ' +
        Math.round((Math.atan2(point.im, point.re) * 180) / Math.PI) +
        '°'
    }
    return html`<div class="scope"><div><span>Linear EQ · color excluded</span>
      <span class="status">${v.on ? 'EQ in' : 'Bypass'} · ${rate / 1000} kHz</span><output></output></div>
      <svg viewBox="0 0 780 158" role="group" aria-label="Filter magnitude in decibels. Drag points to tune bands."
        @pointermove=${inspect} @pointerup=${(e: PointerEvent) => this.adjust?.(e)}
        @lostpointercapture=${() => {
          this.adjust = undefined
        }}
        @pointerleave=${() => {
          this.renderRoot.querySelector('output')!.textContent = ''
        }}>
        ${[-1, -0.5, 0, 0.5, 1].map(
          (n) => svg`<path d=${'M40 ' + (68 - 56 * n) + 'h720'} class=${n ? '' : 'zero'}/>
          <text x="32" text-anchor="end" y=${73 - 56 * n}>${n * range}</text>`,
        )}
        ${[20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]
          .filter((f) => f <= max)
          .map((f) => {
            const x = 40 + (720 * Math.log(f / 20)) / span
            return svg`<path d=${'M' + x + ' 12v112'}/><text x=${x} y="147" text-anchor="middle">${freqLabel(f)}</text>`
          })}
        <polyline points=${path} />
        ${grips.map((h) => {
          const f = v.values[h.x.key]! * h.multiple
          const t = position(f)
          const y = 68 - 56 * Math.max(-1, Math.min(1, data[frequencies.indexOf(center(h))]!.db / range))
          // Give the grip a screen-space hit area independent of the
          // chart's viewBox. Keep the center small enough to see the line.
          return svg`<g transform="translate(${40 + 720 * t} ${y})">
            <circle class="dot" r="5"/>
            <circle data-band=${h.x.key} r="5" @pointerdown=${(e: PointerEvent) => this.startHandle(e, h, v)}>
              <title>${h.name} · ${f} Hz</title>
            </circle>
          </g>`
        })}
      </svg></div>`
  }
  private dial(v: Vintage, group: string, d: Dial) {
    const factor = d.key === 'cHz' && v.values.ten ? 10 : v.values[d.key + 'Range'] ? 2 : 1
    const x = v.values[d.key]!
    // Ignore neighboring knobs, but redraw an exact input when its range changes.
    return guard([v.id, group, d, x, factor], () => this.drawDial(v.id, group, d, x, factor))
  }
  private drawDial(id: string, group: string, d: Dial, x: number, factor: number) {
    const label = this.inline && d.label === 'Corner'
      ? d.key === 'hpHz' ? 'Low cut' : d.key === 'lpHz' ? 'High cut' : d.label
      : d.label
    const name = group + ' · ' + label
    const readout = Number((x * factor).toFixed(4))
    const set = (n: number) => {
      const latest = this.current
      if (latest.id === id && latest.values[d.key] !== n)
        this.write({ ...latest, values: { ...latest.values, [d.key]: n } })
    }
    const stop = d.stops?.indexOf(x)
    const stepped = this.inline && d.stops
    const min = stepped || d.log ? 0 : d.min
    const max = stepped ? stepped.length - 1 : d.log ? 2000 : d.max
    const value = stepped ? stop! : d.log ? Math.round((2000 * Math.log(x / d.min)) / Math.log(d.max / d.min)) : x
    const pos = stop === undefined ? (value - min) / (max - min) : stop / (d.stops!.length - 1)
    const change = (e: Event) => {
      const raw = Number((e.currentTarget as HTMLInputElement).value)
      set(stepped ? stepped[raw]! : d.log ? Math.round(d.min * (d.max / d.min) ** (raw / 2000)) : raw)
    }
    // Distinguish the color stage from the two-position placement switch.
    // Use the board's own stop values, including nonconsecutive valve codes.
    if (this.inline && d.stops && d.titles && (d.key === 'color' || d.key === 'pre')) {
      const { titles } = d
      return html`<div class="control stops" data-key=${d.key} role="group" aria-label=${name}>
        <span>${d.label}</span>
        <div>${d.stops.map((n, i) => html`<button type="button" aria-pressed=${n === x}
          @click=${() => set(n)}>${titles[i]}</button>`)}</div>
      </div>`
    }
    if (this.inline && d.titles) {
      return html`<label class="setting" data-key=${d.key} title=${name}><span>${d.label}</span>
        <select aria-label=${name} @change=${(e: Event) => set(Number((e.target as HTMLSelectElement).value))}>
          ${d.stops!.map(n => html`<option value=${n} .selected=${n === x}>${format(d, n)}</option>`)}
        </select></label>`
    }
    const wide = d.unit === 'dB/oct' || d.titles?.some((t) => t.length > 6)
    const knob = html`<label class="pot"><i style=${'--turn:' + (pos * 270 - 135) + 'deg'}></i>
        <input type="range" data-knob-unit=${stepped ? nothing : d.unit} @keydown=${focusedKey(rangeKey)} min=${min} max=${max} step=${stepped ? 1 : d.step} .value=${String(value)} aria-label=${name}
          aria-valuetext=${format(d, readout)} @input=${change}
          @pointerdown=${(e: PointerEvent) => this.drag.start(e, value)}
          @pointermove=${(e: PointerEvent) => this.drag.move(e)}
          @pointerup=${(e: PointerEvent) => this.drag.move(e)}
          @wheel=${(e: WheelEvent) => this.drag.wheel(e)}
          @lostpointercapture=${(e: PointerEvent) => this.drag.end(e)} @dblclick=${() => set(d.start)} /></label>`
    return html`<div class=${wide ? 'control wide' : 'control'} data-key=${d.key}>
      <span>${label}</span>
      ${this.inline && !d.titles ? html`<span class="ends" aria-hidden="true">
        <span>${freqLabel(d.min * factor)}</span><span>${freqLabel(d.max * factor)}</span></span>` : nothing}
      ${
        stepped
          ? html`${knob}<select class="read" aria-label=${name + ' setting'}
            @change=${(e: Event) => set(Number((e.target as HTMLSelectElement).value))}>
            ${stepped.map(n => html`<option value=${n} .selected=${n === x}>${format(d, n)}</option>`)}
          </select>`
          : d.stops
          ? html`<div class="switch"><i @click=${(e: MouseEvent) => {
              e.preventDefault()
              set(d.stops![(stop! + (e.shiftKey ? -1 : 1) + d.stops!.length) % d.stops!.length]!)
            }} title="Click to step forward · Shift-click to step back" class=${d.titles ? 'toggle' : 'detent'} style=${'--turn:' + (pos * 270 - 135) + 'deg;--slot:' + pos * 100 + '%'}>
        </i><dial-picker .label=${name} .value=${String(x)} .options=${vintageChoices(d, format)}
          @choose=${(e: CustomEvent<string>) => set(Number(e.detail))}></dial-picker></div>`
          : html`${knob}<span class="read"><input type="number" min=${d.min * factor} max=${d.max * factor} step=${d.step * factor} .value=${String(readout)}
          aria-label=${name + ' exact'} @change=${(e: Event) => {
            const a = e.currentTarget as HTMLInputElement
            if (Number.isFinite(a.valueAsNumber) && a.validity.valid) set(a.valueAsNumber / factor)
            else a.value = String(readout)
          }} />${d.unit}</span>`
      }
    </div>`
  }
  private panel(v: Vintage) {
    const u = unitFor(v)
    const electronics = v.values.color === 5 || v.values.sat
    const [group, ...controls] = u.groups.at(-1)!
    // The dialog of a vintage stage has a switch and a sound of its own.
    const bare = this.inline && this.titled.on
    const actions = html`<footer class="actions">
        <div>${bare ? nothing : html`<button @click=${() => this.write({ ...v, on: true, values: { ...starting(u), ...u.example } })}>Try sound</button>`}
        <button @click=${() => this.write({ ...v, values: starting(u) })}>Reset</button>
        <button @click=${() => {
          this.memory = v
        }}>Store A</button>
        <button ?disabled=${!this.memory} @click=${() => {
          const a = this.memory
          this.memory = v
          this.write(a)
        }}>Swap A/B</button>
        ${this.inline ? nothing : html`<button @click=${() => {
          this.write()
          this.dialog.close()
        }}>Remove</button>`}</div>
        ${this.inline ? nothing : html`<p>${u.guide}</p><small>${this.effect
          ? (this.effect === 'Peak' ? 'Before Peak' : 'After ' + this.effect) + ' · follows device bypass · '
          : 'After Tone · before the rack · '}Drag dots to tune<span class="mouse"> · Shift for fine moves · double-click a knob to reset</span><span class="finger"> · Slide knobs sideways · Swipe up to scroll</span></small>`}
      </footer>`
    const model = html`<select class="model" aria-label=${this.inline ? 'EQ+ model' : 'Vintage equalizer'}
      @change=${(e: Event) => this.select((e.target as HTMLSelectElement).value)}>
      ${families.map(family => html`<optgroup label=${family}>
        ${vintageUnits.filter(m => m.family === family).map(m => html`<option value=${m.id} .selected=${m === u}>${m.name}</option>`)}
      </optgroup>`)}
    </select>`
    const plot = () => guard([u, this.rate, v.on, ...u.dials.map(d => colorOnly.has(d.key) ? undefined : v.values[d.key])], () => this.plot(v))
    const bands = u.groups.slice(0, -1)
    const field = ([label, ...dials]: Unit['groups'][number]) => html`<fieldset style=${this.inline ? '--dials:' + dials.length : nothing}>
      <legend>${label}</legend>${dials.map(d => this.dial(v, label, d))}
    </fieldset>`
    const electronicsPanel = electronics ? html`<fieldset class="electronics">
          <legend>${v.values.color ? boards[v.id]!.name : 'Saturation'}</legend>
          ${controls.map((d) =>
            (d.key === 'core' && !boards[v.id]!.iron) || (!v.values.color && d.key !== 'oversample')
              ? nothing
              : this.dial(v, group, d),
          )}
          ${v.id === 'programEx' ? valveBank(
            [{ label: 'OUT', model: v.values.tube!, drive: v.values.drive! }],
            v.values.cathode!,
            v.values.sag!,
            undefined, // EQ sockets show idle values without a live meter feed.
          ) : nothing}
        </fieldset>` : nothing
    const notes = electronics ? html`<small class="notes">${!v.values.color
          ? 'Saturate follows Output. Class A and the transformer are off.'
          : v.id === 'programEx'
            ? 'Cathode sets the valve bias. Sag controls supply droop. The socket shows idle voltage and current.'
            : 'Drive sets the input level. Age shifts components and supply recovery. L/R drift sets the stereo tolerance.'}
        Try 4× on bright, overdriven sounds. It takes about twice the CPU. The plot shows the nominal linear response.</small>` : nothing
    const power = bare ? nothing : html`<button class="power" aria-label=${this.inline ? 'EQ+ power' : nothing}
      aria-pressed=${v.on} @click=${() => this.write({ ...v, on: !v.on })}>${v.on ? 'EQ in' : 'Switch in'}</button>`
    if (this.inline) {
      const sound = bands.slice(0, -1)
      const [amp, ...amplifier] = bands.at(-1)!
      const output = amplifier.find(d => d.key === 'trim')!
      const filters = sound.filter(([, ...dials]) => dials.some(d => d.unit === 'Hz'))
      const options = sound.filter(band => !filters.includes(band))
      const curve = u.dials.find(d => d.key === 'calibration')
      const strip = ([name, ...dials]: Unit['groups'][number]) => {
        const knobs = dials.filter(d => !d.titles)
        const menus = dials.filter(d => d.titles && d !== curve)
        return html`<fieldset style=${'--dials:' + knobs.length}>
          <legend>${name}</legend>
          ${knobs.map(d => this.dial(v, name, d))}
          ${menus.length ? html`<div class="selectors">${menus.map(d => this.dial(v, name, d))}</div>` : nothing}
        </fieldset>`
      }
      return html`<article class="strip">
        <header><label class="circuit">Circuit ${model}</label>${power}${actions}</header>
        <section class="bands">
          ${filters.map(strip)}
          ${strip(['Level', output])}
        </section>
        <details class="options" @toggle=${(e: Event) => {
          if (!(e.currentTarget as HTMLDetailsElement).open) this.response = false
        }}>
          <summary>Options</summary>
          <section>
            ${options.map(field)}
            ${curve && !options.some(band => band.includes(curve)) ? field(['Bass', curve]) : nothing}
            ${field([amp, ...amplifier.filter(d => d !== output)])}
            ${electronicsPanel}
          </section>
          ${notes}
          <p>${u.guide}</p>
          <details .open=${this.response} @toggle=${(e: Event) => {
            const detail = e.currentTarget as HTMLDetailsElement
            this.response = detail.open && !!detail.closest('details.options[open]')
          }}>
            <summary>Response</summary>
            ${this.response ? plot() : nothing}
          </details>
        </details>
      </article>`
    }
    return html`<article class=${u.id} style=${'--paint:' + u.paint + ';--cap:' + u.cap}>
      <header><div><small>WATERFALL   /   ${trackName(this.track)} ${this.effect ?? ''}</small>
        <h2>${u.name}</h2></div>${model}${power}
        <button aria-label="Close vintage equalizer" @click=${() => this.dialog.close()}>✕</button>
      </header>
      ${plot()}
      <section>${bands.map(field)}${electronicsPanel}</section>
      ${notes}${actions}
    </article>`
  }
  protected override render() {
    const v = this.fitted
    if (this.inline) return this.panel(this.current)
    return html`<button class="open" aria-haspopup="dialog" title="Vintage equalizers" aria-label=${this.effect ? 'Vintage stage · ' + this.effect : 'Open vintage equalizers'}
      data-active=${String(!!v?.on)} @click=${async () => {
        this.opened = true
        await this.updateComplete
        if (this.isConnected) {
          inputDispatcher.showModal(this.dialog)
          this.dialog.scrollTop = 0
        }
      }}>${this.effect ? (v?.on ? 'Vintage · ' + unitFor(v).name : 'Vintage') : 'EQ+'}</button>
      <dialog aria-label="Vintage equalizers" @close=${() => {
        this.opened = false
        this.drag.end()
        this.adjust = undefined
      }}
        @keydown=${focusedKey((e: KeyboardEvent) => e.stopPropagation())}>
        ${this.opened ? this.panel(this.current) : nothing}
      </dialog>`
  }
}
customElements.define('vintage-panel', VintagePanel)
