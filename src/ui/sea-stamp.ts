import { html, LitElement, svg } from 'lit'
import type { SeaAnimal } from '@waterfallsim/studio/ui/fathomz-settings'
import styles from './styles/sea-stamp.css'

/** Line engravings, 100 wide and 60 high: outline, then the finer lines. */
const engravings: Readonly<Record<SeaAnimal, readonly [outline: string, lines: string]>> = {
  fish: [
    'M14 31Q30 11 57 17Q70 21 78 30L92 17Q88 31 92 45L78 33Q70 43 55 46Q30 50 14 31ZM40 16Q50 4 64 11L60 18M44 47Q48 55 57 53L56 46',
    'M33 18Q41 31 33 45M45 15Q54 31 45 47M58 18Q65 31 57 45M24 27h.1M38 33Q46 30 47 38Q42 40 38 33M82 27L90 22M82 31H90M82 35L90 41',
  ],
  rays: [
    'M50 12Q43 9 42 15Q28 18 6 38Q28 32 41 41Q47 45 50 45T59 41Q72 32 94 38Q72 18 58 15Q57 9 50 12ZM50 45Q48 52 55 58',
    'M46 25Q43 30 45 35M50 25V37M54 25Q57 30 55 35M36 24Q26 27 19 33M64 24Q74 27 81 33M45 17h.1M55 17h.1',
  ],
  jellies: [
    'M26 27Q28 5 50 5T74 27Q70 31 66 27Q62 31 58 27Q54 31 50 27Q46 31 42 27Q38 31 34 27Q30 31 26 27Z',
    'M38 13Q43 9 48 13Q43 18 38 13M52 13Q57 9 62 13Q57 18 52 13M34 30Q29 41 35 48T32 58M43 30Q48 42 43 50M50 30Q45 44 51 58M58 30Q54 41 59 50M66 30Q71 41 65 49T69 57',
  ],
}

/** A postage stamp with an animal of the pool and how many there are. The
 * slider below it sets the number, so the stamp itself is only a picture. */
export class SeaStamp extends LitElement {
  static override styles = styles
  static override properties = { animal: {}, count: { type: Number } }
  declare animal: SeaAnimal
  declare count: number

  protected override render() {
    const [outline, lines] = engravings[this.animal]
    return html`<div class="paper" data-animal=${this.animal} ?data-none=${!this.count} aria-hidden="true">
      <svg viewBox="0 0 100 62">${svg`<path d=${outline}/><path class="fine" d=${lines}/>`}</svg>
      <b>${this.count}</b></div>`
  }
}
customElements.define('sea-stamp', SeaStamp)
