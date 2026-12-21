import { html, svg, type PropertyValues } from 'lit'
import { juliaPrograms, orbitEffects, ridgeDials } from '../sim/post-programs'
import { zones } from '../sim/zones'
import { sendKey } from '../sim/zone-effects'
import { budget, orbitZoom, ridge } from './post-study'
import { PostPanel } from './post-panel'
import { examples } from './mode-samples'
import { materialSends } from './zone-sends'
import frames from './samples/orbit-programs.webp'
import styles from './styles/julia-fracter.css'

const programs = examples<string>(Object.keys(juliaPrograms), frames)
const emblem = html`<svg viewBox="-42 -42 84 84" fill="none" aria-hidden="true">
  <circle r="39" stroke="#b6eed7" stroke-dasharray="1 4"/>
  ${Array.from({ length: 14 }, (_, i) => svg`<path transform=${'rotate(' + i * 360 / 14 + ')'}
      d="M-4-4Q-28-29 1-34C10-32 11-16 1-14C-6-15-4-24 1-24Q6-21 3-18" stroke-width="1.35"
      stroke=${i % 2 ? '#9bf8df' : '#fdd182'} />`)}
  <circle r="4" fill="#ffaf74"/>
</svg>`

export class JuliaFracter extends PostPanel {
  static override styles = [...super.styles, styles]
  protected readonly orbit = true
  private paper?: ImageData

  // The swatch is an isolated patch of the same ridge field as the scene.
  // Repaint on an edit. Continuous drift is visible on the live stage.
  protected override updated(changes: PropertyValues<this>) {
    const s = this.source, old = changes.get('live')
    if (old && ridgeDials.every(key => s[key] === old[key])) return
    if (!old && this.paper && !changes.has('settings')) return
    const pen = this.renderRoot.querySelector('canvas')?.getContext('2d')
    if (!pen) return
    this.paper ??= pen.createImageData(192, 14)
    const image = this.paper
    const t = this.readTime?.() || 1.37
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
    const off = live.juliaBypass ? 'Bypassed' : !live.julia ? 'Off'
      : !zones.some(z => live[sendKey('julia', z)]) ? 'All sends dry' : ''
    const state = (off || Math.round(live.julia * 100) + '%') + ' · ' + orbitZoom(live).toFixed(2) + '× · ' + budget(live) + ' iter'
    return html`<article class="julia" aria-label="JUL1A FRACTER">
      <header>
        <h2>${emblem}<span>JUL1A <em>FRACTER</em></span></h2>
        ${this.program('JUL1A FRACTER', juliaPrograms, programs)}${this.power()}
      </header>
      <div class="bench">
        ${this.screen(state)}
        <div class="controls">
          ${this.group('Orbit', ['julia', 'juliaX', 'juliaY', 'orbitPlane'])}
          ${this.group('Equation', ['orbitFold', 'orbitConjugate', 'orbitCubic', 'orbitBudget'])}
        </div>
      </div>
      <div class="lower">
        ${this.group('Frame', ['orbitX', 'orbitY', 'juliaZoom', 'orbitZoom'])}
        ${this.group('Contours', ['orbitTurn', 'orbitTrap', 'orbitWidth', 'orbitBands'])}
        ${this.group('Light & lens', ['orbitHue', 'orbitLight', 'orbitHold', 'orbitLens'])}
        <div class="surface">
          ${this.group('Surface', ridgeDials)}
          <canvas width="192" height="14" role="img" aria-label="Fractal surface sample"
            data-tip="A patch of the ridge texture in the foam and moss. Drift also rotates the orbit. Octaves set its base iteration count."></canvas>
        </div>
      </div>
      <footer>${orbitEffects.map(effect => materialSends(effect, this))}</footer>
    </article>`
  }
}
customElements.define('julia-fracter', JuliaFracter)
