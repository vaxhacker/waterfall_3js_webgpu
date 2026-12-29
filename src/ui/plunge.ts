import { html, nothing, svg, type PropertyValues } from 'lit'
import { colours, diveCourses, siteAt, routes, specimen, type Course } from '../sim/dive-course'
import { diveTiming, launch, movement, phases } from '../sim/diver'
import type { Terrain } from '../sim/terrain'
import { InstrumentPanel } from './instrument-panel'
import { cameras, chartWidth, courseMap, DivePicture, measure, type Mark, type Tool } from './plunge-picture'
import { VisibleMeter } from './visible-meter'
import styles from './styles/plunge.css'

// Lit records private reactive state as well as public properties.
const reframe = new Set<PropertyKey>(['mode', 'angle', 'suit', 'chosen', 'settings'])

const crest = svg`<svg viewBox="0 0 75 60" aria-hidden="true"><circle cx="39" cy="27" r="24" fill="#ffca47"/>
  <path fill="#103a39" d="M18 32 31 11 42 23 49 16 62 35 37 33Z"/>
  <path fill="#f8f0ce" d="m25 20 6-9 9 10-9-4Zm12 5h6l3 13H33Z"/>
  <path fill="none" stroke="#f8f0ce" stroke-width="4" d="M4 38q9-7 17 0t17 0 17 0 17 0M4 48q9-7 17 0t17 0 17 0 17 0"/></svg>`

