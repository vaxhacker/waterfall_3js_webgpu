import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, svg } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { brassDefs, dot, line, times } from '@waterfallsim/studio/ui/brass-art'
import type { LandingPoint } from '@waterfallsim/studio/ui/dryft-air'
import { emit } from '@waterfallsim/studio/ui/events'
import { PadControl } from '@waterfallsim/studio/ui/pad-control'
import { travel } from '@waterfallsim/studio/ui/setting-step'
import focus from './styles/focus.css'
import styles from './styles/bank-plan.css'

type Bank = Pick<Settings, 'fogX' | 'fogZ' | 'fogRadius'>
const wide = 250, high = 88
/** The bank and the landings always fit, so the grip never leaves the plan. */
function frame({ fogX, fogZ, fogRadius }: Bank, lip: number) {
  const top = Math.min(lip, fogZ - fogRadius), foot = Math.max(lip + 2, fogZ + fogRadius)
  const m = Math.min(8.3, (high - 16) / (foot - top), 108 / (Math.abs(fogX) + 1.5))
  const middle = (top + foot) / 2
  return { m, x: (x: number) => wide / 2 + x * m, y: (z: number) => high / 2 + (z - middle) * m }
}

/** The ground fog from above, with the points where the water lands. Drag
 * the bank, or its right edge for the radius. */
export class BankPlan extends PadControl {
  static override properties = { settings: { attribute: false }, landings: { attribute: false } }
  static override styles = [focus, styles]
  declare settings: Settings
  declare landings: readonly LandingPoint[]
  protected get padSettings() { return this.settings }
  protected override get fineStep() { return 10 }
  private readonly press = () => { emit(this, 'pick-setting', 'fogX') }
  protected project(event: PointerEvent) {
    const { fogX, fogZ, fogRadius } = this.settings, plan = frame(this.settings, this.lip)
    const box = (event.currentTarget as Element).querySelector('svg')!.getBoundingClientRect(), fit = Math.min(box.width / wide, box.height / high)
    const x = (event.clientX - box.left - box.width / 2) / fit + wide / 2, y = (event.clientY - box.top - box.height / 2) / fit + high / 2
    const rim = Math.hypot(x - plan.x(fogX + fogRadius), y - plan.y(fogZ)) < (event.pointerType === 'touch' ? 22 : 15) && x > plan.x(fogX) + 9
    const scale = plan.m * fit
    return {
      press: this.press,
      move: (across: number, down: number): Partial<Bank> => rim
        ? { fogRadius: travel('fogRadius', fogRadius, across / scale) }
        : { fogX: travel('fogX', fogX, across / scale), fogZ: travel('fogZ', fogZ, down / scale) },
    }
  }
  private readonly keyPress = (event: MouseEvent) => { if (!event.detail) this.press() }
  private get lip() { return this.landings[0]?.z ?? -3.26 }
  protected override tune(patch: Partial<Bank>) {
    const { fogX, fogZ } = this.settings
    const across = Math.abs((patch.fogX ?? fogX) - fogX), down = Math.abs((patch.fogZ ?? fogZ) - fogZ)
    emit(this, 'pick-setting', patch.fogRadius !== undefined ? 'fogRadius' : across > down ? 'fogX' : 'fogZ')
    super.tune(patch)
  }
  protected nudge(x: number, y: number): Partial<Bank> {
    const { fogX, fogZ } = this.settings
    return x ? { fogX: travel('fogX', fogX, x * .1) } : { fogZ: travel('fogZ', fogZ, -y * .1) }
  }
  protected override render() {
    const { settings: s } = this, { m, x, y } = frame(s, this.lip), cx = x(s.fogX), cy = y(s.fogZ), r = s.fogRadius * m
    const grid = '#fce8ca33'
    return html`<button type="button" aria-label="Ground fog plan"
      aria-describedby="how" @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.stop} @pointercancel=${this.stop}
      @click=${this.keyPress} @keydown=${inputDispatcher.focused(this.key)}>
      <svg aria-hidden="true" viewBox="0 0 250 88"><defs>${brassDefs}<clipPath id="edge"><rect x="6" y="6" width="238" height="76" rx="11"/></clipPath></defs>
        <rect x="2" y="2" width="246" height="84" rx="14" fill="url(#face)" stroke="url(#rim)" stroke-width="1.4"/>
        <g clip-path="url(#edge)">
          ${times(33, i => line(`M${x((i - 16) * 2)} 7V81`, grid, 0.7))}${times(17, i => line(`M9 ${y((i - 5) * 2)}H241`, grid, 0.7))}
          ${this.landings.map((p, i) => i % 3 ? '' : dot(x(p.x), y(p.z), 1.8, p.cover > 0.05 ? '#91d9ff' : '#6a6573'))}
          ${dot(cx, cy, r, '#b680ed38', '#d2acff', 1.5)}${line(`M${cx} 8V81M10 ${cy}H240`, '#ddc0ff', 1, '', '3 4')}
          ${dot(cx, cy, 9, 'url(#rim)', '#080412')}${dot(cx, cy, 7, 'url(#violet)', '#1e1123', 1.5)}${dot(cx + r, cy, 5, 'url(#ivory)', '#2a161c')}</g>
        <text x="15" y="24">Plan</text>${svg`<path d=${`M16 53v4h${2 * m}v-4`} fill="none" stroke="#edce92" stroke-width="1.6"/>`}<text x="14" y="74">2 m</text></svg>
    </button><span id="how" hidden>Drag to move the bank. Drag its right edge for the radius. Arrow keys move it.</span>`
  }
}
customElements.define('bank-plan', BankPlan)
