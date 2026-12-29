import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { html, svg } from 'lit'
import { tekher } from '@waterfallsim/studio/scene/tekher-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/tekher-pad.css'

const [, fmMin, fmMax] = tekher.controls.audioTekherFM
const [, decayMin, decayMax] = tekher.controls.audioTekherDecay
const hint = 'Drag right for more FM and up for longer decay. Arrow keys adjust each axis. Hold Shift for larger steps.'

/** A schematic of a phase-modulated transient as its envelope closes.
 * Only the four tone values redraw it. No rendering loop or audio tap. */
export class TekherPad extends ScenePart {
  static override properties = {
    own: { attribute: false }, fm: { type: Number }, decay: { type: Number }, bend: { type: Number }, snap: { type: Number },
  }
  static override styles = [...foundation, styles]
  /** The scene's own two values. `fm` and `decay` follow an LFO. */
  declare own: Pick<Settings, 'audioTekherFM' | 'audioTekherDecay'>
  declare fm: number
  declare decay: number
  declare bend: number
  declare snap: number

  private pointer: number | undefined
  private setPoint(event: PointerEvent | KeyboardEvent, fm: number, decay: number) {
    const audioTekherFM = Math.round(Math.max(fmMin, Math.min(fmMax, fm)))
    const audioTekherDecay = Math.round(Math.max(decayMin, Math.min(decayMax, decay)))
    const patch = {
      ...(audioTekherFM === this.own.audioTekherFM ? {} : { audioTekherFM }),
      ...(audioTekherDecay === this.own.audioTekherDecay ? {} : { audioTekherDecay }),
    }
    for (const key of ['audioTekherFM', 'audioTekherDecay'] as const) {
      const value = patch[key]
      if (value === undefined) continue
      if (!this.hands.begin(event, key, this.own[key])) return
      this.hands.move(key, value)
    }
    if (Object.keys(patch).length) emit(this, 'tune', patch)
  }
  private point(e: PointerEvent) {
    const el = e.currentTarget as HTMLElement
    if (this.pointer !== e.pointerId || !el.hasPointerCapture(e.pointerId)) return
    const box = el.getBoundingClientRect()
    if (!box.width || !box.height) return
    this.setPoint(e, fmMin + (fmMax - fmMin) * (e.clientX - box.left) / box.width,
      decayMin + (decayMax - decayMin) * (box.bottom - e.clientY) / box.height)
  }
  private release(e: PointerEvent) {
    if (this.pointer === e.pointerId) this.pointer = undefined
  }
  private keys(e: KeyboardEvent) {
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
    if (!dx && !dy) return
    e.preventDefault()
    e.stopPropagation()
    const step = e.shiftKey ? 10 : 1
    this.setPoint(e, this.own.audioTekherFM + step * dx, this.own.audioTekherDecay + step * dy)
  }

  private ribbon(row: number, x: number, y: number) {
    const t = row / 17
    const env = Math.exp(-t * (2.45 - 1.95 * y))
    const path = []
    for (let i = 0; i <= 160; i++) {
      const p = Math.PI * (i / 80 - 1)
      const phase = p * (1.6 + 0.021 * this.bend * env)
      const mod = Math.sin(p * 4 + t * 7) * 5.6 * x * env
      const body = Math.sin(phase + mod + t * 2.4)
      // The outer env makes the tick fall as env⁴. On the last row at maximum
      // decay, the body keeps 61% of its amplitude and the tick just 14%. The cos²
      // window brings both height and slope to zero at p = ±π.
      const tick = 0.0038 * this.snap * Math.sin(phase * 7.7) * env ** 3
      const height = 42 * env * Math.cos(p / 2) ** 2 * (body + tick)
      path.push(`${(i ? 'L' : 'M') + (i * 1.21 + 33 - 25 * t).toFixed(1)} ${(54 + 88 * t - height).toFixed(1)}`)
    }
    return svg`<path d=${path.join('')} stroke=${`color-mix(in srgb,var(--b) ${100 * t}%,var(--a))`} />`
  }
  protected override render() {
    const x = (this.fm - fmMin) / (fmMax - fmMin)
    const y = (this.decay - decayMin) / (decayMax - decayMin)
    return html`<div role="group" tabindex="0" class="pad" aria-label="FM depth and decay"
      data-tip=${hint} aria-description=${`${this.fm}% FM, ${this.decay} ms decay. ${hint}`}
      style=${`--x:${x * 100}%; --y:${(1 - y) * 100}%`}
      @pointerdown=${(e: PointerEvent) => {
        if (!e.isPrimary || e.button !== 0 || this.pointer !== undefined) return
        this.pointer = e.pointerId
        this.gestures.capture(e, () => { this.pointer = undefined })
        this.point(e)
      }} @pointermove=${this.point} @pointerup=${this.release} @pointercancel=${this.release}
      @lostpointercapture=${this.release} @keydown=${inputDispatcher.focused(this.keys)}>
      <svg viewBox="0 0 234 169" preserveAspectRatio="none" aria-hidden="true">
        ${Array.from({ length: 18 }, (_, i) => this.ribbon(i, x, y))}
      </svg>
      <span class="axis y">↑ Decay</span><span class="axis x">FM →</span>
      <i></i>
    </div>`
  }
}
customElements.define('tekher-pad', TekherPad)
