import { html, LitElement } from 'lit'
import styles from './styles/clip-art-foreman.css'

/** A man with a cigar who points up and to the left, in the manner of office
 * clip art. `pleased` raises his hat. Decorative: say in text what he is
 * pointing at. */
export class ClipArtForeman extends LitElement {
  static override properties = { pleased: { type: Boolean, reflect: true } }
  static override styles = styles
  declare pleased: boolean

  constructor() {
    super()
    this.pleased = false
  }
  protected override render() {
    return html`<svg viewBox="0 0 160 190" aria-hidden="true">
      <ellipse class="ground" cx="104" cy="184" rx="50" ry="5"/>
      <g class="smoke"><path d="M47 44c-6-1-7-8-2-10-3-6 5-10 8-6 5-3 10 3 7 7 4 3 0 9-5 8-2 3-6 3-8 1Z"/>
        <path d="M45 42c-5-1-5-7-1-8-2-5 5-8 7-4 5-2 8 3 5 6 3 3-1 7-4 6-2 2-5 2-7 0Z"/>
        <path d="M46 42c-4-1-4-6-1-7-1-4 5-6 7-3 4-1 7 3 4 5 2 3-1 6-4 5-1 2-5 2-6 0Z"/></g>
      <path class="ink trousers" d="M78 134c-2 16-3 30-2 44h22l6-28 8 28h23c1-16 0-30-3-46Z"/>
      <path class="ink shoe" d="M98 175H78c-9 0-16 3-17 9h37ZM136 175h-23c-6 1-10 4-11 9h34Z"/>
      <path class="ink sleeve" d="M126 84c14 4 23 16 24 29 0 9-9 16-21 20l-6-11c7-3 10-6 10-10-1-6-6-11-14-14Z"/>
      <path class="ink skin" d="M130 121c-7 1-13 5-14 9 1 5 8 6 16 3Z"/>
      <path class="ink shirt" d="M84 78c-13 8-20 26-19 43 1 12 7 19 17 21 15 3 34 3 45-2 9-4 13-14 11-27-2-15-9-29-22-36Z"/>
      <path class="ink vest" d="M83 80c-13 9-18 25-17 41 1 12 7 19 17 21l10 1c-1-18-1-40 1-57ZM116 78l-13 10c3 16 4 37 3 56 8 0 15-1 21-4 9-4 13-14 11-27-2-15-9-29-22-35Z"/>
      <path class="chain" d="M106 122c8 9 18 9 25 1"/>
      <g class="button"><circle cx="99" cy="103" r="1.8"/><circle cx="99" cy="115" r="1.8"/><circle cx="99" cy="127" r="1.8"/></g>
      <path class="ink tie" d="m92 80 7 5 8-6 2 9-9-2-8 4Z"/>
      <path class="ink sleeve" d="M86 80c-11 0-20-5-28-14L43 51l-11 11c11 13 23 27 40 36 8 3 16-1 19-8Z"/>
      <path class="ink cuff" d="m45 47-16 16 6 6 16-16Z"/>
      <path class="ink skin" d="M40 49c-3-6-9-9-14-8L11 27c-3-3-8 1-5 5l11 14c-2 7 4 14 12 14Z"/>
      <path class="line" d="m17 46 6-4M20 52l6-4M25 57l5-4"/>
      <path class="ink skin" d="M80 40c-3 6-4 10-3 15-9-4-16 1-14 8 2 6 9 7 14 4-1 10 7 19 21 19 15 0 26-9 27-23 7 0 9-12 1-14-1-6-3-9-5-12Z"/>
      <path class="line" d="M122 53c3-1 5 1 4 5M83 78c7 5 20 5 28-1"/>
      <path class="hair" d="M116 38c1 6 2 11 6 14l4-3c-1-5-2-9-4-12Z"/>
      <circle class="cheek" cx="105" cy="62" r="5"/>
      <ellipse class="white" cx="87" cy="50" rx="5" ry="5.5"/><circle class="black" cx="85" cy="50" r="2.2"/>
      <path class="brow" d="M80 42c4-3 9-3 13 0"/>
      <g class="cigar"><path class="ink leaf" d="M83 69 55 51l-4 7 29 18Z"/><path class="ink band" d="m73 63-4 7 5 3 4-7Z"/>
        <path class="ink ember" d="m55 51-4 7-4-2 4-7Z"/></g>
      <path class="hair" d="M75 66c5-5 13-5 17-1 5-2 12 0 14 7-6 2-12 1-16-2-4 4-13 4-19 1 1-2 2-4 4-5Z"/>
      <g class="hat"><path class="ink felt" d="M79 34C77 14 87 5 101 5s25 9 24 29Z"/><path class="ribbon" d="M79 27c14 4 32 4 46 0v7H79Z"/>
        <path class="ink felt" d="M69 37c0-5 5-5 10-4 14 3 32 3 46 0 6-1 11 0 10 4-2 6-14 8-33 8s-32-2-33-8Z"/><path class="glint" d="M87 21c1-6 4-9 9-11"/></g>
    </svg>`
  }
}
customElements.define('clip-art-foreman', ClipArtForeman)
