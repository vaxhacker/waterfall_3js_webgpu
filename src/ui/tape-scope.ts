import { css, html, LitElement, svg, type PropertyValues } from 'lit'
import type { TapeFrame } from '@waterfallsim/studio/scene/tape-kernel'
import { tapeProbeSource, type tapeProbe } from '@waterfallsim/studio/scene/tape-probe'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

type Result = ReturnType<typeof tapeProbe>

/** Refresh once after a settled edit. A saved setting, rather than each
 * modulation frame, defines the test. Keep no worker or timer alive when
 * the panel closes. Terminate a stale probe instead of queueing sweeps. */
class TapeScope extends LitElement {
  static override properties = { frame: { attribute: false }, result: { state: true }, status: { state: true } }
  static override styles = css`
    :host{display:block;min-width:0}
    section{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:8px}
    figure{margin:0;background:#101d22;border:1px solid #536065;border-radius:4px;padding:8px;min-width:0}
    svg{display:block;width:100%;height:114px;overflow:visible}
    figcaption,p{font:12px/1.5 system-ui;margin:0;overflow-wrap:anywhere}
    figcaption{font-weight:600}
    p{color:#cddde0;padding-top:6px}
    .nominal{color:#ffbd76}.quiet{color:#74e0c6}
    @container(width < 410px){section{grid-template-columns:minmax(0,1fr)}}
  `
  declare frame: TapeFrame
  declare private result?: Result
  declare private status: string
  private timer = 0
  private worker: Worker | undefined
  private pending = false
  private readonly visibility = new VisibleMeter(this, 250, () => this.pending, () => this.start(), () => {
    if (!this.visibility.shown) this.cancel()
  })
  private cancel() {
    clearTimeout(this.timer)
    this.worker?.terminate()
    this.worker = undefined
  }
  override disconnectedCallback() {
    this.cancel()
    super.disconnectedCallback()
  }
  protected override updated(changes: PropertyValues) {
    if (!changes.has('frame')) return
    this.cancel()
    this.pending = false
    this.status = 'Waiting for controls to settle…'
    this.timer = window.setTimeout(() => {
      this.pending = true
      this.requestUpdate()
      if (this.visibility.shown) this.start()
    }, 320)
  }
  private start() {
    if (!this.pending || this.worker) return
    this.status = 'Measuring…'
    const done = (message: string) => {
      this.pending = false
      this.status = message
      this.cancel()
    }
    const url = URL.createObjectURL(new Blob([tapeProbeSource()], { type: 'text/javascript' }))
    try {
      const worker = new Worker(url)
      this.worker = worker
      worker.onmessage = e => {
        if (this.worker !== worker) return
        this.result = e.data
        done('')
      }
      worker.onerror = () => { if (this.worker === worker) done('Measurement unavailable') }
      worker.postMessage(this.frame)
    } catch {
      done('Measurement unavailable')
    } finally { URL.revokeObjectURL(url) }
  }
  protected override render() {
    const data = this.result
    if (!data) return html`<p role="status">${this.status}</p>`
    const { frequencies, quiet, nominal, loop, thd, third } = data
    const line = (values: number[]) => values.map((v,i) => {
      const x = 28 + 260 * Math.log(frequencies[i]! / 50) / Math.log(400)
      return x + ',' + Math.max(4, Math.min(100, 36 - v * 8/3))
    }).join(' ')
    const scale = 44 / Math.max(.001, ...loop.map(Math.abs))
    const points = loop.map((v,i) => i % 2 ? (50 - v * scale) + ' ' : (50 + v * scale) + ',').join('')
    return html`<section>
      <figure>
        <figcaption>Gain in dB · <span class="quiet">−20 VU</span> / <span class="nominal">0 VU</span></figcaption>
        <svg viewBox="0 0 310 122" role="img" aria-label="Response from 50 Hz to 20 kHz">
          ${[12,0,-12,-24].map((v,i)=>svg`<path stroke="#496067" d="M28 ${4+i*32}h260"/>
          <text x="1" y=${8+i*32} fill="#b6c9cd" font-size="11">${v}</text>`)}
          <polyline points=${line(quiet)} fill="none" stroke="#74e0c6" stroke-width="2"/>
          <polyline points=${line(nominal)} fill="none" stroke="#ffbd76" stroke-width="2"/>
          <g fill="#b6c9cd" font-size="11"><text x="28" y="117">50 Hz</text><text x="145" y="117">1k</text><text x="270" y="117">20k</text></g>
        </svg>
      </figure>
      <figure><figcaption>Field / recorded signal</figcaption>
        <svg viewBox="0 0 100 100" role="img" aria-label="Recording transfer loop at 1 kHz">
          <path d="M0 50H100 M50 0V100" stroke="#496067"/>
          <polyline points=${points} fill="none" stroke="#74e0c6" stroke-width="1.6"/>
        </svg>
      </figure>
    </section>
    <p role="status">${this.status || `1 kHz at 0 VU · THD ${thd.toFixed(3)}% · H3 ${third.toFixed(1)} dBc · 10 kHz gain ${nominal[8]!.toFixed(2)} dB`}</p>
    <p>Silent 48 kHz test of saved settings. Motion, wear, noise and flange off.</p>`
  }
}
customElements.define('tape-scope', TapeScope)
