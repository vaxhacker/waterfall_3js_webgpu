import { LitElement, html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { fieldRecordings, type FieldRegion } from '../sim/field-design'
import { emit } from './fields'
import previews from './field-previews.json'
import type { FieldReader, FieldReading } from '../sim/field-monitor'
import type { MeterReader } from '../sim/mixer'
import { VisibleMeter } from './visible-meter'
import './field-transport'
import './field-peaks'
import styles from './styles/field-screen.css'

const editTip = 'Drag lower handles to trim, upper handles to fade. Drag the middle to move the cut. Arrow keys adjust one percent, Shift moves the cut. Escape cancels a drag.'
const fields = { start: 'audioFieldIn', end: 'audioFieldOut', attack: 'audioFieldAttack', release: 'audioFieldRelease' } as const
const labels = { start: 'Loop in', end: 'Loop out', attack: 'Fade in', release: 'Fade out' }
type Handle = keyof FieldRegion
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)))

function preview(file: string) {
  const bins = atob(previews[file as keyof typeof previews])
  const peaks = new Float32Array(bins.length * 2)
  for (let i = 0; i < bins.length; i++) {
    const value = bins.charCodeAt(i) / 255
    peaks[2*i] = -value
    peaks[2*i+1] = value
  }
  return waveform(peaks, 'preview')
}

function waveform(peaks: Float32Array, style = 'trace') {
  const width = peaks.length / 2
  const y = (i: number) => Math.round(50 - 50 * (peaks[i] ?? 0))
  let path = 'M0 50'
  for (let i = 0; i < width; i++) path += `L${i} ${y(i * 2 + 1)}`
  for (let i = width - 1; i >= 0; i--) path += `L${i} ${y(i * 2)}`
  return html`<svg class=${style} viewBox=${`0 0 ${width} 100`} preserveAspectRatio="none" aria-hidden="true">
    <path fill="currentColor" d=${`${path}Z`}/>
  </svg>`
}

/** The source clock is local to the display. Animated meters never
 * invalidate the editor, move the knob or change an in-progress edit. */
class FieldScreen extends LitElement {
  static override properties = {
    take: { type: Number }, region: { attribute: false }, readField: { attribute: false }, meterLevels: { attribute: false } }
  static override styles = styles
  declare take: number
  declare region: FieldRegion
  declare readField?: FieldReader
  declare meterLevels?: MeterReader
  private reading: FieldReading | undefined
  private readonly meter = new VisibleMeter(this, 50, () => !!this.readField, () => {
    this.reading = this.readField?.()
    this.requestUpdate()
  }, () => { this.reading = undefined })

  private drag?: {
    id: number
    key: Handle | 'cut'
    saved: FieldRegion
    box: DOMRect
    shift: number
  }

  private slide(region: FieldRegion, delta: number) {
    const offset = clamp(delta, -region.start, 100 - region.end)
    const start = region.start + offset, end = region.end + offset
    if (start !== this.region.start || end !== this.region.end)
      emit(this, 'tune', { audioFieldIn: start, audioFieldOut: end })
  }

