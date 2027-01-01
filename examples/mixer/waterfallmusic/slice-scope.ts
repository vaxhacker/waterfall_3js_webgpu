import { css, html, LitElement, svg } from 'lit'

/** Two stereo peak envelopes on a shared timeline, in planar order. */
export class SliceScope extends LitElement {
  static override properties = {
    input: { attribute: false },
    output: { attribute: false },
    steps: { type: Number },
    phase: { type: Number },
    left: { type: Number },
    right: { type: Number },
  }
  declare input?: Float32Array | undefined
  declare output?: Float32Array | undefined
  declare phase: number
  declare steps: number
  declare left: number
  declare right: number
  constructor() {
    super()
    this.steps = 8
    this.left = this.right = this.phase = -1
  }
  private trace(data: Float32Array | undefined, side: number) {
    if (!data?.length) return ''
    const n = data.length / 2,
      y = side * 20 + 10
    let path = ''
    for (let i = 0; i < n; i++) {
      const h = Math.round(9 * Math.min(1, Math.sqrt(data[i + side * n] ?? 0)))
      if (h) path += 'M' + ((i + 0.5) * 768) / n + ' ' + (y - h) + 'v' + 2 * h
    }
    return path
  }
  private field(title: string, data: Float32Array | undefined, source: boolean) {
    const w = 768 / this.steps
    return html`<div>
    <span>${title}</span>
    <svg viewBox="0 0 768 40" role="img" aria-label=${title + ' stereo waveform'} preserveAspectRatio="none">
      ${Array.from({ length: this.steps }, (_, i) => svg`<rect x=${w * i} width=${w - 0.7} height="40" fill=${i % 2 ? '#12242f' : '#0d1f29'}/>`)}
      <path d="M0 10H768 M0 30H768" stroke="#7295a3" opacity=".45"/>
      ${[0, 1].map(
        side => svg`
       ${source && this.left >= 0 ? svg`<rect x=${(side ? this.right : this.left) * w} y=${side * 20} width=${w} height="20" fill="currentColor" opacity=".18"/>` : null}
       <path d=${this.trace(data, side)} stroke="currentColor" stroke-width="3.1" opacity=${side ? '.78' : '1'}/>`,
      )}
      ${this.phase >= 0 ? svg`<path d=${'M' + 768 * this.phase + ' 0v40'} stroke="white" stroke-width="2"/>` : null}
    </svg>
  </div>`
  }
  protected override render() {
    return html`${this.field('Buffer', this.input, true)}${this.field('Output', this.output, false)}`
  }
  static override styles = css`
  :host{display:grid;min-width:0;gap:1px;background:#071015;color:var(--signal,#70ebd5);border:1px solid #314656;border-radius:6px;overflow:hidden}
  div{display:grid;grid-template-columns:60px 1fr;align-items:center}
  div+div{color:var(--hot,#ffb471)}
  span{font:700 11px ui-monospace,monospace;letter-spacing:.05em;text-transform:uppercase;text-align:center}
  svg{display:block;width:100%;height:var(--trace-height,36px)}
 `
}
export function registerSliceScope() {
  if (!customElements.get('music-slice-scope')) customElements.define('music-slice-scope', SliceScope)
}
