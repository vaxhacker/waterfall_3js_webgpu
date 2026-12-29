import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing, svg, type PropertyValues } from 'lit'
import { arrive, silent } from '@waterfallsim/studio/scene/arrival'
import type { SettingHold } from '@waterfallsim/studio/scene/drivers'
import { loopWave } from '@waterfallsim/studio/scene/infinity-cut'
import { infinity, loopIndex, loopRate, loopStart, loopPosition, loops } from '@waterfallsim/studio/scene/infinity-design'
import { controlAvailable } from '@waterfallsim/studio/ui/concealed'
import { emit } from '@waterfallsim/studio/ui/events'
import { HeldValue } from '@waterfallsim/studio/ui/held-value'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { infinitySticker, raySticker } from '@waterfallsim/studio/ui/infinity-stickers'
import { monitorStatus } from '@waterfallsim/studio/ui/monitor-status'
import { DialGesture } from '@waterfallsim/studio/ui/dial-gesture'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import current from './infinity-current.webp'
import styles from './styles/infinity.css'

const ticks = Array.from({ length: 33 }, (_, i) => {
  const length = i % 16 === 0 ? 10 : i % 4 === 0 ? 7 : 3
  return svg`<path d="M${15 * i} -12v${length}M${15 * i} 92v-${length}"/>`
})
const speeds = ['½×','1×','2×']
const labels = ['Half speed','Normal speed','Double speed']
const routes = [
  ['audioInfinityLoop', 'Loop'], ['audioInfinitySpeed', 'Speed'], ['audioInfinityStart', 'Start'],
  ['audioInfinitySoften', 'Soften'], ['audioInfinity', 'Level'],
] as const
const startHelp = `${infinity.advice.audioInfinityStart} Drag the flag or tap the waveform. Use arrows for one slice. Double-click to reset.`
const ordinal = (index: number) => String(index + 1).padStart(2, '0')

