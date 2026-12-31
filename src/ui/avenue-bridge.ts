import { LitElement, html, svg, css } from 'lit'
import { peakDb } from '@waterfallsim/studio/ui/visible-meter'
import { avenueTracks } from '@waterfallsim/studio/scene/avenue'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'

function needle(label: string, t: number, read: string, scale: string[]) {
  const angle = (v: number) => -54 + 108 * Math.max(0, Math.min(1, v))
  return html`<div>
 <svg role="img" aria-label=${label + ' ' + read} viewBox="0 0 200 110">
  <path d="M22 76A96 96 0 0 1 178 76" stroke="#34251c" fill="none" stroke-width="1"/>
  ${Array.from({ length: 31 }, (_, i) => {
    const a = (angle(i / 30) * Math.PI) / 180,
      x = Math.sin(a),
      y = -Math.cos(a)
    return svg`<path d=${'M' + (100 + 88 * x) + ' ' + (125 + 88 * y) + 'l' + (i % 5 ? 5 : 10) * x + ' ' + (i % 5 ? 5 : 10) * y} stroke=${i > 24 ? '#ab3628' : '#293435'}/>
      ${i % 5 ? null : svg`<text x=${100 + 108 * x} y=${128 + 108 * y}>${scale[i / 5]}</text>`}`
  })}
  <text x="100" y="65" style="font:bold 13px Georgia,serif">${label}</text>
  <text x="100" y="82">${read}</text>
  <path transform=${'rotate(' + angle(t) + ' 100 125)'} d="M100 125L100 32" stroke="#bb361d" stroke-width="2"/>
  <circle cx="100" cy="117" r="19" fill="#22262a"/>
 </svg></div>`
}

export class AvenueBridge extends LitElement {
  static override properties = {
    values: { attribute: false },
    track: {},
    names: { attribute: false },
    point: { state: true },
    hold: { state: true },
  }
  static override styles = css`
  :host{display:block;background:linear-gradient(#253541,#111d24);padding:10px;border:2px solid #101922;border-radius:5px;color:#eee}
  header{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font:600 11px system-ui;letter-spacing:.12em}
  strong{margin-right:auto} button,select{font:600 11px system-ui;padding:6px;color:#dde7e7;background:#243d4e;border:1px solid #69808b;border-radius:3px;cursor:pointer;max-width:100%}
  button[aria-pressed=true]{background:#c7f5fa;color:#0b2534;box-shadow:0 0 10px #73ffff66}
  section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(148px,100%),1fr));gap:8px;margin-top:9px}
  section div{background:radial-gradient(ellipse at 50% 90%,#fff5c7,#f1da9e 74%,#a28251);border:5px solid #0a1014;box-shadow:inset 0 4px 12px #36211090,0 1px 1px #fff4;border-radius:7px}
  svg{width:100%;display:block;max-height:154px;text-anchor:middle;font:600 9px system-ui;fill:#37291e}
 `
  declare values?: Float32Array
  declare track: TrackId
  declare names?: Partial<Record<TrackId, string>>
  private point = 10
  private hold = false
  private peaks = [0, 0]
  private previous = ''
  protected override render() {
    const offset = this.point,
      v = this.values,
      gr = offset === 5
    const identity = this.track + offset
    if (identity !== this.previous || !this.hold) this.peaks = [0, 0]
    this.previous = identity
    const peak = (i: number) => {
      const level = Math.max(v?.[offset + i] ?? 0, this.peaks[i]!)
      this.peaks[i] = level
      return gr ? -level : peakDb(level)
    }
    const a = v?.[offset + 2] ?? 0,
      b = v?.[offset + 3] ?? 0,
      den = Math.sqrt(a * b)
    const corr = den > 1e-12 ? Math.max(-1, Math.min(1, (v?.[offset + 4] ?? 0) / den)) : 0
    const vu = (power: number) => (gr ? -Math.sqrt(power) : peakDb(Math.sqrt(power)) + 18)
    const analog = (name: string, value: number, isVu = false) =>
      needle(
        name,
        isVu ? (value + 24) / 30 : (value + 54) / 60,
        v ? value.toFixed(1) + (isVu ? ' VU' : ' dB') : '—',
        isVu
          ? ['−24', '−19', '−14', '−9', '−4', '+1', '+6']
          : ['−54', '−44', '−34', '−24', '−14', '−4', '+6'],
      )
    return html`<header><strong>WATERFALL  /  METER BRIDGE</strong>
   <select aria-label="Meter track" @change=${(e: Event) => this.dispatchEvent(new CustomEvent('meter-track', { detail: (e.currentTarget as HTMLSelectElement).value }))}>
    ${avenueTracks.map(id => html`<option .selected=${this.track === id} value=${id}>${this.names?.[id] || id}</option>`)}</select>
   ${['IN', 'GR', 'OUT'].map(
     (name, i) =>
       html`<button aria-pressed=${offset === 5 * i} @click=${() => {
         this.point = 5 * i
         this.requestUpdate()
       }}>${name}</button>`,
   )}
   <button aria-pressed=${this.hold} @click=${() => {
     this.hold = !this.hold
     this.requestUpdate()
   }}>Peak hold</button>
   <button @click=${() => {
     this.peaks = [0, 0]
     this.requestUpdate()
   }}>Clear</button>
  </header>
  <section>${analog('PPM · L', peak(0))}${analog('VU · L', vu(a), true)}
  ${needle('PHASE', (corr + 1) / 2, den > 1e-12 ? corr.toFixed(2) : '—', ['−1', '', '', '0', '', '', '+1'])}
  ${analog('VU · R', vu(b), true)}${analog('PPM · R', peak(1))}</section>`
  }
}
if (!customElements.get('avenue-bridge')) customElements.define('avenue-bridge', AvenueBridge)
