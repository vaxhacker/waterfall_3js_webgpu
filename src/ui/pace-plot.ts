import { LitElement, html, svg } from 'lit'
import type { FrameSample } from '@waterfallsim/studio/scene/benchmark'
import plotStyles from './styles/pace-plot.css'

type PlotPoint = Pick<FrameSample, 'atMs' | 'frameMs' | 'kind'>
const width = 256
const ceiling = 100

class PacePlot extends LitElement {
  static override properties = {
    data: { attribute: false },
    end: { attribute: false },
    span: { attribute: false },
  }
  static override styles = plotStyles
  declare data: readonly PlotPoint[]
  declare end: number
  declare span: number

  protected override render() {
    // Bucket by elapsed time. A stall leaves a hole, and a single long frame
    // survives downsampling even at display rates above the graph's width.
    const bars = new Float32Array(width)
    const blocked = new Uint8Array(width)
    for (const point of this.data) {
      const x = Math.floor((1 - (this.end - point.atMs) / this.span) * width)
      const i = Math.min(width - 1, x)
      if (i < 0) continue
      if (point.kind === 'queue') blocked[i] = 1
      if (point.frameMs) bars[i] = Math.max(bars[i] ?? 0, point.frameMs)
    }
    let frames = '',
      gaps = '',
      queue = ''
    for (const [i, ms] of bars.entries()) {
      if (ms) frames += `M${i} 100V${Math.max(0, Math.round(ceiling - ms))}`
      if (ms >= ceiling) gaps += `M${i} 0v9`
      if (blocked[i]) queue += `M${i} 103v5`
    }
    const seconds = (this.span / 1000).toFixed(1).replace(/\.0$/, '')
    return html`<div class="axis" aria-hidden="true"><span>100+</span><span>50</span><span>16.7</span></div>
      ${svg`<svg viewBox="-1 -2 258 112" preserveAspectRatio="none" role="img"
        aria-label=${`Frame time in milliseconds over ${seconds} seconds. Dashed line at 60 FPS.`}>
        <path class="guide" d="M0 50H256"/>
        <path class="frames" d=${frames}/>
        <path class="target" d="M0 83.33H256" stroke-dasharray="3 3"/>
        <path class="queue" d=${queue}/>
        <path class="gaps" d=${gaps}/>
      </svg>`}
      <span class="unit">ms</span><span class="time">${seconds} s</span>`
  }
}
customElements.define('pace-plot', PacePlot)
