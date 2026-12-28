import { html, LitElement } from 'lit'
import { coats, markings, palettes, patterns, type Coat } from '../../sim/felis/coat'
import { readBuild, type Build } from '../../sim/felis/conformation'
import { actions, blinkAt, catPose, cycle, scentAt, type Action } from '../../sim/felis/pose'
import { VisibleMeter } from '../visible-meter'
import { Plate } from './plate'
import { eyeColors } from './portrait'
import { views, type Study } from './skin'
import { drawCat, home, targets, type Camera, type Target } from './specimen'
import styles from './studio.css'

const speeds = ['0.1×', '0.25×', '0.5×', '1×'] as const
const initial = (): Study => ({
  view: 'Coat', time: .106, coat: coats[4]!, eyes: eyeColors.Hazel, length: .88,
  wet: 0, wind: .12, light: .78, claws: 0, close: 0, gaze: 0,
})
const pose = (target: Target): Camera => ({
  ...home, target,
  yaw: target === 'Sole' ? 90 : target === 'Fur' ? 0 : target === 'Whiskers' ? 68 : target === 'Portrait' ? 82 : target === 'Right eye' ? 73 : target === 'Forepaw' ? 37 : home.yaw,
  pitch: target === 'Sole' ? -84 : target === 'Fur' ? 0 : target === 'Forepaw' ? 6 : target === 'Portrait' || target === 'Right eye' ? 1 : home.pitch,
})
const range = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))

