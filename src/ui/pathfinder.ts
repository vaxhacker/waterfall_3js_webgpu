import { html, LitElement, nothing, svg } from 'lit'
import { Euler } from 'three'
import { PilotControls, actions, pilotMap, type PilotAction } from '../controls/pilot'
import { sourceLabel } from '../controls/devices'
import { response, shapes, type Shape } from '../controls/bindings'
import type { CameraRig } from '../sim/camera'
import { Flight, clampFlight, duration, excursion, excursions, neutral, validTrack, type Track } from '../sim/pathfinder'
import type { Terrain } from '../sim/terrain'
import type { Settings } from '../sim/settings'
import { FlightChart } from './flight-chart'
import { emit } from './events'
import { readJSON, saveJSON } from './json-files'
import cockpit from './samples/pathfinder.webp'
import panel from './samples/pilot.webp'
import style from './styles/pathfinder.css'

const timecode = (t: number) => [Math.floor(t / 60), Math.floor(t % 60), Math.floor(t * 100 % 100)]
  .map(n => String(n).padStart(2, '0')).join(':')
type Page = 'Bridge' | 'Route' | 'Controls' | 'Clean'
export type PilotSession = { flight: Flight; update: (dt: number, enabled: boolean, zone: number) => void; leave?: () => void }

class PathfinderStudio extends LitElement {
  static override styles = style
  static override properties = {
    rig: { attribute: false }, sceneName: {}, preview: { type: Boolean }, readTerrain: { attribute: false },
    live: { attribute: false, hasChanged: () => false },
  }
  declare rig?: CameraRig
  declare live: Settings
  declare readTerrain?: () => Terrain
  declare preview?: boolean
  declare sceneName?: string
  private readonly chart = new FlightChart()
  private readonly pad = new PilotControls()
  private session?: PilotSession
  private owner?: CameraRig
  private flight?: Flight
  private page: Page = 'Bridge'
  private route = 0
  private stored: Track[] = []
  private status = ''
  private station = 0
  private axis: PilotAction = 'Look right'
  private elapsed = 0
  private side = false
  private pilotEnabled = true
  private braking = 0

