import { html, LitElement } from 'lit'
import { type CircuitClock, fixtureColor } from '../../../simulation/light/beams/ballast'
import { aimPoint, beamMeter } from '../../../simulation/light/beams/beam-meter'
import { fixtures } from '../../../simulation/light/beams/lighting'
import { emit } from '../../controls/events'
import type { Lamp, LightPatch } from '../../../simulation/light/beams/light-edit'
import type { Settings } from '../../../simulation/settings/settings'
import type { CameraRig } from '../../../simulation/camera/camera'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import type { DesignTransit } from '../../../simulation/water/designer/designer-flow'
import { curtain, diagram, swatch, target } from './beam-diagram'
import { requiredElements } from '../../controls/required-element'
import { VisibleMeter } from '../../controls/visible-meter'
import styles from './beam-stage.css'

export type BeamClock = () => Readonly<CircuitClock> | undefined
export const lampColor = (s: Settings, lamp: Lamp) => swatch(fixtureColor(s, lamp))
const format = (v: number) => v ? v < .001 ? '<.001' : v.toFixed(v < .1 ? 3 : v < 10 ? 2 : 1) : '0'
const names = { key: 'Key', fill: 'Fill', rim: 'Rim' }
const aimHint = 'Drag to aim at the nearest point on the mean waterfall. Arrow keys move the target, Shift moves faster, Home returns to center and Escape cancels. Power stays unchanged.'
const idleClock = { ballastTurns: 0, restartTurns: 0 }

class BeamStage extends LitElement {
  static override properties = {
    settings: { attribute: false }, base: { attribute: false }, lamp: {}, running: { type: Boolean },
    watchVideo: { attribute: false }, rig: { attribute: false }, readTransit: { attribute: false },
    readTime: { attribute: false }, readClock: { attribute: false },
  }
  static override styles = styles
  declare settings: Settings
  declare base?: Settings
  declare lamp: Lamp
  declare running?: boolean
  declare readTime?: () => number
  declare readClock?: BeamClock
  declare watchVideo?: VideoFeed
  declare rig?: CameraRig
  declare readTransit?: () => DesignTransit
  private feed: VideoFeed | undefined
  private release: (() => void) | undefined
  private pad!: HTMLElement
  private drag?: { pointer: number, id: Lamp, original: LightPatch }
  private cursor = { u: 0, t: .5 }
  private sun!: HTMLElement
  private moon!: HTMLElement
  private meters!: HTMLElement[]
  private dirty = true
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly meter = new VisibleMeter(this, 100, () => {
    if (this.dirty) this.draw()
    const s = this.settings
    return !!this.running && !!this.readTime && !this.reduced.matches && (
      !this.watchVideo || !!s.keyPower || !!s.fillPower || !!s.rimPower ||
      !!s.orreryEnabled || !!(s.moon && s.moonSpeed))
  }, () => this.draw())

  override connectedCallback() {
    super.connectedCallback()
    this.dirty = true
    this.requestUpdate()
    this.reduced.addEventListener('change', this.refresh)
  }
  override disconnectedCallback() {
    this.finish()
    this.release?.()
    this.release = this.feed = undefined
    this.reduced.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  protected override willUpdate() {
    this.dirty = true
  }
  protected override firstUpdated() {
    const element = requiredElements(this.renderRoot)
    this.pad = element('.target')
    this.sun = element('.sun')
    this.moon = element('.moon')
    this.meters = fixtures.map(id => element(`.readings .${id}`))
  }
  protected override updated() {
    if (this.drag && this.drag.id !== this.lamp) this.finish()
    if (!this.isConnected || this.feed === this.watchVideo) return
    this.release?.()
    this.feed = this.watchVideo
    this.release = this.feed?.(requiredElements(this.renderRoot)('canvas'))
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
    if (this.watchVideo && !this.rig) return
    const sheet = curtain(this.settings, this.readTime?.() ?? 0, this.readTransit?.())
    const hit = target(sheet, .5 + u / 2, t, this.watchVideo ? this.rig : undefined)
    this.cursor = { u, t }
    this.pad.style.setProperty('--tx', `${50 + 50 * u}%`)
    this.pad.style.setProperty('--ty', `${100 * t}%`)
    this.pad.toggleAttribute('data-miss', !hit)
    if (!hit) return
    const patch = aimPoint(s, id, hit)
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
    this.dirty = false
    const s = this.settings
    const seconds = this.readTime?.() ?? 0
    const sheet = curtain(s, seconds, this.readTransit?.())
    const data = beamMeter(s, seconds, this.readClock?.() ?? idleClock, this.reduced.matches, sheet.trace)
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
    for (const [i, light] of data.lights.entries()) {
      const el = this.meters[i]
      if (!el) continue
      const level = light.power ? `${format(light.peak)}×` : 'Off'
      text(el, `${light.id}  ${level}`)
      el.style.setProperty('--meter', swatch(light.color))
      el.style.setProperty('--level', `${100 * Math.sqrt(light.peak / (.45 + light.peak))}%`)
      el.dataset.tip = `Power ${light.power.toFixed(1)}. Peak incident light on the mean sheet, before material and shadowing.`
    }
    this.pad.setAttribute('aria-label', `Aim ${this.lamp} light on curtain · ${s[`${this.lamp}Azimuth`].toFixed(0)}° azimuth, ${s[`${this.lamp}Tilt`].toFixed(0)}° elevation`)
    if (!this.watchVideo) diagram(requiredElements(this.renderRoot)('canvas'), data, sheet)
  }
  protected override render() {
    const s = this.settings
    const status = this.watchVideo ? this.running ? 'Live scene' : 'Paused scene' : 'Mean sheet'
    return html`<div class="sky">
      <span class="sun"></span>
      <b data-tip=${s.orreryEnabled ? 'Orrery drives positions, daylight and eclipses.' : 'Manual sky positions and phases. The Moon follows its manual speed.'}>
        ${status}
      </b>
      <span class="moon"></span>
    </div>
    <div class="diagram">
      ${this.watchVideo
        ? html`<canvas width="640" height="360" role="img" aria-label="Scene output"></canvas>`
        : html`<canvas width="640" height="360" role="img" aria-label="Front elevation of mean water surface"></canvas>`}
      <div class="target" role="group" tabindex="0" aria-description=${aimHint} data-tip=${aimHint}
        @pointerdown=${this.pointer} @pointermove=${this.pointer} @pointerup=${this.pointer}
        @pointercancel=${this.pointer} @lostpointercapture=${this.pointer} @keydown=${this.key}></div>
      ${fixtures.map(id => html`<button type="button" data-id=${id} style=${`--led:${lampColor(s, id)}`}
        aria-label=${`Select ${names[id]}`} aria-pressed=${id === this.lamp} ?data-lit=${!!s[`${id}Power`]}
        data-tip=${`Select ${names[id]} · ${s[`${id}Power`] ? 'On' : 'Off'}`}
        @click=${() => emit(this, 'select-fixture', id)}>${names[id].charAt(0)}</button>`)}
    </div>
    <div class="readings" role="group" aria-label="Peak incident light on the falling sheet">
      <b class="legend">Peak on curtain</b>
      ${fixtures.map(id => html`<span class=${id}></span>`)}
    </div>`
  }
}
customElements.define('beam-stage', BeamStage)
