import { LitElement, html, nothing, svg } from 'lit'
import type { ScopeReader, ScopeReading } from '../gpu/color-scope'
import { foundation } from './foundation'
import styles from './styles/color-scope.css'

/** Only this display refreshes on GPU samples. A folded window, a hidden
 * tab or a mask preview holds the last reading without issuing new work. */
export class ColorScopeDisplay extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    reader: { attribute: false },
    light: { type: Boolean, reflect: true },
    reading: { state: true },
    unavailable: { state: true },
    frozen: { state: true },
  }
  declare reader?: ScopeReader
  declare light?: boolean
  declare reading?: ScopeReading
  declare private unavailable?: boolean
  declare private frozen?: boolean
  private ticket = 0
  private timer: number | undefined
  private visible = false
  private readonly observer = new IntersectionObserver((entries) => {
    this.visible = !!entries.at(-1)?.isIntersecting
    this.follow()
  })

  override connectedCallback() {
    super.connectedCallback()
    this.observer.observe(this)
  }
  override disconnectedCallback() {
    this.observer.disconnect()
    this.visible = false
    this.follow()
    super.disconnectedCallback()
  }
  protected override updated(changes: Map<PropertyKey, unknown>) {
    if (changes.has('reader') || changes.has('frozen')) this.follow()
  }

  private follow() {
    clearTimeout(this.timer)
    const ticket = ++this.ticket
    if (this.isConnected && this.visible && this.reader && !this.frozen) void this.sample(ticket)
  }

  private async sample(ticket: number) {
    try {
      const data = document.hidden ? undefined : await this.reader?.()
      if (ticket !== this.ticket) return
      if (data) {
        this.unavailable = false
        this.reading = data
      }
    } catch {
      if (ticket === this.ticket) this.unavailable = true
    }
    if (ticket === this.ticket) {
      this.timer = window.setTimeout(() => void this.sample(ticket), this.unavailable ? 2000 : 130)
    }
  }

  protected override render() {
    const r = this.reading
    const pending = this.unavailable ? 'Scope unavailable' : this.reader ? 'Sampling…' : 'Scope paused'
    if (!r) return html`<small>${pending}</small>`
    const bins = this.light ? r.light : r.hues
    const maximum = Math.max(1, ...bins)
    const n = bins.length
    const path: string[] = []
    for (const [i, count] of bins.entries()) {
      const h = 92 * Math.sqrt(count / maximum)
      path.push('M' + (i + 0.5) + ' 100v-' + h.toFixed(2))
    }
    const total = r.samples.toLocaleString('en-US')
    const gray = (100 * r.neutrals).toFixed(1)
    const bright = (100 * r.highlights).toFixed(1)
    const label = this.light ? 'Scene luminance' : 'Scene hue distribution'
    return html`<svg viewBox=${'0 0 ' + n + ' 100'} preserveAspectRatio="none"
      role="img" aria-label=${label + ' · ' + total + ' samples, ' + gray + '% neutral and ' + bright + '% above SDR white'}>
      <defs>
        <linearGradient id="light" x2="1" y2="0"><stop stop-color="#5da6ec"/><stop offset="1" stop-color="#fff"/></linearGradient>
        <linearGradient id="rainbow" x2="1" y2="0">${[0, 60, 120, 180, 240, 300, 360].map(
          (h) => svg`<stop offset=${h / 360} stop-color=${'hsl(' + h + ' 95% 70%)'}/>`,
        )}</linearGradient>
      </defs>
      <path fill="none" stroke=${this.light ? 'url(#light)' : 'url(#rainbow)'} stroke-width=".8" d=${path.join('')}/>
    </svg>
    <button type="button" class="readout"
      aria-label=${(this.frozen ? 'Resume ' : 'Hold ') + (this.light ? 'light' : 'hue') + ' scope'}
      aria-pressed=${!!this.frozen}
      data-tip="Hold the meter to keep this reading while grading. Click again to resume live samples."
      @click=${() => (this.frozen = !this.frozen)}>
      ${this.frozen ? html`<i></i>Held` : this.reader && !this.unavailable ? html`<i></i>${this.light ? 'Light' : 'Hue'}` : pending}
      <b>·</b> ${gray}% neutral ${this.light ? nothing : html`<span>· ${bright}% HDR</span>`}
    </button>`
  }
}
customElements.define('color-scope', ColorScopeDisplay)
