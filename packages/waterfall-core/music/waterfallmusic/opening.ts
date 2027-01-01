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
 * @slot landscape - Illustration behind the signal on the full-page cover.
 * @slot caption - Subtitle below the cover title.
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
    :host([cover]) {
      position: fixed;
      inset: 0;
      z-index: 1;
      overflow: auto;
      place-items: safe center start;
      background:
        linear-gradient(90deg, #041922 1%, #041922f5 16%, #041922d9 30%, #04192244 49%, transparent 67%),
        linear-gradient(#04192224, transparent 55%, #04192288);
    }
    :host([cover]) .imprint {
      width: clamp(305px, 31cqw, 495px);
      margin: 12px 0 12px max(4cqw, env(safe-area-inset-left));
      container-type: inline-size;
    }
    :host([cover]) .signal {
      position: relative;
      width: min(100%, 78dvh);
      aspect-ratio: 400 / 182;
      isolation: isolate;
    }
    ::slotted([slot=landscape]) { position: absolute; inset: 0; width: 100%; z-index: -1 }
    :host([cover]) img { width: 27.5%; filter: drop-shadow(0 4px 5px #04192288) }
    :host([cover]) music-waveform {
      height: 27%;
      filter: drop-shadow(0 1px 2px #03111f);
    }
    :host([cover]) h1 { font-size: 12.3cqw; max-width: 100%; margin: .12em auto .23em }
    :host([cover]) h1 span { font-weight: 480 }
    ::slotted([slot=caption]) {
      display: block;
      color: #cae5e2;
      font: 500 clamp(12px, 3.4cqw, 15px)/1.5 ui-monospace, monospace;
      letter-spacing: .035em;
    }
    :host([cover]) [role=status] {
      width: 88%;
      margin: clamp(16px, 4dvh, 36px) auto 0;
      padding: 0;
      text-align: left;
      font-size: clamp(14px, 3.7cqw, 17px);
      letter-spacing: normal;
    }
    :host([cover]:not([failure])) [role=status]::after {
      content: '';
      display: block;
      margin-top: 10px;
      height: 6px;
      background: linear-gradient(90deg, #62ffe200, #7affdc 40%, #ffce86 60%, #ffce8600) 50% / 42% 100% no-repeat, #b3faff40;
      mask-image: repeating-linear-gradient(to right, #000 0 calc(100% / 24 - 2px), transparent 0 calc(100% / 24));
    }
    :host([failure]) music-waveform { animation: none }
    :host([failure]) [role=status] { text-align: center }
    :host([failure]) ::slotted(button) {
      display: block;
      margin: 10px auto 0;
      padding: 10px 20px;
      border-radius: 8px;
      border: 1px solid;
      background: var(--music-accent, #93ffdc);
      color: #041922;
      font: 650 1rem/1.4 system-ui, sans-serif;
      cursor: pointer;
    }
    @media (max-width: 960px) {
      :host([cover]) { background: linear-gradient(90deg, #041922 8%, #041922e8 36%, transparent 85%) }
      :host([cover]) .imprint { width: 290px }
    }
    @media (max-width: 660px) and (orientation: portrait), (max-width: 500px) {
      :host([cover]) {
        place-items: safe end center;
        background: linear-gradient(#04192211 12%, #04192255 32%, #041922f7 62%, #041922);
      }
      :host([cover]) .imprint {
        width: min(88cqw, 390px);
        margin: 12px 0 max(10dvh, env(safe-area-inset-bottom));
      }
    }
    @media (max-height: 400px) {
      :host([cover]) .signal { width: 54dvh }
      :host([cover]) .imprint { margin-block: 8px }
      :host([cover]) h1 { font-size: min(12.3cqw, 11dvh) }
    }
    @media (prefers-reduced-motion: no-preference) {
      :host([cover]:not([failure])) [role=status]::after {
        animation: sweep 2.4s ease-in-out infinite alternate;
      }
      @keyframes sweep { from { background-position-x: -12% } to { background-position-x: 112% } }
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
    return html`<div class="imprint">
      <div class="signal" aria-hidden="true">
        <slot name="landscape"></slot>
        <music-waveform></music-waveform>
        <slot name="artwork"><img src=${orb} alt=""></slot>
        <music-waveform></music-waveform>
      </div>
      <h1><slot name="title">${wordmark}</slot></h1>
      <slot name="caption"></slot>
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
