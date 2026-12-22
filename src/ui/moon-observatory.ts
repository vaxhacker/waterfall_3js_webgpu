import { LitElement, html } from 'lit'
import type { CameraRig } from '../sim/camera'
import {
  airborne, effectKey, effectState, moonBlocked, moonEffects, moonState, moonView,
  type MoonbeamKey, type MoonEffect, type MoonState, type MoonView,
} from '../sim/moonlight'
import { controls, type Settings } from '../sim/settings'
import './control-path'
import { emit } from './events'
import type { Field } from './fields'
import { bowAt, discAt, lookFor, paintScene, scene } from './moonlit-scene'
import type { PictureDialSpec } from './picture-dial'
import './picture-dial'
import './status-lamps'
import type { StatusLamp } from './status-lamps'
import { advice } from './advice'
import { VisibleMeter } from './visible-meter'
import styles from './styles/moon-observatory.css'

const names: Record<MoonEffect, string> = {
  light: 'Moonlight', glint: 'Silver glint', glow: 'Moon glow', ring: 'Lunar ring',
  beams: 'Moon beams', mist: 'Moonlit mist', bow: 'Moonbow',
}
/** Where to bring the moon back, without and with the Orrery clock. */
const remedies: Partial<Record<string, readonly [Field, Field]>> = {
  'No moon': ['moon', 'orreryMoonRadius'], 'Below horizon': ['moonY', 'orreryMoonMean'], 'New moon': ['moonPhase', 'orreryMoonMean'],
  'Total eclipse': ['orreryShadow', 'orreryShadow'],
}
const degree = (n: number) => n.toFixed(1) + '°'
const amount = (key: MoonbeamKey, value: number) => {
  const [, , , step, unit] = controls[key]
  return value.toFixed(String(step).split('.')[1]?.length ?? 0) + unit
}

/** The observation window: the moon over the falls, the figures it is drawn
 * from and a lamp for each effect. It reads the shared sky and never writes
 * to the scene except through a grip that somebody moves.
 * @fires tune
 * @fires pick with the key behind a lamp */
