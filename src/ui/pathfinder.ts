import { appTitles } from '../app-titles'
import { html, LitElement, nothing, svg } from 'lit'
import { Euler } from 'three'
import { PilotControls, actions, pilotMap, type PilotAction } from '../controls/pilot'
import { type InputMonitor, sourceLabel } from '../controls/devices'
import { response, shapes, type Shape } from '../controls/bindings'
import type { CameraRig } from '../sim/camera'
import { Flight, centered, duration, neutral, type Sticks, type Track } from '../sim/pathfinder'
import { emit } from './events'
import type { FlightTrials } from '../achievements/flight'
import type { Terrain } from '../sim/terrain'
import { FlightChart } from './flight-chart'
import { scenePath } from '../path-store'
import type { StudioWindow } from './studio-window'
import panel from './samples/pilot.webp'
import style from './styles/pathfinder.css'

const timecode = (t: number) => [Math.floor(t / 60), Math.floor(t % 60), Math.floor(t * 100 % 100)]
  .map(n => String(n).padStart(2, '0')).join(':')
export type PilotSession = {
  acceptsMotion?: () => boolean
  scene: string
  blocked?: string
  suspend: () => void
  flight: Flight
  monitor: InputMonitor
  update: (dt: number, enabled: boolean, zone: number) => void
  key: (event: KeyboardEvent) => boolean
  release: (event: KeyboardEvent) => void
  panel?: StudioWindow
  trials?: FlightTrials
  exit: () => void
  leave?: () => void
}

