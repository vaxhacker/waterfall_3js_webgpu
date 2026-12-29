import { html, LitElement, svg } from 'lit'
import { orbitScale } from '@waterfallsim/studio/scene/mask'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { oneWay, PressDrag, snap } from '@waterfallsim/studio/ui/press-drag'
import styles from './styles/gaze-lamps.css'
import { tintOf } from '@waterfallsim/studio/ui/tint-of'

/** Pixels of a drag for the whole range. */
const travel = 150

/** The two lamps of a dentist's light, with the eyes of the face for lenses. A
 * drag to the side aims them apart or together, and a drag down pulls them out.
 *
 * It takes the pointer only. Give each setting its own slider for the keyboard.
 * @fires tune the settings that change */
export class GazeLamps extends LitElement {
  static override styles = styles
  static override properties = { settings: { attribute: false }, resting: { type: Boolean, reflect: true } }
  declare settings: Settings
  /** Nothing can be pulled. */
  declare resting: boolean
  private readonly pull = new PressDrag()

  constructor() {
    super()
    this.resting = false
  }
  /** Lets go of a drag and puts nothing back. For a scene that is no longer the same. */
  drop() { this.pull.drop() }
  private set(key: 'maskLook' | 'maskPop', value: number) {
    const [, min, max, step] = controls[key], next = snap(value, min, max, step)
    if (next !== this.settings[key]) emit(this, 'tune', { [key]: next })
  }
  private readonly grab = (event: PointerEvent) => {
    if (this.resting) return
    const { maskLook, maskPop } = this.settings, box = this.getBoundingClientRect(), way = oneWay()
    // Outward is to the right on the right lamp and to the left on the other.
    const side = event.clientX < box.x + box.width / 2 ? -1 : 1
    let flat: boolean | undefined
    this.pull.start(event, {
      move: (across, down) => {
        const far = way(across, down)
        if (across || down) flat ??= Math.abs(across) >= Math.abs(down)
        if (flat) this.set('maskLook', maskLook + side * far * 2 / travel)
        else this.set('maskPop', maskPop - far * 1.4 / travel)
      },
      undo: () => {
        this.set('maskLook', maskLook)
        this.set('maskPop', maskPop)
      },
    })
  }
  private lamp(side: -1 | 1) {
    const s = this.settings, size = orbitScale(s, side), out = Math.min(1, 1.68 * s.maskPop), iris = tintOf(s.maskIris, .977)
    const ball = 33 * size * .93 * out, glow = Math.min(1, s.maskGlow / 2.5) ** .5
    return svg`<g transform=${`translate(${58 * side} ${-3 * s.maskOdd * side})`}>
      <path class="barrel" d="M-43 0V-9A43 43 0 0 1 43 -9V0Z"/><circle class="rim" r="43"/><circle class="well" r="38"/>
      <circle r=${Math.min(38, 33 * size + 3).toFixed(1)} fill="none" stroke=${iris} stroke-width="3" opacity=${(.12 + .88 * glow).toFixed(2)}/>
      <circle class="halo" r="38" fill=${iris} opacity=${(.5 * glow).toFixed(2)}/>
      ${ball > 1 ? svg`<circle class="ball" r=${ball.toFixed(1)} cy=${(4 * s.maskPop).toFixed(1)}/>
        <g transform=${`translate(${(side * s.maskLook * .4 * ball).toFixed(1)} ${(4 * s.maskPop + .16 * ball).toFixed(1)})`}>
          <circle r=${(.5 * ball).toFixed(1)} fill=${iris}/><circle class="pupil" r=${(.25 * ball).toFixed(1)}/>
          <circle class="glint" r=${(.09 * ball).toFixed(1)} cx=${(-.15 * ball).toFixed(1)} cy=${(-.18 * ball).toFixed(1)}/>
        </g>` : ''}
      <path class="shine" d="M-27 -19A33 33 0 0 1 4 -32.600"/>
    </g>`
  }
  protected override render() {
    const { pull } = this
    return html`<svg viewBox="-118 -50 236 100" aria-hidden="true" data-tip="Drag to the side to aim the eyes and down to push them out."
      @pointerdown=${this.grab} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}>
      <defs><linearGradient id="chrome" x2=".6" y2="1"><stop stop-color="#fff"/><stop offset=".42" stop-color="#b9c8c3"/>
        <stop offset=".54" stop-color="#6b7b76"/><stop offset=".8" stop-color="#d5dfdb"/><stop offset="1" stop-color="#fdfffe"/></linearGradient></defs>
      <rect class="arm" x="-30" y="-6" width="60" height="12" rx="6"/>${this.lamp(-1)}${this.lamp(1)}
    </svg>`
  }
}
customElements.define('gaze-lamps', GazeLamps)
