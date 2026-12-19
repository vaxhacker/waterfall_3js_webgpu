import { css, html, nothing, svg } from 'lit'
import { bands, eqCurve, eqKey, eqRecipes, type EQBus } from '../sim/equalizer'
import { SettingsPanel } from './fields'
import './recipes'

const recipes = { audio: eqRecipes('audio'), chain: eqRecipes('chain') }
const frequencies = Array.from({ length: 151 }, (_, i) => 20 * 1000 ** (i / 150))
const x = (hz: number) => 10 + (220 * Math.log10(hz / 20)) / 3
const y = (db: number) => 65 - 3 * Math.max(-18, Math.min(18, db))

class Equalizer extends SettingsPanel {
  static override properties = { bus: {}, selected: { state: true } }
  declare bus: EQBus
  declare private selected: number
  private dragging = false

  constructor() {
    super()
    this.bus = 'audio'
    this.selected = 0
  }

  static override styles = [
    ...super.styles,
    css`
      :host,
      .controls {
        display: grid;
        gap: 10px;
        min-width: 0;
      }
      [hidden] {
        display: none;
      }
      svg {
        width: 100%;
        touch-action: none;
        cursor: crosshair;
        background: #0003;
        border-radius: 9px;
      }
      svg text {
        fill: currentColor;
        opacity: 0.76;
        font-size: 10px;
      }
      .bands {
        display: grid;
        grid-template-columns: repeat(6, 1fr);
        gap: 3px;
      }
      button {
        min-height: 32px;
        font-size: 12px;
        border: var(--ui-stroke);
      }
      button:hover,
      [aria-pressed='true'] {
        border-color: var(--aqua);
        color: var(--aqua);
      }
      button[aria-pressed='true'] {
        background: #ffffff16;
      }
    `,
  ]

  private drag(e: PointerEvent) {
    const graph = e.currentTarget as SVGSVGElement
    const matrix = graph.getScreenCTM()
    if (!matrix) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0) return
      let nearest = 20
      bands.forEach(({ id }, i) => {
        const d = Math.hypot(
          p.x - x(this.settings[eqKey(this.bus, `${id}Hz`)]),
          p.y - y(this.settings[eqKey(this.bus, `${id}Gain`)]),
        )
        if (d < nearest) {
          this.selected = i
          nearest = d
        }
      })
      this.dragging = true
      graph.setPointerCapture(e.pointerId)
      if (nearest < 20) return
    }
    if (!this.dragging || !graph.hasPointerCapture(e.pointerId)) return
    const { id } = bands[this.selected]!
    this.tune({
      [eqKey(this.bus, `${id}Hz`)]: Math.round(20 * 1000 ** Math.min(1, Math.max(0, (p.x - 10) / 220))),
      [eqKey(this.bus, `${id}Gain`)]: Math.max(-18, Math.min(18, Math.round(((65 - p.y) * 10) / 3) / 10)),
    })
  }

  protected override render() {
    const s = this.settings
    const bus = this.bus
    const name = bus === 'chain' ? 'Input EQ' : 'Output EQ'
    const curve = eqCurve(bus, s, frequencies)
    const path = curve.map((db, i) => `${x(frequencies[i]!).toFixed(1)},${y(db).toFixed(1)}`).join(' ')
    return html`
      <strong>${name}</strong>
      <small
        >${bus === 'chain' ? 'Filter the analysis signal. Mic and file stay silent.' : 'Shape the mix before the final limiter and recording output.'}</small
      >
      <recipe-buttons
        grid
        .recipes=${recipes[bus]}
        .settings=${s}
        subject=${name + ' presets'}
      ></recipe-buttons>
      <svg
        viewBox="0 0 240 139"
        role="img"
        aria-label=${name + ' response preview from 20 Hz to 20 kHz'}
        @pointerdown=${this.drag}
        @pointermove=${this.drag}
        @lostpointercapture=${() => {
          this.dragging = false
        }}
      >
        <path
          fill="none"
          stroke="#ffffff25"
          d="M10 29H230M10 65H230M10 101H230M61 11V119M135 11V119M208 11V119"
        />
        <text x="8" y="133">20</text>
        <text x="53" y="133">100</text>
        <text x="129" y="133">1k</text>
        <text x="199" y="133">10k</text>
        <text x="8" y="24">+12</text>
        <text x="8" y="112">−12</text>
        <polyline stroke="var(--aqua)" stroke-width="1.8" fill="none" points=${path}></polyline>
        ${bands.map(
          ({ id }, i) => svg`
          <circle cx=${x(s[eqKey(bus, `${id}Hz`)])} cy=${y(s[eqKey(bus, `${id}Gain`)])}
            r=${this.selected === i ? 5 : 3.5} stroke="var(--aqua)"
            fill=${this.selected === i ? 'var(--aqua)' : '#14202a'} />
        `,
        )}
      </svg>
      <small>Drag a point or choose a band and use its sliders. Set mix to zero to bypass.</small>
      <div class="bands" role="group" aria-label=${name + ' bands'}>
        ${bands.map(
          ({ id, name: label }, i) => html`
            <button
              aria-label=${name + ' · ' + id + ' · ' + label}
              aria-pressed=${i === this.selected}
              @click=${() => (this.selected = i)}
            >
              ${id}
            </button>
          `,
        )}
      </div>
      ${bands.map(
        ({ id, name: label, type }, i) => html`
          <div class="controls" ?hidden=${this.selected !== i}>
            <strong
              >${id} · ${label} ·
              ${type === 'peaking' ? 'Bell' : type === 'lowshelf' ? 'Low shelf' : 'High shelf'}</strong
            >
            ${this.slider(eqKey(bus, `${id}Hz`), label + ' frequency')}
            ${this.slider(eqKey(bus, `${id}Gain`), label + ' gain')}
            ${type === 'peaking' ? this.slider(eqKey(bus, `${id}Q`), label + ' Q') : nothing}
          </div>
        `,
      )}
      ${this.slider(eqKey(bus, 'LowCut'), 'EQ low cut')} ${this.slider(eqKey(bus, 'HighCut'), 'EQ high cut')}
      ${this.slider(eqKey(bus, 'Trim'), 'EQ trim')} ${this.slider(eqKey(bus, 'Mix'), 'EQ mix')}
    `
  }
}
customElements.define('eq-studio', Equalizer)
