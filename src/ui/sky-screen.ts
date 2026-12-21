import { html, LitElement, nothing } from 'lit'
import { skySpan, skyTop, SkyMonitor, type SkyFeed, type SkyFrame } from '../gpu/sky-monitor'
import { wrapDegrees } from '../sim/orrery'
import { hasPanorama } from '../sim/skybox-programs'
import { controls, type Settings } from '../sim/settings'
import { emit } from './events'
import { foundation } from './foundation'
import { bowl } from './skybox-art'
import styles from './styles/sky-screen.css'

const axes = {
  sun: ['sun', 'elevation', 'Place light'],
  B: ['sunBAzimuth', 'sunBAlt', 'Place second sun'],
  C: ['sunCAzimuth', 'sunCAlt', 'Place third sun'],
  panorama: ['skyYaw', 'skyRise', 'Move panorama'],
} as const
type Target = keyof typeof axes
type Grab = {
  target: Target
  input: HTMLInputElement
  id: number
  x: number
  y: number
  width: number
  height: number
  original: Settings
  angle: number
  heightValue: number
}
const xAt = (azimuth: number) => `${(0.5 + azimuth / 360) * 100}%`
const yAt = (altitude: number) => `${((skyTop - altitude) / skySpan) * 100}%`
const readout = (n: number) => `${Math.round(n)}°`
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

const tape = html`<div class="tape" aria-hidden="true">
  ${[-135, -90, -45, 0, 45, 90, 135].map((a) => html`<span style=${`left:${xAt(a)}`}>${a}°</span>`)}
</div>`

/** The render loop pushes only to a visible, connected screen. Keep its
 * changing camera and light readouts separate from the editable knobs. */
