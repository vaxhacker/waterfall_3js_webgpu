import { html, LitElement } from 'lit'
import { coats, markings, palettes, patterns, type Coat } from '@waterfallsim/studio/scene/felis/coat'
import { readBuild, type Build } from '@waterfallsim/studio/scene/felis/conformation'
import { actions, cycle, headPoint, shift } from '@waterfallsim/studio/scene/felis/pose'
import { drinkDuration, touchAt } from '@waterfallsim/studio/scene/felis/drink'
import { arcLength, bodies, distance, flickPeriod, motions, sideAngle, standard, tails, type Profile } from '@waterfallsim/studio/scene/felis/profile'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { rulers } from '@waterfallsim/studio/ui/felis/rulers'
import { Stage, solve, riverView, type Take, type Frame } from '@waterfallsim/studio/ui/felis/stage'
import { coatNumber, type FelisLibrary } from '@waterfallsim/studio/ui/felis/library'
import type { FelisFilm } from '@waterfallsim/studio/ui/felis/film'
import '@waterfallsim/studio/ui/felis/film'
import { eyeColors, longestWhisker } from '@waterfallsim/studio/ui/felis/portrait'
import { naturalFan, views, type Study } from '@waterfallsim/studio/ui/felis/skin'
import { home, targets, type Camera, type Target } from '@waterfallsim/studio/ui/felis/specimen'
import styles from './studio.css'

const speeds = ['0.1×', '0.25×', '0.5×', '1×'] as const
const studies = ['Drink', ...actions] as const
const panels = ['Coat', 'Body', 'Face', 'Data'] as const
const moments = [['Arrive', 0], ['Paw up', 1.75], ['Plant', 2.325], ['Lean', 2.94],
  ['First lap', touchAt(0)], ['Lift', touchAt(0) + .05], ['Swallow', 5.92]] as const
