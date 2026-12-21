import { html, LitElement } from 'lit'
import { type CircuitClock, fixtureColor } from '../sim/ballast'
import { aimCurtain, beamMeter } from '../sim/beam-meter'
import { fixtures } from '../sim/lighting'
import { emit } from './events'
import type { Lamp, LightPatch } from '../sim/light-edit'
import type { Settings } from '../sim/settings'
import { diagram, swatch } from './beam-diagram'
import { requiredElements } from './required-element'
import { VisibleMeter } from './visible-meter'
import styles from './styles/beam-stage.css'

export type BeamClock = () => Readonly<CircuitClock> | undefined
export const lampColor = (s: Settings, lamp: Lamp) => swatch(fixtureColor(s, lamp))
const format = (v: number) => v ? v < .001 ? '<.001' : v.toFixed(v < .1 ? 3 : v < 10 ? 2 : 1) : '0'
const aimHint = 'Drag across the curtain to aim both axes, or use the arrows. Shift moves faster, Home aims at the center and Escape cancels a drag. Power stays unchanged.'
const idleClock = { ballastTurns: 0, restartTurns: 0 }

class BeamStage extends LitElement {
  static override properties = {
    settings: { attribute: false }, base: { attribute: false }, lamp: {}, running: { type: Boolean },
    readTime: { attribute: false }, readClock: { attribute: false },
  }
  static override styles = styles
  declare settings: Settings
  declare base?: Settings
  declare lamp: Lamp
  declare running?: boolean
  declare readTime?: () => number
  declare readClock?: BeamClock
  private canvas!: HTMLCanvasElement
  private pad!: HTMLElement
  private drag?: { pointer: number, id: Lamp, original: LightPatch }
  private cursor = { u: 0, t: .5 }
  private sun!: HTMLElement
  private moon!: HTMLElement
  private meters!: HTMLElement[]
  private dirty = true
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly resize = new ResizeObserver(() => this.refresh())
  private readonly meter = new VisibleMeter(this, 100, () => {
    if (this.dirty) this.draw()
    const s = this.settings
    return !!this.running && !!this.readTime && !this.reduced.matches && (
      !!s.orreryEnabled || !!(s.moon && s.moonSpeed) ||
      !!(s.tubeMotion && fixtures.some(id => s[`${id}Power`] && s[`${id}Ballast`])))
  }, () => this.draw())

