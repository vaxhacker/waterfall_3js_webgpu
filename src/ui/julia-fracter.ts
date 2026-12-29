import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, type PropertyValues } from 'lit'
import { juliaPrograms, orbitEffects, ridgeDials } from '@waterfallsim/studio/scene/post-programs'
import { zones } from '@waterfallsim/studio/scene/zones'
import { sendKey } from '@waterfallsim/studio/scene/zone-effects'
import { budget, orbitZoom, ridge } from '@waterfallsim/studio/ui/post-study'
import { PostPanel } from '@waterfallsim/studio/ui/post-panel'
import { examples } from '@waterfallsim/studio/ui/mode-samples'
import { materialSends } from '@waterfallsim/studio/ui/zone-sends'
import frames from './samples/orbit-programs.webp'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/orbit-display'
import styles from './styles/julia-fracter.css'

const programs = examples<string>(Object.keys(juliaPrograms), frames)
// Hand-cut block lettering with two horizontal VGA colour ramps.
const logo = html`<svg viewBox="0 0 160 43" aria-hidden="true">
  <defs>
    <linearGradient id="chrome" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="#f4ffff"/><stop offset=".4" stop-color="#58fff8"/>
      <stop offset=".49" stop-color="#2580e8"/><stop offset=".5" stop-color="#6c2ce2"/>
      <stop offset=".72" stop-color="#ff62ed"/><stop offset="1" stop-color="#fff5ab"/>
    </linearGradient>
    <path id="block" d="M4 1h24v32h-4v4H4v-4H0V21h9v8h10V9H4Z
      M32 1h9v28h10V1h9v32h-4v4H36v-4h-4Z
      M64 1h9v28h17v8H64Z M96 5h5V1h9v28h8v8H93v-8h8V13h-5Z
      M122 5h4V1h20v4h4v32h-9V24h-10v13h-9Z M131 9v8h10V9Z" fill-rule="evenodd"/>
  </defs>
  <g transform="translate(7 0) skewX(-10)">
    <use href="#block" x="2" y="4" fill="#49148c"/>
    <use href="#block" fill="url(#chrome)" stroke="#b2fcff" stroke-width=".6"/>
  </g>
</svg>`

export class JuliaFracter extends PostPanel {
  static override styles = [...super.styles, styles]
  protected readonly orbit = true
  private paper?: ImageData

  private lastTime = 0

  constructor() {
    super()
    new VisibleMeter(this, 160, () => !!(this.running && this.readTime && this.source.detailDrift && this.source.detailGain),
      () => {
        if (this.readTime?.() !== this.lastTime) this.sample()
      })
  }

  // The swatch isolates the animated ridge field in foam and moss.
  protected override updated(changes: PropertyValues<this>) {
    const s = this.source, old = changes.get('live')
    if (old && ridgeDials.every(key => s[key] === old[key])) return
    if (!old && this.paper && !changes.has('settings')) return
    this.sample()
  }
  private sample() {
    const s = this.source
    const pen = this.renderRoot.querySelector('canvas')?.getContext('2d')
    if (!pen) return
    this.paper ??= pen.createImageData(192, 14)
    const image = this.paper
    const t = this.readTime?.() ?? 1.37
    this.lastTime = t
    let i = 0
    for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
      const k = Math.min(1, Math.max(0, .52 + 2.7 * (ridge(s, x * .041, y * .041, t) - .5)))
      image.data[i++] = 9 + k ** 3 * 232
      image.data[i++] = 28 + k * 191
      image.data[i++] = 42 + k * 137
      image.data[i++] = 255
    }
    pen.putImageData(image, 0, 0)
  }

  protected override render() {
    const live = this.source
    const off = live.juliaBypass ? 'Bypassed' : !live.julia ? 'Preview'
      : !zones.some(z => live[sendKey('julia', z)]) ? 'All sends dry' : ''
    const state = (off || 'Mix ' + Math.round(live.julia * 100) + '%') + ' · ' + orbitZoom(live).toFixed(2) + '× · ' + budget(live) + ' iter'
    return html`<article class="julia" aria-label=${appTitles.julia}>
      <header>
        <h2 aria-label=${appTitles.julia}>${appTitles.julia.startsWith('JUL1A ') ? html`${logo}<em>${appTitles.julia.slice(6)}</em>` : appTitles.julia}</h2>
        ${this.program(appTitles.julia, juliaPrograms, programs)}${this.power()}
      </header>
      <div class="matrix">
        <orbit-display .scene=${this.sliderVisit} .base=${this.settings} .source=${live} .running=${this.running} .readTime=${this.readTime}>
          <output aria-live="off">${state}</output>
        </orbit-display>
        ${this.group(live.orbitPlane === 1 ? 'Orbit · seed inactive' : 'Orbit', ['julia', 'juliaX', 'juliaY', 'orbitPlane'])}
        ${this.group('Frame', ['orbitX', 'orbitY', 'juliaZoom', 'orbitZoom'])}
        ${this.group('Equation', ['orbitFold', 'orbitConjugate', 'orbitCubic', 'orbitBudget'])}
        ${this.group('Contours', ['orbitTurn', 'orbitTrap', 'orbitWidth', 'orbitBands'])}
        ${this.group('Light & lens', ['orbitHue', 'orbitLight', 'orbitHold', 'orbitLens'])}
        <div class="surface">
          ${this.group('Surface', ridgeDials)}
          <canvas width="192" height="14" role="img" aria-label="Fractal surface sample"
            data-tip="Ridges in foam and moss. Drift rotates the orbit. Octaves set its base iteration count."></canvas>
        </div>
      </div>
      <footer>${orbitEffects.map(effect => materialSends(effect, this))}</footer>
    </article>`
  }
}
customElements.define('julia-fracter', JuliaFracter)