class SkyScreen extends LitElement {
  static override properties = {
    settings: { attribute: false },
    live: { attribute: false },
    running: { type: Boolean },
    watchSky: { attribute: false },
    // A changed sky image alone does not require any DOM work.
    frame: {
      state: true,
      hasChanged: (a?: SkyFrame, b?: SkyFrame) => {
        if (!a || !b) return a !== b
        return (
          a.azimuth !== b.azimuth ||
          a.elevation !== b.elevation ||
          a.heading !== b.heading ||
          Math.round(a.rotation) !== Math.round(b.rotation)
        )
      },
    },
    failed: { state: true },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare live: Settings
  declare running?: boolean
  declare watchSky?: SkyFeed
  declare private frame: SkyFrame | undefined
  declare private failed: boolean
  private grab?: Grab
  private monitor?: SkyMonitor
  private visible = false
  private active?: SkyFeed
  private playing: boolean | undefined
  private unsubscribe?: () => void
  private readonly observer = new IntersectionObserver((entries) => {
    this.visible = !!entries.at(-1)?.isIntersecting
    this.connect()
  })

  override connectedCallback() {
    super.connectedCallback()
    this.observer.observe(this)
    document.addEventListener('visibilitychange', this.connect)
    window.addEventListener('blur', this.release)
  }
  override disconnectedCallback() {
    this.observer.disconnect()
    this.visible = false
    document.removeEventListener('visibilitychange', this.connect)
    window.removeEventListener('blur', this.release)
    this.release()
    this.connect()
    this.monitor?.close()
    delete this.monitor
    super.disconnectedCallback()
  }
  protected override updated() {
    if (this.grab && !this.valid(this.grab)) this.release()
    this.connect()
  }

  private readonly connect = () => {
    const watch = this.isConnected && this.visible && !document.hidden ? this.watchSky : undefined
    // Pausing can stop the render loop between monitor updates. Resample
    // the final submitted map once without asking the stage to redraw.
    if (watch === this.active && this.playing === this.running) return
    this.playing = this.running
    this.unsubscribe?.()
    delete this.active
    delete this.unsubscribe
    if (!watch) {
      this.release()
      return
    }
    const canvas = this.renderRoot.querySelector('canvas')
    if (!canvas) return
    this.monitor ??= new SkyMonitor(canvas, (frame) => {
      this.frame = frame
      this.failed = !frame
    })
    this.active = watch
    this.unsubscribe = watch(this.monitor)
  }

  private fixedStar(id: 'B' | 'C') {
    return this.live[`sun${id}Power`] > 0 && !(this.live.orreryEnabled && this.live[`sun${id}Track`])
  }
  private valid({ target, original }: Grab) {
    if (original.backdrop !== this.settings.backdrop) return false
    if (target === 'sun') return !this.live.orreryEnabled && !!this.settings.sunlight
    if (target === 'panorama') return hasPanorama(this.live)
    return this.fixedStar(target)
  }
  private start(e: PointerEvent, target: Target) {
    if (this.grab || !e.isPrimary || e.button !== 0) return
    const input = e.currentTarget as HTMLInputElement
    const picture = this.renderRoot.querySelector('.picture')?.getBoundingClientRect()
    if (!picture?.width || !picture.height) return
    const { width, height } = picture
    e.preventDefault()
    input.focus({ preventScroll: true })
    input.setPointerCapture(e.pointerId)
    const s = this.settings
    this.grab = {
      target,
      input,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      width,
      height,
      original: s,
      angle: s[axes[target][0]],
      heightValue: s[axes[target][1]],
    }
  }
  private move(e: PointerEvent) {
    const g = this.grab
    if (!g || g.id !== e.pointerId || !this.valid(g)) return
    const fine = e.shiftKey ? 0.1 : 1
    const dx = ((e.clientX - g.x) / g.width) * 360 * fine
    const dy = ((g.y - e.clientY) / g.height) * skySpan * fine
    g.x = e.clientX
    g.y = e.clientY
    const [x, y] = axes[g.target]
    const pan = g.target === 'panorama'
    if (dx) g.angle = wrapDegrees(g.angle + (pan ? -dx : dx))
    const [, low, high] = controls[y]
    g.heightValue = clamp(g.heightValue + (pan ? dy / 180 : dy), low, high)
    const change: Partial<Settings> = {}
    const precision = g.target === 'sun' ? 0 : 1
    if (dx) change[x] = Number(g.angle.toFixed(precision))
    if (dy) change[y] = Number(g.heightValue.toFixed(pan ? 2 : precision))
    this.edit(change)
  }
  private edit(change: Partial<Settings>) {
    const keys = Object.keys(change) as (keyof Settings)[]
    if (keys.some((key) => this.settings[key] !== change[key])) emit(this, 'tune', change)
  }
  private readonly release = () => {
    const g = this.grab
    delete this.grab
    if (g?.input.hasPointerCapture(g.id)) g.input.releasePointerCapture(g.id)
  }
  private cancel() {
    const g = this.grab
    this.release()
    if (!g || !this.valid(g)) return
    const [x, y] = axes[g.target]
    this.edit({ [x]: g.original[x], [y]: g.original[y] })
  }
  private keydown(e: KeyboardEvent, target: Target) {
    if (e.key === 'Escape' && this.grab) {
      e.stopPropagation()
      e.preventDefault()
      this.cancel()
      return
    }
    const dx = +(e.key === 'ArrowRight') - +(e.key === 'ArrowLeft')
    const dy = +(e.key === 'ArrowUp') - +(e.key === 'ArrowDown')
    if (!dx && !dy) return
    e.preventDefault()
    e.stopPropagation()
    const [x, y] = axes[target]
    const [, low, high, step] = controls[y]
    const s = this.settings
    const turn = (target === 'panorama' ? -dx : dx) * (e.shiftKey ? controls[x][3] : 1)
    this.edit(dx
      ? { [x]: Number(wrapDegrees(s[x] + turn).toFixed(1)) }
      : { [y]: Number(clamp(s[y] + dy * step, low, high).toFixed(2)) })
  }
  private handle(target: Target, point = false) {
    const [key, height, label] = axes[target]
    const [, min, max, step] = controls[key]
    const s = this.settings
    const text = target === 'panorama'
      ? `${s.skyYaw}° rotation, ${s.skyRise} horizon shift`
      : `${s[key]}° azimuth, ${s[height]}° elevation`
    const direction = target === 'panorama'
      ? 'Drag or use the arrows to slide the panorama horizontally and vertically.'
      : 'Drag or use the arrows to position this light.'
    const help = `${direction} Hold Shift for fine changes. Escape cancels a drag.`
    return html`<input type="range" class=${point ? 'point' : 'plane'} min=${min} max=${max}
      step=${step} .value=${String(s[key])} aria-label=${label}
      aria-valuetext=${text} data-tip=${help} aria-description=${help}
      @pointerdown=${(e: PointerEvent) => this.start(e, target)} @pointermove=${this.move}
      @pointercancel=${this.cancel} @pointerup=${this.release} @lostpointercapture=${this.release}
      @keydown=${(e: KeyboardEvent) => this.keydown(e, target)}
      @input=${(e: Event) => this.edit({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>`
  }
  private reticle(target: Exclude<Target, 'panorama'>, az: number, alt: number, locked = false, handle = true) {
    return html`<div class="marker" data-sun=${target} style=${`--x:${xAt(az)};--y:${yAt(alt)}`}>
      ${handle && !locked ? this.handle(target, true) : nothing}
      <div class="target" ?data-locked=${locked}>
        <svg viewBox="-21 -21 42 42" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">
          <circle r="12"/><path d="M-20 0H-8M8 0H20M0-20V-8M0 8V20"/>
        </svg>
        ${target !== 'sun' ? html`<small aria-hidden="true">${target}</small>` : nothing}
      </div>
    </div>`
  }
  private companion(id: 'B' | 'C') {
    // A tracked companion's authored angles are day-zero coordinates.
    // Only offer a position handle when these match the rendered disc.
    if (!this.fixedStar(id)) return nothing
    const [x, y] = axes[id]
    const alt = this.live[y]
    if (alt < skyTop - skySpan && this.grab?.target !== id) return nothing
    return this.reticle(id, this.live[x], Math.max(skyTop - skySpan, alt))
  }

  private gain(key: 'sunlight' | 'skyPower') {
    const value = this.live[key]
    const [name, min, max] = controls[key]
    const text = `${value.toFixed(2)}×`
    const hint = `${name} after modulation · ${text}. Scale runs from ${min}× to ${max}×.`
    return html`<div class="meter" data-channel=${key} data-tip=${hint} role="meter" aria-label=${name}
        aria-valuetext=${text} aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${value}>
      <span>${key === 'sunlight' ? 'Sun' : 'Sky'}</span>
      <div class="ladder" style=${`--gain:${(value - min) / (max - min) * 100}%`}></div>
      <span>${text}</span>
    </div>`
  }
  protected override render() {
    const s = this.live
    const unavailable = !this.watchSky || this.failed
    const frame = unavailable ? undefined : this.frame
    const ready = !!frame
    const mode = unavailable ? 'Offline' : !ready ? 'Starting' : this.running ? 'Live' : 'Paused'
    const orbit = s.orreryEnabled
    const az = frame?.azimuth ?? s.sun
    const alt = frame?.elevation ?? s.elevation
    const photo = hasPanorama(s) &&
      !(s.backdrop === 'Landscape' && orbit && Math.sin((alt * Math.PI) / 180) <= -0.06)
    const manual = !orbit && this.settings.sunlight > 0
    const action = photo ? this.handle('panorama') : manual ? this.handle('sun') : nothing
    const viewHint = 'The triangle marks the camera’s direction in the 360° sky, before terrain and film.'
    const sunHint = orbit ? 'Orrery sets the sun’s actual bearing and altitude.' : 'Sun azimuth and elevation.'
    return html`<div class="display">
      ${this.gain('sunlight')}
      <div class="picture" ?data-idle=${!ready}>
        <canvas aria-hidden="true"></canvas>
        ${bowl}
        ${action}
        ${!ready ? html`<span class="message">${unavailable ? 'Sky view needs WebGPU' : 'Waiting for sky'}</span>` : nothing}
        ${manual || (orbit && ready && alt >= 0) ? this.reticle('sun', az, alt, orbit, photo) : nothing}
        ${this.companion('B')}${this.companion('C')}
      </div>
      <div class="scale" data-tip=${viewHint}>${tape}
        ${ready ? html`<i style=${`left:${xAt(frame.heading)}`}></i>` : nothing}
      </div>
      ${this.gain('skyPower')}
      <div class="ticker">
        <b data-mode=${mode}>${mode}</b>
        <span class="camera" data-tip=${viewHint}>▲ Cam ${ready ? readout(frame.heading) : '—'}</span>
        <span class="light" data-tip=${sunHint}>${orbit ? 'Orrery' : 'Sun'}
          ${orbit && !ready ? '—' : `${readout(az)} / ${readout(alt)}`}</span>
        <span class="position" data-tip="Current sky rotation including drift.">
          ${photo ? `Turn ${ready ? readout(wrapDegrees(frame.rotation)) : readout(s.skyYaw)}` : 'Landscape'}
        </span>
        <slot></slot>
      </div>
    </div>`
  }
}
customElements.define('sky-screen', SkyScreen)
