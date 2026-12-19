import { css, html, LitElement } from 'lit'
import type { MeterId, MeterReader } from '../sim/mixer'

const floor = -60
const percent = (db: number) => (100 * (db - floor)) / (6 - floor)

// A reusable stereo peak meter. Read the live audio graph only while this
// view has a reader. Local animation never requests a settings-panel render.
export class StereoMeter extends LitElement {
  static override properties = { bus: {}, label: {}, reader: { attribute: false } }
  declare bus: MeterId
  declare label: string
  declare reader?: MeterReader
  private frame = 0
  private previous = 0
  private levels = [floor, floor]
  private holds = [floor, floor]
  private until = [0, 0]
  private rails: HTMLElement[] = []
  private readout?: HTMLElement

  static override styles = css`
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 43px;
      align-items: center;
      gap: 6px;
    }
    .rows {
      display: grid;
      gap: 2px;
    }
    .rail {
      position: relative;
      height: 6px;
      background: #081519;
      border-radius: 2px;
      overflow: hidden;
    }
    .rail::before,
    .rail::after {
      content: '';
      position: absolute;
      inset: 0;
    }
    .rail::before {
      background: linear-gradient(
        to right,
        #268a85,
        var(--aqua, #80f9e4) 72%,
        #eed06e 81.8%,
        #ffab5c 90.8%,
        #ff697c 91%
      );
      clip-path: inset(0 var(--empty, 100%) 0 0);
    }
    .rail::after {
      background: repeating-linear-gradient(to right, #0000 0 3px, #09192157 3px 4px);
    }
    .hold {
      position: absolute;
      inset-block: 0;
      right: var(--hold, 100%);
      width: 2px;
      background: #f7ffff;
      z-index: 1;
    }
    .db {
      text-align: right;
      font:
        11px/1.3 ui-monospace,
        monospace;
      color: var(--ui-muted);
    }
    .db.hot {
      color: #ff8590;
    }
  `
  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    cancelAnimationFrame(this.frame)
    super.disconnectedCallback()
  }
  protected override updated() {
    cancelAnimationFrame(this.frame)
    this.rails = Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.rail'))
    this.readout = this.renderRoot.querySelector<HTMLElement>('.db')!
    this.previous = 0
    if (this.isConnected) this.tick(performance.now())
  }
  private tick = (now: number) => {
    if (!this.isConnected) return
    if (this.reader) this.frame = requestAnimationFrame(this.tick)
    if (this.previous && now - this.previous < 30) return
    const elapsed = this.previous ? (now - this.previous) / 1000 : 5
    this.previous = now
    const signal = this.reader?.(this.bus)
    for (let i = 0; i < 2; i++) {
      const db = Math.min(6, Math.max(floor, 20 * Math.log10(signal?.[i] ?? 0)))
      const level = Math.max(db, this.levels[i]! - 38 * elapsed)
      if (level >= this.holds[i]! || !signal) {
        this.holds[i] = level
        this.until[i] = now + 850
      } else if (now >= this.until[i]!) this.holds[i] = Math.max(level, this.holds[i]! - 21 * elapsed)
      const rail = this.rails[i]!
      rail.style.setProperty('--empty', 100 - percent(level) + '%')
      rail.style.setProperty('--hold', 100 - percent(this.holds[i]!) + '%')
      rail.setAttribute('aria-valuenow', level.toFixed(1))
      rail.setAttribute('aria-valuetext', level <= floor ? 'Silent' : level.toFixed(1) + ' dBFS')
      this.levels[i] = level
    }
    const peak = Math.max(this.holds[0]!, this.holds[1]!)
    if (this.readout) {
      const text = peak <= floor ? '−∞' : peak.toFixed(1)
      if (this.readout.textContent !== text) this.readout.textContent = text
      this.readout.classList.toggle('hot', peak >= 0)
    }
  }
  protected override render() {
    return html`<div class="rows">
        ${['left', 'right'].map(
          (side) => html`
            <div
              class="rail"
              role="meter"
              aria-label=${this.label + ' ' + side + ' peak'}
              aria-valuemin="-60"
              aria-valuemax="6"
              aria-valuenow="-60"
            >
              <span class="hold"></span>
            </div>
          `,
        )}
      </div>
      <span class="db" aria-hidden="true">−∞</span>`
  }
}
customElements.define('stereo-meter', StereoMeter)
