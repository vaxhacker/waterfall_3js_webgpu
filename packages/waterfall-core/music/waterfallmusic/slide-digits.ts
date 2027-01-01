import { css, html, LitElement, svg } from 'lit'
import { Fast } from '@waterfallmusic/sdk/fast-draw'

/** Ten digits drawn by hand with one round pen, each in a box of 14 by 22. */
const drawn = [
  'M7 1.5C10.4 1.5 12.4 4.4 12.4 11S10.4 20.5 7 20.5 1.6 17.6 1.6 11 3.6 1.5 7 1.5Z',
  'M3.4 5.2 8.2 1.7V20.5',
  'M1.9 6.4C2 3.4 4.1 1.5 7 1.5c3 0 5.1 1.9 5.1 4.6 0 2.3-1.2 4-3.4 6.4L1.8 20.5h10.7',
  'M2.2 1.6h9.6L6.9 8.5c3.5 0 5.6 2.4 5.6 5.8 0 3.7-2.3 6.2-5.7 6.2-2.7 0-4.6-1.4-5.3-3.9',
  'M9.6 20.5V1.7L1.4 14.8h11.4',
  'M11.4 1.6H3.6l-.9 8.2c1.1-1 2.5-1.5 4.1-1.5 3.4 0 5.7 2.4 5.7 6 0 3.7-2.4 6.2-5.8 6.2-2.6 0-4.4-1.2-5.2-3.4',
  'M9.8 1.6C5.4 4.4 1.6 9 1.6 14.1c0 3.9 2.2 6.4 5.4 6.4s5.4-2.5 5.4-6.1c0-3.5-2.1-5.8-5.1-5.8-2.7 0-4.7 1.5-5.5 4',
  'M1.8 1.6h10.6L5.6 20.5',
  'M7 10.1c-2.7 0-4.5-1.7-4.5-4.3S4.3 1.5 7 1.5s4.5 1.7 4.5 4.3-1.8 4.3-4.5 4.3Zm0 0c-3.2 0-5.4 2.1-5.4 5.2S3.8 20.5 7 20.5s5.4-2.1 5.4-5.2S10.2 10.1 7 10.1Z',
  'M4.2 20.4C8.6 17.6 12.4 13 12.4 7.9 12.4 4 10.2 1.5 7 1.5S1.6 4 1.6 7.6c0 3.5 2.1 5.8 5.1 5.8 2.7 0 4.7-1.5 5.5-4',
]
const strip = svg`${drawn.map((d, i) => svg`<path transform="translate(0 ${i * 22})" d=${d}/>`)}`
const nine = Array.from({ length: 10 }, (_, n) => html`<b>${n}</b>`)
const digit = /\d/g

/** A running number, such as a clock, a place in a song or a counter. Every
 * digit is a strip that slides behind a slot, so a value that changes on every
 * frame costs no text layout. Anything between the digits stays as it is.
 * @cssprop --digits-size The height of the digits.
 * @cssprop --digits-rest The size of every group after the first, as a share.
 * @cssprop --digits-ink, --digits-last The digits, and those of the last group.
 * @cssprop --digits-font, --digits-stroke The typeface, or the pen when they are drawn.
 */
export class SlideDigits extends LitElement {
  static override properties = { label: {}, drawn: { type: Boolean, reflect: true } }
  /** What a screen reader says before the number. */
  declare label: string
  /** Use the hand-drawn digits in place of a typeface. */
  declare drawn: boolean
  private text = ''
  private shape = ''
  private readonly shown: string[] = []
  private readonly fast = Fast.parts(
    this,
    () => ({
      row: this.renderRoot.querySelector('.row'),
      strips: this.renderRoot.querySelectorAll<HTMLElement>('.strip'),
    }),
    ({ row, strips }) => this.draw(row, strips),
  )

  constructor() {
    super()
    this.label = ''
    this.drawn = false
  }
  get value() {
    return this.text
  }
  /** May be set on every frame. Only a new number of digits renders again. */
  set value(value: string) {
    if (value === this.text) return
    this.text = value
    if (value.replace(digit, '0') !== this.shape) this.requestUpdate()
    else this.fast.mark()
  }
  private draw(row: Element | null, strips: NodeListOf<HTMLElement>) {
    // The strips hold every digit from 0 to 9, so the row says which ones show.
    if (this.label) row?.setAttribute('aria-label', `${this.label} ${this.text}`)
    else row?.removeAttribute('aria-label')
    const digits = this.text.match(digit) ?? []
    if (strips.length !== digits.length) return
    digits.forEach((d, i) => {
      if (this.shown[i] === d) return
      this.shown[i] = d
      strips[i]!.style.transform = `translateY(${-10 * Number(d)}%)`
    })
  }
  protected override willUpdate() {
    this.shape = this.text.replace(digit, '0')
    this.shown.length = 0
  }
  protected override render() {
    const groups = this.text.match(/\d+|\D+/g) ?? []
    const last = groups.findLastIndex(group => /\d/.test(group))
    let count = 0
    return html`<span class="row" role="img">${groups.map((group, i) => {
      if (!/\d/.test(group)) {
        // The pen has a full stop of its own.
        return this.drawn && group === '.'
          ? html`<i class="dot"></i>`
          : html`<span class="gap">${group}</span>`
      }
      const place = count++ ? (i === last ? 'rest last' : 'rest') : ''
      return html`<span class=${'group ' + place}>${Array.from(
        group,
        () =>
          html`<span class="slot"><span class="strip">${
            this.drawn ? html`<svg viewBox="0 0 14 220" aria-hidden="true">${strip}</svg>` : nine
          }</span></span>`,
      )}</span>`
    })}</span>`
  }
  static override styles = css`
    :host {
      --h: var(--digits-size, 15px);
      display: block;
      color: var(--digits-ink, inherit);
      font-family: var(--digits-font, inherit);
      font-weight: var(--digits-weight, 500);
      font-variant-numeric: tabular-nums;
    }
    .row {
      display: flex;
      align-items: flex-end;
      font-size: var(--h);
      line-height: 1.2;
    }
    .group {
      display: flex;
    }
    .rest {
      font-size: calc(1em * var(--digits-rest, 1));
    }
    .last {
      color: var(--digits-last, inherit);
    }
    .slot {
      display: block;
      overflow: hidden;
      width: 1ch;
      height: 1.2em;
    }
    .strip {
      display: block;
      height: 1000%;
    }
    b {
      display: block;
      height: 10%;
      font: inherit;
    }
    :host([drawn]) .row {
      gap: 0.11em;
      line-height: 1;
    }
    :host([drawn]) .slot {
      width: 0.6364em;
      height: 1em;
    }
    :host([drawn]) .group {
      gap: 0.06em;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      fill: none;
      stroke: currentColor;
      stroke-width: var(--digits-stroke, 2.5);
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .dot {
      width: 0.11em;
      height: 0.11em;
      border-radius: 50%;
      background: var(--digits-last, currentColor);
    }
    @media (forced-colors: active) {
      .dot {
        forced-color-adjust: none;
        background: CanvasText;
      }
    }
  `
}

if (!customElements.get('slide-digits')) customElements.define('slide-digits', SlideDigits)