export class MoonObservatory extends LitElement {
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, running: { type: Boolean },
    readTime: { attribute: false }, rig: { attribute: false },
  }
  static override styles = styles
  declare settings: Settings
  declare live?: Settings
  declare running?: boolean
  declare readTime?: () => number
  declare rig?: CameraRig
  private drawn = ''
  private state!: MoonState
  private view: MoonView | undefined

  constructor() {
    super()
    new VisibleMeter(this, 160, () => {
      const s = this.live ?? this.settings
      return !!this.rig || !!this.running && !!(s.orreryEnabled ? s.orreryRate : s.moonSpeed)
    })
  }
  protected override willUpdate() {
    const s = this.live ?? this.settings
    this.state = moonState(s, this.readTime?.() ?? 0)
    const camera = this.rig?.camera, m = camera?.matrixWorld.elements
    this.view = camera && m
      ? moonView(s, this.state, { forward: [-m[8], -m[9], -m[10]], fov: camera.fov, aspect: camera.aspect }) : undefined
  }
  protected override updated() {
    const s = this.live ?? this.settings, look = lookFor(s, this.state)
    const { sun, altitude, azimuth, radius, shadow, star } = this.state
    const key = [
      ...sun, altitude, azimuth, radius, shadow, star, ...Object.values(look).flat(), airborne(s), s.ripple,
      s.moonBeamWidth, s.moonBeamSoftness, s.moonBeamReach, s.moonBeamShade, s.haloRadius, s.haloWidth, s.dispersion, s.bowWidth,
    ].map(n => Number(n).toFixed(3)).join()
    if (key === this.drawn) return
    const canvas = this.renderRoot.querySelector('canvas')
    if (!canvas) return
    this.drawn = key
    paintScene(canvas, s, this.state, look)
  }
  private grip(id: MoonEffect, at: readonly [number, number], along: readonly [number, number], side?: 'left'): PictureDialSpec {
    const key = effectKey[id], [, min, max, step] = controls[key], value = this.settings[key]
    return {
      id, label: names[id], value, min, max, step, along, text: amount(key, value), hint: advice[key] ?? '',
      at: [at[0] + along[0] * value, at[1] + along[1] * value],
      idle: !!effectState(this.live ?? this.settings, this.state, id, this.view).reason,
      ...(side ? { side } : {}),
    }
  }
  private grips() {
    const moon = discAt(this.state), bow = bowAt(moon)
    // Keep the two grips of the disc in the picture when it has set.
    const y = Math.min(moon.y, 176), left = moon.x > 320
    const side = left ? -1 : 1
    return [
      this.grip('glow', [moon.x + side * 78, Math.max(50, y - 44)], [side * 25, -2], left ? 'left' : undefined),
      this.grip('beams', [moon.x - side * 66, y + 58], [-side * .62, .28], left ? undefined : 'left'),
      this.grip('mist', bow.x > 320 ? [236, 352] : [404, 352], [0, -28], bow.x > 320 ? 'left' : undefined),
      this.grip('glint', [300, 414], [36, 0]),
      this.grip('bow', [bow.x + (bow.x > 320 ? 88 : -88), 344], [0, -9], bow.x > 320 ? undefined : 'left'),
    ]
  }
  private lamp(id: MoonEffect): StatusLamp {
    const s = this.live ?? this.settings
    const { value, reason } = effectState(s, this.state, id, this.view)
    return { id, label: names[id], state: !reason ? 'lit' : value ? 'held' : 'off', text: reason || amount(effectKey[id], value) }
  }
  private figures() {
    const s = this.live ?? this.settings, { altitude, azimuth, phase, eclipse, bounce, orbital, radius } = this.state
    return [
      ['Altitude', degree(altitude)],
      ['Bearing', degree((azimuth % 360 + 360) % 360)],
      ['Radius', degree(radius)],
      ['Sunlit', (100 * phase).toFixed(1) + '%'],
      ['Eclipse', orbital ? (100 * eclipse).toFixed(1) + '%' : 'None'],
      ['Reaches water', bounce && !moonBlocked(s, this.state) ? bounce.toFixed(3) + '×' : 'None'],
      ['Phase from', orbital ? 'Orrery orbit' : s.orreryEnabled ? 'Orrery, by hand' : 'Set by hand'],
    ] as const
  }
  protected override render() {
    const s = this.live ?? this.settings, { altitude, phase, eclipse } = this.state
    const blocked = moonBlocked(s, this.state)
    const status = blocked || (eclipse > .001 ? 'Lunar eclipse' : phase > .97 ? 'Full moon' : phase > .53 ? 'Gibbous' : phase > .47 ? 'Half moon' : 'Crescent')
    const summary = `Moon over the falls. ${status}, altitude ${degree(altitude)}, ${Math.round(100 * phase)}% sunlit.`
    const remedy = remedies[blocked]?.[s.orreryEnabled && !(blocked === 'New moon' && s.orreryPhaseLock) ? 1 : 0]
    const grips = this.grips()
    return html`<div class="bezel">
        <div class="glass" @adjust=${(e: CustomEvent<number>) => {
          const spec = (e.composedPath() as HTMLElement[]).find(n => n.localName === 'picture-dial')
          const id = spec?.dataset?.effect as MoonEffect | undefined
          if (id) emit(this, 'tune', { [effectKey[id]]: Number(e.detail.toFixed(2)) })
        }}>
          <canvas width=${2 * scene.width} height=${2 * scene.height} role="img" aria-label=${summary}></canvas>
          ${grips.map(spec => html`<picture-dial data-effect=${spec.id} .spec=${spec} .width=${scene.width} .height=${scene.height}></picture-dial>`)}
        </div>
        <p class="status" data-blocked=${blocked ? 'yes' : 'no'}><b>${status}</b>${remedy
          ? html`<control-path .field=${remedy} link></control-path>` : html`<span>Size and spacing are not to scale</span>`}</p>
      </div>
      <dl class="telemetry" aria-label="Lunar telemetry">${this.figures().map(([name, value]) => html`<div><dt>${name}</dt><dd>${value}</dd></div>`)}</dl>
      <status-lamps label="Lunar effects" hint="Go to this control." .lamps=${moonEffects.map(id => this.lamp(id))}
        @pick=${(e: CustomEvent<MoonEffect>) => {
          e.stopPropagation()
          emit(this, 'pick', effectKey[e.detail])
        }}></status-lamps>`
  }
}
customElements.define('moon-observatory', MoonObservatory)
