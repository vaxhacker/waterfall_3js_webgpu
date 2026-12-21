import { html, nothing, svg } from 'lit'
import { loopWave } from '../sim/infinity-cut'
import { infinity, loopIndex, loopRate, loopPosition, loops } from '../sim/infinity-design'
import { busAudible } from '../sim/mixer'
import { InstrumentPanel } from './instrument-panel'
import { fallsSticker, infinitySticker } from './infinity-stickers'
import { RotaryDrag } from './rotary'
import { VisibleMeter } from './visible-meter'
import styles from './styles/infinity.css'

const ticks = Array.from({ length: 33 }, (_, i) => {
  const length = i % 16 === 0 ? 10 : i % 4 === 0 ? 7 : 3
  return svg`<path d="M${15 * i} -12v${length}M${15 * i} 92v-${length}"/>`
})
const speeds = ['½×','1×','2×']
const labels = ['Half speed','Normal speed','Double speed']
const levelHelp = `${infinity.advice.audioInfinity} Drag up or right. Hold Shift for fine changes. Double-click to reset.`

class InfinityLooper extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { readTick: { attribute: false } }
  declare readTick?: () => number | undefined
  private readonly drag = new RotaryDrag()
  private cursor: HTMLElement | undefined

  private readonly meter = new VisibleMeter(this, 33, () => !!this.running && !!this.settings?.audioInfinity,
    () => this.move(), () => this.move(false))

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
      const at = loopPosition(position, s.audioSwing, s.audioInfinitySpeed)
      this.cursor.style.transform = `translateX(${(at * 100 / 32).toFixed(3)}%)`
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
    const speed = Math.round(s.audioInfinitySpeed)
    const level = s.audioInfinity
    const levelText = `${Math.round(level)}%`
    const status = this.status()
    return html`<article aria-label="Infinity break looper">
      <header>
        ${infinitySticker}<h2>Break Looper</h2>
        <span role="status" class="state" ?data-sync=${status==='Sync'}>${status}</span>
      </header>
      <div class="screen">
        <div class="readout">
          <b><i>0${selected+1}</i>${loops[selected]}</b>
          <span>${+(s.audioTempo*rate).toFixed(1)} BPM</span>
        </div>
        <div class="scope">
          <svg viewBox="0 -12 480 104" aria-hidden="true" preserveAspectRatio="none">
            <g stroke="#99a09f">${ticks}</g>
            <g stroke="#404548"><path d="M0 40H480M240 0V80"/></g>
            <path d=${loopWave(selected)} stroke="currentColor" stroke-width="1.08"/>
          </svg>
          <i class="cursor" hidden></i>
        </div>
      </div>
      <div class="pads" role="group" aria-label="Infinity loop" data-setting="audioInfinityLoop">
        ${loops.map((name,i)=>html`<button type="button" aria-label=${name} aria-pressed=${selected===i}
          aria-description=${infinity.advice.audioInfinityLoop} data-tip=${infinity.advice.audioInfinityLoop}
          @click=${()=>{if(selected!==i)this.tune({audioInfinityLoop:i})}}>
          <strong>0${i+1}</strong><span>${name}</span></button>`)}
      </div>
      <div class="level">
        <span>Level</span>
        <div class="knob" style=${`--turn:${level * 2.7 - 135}deg`}>
          <i></i><input type="range" min="0" max="100" step="1" aria-label="Infinity level"
            data-setting="audioInfinity" aria-description=${levelHelp} data-tip=${levelHelp}
            .value=${String(level)} aria-valuetext=${levelText}
            @pointerdown=${(e:PointerEvent)=>this.drag.start(e,level)}
            @pointermove=${(e:PointerEvent)=>this.drag.move(e)}
            @lostpointercapture=${()=>this.drag.end()}
            @dblclick=${()=>this.tune({audioInfinity:0})}
            @input=${(e:Event)=>this.tune({audioInfinity:(e.target as HTMLInputElement).valueAsNumber})}>
        </div>
        <precise-value param="audioInfinity" label="Infinity level"
          .value=${level} .text=${levelText}></precise-value>
      </div>
      <div class="speed" role="group" aria-label="Infinity speed" data-setting="audioInfinitySpeed">
        <span>Speed</span>
        ${speeds.map((text,i)=>html`<button type="button" aria-label=${labels[i]}
          aria-description=${infinity.advice.audioInfinitySpeed} data-tip=${infinity.advice.audioInfinitySpeed}
          aria-pressed=${speed===i}
          @click=${()=>{if(speed!==i)this.tune({audioInfinitySpeed:i})}}>${text}</button>`)}
      </div>
      <div class="speaker" aria-hidden="true">${fallsSticker}</div>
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
