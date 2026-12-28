import { logarithmicDial } from '../sim/dials'
import { fittingScale } from '../sim/modulation'
import { numberField } from './number-field'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { controls, type Parameter, type RouteRange } from '../sim/settings'
import focus from './styles/focus.css'
import panel from './styles/route-panel.css'
import display from './styles/route-display.css'
import styles from './styles/route-range.css'

const rangeHelp = 'Connect the source to a chosen span. At full amount, this mapping sets the value. Reduce amount to blend with the original.'

/** Inline mapping editor shared by the detector, A–D, clock and equation sliders. */
export class RouteRangeEditor extends LitElement {
  static override properties = {
    param: {},
    range: { attribute: false },
    depth: { type: Number },
    mic: { type: Boolean },
    level: { type: Number },
    source: {},
    following: { type: Boolean },
    learning: { state: true },
  }
  static override styles = [focus, panel, display, styles]
  declare param: Parameter
  declare range?: RouteRange
  declare depth: number
  declare mic: boolean
  declare level?: number
  declare source?: string
  declare following: boolean
  declare private learning: { low: number; high: number } | undefined

  private get percent() {
    return this.level === undefined || !Number.isFinite(this.level) ? undefined
      : Number((Math.min(1, Math.max(0, this.level)) * 100).toPrecision(9))
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (!this.learning) return
    const level = this.percent
    if (level === undefined || changes.has('source') || changes.has('following') || changes.has('param') || changes.has('range')) {
      this.learning = undefined
      return
    }
    this.learning.low = Math.min(this.learning.low, level)
    this.learning.high = Math.max(this.learning.high, level)
  }