  private bounds(key: Handle) {
    return key === 'start' ? [0, this.region.end - 1] as const
      : key === 'end' ? [this.region.start + 1, 100] as const : [0, 50] as const
  }
  private adjust(key: Handle, amount: number) {
    const [lo, hi] = this.bounds(key)
    const value = clamp(amount, lo, hi)
    if (value !== this.region[key]) emit(this, 'tune', { [fields[key]]: value })
  }
  private cancel() {
    const gesture = this.drag
    delete this.drag
    if (!gesture) return
    const { key, saved } = gesture
    if (key === 'cut') this.slide(saved, 0)
    else this.adjust(key, saved[key])
  }
  private key(event: KeyboardEvent, key: Handle) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const step = Number(['ArrowRight', 'ArrowUp'].includes(event.key)) -
      Number(['ArrowLeft', 'ArrowDown'].includes(event.key))
    if (event.key === 'Escape' && this.drag) this.cancel()
    else if (step && event.shiftKey) this.slide(this.region, step)
    else if (step) this.adjust(key, this.region[key] + step)
    else if (event.key === 'Home') this.adjust(key, 0)
    else if (event.key === 'End') this.adjust(key, 100)
    else return
    event.stopPropagation()
    event.preventDefault()
  }

  private edit(e: PointerEvent) {
    const target = e.currentTarget as HTMLElement
    if (e.type === 'pointerdown') {
      if (e.button || !e.isPrimary || this.drag) return
      const box = target.getBoundingClientRect()
      if (!box.width) return
      const { start, end, attack, release } = this.region
      const x = (e.clientX - box.left) / box.width * 100
      const left = x < (start + end) / 2
      const y = (e.clientY - box.top) / box.height
      const direct = (e.target as HTMLElement).dataset.handle as Handle | undefined
      const shiftCut = x >= start && x <= end && y > .36 && y < .64 && end - start < 100
      const key = direct ?? (shiftCut ? 'cut' : y < .5 ? (left ? 'attack' : 'release') : (left ? 'start' : 'end'))
      const at = { attack: start + attack * (end-start) / 100, release: end - release * (end-start) / 100, start, end }
      const shift = key === 'cut' ? x : direct ? x - at[key] : 0
      e.preventDefault()
      const handle = key === 'cut' ? 'start' : key
      target.querySelector<HTMLElement>(`.${handle}`)?.focus({ preventScroll: true })
      this.drag = { id: e.pointerId, key, saved: this.region, box, shift }
      target.setPointerCapture(e.pointerId)
    }
    if (e.pointerId !== this.drag?.id) return
    if (e.type === 'pointercancel') return this.cancel()
    const { box, key, saved, shift } = this.drag
    const { start, end } = saved
    const x = 100 * (e.clientX - box.left) / box.width - shift
    if (key === 'cut') this.slide(saved, x)
    else this.adjust(key, key === 'start' || key === 'end' ? x :
      100 * (key === 'attack' ? x - start : end - x) / (end - start))
    if (e.type === 'pointerup') delete this.drag
  }

  private handle(key: Handle, position: number, mid: number) {
    const [min, max] = this.bounds(key)
    const value = this.region[key]
    return html`<span class=${`handle ${key}`} tabindex="0" role="slider" data-handle=${key}
      style=${`--edge:${position}%;--mid:${mid}%`} aria-label=${`Waveform · ${labels[key]}`}
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${value} aria-valuetext=${`${value}%`}
      aria-description=${editTip} @keydown=${(e: KeyboardEvent) => this.key(e, key)}></span>`
  }

  private envelope() {
    const { start, end, attack, release } = this.region
    const top = start + (end - start) * attack / 100
    const bottom = end - (end - start) * release / 100
    return html`<svg class="window" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path fill="#001119c9" d=${`M0 0H${start}V100H0Z M${end} 0H100V100H${end}Z`}/>
      <path vector-effect="non-scaling-stroke" stroke="currentColor" stroke-width="1.4" fill="#ffb5630a"
        d=${`M${start} 92 C${(start+top)/2} 92 ${(start+top)/2} 9 ${top} 9 H${bottom} C${(bottom+end)/2} 9 ${(bottom+end)/2} 92 ${end} 92`}/>
    </svg>
    ${end - start < 100 ? html`<span class="move" style=${`left:${start}%;right:${100-end}%`}></span>` : ''}
    ${this.handle('start', start, (start + end) / 2)}${this.handle('end', end, (start + end) / 2)}
    ${this.handle('attack', top, (top + bottom) / 2)}${this.handle('release', bottom, (top + bottom) / 2)}`
  }

  override disconnectedCallback() {
    delete this.drag
    super.disconnectedCallback()
  }

  protected override render() {
    const reading = this.readField && this.meter.shown ? this.reading : undefined
    const loop = reading?.state === 'loop' ? reading : undefined
    const loading = reading?.state === 'loading'
    const noise = reading?.state === 'fallback'
    const index = loop?.take ?? this.take
    const take = fieldRecordings[index] ?? fieldRecordings[0]
    const sourceTip = `${take.note} ${take.credit} · ${index ? 'CC0' : 'Public domain'}. The trace shows the source before the fader, swell and mixer.`
    const { start, end, attack, release } = this.region
    const position = loop ? start + (end - start) * loop.position / loop.duration : 0
    return html`<div class="deck">
      ${guard([loop, start, end], () => html`<field-transport .loop=${loop} .region=${this.region}></field-transport>`)}
      <aside>
        <field-peaks .reader=${this.meterLevels}></field-peaks>
        <slot name="gain"></slot>
      </aside>
    </div>
    <section>
      <slot name="pick"></slot>
      <div class="source" role="group" aria-label="Water loop" aria-description=${sourceTip} data-tip=${sourceTip}>
        <div>
          <strong>${noise ? 'Filtered noise' : take.name}</strong>
          <span>${loading ? 'Loading recording' : noise ? 'Recording unavailable' : loop?.unavailable ? 'Take unavailable' : take.credit}</span>
        </div>
        ${loop ? html`<div class="position">
          <strong>${loop.position.toFixed(1)}<small> / ${loop.duration.toFixed(1)} s</small></strong>
          <span>Loop</span>
        </div>` : !noise ? html`<div class="format">Stereo ${index ? 'MP3' : 'WAV'}<span>${index ? '48 kHz · 224k' : '32 kHz · 16 bit'}</span></div>` : ''}
      </div>
      <div class="wave" role="group" aria-label="Loop and fade handles" aria-description=${editTip} data-tip=${editTip}
        @pointerdown=${this.edit} @pointermove=${this.edit} @pointerup=${this.edit} @pointercancel=${this.edit}
        @lostpointercapture=${(e: PointerEvent) => { if (e.pointerId === this.drag?.id) this.cancel() }}
        @focusout=${this.cancel}>
        ${loop ? guard([loop.peaks], () => waveform(loop.peaks)) :
          noise ? '' : guard([take.file], () => preview(take.file))}
        ${guard([start, end, attack, release], () => this.envelope())}
        ${loop ? html`<i style=${`transform:translateX(${position}%)`}></i>` : ''}
      </div>
      <div class="key"><span>Loop ${start}–${end}%</span><span>Fades ${attack}% · ${release}%</span></div>
    </section>`
  }
}
customElements.define('field-screen', FieldScreen)