  private shelf = ''
  private sessionOnly = new Set<Track>()
  private load(): Track[] {
    const data = JSON.parse(localStorage.getItem(this.shelf) || '[]')
    if (!Array.isArray(data) || !data.every(validTrack)) throw Error('Unreadable routes')
    return data
  }
  protected override willUpdate(changes: Map<PropertyKey, unknown>) {
    if (changes.has('sceneName') && !this.preview) {
      this.exit()
      this.shelf = 'waterfallsim.pathfinder.1.' + this.sceneName
      this.sessionOnly.clear()
      this.status = ''
      this.stored = []
      this.route = 0
      delete this.flight
      try { this.stored = this.load() } catch { this.status = 'Storage unavailable. Keep this window open for this session.' }
    }
  }
  private save(track: Track) {
    const copy = structuredClone(track)
    try {
      const all = this.load()
      all.unshift(copy)
      localStorage.setItem(this.shelf, JSON.stringify(all))
      this.stored = [copy, ...this.sessionOnly, ...all.slice(1)]
      this.status = 'Saved · ' + copy.name
    } catch {
      this.sessionOnly.add(copy)
      this.stored.unshift(copy)
      this.status = 'Session only · storage full or unavailable'
    }
    this.route = excursions.length
    this.requestUpdate()
  }
  private async openFile(e: Event) {
    const input = e.target as HTMLInputElement
    const file = input.files?.[0], shelf = this.shelf
    input.value = ''
    if (!file) return
    try {
      const data = JSON.parse(await readJSON(file))
      if (!this.isConnected || this.shelf !== shelf) return
      if (data?.format !== 'pathfinder-1' || !validTrack(data.track)) throw Error('Choose a PATHFINDER journey.')
      this.save(data.track)
    } catch (err) {
      this.status = err instanceof Error ? err.message : 'Could not open this journey.'
      this.requestUpdate()
    }
  }
  private removeStored() {
    const track = this.stored[this.route - excursions.length]
    if (!track || !confirm('Remove “' + track.name + '” from this browser?')) return
    try {
      if (!this.sessionOnly.delete(track)) {
        const all = this.load()
        const text = JSON.stringify(track)
        const index = all.findIndex(t => JSON.stringify(t) === text)
        if (index >= 0) all.splice(index, 1)
        localStorage.setItem(this.shelf, JSON.stringify(all))
      }
      this.stored.splice(this.route - excursions.length, 1)
      this.route = 0
      this.status = 'Removed · ' + track.name
    } catch { this.status = 'Storage unavailable. Nothing removed.' }
    this.requestUpdate()
  }
  private get selected() {
    return this.route < excursions.length ? excursion(this.route, this.live) : structuredClone(this.stored[this.route - excursions.length]!)
  }
  private get modal() { return this.renderRoot.querySelector('dialog')! }
  private enter(ride: boolean) {
    const rig = this.rig
    if (!rig || this.session) return
    const camera = rig.camera, { x, y, z } = camera.position
    const e = new Euler().setFromQuaternion(camera.quaternion, 'YXZ')
    const f = new Flight({ x, y, z, yaw: e.y, pitch: e.x, roll: e.z, zoom: 1, t: 0 }, this.selected)
    if (ride) f.play()
    const gate: PilotSession = { flight: f, update: this.updatePilot }
    emit(this, 'pilot-enter', gate)
    if (!gate.leave) {
      this.status = 'Open one scene and finish any tour or A/B mix before boarding.'
      this.requestUpdate()
      return
    }
    this.session = gate
    this.owner = rig
    this.flight = f
    this.page = 'Bridge'
    this.pad.testing = false
    this.braking = 0
    this.status = ''
    this.station = 0
    this.modal.showModal()
    this.modal.focus()
    this.requestUpdate()
  }
  private collect(f: Flight) {
    if (!f.completed) return
    this.save(f.completed)
    delete f.completed
    this.station = 0
    this.chart.redraw()
  }
  private exit() {
    if (!this.session) return
    const f = this.flight!
    f.finish()
    this.collect(f)
    this.pad.clear()
    this.session.leave?.()
    delete this.owner
    delete this.session
    this.modal.close()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.exit()
    super.disconnectedCallback()
  }
  private goto(page: Page) {
    this.page = page
    this.pad.clear()
    this.modal.focus()
    this.pad.testing = page === 'Controls' || page === 'Route'
    if (this.pad.testing) {
      this.flight!.playing = false
      this.flight!.input = neutral()
    }
    this.requestUpdate()
  }
  private back() {
    if (this.pad.learning) this.pad.clear()
    else if (this.page === 'Bridge') this.exit()
    else this.goto('Bridge')
  }
  private readonly updatePilot = (dt: number, enabled: boolean, zone: number) => {
    const f = this.flight!
    if (!this.isConnected || this.rig !== this.owner) return this.exit()
    this.pilotEnabled = enabled
    if (!dt) {
      f.input = neutral()
      this.pad.clear()
      return
    }
    const device = this.pad.device
    f.input = this.pad.read(dt, enabled ? device.gamepads() ?? [] : [], zone, this.command)
    this.collect(f)
    if (this.pad.level('Brake') >= .55) f.input = neutral()
    this.braking = !this.pad.testing && this.pad.level('Brake') >= .55 ? this.braking + dt : 0
    if (this.braking >= 1.2) {
      this.braking = 0
      return this.exit()
    }
    this.elapsed += dt
    if (this.elapsed >= .05) {
      this.elapsed = 0
      this.requestUpdate()
    }
  }
  private command = (a: PilotAction) => {
    const f = this.flight!
    switch (a) {
      case 'Record':
        if (f.take) { f.finish(); this.collect(f) }
        else { this.status = ''; f.record('Take ' + (this.stored.length + 1)) }
        break
      case 'Play': f.play(); break
      case 'Brake': f.playing = false; break
      case 'Target': f.look = f.look === 'Pilot' ? 'Lip' : f.look === 'Lip' ? 'Impact' : 'Pilot'; break
      case 'Canopy': this.goto(this.page === 'Clean' ? 'Bridge' : 'Clean'); break
      case 'Controls': if (!f.take) this.goto(this.page === 'Controls' ? 'Bridge' : 'Controls'); break
      case 'Previous':
      case 'Next': {
        const next = a === 'Next'
        const points = f.track.points
        const p = next ? points.find(p => p.t > f.time + .001) : points.findLast(p => p.t < f.time - .001)
        this.select(p ? points.indexOf(p) : next ? 0 : points.length - 1)
        break
      }
      case 'Station': {
        if (f.take) break
        const points = f.track.points
        if (points.length >= 4000) break
        const t = f.mode === 'Fly' ? duration(f.track) + 4 : f.time
        let index = points.findIndex(p => p.t >= t)
        if (index < 0) { index = points.length; f.track.loop = false }
        points.splice(index, points[index]?.t === t ? 1 : 0, { ...f.eye, t })
        this.chart.redraw()
        this.station = index
        this.status = 'Station ' + (index + 1) + ' · save in Route'
        break
      }
      default: return
    }
    this.requestUpdate()
  }
  private select(index: number) {
    const f = this.flight!
    this.station = index
    f.playing = false
    f.seek(f.track.points[index]!.t)
  }
  private key(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.preventDefault(); this.back(); return }
    if (this.pad.testing) return
    if ((e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) &&
      (e.key.startsWith('Arrow') || e.key === ' ' || e.key === 'Enter')) return
    if (e.key === ' ' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return
    if (this.pad.press(e, this.command)) e.preventDefault()
  }
  private routes() {
    return html`<select aria-label="Journey" .value=${String(this.route)} ?disabled=${!!this.flight?.take}
      @change=${(e: Event) => {
        this.route = +(e.target as HTMLSelectElement).value
        if (this.session) {
          this.flight!.track = this.selected
          this.select(0)
        }
        this.status = ''
        this.requestUpdate()
      }}>${[...excursions, ...this.stored.map(t => t.name)].map((name, i) =>
        html`<option value=${i} ?selected=${i === this.route}>${name}</option>`)}</select>`
  }
  private scrub(f: Flight) {
    return html`<input type="range" min="0" max=${duration(f.track)} step=".01" .value=${String(f.time)}
      aria-label="Seek rail" @input=${(e: Event) => {
        f.playing = false
        f.seek((e.target as HTMLInputElement).valueAsNumber)
      }}>`
  }
  private moveStation(e: PointerEvent) {
    const surface = e.currentTarget as HTMLElement
    const f = this.flight!, points = f.track.points
    const rect = surface.getBoundingClientRect()
    const x = 200 * (e.clientX - rect.left) / rect.width, y = 140 * (e.clientY - rect.top) / rect.height
    if (e.type === 'pointerdown') {
      if (e.button !== 0 || !e.isPrimary) return
      let score = Infinity
      points.forEach((p, i) => {
        const error = this.side ? Math.abs(8 + p.t / duration(f.track) * 184 - x) :
          Math.hypot(100 + p.x * 5 - x, 70 + p.z * 4 - y)
        if (error < score) {
          score = error
          this.station = i
        }
      })
      surface.setPointerCapture(e.pointerId)
      this.select(this.station)
      this.requestUpdate()
      return
    }
    if (!surface.hasPointerCapture(e.pointerId)) return
    const p = points[this.station]!
    if (this.side) p.y = clampFlight((117 - y) / 5, .15, 27)
    else {
      p.x = (x - 100) / 5
      p.z = (y - 70) / 4
    }
    if (f.track.loop && (!this.station || this.station === points.length - 1)) {
      const end = points[this.station ? 0 : points.length - 1]!
      Object.assign(end, p, { t: end.t })
    }
    this.chart.redraw()
    this.select(this.station)
    this.requestUpdate()
  }
  private editor(f: Flight) {
    const points = f.track.points, p = points[this.station]!
    return html`<section class="console editor">
      <header><strong>PATHFINDER / TRACK</strong>${this.routes()}<button @click=${this.back}>Back</button></header>
      <div class="tabs"><button aria-pressed=${!this.side} @click=${() => { this.side = false; this.requestUpdate() }}>Plan</button>
        <button aria-pressed=${this.side} @click=${() => { this.side = true; this.requestUpdate() }}>Elevation</button>
        <output>${timecode(f.time)} · ${f.lifted ? 'Lift ' + f.lifted.toFixed(2) + ' m' : 'Clear'}</output></div>
      <div class="plot" @pointerdown=${this.moveStation} @pointermove=${this.moveStation}>${this.chart.draw(f, this.readTerrain?.(), this.side)}</div>
      ${this.scrub(f)}
      <div class="tabs">
        <button @click=${() => this.command('Previous')}>◀</button>
        Station ${this.station + 1} / ${points.length}
        <button @click=${() => this.command('Next')}>▶</button>
        <button @click=${() => this.command('Station')}>Set at cursor</button>
        <button ?disabled=${!this.station || this.station === points.length - 1} @click=${() => {
          points.splice(this.station, 1)
          this.chart.redraw()
          this.select(this.station)
        }}>Remove</button>
      </div>
      ${(['x', 'y', 'z', 'yaw', 'pitch'] as const).map((key, i) => html`<label>
        ${['East', 'Height', 'South', 'Pan', 'Tilt'][i]}
        <input type="range" min=${[-25,.15,-25,-3.142,-1.54][i]} max=${[25,27,25,3.142,1.54][i]}
          step=".01" .value=${String(p[key])} @input=${(e: Event) => {
            p[key] = (e.target as HTMLInputElement).valueAsNumber
            if (f.track.loop && (!this.station || this.station === points.length - 1)) points[this.station ? 0 : points.length - 1]![key] = p[key]
            this.chart.redraw()
            this.select(this.station)
          }}><output>${p[key].toFixed(2)} ${i < 3 ? 'm' : 'rad'}</output></label>`)}
      <footer><label><input type="checkbox" .checked=${f.track.loop}
        @change=${() => f.track.loop = !f.track.loop}> Repeat</label>
        <button @click=${() => {
          f.track.name = 'Rail ' + (this.stored.length + 1)
          this.save(f.track)
        }}>Save copy</button>
        <button @click=${() => { f.seek(0); this.goto('Bridge'); f.play() }}>Ride</button></footer>
      <small>${this.status || 'Drag a station in plan or elevation. The camera stays 35 cm above terrain.'}</small>
    </section>`
  }
  private meter() {
    const pad = this.pad
    const button = (i: number) => pad.device.physical.get('pad:b' + i) ?? 0
    const stick = (i: number) => 19 * (pad.device.level('pad:a' + i + '+') - pad.device.level('pad:a' + i + '-'))
    return svg`<svg viewBox="0 0 250 164" aria-hidden="true" stroke="#96ffc9" fill="none" stroke-width="2">
      <path d="M19 51Q24 14 54 14H85L99 25H151L165 14H196Q226 14 231 51L245 130Q244 155 222 149L180 110H70L28 149Q6 155 5 130Z"/>
      <path d="M46 35h15v15h15v15H61v15H46V65H31V50h15Z"/>
      ${[0,1].map(i => svg`<g transform="translate(${85 + i * 80} 94)">
        <circle r="27"/><circle r="21"/>
        <circle cx=${stick(2 * i)} cy=${stick(2 * i + 1)} r="7" fill="#ffc153" stroke="none"/></g>`)}
      ${[[198,76],[217,57],[179,57],[198,38],[107,48],[143,48]].map(([x,y],i) => svg`<circle
        cx=${x} cy=${y} r="8" fill=${button(i < 4 ? i : i + 4) > .3 ? '#ffbe66' : 'none'}/>`)}
    </svg>`
  }
  private controls() {
    const pad = this.pad, value = pad.level(this.axis), shaped = response(pad.curve, value)
    const line = Array.from({length: 51}, (_,i) => (i * 2) + ',' + (100 - response(pad.curve, i / 50) * 100)).join(' ')
    return html`<section class="console calibration">
      <div class="panel" style="background-image:url(${panel})">
        <div class="scope">
          <div>${this.meter()}</div>
          <div><b>${this.axis.toUpperCase()}</b>
          ${svg`<svg viewBox="-5 -5 110 110" aria-hidden="true"><polyline points=${line} fill="none" stroke="#ffcf55" stroke-width="2"/>
            <circle cx=${value * 100} cy=${100 - shaped * 100} r="4" fill="#fff"/></svg>`}
          </div>
          <output>${Math.round(100 * value)}% → ${Math.round(shaped * 100)}% · ${pad.curve.toUpperCase()}</output>
        </div>
        <button class="test" aria-label="Test input" @pointerdown=${(e:PointerEvent) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
          pad.touch.set(this.axis,.75)
        }} @lostpointercapture=${() => pad.touch.clear()}></button>
        <button class="store" aria-label="Save pilot settings" @click=${() => { pad.save(); this.back() }}></button>
        ${(['Forward', 'Play', 'Look right'] as const).map((a, i) => html`<button class="mode"
          style="top:${24 + i * 12}%" aria-label=${'Select ' + a} @click=${() => { pad.clear(); this.axis = a }}></button>`)}
        <button class="learn" @click=${() => pad.learning ? pad.clear() : pad.learn(this.axis)} aria-label="Learn gamepad input"></button>
        <button class="return" @click=${this.back} aria-label="Back to cockpit"></button>
      </div>
      <header><strong>PILOT CONTROLS</strong><button @click=${this.back}>Back</button></header>
      <small>${this.pilotEnabled ? pad.device.status : 'Gamepad disabled in KEYBINDINGZZZZZ'}</small>
      <div class="tabs">
        <select aria-label="Pilot action" @change=${(e:Event) => { pad.clear(); this.axis = (e.target as HTMLSelectElement).value as PilotAction }}>
          ${actions.map(a => html`<option ?selected=${a === this.axis}>${a}</option>`)}</select>
        <output>${sourceLabel(pad.source(this.axis))} · ${sourceLabel(pilotMap[this.axis][1])}</output>
        <button @click=${() => pad.learning ? pad.clear() : pad.learn(this.axis)}>${pad.learning ? 'Cancel' : 'Learn'}</button>
      </div>
      <label>Response <select aria-label="Response" @change=${(e:Event) => {
        pad.curve = (e.target as HTMLSelectElement).value as Shape; pad.save()
      }}>${shapes.map(s => html`<option ?selected=${pad.curve === s}>${s}</option>`)}</select></label>
      ${(['zone', 'lag'] as const).map((key, i) => html`<label>${i ? 'Inertia' : 'Dead zone'}
        <input type="range" min=${i ? 0 : 5} max=${i ? 600 : 50} .value=${String(i ? pad.lag : pad.zone || pad.device.deadZone * 100)}
          @input=${(e:Event) => { pad[key] = (e.target as HTMLInputElement).valueAsNumber }} @change=${() => pad.save()}>
        <output>${i ? pad.lag + ' ms' : Math.round(pad.zone || pad.device.deadZone * 100) + '%'}</output></label>`)}
      <footer><label><input type="checkbox" .checked=${pad.inverted} @change=${() => { pad.inverted = !pad.inverted; pad.save() }}>Invert Y</label>
        <button @click=${() => pad.reset()}>Reset pilot layout</button></footer>
      <small>${pad.learning ? 'Move a stick or press a button. Existing assignments swap.' :
        pad.saved ? 'Test here without moving the camera. Changes save automatically.' : 'Session only · storage unavailable'}</small>
    </section>`
  }
  private bridge(f: Flight) {
    const ground = this.readTerrain?.()
    return html`<div class="deck">
      <div class="rim" style="background-image:url(${cockpit})"></div>
      <div class="shell" style="background-image:url(${cockpit})"></div>
      <button class="crt plan" aria-label="Edit rail plan" ?disabled=${!!f.take}
        @click=${() => { this.side = false; this.goto('Route') }}>${this.chart.draw(f, ground, false)}<b>${f.mode} / ${f.look}</b></button>
      <button class="crt side" aria-label="Edit elevation" ?disabled=${!!f.take}
        @click=${() => { this.side = true; this.goto('Route') }}>${this.chart.draw(f, ground, true)}
        <b>${f.lifted ? 'LIFT +' + f.lifted.toFixed(1) : f.eye.y.toFixed(1) + ' m'} / ${f.eye.zoom.toFixed(1)}×</b></button>
      <output class="time" ?data-hot=${!!f.take}>${timecode(f.take ? f.elapsed : f.time)}</output>
      <button class="physical rewind" aria-label="Rewind" @click=${() => { f.playing = false; f.seek(0) }}></button>
      <button class="physical play" aria-label="Play or pause rail" aria-pressed=${f.playing} @click=${() => this.command('Play')}></button>
      <button class="physical stop" aria-label="Stop" @click=${() => { f.finish(); f.playing = false; this.collect(f) }}></button>
      <button class="physical rec" aria-label="Record flight" aria-pressed=${!!f.take} @click=${() => this.command('Record')}></button>
      <button class="physical stick" ?disabled=${!!f.take} aria-label="Pilot controls" @click=${() => this.command('Controls')}></button>
      <input class="lever" aria-label="Rail speed" type="range" min="-2" max="2" step=".05" .value=${String(f.speed)}
        @input=${(e: Event) => { f.speed = (e.target as HTMLInputElement).valueAsNumber }}>
      <div class="seek">${this.scrub(f)}</div>
    </div>
    <nav>
      <button @click=${() => f.fly()} aria-pressed=${f.mode === 'Fly'}>Fly</button>
      <button @click=${() => this.command('Play')} aria-pressed=${f.playing}>${f.playing ? 'Hold' : 'Ride'} ${f.speed.toFixed(1)}×</button>
      ${this.routes()}
      <button @click=${() => this.command('Target')}>Aim · ${f.look}</button>
      <button ?disabled=${!!f.take} @click=${() => this.goto('Route')}>Route</button>
      <button ?disabled=${!!f.take} @click=${() => this.goto('Controls')}>Controls</button>
      <button @click=${() => this.goto('Clean')}>Clean</button>
      <button @click=${this.exit}>Exit</button>
    </nav>
    <div class="foot">
      <output>${f.take ? '● REC ' + timecode(f.elapsed) : this.status || (f.mode === 'Fly' ?
        this.pad.device.hasPad ? 'PAD · FLY' : 'WASD · Q/E · ARROWS' : f.track.name)}</output>
      <button class="mobile-rec" aria-pressed=${!!f.take} @click=${() => this.command('Record')}>● REC</button>
    </div>
    ${this.joystick(false)}${this.joystick(true)}`
  }
  private joystick(right: boolean) {
    const [l, r, u, d]: [PilotAction, PilotAction, PilotAction, PilotAction] = right ? ['Look left', 'Look right', 'Look up', 'Look down'] :
      ['Left', 'Right', 'Forward', 'Reverse']
    const move = (e: PointerEvent) => {
      const el = e.currentTarget as HTMLElement
      if (!el.hasPointerCapture(e.pointerId)) return
      const rect = el.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width * 2 - 1, y = (e.clientY - rect.top) / rect.height * 2 - 1
      const length = Math.max(1, Math.hypot(x, y))
      this.pad.touch.set(l, -x / length).set(r, x / length).set(u, -y / length).set(d, y / length)
    }
    return html`<div class="joystick ${right ? 'right' : 'left'}" title=${right ? 'Look' : 'Move'}
      @pointerdown=${(e: PointerEvent) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); move(e) }}
      @pointermove=${move} @lostpointercapture=${() => { for (const key of [l,r,u,d]) this.pad.touch.delete(key) }}>
      <i style="transform:translate(${(this.pad.level(r) - this.pad.level(l)) * 80}%,${(this.pad.level(d) - this.pad.level(u)) * 80}%)"></i>
    </div>`
  }
  protected override render() {
    const f = this.flight
    return html`<article>
      <img src=${cockpit} alt="PATHFINDER cockpit with route and elevation displays">
      <header><strong>PATHFINDER</strong><span>CAMERA RAIL / 01</span></header>
      <div class="tabs">${this.routes()}
        <button @click=${() => this.enter(true)}>Ride</button><button @click=${() => this.enter(false)}>Fly free</button>
      </div>
      <small>Fly with sticks or WASD. R or Back on the pad records a flight. Tap a clean view to return. Esc steps back.</small>
      ${this.status ? html`<output>${this.status}</output>` : nothing}
      <div class="tabs">
        <input type="file" accept=".json,application/json" hidden @change=${this.openFile}>
        <button @click=${() => this.renderRoot.querySelector<HTMLInputElement>('input[type=file]')?.click()}>Import</button>
        <button @click=${() => saveJSON(JSON.stringify({ format: 'pathfinder-1', track: this.selected }), 'pathfinder')}>Export</button>
        ${this.route >= excursions.length ? html`<button @click=${this.removeStored}>Remove</button>` : nothing}
        <button @click=${() => emit(this, 'pilot-video', null)}>Video recorder ↗</button>
      </div>
      <footer>
        <span>${this.stored.length} saved · ${this.sceneName}</span></footer>
    </article>
    <dialog aria-label="PATHFINDER cockpit" @keydown=${this.key} @keyup=${(e: KeyboardEvent) => this.pad.device.release(e)}
      @cancel=${(e: Event) => { e.preventDefault(); this.back() }}>
      ${this.session && f ? this.page === 'Bridge' ? this.bridge(f) : this.page === 'Route' ? this.editor(f) :
        this.page === 'Controls' ? this.controls() : html`<button class="reveal" aria-label="Return to cockpit" @click=${this.back}><span>Cockpit</span></button>` : nothing}
    </dialog>`
  }
}
customElements.define('pathfinder-studio', PathfinderStudio)