class InfinityLooper extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { readTick: { attribute: false } }
  declare readTick?: () => number | undefined
  private readonly knobs = {
    audioInfinity: new DialGesture(this, this.gestures, () => 'audioInfinity'),
    audioInfinitySoften: new DialGesture(this, this.gestures, () => 'audioInfinitySoften'),
  }
  private readonly marker: HeldValue = new HeldValue(this, () =>
    emit<SettingHold>(this, 'hold-setting', { key: 'audioInfinityStart', hold: this.marker }))
  private cursor: HTMLElement | undefined

  private readonly meter = new VisibleMeter(this, 33, () => !!this.running && !!this.settings?.audioInfinity,
    () => this.move(), () => this.move(false))

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('scene')) {
      for (const dial of Object.values(this.knobs)) dial.end()
    }
  }

  protected override firstUpdated() {
    this.cursor = this.renderRoot.querySelector<HTMLElement>('.cursor') ?? undefined
  }

  protected override updated() {
    if (this.meter.shown) this.move()
  }

  private move(active = true) {
    if (!this.cursor) return
    const s = this.settings
    const position = active && this.running && s.audioInfinity ? this.readTick?.() : undefined
    this.cursor.hidden = position === undefined
    if (position !== undefined) {
      const at = loopPosition(position, s.audioSwing, s.audioInfinitySpeed, s.audioInfinityStart)
      this.cursor.style.transform = `translateX(${(at * 100 / 32).toFixed(3)}cqi)`
    }
  }

  // The last onset is 31/32 of the way across the waveform.
  // Preserve the grab point on the flag even when it hugs a screen edge.
  private scrub(event: PointerEvent, start: number) {
    if (event.button) return
    event.preventDefault()
    if (!event.isPrimary || event.ctrlKey) return
    const input = event.currentTarget as HTMLInputElement
    const { pointerId } = event, scene = this.scene
    const bounds = input.getBoundingClientRect()
    if (!bounds.width) return
    const flag = this.renderRoot.querySelector('.flag')?.getBoundingClientRect()
    const grip = flag && event.clientY <= flag.bottom && event.clientX >= flag.left && event.clientX <= flag.right
      ? event.clientX - bounds.left - start * bounds.width / 32 : 0
    const follow = (sample: PointerEvent) => {
      if (!this.marker.owns(sample.pointerId) || scene !== this.scene) return
      if (sample.type === 'pointerup' && !controlAvailable(input)) return
      const { left, width } = sample === event ? bounds : input.getBoundingClientRect()
      if (!width) return
      const x = sample.clientX - left
      const next = x <= 0 ? 0 : x >= width ? 31 : loopStart((x - grip) * 32 / width)
      if (next === this.marker.value) return
      input.valueAsNumber = next
      input.dispatchEvent(new Event('input'))
    }
    if (!this.marker.press(event, start, follow)) return
    const signal = this.marker.signal!
    this.gestures.capture(event, () => { if (this.marker.signal === signal) this.marker.end() })
    signal.addEventListener('abort', () => {
      if (input.hasPointerCapture(pointerId)) input.releasePointerCapture(pointerId)
    }, { once: true })
    input.addEventListener('pointermove', follow, { signal })
    // Chrome may also move the native thumb when a finger lands. The
    // flag's offset owns that move only for the accepted pointer's life.
    input.addEventListener('input', e => {
      if (!e.isTrusted) return
      e.stopImmediatePropagation()
      input.valueAsNumber = this.marker.value ?? start
    }, { capture: true, signal })
    input.focus({ preventScroll: true })
    follow(event)
  }

  private knob(key: 'audioInfinity' | 'audioInfinitySoften', label: string) {
    const drag = this.knobs[key]
    const value = drag.value ?? this.own[key]
    const text = `${Math.round(value)}%`
    const name = infinity.controls[key][0]
    const help = `${infinity.advice[key]} Drag up or right. Hold Shift for fine changes. Double-click to reset.`
    return html`<div class=${key === 'audioInfinity' ? 'dial level' : 'dial soften'}>
      <span>${label}</span>
      <div class="knob" style=${`--turn:${value * 2.7 - 135}deg`}>
        <i></i><input type="range" min="0" max="100" step="1" aria-label=${name}
          data-setting=${key} aria-description=${help} data-tip=${help}
          .value=${String(value)} aria-valuetext=${text}
          @pointerdown=${(e: PointerEvent) => drag.press(e, value, value)}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => drag.key(e, value))}
          @pointermove=${(e: PointerEvent) => drag.turn(e)}
          @lostpointercapture=${drag.end}
          @dblclick=${()=>this.tune({[key]:0})}
          @input=${(e:Event)=>{
            const next = (e.target as HTMLInputElement).valueAsNumber
            drag.move(next)
            this.tune({[key]:next})
          }}>
      </div>
      ${this.rangeReading(key, name, value, n => `${Math.round(n)}%`)}
    </div>`
  }

  protected override render() {
    const s = this.settings
    if (!s) return nothing
    const selected = loopIndex(s.audioInfinityLoop)
    const rate = loopRate(s.audioInfinitySpeed)
    const speed = Math.round(s.audioInfinitySpeed)
    const start = loopStart(this.marker.value ?? this.own.audioInfinityStart)
    const status = monitorStatus(s, this.running, 'Infinity', '∞', this.outputs) || (s.audioInfinity ? 'Sync' : 'Level 0')
    return html`<article aria-label="Infinity break looper">
      <header>
        ${infinitySticker}<h2>Break Looper</h2>
        ${raySticker}
        <span role="status" class="state" ?data-sync=${status==='Sync'}>${status}</span>
      </header>
      <div class="screen">
        <img class="tide" alt="" src=${current} width="740" height="362" draggable="false">
        <div class="readout">
          <b><i>${ordinal(selected)}</i>${loops[selected]}</b>
          <span>${+(s.audioTempo*rate).toFixed(1)} BPM</span>
        </div>
        <div class="scope" style=${`--start:${start * 100 / 32}%`}>
          <svg viewBox="0 -12 480 104" aria-hidden="true" preserveAspectRatio="none">
            <g stroke="#98a0c8">${ticks}</g>
            <g stroke="#404574"><path d="M0 40H480M240 0V80"/></g>
            <path d=${loopWave(selected)} stroke="currentColor" stroke-width="1.13"/>
          </svg>
          <i class="origin" aria-hidden="true"></i>
          <i class="cursor" hidden></i>
          <span class="flag" aria-hidden="true">Start ${ordinal(start)}</span>
          <input type="range" min="0" max="31" step="1" aria-label="Infinity start" data-setting="audioInfinityStart"
            .value=${String(start)} aria-valuetext=${`Slice ${ordinal(start)} of 32`} aria-description=${startHelp} data-tip=${startHelp}
            @input=${(e: Event) => {
              const next = (e.currentTarget as HTMLInputElement).valueAsNumber
              this.marker.move(next)
              this.tune({ audioInfinityStart: next })
            }}
            @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
              if (this.marker.key(e, start) && this.marker.signal) this.gestures.watchKey(this.marker.signal, this.marker.end)
            })}
            @pointerdown=${(e: PointerEvent) => this.scrub(e, start)}
            @dblclick=${() => this.tune({ audioInfinityStart: 0 })}>
        </div>
      </div>
      <div class="pads" role="group" aria-label="Infinity loop" data-setting="audioInfinityLoop">
        ${loops.map((name,i)=>html`<button type="button" aria-label=${name} aria-pressed=${selected===i}
          aria-description=${infinity.advice.audioInfinityLoop} data-tip=${infinity.advice.audioInfinityLoop}
          @click=${()=>{if(selected!==i||silent(this.own,'audioInfinity'))this.editOwn(arrive(this.own, 'audioInfinity', name, { audioInfinityLoop: i }, undefined, this.scene))}}>
          <strong>${ordinal(i)}</strong><span>${name}</span></button>`)}
      </div>
      <div class="speed" role="group" aria-label="Infinity speed" data-setting="audioInfinitySpeed">
        <span>Speed</span>
        ${speeds.map((text,i)=>html`<button type="button" aria-label=${labels[i]}
          aria-description=${infinity.advice.audioInfinitySpeed} data-tip=${infinity.advice.audioInfinitySpeed}
          aria-pressed=${speed===i}
          @click=${()=>{if(speed!==i)this.tune({audioInfinitySpeed:i})}}>${text}</button>`)}
      </div>
      ${this.knob('audioInfinitySoften', 'Soften')}
      ${this.knob('audioInfinity', 'Level')}
      <details>
        <summary aria-label="Infinity modulation and pins">Mod</summary>
        <div class="routes">${routes.map(([key, label]) => html`<div>${label}${this.routing(key, label)}</div>`)}</div>
      </details>
    </article>`
  }
}
customElements.define('infinity-looper', InfinityLooper)
