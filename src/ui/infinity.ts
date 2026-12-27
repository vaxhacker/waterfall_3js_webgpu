import { html, nothing, svg, type PropertyValues } from 'lit'
import { arrive, silent } from '../sim/arrival'
import { loopWave } from '../sim/infinity-cut'
import { infinity, loopIndex, loopRate, loopStart, loopPosition, loops } from '../sim/infinity-design'
import { HeldSettings } from './held-value'
import { InstrumentPanel } from './instrument-panel'
import { infinitySticker, raySticker } from './infinity-stickers'
import { monitorStatus } from './monitor-status'
import { MixerDial } from './mixer-dial'
import { VisibleMeter } from './visible-meter'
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
    audioInfinity: new MixerDial(this, this.gestures, () => 'audioInfinity'),
    audioInfinitySoften: new MixerDial(this, this.gestures, () => 'audioInfinitySoften'),
  }
  private readonly held = new HeldSettings(this, this.gestures)
  private cursor: HTMLElement | undefined
  /** How far beside the flag's own place a drag took it. */
  private grip: number | undefined

  private readonly meter = new VisibleMeter(this, 33, () => !!this.running && !!this.settings?.audioInfinity,
    () => this.move(), () => this.move(false))

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('scene')) {
      this.grip = undefined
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
  private scrub(event: PointerEvent) {
    const input = event.currentTarget as HTMLInputElement
    const pressed = event.type === 'pointerdown'
    if (!event.isPrimary || (pressed ? event.button !== 0 : this.grip === undefined || !input.hasPointerCapture(event.pointerId))) return
    const bounds = input.getBoundingClientRect()
    const x = event.clientX - bounds.left
    if (pressed) {
      event.preventDefault()
      input.focus({ preventScroll: true })
      input.setPointerCapture(event.pointerId)
      const flag = this.renderRoot.querySelector('.flag')?.getBoundingClientRect()
      this.grip = flag && event.clientY <= flag.bottom && event.clientX >= flag.left && event.clientX <= flag.right
        ? x - input.valueAsNumber * bounds.width / 32 : 0
    }
    const next = x <= 0 ? 0 : x >= bounds.width ? 31 : loopStart((x - (this.grip ?? 0)) * 32 / bounds.width)
    if (next !== input.valueAsNumber) {
      input.valueAsNumber = next
      input.dispatchEvent(new Event('input'))
    }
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
          @keydown=${(e: KeyboardEvent) => drag.key(e, value)}
          @pointermove=${(e: PointerEvent) => drag.turn(e)}
          @lostpointercapture=${drag.end} @blur=${drag.end}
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
    const start = loopStart(this.held.value('audioInfinityStart', this.own.audioInfinityStart))
    const status = monitorStatus(s, this.running, 'Infinity', '∞') || (s.audioInfinity ? 'Sync' : 'Level 0')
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
              const input = e.target as HTMLInputElement
              // Chrome also moves a native range to wherever a finger lands.
              if (e.isTrusted && this.grip !== undefined) input.valueAsNumber = start
              else {
                this.held.move('audioInfinityStart', input.valueAsNumber)
                this.tune({ audioInfinityStart: input.valueAsNumber })
              }
            }}
            @keydown=${(e: KeyboardEvent) => this.held.key(e, 'audioInfinityStart', start)}
            @pointerdown=${(e: PointerEvent) => { this.held.press(e, 'audioInfinityStart', start); this.scrub(e) }} @pointermove=${this.scrub} @lostpointercapture=${() => { this.grip = undefined }}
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
