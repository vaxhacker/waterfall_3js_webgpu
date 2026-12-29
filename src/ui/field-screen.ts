import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { fieldRecordings, type FieldRegion } from '@waterfallsim/studio/scene/field-design'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { emit } from '@waterfallsim/studio/ui/events'
import { recordingTrace, waveform } from '@waterfallsim/studio/ui/recording-trace'
import type { FieldReader, FieldReading } from '@waterfallsim/studio/scene/field-monitor'
import type { MeterReader } from '@waterfallsim/studio/scene/mixer'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/field-transport'
import '@waterfallsim/studio/ui/field-peaks'
import styles from './styles/field-screen.css'

const editTip = 'Drag lower handles to trim, upper handles to fade. Drag the middle to move the cut. Arrow keys adjust one percent, Shift moves the cut. Escape cancels a drag.'
const fields = { start: 'audioFieldIn', end: 'audioFieldOut', attack: 'audioFieldAttack', release: 'audioFieldRelease' } as const
const labels = { start: 'Loop in', end: 'Loop out', attack: 'Fade in', release: 'Fade out' }
type Handle = keyof FieldRegion
type Patch = Partial<Record<typeof fields[Handle], number>>
const handles = Object.keys(fields) as Handle[]
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)))

/** The source clock is local to the display. Animated meters never
 * invalidate the editor, move the knob or change an in-progress edit. */
