import { html, LitElement, nothing, svg } from 'lit'
import { live } from 'lit/directives/live.js'
import { riverFlow, riverVelocity } from '../sim/discharge'
import { lipCut } from '../sim/lip-cut'
import { adjustLip, lipName, lipPresets, readLipPlan, type LipRock } from '../sim/lip-plan'
import { lipBlocked, lipSite } from '../sim/lip-rapids'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import styles from './styles/lip-designer.css'

// A straightened plan. Keep the lane and station axes independent even
// on a narrow screen, so a sideways gesture never changes the setback.
const x = (rock: LipRock) => 500 + .9 * rock.across
const y = (rock: LipRock) => 210 - rock.back
const help = 'Drag or use arrow keys. Hold Shift for a larger step. Escape cancels a drag.'
type Drag = { id: number; x: number; y: number; sx: number; sy: number; rock: LipRock; start: string }

class LipDesigner extends LitElement {
  static override properties = {
    settings: { attribute: false },
    running: { type: Boolean },
    selected: { state: true },
    limited: { state: true },
  }
  static override styles = styles
  declare settings: Settings
  declare running?: boolean
  declare private selected: number
  declare private limited: boolean
  private drag: Drag | undefined

  constructor() {
    super()
    this.selected = 0
  }
  protected override firstUpdated() {
    this.renderRoot.querySelector<HTMLButtonElement>('.pin')?.focus({ preventScroll: true })
  }
  private tune(patch: Partial<Settings>) {
    this.limited = false
    emit(this, 'tune', patch)
  }
  private edit(patch: Partial<LipRock>) {
    const lipPlan = adjustLip(readLipPlan(this.settings.lipPlan), this.selected, patch)
    this.limited = lipPlan === undefined
    // A rejected drag must also restore the native thumb after repeated input.
    if (lipPlan === undefined) this.requestUpdate()
    else if (lipPlan !== this.settings.lipPlan) this.tune({ lipPlan })
  }
  private begin(e: PointerEvent, index: number, rock: LipRock) {
    if (this.drag || e.button !== 0 || !e.isPrimary) return
    const pin = e.currentTarget as HTMLButtonElement
    const box = pin.parentElement!.getBoundingClientRect()
    e.preventDefault()
    pin.focus({ preventScroll: true })
    pin.setPointerCapture(e.pointerId)
    this.selected = index
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: 1000 / (.9 * box.width),
      sy: 250 / box.height, rock, start: this.settings.lipPlan }
  }
  private move(e: PointerEvent) {
    const d = this.drag
    if (d?.id !== e.pointerId) return
    this.edit({ across: d.rock.across + (e.clientX - d.x) * d.sx, back: d.rock.back - (e.clientY - d.y) * d.sy })
  }
  private finish(e: PointerEvent) {
    if (this.drag?.id !== e.pointerId) return
    if (e.type === 'pointercancel') this.tune({ lipPlan: this.drag.start })
    this.drag = undefined
  }
  private keys(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      if (this.drag) { this.tune({ lipPlan: this.drag.start }); this.drag = undefined }
      else emit(this, 'lip-done', null)
    } else {
      if (!(e.target as Element).classList.contains('pin') || !e.key.startsWith('Arrow')) return
      const r = readLipPlan(this.settings.lipPlan)[this.selected]!
      const step = (e.shiftKey ? 5 : 1) * (e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : -1)
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') this.edit({ across: r.across + 5 * step })
      else this.edit({ back: r.back + 2 * step })
    }
    e.stopPropagation()
    e.preventDefault()
  }
  private plot(plan: readonly LipRock[], preview: boolean) {
    const s = this.settings
    const slots = plan.map((r, i) => {
      const site = lipSite(preview ? { ...s, lipRocks: 92 } : s, r, i)
      const { rim, peak, skew } = lipCut(site)
      const w = site.lane * 900, h = site.deep * 100
      return { r, i, site, rim, peak, skew, w, h, cx: x(r), cy: y(r) }
    })
    const speed = s.riverEnabled ? riverVelocity(s) : s.fallDirection
    const reverse = speed < 0
    const flowing = speed !== 0 && riverFlow(s) > .01 && s.freeze < 100
    const moving = this.running && !preview && flowing
    const dir = reverse ? -1 : 1
    const trace = (a: number) => {
      let line = ''
      for (let b = 0; b <= 250; b += 5) {
        let shift = 0
        for (const { cx, cy, w, h } of slots) {
          if (!w) continue
          const dx = (a - cx) / w, dz = (b - cy) / h
          shift += (dx < 0 ? -1 : 1) * w * Math.exp(-.88 * dx * dx - .53 * dz * dz)
        }
        line += (b ? 'L' : 'M') + Math.min(949, Math.max(51, Math.round(a + shift))) + ' ' + b
      }
      return line
    }
    return html`<div role="group" aria-label="Lip plan" class="plot" ?data-preview=${preview}>
      ${svg`<svg aria-hidden="true" viewBox="0 0 1000 250" preserveAspectRatio="none">
        <path fill="#112538" d="M0 0H50V250H0ZM950 0H1000V250H950Z"/>
        <path stroke="#7299aa" d="M50 0V250M950 0V250"/>
        <g class="stream" ?data-moving=${!!moving} ?data-reverse=${reverse}>
          ${Array.from({ length: 23 }, (_, k) => svg`<path d=${trace(60 + 40 * k)}/>`)}
        </g>
        <path fill="none" stroke="#8ecacb" stroke-width="1.5" d="M25 87v75m-11-11 11 11 11-11M975 87v75m-11-11 11 11 11-11"
          transform=${reverse ? 'rotate(180 500 125)' : ''}/>
        ${flowing && s.lipFoam ? slots.map(({ cx, cy, w, h, site, peak, skew }) => {
          const lean = Math.max(-.78, Math.min(.78, .74 * peak[0] + .63 * dir * skew))
          const foam = Math.min(1, Math.max(0, site.top + .11) * 2.4) * s.lipFoam / 100
          return svg`<g class="wake" transform=${`translate(${cx} ${cy}) scale(${w} ${dir * h})`}>
            ${[-1, 1].map(side => svg`<path opacity=${Math.min(1, foam * (.6 + .4 * lean * side))}
              d=${`M${side * .52} -.8Q${side * 1.8} .3 ${side * .28 - lean} ${3 + side * lean}`}/>`)}
          </g>`
        }) : nothing}
        <path fill="#71ffe112" d="M50 210H950V250H50Z"/>
        <path stroke="var(--trim)" stroke-dasharray="9 4" d="M50 210H950"/>
        ${slots.map(({ cx, cy, w, h, site, rim, peak, i }) => svg`<g transform=${`translate(${cx} ${cy}) scale(${w} ${h})`}
          class=${i === this.selected ? 'cut selected' : 'cut'} ?data-wash=${site.top <= 0}>
          <polygon points=${rim.join(' ')}/>
          <path d=${rim.map(p => `M${p}L${peak}`).join('')}/>
        </g>`)}
      </svg>`}
      ${slots.map(({ r, i, cx, cy }) => html`<button type="button" class="pin"
        style=${`left:${cx / 10}%;top:${cy / 2.5}%`} aria-label=${`Rock ${i + 1}`} aria-pressed=${i === this.selected}
        aria-description=${`${(r.across + 500) / 10}% from left, ${r.back} cm upstream. ${help}`}
        @focus=${() => { this.selected = i; this.limited = false }}
        @click=${() => { this.selected = i }}
        @pointerdown=${(e: PointerEvent) => this.begin(e, i, r)} @pointermove=${this.move}
        @pointercancel=${this.finish} @pointerup=${this.finish} @lostpointercapture=${this.finish}>
        <span>${i + 1}</span></button>`)}
    </div>`
  }
  protected override render() {
    const s = this.settings
    const plan = readLipPlan(s.lipPlan), name = lipName(s.lipPlan)
    const rock = plan[this.selected]!
    const blocked = lipBlocked(s)
    const slider = (key: 'height' | 'width' | 'yaw', label: string, low: number, high: number) => {
      const scale = key === 'width' ? 5 : 1
      const value = rock[key] / scale
      const tip = key === 'width' ? 'Set the full width as a share of the channel at full exposure.'
        : key === 'height' ? 'Set the crown relative to Lip rocks. Zero removes this stone.'
          : 'Turn the stone and its wake together.'
      const readout = value + (key === 'yaw' ? '°' : '%')
      return html`<label>${label}<output>${readout}</output>
        <input type="range" min=${low / scale} max=${high / scale} step=${1 / scale}
          style=${`--value:${100 * (rock[key] - low) / (high - low)}%`}
          aria-label=${label} aria-description=${tip} aria-valuetext=${readout}
          .value=${live(String(value))} @input=${(e: Event) => this.edit({ [key]: (e.target as HTMLInputElement).valueAsNumber * scale })}>
      </label>`
    }
    return html`<section aria-label="Lip Designer" @keydown=${this.keys}>
      <header>
        <strong>Lip Designer</strong>
        <select aria-label="Lip layout" aria-description="Place all six rocks while keeping the current exposure and foam."
          @change=${(e: Event) => this.tune({ lipPlan: (e.target as HTMLSelectElement).value })}>
          <option disabled hidden .selected=${name === 'Custom'}>Custom</option>
          ${lipPresets.map(p => html`<option value=${p.text} .selected=${p.name === name}>${p.name}</option>`)}
        </select>
        <button type="button" aria-label="Reset lip" aria-description="Restore the left shelf, lower all rocks and reset lip foam."
          @click=${() => this.tune({ lipPlan: '', lipRocks: 0, lipFoam: 100 })}>Reset</button>
        <button type="button" class="done" aria-description="Keep these changes and return to the waterfall view." @click=${() => emit(this, 'lip-done', null)}>Done</button>
      </header>
      ${this.plot(plan, !!blocked || !s.lipRocks)}
      <div class="status" role="status">
        ${this.limited ? 'Keep 11% of the brink clear' : blocked || (!s.lipRocks
          ? html`<button type="button" aria-description="Set Lip rocks to 92% to show the layout in the water." @click=${() => this.tune({ lipRocks: 92 })}>Raise rocks</button>`
          : html`<span>Brink</span>`)}
        ${this.limited ? nothing : html`<span>${(rock.across + 500) / 10}% from left · ${rock.back} cm up</span>`}
        <small>Drag or use arrow keys</small>
      </div>
      <footer>
        <select aria-label="Selected rock" aria-description="Pick a rock by number, even if two overlap." .value=${String(this.selected)}
          @change=${(e: Event) => { this.selected = (e.target as HTMLSelectElement).selectedIndex; this.limited = false }}>
          ${plan.map((_, i) => html`<option value=${i}>Rock ${i + 1}</option>`)}
        </select>
        ${slider('height', 'Height', 0, 120)}
        ${slider('width', 'Width', 20, 160)}
        ${slider('yaw', 'Turn', 0, 359)}
      </footer>
    </section>`
  }
}
customElements.define('lip-designer', LipDesigner)
