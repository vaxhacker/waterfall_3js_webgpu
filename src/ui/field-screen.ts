import { LitElement, html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { fieldRecordings, type FieldRegion } from '../sim/field-design'
import { emit } from './fields'
import previews from './field-previews.json'
import type { FieldReader } from '../sim/field-monitor'
import type { MeterReader } from '../sim/mixer'
import { VisibleMeter } from './visible-meter'
import './stereo-meter'
import styles from './styles/field-screen.css'

const editTip = 'Drag the lower corners to trim the recording. Drag the two upper handles inward to fade each loop. Open Loop & fades for exact values.'
const dryTip = 'Recording strip after inserts, pan and dry gain. The number holds the loudest peak in either ear. Sends and Master are separate.'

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
  private readonly meter = new VisibleMeter(this, 50, () => !!this.readField)

  private drag?: {
    id: number
    key: keyof FieldRegion
    saved: FieldRegion
    box: DOMRect
    shift: number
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
      const fade = e.clientY - box.top < box.height / 2
      const key = fade ? (left ? 'attack' : 'release') : (left ? 'start' : 'end')
      const at = fade ? (left ? start + attack * (end-start) / 100 : end - release * (end-start) / 100) :
        (left ? start : end)
      const shift = (e.target as Element).classList.contains('handle') ? x - at : 0
      this.drag = { id: e.pointerId, key, saved: this.region, box, shift }
      target.setPointerCapture(e.pointerId)
    }
    if (e.pointerId !== this.drag?.id) return
    const { box, key, saved, shift } = this.drag
    const { start, end } = saved
    const x = 100 * (e.clientX - box.left) / box.width - shift
    const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)))
    const value = e.type === 'pointercancel' ? saved[key] :
      key === 'start' ? clamp(x, 0, end - 1) : key === 'end' ? clamp(x, start + 1, 100) :
        clamp(100 * (key === 'attack' ? x - start : end - x) / (end - start), 0, 50)
    if (value !== this.region[key]) {
      const fields = { start: 'audioFieldIn', end: 'audioFieldOut', attack: 'audioFieldAttack', release: 'audioFieldRelease' }
      emit(this, 'tune', { [fields[key]]: value })
    }
    if (e.type === 'pointerup' || e.type === 'pointercancel') delete this.drag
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
    <span aria-hidden="true" class="handle attack" style=${`left:${top}%`}></span>
    <span aria-hidden="true" class="handle release" style=${`right:${100-bottom}%`}></span>
    <span aria-hidden="true" class="handle start" style=${`left:${start}%`}></span>
    <span aria-hidden="true" class="handle end" style=${`right:${100-end}%`}></span>`
  }

  protected override render() {
    const reading = this.meter.shown ? this.readField?.() : undefined
    const loop = reading?.state === 'loop' ? reading : undefined
    const loading = reading?.state === 'loading'
    const noise = reading?.state === 'fallback'
    const index = loop?.take ?? this.take
    const take = fieldRecordings[index] ?? fieldRecordings[0]
    const sourceTip = `${take.note} ${take.credit} · ${index ? 'CC0' : 'Public domain'}. The trace shows the source before the fader, swell and mixer.`
    const { start, end, attack, release } = this.region
    const position = loop ? start + (end - start) * loop.position / loop.duration : 0
    return html`<section>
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
        @lostpointercapture=${() => { delete this.drag }}>
        ${loop ? guard([loop.peaks], () => waveform(loop.peaks)) :
          noise ? '' : guard([take.file], () => preview(take.file))}
        ${guard([start, end, attack, release], () => this.envelope())}
        ${loop ? html`<i style=${`transform:translateX(${position}%)`}></i>` : ''}
      </div>
      <div class="peaks" role="group" aria-label="Dry peaks" aria-description=${dryTip} data-tip=${dryTip}>
        <div class="legend">Dry peaks</div>
        <div class="ears" aria-hidden="true"><span>L</span><span>R</span></div>
        <stereo-meter graduated bus="Field" label="Recording dry" .reader=${this.meterLevels}></stereo-meter>
      </div>
    </section>`
  }
}
customElements.define('field-screen', FieldScreen)