export class PlungeStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    preview: { type: Boolean },
    readTerrain: { attribute: false },
    playing: { state: true },
    suit: { state: true },
    chosen: { state: true },
    speed: { state: true },
    rig: { state: true },
    mode: { state: true },
    angle: { state: true },
  }
  declare preview?: boolean
  declare readTerrain?: () => Terrain | undefined
  declare private playing: boolean
  declare private suit: number
  declare private chosen: number
  declare private speed: number
  declare private rig: boolean
  declare private mode: number
  declare private angle: number
  private picture?: DivePicture
  private land: Terrain | undefined
  private paths: (Course | null)[] = []
  private tool: Tool = 'Ruler'
  private measurePoints: Mark[] = []
  private markedTime = -1
  private time = 2.96
  private last = 0
  private shownPhase = -1
  constructor() {
    super()
    this.playing = false
    this.speed = 1
    this.rig = false
    this.mode = 0
    this.angle = -12
    this.suit = 0
    this.chosen = -1
    new VisibleMeter(
      this,
      33,
      () => !this.preview,
      () => {
        if (this.readTerrain?.() !== this.land) this.requestUpdate()
        if (this.playing) {
          const now = performance.now()
          this.time = (this.time + this.speed * Math.min(0.07, (now - this.last) / 1000)) % this.timing.end
          this.last = now
          this.paint()
        }
      },
    )
  }
  private get course() {
    return this.paths[this.chosen] ?? specimen
  }
  private get timing() {
    return diveTiming(this.course, this.settings?.gravity, 0, this.suit)
  }
  private get party() {
    return this.settings?.divers || ''
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    const land = this.preview ? undefined : this.readTerrain?.()
    const changed = this.land !== land
    if (changed) this.measurePoints = []
    this.land = land
    this.paths = land && !this.settings.hardFloor ? diveCourses(land) : []
    if (!this.paths[this.chosen] || changed) {
      const placed = this.paths.findIndex((v, i) => v && Number(this.party[i]))
      this.chosen = placed < 0 ? this.paths.findIndex(Boolean) : placed
      if (placed >= 0) this.suit = Number(this.party[placed]) - 1
    }
    this.time = Math.min(this.time, this.timing.end)
  }
  protected override updated(changes: PropertyValues<this>) {
    super.updated(changes)
    if (!this.rig || [...changes.keys()].some(key => reframe.has(key))) this.measurePoints = []
    this.paint()
    const map = this.renderRoot.querySelector<HTMLCanvasElement>('.map')
    if (this.land && map) courseMap(map, this.land, this.paths, this.chosen, this.party)
  }

  private paint() {
    const root = this.renderRoot,
      canvas = root.querySelector<HTMLCanvasElement>('.frame')
    if (!canvas) return
    this.picture ??= new DivePicture()
    const scale = this.picture.paint(
      canvas,
      this.course,
      this.time,
      this.suit,
      this.angle,
      this.mode,
      this.rig,
      this.settings?.gravity ?? 9.81,
    )
    if (this.time !== this.markedTime) this.measurePoints = []
    const reading = root.querySelector('.reading')
    if (reading && this.rig)
      reading.textContent = measure(this.tool, this.measurePoints, scale, canvas.getContext('2d')!)
    const dial = root.querySelector<HTMLInputElement>('.scrub')!
    dial.value = String(this.time)
    const frame = root.querySelector('.ticks span')
    if (frame) frame.textContent = 'Frame ' + Math.round(this.time * 120) + ' · 120 fps'
    const phase = movement(this.time, this.timing)
    dial.setAttribute(
      'aria-valuetext',
      phases[phase] + ' ' + this.time.toFixed(this.rig ? 3 : 2) + ' seconds',
    )
    root.querySelector('output')!.textContent = this.time.toFixed(this.rig ? 3 : 2) + ' s'
    if (phase !== this.shownPhase) {
      this.shownPhase = phase
      root.querySelectorAll('.steps button').forEach((b, i) => {
        b.setAttribute('aria-pressed', String(i === phase))
      })
    }
  }

  private mark(e: MouseEvent) {
    if (!this.rig || this.preview) return
    const canvas = e.currentTarget as HTMLCanvasElement
    const rect = canvas.getBoundingClientRect()
    this.playing = false
    if (this.measurePoints.length === (this.tool === 'Ruler' ? 2 : 3)) this.measurePoints = []
    this.markedTime = this.time
    this.measurePoints.push([
      ((e.clientX - rect.left) * canvas.width) / rect.width,
      ((e.clientY - rect.top) * canvas.height) / rect.height,
    ])
    this.paint()
  }
  private clearMarks() {
    this.measurePoints = []
    this.paint()
  }
  private chooseRoute(i: number) {
    this.chosen = i
    if (Number(this.party[i])) this.suit = Number(this.party[i]) - 1
    this.time = 2.96
    this.playing = false
  }
  private pick(e: MouseEvent) {
    const r = (e.currentTarget as HTMLCanvasElement).getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width - 0.5) * chartWidth(this.paths),
      z = ((e.clientY - r.top) / r.height) * 22 - 6
    let best = Infinity,
      index = -1
    for (const [i, c] of this.paths.entries()) {
      if (!c) continue
      for (let d = -1.7; d < c.distance + 0.1; d += 0.1) {
        const q = siteAt(c, Math.min(d, c.distance))
        const error = Math.hypot(x - q.x, z - q.z)
        if (error < best) {
          best = error
          index = i
        }
      }
    }
    if (index >= 0) this.chooseRoute(index)
  }
  private place(remove = false) {
    if (this.preview || this.chosen < 0) return
    const slots = this.party.padEnd(routes.length, '0').split('')
    slots[this.chosen] = remove ? '0' : String(this.suit + 1)
    this.tune({ divers: slots.some(Number) ? slots.join('') : '' })
    if (!remove) this.start()
  }
  private start() {
    this.last = performance.now()
    this.time = 0
    this.playing = true
  }
  private seek(t: number) {
    this.time = t
    this.playing = false
    this.paint()
  }

  private stepFrame(direction: number) {
    const next = (Math.round(this.time * 120) + direction) / 120
    this.seek(Math.max(0, Math.min(next, this.timing.end)))
  }

  override render() {
    const t = this.timing,
      c = this.course
    const times = [
      0.76,
      2.22,
      launch + t.flight * 0.43,
      t.impact - 0.057,
      t.impact + 0.57,
      t.surface + 0.88,
      t.haul + 1.39,
    ]
    const placed = Number(this.party[this.chosen]) > 0
    const count = [...this.party].filter(Number).length
    return html`<article aria-label="PLUNGE" ?inert=${this.preview}>
      <header>${crest}<h2>PLUNGE</h2><div>THE WATERFALL CO.<br><b>High diving club</b></div></header>
      <div class="body">
        <section aria-label="Motion study">
          <canvas class="frame" @click=${this.mark} width="840" height="372" aria-label="Swimmer motion study"></canvas>
          <div class="steps">${phases.map((p, i) => html`<button @click=${() => this.seek(times[i]!)}>${p}</button>`)}</div>
          <div class="transport">
            <button class="play" @click=${() => {
              this.last = performance.now()
              this.playing = !this.playing
            }}>${this.playing ? 'Pause' : 'Play'}</button>
            <button aria-label="Play from start" title="From start" @click=${this.start}>↺</button>
            <input aria-label="Motion position" type="range" class="scrub" min="0" max=${t.end} step=".001"
              @input=${(e: Event) => this.seek(+(e.target as HTMLInputElement).value)}>
            <output></output>
            <button aria-label="Playback speed" @click=${() => (this.speed = this.speed === 1 ? 0.25 : this.speed === 0.25 ? 0.5 : 1)}>${this.speed}×</button>
          </div>
          <div class="lens">
            <label>View <select aria-label="View" @change=${(e: Event) => (this.mode = +(e.target as HTMLSelectElement).value)}>
              ${cameras.map((n, i) => html`<option value=${i} ?selected=${i === this.mode}>${n}</option>`)}
            </select></label>
            <label>Orbit <input aria-label="Orbit" type="range" min="-180" max="180" .value=${String(this.angle)}
              ?disabled=${this.mode === 1} @input=${(e: Event) => (this.angle = +(e.target as HTMLInputElement).value)}></label>
            <button aria-pressed=${String(this.rig)} @click=${() => (this.rig = !this.rig)}>Rig</button>
          </div>
          ${
            this.rig
              ? html`<div class="ticks">
            <button aria-label="Previous frame" @click=${() => this.stepFrame(-1)}>−1</button>
            <span></span>
            <button aria-label="Next frame" @click=${() => this.stepFrame(1)}>+1</button>
          </div>
          <div class="ticks gauge">
            <select aria-label="Measure" .value=${this.tool} @change=${(e: Event) => {
              this.tool = (e.target as HTMLSelectElement).value as Tool
              this.clearMarks()
            }}>
              <option>Ruler</option><option>Angle</option><option>Arc</option>
            </select>
            <b class="reading" aria-live="polite"></b>
            <button aria-label="Clear marks" @click=${this.clearMarks}>Clear</button>
          </div>`
              : nothing
          }
        </section>
        <aside data-field="divers">
          <h3>Placement <small>${count} placed</small></h3>
          ${
            this.chosen >= 0
              ? html`
            <canvas width="360" height="242" class="map" aria-label="Route map. Choose a route below." @click=${this.pick}></canvas>
            <div class="routes">${routes.map((n, i) =>
              this.paths[i]
                ? html`<button aria-pressed=${String(this.chosen === i)}
              @click=${() => this.chooseRoute(i)}>${Number(this.party[i]) ? '● ' : ''}${n}</button>`
                : nothing,
            )}</div>
            <p>${c.height.toFixed(1)} m drop · ${(c.distance - 4.07).toFixed(1)} m to shore</p>`
              : html`<p>${
                  this.preview
                    ? 'Choose a ledge in the app.'
                    : this.settings?.hardFloor
                      ? 'Switch off the hard floor to place swimmers.'
                      : this.land
                        ? 'No clear route to a low bank. Try another waterfall.'
                        : 'Waiting for the landscape.'
                } The study uses a sample course.</p>`
          }
          <div class="colours" aria-label="Swimmer">${colours.map(
            (n, i) => html`<button aria-pressed=${String(i === this.suit)}
            @click=${() => (this.suit = i)}><i></i>${n}</button>`,
          )}</div>
          <p class="cadence">${t.style} · ${t.period.toFixed(2)} s/cycle</p>
          <div class="actions">
            <button class="place" ?disabled=${this.chosen < 0 || Number(this.party[this.chosen]) === this.suit + 1} @click=${() => this.place()}>
              ${placed ? 'Change swimmer' : 'Place swimmer'}</button>
            ${placed ? html`<button @click=${() => this.place(true)}>Remove</button>` : nothing}
          </div>
          ${count ? html`<button class="clear" @click=${() => this.tune({ divers: '' })}>Clear all swimmers</button>` : nothing}
        </aside>
      </div>
      <footer>Motion study · ${this.mode === 1 ? 'Side view' : 'Close view'}<span>${count ? (this.running ? 'Scene running' : 'Scene paused') : 'Preview only'}</span></footer>
    </article>`
  }
}
customElements.define('plunge-studio', PlungeStudio)
