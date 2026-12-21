import { html, nothing, svg } from 'lit'
import { loopWave } from '../sim/infinity-cut'
import { infinity, loopIndex, loopRate, loopPosition, loops } from '../sim/infinity-design'
import { busAudible } from '../sim/mixer'
import { InstrumentPanel } from './instrument-panel'
import { RotaryDrag } from './rotary'
import { VisibleMeter } from './visible-meter'
import styles from './styles/infinity.css'

const mark = html`<svg class="logo" role="img" aria-label="∞" viewBox="0 0 120 56" fill="none">
  <path d="M60 28C40-2 8 1 8 28S40 58 60 28 112-2 112 28 80 58 60 28Z"
    stroke="currentColor" stroke-width="13"/>
  <path d="M45 43L64 17M52 47L70 23" stroke="#1a1b1b" stroke-width="2"/>
</svg>`
const ticks = Array.from({length:9},(_,i)=>svg`<path d="M${60*i} 0v${i%4?8:80}" />`)
const speeds = ['½×','1×','2×']
const labels = ['Half speed','Normal speed','Double speed']

class InfinityLooper extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { readTick: { attribute: false } }
  declare readTick?: () => number | undefined
  private readonly drag = new RotaryDrag()
  private cursor: HTMLElement | undefined

  constructor() {
    super()
    new VisibleMeter(this, 33, () => !!this.running && !!this.settings?.audioInfinity,
      () => this.move(), () => this.move(false))
  }

  protected override updated() {
    this.cursor = this.renderRoot.querySelector<HTMLElement>('.cursor') ?? undefined
    this.move()
  }

  private move(active = true) {
    if (!this.cursor) return
    const s = this.settings
    const position = active && this.running && s.audioInfinity ? this.readTick?.() : undefined
    this.cursor.hidden = position === undefined
    if (position !== undefined) {
      const at = loopPosition(position, s.audioSwing, s.audioInfinitySpeed)
      this.cursor.style.transform = 'translateX(' + (at*100/32).toFixed(3) + '%)'
    }
  }

  private status() {
    const s = this.settings
    if (!this.running) return 'Standby'
    if (!s.audioLevel) return 'Master 0'
    if (s.audioMixDrumsMute >= .5) return 'Drums muted'
    if (!busAudible(s,'Drums')) return 'Other solo'
    if (!s.audioInfinity) return 'Level 0'
    if (Math.max(s.audioTapeASolo,s.audioTapeBSolo) >= .5) return 'Return solo'
    if (s.audioMixDrumsDry <= -60) return 'Dry off'
    return 'Sync'
  }

  protected override render() {
    const s = this.settings
    if (!s) return nothing
    const selected = loopIndex(s.audioInfinityLoop)
    const rate = loopRate(s.audioInfinitySpeed)
    const level = s.audioInfinity
    const status = this.status()
    return html`<article aria-label="Infinity break looper">
      <header>
        ${mark}<h2>Break Looper</h2><span class="vents"></span>
        <span role="status" class="state" ?data-sync=${status==='Sync'}>${status}</span>
      </header>
      <div class="screen">
        <div class="readout"><b>0${selected+1}　${loops[selected]}</b><span>${+(s.audioTempo*rate).toFixed(1)} BPM</span></div>
        <div class="scope">
          <svg viewBox="0 0 480 80" aria-hidden="true" preserveAspectRatio="none">
            <g stroke="currentColor" opacity=".45">${ticks}<path d="M0 40H480" /></g>
            <path d=${loopWave(selected)} stroke="currentColor" stroke-width=".9"/>
          </svg>
          <i class="cursor" hidden></i>
        </div>
      </div>
      <div class="pads" role="group" aria-label="Infinity loop">
        ${loops.map((name,i)=>html`<button type="button" aria-label=${name} aria-pressed=${selected===i}
          aria-description=${infinity.advice.audioInfinityLoop} data-setting="audioInfinityLoop"
          @click=${()=>{if(selected!==i)this.tune({audioInfinityLoop:i})}}>
          <strong>0${i+1}</strong><span>${name}</span></button>`)}
      </div>
      <div class="level">
        <span>Level</span>
        <div class="knob" style=${'--turn:'+(level*2.7-135)+'deg'}>
          <i></i><input type="range" min="0" max="100" step="1" aria-label="Infinity level"
            data-setting="audioInfinity" aria-description=${infinity.advice.audioInfinity}
            .value=${String(level)} aria-valuetext=${Math.round(level)+'%'}
            @pointerdown=${(e:PointerEvent)=>this.drag.start(e,level)}
            @pointermove=${(e:PointerEvent)=>this.drag.move(e)}
            @lostpointercapture=${()=>this.drag.end()}
            @dblclick=${()=>this.tune({audioInfinity:0})}
            @input=${(e:Event)=>this.tune({audioInfinity:(e.target as HTMLInputElement).valueAsNumber})}>
        </div>
        <precise-value param="audioInfinity" label="Infinity level"
          .value=${level} .text=${Math.round(level)+'%'}></precise-value>
      </div>
      <div class="speed" role="group" aria-label="Infinity speed">
        ${speeds.map((text,i)=>html`<button type="button" aria-label=${labels[i]} data-setting="audioInfinitySpeed"
          aria-description=${infinity.advice.audioInfinitySpeed} aria-pressed=${Math.round(s.audioInfinitySpeed)===i}
          @click=${()=>this.tune({audioInfinitySpeed:i})}>${text}</button>`)}
      </div>
      <details>
        <summary aria-label="Infinity modulation and pins">Mod</summary>
        <div class="routes">
          <div>Loop${this.routing('audioInfinityLoop','Loop')}</div>
          <div>Speed${this.routing('audioInfinitySpeed','Speed')}</div>
          <div>Level${this.routing('audioInfinity','Level')}</div>
        </div>
      </details>
    </article>`
  }
}
customElements.define('infinity-looper', InfinityLooper)
