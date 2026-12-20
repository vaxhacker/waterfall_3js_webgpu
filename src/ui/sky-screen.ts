import { html, LitElement, nothing } from 'lit'
import { skySpan, skyTop, SkyMonitor, type SkyFeed, type SkyFrame } from '../gpu/sky-monitor'
import { wrapDegrees } from '../sim/orrery'
import { hasPanorama } from '../sim/skybox-programs'
import { controls, type Settings } from '../sim/settings'
import { emit } from './events'
import { foundation } from './foundation'
import { bowl } from './skybox-art'
import styles from './styles/sky-screen.css'

type Target = 'sun' | 'panorama'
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

  private valid({ target, original }: Grab) {
    return (
      original.backdrop === this.settings.backdrop &&
      (target === 'sun' ? !this.live.orreryEnabled : hasPanorama(this.live))
    )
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
      angle: target === 'sun' ? s.sun : s.skyYaw,
      heightValue: target === 'sun' ? s.elevation : s.skyRise,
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
    const sun = g.target === 'sun'
    if (dx) g.angle = wrapDegrees(g.angle + (sun ? dx : -dx))
    const [, low, high] = sun ? controls.elevation : controls.skyRise
    g.heightValue = clamp(g.heightValue + (sun ? dy : dy / 180), low, high)
    const change: Partial<Settings> = {}
    if (dx) change[sun ? 'sun' : 'skyYaw'] = Number(g.angle.toFixed(sun ? 0 : 1))
    if (dy) change[sun ? 'elevation' : 'skyRise'] = Number(g.heightValue.toFixed(sun ? 0 : 2))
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
    const { sun, elevation, skyYaw, skyRise } = g.original
    this.edit(g.target === 'sun' ? { sun, elevation } : { skyYaw, skyRise })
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
    const s = this.settings
    if (target === 'sun') {
      const [, low, high] = controls.elevation
      this.edit(dx ? { sun: wrapDegrees(s.sun + dx) } : { elevation: clamp(s.elevation + dy, low, high) })
    } else {
      const [, low, high] = controls.skyRise
      this.edit(
        dx
          ? { skyYaw: Number(wrapDegrees(s.skyYaw - dx * (e.shiftKey ? 0.1 : 1)).toFixed(1)) }
          : { skyRise: Number(clamp(s.skyRise + dy * 0.01, low, high).toFixed(2)) },
      )
    }
  }
  private handle(target: Target, point = false) {
    const sun = target === 'sun'
    const key = sun ? 'sun' : 'skyYaw'
    const [, min, max, step] = controls[key]
    const s = this.settings
    const text = sun
      ? `${s.sun}° azimuth, ${s.elevation}° elevation`
      : `${s.skyYaw}° rotation, ${s.skyRise} horizon shift`
    const help =
      (sun
        ? 'Drag or use the arrows to move the scene light.'
        : 'Drag or use the arrows to slide the panorama horizontally and vertically.') +
      ' Hold Shift for fine changes. Escape cancels a drag.'
    return html`<input type="range" class=${point ? 'point' : 'plane'} min=${min} max=${max}
      step=${step} .value=${String(s[key])} aria-label=${sun ? 'Place light' : 'Move panorama'}
      aria-valuetext=${text} data-tip=${help} aria-description=${help}
      @pointerdown=${(e: PointerEvent) => this.start(e, target)} @pointermove=${this.move}
      @pointercancel=${this.cancel} @pointerup=${this.release} @lostpointercapture=${this.release}
      @keydown=${(e: KeyboardEvent) => this.keydown(e, target)}
      @input=${(e: Event) => this.edit({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>`
  }

  protected override render() {
    const s = this.live
    const unavailable = !this.watchSky || this.failed
    const frame = unavailable ? undefined : this.frame
    const ready = !!frame
    const mode = unavailable ? 'Offline' : !frame ? 'Starting' : this.running ? 'Live' : 'Paused'
    const orbit = s.orreryEnabled
    const az = frame?.azimuth ?? s.sun,
      alt = frame?.elevation ?? s.elevation
    const photo =
      hasPanorama(s) && !(s.backdrop === 'Landscape' && orbit && Math.sin((alt * Math.PI) / 180) <= -0.06)
    const point = !orbit || (ready && alt >= 0)
    const instruction = orbit
      ? photo
        ? 'Drag sky · Orrery guides light'
        : 'Orrery guides light'
      : photo
        ? 'Drag sky or ◎ light'
        : 'Drag anywhere to move light'
    const action = photo ? this.handle('panorama') : !orbit ? this.handle('sun') : nothing
    const position = `--x:${xAt(az)};--y:${yAt(alt)}`
    const viewHint = 'The triangle marks the camera’s direction in the 360° sky, before terrain and film.'
    return html`<div class="display">
      <div class="picture" style=${position} ?data-idle=${!ready}>
        <canvas aria-hidden="true"></canvas>
        ${bowl}
        ${action}
        ${!ready ? html`<span class="message">${unavailable ? 'Sky view needs WebGPU' : 'Waiting for sky'}</span>` : nothing}
        ${photo && !orbit ? this.handle('sun', true) : nothing}
        ${
          point
            ? html`<div class="target" ?data-locked=${orbit}>
          <svg viewBox="-21 -21 42 42" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">
            <circle r="12"/><path d="M-20 0H-8M8 0H20M0-20V-8M0 8V20"/>
          </svg>
        </div>`
            : nothing
        }
      </div>
      <div class="scale" data-tip=${viewHint}>${tape}
        ${ready ? html`<i style=${`left:${xAt(frame.heading)}`}></i>` : nothing}
      </div>
      <div class="ticker">
        <b data-mode=${mode}>${mode}</b>
        <span class="camera" data-tip=${viewHint}>▲ Cam ${ready ? readout(frame.heading) : '—'}</span>
        <span class="hint">${instruction}</span>
        <span class="position">${photo ? `Turn ${ready ? readout(wrapDegrees(frame.rotation)) : '—'}` : 'Landscape'}</span>
        <span class="feed" data-tip=${viewHint}>360° · Pre-film</span>
      </div>
    </div>`
  }
}
customElements.define('sky-screen', SkyScreen)