const bank = (near = false): Camera => ({ ...home, yaw: near ? 24 : 8, pitch: near ? 5 : 8 })
const initial = (): Study & { whiskers: ReturnType<typeof naturalFan> } => ({
  view: 'Coat', time: touchAt(0), coat: coats[36]!, eyes: eyeColors.Jade, length: .87,
  wet: 0, wind: .08, light: .8, claws: 0, close: 0, gaze: -.12, whiskers: naturalFan(),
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
  private camera = bank()
  private near = false
  private profile = standard()
  private panel: typeof panels[number] = 'Coat'
  private compare = false
  private sameTail = false
  private guides = false
  private stage = new Stage()
  private other = new Stage()
  private frame!: Frame
  private action: Take = 'Drink'
  private playing = false
  private look = 14
  private lower = .16
  private sniff = false
  private nod = 0
  private blink = true
  private speed = 1
  private previous = 0
  private drag?: { x: number, y: number, yaw: number, pitch: number } | undefined
  private readonly meter = new VisibleMeter(this, 40, () => this.playing && !this.preview, () => {
    const now = performance.now()
    if (this.previous) this.study.time += Math.min(.15, (now - this.previous) / 1000) * this.speed
    if (this.drinking && this.study.time >= drinkDuration) {
      this.study.time = drinkDuration
      this.playing = false
    }
    this.previous = now
    this.requestUpdate()
  }, () => { this.previous = 0 })
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.stage = new Stage()
    this.other = new Stage()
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
    const width = this.camera.pixel ? 320 : this.preview ? 352 : this.playing || this.drag ? 384 : this.compare ? 640 : 960
    this.paint('main', this.frame, this.stage, this.profile, width)
    if (this.compare) {
      const profile = { ...this.profile }
      this.setBody(profile, profile.body === 'Domestic' ? 'Manx' : 'Domestic')
      if (this.sameTail) profile.tail = this.profile.tail
      this.paint('match', this.resolve(profile), this.other, profile, width)
    }
  }
  private resolve(profile: Profile, time = this.study.time) {
    return solve({ action: this.action, profile, build: this.build, sniff: this.sniff, look: this.look,
      lower: this.lower, nod: this.nod }, time)
  }
  private paint(id: string, frame: Frame, stage: Stage, profile: Profile, width: number) {
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('#' + id)!
    const plate = stage.draw(frame, this.study, profile, this.camera, this.blink, this.near, width)
    if (canvas.width !== width || canvas.height !== plate.height) {
      canvas.width = width
      canvas.height = plate.height
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.putImageData(new ImageData(plate.pixels, width, plate.height), 0, 0)
    if (this.guides) rulers(ctx, plate, frame.cat)
  }
  private film() {
    this.playing = false
    this.redraw()
    const stage = new Stage()
    const start = this.near ? 187 / 60 : 0
    const duration = this.duration - start
    this.renderRoot.querySelector<FelisFilm>('felis-film')!.open(
      `Felis-${this.profile.body}-${this.study.coat.id}-${this.action}.webm`, duration,
      (time, width) => {
        const frame = this.resolve(this.profile, time + start)
        const plate = stage.draw(frame, this.study, this.profile, this.camera, this.blink, this.near, this.camera.pixel ? 320 : width)
        return new ImageData(plate.pixels, plate.width, plate.height)
      }, this.camera.pixel)
  }
  private still() {
    this.playing = false
    this.redraw()
    void this.updateComplete.then(() => {
      const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('#main')
      if (!canvas) return
      const a = document.createElement('a')
      a.download = `Felis-${this.profile.body}-${this.study.coat.id}-${this.action}-${this.study.time.toFixed(3)}.png`
      a.href = canvas.toDataURL()
      a.click()
    })
  }
  private get drinking() { return this.action === 'Drink' }
  private setBody(p: Profile, body: Profile['body']) {
    p.body = body
    p.tail = body === 'Domestic' ? 'Full' : 'Rumpy'
  }
  private changeStudy(action: Take) {
    this.action = action
    this.sniff = action === 'Walk' || action === 'Stalk'
    this.lower = this.sniff ? .16 : 0
    this.framePart('Body')
    this.seek(0)
  }
  private moment(t: number) {
    this.framePart(t >= touchAt(0) && t < 5.5 ? 'Waterline' : 'Body')
    this.seek(t)
  }
  private reset() {
    this.study = initial()
    this.camera = bank()
    this.near = this.compare = this.sameTail = this.guides = this.playing = this.sniff = false
    this.profile = standard()
    this.panel = 'Coat'
    this.build = undefined
    this.flip = 1
    this.action = 'Drink'
    this.look = 14
    this.lower = .16
    this.nod = 0
    this.speed = 1
    this.blink = true
    this.redraw()
  }
  // Read only the numeric camera and posture controls supplied by a local
  // plate. The simulator never reads the page location or the photo library.
  loadPose(params: URLSearchParams) {
    const read = (key: string, min: number, max: number) => {
      const n = Number(params.get(key))
      return Number.isFinite(n) ? range(n, min, max) : 0
    }
    this.reset()
    this.study.gaze = 0
    this.playing = this.sniff = false
    this.build = readBuild(params.get('build'))
    this.flip = params.get('flip') === '-1' ? -1 : 1
    if (params.has('light')) this.study.light = read('light', 0, 1)
    if (params.has('groom')) this.study.length = read('groom', 0, 1.8)
    this.action = actions.find(a => a === params.get('action')) ?? 'Walk'
    this.look = read('turn', -110, 110)
    this.nod = read('nod', -32, 48)
    this.lower = read('lower', -.75, 1)
    this.profile.carry = read('carry', -1, 1)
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
  private framePart(target: Target | 'Waterline') {
    this.near = target === 'Waterline'
    if (this.near && this.study.time < 3.125) this.seek(touchAt(0))
    const view = target === 'Waterline' || this.drinking && target === 'Body' ? bank(this.near) : pose(target)
    this.camera = { ...view, pixel: this.camera.pixel }
    if (target === 'Portrait' || target === 'Right eye' || target === 'Whiskers') this.camera.yaw -= this.drinking ? 9 : this.look
    this.redraw()
  }
  private get period() { return this.action === 'Stalk' ? 1.22 : cycle }
  private get duration() {
    if (this.drinking) return drinkDuration
    const base = this.period * (this.sniff ? 4 : 1)
    if (this.build || this.profile.tail !== 'Full' || this.profile.motion === 'Natural') return base
    return Math.max(base, this.profile.motion === 'Tip flick' ? flickPeriod : 2.5)
  }
  private seek(t: number) {
    this.playing = false
    this.study.time = this.drinking ? range(t, 0, drinkDuration) : Math.max(0, t)
    if (this.near && this.study.time < 3.125) this.framePart('Body')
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
    this.choose(coats.find(c => c.tone === next.tone && c.pattern === next.pattern && c.marking === next.marking)!)
  }
  private choose(coat: Coat) {
    this.study.coat = coat
    if (coat.pattern === 'Point') this.study.eyes = eyeColors.Ice
    this.redraw()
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
    this.choose(coats[(coats.indexOf(this.study.coat) + coats.length + delta) % coats.length]!)
  }
  private coatControls(c: Coat) {
    const s = this.study
    return html`
      <div class="index"><button aria-label="Previous coat" @click=${() => this.next(-1)}>‹</button>
        <strong>Coat ${coatNumber(c)} / ${coats.length}</strong>
        <button aria-label="Next coat" @click=${() => this.next(1)}>›</button></div>
      <button class="catalogue" @click=${() => {
        this.playing = false
        this.redraw()
        this.renderRoot.querySelector<FelisLibrary>('felis-library')!.open(c, next => this.choose(next))
      }}>Browse all ${coats.length} coats <span aria-hidden="true">↗</span></button>
      <div class="swatches">${palettes.map(([name, color]) => html`
        <button aria-label=${name} title=${name} aria-pressed=${name === c.tone}
        style=${`--sample:#${color.toString(16).padStart(6, '0')}`}
        @click=${() => this.coat('tone', name)}></button>`)}</div>
      <div class="two">
        ${this.select('Pigment', palettes.map(p => p[0]), c.tone, v => this.coat('tone', v))}
        ${this.select('Pattern', patterns, c.pattern, v => this.coat('pattern', v))}
        ${this.select('White', markings, c.marking, v => this.coat('marking', v))}
        ${this.iris()}
      </div>
      <h3>Groom</h3>
      ${this.slider('Hair length', s.length, v => { s.length = v }, 0, 1.8)}
      ${this.slider('Wind', s.wind, v => { s.wind = v })}
      ${this.slider('Wetness', s.wet, v => { s.wet = v })}
      ${this.slider('Light', s.light, v => { s.light = v })}
      <button class="wide" @click=${() => this.framePart('Fur')}>Inspect fur</button>`
  }
  private bodyControls() {
    const p = this.profile
    const full = p.tail === 'Full'
    return html`
      ${this.build ? html`<p>The photo fit supplies the body and tail.</p>
        <button @click=${() => { this.build = undefined; this.flip = 1; this.redraw() }}>Clear fit</button>` : html`
        <h3>Shape</h3>
        <div class="two">
          ${this.select('Body type', bodies, p.body, v => this.setBody(p, v))}
          ${this.select('Tail type', tails, p.tail, v => { p.tail = v })}
        </div>
        <p>${p.body === 'Manx' ? 'Shorter back, deeper flank and rounder head. Choose any tail length.' : 'Changing body selects its default tail. Coat and pose stay in place.'}</p>
        <button class="wide" aria-pressed=${this.compare} @click=${() => { this.compare = !this.compare; this.redraw() }}>Compare bodies</button>
        ${this.compare ? html`<label class="auto"><input type="checkbox" .checked=${this.sameTail}
          @change=${(e: Event) => { this.sameTail = (e.target as HTMLInputElement).checked; this.redraw() }}>Match tail types</label>` : ''}
        <h3>Tail · ${arcLength(this.frame.cat.tail).toFixed(1)} cm</h3>
        ${p.tail === 'Rumpy' ? html`<p>Only the sacral anchor remains. Select a longer tail to adjust its movement.</p>` : html`
          ${full ? this.select('Motion', motions, p.motion, v => { p.motion = v }) : ''}
          ${full && p.motion === 'Tip flick' && !this.drinking ? html`<div class="laps">
            ${['Hook', 'Drop', 'Lift', 'Ease'].map((name, i) => html`<button
              @click=${() => this.seek([0, .25, 1, 1.75][i]!)}>${name}</button>`)}
          </div>` : ''}
          ${this.slider('Tail carriage', p.carry, v => { p.carry = v }, -1)}
          ${this.slider('Sway', p.sweep, v => { p.sweep = v }, 0, 1.5)}
          ${full ? this.slider('Tip curl', p.curl, v => { p.curl = v }, -1, 1, .01, ' rad') : ''}
        `}
        <div class="two">
          <button @click=${() => this.framePart('Tail')}>Tail base</button>
          <button @click=${() => this.framePart('Pelvis')}>Pelvis</button>
        </div>`}
      <h3>Posture</h3>
      ${this.drinking ? html`<p>Drinking locks the head to the waterline. Choose Walk to control the neck.</p>` : html`
        ${this.slider('Neck drop', this.lower, v => { this.lower = v; this.sniff = false }, -.75)}
        ${this.slider('Pitch trim', this.nod, v => { this.nod = v }, -32, 48, 1, '°')}
        ${this.slider('Head turn', this.look, v => { this.look = v }, -110, 110, 1, '°')}
        <label class="auto"><input type="checkbox" .checked=${this.sniff}
          @change=${(e: Event) => { this.sniff = (e.target as HTMLInputElement).checked; this.redraw() }}>Follow scent · 4 cycles</label>`}
      ${this.slider('Claws', this.study.claws, v => { this.study.claws = v })}`
  }
  private iris() {
    const keys = Object.keys(eyeColors) as (keyof typeof eyeColors)[]
    return this.select('Iris', keys, keys.find(k => eyeColors[k] === this.study.eyes)!, v => { this.study.eyes = eyeColors[v] })
  }
  private faceControls() {
    const s = this.study, w = s.whiskers
    return html`
      <h3>Whiskers</h3>
      <div class="two">
        <button @click=${() => this.framePart('Whiskers')}>Muzzle</button>
        <button @click=${() => { s.whiskers = naturalFan(); this.redraw() }}>Reset fan</button>
      </div>
      ${this.slider('Whisker length', w.length, v => { w.length = v }, .4, 1.45)}
      ${this.slider('Fan spread', w.spread, v => { w.spread = v }, .45, 1.55)}
      ${this.slider('Forward angle', w.angle, v => { w.angle = v }, -25, 25, 1, '°')}
      ${this.slider('Bend', w.bend, v => { w.bend = v }, 0, 1.6)}
      ${this.slider('Thickness', w.width, v => { w.width = v }, .4, 2)}
      <p>Longest muzzle whisker · ${(longestWhisker * w.length * this.frame.cat.skull).toFixed(1)} cm</p>
      <h3>Eyes</h3>
      <div class="two">
        ${this.iris()}
        <button @click=${() => this.framePart('Right eye')}>Right eye</button>
      </div>
      ${this.slider('Gaze', s.gaze, v => { s.gaze = v }, -1)}
      ${this.slider('Lid closure', s.close, v => { s.close = v; this.blink = false })}
      <label class="auto"><input type="checkbox" .checked=${this.blink}
        @change=${(e: Event) => { this.blink = (e.target as HTMLInputElement).checked; this.redraw() }}>Natural blink</label>`
  }
  private measures() {
    const { cat, drink } = this.frame
    const tail = cat.tail
    const mm = (x: number) => `${(x * 10).toFixed(2)} mm`
    const cm = (x: number) => `${x.toFixed(1)} cm`
    const row = (name: string, value: string) => html`<div><dt>${name}</dt><dd>${value}</dd></div>`
    const nose = headPoint(cat, shift(cat.head, 5.38, -1.57))
    return html`<h3>Model measurements</h3>
      <div class="two">
        <button aria-pressed=${this.guides} @click=${() => { this.guides = !this.guides; this.redraw() }}>Rulers</button>
        <button @click=${() => { this.framePart('Body'); this.camera.yaw = this.camera.pitch = 0 }}>Side view</button>
      </div>
      ${this.guides ? html`<p>Gold feet mark support. The arc shows the tail chord above the rearward horizontal. Side view removes foreshortening of the arc. PNG includes guides, film is clean.</p>` : ''}
      <dl>
        ${row('Paws down', `${cat.legs.filter(l => l.planted).length} / 4`)}
        ${row('Hip height', cm(cat.hip.y))}
        ${row('Rib to hip', cm(distance(cat.rib, cat.hip)))}
        ${row('Tail arc', cm(arcLength(tail)))}
        ${tail.length > 1 ? html`${row('Tip height', cm(tail.at(-1)!.y))}
          ${row('Side angle', sideAngle(tail).toFixed(1) + '°')}` : ''}
        ${row('Longest whisker', cm(longestWhisker * this.study.whiskers.length * cat.skull))}
      </dl>
      ${drink ? html`<h3>Above water</h3><dl>
        ${row('Nose', mm(nose.y - drink.waterLevel))}
        ${row('Lip', mm(drink.mouth.y - drink.waterLevel))}
        ${row('Tongue tip', drink.extend ? mm(drink.tip.y - drink.waterLevel) : 'Retracted')}
      </dl>
      <p>Jump to a water contact</p>
      <div class="laps">${Array.from({ length: 7 }, (_, i) => html`<button aria-label=${`Lap ${i + 1}`}
        aria-pressed=${Math.abs(cat.time - touchAt(i)) < .001}
        @click=${() => this.moment(touchAt(i))}>${i + 1}</button>`)}</div>` : ''}
      <p>Distances come from this pose. The tail arc follows the chain from its anchor, including the part inside the rump. Whisker length follows the shaft.</p>
      <button class="wide" @click=${() => { this.study.view = 'Rig'; this.framePart('Body') }}>Show skeleton</button>`
  }
  private canvas(id: string, label: string) {
    const c = this.study.coat
    return html`<div class="frame">
      <canvas id=${id} style=${this.flip === -1 ? 'transform:scaleX(-1)' : ''} width="480" height="300"
        class=${this.camera.pixel ? 'pixels' : ''} role="img"
        aria-label=${[label, c.tone, c.pattern, c.marking, this.action, this.camera.target, this.study.view].join(', ')}
        @pointerdown=${this.down} @pointermove=${this.move}
        @lostpointercapture=${() => { this.drag = undefined; this.redraw() }}></canvas>
      ${this.compare ? html`<small>${label}</small>` : ''}
    </div>`
  }
  private transport() {
    const s = this.study, duration = this.duration
    const t = this.drinking ? s.time : s.time % duration
    return html`
      <div class="bar">
        <button class="play" aria-pressed=${this.playing} @click=${() => {
          if (this.drinking && t >= duration) this.seek(this.near ? 3.125 : 0)
          this.playing = !this.playing
          this.redraw()
        }}>${this.playing ? 'Pause' : this.drinking && t >= duration ? 'Replay' : 'Play'}</button>
        ${this.select('Study', studies, this.action, v => this.changeStudy(v))}
        ${this.select('Speed', speeds, speeds.find(v => parseFloat(v) === this.speed) ?? '1×', v => { this.speed = parseFloat(v) })}
      </div>
      <div class="scrub">
        <button aria-label="Previous frame" @click=${() => this.seek(!this.drinking && s.time < 1 / 60 ? duration - 1 / 60 : s.time - 1 / 60)}>‹</button>
        <label><span>${this.drinking ? 'At the water’s edge' : this.sniff ? 'Search' : 'Cycle'}</span>
          <output>${t.toFixed(3)} / ${duration.toFixed(2)} s</output>
          <input type="range" aria-label="Time" min="0" max=${duration} step=".001" .value=${String(t)}
            @input=${(e: Event) => this.seek((e.target as HTMLInputElement).valueAsNumber)}>
        </label>
        <button aria-label="Next frame" @click=${() => this.seek(s.time + 1 / 60)}>›</button>
      </div>
      ${this.drinking ? html`<div class="moments">${moments.map(([label, time]) => html`
        <button aria-pressed=${Math.abs(t - time) < .001} @click=${() => this.moment(time)}>${label}</button>`)}</div>` : ''}`
  }
  protected override render() {
    const s = this.study, camera = this.camera, c = s.coat
    this.frame = this.resolve(this.profile)
    const { body, tail } = this.profile
    const label = this.build ? 'Photo fit' : `${body} · ${tail}`
    const targetsHere = this.drinking ? ['Body', 'Waterline', ...targets.slice(1)] as const : targets
    const guide = s.view === 'RGB bands' ? 'False color · luminance' : s.view === 'Rig' ? 'Illustrative rig · amber marks support' :
      this.drinking && riverView(camera, s.view) ? 'Creek · drag to orbit' : 'Studio · drag to orbit'
    return html`
      <header><b>FELIS</b><span>${label}</span>
        <button @click=${this.film}>Film</button><button @click=${this.still}>Save PNG</button><button @click=${this.reset}>Reset</button></header>
      <main>
        <section>
          <div class="bar">
            ${this.select('Focus', targetsHere, this.near ? 'Waterline' : camera.target, v => this.framePart(v))}
            ${this.select('View', views, s.view, v => { s.view = v })}
            <button aria-pressed=${camera.pixel} @click=${() => { camera.pixel = !camera.pixel; this.redraw() }}>8-bit</button>
          </div>
          <div class=${this.compare ? 'pair' : 'single'}>
            ${this.canvas('main', label)}
            ${this.compare ? this.canvas('match', body === 'Domestic' ? 'Manx · ' + (this.sameTail ? tail : 'Rumpy') : 'Domestic · ' + (this.sameTail ? tail : 'Full')) : ''}
          </div>
          <div class="legend"><span>${guide}</span><button @click=${() => this.framePart(this.near ? 'Waterline' : camera.target)}>Reset camera</button></div>
          ${this.transport()}
          <div class="three">
            ${this.slider('Orbit', camera.yaw, v => { camera.yaw = v }, -180, 180, 1, '°')}
            ${this.slider('Tilt', camera.pitch, v => { camera.pitch = v }, -89, 89, 1, '°')}
            ${this.slider('Zoom', camera.zoom, v => { camera.zoom = v }, .5, 5, .05, '×')}
          </div>
        </section>
        <aside>
          <nav aria-label="Controls">${panels.map(p => html`<button aria-pressed=${this.panel === p}
            @click=${() => { this.panel = p; this.redraw() }}>${p === 'Coat' ? 'Edit coat' : p}</button>`)}</nav>
          ${this.panel === 'Coat' ? this.coatControls(c) : this.panel === 'Body' ? this.bodyControls()
            : this.panel === 'Face' ? this.faceControls() : this.measures()}
        </aside>
      </main>
      <felis-library></felis-library><felis-film></felis-film>`
  }
}
customElements.define('felis-studio', FelisStudio)