  private commit(range: RouteRange | null) {
    this.dispatchEvent(new CustomEvent('edit-range', { detail: range }))
  }
  private fit() {
    return fittingScale(this.depth)
  }
  private field(range: RouteRange, key: 'min' | 'max' | 'scale' | 'curve', label: string, min: number, max: number, tip: string) {
    const integer = (key === 'min' || key === 'max') && controls[this.param][3] === 1
    // A fitted reciprocal often repeats. Keep its exact value when editing
    // the endpoints and show the full input for a manually chosen scale.
    const display = key === 'scale' && range.scale === this.fit()
      ? Number(range.scale.toPrecision(6))
      : range[key]
    return numberField(
      label,
      display,
      min,
      max,
      tip,
      (value) => this.commit({ ...range, [key]: value }),
      integer,
    )
  }
  private sourceRange(range: RouteRange) {
    const { sourceMin: low = 0, sourceMax: high = 100, ...original } = range
    const level = this.percent, seen = this.learning
    const set = (sourceMin: number, sourceMax: number, fit = false) => {
      this.learning = undefined
      const next = fit ? { ...original, scale: this.fit() } : original
      this.commit(sourceMin === 0 && sourceMax === 100 ? next : { ...next, sourceMin, sourceMax })
    }
    const tip = 'Stretch the source between these percentages to cover the destination range.'
    // Keep the focused button mounted. Explorer returns focus to its list
    // when a focused control disappears, which dismisses the SC popover.
    const waiting = level === undefined || !!seen && seen.low === seen.high
    return html`<div class="source-range">
      <div class="bar"><b>${this.following ? 'Follower range' : 'Source range'}</b><span class="level">${level === undefined ? 'No signal' : Number(level.toFixed(6)) + '%'}</span></div>
      <fieldset class="source-fields" ?disabled=${!!seen}>
        ${numberField('Source low %', seen?.low ?? low, 0, seen ? 100 : high, tip, v => set(v, high), false,
          v => v < high ? '' : 'Low must be below high.')}
        ${numberField('Source high %', seen?.high ?? high, seen ? 0 : low, 100, tip, v => set(low, v), false,
          v => v > low ? '' : 'High must be above low.')}
      </fieldset>
      <div class="bar">
        <button id="learn" class=${seen ? 'route-key primary' : 'route-key'} type="button" aria-disabled=${String(waiting)}
          aria-description="Watch the playing source, then use its lowest and highest levels and fit the current depth."
          @click=${() => {
            if (waiting || level === undefined) return
            if (seen) set(seen.low, seen.high, true)
            else this.learning = { low: level, high: level }
          }}>${seen ? 'Use range' : 'Learn range'}</button>
        ${!seen && range.sourceMin === undefined ? nothing : html`<button class="route-key" type="button" @click=${() => {
          this.renderRoot.querySelector<HTMLButtonElement>('#learn')?.focus({ preventScroll: true })
          if (seen) this.learning = undefined
          else set(0, 100)
        }}>${seen ? 'Cancel' : 'Reset source'}</button>`}
      </div>
      ${seen && waiting ? html`<small>Waiting for the level to change…</small>` : nothing}
    </div>`
  }
  private endpoint(range: RouteRange, key: 'min' | 'max', label: string) {
    const [, low, high, step, unit] = controls[this.param]
    const log = logarithmicDial(this.param)
    const fraction = log ? Math.log(range[key] / low) / Math.log(high / low) : (range[key] - low) / (high - low)
    return html`<label class="endpoint lcd">${label}<input type="range" min="0" max="1000"
      style=${`--lo:0%;--hi:${fraction * 100}%`} aria-label=${`${label} endpoint`} aria-valuetext=${`${range[key]} ${unit}`}
      .value=${String(Math.round(1000 * fraction))}
      @input=${(event: Event) => {
        const position = (event.currentTarget as HTMLInputElement).valueAsNumber / 1000
        const raw = log ? low * (high / low) ** position : low + (high - low) * position
        const value = position === 0 ? low : position === 1 ? high : Number((Math.round(raw / step) * step).toPrecision(10))
        const next = key === 'min' ? Math.max(low, Math.min(range.max, value)) : Math.min(high, Math.max(range.min, value))
        this.commit({ ...range, [key]: next })
      }}><output>${Number(range[key].toPrecision(6))}</output></label>`
  }
  protected override render() {
    const [, min, max, , unit] = controls[this.param]
    const range = this.range
    const fitHelp = !this.depth ? 'Set Scale to 1. Raise source depth above zero to see movement.'
      : Math.abs(this.depth) < 1 ? 'Set Scale to its limit of 100. Raise source depth to at least 1% to reach both ends.'
      : 'Set Scale to reach both endpoints at the current source depth.'
    const toggle = html`<label class="toggle" data-tip=${rangeHelp}>
      <input
        type="checkbox"
        .checked=${!!range}
        @change=${() => this.commit(range ? null : { min, max, curve: 1, scale: this.fit() })}
        aria-description=${rangeHelp}
      />
      Map range ${unit ? `· ${unit}` : ''}
    </label>`
    const contents = range ? this.options(range, min, max, fitHelp) : undefined
    return html`<div class=${this.mic ? 'bounds' : 'bar'}>${toggle}${contents?.tools}</div>${contents?.details}`
  }
  private options(range: RouteRange, min: number, max: number, fitHelp: string) {
    const fit = html`<button class="route-key" type="button" aria-description=${fitHelp} @click=${() => this.commit({ ...range, scale: this.fit() })}>Fit depth</button>`
    const limits = html`
      ${this.field(range, 'min', 'Min', min, range.max, 'Lower destination value, in the slider’s own units.')}
      ${this.field(range, 'max', 'Max', range.min, max, 'Upper destination value. Negative amount reverses the direction.')}`
    const sliders = html`${this.endpoint(range, 'min', 'Min')}${this.endpoint(range, 'max', 'Max')}`
    const shape = html`
      ${this.field(range, 'scale', 'Scale ×', 0, 100, 'Multiply source depth before clipping to the range. Fit depth calculates the scale and shows a rounded value.')}
      ${this.field(range, 'curve', 'Curve', 0.1, 5, 'Use 1 for a straight response, below 1 to open early, or above 1 to wait for peaks.')}`
    // Keep the SC limits and open disclosure mounted when the input switches
    // between the source and its follower. Other routes have no calibration.
    if (this.mic) return {
      tools: html`<div class="fields">${limits}</div>`,
      details: html`<details @toggle=${(e: Event) => { if (!(e.currentTarget as HTMLDetailsElement).open) this.learning = undefined }}>
        <summary>Range options</summary>
        ${sliders}
        ${this.sourceRange(range)}
        <div class="exact"><div class="fields">${shape}</div><slot></slot></div>${fit}
      </details>`,
    }
    return { tools: fit, details: html`
      ${sliders}
      <details><summary>Exact values, scale and curve</summary>
        <div class="exact"><div class="fields">${limits}${shape}</div><slot></slot></div>
      </details>
      <small>Trough to crest ·
        ${logarithmicDial(this.param) ? 'logarithmic' : 'negative amount reverses'}</small>` }
  }
}
customElements.define('route-range', RouteRangeEditor)
