import { html } from 'lit'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import type { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { rockBlocked } from '@waterfallsim/studio/scene/placed-rocks'
import { evenTransit, poolFlow } from '@waterfallsim/studio/scene/pool-flow'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { LivePanel } from '@waterfallsim/studio/ui/live-panel'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/preset-picker'
import styles from './styles/stokes.css'

const modes = ['Periodic', 'Seeded drift', 'Five modes']
const inks = ['#55eacf', '#79a9ff', '#ffd374', '#f98574']

/** An instantaneous streamline drawing of the impact field. The chart
 * samples the same velocity function as the floating debris. No tracer
 * state is written back into the water or kept between views. */
export class StokesStudio extends LivePanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    ...super.properties, terrain: { attribute: false }, readTransit: { attribute: false },
    preview: { type: Boolean, reflect: true },
  }
  declare preview?: boolean
  declare terrain?: Terrain
  declare readTransit?: () => CascadeTransit
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)')

  constructor() {
    super()
    new VisibleMeter(this, 80, () => {
      if (this.hasUpdated) this.paint()
      return !!this.running && !this.still.matches && !this.preview
    }, () => this.paint())
  }

  private paint() {
    const canvas = this.renderRoot.querySelector('canvas')
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !this.settings) return
    const s = this.shown
    const time = this.readTime?.() ?? 0
    const flow = poolFlow(s, this.readTransit?.() ?? evenTransit(s), time, this.terrain)
    const center = flow.land(0)
    const left = flow.land(-.5), right = flow.land(.5)
    const span = Math.max(2, Math.hypot(right.x - left.x, right.z - left.z))
    const scale = 415 / span
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.lineCap = 'round'
    const px = (x: number) => 566 + (x - center.x) * scale
    const py = (z: number) => 40 + (z - center.z) * scale
    // Trace both directions from staggered seeds. A short spatial step
    // keeps tight turns smooth when the jet is running fast.
    for (let j = 0; j < 72; j++) {
      const u = (j % 24 + .5 + .33 * Math.sin(j)) / 24
      const start = flow.land((u - .5) * 1.64)
      const ink = inks[Math.min(3, Math.floor(4 * u))]!
      ctx.strokeStyle = ink
      ctx.lineWidth = j % 7 === 0 ? 2.7 : 1.25
      for (const sign of [-1, 1]) {
        let x = start.x, z = start.z + (.06 + Math.floor(j / 24) * .22) * span
        ctx.beginPath()
        ctx.moveTo(px(x), py(z))
        for (let i = 0; i < 46; i++) {
          const { vx, vz } = flow.velocity(x, z)
          const speed = Math.hypot(vx, vz)
          if (speed < .003) break
          const dt = sign * Math.min(.05, 5.5 / (scale * speed))
          x += dt * vx
          z += dt * vz
          ctx.lineTo(px(x), py(z))
        }
        ctx.globalAlpha = sign > 0 ? .74 : .27
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
  }

  protected override idleReason(key: Parameter) {
    const s = this.shown
    if (key === 'labWake') return rockBlocked(s) || (!s.rocks ? 'A boulder must meet the waterline.' : undefined)
    if (key === 'labFloor' && !(s.hardFloor && s.riverEnabled && s.dyeEnabled)) return 'Needs dye over a hard floor.'
    if (key === 'labMist' && (s.hardFloor || !s.mist || !s.realPlume)) return 'Needs an impact plume over an open pool.'
    if (key === 'labSheet' && s.look !== 'Photorealistic') return 'Visible on the photorealistic sheet.'
    if (key === 'labEddy' && !s.foamCurl) return 'The return currents need foam curl.'
    if (key === 'stokesLight' && !s.foam) return 'Needs moving foam.'
    return undefined
  }

  protected override render() {
    const motion = modes[Math.round(this.shown.labEddy)] ?? modes[0]
    return html`<article aria-label=${appTitles.stokes}>
      <header>
        <canvas width="900" height="302" aria-label="Instantaneous streamlines of the impact current"></canvas>
        <div class="plate"><span>Fluid dynamics</span><h2>${appTitles.stokes}</h2>
          <b>${motion}</b></div>
      </header>
      ${this.preview ? '' : html`<div class="page">
        <preset-picker instant compact subject=${appTitles.stokes} .bank=${appBanks.stokes}
          .settings=${this.settings} hint="Recall only the six Mr. Stokes controls."></preset-picker>
        <div class="fields">
          <section><h3>Currents</h3>${this.field('labEddy')}${this.field('labFloor')}${this.field('labWake')}</section>
          <section><h3>Light &amp; spray</h3>${this.field('stokesLight')}${this.field('labMist')}${this.field('labSheet')}</section>
        </div>
      </div>`}
    </article>`
  }
}
customElements.define('stokes-studio', StokesStudio)