  override connectedCallback() {
    super.connectedCallback()
    this.dirty = true
    this.resize.observe(this)
    this.reduced.addEventListener('change', this.refresh)
  }
  override disconnectedCallback() {
    this.finish()
    this.resize.disconnect()
    this.reduced.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  protected override willUpdate() {
    this.dirty = true
  }
  protected override firstUpdated() {
    const element = requiredElements(this.renderRoot)
    this.canvas = element('canvas')
    this.pad = element('.target')
    this.sun = element('.sun')
    this.moon = element('.moon')
    this.meters = fixtures.map(id => element(`.${id}`))
  }
  private readonly refresh = () => {
    this.dirty = true
    if (this.meter.shown) this.requestUpdate()
  }
  private finish = () => {
    const drag = this.drag
    if (!drag) return
    delete this.drag
    if (this.pad.hasPointerCapture(drag.pointer)) this.pad.releasePointerCapture(drag.pointer)
    window.removeEventListener('blur', this.finish)
  }
  private aim(x: number, y: number) {
    const s = this.base ?? this.settings, id = this.lamp
    const u = Math.max(-1, Math.min(1, x)), t = Math.max(0, Math.min(1, y))
    this.cursor = { u, t }
    this.pad.style.setProperty('--tx', `${50 + 50 * u}%`)
    this.pad.style.setProperty('--ty', `${100 * t}%`)
    const patch = aimCurtain(s, id, u, t)
    if (patch[`${id}Azimuth`] !== s[`${id}Azimuth`] || patch[`${id}Tilt`] !== s[`${id}Tilt`])
      if (Object.keys(patch).length) emit(this, 'tune', patch)
  }
  private pointer(e: PointerEvent) {
    if (e.type === 'pointerdown') {
      if (this.drag || !e.isPrimary || e.button !== 0) return
      this.pad.focus({ preventScroll: true })
      this.pad.setPointerCapture(e.pointerId)
      const id = this.lamp, s = this.base ?? this.settings
      const a = `${id}Azimuth` as const, t = `${id}Tilt` as const
      this.drag = { id, pointer: e.pointerId, original: { [a]: s[a], [t]: s[t] } }
      window.addEventListener('blur', this.finish)
    }
    if (this.drag?.pointer !== e.pointerId) return
    if (this.drag.id !== this.lamp || !['pointerdown', 'pointermove'].includes(e.type)) return this.finish()
    const r = this.pad.getBoundingClientRect()
    this.aim((e.clientX - r.left) * 2 / r.width - 1, (e.clientY - r.top) / r.height)
  }
  private key(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'Escape' && this.drag) {
      const { original } = this.drag
      this.finish()
      emit(this, 'tune', original)
    } else {
      if (this.drag) return
      const step = e.shiftKey ? .25 : .05
      const { u, t } = this.cursor
      if (e.key === 'Home') this.aim(0, .5)
      else if (e.key === 'ArrowUp') this.aim(u, t - step)
      else if (e.key === 'ArrowDown') this.aim(u, t + step)
      else if (e.key === 'ArrowLeft') this.aim(u - 2 * step, t)
      else if (e.key === 'ArrowRight') this.aim(u + 2 * step, t)
      else return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  private draw() {
    if (!this.canvas) return
    this.dirty = false
    const s = this.settings
    const data = beamMeter(s, this.readTime?.() ?? 0, this.readClock?.() ?? idleClock, this.reduced.matches)
    const { star, moon, solar, bounce, beams } = data
    const fixedPhase = !s.orreryEnabled || !!s.orreryPhaseLock
    const dark = fixedPhase ? Math.abs(s.moonPhase) === 180 : moon.phase < 1e-8
    const reason = !moon.radius ? 'Hidden' : moon.altitude <= 0 ? 'Below horizon' :
      dark ? 'New moon' : !s.moonLight ? 'Light off' : !bounce ? 'Eclipse' : ''
    const text = (el: HTMLElement, value: string) => {
      if (el.textContent !== value) el.textContent = value
    }
    text(this.sun, `Sun · ${solar ? `${format(solar)}×` : 'Off'}`)
    text(this.moon, `Moon · ${reason || `${format(bounce)}×`}`)
    this.moon.toggleAttribute('data-idle', !!reason)
    this.sun.dataset.tip = `Direct sunlight · ${star.azimuth.toFixed(1)}° azimuth, ${star.altitude.toFixed(1)}° altitude. Light shafts ${s.shafts}%.`
    this.moon.dataset.tip = `Lunar contribution · ${moon.azimuth.toFixed(1)}° azimuth, ${moon.altitude.toFixed(1)}° altitude, ${Math.round(moon.phase * 100)}% lit. Beam gain ${format(beams)}.`
    this.canvas.setAttribute('aria-label', `${this.sun.textContent}. ${this.sun.dataset.tip} ${this.moon.textContent}. ${this.moon.dataset.tip}`)
    for (const [i, light] of data.lights.entries()) {
      const el = this.meters[i]
      if (!el) continue
      const level = light.power ? `${format(light.peak)}×` : 'Off'
      text(el, `${light.id}  ${level}`)
      el.style.setProperty('--meter', swatch(light.color))
      el.style.setProperty('--level', `${100 * Math.sqrt(light.peak / (.45 + light.peak))}%`)
      el.dataset.tip = `Power ${light.power.toFixed(1)}. Peak incident light on the mean sheet, before material and shadowing. Dashed lines indicate no contribution.`
    }
    const width = Math.min(this.canvas.clientHeight * 1.04, this.canvas.clientWidth * .34)
    this.pad.style.width = `${width}px`
    this.pad.setAttribute('aria-label', `Aim ${this.lamp} light on curtain · ${s[`${this.lamp}Azimuth`].toFixed(0)}° azimuth, ${s[`${this.lamp}Tilt`].toFixed(0)}° elevation`)
    diagram(this.canvas, data, s, this.lamp)
  }
  protected override render() {
    const s = this.settings
    return html`<div class="sky">
      <span class="sun"></span>
      <b data-tip=${s.orreryEnabled ? 'Orrery drives positions, daylight and eclipses.' : 'Manual sky positions and phases. The Moon follows its manual speed.'}>
        ${s.orreryEnabled ? 'Orrery' : 'Manual sky'}
      </b>
      <span class="moon"></span>
    </div>
    <div class="diagram">
      <canvas role="img"></canvas>
      <div class="target" role="group" tabindex="0" aria-description=${aimHint} data-tip=${aimHint}
        @pointerdown=${this.pointer} @pointermove=${this.pointer} @pointerup=${this.pointer}
        @pointercancel=${this.pointer} @lostpointercapture=${this.pointer} @keydown=${this.key}></div>
    </div>
    <div class="readings" role="group" aria-label="Peak incident light on the falling sheet">
      <b class="legend">Peak on curtain</b>
      ${fixtures.map(id => html`<span class=${id}></span>`)}
    </div>`
  }
}
customElements.define('beam-stage', BeamStage)
