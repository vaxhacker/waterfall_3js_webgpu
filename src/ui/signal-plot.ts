import { css, html, LitElement, nothing, svg, type PropertyValues } from 'lit'

/** Normalized input vs output. The optional dot can lag the steady-state
 * response during attack, release or hysteresis. Only it moves on a tick. */
export class SignalPlot extends LitElement {
  static override properties = {
    response: { attribute: false }, stepped: { type: Boolean }, label: {},
    input: { type: Number }, output: { type: Number },
  }
  static override styles = css`
    :host { display:block; min-width:0; }
    svg { display:block; width:100%; height:var(--plot-size, auto); max-height:var(--plot-height, none); fill:none; }
    .grid { stroke:currentColor; opacity:var(--plot-grid-opacity,.25); }
    .trace { stroke:currentColor; stroke-width:2.5; }
    .cursor { stroke:var(--plot-marker,currentColor); stroke-dasharray:3 4; }
    circle { fill:var(--plot-marker,currentColor); stroke:var(--plot-ground,transparent); stroke-width:2; }
  `
  declare label: string
  declare response?: (input: number) => number
  declare stepped: boolean
  declare input?: number
  declare output?: number
  private trace = ''

  protected override willUpdate(changes: PropertyValues<this>) {
    if (!changes.has('response') && !changes.has('stepped')) return
    const { response, stepped } = this
    this.trace = response ? Array.from({ length: 101 }, (_, i) => {
      const y = +(100 - response(i / 100) * 100).toFixed(2)
      if (!i) return `M0 ${y}`
      return stepped ? `H${i*3}V${y}` : `L${i*3} ${y}`
    }).join('') : ''
  }
  protected override render() {
    const x = (this.input ?? 0) * 300, y = 100 - (this.output ?? 0) * 100
    return html`<svg viewBox="-6 -6 312 112"
      preserveAspectRatio=${this.input === undefined ? 'none' : 'xMidYMid meet'} role="img" aria-label=${this.label}>
      <path class="grid" d="M0 0H300V100H0Z M0 25H300 M0 50H300 M0 75H300 M75 0V100 M150 0V100 M225 0V100"/>
      <path class="trace" d=${this.trace}/>
      ${this.input === undefined || this.output === undefined ? nothing : svg`<g>
        <path class="cursor" d=${`M${x} 100V${y}H300`}/><circle cx=${x} cy=${y} r="5"/>
      </g>`}
    </svg>`
  }
}
customElements.define('signal-plot', SignalPlot)
