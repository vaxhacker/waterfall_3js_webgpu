import { directionRecipes, cascadeDefaults } from '../sim/cascade'
import './preset-picker'
import { css, html, svg } from 'lit'
import {
  designerDefaults,
  designerUniforms,
  ribbonRecipes,
  waterfallShapes,
  type WaterfallShape,
} from '../sim/designer'
import { SettingsPanel } from './fields'

const descriptions: Record<WaterfallShape, string> = {
  Natural: 'Free fall with separate side jets and a gently widening base.',
  Veil: 'A broad, fine sheet with shallow folds across its face.',
  Horsetail: 'A narrow stream that pulls back toward the cliff.',
  'Split fan': 'Two spreading wings with an open centre.',
  Curtain: 'Parallel ribbons with deep folds and even spacing.',
  Corkscrew: 'Twin ribbons wrap through one full turn.',
  Hourglass: 'The sheet pinches to a narrow waist and opens again.',
  Serpentine: 'A winding stream with two opposing bends.',
  Bell: 'A forward arch that flares out just above the pool.',
  Horseshoe: 'A curved rim sweeps around a deep, misty plunge pool.',
  Victoria: 'Rock breaks divide a wide wall of water into uneven curtains.',
  Multnomah: 'A tall first plunge feeds a lower cascade beneath an arched bridge.',
  Latourell: 'A slender jet leaps clear of a wall of basalt columns.',
}

// Small front elevations sampled from the same profiles as the shader.
const smooth = (value: number) => {
  const x = Math.max(0, Math.min(1, value))
  return x * x * (3 - 2 * x)
}
function sketch(shape: WaterfallShape) {
  if (shape === 'Horseshoe')
    return svg`<svg aria-hidden="true" viewBox="0 0 64 37" fill="none" stroke="currentColor">
    <path d="M6 16C6 0 58 0 58 16M6 33C6 20 58 20 58 33" />
    ${Array.from({ length: 17 }, (_, i) => {
      const a = (Math.PI * i) / 16
      return svg`<path d=${`M${32 - 26 * Math.cos(a)} ${16 - 12 * Math.sin(a)}v17`} />`
    })}
  </svg>`
  if (shape === 'Multnomah')
    return svg`<svg aria-hidden="true" viewBox="0 0 64 37" fill="none" stroke="currentColor">
    <path d="M28 1Q33 12 27 24M31 1V24M34 1V24M36 1Q32 11 38 24M22 24H42M29 24L24 34M31 24L30 34M33 24V34M36 24L40 34M17 35H47" />
    <path d="M8 18H56M9 24Q32 12 55 24" stroke-width="2" />
  </svg>`
  const [, width, waist, focus, bands, gap, turns, , , , wave] = designerUniforms({
    ...designerDefaults,
    waterfallShape: shape,
  })
  const count = bands * Math.ceil(12 / bands)
  const strands = Array.from({ length: count }, (_, i) => {
    const u = (i + 0.5) / count
    const centre = (Math.floor(u * bands) + 0.5) / bands
    return Array.from({ length: 21 }, (_, row) => {
      const h = row / 20
      const spread = 1 + (waist - 1) * smooth(h / focus) + (width - waist) * smooth((h - focus) / (1 - focus))
      const lane = u - 0.5 + (centre - u) * gap * smooth(h * 4)
      const span = shape === 'Victoria' ? 49 : shape === 'Latourell' ? 12 : 27
      const x =
        32 + 6 * wave * Math.sin(2 * Math.PI * h) + span * lane * spread * Math.cos(2 * Math.PI * turns * h)
      return `${x.toFixed(1)},${2 + row * 1.5}`
    }).join(' ')
  })
  return svg`<svg aria-hidden="true" viewBox="0 0 64 37" fill="none" stroke="currentColor" stroke-linecap="round">
    <path d="M13 34h38m-33 2h9m4 0h13" opacity=".45"></path>
    ${strands.map((points, i) => svg`<polyline points=${points} opacity=${i % 3 === 1 ? 0.45 : 0.92}></polyline>`)}
  </svg>`
}
const tiles = waterfallShapes.map((shape) => ({ shape, sketch: sketch(shape) }))

export class WaterfallDesigner extends SettingsPanel {
  static override styles = [
    ...super.styles,
    css`
      :host {
        display: grid;
        gap: 12px;
        min-width: 0;
      }
      .shapes {
        display: grid;
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: 5px;
      }
      .shapes button:nth-last-child(-n + 4) {
        grid-column: span 3;
      }
      .shapes button {
        grid-column: span 2;
        display: grid;
        justify-items: center;
        gap: 3px;
        font-size: 11px;
        padding: 7px 1px 6px;
        border: 1px solid #d6fff824;
        background: linear-gradient(150deg, #81ded70d, #000c161f);
      }
      .shapes svg {
        height: 34px;
        color: #9ecfcf;
      }
      .shapes button:hover,
      .shapes button[aria-pressed='true'] {
        border-color: var(--aqua);
        background: #61eec91c;
      }
      .shapes button[aria-pressed='true'] svg {
        color: var(--aqua);
        filter: drop-shadow(0 0 4px #87ffee70);
      }
      h4 {
        font-size: 12px;
        font-weight: 600;
        margin: 0;
        padding-top: 12px;
        border-top: 1px solid #ffffff21;
      }
      h4 small {
        float: right;
        color: var(--aqua);
      }
    `,
  ]
  protected override render() {
    const s = this.settings
    const count = designerUniforms(s)[4]
    return html`
      <preset-picker .recipes=${directionRecipes} .settings=${s} subject="flow direction"></preset-picker>
      ${this.sliders('fallDirection', 'fallSpread', 'fallSmoothing', 'fallDelay', 'fallFlutter')}
      <div class="shapes" role="group" data-setting="waterfallShape" aria-label="Waterfall shape">
        ${tiles.map(
          ({ shape, sketch }) =>
            html`<button
              aria-pressed=${s.waterfallShape === shape}
              aria-description=${descriptions[shape]}
              data-tip=${descriptions[shape]}
              @click=${() => this.tune({ waterfallShape: shape })}
            >
              ${sketch}${shape}
            </button>`,
        )}
      </div>
      <small>${descriptions[s.waterfallShape]} Slider adjustments carry across shapes.</small>
      ${this.sliders('fallStrength', 'fallFlare', 'fallWaist', 'fallFocus')}
      <h4>Ribbons <small>${s.fallBands ? '' : 'Auto · '}${count}</small></h4>
      <preset-picker .recipes=${ribbonRecipes} .settings=${s} subject="ribbon spacing"></preset-picker>
      ${this.sliders('fallBands', 'fallGap', 'fallPleat', 'fallGather')}
      ${this.sliders('fallIrregularity', 'fallNotch', 'fallFray', 'fallTrickle')}
      <h4>Flight path</h4>
      ${this.sliders('fallTwist', 'fallBend', 'fallArch', 'fallWave')}
      <button class="replay" @click=${() => this.tune({ ...designerDefaults, ...cascadeDefaults })}>
        Reset waterfall design
      </button>
    `
  }
}
customElements.define('waterfall-designer', WaterfallDesigner)
