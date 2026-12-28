import { html, LitElement } from 'lit'
import { coats, markings, palettes, patterns, type Coat } from '../../sim/felis/coat'
import { actions, blinkAt, catPose, cycle, type Action } from '../../sim/felis/pose'
import { VisibleMeter } from '../visible-meter'
import { Plate } from './plate'
import { eyeColors } from './portrait'
import { views, type Study } from './skin'
import { drawCat, home, targets, type Camera, type Target } from './specimen'
import styles from './studio.css'

const speeds = ['0.1×', '0.25×', '0.5×', '1×'] as const
const initial = (): Study => ({
  view: 'Coat', time: .106, coat: coats[4]!, eyes: eyeColors.Hazel, length: .88,
  wet: 0, wind: .12, light: .57, claws: 0, close: 0, gaze: 0,
})
const pose = (target: Target): Camera => ({
  ...home, target,
  yaw: target === 'Portrait' ? 82 : target === 'Right eye' ? 73 : target === 'Forepaw' ? 37 : home.yaw,
  pitch: target === 'Forepaw' ? -37 : target === 'Portrait' || target === 'Right eye' ? 1 : home.pitch,
})
const range = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))

/** An isolated study clock. Changing a specimen never touches a saved waterfall. */
export class FelisStudio extends LitElement {
  static override styles = styles
  static override properties = { preview: { attribute: false } }
  declare preview?: boolean
  private study = initial()
  private camera = pose('Body')
  private action: Action = 'Walk'
  private playing = false
  private look = 32
  private blink = true
  private speed = 1
  private previous = 0
  private drag?: { x: number, y: number, yaw: number, pitch: number } | undefined
  private plate: Plate | undefined
  private readonly meter = new VisibleMeter(this, 40, () => this.playing && !this.preview, () => {
    const now = performance.now()
    if (this.previous) this.study.time += Math.min(.15, (now - this.previous) / 1000) * this.speed
    this.previous = now
    this.requestUpdate()
  }, () => { this.previous = 0 })
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.plate = undefined
    this.drag = undefined
  }
  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  protected override updated() {
    if (!this.meter.shown) {
      this.meter.deferUntilShown()
      return
    }
    const canvas = this.renderRoot.querySelector('canvas')!
    const width = this.camera.pixel ? 320 : this.preview ? 344 : this.playing || this.drag ? 384 : 960
    const height = width * .625
    if (width !== this.plate?.width) {
      this.plate = new Plate(width, height)
      canvas.width = width
      canvas.height = height
    }
    const cat = catPose(this.study.time, this.action, this.look)
    const close = this.blink ? Math.max(this.study.close, blinkAt(this.study.time)) : this.study.close
    drawCat(this.plate, cat, { ...this.study, close }, this.camera)
    canvas.getContext('2d')?.putImageData(new ImageData(this.plate.pixels, width, height), 0, 0)
  }
  private redraw() { this.requestUpdate() }
  private framePart(target: Target) {
    this.camera = { ...pose(target), pixel: this.camera.pixel }
    if (target === 'Portrait' || target === 'Right eye') this.camera.yaw -= this.look
    this.redraw()
  }
  private get period() { return this.action === 'Stalk' ? 1.22 : cycle }
  private seek(t: number) {
    this.playing = false
    this.study.time = Math.max(0, t)
    this.redraw()
  }
  private down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    const { yaw, pitch } = this.camera
    this.drag = { x: e.clientX, y: e.clientY, yaw, pitch }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  private move(e: PointerEvent) {
    if (!this.drag || !e.isPrimary) return
    const { x, y, yaw, pitch } = this.drag
    this.camera.yaw = ((yaw + (e.clientX - x) * .52 + 5580) % 360) - 180
    this.camera.pitch = range(pitch + (e.clientY - y) * .45, -89, 89)
    this.redraw()
  }
  private coat(key: 'tone' | 'pattern' | 'marking', value: string) {
    const next = { ...this.study.coat, [key]: value }
    this.study.coat = coats.find(c => c.tone === next.tone && c.pattern === next.pattern && c.marking === next.marking)!
    if (key === 'pattern' && value === 'Point') this.study.eyes = eyeColors.Ice
  }
  private select<T extends string>(label: string, list: readonly T[], value: T, set: (v: T) => void) {
    return html`<label>${label}<select @change=${(e: Event) => {
      set((e.target as HTMLSelectElement).value as T)
      this.redraw()
    }}>${list.map(v => html`<option .selected=${value === v}>${v}</option>`)}</select></label>`
  }
  private slider(label: string, value: number, set: (v: number) => void, min = 0, max = 1, step = .01, unit = '%') {
    const text = unit === '%' ? Math.round(value * 100) : +value.toFixed(2)
    return html`<label class="slider"><span>${label}</span><output>${text}${unit}</output>
      <input type="range" aria-label=${label} min=${min} max=${max} step=${step} .value=${String(value)}
       @input=${(e: Event) => { set((e.target as HTMLInputElement).valueAsNumber); this.redraw() }}></label>`
  }
  private next(delta: number) {
    this.study.coat = coats[(coats.indexOf(this.study.coat) + coats.length + delta) % coats.length]!
    this.redraw()
  }
  protected override render() {
    const s = this.study, camera = this.camera, c: Coat = s.coat
    const eye = (Object.keys(eyeColors) as (keyof typeof eyeColors)[]).find(k => eyeColors[k] === s.eyes)!
    const phase = s.time / this.period % 1
    return html`
    <header><b>FELIS</b><span>Felis catus</span>
      <button @click=${() => { this.playing = false; this.action = 'Walk'; this.study = initial(); this.look = 32; this.blink = true; this.speed = 1; this.camera = pose('Body'); this.redraw() }}>Reset</button>
    </header>
    <main>
      <section>
        <div class="bar">
          ${this.select('Focus', targets, camera.target, v => this.framePart(v))}
          ${this.select('View', views, s.view, v => { s.view = v })}
          <button aria-pressed=${camera.pixel} @click=${() => { camera.pixel = !camera.pixel; this.redraw() }}>8-bit</button>
        </div>
        <div class="frame">
          <canvas width="480" height="300" class=${camera.pixel ? 'pixels' : ''} role="img"
            aria-label=${[c.tone, c.pattern, c.marking, this.action, camera.target, s.view].join(', ')}
            @pointerdown=${this.down} @pointermove=${this.move}
            @lostpointercapture=${() => { this.drag = undefined; this.redraw() }}></canvas>
          <small>${s.view === 'RGB bands' ? 'False color · RGB luminance' : s.view === 'Rig' ? 'Skeleton · amber marks support' : 'Drag to orbit'}</small>
        </div>
        <div class="three">
          ${this.slider('Orbit', camera.yaw, v => { camera.yaw = v }, -180, 180, 1, '°')}
          ${this.slider('Tilt', camera.pitch, v => { camera.pitch = v }, -89, 89, 1, '°')}
          ${this.slider('Zoom', camera.zoom, v => { camera.zoom = v }, .5, 5, .05, '×')}
        </div>
        <div class="bar">
          <button class="play" aria-pressed=${this.playing} @click=${() => { this.playing = !this.playing; this.redraw() }}>${this.playing ? 'Pause' : 'Play'}</button>
          ${this.select('Study', actions, this.action, v => { this.action = v; this.seek(0) })}
          ${this.select('Speed', speeds, speeds.find(v => parseFloat(v) === this.speed) ?? '1×', v => { this.speed = parseFloat(v) })}
        </div>
        <div class="scrub">
          <button aria-label="Previous frame" @click=${() => this.seek(s.time < 1 / 60 ? this.period - 1 / 60 : s.time - 1 / 60)}>−</button>
          ${this.slider('Cycle', phase, v => this.seek((Math.floor(s.time / this.period) + Math.min(.99999, v)) * this.period), 0, 1, .001)}
          <button aria-label="Next frame" @click=${() => this.seek(s.time + 1 / 60)}>+</button>
        </div>
      </section>
      <aside>
        <div class="index"><button aria-label="Previous coat" @click=${() => this.next(-1)}>‹</button>
          <strong>Coat ${String(coats.indexOf(c) + 1).padStart(3, '0')} / ${coats.length}</strong>
          <button aria-label="Next coat" @click=${() => this.next(1)}>›</button></div>
        <div class="swatches">${palettes.map(([name, color]) => html`
          <button aria-label=${name} title=${name} aria-pressed=${name === c.tone} style=${'--sample:#' + color.toString(16).padStart(6, '0')}
          @click=${() => { this.coat('tone', name); this.redraw() }}></button>`)}</div>
        <div class="two">
          ${this.select('Pigment', palettes.map(p => p[0]), c.tone, v => this.coat('tone', v))}
          ${this.select('Pattern', patterns, c.pattern, v => this.coat('pattern', v))}
          ${this.select('White', markings, c.marking, v => this.coat('marking', v))}
          ${this.select('Iris', Object.keys(eyeColors) as (keyof typeof eyeColors)[], eye, v => { s.eyes = eyeColors[v] })}
        </div>
        <h3>Groom</h3>
        ${this.slider('Hair length', s.length, v => { s.length = v }, 0, 1.8)}
        ${this.slider('Wind', s.wind, v => { s.wind = v })}
        ${this.slider('Wetness', s.wet, v => { s.wet = v })}
        <h3>Details</h3>
        ${this.slider('Light', s.light, v => { s.light = v })}
        ${this.slider('Head turn', this.look, v => { this.look = v }, -45, 45, 1, '°')}
        ${this.slider('Gaze', s.gaze, v => { s.gaze = v }, -1)}
        ${this.slider('Lid closure', s.close, v => { s.close = v; this.blink = false })}
        <label class="auto"><input type="checkbox" .checked=${this.blink}
          @change=${(e: Event) => { this.blink = (e.target as HTMLInputElement).checked; this.redraw() }}>Natural blink</label>
        ${this.slider('Claws', s.claws, v => { s.claws = v })}
      </aside>
    </main>`
  }
}
customElements.define('felis-studio', FelisStudio)
