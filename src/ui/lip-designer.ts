import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { html, nothing, svg, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import { lipCut } from '@waterfallsim/studio/scene/lip-cut'
import { smartLipPlan } from '@waterfallsim/studio/scene/lip-placement'
import { adjustLip, brinkDepth, lipName, lipPlacement, lipPresets, maxBack, readLipPlan, type LipRock } from '@waterfallsim/studio/scene/lip-plan'
import { lipBlocked, lipSite } from '@waterfallsim/studio/scene/lip-rapids'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { lipStream } from '@waterfallsim/studio/ui/designer-programs'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './styles/lip-designer.css'

// A straightened plan. Keep the lane and station axes independent even
// on a narrow screen, so a sideways gesture never changes the setback.
const x = (rock: LipRock) => 500 + .9 * rock.across
const y = (rock: LipRock) => 210 - rock.back
const help = 'Drag or use arrow keys. Hold Shift for a larger step. Escape cancels a drag.'
type Drag = { id: number; x: number; y: number; sx: number; sy: number; rock: LipRock; start: string; last: string }

/** The outline describes where the center of the selected pin can go. */
function guide(plan: readonly LipRock[], index: number) {
  const { limit, blocked } = lipPlacement(plan, index)
  const left = 500 - .9 * limit, right = 500 + .9 * limit
  const lane = `M${left} ${210 - maxBack}H${right}V210H${left}Z`
  const banks = `M0 0H1000V250H0Z${lane}`
  // The edit rounds to the nearest thousandth of channel width and cm.
  const notch = blocked ? `M${Math.max(left, 500 + .9 * (blocked.first - .5))} 210V${210 - brinkDepth - .5}H${Math.min(right, 500 + .9 * (blocked.last + .5))}V210Z` : ''
  return svg`<defs><pattern id="hatch" width="16" height="16" patternUnits="userSpaceOnUse">
    <path stroke="#ffc59e" stroke-opacity=".46" d="M0 16 16 0"/>
  </pattern></defs>
  <path class="allowed" fill-rule="evenodd" fill="#35f3c526" stroke="#75e8d3" d=${lane + notch}/>
  <path fill="#06121d99" fill-rule="evenodd" d=${banks}/>
  ${blocked ? svg`<path fill="#b63f2966" stroke="#ffb585" d=${notch}/>` : nothing}
  <path fill="url(#hatch)" fill-rule="evenodd" d=${banks + notch}/>`
}

const raised = 92
const smart = 'Smart placement'

// The layout buttons and the editable plan share the same view of the cut.
function footprints(s: Settings, plan: readonly LipRock[]) {
  return plan.map((r, i) => {
    const site = lipSite(s, r, i)
    const { rim, peak, skew } = lipCut(site)
    const w = site.lane * 900, h = site.deep * 100
    return { r, i, site, rim, peak, skew, w, h, cx: x(r), cy: y(r) }
  })
}

function trace(slots: ReturnType<typeof footprints>, a: number, step = 5) {
  let line = ''
  for (let b = 0; b <= 250; b += step) {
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

export function layoutButtons(s: Settings, tune: (patch: Partial<Settings>) => void) {
  const preview = { ...s, lipRocks: raised }
  const raise = !s.lipRocks && !lipBlocked(s)
  const choices = [...lipPresets, { name: smart, text: smartLipPlan(s) }]
  return html`<div class="layouts" role="group" aria-label="Lip layout" data-setting="lipPlan">
    ${choices.map(({ name, text }) => {
      const slots = footprints(preview, readLipPlan(text))
      const active = s.lipPlan === text
      const tip = (name === smart
        ? 'Fit six rocks to the channel width, bend and flow. They stay put until you edit or refit them.'
        : `Arrange the rocks as ${name.toLowerCase()}.`) + (raise ? ` Raises Lip rocks to ${raised}%.` : '')
      return html`<button type="button" aria-label=${name} aria-pressed=${active} aria-description=${tip} data-tip=${tip}
        @click=${() => {
          if (raise) tune({ lipPlan: text, lipRocks: raised })
          else if (!active) tune({ lipPlan: text })
        }}>
        ${svg`<svg aria-hidden="true" viewBox="0 0 1000 250" preserveAspectRatio="none">
          ${Array.from({ length: 10 }, (_, k) => svg`<path d=${trace(slots, 95 + k * 90, 10)}/>`)}
          <path class="brink" d="M0 210H1000"/>
          ${slots.map(({ cx, cy, w, h, rim }) => svg`<polygon points=${rim.join(' ')}
            transform=${`translate(${cx} ${cy}) scale(${w} ${h})`}/>`)}
        </svg>`}
        <span>${name}</span>
      </button>`
    })}
  </div>`
}

class LipDesigner extends ScenePart {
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
  private readonly keysDown = new Map<string, EventTarget | null>()

  constructor() {
    super()
    this.selected = 0
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('scene')) {
      this.limited = false
      this.keysDown.clear()
    }
    if (changes.has('settings') && changes.get('settings')?.lipPlan !== this.settings.lipPlan) {
      this.limited = false
      // Editing another pin or loading a plan supersedes the whole snapshot.
      if (this.drag && this.drag.last !== this.settings.lipPlan) this.gestures.retire()
    }
  }
  private tune(patch: Partial<Settings>) {
    this.limited = false
    emit(this, 'tune', patch)
  }
  private selectRock(index: number) {
    if (index !== this.selected) {
      this.gestures.retire()
      this.keysDown.clear()
      this.selected = index
    }
    this.limited = false
  }
  private edit(patch: Partial<LipRock>, drag?: Drag) {
    const lipPlan = adjustLip(readLipPlan(this.settings.lipPlan), this.selected, patch)
    this.limited = lipPlan === undefined
    // A rejected drag must also restore the native thumb after repeated input.
    if (lipPlan === undefined) this.requestUpdate()
    else if (lipPlan !== this.settings.lipPlan) {
      if (drag) drag.last = lipPlan
      else if (this.drag) this.gestures.retire()
      this.tune({ lipPlan })
    }
  }
  private begin(e: PointerEvent, index: number, rock: LipRock) {
    if (this.drag || e.ctrlKey || e.button !== 0 || !e.isPrimary) return
    const pin = e.currentTarget as HTMLButtonElement
    const box = pin.parentElement!.getBoundingClientRect()
    if (!box.width || !box.height) return
    e.preventDefault()
    this.selectRock(index)
    pin.focus({ preventScroll: true })
    this.gestures.capture(e, () => { this.drag = undefined })
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: 1000 / (.9 * box.width),
      sy: 250 / box.height, rock, start: this.settings.lipPlan, last: this.settings.lipPlan }
  }
  private move(e: PointerEvent) {
    const d = this.drag
    if (d?.id !== e.pointerId) return
    this.edit({ across: d.rock.across + (e.clientX - d.x) * d.sx, back: d.rock.back - (e.clientY - d.y) * d.sy }, d)
  }
  private finish(e: PointerEvent) {
    if (this.drag?.id !== e.pointerId) return
    if (e.type === 'pointercancel') this.tune({ lipPlan: this.drag.start })
    this.drag = undefined
  }
  private keys(e: KeyboardEvent) {
    if (!e.repeat) this.keysDown.set(e.key, e.target)
    else if (this.keysDown.get(e.key) !== e.target) {
      e.stopPropagation()
      e.preventDefault()
      return
    }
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
    const slots = footprints(preview ? { ...s, lipRocks: raised } : s, plan)
    const { speed, still, foam: source } = lipStream(s)
    const reverse = speed < 0
    const moving = this.running && !preview && !still
    const dir = reverse ? -1 : 1
    return html`<div role="group" aria-label="Lip plan" class="plot" ?data-preview=${preview}>
      ${svg`<svg aria-hidden="true" viewBox="0 0 1000 250" preserveAspectRatio="none">
        <path fill="#112538" d="M0 0H50V250H0ZM950 0H1000V250H950Z"/>
        <path stroke="#7299aa" d="M50 0V250M950 0V250"/>
        <g class="stream" ?data-moving=${!!moving} ?data-reverse=${reverse}>
          ${Array.from({ length: 23 }, (_, k) => svg`<path d=${trace(slots, 60 + 40 * k)}/>`)}
        </g>
        <path fill="none" stroke="#8ecacb" stroke-width="1.5" d="M25 87v75m-11-11 11 11 11-11M975 87v75m-11-11 11 11 11-11"
          transform=${reverse ? 'rotate(180 500 125)' : ''}/>
        ${!still && source && s.lipFoam ? slots.map(({ cx, cy, w, h, site, peak, skew }) => {
          const lean = Math.max(-.78, Math.min(.78, .74 * peak[0] + .63 * dir * skew))
          const foam = Math.min(1, Math.max(0, site.top + .11) * 2.4) * s.lipFoam / 100
          return svg`<g class="wake" transform=${`translate(${cx} ${cy}) scale(${w} ${dir * h})`}>
            ${[-1, 1].map(side => svg`<path opacity=${Math.min(1, foam * (.6 + .4 * lean * side))}
              d=${`M${side * .52} -.8Q${side * 1.8} .3 ${side * .28 - lean} ${3 + side * lean}`}/>`)}
          </g>`
        }) : nothing}
        ${guide(plan, this.selected)}
        <path stroke="var(--trim)" stroke-dasharray="9 4" d="M50 210H950"/>
        ${slots.map(({ cx, cy, w, h, site, rim, peak, i }) => svg`<g transform=${`translate(${cx} ${cy}) scale(${w} ${h})`}
          class=${i === this.selected ? 'cut selected' : 'cut'} ?data-wash=${site.top <= 0}>
          <polygon points=${rim.join(' ')}/>
          <path d=${rim.map(p => `M${p}L${peak}`).join('')}/>
        </g>`)}
      </svg>`}
      ${slots.map(({ r, i, cx, cy }) => html`<button type="button" class="pin"
        style=${`left:${cx / 10}%;top:${cy / 2.5}%`} aria-label=${`Rock ${i + 1}`} aria-pressed=${i === this.selected}
        aria-description=${`${(r.across + 500) / 10}% from left, ${r.back} cm upstream. Keep the center inside the outline and leave 11% of the brink clear. ${help}`}
        @focus=${() => this.selectRock(i)}
        @click=${() => this.selectRock(i)}
        @pointerdown=${(e: PointerEvent) => this.begin(e, i, r)} @pointermove=${this.move}
        @pointercancel=${this.finish} @pointerup=${this.finish} @lostpointercapture=${this.finish}>
        <span>${i + 1}</span></button>`)}
    </div>`
  }
  protected override render() {
    const s = this.settings
    const plan = readLipPlan(s.lipPlan)
    const name = s.lipPlan === smartLipPlan(s) ? smart : lipName(s.lipPlan)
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
          @pointerdown=${(e: PointerEvent) => this.gestures.watch(e, () => { this.limited = false })}
          .value=${live(String(value))} @input=${(e: Event) => this.edit({ [key]: (e.target as HTMLInputElement).valueAsNumber * scale })}>
      </label>`
    }
    return html`<section aria-label="Lip Designer" @keydown=${inputDispatcher.focused(this.keys)}
      @keyup=${inputDispatcher.focused((e: KeyboardEvent) => this.keysDown.delete(e.key))}>
      <header>
        <strong>Lip Designer</strong>
        <span aria-live="polite">${name}</span>
        <button type="button" aria-label="Reset lip" aria-description="Restore the left shelf, lower all rocks and reset lip foam."
          @click=${() => this.tune({ lipPlan: '', lipRocks: 0, lipFoam: 100 })}>Reset</button>
        <button type="button" class="done" aria-description="Keep these changes and return to Shape." @click=${() => emit(this, 'lip-done', null)}>Done</button>
      </header>
      ${this.plot(plan, !!blocked || !s.lipRocks)}
      <div class="status" role="status">
        ${this.limited ? 'Keep 11% of the brink clear' : blocked || (!s.lipRocks
          ? html`<button type="button" aria-description="Set Lip rocks to 92% to show the layout in the water." @click=${() => this.tune({ lipRocks: raised })}>Raise rocks</button>`
          : nothing)}
        ${this.limited ? nothing : html`<span class="position">${(rock.across + 500) / 10}% from left · ${rock.back} cm up</span>`}
        <span class="legend" title="Where the selected rock’s center can go"><b>Allowed</b><b>Blocked</b></span>
        <small>Drag or use arrow keys</small>
      </div>
      <footer>
        <select aria-label="Selected rock" aria-description="Pick a rock by number, even if two overlap." .value=${String(this.selected)}
          @change=${(e: Event) => this.selectRock((e.target as HTMLSelectElement).selectedIndex)}>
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
