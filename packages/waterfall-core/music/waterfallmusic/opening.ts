import { css, html, LitElement, svg } from 'lit'
import glass from './music.svg' with { type: 'text' }

const orb = `data:image/svg+xml,${encodeURIComponent(glass)}`
const signal = [2, 4, 2, 6, 11, 4, 8, 13, 19, 12, 5, 9, 20, 28, 14, 8, 6, 3].map(height => height / 28)

/** A decorative waveform. Peak heights run from zero to one. No audio input. */
export class MusicWaveform extends LitElement {
  static override properties = { peaks: { attribute: false } }
  static override styles = css`
    :host { display: block }
    svg { display: block; width: 100%; height: 100%; stroke: currentColor; stroke-linecap: round }
  `
  declare peaks: readonly number[]

  constructor() {
    super()
    this.peaks = signal
  }

  protected override render() {
    return html`<svg viewBox="0 0 200 64" preserveAspectRatio="none" aria-hidden="true">
      <path d="M1 32H199" opacity=".65"/>
      ${this.peaks.map((peak, i) => {
        const x = (200 * (i + 0.5)) / this.peaks.length
        const half = Number.isFinite(peak) ? 28 * Math.min(1, Math.abs(peak)) : 0
        return svg`<path stroke-width="3" d="M${x} ${32 - half}v${2 * half}"/>`
      })}
    </svg>`
  }
}

/** Wait for the first drawing of an element, and for those that it asks for on its way.
 * Rejects when one fails. Lit returns false while another one is queued. */
export async function drawn(element: { readonly updateComplete: Promise<boolean> }) {
  let update = element.updateComplete
  while (!(await update)) {
    const next = element.updateComplete
    if (next === update) break
    update = next
  }
}

/** Fill a sized host. The default slot is a live status message.
 * @slot artwork - Icon between the two waveforms.
 * @slot title - Product name.
 */
export class MusicOpening extends LitElement {
  static override properties = { productTitle: { attribute: 'product-title' } }
  declare productTitle?: string

  static override styles = css`
    :host {
      display: grid;
      height: 100%;
      container-type: size;
      place-items: center;
      text-align: center;
      color: #f6fffe;
      font: 500 1rem/1.4 system-ui, sans-serif;
      background:
        radial-gradient(ellipse at 50% 0%, transparent, #03161d70 74%, #020f16be),
        linear-gradient(#03191d33, #02232ac9 48%, #001821e8);
    }
    .signal { display: flex; align-items: center; width: min(85cqw, 35rem); margin: auto }
    img, ::slotted([slot=artwork]) {
      flex: none;
      width: min(22cqmin, 7rem);
      filter: drop-shadow(0 6px 16px #00151bd1);
    }
    music-waveform {
      min-width: 0;
      flex: 1;
      height: min(12cqmin, 4rem);
      color: var(--music-accent, #93ffdc);
      mask-image: linear-gradient(to right, transparent, black 75%);
    }
    music-waveform:last-child { transform: scaleX(-1) }
    h1 {
      font: 700 min(10.5cqw, 14cqh, 4.75rem)/1.15 system-ui, sans-serif;
      letter-spacing: -.06em;
      margin: .28em auto;
      width: max-content;
      max-width: 94cqw;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-shadow: 0 3px 18px #001b22;
    }
    h1 span { color: var(--music-accent, #93ffdc); font-weight: 400 }
    [role=status] { font-size: clamp(.875rem, 2cqmin, 1rem); letter-spacing: .06em; padding-inline: 1rem }
    @media (prefers-reduced-motion: no-preference) {
      music-waveform { animation: pulse 1.2s ease-in-out infinite alternate }
      @keyframes pulse {
        from { opacity: .55; scale: 1 .55 }
        to { opacity: 1; scale: 1 1 }
      }
    }
  `

  // Indentation around named slots counts as assigned text. Hosts can also
  // edit a text node in place, which doesn't fire slotchange.
  private readonly status = new MutationObserver(() => this.showStatus())

  override connectedCallback() {
    super.connectedCallback()
    this.status.observe(this, { characterData: true, subtree: true })
    if (this.hasUpdated) this.showStatus()
  }

  override disconnectedCallback() {
    this.status.disconnect()
    super.disconnectedCallback()
  }

  private showStatus() {
    const slot = this.renderRoot.querySelector<HTMLSlotElement>('[role=status] slot')
    const fallback = this.renderRoot.querySelector<HTMLElement>('[role=status] span')
    if (!slot || !fallback) return
    const supplied = slot.assignedNodes().some(node => node instanceof Element || node.textContent?.trim())
    if (fallback.hidden !== supplied) fallback.hidden = supplied
  }

  protected override render() {
    const title = this.productTitle ?? 'WaterfallMusic'
    const wordmark = title.endsWith('Music') ? html`${title.slice(0, -5)}<span>Music</span>` : title
    return html`<div>
      <div class="signal" aria-hidden="true">
        <music-waveform></music-waveform>
        <slot name="artwork"><img src=${orb} alt=""></slot>
        <music-waveform></music-waveform>
      </div>
      <h1><slot name="title">${wordmark}</slot></h1>
      <div role="status"><slot @slotchange=${this.showStatus}></slot><span>Opening studio…</span></div>
    </div>`
  }
}

/** Importing the components leaves the document and registry alone. */
export function registerMusicOpening() {
  if (!customElements.get('music-waveform')) customElements.define('music-waveform', MusicWaveform)
  if (!customElements.get('music-opening')) customElements.define('music-opening', MusicOpening)
}

declare global {
  interface HTMLElementTagNameMap {
    'music-opening': MusicOpening
    'music-waveform': MusicWaveform
  }
}