/** An isolated study clock. Changing a specimen never touches a saved waterfall. */
export class FelisStudio extends LitElement {
  static override styles = styles
  static override properties = { preview: { attribute: false } }
  declare preview?: boolean
  private study = initial()
  private build: Build | undefined
  private flip = 1
  private camera = pose('Body')
  private action: Action = 'Walk'
  private playing = false
  private look = 14
  private lower = .16
  private sniff = true
  private nod = 0
  private carry = 0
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
    const dip = this.sniff ? this.lower + (.92 - this.lower) * scentAt(this.study.time, this.period) : this.lower
    const cat = catPose(this.study.time, this.action, this.look, dip, this.carry, this.nod, this.build)
    const close = this.blink ? Math.max(this.study.close, blinkAt(this.study.time)) : this.study.close
    drawCat(this.plate, cat, { ...this.study, close }, this.camera)
    canvas.getContext('2d')?.putImageData(new ImageData(this.plate.pixels, width, height), 0, 0)
  }
  // Read only the numeric camera and posture controls supplied by a local
  // plate. The simulator never reads the page location or the photo library.
  loadPose(params: URLSearchParams) {
    const read = (key: string, min: number, max: number) => {
      const n = Number(params.get(key))
      return Number.isFinite(n) ? range(n, min, max) : 0
    }
    this.playing = this.sniff = false
    this.build = readBuild(params.get('build'))
    this.flip = params.get('flip') === '-1' ? -1 : 1
    if (params.has('light')) this.study.light = read('light', 0, 1)
    if (params.has('groom')) this.study.length = read('groom', 0, 1.8)
    this.action = actions.find(a => a === params.get('action')) ?? 'Walk'
    this.look = read('turn', -110, 110)
    this.nod = read('nod', -32, 48)
    this.lower = read('lower', -.75, 1)
    this.carry = read('carry', -1, 1)
    this.camera = { ...pose('Body'), yaw: read('yaw', -180, 180), pitch: read('tilt', -89, 89) }
    this.study.view = views.find(v => v === params.get('view')) ?? 'Coat'
    this.study.coat = coats[Math.floor(read('coat', 0, coats.length - 1))]!
    this.study.eyes = this.study.coat.pattern === 'Point' ? eyeColors.Ice : eyeColors.Hazel
    this.seek(read('phase', 0, 1) * this.period)
    const target = targets.find(t => t === params.get('target'))
    if (target && target !== 'Body') this.framePart(target)
    if (params.has('claws')) this.study.claws = read('claws', 0, 1)
  }
  private redraw() { this.requestUpdate() }
  private framePart(target: Target) {
    this.camera = { ...pose(target), pixel: this.camera.pixel }
    if (target === 'Portrait' || target === 'Right eye' || target === 'Whiskers') this.camera.yaw -= this.look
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
    this.camera.yaw = ((yaw + (e.clientX - x) * this.flip * .52 + 5580) % 360) - 180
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
      <button @click=${() => { this.playing = false; this.action = 'Walk'; this.study = initial(); this.build = undefined; this.flip = 1; this.look = 14; this.lower = .16; this.sniff = true; this.nod = 0; this.carry = 0; this.blink = true; this.speed = 1; this.camera = pose('Body'); this.redraw() }}>Reset</button>
    </header>
    <main>
      <section>
        <div class="bar">
          ${this.select('Focus', targets, camera.target, v => this.framePart(v))}
          ${this.select('View', views, s.view, v => { s.view = v })}
          <button aria-pressed=${camera.pixel} @click=${() => { camera.pixel = !camera.pixel; this.redraw() }}>8-bit</button>
        </div>
        <div class="frame">
          <canvas style=${this.flip === -1 ? 'transform:scaleX(-1)' : ''} width="480" height="300" class=${camera.pixel ? 'pixels' : ''} role="img"
            aria-label=${[c.tone, c.pattern, c.marking, this.action, camera.target, s.view].join(', ')}
            @pointerdown=${this.down} @pointermove=${this.move}
            @lostpointercapture=${() => { this.drag = undefined; this.redraw() }}></canvas>
          <small>${s.view === 'RGB bands' ? 'False color · RGB luminance' : s.view === 'Rig' ? 'Skeleton · amber marks support' : this.build ? 'Photo fit · drag to orbit' : 'Drag to orbit'}</small>
        </div>
        <div class="three">
          ${this.slider('Orbit', camera.yaw, v => { camera.yaw = v }, -180, 180, 1, '°')}
          ${this.slider('Tilt', camera.pitch, v => { camera.pitch = v }, -89, 89, 1, '°')}
          ${this.slider('Zoom', camera.zoom, v => { camera.zoom = v }, .5, 5, .05, '×')}
        </div>
        <div class="bar">
          <button class="play" aria-pressed=${this.playing} @click=${() => { this.playing = !this.playing; this.redraw() }}>${this.playing ? 'Pause' : 'Play'}</button>
          ${this.select('Study', actions, this.action, v => { this.action = v; if (v === 'Fold' || v === 'Reach' || v === 'Sniff' || v === 'Cradle') { this.sniff = false; this.lower = 0 } this.seek(0) })}
          ${this.select('Speed', speeds, speeds.find(v => parseFloat(v) === this.speed) ?? '1×', v => { this.speed = parseFloat(v) })}
        </div>
        <div class="scrub">
          <button aria-label="Previous frame" @click=${() => this.seek(s.time < 1 / 60 ? this.period * (this.sniff ? 4 : 1) - 1 / 60 : s.time - 1 / 60)}>−</button>
          ${this.slider(this.sniff ? 'Search' : 'Cycle', this.sniff ? s.time / (this.period * 4) % 1 : phase, v => this.seek(this.sniff ? v * this.period * 4 : (Math.floor(s.time / this.period) + Math.min(.99999, v)) * this.period), 0, 1, .001)}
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
        <h3>Posture</h3>
        ${this.slider('Neck drop', this.lower, v => { this.lower = v; this.sniff = false }, -.75)}
        ${this.slider('Pitch trim', this.nod, v => { this.nod = v }, -32, 48, 1, '°')}
        ${this.slider('Tail carriage', this.carry, v => { this.carry = v }, -1)}
        <label class="auto"><input type="checkbox" .checked=${this.sniff}
          @change=${(e: Event) => { this.sniff = (e.target as HTMLInputElement).checked; this.redraw() }}>Follow scent · 4 cycles</label>
        <h3>Groom</h3>
        ${this.slider('Hair length', s.length, v => { s.length = v }, 0, 1.8)}
        ${this.slider('Wind', s.wind, v => { s.wind = v })}
        ${this.slider('Wetness', s.wet, v => { s.wet = v })}
        <h3>Details</h3>
        ${this.slider('Light', s.light, v => { s.light = v })}
        ${this.slider('Head turn', this.look, v => { this.look = v }, -110, 110, 1, '°')}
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
