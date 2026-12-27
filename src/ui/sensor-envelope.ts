import { html, nothing, svg, type PropertyValues } from 'lit'
import { envelopeLevel, envelopeTimes } from '../sim/modulation'
import { channels, controls, type Channel, type Settings } from '../sim/settings'
import { emit } from './events'
import { arrowStep, oneWay, PressDrag, snap } from './press-drag'
import { ScenePart } from './scene-part'
import { VisibleMeter } from './visible-meter'
import panel from './styles/route-panel.css'
import styles from './styles/sensor-envelope.css'

const stages = ['attack','decay','sustain','hold','release'] as const
type Stage = typeof stages[number]
const names = { attack:'Attack', decay:'Decay', sustain:'Sustain', hold:'Hold', release:'Release' }
const seconds = (value: number) => value < 1 ? `${Math.round(value*1000)}ms` : `${Number(value.toFixed(2))}s`
const keyFor = (stage: Stage, id: Channel) => `${stage}${id}` as const

// Keep the same time scale for every point. The empty space after release
// leaves a handle to pull, even at the end of a long cycle.
function shape(s: Settings, id: Channel, time: number, scale?: number) {
  const { attack, decay, sustain, release, duration, position } = envelopeTimes(s,id,time)
  const span = Math.max(duration,scale ?? duration*1.12)
  const x = (t: number) => 100*t/span
  const nodes = [
    ['attack',x(attack),0], ['decay',x(attack+decay),100-100*sustain],
    ['hold',x(duration-release),100-100*sustain], ['release',x(duration),100],
  ] as const
  const segments = nodes.map(([,a,b]) => `L${a} ${b}`).join(' ')
  const line = `M0 100 ${segments}`
  const phase = position < attack ? 'Attack' : position < attack+decay ? 'Decay'
    : position < duration-release ? 'Sustain' : position < duration ? 'Release' : 'Idle'
  return { nodes, line, span, duration, phase, x:x(position), level:envelopeLevel(s,id,time) }
}

export function envelopeIcon(s: Settings, id: Channel) {
  const { line } = shape(s,id,0)
  return svg`<svg viewBox="-3 -8 106 116" preserveAspectRatio="none" aria-hidden="true">
    <path d=${line} stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"
      fill="currentColor" fill-opacity=".16" stroke-linejoin="round"/>
  </svg>`
}

/** Direct SC output, sharing A–D timing with the oscillator rack. Only
 * the marker advances on the signal clock. Edits use the written values. */
class SensorEnvelope extends ScenePart {
  static override properties = { base:{attribute:false}, channel:{}, clock:{attribute:false} }
  static override styles = [panel,styles]
  declare base: Settings
  declare channel: Channel
  declare clock?: () => number
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly drag = new PressDrag()
  private scale?: number
  private time = 0
  private refresh = () => this.requestUpdate()