class FieldScreen extends ScenePart {
  static override properties = {
    sounding: { attribute: false }, liveTake: { type: Number },
    take: { type: Number }, region: { attribute: false }, readField: { attribute: false }, meterLevels: { attribute: false } }
  static override styles = styles
  declare sounding?: FieldRegion
  // A live change moves the trace. Only a different saved take ends the edit.
  declare liveTake?: number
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
    axes: Partial<Record<Handle, GestureAxis>>
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('take')) {
      this.gestures.retire()
      for (const field of Object.values(fields)) this.hands.end(field)
    }
  }

  private bounds(key: Handle) {
    return key === 'start' ? [0, this.region.end - 1] as const
      : key === 'end' ? [this.region.start + 1, 100] as const : [0, 50] as const
  }
  private apply(event: PointerEvent | KeyboardEvent, positions: Partial<FieldRegion>) {
    const patch: Patch = {}
    for (const key of handles) {
      let value = positions[key]
      if (value === undefined) continue
      const now = this.region[key]
      if (this.drag) {
        this.drag.axes[key] ??= new GestureAxis(this.drag.saved[key])
        const axis = this.drag.axes[key]
        value = axis.move(value, now)
      }
      if (value === now) continue
      if (!this.hands.begin(event, fields[key], now)) return
      patch[fields[key]] = value
    }
    for (const key of handles) {
      const value = patch[fields[key]]
      if (value !== undefined) this.hands.move(fields[key], value)
    }
    if (Object.keys(patch).length) emit(this, 'tune', patch)
  }
  private slide(event: PointerEvent | KeyboardEvent, region: FieldRegion, delta: number) {
    const offset = clamp(delta, -region.start, 100 - region.end)
    this.apply(event, { start: region.start + offset, end: region.end + offset })
  }
  private adjust(event: PointerEvent | KeyboardEvent, key: Handle, amount: number) {
    const [lo, hi] = this.bounds(key)
    this.apply(event, { [key]: clamp(amount, lo, hi) })
  }
  private finish(cancel = false) {
    const gesture = this.drag
    if (!gesture) return
    delete this.drag
    const patch: Patch = {}
    for (const key of handles) {
      const axis = gesture.axes[key]
      if (!axis) continue
      this.hands.end(fields[key])
      const now = this.region[key], value = axis.cancel(now)
      if (cancel && value !== now) patch[fields[key]] = value
    }
    // A newer trim can leave only one edge to restore. Never move that
    // newer edge, or cross it with the old one.
    if ((patch.audioFieldIn ?? this.region.start) >= (patch.audioFieldOut ?? this.region.end)) return
    if (Object.keys(patch).length) emit(this, 'tune', patch)
  }
  private cancel() { this.finish(true) }
  private key(event: KeyboardEvent, key: Handle) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const step = Number(['ArrowRight', 'ArrowUp'].includes(event.key)) -
      Number(['ArrowLeft', 'ArrowDown'].includes(event.key))
    const cut = step && event.shiftKey
    if (!step && event.key !== 'Home' && event.key !== 'End' && !(event.key === 'Escape' && this.drag)) return
    event.stopPropagation()
    event.preventDefault()
    if (this.drag) {
      if (event.key === 'Escape') this.cancel()
    } else if (cut) this.slide(event, this.region, step)
    else this.adjust(event, key, step ? this.region[key] + step : event.key === 'Home' ? 0 : 100)
  }

  private edit(e: PointerEvent) {
    const target = e.currentTarget as HTMLElement
    if (e.type === 'pointerdown') {
      if (e.button || e.ctrlKey || !e.isPrimary || this.drag) return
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
      this.drag = { id: e.pointerId, key, saved: this.region, box, shift, axes: {} }
      const drag = this.drag
      this.gestures.capture(e, () => { if (this.drag === drag) this.finish() })
    }
    if (e.pointerId !== this.drag?.id) return
    if (e.type === 'pointercancel') return this.cancel()
    const { box, key, saved, shift } = this.drag
    const { start, end } = saved
    const x = 100 * (e.clientX - box.left) / box.width - shift
    if (key === 'cut') this.slide(e, saved, x)
    else this.adjust(e, key, key === 'start' || key === 'end' ? x :
      100 * (key === 'attack' ? x - start : end - x) / (end - start))
    if (e.type === 'pointerup') this.finish()
  }

  private handle(key: Handle, position: number, mid: number) {
    const [min, max] = this.bounds(key)
    const value = this.region[key]
    return html`<span class=${`handle ${key}`} tabindex="0" role="slider" data-handle=${key}
      style=${`--edge:${position}%;--mid:${mid}%`} aria-label=${`Waveform · ${labels[key]}`}
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${value} aria-valuetext=${`${value}%`}
      aria-description=${editTip} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.key(e, key))}></span>`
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
    this.finish()
    super.disconnectedCallback()
  }

  protected override render() {
    const reading = this.readField && this.meter.shown ? this.reading : undefined
    const loop = reading?.state === 'loop' ? reading : undefined
    const loading = reading?.state === 'loading'
    const noise = reading?.state === 'fallback'
    const index = loop?.take ?? this.liveTake ?? this.take
    const take = fieldRecordings[index] ?? fieldRecordings[0]
    const quad = take.channels === 4
    const mixed = 'mix' in take && take.mix
    const license = 'license' in take && take.license ? take.license
      : quad || mixed ? '' : index ? 'CC0' : 'Public domain'
    const credit = license ? `${take.credit} · ${license}` : take.credit
    const sourceTip = `${take.note} ${credit}. The trace shows the source before the fader, swell and mixer.`
    const { start, end, attack, release } = this.region
    // Handles edit the written cut. The playhead follows the modulated loop.
    const live = this.sounding ?? this.region
    const position = loop ? live.start + (live.end - live.start) * loop.position / loop.duration : 0
    return html`<div class="deck">
      ${guard([loop, live.start, live.end], () => html`<field-transport .loop=${loop} .region=${live}></field-transport>`)}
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
            <span>${quad ? '48 kHz · 240k' : mixed ? '32 kHz · 224k' : index ? '48 kHz · 224k' : '32 kHz · 16 bit'}</span></div>` : ''}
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
      </section>
      <aside>
        <field-peaks .reader=${this.meterLevels}></field-peaks>
        <slot name="gain"></slot>
      </aside>
    </div>`
  }
}
customElements.define('field-screen', FieldScreen)
