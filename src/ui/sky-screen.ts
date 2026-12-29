import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import { html, nothing } from 'lit'
import { skySpan, SkyMonitor, type SkyFeed, type SkyFrame } from '@waterfallsim/studio/graphics/sky-monitor'
import { wrapDegrees } from '@waterfallsim/studio/scene/orrery'
import { hasPanorama } from '@waterfallsim/studio/scene/skybox-programs'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/sky-screen.css'

type Grab = {
  input: HTMLInputElement
  id: number
  x: number
  y: number
  width: number
  height: number
  original: Settings
  yaw: GestureAxis
  rise: GestureAxis
  angle: number
  heightValue: number
}
const xAt = (azimuth: number) => `${(0.5 + azimuth / 360) * 100}%`
const readout = (n: number) => `${Math.round(n)}°`
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

const tape = html`<div class="tape" aria-hidden="true">
  ${[-135, -90, -45, 0, 45, 90, 135].map((a) => html`<span style=${`left:${xAt(a)}`}>${a}°</span>`)}
</div>`

/** The render loop pushes only to a visible, connected screen. Keep its
 * changing camera and drift readouts separate from the editable knobs. */
class SkyScreen extends ScenePart {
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
  private unwatch?: () => void

  override connectedCallback() {
    super.connectedCallback()
    this.unwatch = watchMeter(this, visible => {
      this.visible = visible
      this.connect()
    })
    document.addEventListener('visibilitychange', this.connect)
    window.addEventListener('blur', this.release)
  }
  override disconnectedCallback() {
    this.unwatch?.()
    delete this.unwatch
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

  private get movable() {
    const s = this.live
    const alt = this.watchSky && !this.failed ? this.frame?.elevation : undefined
    return hasPanorama(s) && !(s.backdrop === 'Landscape' && s.orreryEnabled &&
      alt !== undefined && Math.sin(alt * Math.PI / 180) <= -.06)
  }
  private valid({ original }: Grab) {
    return original.backdrop === this.settings.backdrop && this.movable
  }
  private start(e: PointerEvent) {
    if (this.grab || !e.isPrimary || e.button !== 0 || e.ctrlKey) return e.preventDefault()
    const input = e.currentTarget as HTMLInputElement
    const picture = this.renderRoot.querySelector('.picture')?.getBoundingClientRect()
    if (!picture?.width || !picture.height) return
    const { width, height } = picture
    e.preventDefault()
    input.focus({ preventScroll: true })
    this.gestures.capture(e, this.release)
    const s = this.settings
    this.grab = {
      input,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      width,
      height,
      original: s,
      yaw: new GestureAxis(s.skyYaw),
      rise: new GestureAxis(s.skyRise),
      angle: s.skyYaw,
      heightValue: s.skyRise,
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
    // The texture samples world bearing + yaw, so the photograph follows
    // the hand when moving right subtracts from the texture offset.
    const change: Partial<Settings> = {}
    const { skyYaw, skyRise } = this.settings
    if (dx && this.hands.begin(e, 'skyYaw', skyYaw)) {
      if (!g.yaw.tracks(skyYaw)) g.angle = skyYaw
      g.angle = wrapDegrees(g.angle - dx)
      change.skyYaw = g.yaw.move(Number(g.angle.toFixed(1)), skyYaw)
    }
    if (dy && this.hands.begin(e, 'skyRise', skyRise)) {
      if (!g.rise.tracks(skyRise)) g.heightValue = skyRise
      const [, low, high] = controls.skyRise
      g.heightValue = clamp(g.heightValue + dy / 180, low, high)
      change.skyRise = g.rise.move(Number(g.heightValue.toFixed(2)), skyRise)
    }
    this.edit(change)
  }
  private edit(change: Partial<Settings>) {
    const patch: Partial<Settings> = {}
    for (const key of ['skyYaw', 'skyRise'] as const) {
      const value = change[key]
      if (value === undefined || value === this.settings[key]) continue
      this.hands.move(key, value)
      patch[key] = value
    }
    if (patch.skyYaw !== undefined || patch.skyRise !== undefined) emit(this, 'tune', patch)
  }
  private readonly release = (event?: Event) => {
    if (event instanceof PointerEvent && event.pointerId !== this.grab?.id) return
    const g = this.grab
    this.hands.end('skyYaw')
    this.hands.end('skyRise')
    delete this.grab
    if (g?.input.hasPointerCapture(g.id)) g.input.releasePointerCapture(g.id)
  }
  private cancel(event?: PointerEvent) {
    if (event && event.pointerId !== this.grab?.id) return
    const g = this.grab
    this.release()
    if (!g || !this.valid(g)) return
    this.edit({ skyYaw: g.yaw.cancel(this.settings.skyYaw), skyRise: g.rise.cancel(this.settings.skyRise) })
  }
  private keydown(e: KeyboardEvent) {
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
    const [, low, high, step] = controls.skyRise
    const s = this.settings
    if (!this.hands.begin(e, dx ? 'skyYaw' : 'skyRise', dx ? s.skyYaw : s.skyRise)) return
    const turn = dx * (e.shiftKey ? controls.skyYaw[3] : 1)
    this.edit(dx
      ? { skyYaw: Number(wrapDegrees(s.skyYaw - turn).toFixed(1)) }
      : { skyRise: Number(clamp(s.skyRise + dy * step, low, high).toFixed(2)) })
  }
  private handle() {
    const [, min, max, step] = controls.skyYaw
    const s = this.settings
    const text = `${s.skyYaw}° rotation, ${s.skyRise} horizon shift`
    const help = 'Drag or use the arrows to slide the background. Shift makes smaller turns. Escape cancels a drag.'
    return html`<input type="range" class="plane" min=${min} max=${max}
      step=${step} .value=${String(s.skyYaw)} aria-label="Move panorama"
      aria-valuetext=${text} data-tip=${help} aria-description=${help}
      @pointerdown=${this.start} @pointermove=${this.move}
      @pointercancel=${this.cancel} @pointerup=${this.release} @lostpointercapture=${this.release}
      @keydown=${inputDispatcher.focused(this.keydown)}
      @input=${(e: Event) => {
        const input = e.currentTarget as HTMLInputElement
        // Chrome also moves a native range to wherever a finger lands.
        if (this.grab) input.valueAsNumber = s.skyYaw
        else this.edit({ skyYaw: input.valueAsNumber })
      }}>`
  }
  private gain(key: 'skyContrast' | 'skyPower') {
    const value = this.live[key]
    const [name, min, max] = controls[key]
    const text = `${value.toFixed(2)}×`
    const hint = `${name} after modulation · ${text}. Scale runs from ${min}× to ${max}×.`
    return html`<div class="meter" data-channel=${key} data-tip=${hint} role="meter" aria-label=${name}
        aria-valuetext=${text} aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${value}>
      <span>${key === 'skyContrast' ? 'Cont.' : 'Sky'}</span>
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
    const position = this.movable
    const viewHint = 'The triangle marks the camera’s direction in the 360° sky, before terrain and film.'
    return html`<div class="display">
      ${this.gain('skyContrast')}
      <div class="picture" style=${`--sky-aspect:360 / ${skySpan}`} ?data-idle=${!ready}>
        <canvas aria-hidden="true"></canvas>
        ${position ? this.handle() : nothing}
        ${!ready ? html`<span class="message">${unavailable ? 'Sky view needs WebGPU' : 'Waiting for sky'}</span>` : nothing}
      </div>
      <div class="scale" data-tip=${viewHint}>${tape}
        ${ready ? html`<i style=${`left:${xAt(frame.heading)}`}></i>` : nothing}
      </div>
      ${this.gain('skyPower')}
      <div class="ticker">
        <b data-mode=${mode}>${mode}</b>
        <span class="camera" data-tip=${viewHint}>▲ Cam ${ready ? readout(frame.heading) : '—'}</span>
        <span class="horizon">${position ? `Horizon ${s.skyRise.toFixed(2)}` : 'Fixed horizon'}</span>
        <span class="position" data-tip="Current sky rotation including drift.">
          ${position ? `Turn ${ready ? readout(wrapDegrees(frame.rotation)) : readout(s.skyYaw)}` : s.backdrop}
        </span>
      </div>
    </div>`
  }
}
customElements.define('sky-screen', SkyScreen)
