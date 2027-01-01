import { LitElement, css, html } from 'lit'
import { live } from 'lit/directives/live.js'

export interface FrameRange {
  start: number
  end: number
}

/** Edit a half-open sample range in seconds. The host owns the selection.
 * No tape, track, transport or sample rate is assumed.
 * @fires range-change The accepted pair of frame indices.
 */
export class MusicFrameRange extends LitElement {
  static override properties = {
    range: { attribute: false },
    frames: { type: Number },
    rate: { type: Number },
    disabled: { type: Boolean },
  }
  declare range: FrameRange
  declare frames: number
  declare rate: number
  declare disabled: boolean

  static override styles = css`
    :host { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; min-width:0 }
    label { display:flex; align-items:center; gap:4px; min-width:0; font:700 11px monospace }
    input { min-width:0; width:100%; box-sizing:border-box; padding:4px; min-height:32px;
      font:600 13px monospace; text-align:right; border:1px solid currentColor; border-radius:3px;
      color:var(--range-ink,inherit); background:var(--range-face,transparent) }
    input:focus-visible { outline:2px solid currentColor; outline-offset:1px }
    @media(pointer:coarse){ input { min-height:44px; font-size:16px } }
  `
  private field(edge: keyof FrameRange, label: string) {
    const seconds = (frame: number) => String(Number((frame / this.rate).toFixed(6)))
    const value = seconds(this.range[edge])
    const commit = (e: Event) => {
      const input = e.currentTarget as HTMLInputElement
      const frame = Math.round(input.valueAsNumber * this.rate)
      if (!Number.isSafeInteger(frame) || frame < 0 || frame > this.frames) {
        input.value = value
        return
      }
      // Crossing the other edge parks both marks here until the next edit.
      const next =
        edge === 'start'
          ? { start: frame, end: Math.max(frame, this.range.end) }
          : { start: Math.min(frame, this.range.start), end: frame }
      input.value = seconds(frame)
      this.dispatchEvent(
        new CustomEvent<FrameRange>('range-change', { detail: next, bubbles: true, composed: true }),
      )
    }
    return html`<label>${label}<input type="number" inputmode="decimal" aria-label=${label + ' in seconds'}
      min="0" max=${seconds(this.frames)} step="any" .value=${live(value)} ?disabled=${this.disabled}
      @change=${commit} @keydown=${(e: KeyboardEvent) => {
        if (e.key !== 'Enter' && e.key !== 'Escape') return
        e.preventDefault()
        e.stopPropagation()
        const input = e.currentTarget as HTMLInputElement
        if (e.key === 'Escape') input.value = value
        input.blur()
      }} />s</label>`
  }
  protected override render() {
    if (!this.range || !(this.rate > 0)) return null
    return html`${this.field('start', 'IN')}${this.field('end', 'OUT')}`
  }
}
customElements.define('music-frame-range', MusicFrameRange)
