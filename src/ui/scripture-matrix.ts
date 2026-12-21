import { html, LitElement, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { columns, phrasePlate, skip, spokenWord, type PhrasePlate } from './scripture-code'
import { press, register } from './scripture-illumination'
import styles from './styles/scripture-matrix.css'

function typeset(plate: PhrasePlate) {
  const xs = Array.from({ length: columns }, (_, i) => i * 10 + 5).join(' ')
  return svg`<g class="type">${plate.lines.map((line, row) =>
    svg`<text x=${xs} y=${10 + row * 12}>${line}</text>`)}
  </g>`
}

// Keep the same two SVG nodes throughout a reading, even for long words.
function illuminate(plate: PhrasePlate, focus: number[]) {
  const type = focus.flatMap(word => plate.paths[word]!)
  const xs = type.map(({ column }) => column * 10 + 5).join(' ')
  const ys = type.map(({ row }) => row * 12 + 10).join(' ')
  const cells = type.map(({ column, row }) =>
    'M' + (column * 10 + .2) + ' ' + (row * 12 + .2) + 'h9.6v11.6h-9.6Z').join('')
  return svg`<g class="active">
    <path d=${cells}/>
    <text x=${xs} y=${ys}>${type.map(letter => letter.char).join('')}</text>
  </g>`
}

/** Slow, source-clock driven display. During a rest, keep the key words
 * visible. The meter in the parent owns the only animation subscription. */
export class ScriptureMatrix extends LitElement {
  static override styles = styles
  private index = 0
  private word = -1

  follow(index: number, position?: number) {
    const word = spokenWord(phrasePlate(index), position)
    if (index === this.index && word === this.word) return
    this.index = index
    this.word = word
    this.requestUpdate()
  }

  protected override render() {
    const plate = phrasePlate(this.index)
    const current = this.word < 0 ? plate.subject : [this.word]
    const passage = 'Chapter ' + plate.chapter + ' verse ' + plate.verse
    return html`<div class="registers" aria-hidden="true">
      ${guard([plate.chapter], () => register('Chapter', plate.chapter))}
      <div class="glass" data-tip=${passage + ' · Recorded letters spaced ' + skip + ' cells apart'}>
        <svg class="grid" viewBox="0 0 310 108" preserveAspectRatio="none">
          ${guard([plate], () => typeset(plate))}
          ${illuminate(plate, current)}
          ${press}
        </svg>
      </div>
      ${guard([plate.verse], () => register('Verse', plate.verse))}
    </div>
    <div class="line" role="group" aria-label=${plate.text} data-word=${this.word}>
      <div aria-hidden="true">${plate.words.map((word, i) =>
        html`<span class=${current.includes(i) ? 'lit' : ''}>${word}</span>${i + 1 < plate.words.length ? ' ' : ''}`)}</div>
    </div>`
  }
}
customElements.define('scripture-matrix', ScriptureMatrix)