class PathfinderStudio extends LitElement {
  static override styles = style
  static override properties = {
    pathClock: { attribute: false }, rig: { attribute: false }, terrain: { attribute: false }, sceneName: {}, preview: { type: Boolean },
  }
  declare pathClock?: import('../sim/path-clock').PathClock
  declare rig?: CameraRig
  declare terrain?: Terrain
  private readonly chart = new FlightChart()
  declare preview?: boolean
  declare sceneName?: string
  private readonly pad = new PilotControls()
  private session?: PilotSession
  private owner?: CameraRig
  private track: Track | undefined
  private scene = ''
  private revision = 0
  private status = ''
  private axis: PilotAction = 'Look right'
  private elapsed = 0
  private pilotEnabled = true
  private readonly pointers = new Map<number, HTMLElement>()
  private get flight() { return this.session?.flight }
  private get display() { return this.flight ?? this.pathClock?.current }
  private displayed: Flight | undefined
  private refresh = () => {
    // A folded display needs the one update that ends playback. Otherwise
    // there is no subsequent clock tick to take the sticks back to neutral.
    if (this.displayed !== this.display || this.checkVisibility()) this.requestUpdate()
    this.displayed = this.display
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.pathClock) this.pathClock.watch = this.refresh
  }

  protected override willUpdate(changes: Map<PropertyKey, unknown>) {
    if (changes.has('pathClock') && this.pathClock) this.pathClock.watch = this.refresh
    if (changes.has('sceneName') && !this.preview) {
      this.exit()
      this.scene = this.sceneName ?? ''
      this.track = undefined
      this.status = ''
      const revision = ++this.revision
      if (!this.scene) return
      scenePath(this.scene).then(track => {
        if (revision !== this.revision) return
        this.track = track
        if (this.flight) this.flight.track = track
        this.requestUpdate()
      }).catch(() => this.message(revision, 'Could not read this scene’s path.'))
    }
  }
  private message(revision: number, text: string) {
    if (revision !== this.revision) return
    this.status = text
    this.requestUpdate()
  }
  private collect() {
    const f = this.flight
    if (!f || !this.session?.panel) return
    this.session.trials?.observe(f, this.session.panel.folded)
    if (this.session.panel.hasAttribute('recording') !== !!f.take)
      this.session.panel.toggleAttribute('recording', !!f.take)
    if (f.rejected) {
      f.rejected = false
      this.status = 'Recording discarded · saved path unchanged'
      this.requestUpdate()
    }
    if (!f.track || f.track === this.track) return
    this.track = f.track
    const revision = ++this.revision
    this.status = 'Saving…'
    const saved = this.session.trials?.saving(this.track)
    scenePath(this.scene, this.track).then(() => {
      saved?.()
      this.message(revision, 'Path saved · REC replaces it')
    }, () => this.message(revision, 'Storage unavailable. Keep this window open to replay.'))
  }
  private enter() {
    const rig = this.rig
    if (!rig || this.preview || !this.scene) return
    if (this.flight) return this.flight
    const camera = rig.camera, { x, y, z } = camera.position
    const e = new Euler().setFromQuaternion(camera.quaternion, 'YXZ')
    const flight = new Flight({ x, y, z, yaw: e.y, pitch: e.x, roll: e.z, fov: camera.fov, t: 0 }, this.track)
    flight.sticks = centered
    const { device, assignments } = this.pad
    const gate: PilotSession = { scene: this.scene, flight, monitor: { device, assignments },
      acceptsMotion: () => !this.pad.testing && !this.pad.learning && !flight.playing && this.pad.level('Brake') < .55,
      update: this.updatePilot, key: this.key, suspend: this.suspend,
      exit: () => this.exit(), release: e => this.pad.device.release(e) }
    emit(this, 'pilot-enter', gate)
    if (!gate.leave) {
      this.status = gate.blocked ?? 'Finish the tour or A/B mix to fly.'
      this.requestUpdate()
      return
    }
    this.session = gate
    this.status = ''
    this.owner = rig
    this.requestUpdate()
    return flight
  }
  private exitAuto() {
    emit(this, 'pilot-stop', null)
    this.requestUpdate()
  }
  private exit() {
    if (!this.session) return
    this.session.flight.stop()
    this.collect()
    this.pad.testing = false
    this.suspend()
    this.session.leave?.()
    delete this.owner
    delete this.session
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.exit()
    if (this.pathClock?.watch === this.refresh) delete this.pathClock.watch
    super.disconnectedCallback()
  }
  private releaseSticks() {
    for (const [id, el] of this.pointers) if (el.hasPointerCapture(id)) el.releasePointerCapture(id)
    this.pointers.clear()
    this.pad.touch.clear()
  }
  private suspend = () => {
    this.releaseSticks()
    this.pad.clear()
    if (this.flight) {
      this.flight.sticks = centered
      this.flight.input = neutral()
    }
  }
  private readonly updatePilot = (dt: number, enabled: boolean, zone: number) => {
    const f = this.flight!
    if (!this.isConnected || this.rig !== this.owner) return this.exit()
    this.pilotEnabled = enabled
    this.collect()
    if (!dt) return this.suspend()
    const panel = this.session?.panel
    if (this.pointers.size && (panel?.folded || panel?.hidden || !this.checkVisibility())) this.releaseSticks()
    const device = this.pad.device
    const input = this.pad.read(dt, enabled ? device.gamepads() ?? [] : [], zone, this.command)
    f.sticks = this.pad.sticks
    f.input = f.playing || this.pad.level('Brake') >= .55 ? neutral() : input
    this.session?.trials?.steer(this.pad, f)
    this.elapsed += dt
    if (this.elapsed >= .1 && panel && !panel.folded && !panel.hidden) {
      this.elapsed = 0
      this.requestUpdate()
    }
  }
  private command = (a: PilotAction) => {
    if (a === 'Brake' && !this.flight && this.pathClock?.current) {
      this.exitAuto()
      return
    }
    const f = this.flight ?? this.enter()
    if (!f) return
    switch (a) {
      case 'Record':
        if (f.playing || this.pad.testing) return
        if (f.take) f.stop()
        else { this.status = ''; f.record() }
        break
      case 'Play':
        if (f.playing) f.stop()
        else f.play()
        break
      case 'Brake': f.stop(); break
      case 'Fold': {
        this.releaseSticks()
        const panel = this.session?.panel
        if (panel) panel.folded = !panel.folded
        return
      }
      case 'Controls':
        if (f.take || f.playing) return
        this.pad.clear()
        this.pad.testing = !this.pad.testing
        break
      default: return
    }
    this.collect()
    this.requestUpdate()
  }
  private key = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (this.pad.testing) this.command('Controls')
      else if (this.flight?.take || this.flight?.playing) this.command('Brake')
      else this.exit()
    } else {
      if (this.pad.testing) {
        if (e.key.toLowerCase() !== 'c') return false
        if (!e.repeat) this.command('Controls')
      } else if (!this.pad.press(e, this.command)) return false
    }
    e.preventDefault()
    return true
  }
  private instruments() {
    const f = this.display, p = f?.eye
    const ground = this.preview ? undefined : this.terrain
    const degrees = 180 / Math.PI
    const heading = Math.round(360 - (p?.yaw ?? 0) * degrees) % 360
    const length = duration(f?.track ?? this.track)
    const time = f?.take || f?.playing ? f.time : length
    const mode = f?.take ? '● REC' : f?.playing ? '▶ PLAY' : f ? 'FLY' : 'STBY'
    return html`<div class="hud">
      <div class="survey">${ground ? this.chart.draw(ground, f, f?.track ?? this.track) : nothing}</div>
      <div class="data">
        <strong class=${f?.take ? 'hot' : ''}>${mode}</strong>
        <output>${timecode(time)}</output>
        <span>HDG <b>${p ? String(heading).padStart(3, '0') : '—'}°</b></span>
        <span>ALT <b>${p ? p.y.toFixed(1) : '—'} m</b></span>
        <span>FOV <b>${p ? Math.round(p.fov) : '—'}°</b></span>
      </div>
      <div class="tape"><i style="width:${f?.take ? time/3 : length ? time/length*100 : 0}%"></i></div>
    </div>`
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
    return html`<div class="scope">
          <div>${this.meter()}</div>
          <div><b>${this.axis.toUpperCase()}</b>
          ${svg`<svg viewBox="-5 -5 110 110" aria-hidden="true"><polyline points=${line} fill="none" stroke="#ffcf55" stroke-width="2"/>
            <circle cx=${value * 100} cy=${100 - shaped * 100} r="4" fill="#fff"/></svg>`}
          </div>
          <output>${Math.round(100 * value)}% → ${Math.round(shaped * 100)}% · ${pad.curve.toUpperCase()}</output>
        </div>`
  }
  private padSettings() {
    const pad = this.pad
    return html`<section>
      <small>${this.pilotEnabled ? pad.device.status : `Gamepad disabled in ${appTitles.bindings}`}</small>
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
  private joystick(right: boolean, sticks: Sticks, replay: boolean) {
    const x = sticks[right ? 2 : 0], y = sticks[right ? 3 : 1]
    const travel = 76 / Math.max(1, Math.hypot(x, y))
    const [l, r, u, d]: [PilotAction, PilotAction, PilotAction, PilotAction] = right ? ['Look left', 'Look right', 'Look up', 'Look down'] :
      ['Left', 'Right', 'Forward', 'Reverse']
    const move = (e: PointerEvent) => {
      const el = e.currentTarget as HTMLElement
      if (replay || !el.hasPointerCapture(e.pointerId)) return
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return this.releaseSticks()
      const x = (e.clientX - rect.left) / rect.width * 2 - 1, y = (e.clientY - rect.top) / rect.height * 2 - 1
      const length = Math.max(1, Math.hypot(x, y))
      this.pad.touch.set(l, -x / length).set(r, x / length).set(u, -y / length).set(d, y / length)
    }
    return html`<div class="joystick ${right ? 'right' : 'left'}" title=${right ? 'Look' : 'Move'} ?data-active=${!!(x || y)}
      @pointerdown=${(e: PointerEvent) => {
        if (replay) return
        const el = e.currentTarget as HTMLElement
        this.pointers.set(e.pointerId, el)
        el.setPointerCapture(e.pointerId)
        move(e)
      }}
      @pointermove=${move} @lostpointercapture=${(e: PointerEvent) => {
        this.pointers.delete(e.pointerId)
        for (const key of [l,r,u,d]) this.pad.touch.delete(key)
      }}>
      <i style="transform:translate(${x * travel}%,${y * travel}%)"></i>
    </div>`
  }
  protected override render() {
    const f = this.display, testing = this.pad.testing
    const touring = !!this.pathClock?.touring
    const replay = !!f?.playing
    const sticks = (replay ? f?.eye.sticks : f?.sticks) ?? centered
    const busy = touring || !!(this.flight?.take || this.flight?.playing)
    return html`<article>
      <div class="panel" style="background-image:url(${panel})">
        <div class="screen">${testing ? this.controls() : this.instruments()}</div>
        <div class="modes">
          <button aria-pressed=${!!this.flight && !testing} ?disabled=${busy}
            @click=${() => testing ? this.command('Controls') : this.enter()}>Fly</button>
          <button aria-label="Pilot controls" aria-pressed=${testing} ?disabled=${busy}
            @click=${() => this.command('Controls')}>Pad</button>
          <button aria-label="Release camera" ?disabled=${!f || busy} @click=${() => this.flight ? this.exit() : this.exitAuto()}>Off</button>
        </div>
        <div class="transport">
          <button class="rec" aria-label="Record flight" aria-pressed=${!!f?.take}
            ?disabled=${touring || testing || !!this.flight?.playing} @click=${() => this.command('Record')}>● Rec</button>
          <button ?disabled=${touring || !(f?.playing || f?.take)} @click=${() => this.command('Brake')}>■ Stop</button>
          <button ?disabled=${testing || !this.track || busy} @click=${() => this.command('Play')}>▶ Play</button>
        </div>
      </div>
      ${testing ? this.padSettings() : html`
        <div class="legend" role="status">${f?.take ? 'Recording · Stop to save this scene’s path' :
          touring ? (f ? 'Tour · PATHFINDER' : 'Tour · Scene camera') : f?.playing ? 'Playing recorded path' : this.status || (this.track ? 'REC replaces this scene’s path' : 'Fly to explore · REC to start a path')}</div>
        ${f ? html`<div class="sticks" ?data-replay=${replay}>
          ${this.joystick(false, sticks, replay)}<b>MOVE</b>
          <div>${(['Climb','Descend'] as const).map((action, i) => html`<button aria-label=${action} ?disabled=${replay} ?data-active=${i ? sticks[4] < 0 : sticks[4] > 0}
            @pointerdown=${(e: PointerEvent) => {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
              this.pad.touch.set(action, 1)
            }} @lostpointercapture=${() => this.pad.touch.delete(action)}>${i ? '−' : '+'}</button>`)}</div>
          <b>LOOK</b>${this.joystick(true, sticks, replay)}
        </div>` : nothing}
        <small>${this.pad.device.hasPad ? 'L Move · R Look · LT/RT Lift · Back REC · Y Fold' :
          'WASD Move · Arrows Look · Q/E Lift · R REC · H Fold'}</small>`}
    </article>`
  }
}
customElements.define('pathfinder-studio', PathfinderStudio)
