import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { fieldRecordings, type FieldRegion } from '../sim/field-design'
import { ScenePart } from './scene-part'
import { emit } from './events'
import { recordingTrace, waveform } from './recording-trace'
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

/** The source clock is local to the display. Animated meters never
 * invalidate the editor, move the knob or change an in-progress edit. */
class FieldScreen extends ScenePart {
  static override properties = {
    sounding: { attribute: false },
    take: { type: Number }, region: { attribute: false }, readField: { attribute: false }, meterLevels: { attribute: false } }
  static override styles = styles
  declare sounding?: FieldRegion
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

  private hold(event: PointerEvent | KeyboardEvent, key: Handle | 'cut') {
    return key === 'cut'
      ? this.hands.begin(event, fields.start, this.region.start) && this.hands.begin(event, fields.end, this.region.end)
      : this.hands.begin(event, fields[key], this.region[key])
  }
  private slide(region: FieldRegion, delta: number) {
    const offset = clamp(delta, -region.start, 100 - region.end)
    const start = region.start + offset, end = region.end + offset
    this.hands.move(fields.start, start)
    this.hands.move(fields.end, end)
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
    this.hands.move(fields[key], value)
    if (value !== this.region[key]) emit(this, 'tune', { [fields[key]]: value })
  }
  private cancel() {
    const gesture = this.drag
    delete this.drag
    if (!gesture) return
    const { key, saved } = gesture
    if (key === 'cut') {
      this.slide(saved, 0)
      this.hands.end(fields.start)
      this.hands.end(fields.end)
    } else {
      this.adjust(key, saved[key])
      this.hands.end(fields[key])
    }
  }
  private key(event: KeyboardEvent, key: Handle) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const step = Number(['ArrowRight', 'ArrowUp'].includes(event.key)) -
      Number(['ArrowLeft', 'ArrowDown'].includes(event.key))
    const cut = step && event.shiftKey
    if ((step || event.key === 'Home' || event.key === 'End') && !this.hold(event, cut ? 'cut' : key)) return
    if (event.key === 'Escape' && this.drag) this.cancel()
    else if (cut) this.slide(this.region, step)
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
      if (!box.width || !box.height) return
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
      this.hold(e, key)
      this.drag = { id: e.pointerId, key, saved: this.region, box, shift }
      this.gestures.capture(e, () => { delete this.drag })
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
    const quad = take.channels === 4
    const credit = quad || ('mix' in take && take.mix) ? take.credit : `${take.credit} · ${index ? 'CC0' : 'Public domain'}`
    const sourceTip = `${take.note} ${credit}. The trace shows the source before the fader, swell and mixer.`
    const { start, end, attack, release } = this.region
    // Handles edit the written cut. The playhead follows the modulated loop.
    const live = this.sounding ?? this.region
    const position = loop ? live.start + (live.end - live.start) * loop.position / loop.duration : 0
    return html`<div class="deck">
      ${guard([loop, live.start, live.end], () => html`<field-transport .loop=${loop} .region=${live}></field-transport>`)}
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
          <strong><b>${loop.position.toFixed(1)}</b><small> / ${loop.duration.toFixed(1)} s</small></strong>
          <span>Loop</span>
        </div>` : !noise ? html`<div class="format">${quad ? 'Quad Opus' : index ? 'Stereo MP3' : 'Stereo WAV'}
          <span>${quad ? '48 kHz · 240k' : index ? '48 kHz · 224k' : '32 kHz · 16 bit'}</span></div>` : ''}
      </div>
      <div class="wave" role="group" aria-label="Loop and fade handles" aria-description=${editTip} data-tip=${editTip}
        @pointerdown=${this.edit} @pointermove=${this.edit} @pointerup=${this.edit} @pointercancel=${this.edit}
        @lostpointercapture=${(e: PointerEvent) => { if (e.pointerId === this.drag?.id) this.cancel() }}
        @focusout=${this.cancel}>
        ${loop ? guard([loop.peaks], () => waveform(loop.peaks)) :
          noise ? '' : guard([take.file], () => recordingTrace(take.file))}
        ${guard([start, end, attack, release], () => this.envelope())}
        ${loop ? html`<i style=${`transform:translateX(${position}%)`}></i>` : ''}
      </div>
      <div class="key"><span>Loop ${start}–${end}%</span><span>Fades ${attack}% · ${release}%</span></div>
    </section>`
  }
}
customElements.define('field-screen', FieldScreen)