  constructor() {
    super()
    new VisibleMeter(this,33,() => !!this.clock && !this.motion.matches,() => {
      if (this.clock?.() !== this.time) this.requestUpdate()
    })
  }
  override connectedCallback() {
    super.connectedCallback()
    this.motion.addEventListener('change',this.refresh)
  }
  override disconnectedCallback() {
    this.motion.removeEventListener('change',this.refresh)
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    // On short screens the mapped row and its controls exceed the list height.
    if (this.hasAttribute('inline')) this.scrollIntoView({block:'nearest'})
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('channel')) {
      this.gestures.retire()
      this.hands.endAll()
    }
  }
  private edit(event: PointerEvent | KeyboardEvent, changes: Partial<Record<Stage,number>>) {
    const patch: Partial<Settings> = {}
    for (const stage of stages) {
      const value = changes[stage]
      if (value === undefined) continue
      const key = keyFor(stage,this.channel)
      const [,min,max,step] = controls[key]
      const next = snap(value,min,max,step)
      if (next === this.base[key] || !this.hands.begin(event,key,this.base[key])) continue
      this.hands.move(key,next)
      patch[key] = next
    }
    if (Object.keys(patch).length) emit(this,'tune',patch)
  }
  private start(event: PointerEvent, stage: Stage, point: boolean) {
    if (this.drag.active || !event.isPrimary || event.button || event.ctrlKey) return
    const { base:s, channel:id } = this
    const key = keyFor(stage,id)
    const plot = this.renderRoot.querySelector('.plot')?.getBoundingClientRect()
    if (!plot?.width || !plot.height) return
    const { width,height } = plot
    const span = shape(s,id,this.time).span
    const sustain = s[`sustain${id}`]
    const travel = oneWay()
    const step = controls[key][3]
    const finish = () => {
      delete this.scale
      this.hands.endAll()
      this.requestUpdate()
    }
    this.drag.start(event,{
      axis:point && (stage === 'attack' || stage === 'release') ? 'x' : undefined,
      begin:() => { this.scale = span },
      move:(across,down,move) => {
        const adjustment = point ? across*span/width : travel(across,down)*step
        const changes: Partial<Record<Stage,number>> = { [stage]:s[key]+adjustment }
        if (point && (stage === 'decay' || stage === 'hold')) changes.sustain = sustain-100*down/height
        this.edit(move,changes)
      },
      end:finish,
    })
    this.gestures.watch(event,() => this.drag.drop())
  }
  private key(event: KeyboardEvent, stage: Stage) {
    const key = keyFor(stage,this.channel)
    const [,min,max,step] = controls[key]
    const arrows = arrowStep(event)
    const value = arrows ? this.base[key]+step*(arrows[0]+arrows[1])
      : event.key === 'Home' ? min : event.key === 'End' ? max : undefined
    if (value === undefined) return
    event.preventDefault()
    event.stopPropagation()
    this.edit(event,{[stage]:value})
  }
  private retrigger() {
    const clock = this.base.lfoClock
    const triggers = clock.triggers.slice()
    triggers[channels.indexOf(this.channel)] = this.clock?.() ?? clock.time
    emit(this,'tune',{ lfoClock:{ ...clock,triggers } })
  }
  protected override render() {
    const { base:s,channel:id } = this
    this.time = this.clock?.() ?? s.lfoClock.time
    const { nodes,line,duration,phase,x,level } = shape(s,id,this.time,this.scale)
    const loop = `loop${id}` as const
    const status = this.motion.matches ? (s[loop] ? 'Loop' : 'One shot') : `${phase} · ${Math.round(level*100)}%`
    return html`<div class="display" @pointermove=${this.drag.move} @pointerup=${this.drag.end}
      @pointercancel=${this.drag.cancel} @lostpointercapture=${this.drag.cancel}>
      <div class="screen">
        <header><b>ADSR ${id}</b><span>${status}</span><strong>${duration.toFixed(2)} s</strong></header>
        <div class="plot">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label=${`ADSR ${id} output`}
            aria-description=${stages.map(stage => `${names[stage]} ${s[keyFor(stage,id)]}${stage==='sustain'?'%':'s'}`).join(', ')}>
            <defs><linearGradient id="wash" x2="0" y2="1">
              <stop stop-color="currentColor" stop-opacity=".4"/><stop offset="1" stop-color="currentColor" stop-opacity=".04"/>
            </linearGradient></defs>
            <path class="area" d=${`${line} Z`}/>
            ${nodes.map(([,x]) => svg`<path class="guide" d=${`M${x} 0V100`}/>`)}
            <path class="curve" d=${line}/>
          </svg>
          ${this.motion.matches ? nothing : html`<i class="playhead" style=${`left:${x}%`}><i style=${`top:${100-level*100}%`}></i>`}
          ${nodes.map(([stage,a,b]) => html`<span class="node" data-node=${stage} aria-hidden="true"
            style=${`left:${a}%;top:${b}%`} @touchstart=${(e:TouchEvent) => e.preventDefault()}
            @pointerdown=${(e:PointerEvent) => this.start(e,stage,true)}></span>`)}
        </div>
      </div>
      <div class="values">${stages.map(stage => {
        const key = keyFor(stage,id), [,min,max] = controls[key]
        const value = s[key], text = stage === 'sustain' ? `${value}%` : seconds(value)
        return html`<button role="slider" type="button" aria-label=${names[stage]} aria-valuenow=${value}
          aria-valuemin=${min} aria-valuemax=${max} aria-valuetext=${text} data-stage=${stage}
          @touchstart=${(e:TouchEvent) => e.preventDefault()}
          @keydown=${(e:KeyboardEvent) => this.key(e,stage)}
          @pointerdown=${(e:PointerEvent) => this.start(e,stage,false)}>
          <span>${names[stage]}</span><strong>${text}</strong>
        </button>`
      })}</div>
    </div>
    <footer>
      <small>Shared with LFO ${id}</small>
      <button class="route-key" aria-pressed=${s[loop]} @click=${() => emit(this,'tune',{ [loop]:!s[loop] })}>Loop</button>
      <button class="route-key" @click=${this.retrigger}>Retrigger</button>
    </footer>`
  }
}
customElements.define('sensor-envelope',SensorEnvelope)
