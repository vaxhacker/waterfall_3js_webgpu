import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { emit } from '@waterfallsim/studio/ui/events'
import { columns, phrasePlate, skip, spokenWord, type PhrasePlate } from '@waterfallsim/studio/ui/scripture-code'
import { filigree, press, register, ribbon } from '@waterfallsim/studio/ui/scripture-illumination'
import styles from './styles/scripture-matrix.css'

function typeset(plate: PhrasePlate) {
  const xs = Array.from({ length: columns }, (_, i) => i * 10 + 5).join(' ')
  return svg`<g class="type">${plate.lines.map((line, row) =>
    svg`<text x=${xs} y=${10 + row * 12}>${line}</text>`)}
  </g>`
}

// Keep the same two SVG nodes throughout a reading, even for long words.
function illuminate(plate: PhrasePlate, focus: number[]) {
  const type = focus.flatMap(word => plate.paths[word] ?? [])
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
  private selected = -1

  follow(index: number, position?: number) {
    const word = spokenWord(phrasePlate(index), position)
    if (index === this.index && word === this.word) return
    this.index = index
    this.word = word
    this.selected = -1
    this.requestUpdate()
  }

  /** Light a word that is chosen somewhere else. */
  light(word: number) { this.inspect(word) }
  // Inspect a printed word until the next spoken word or a change of focus.
  // Selection only moves the plate's light, never the audio clock.
  private inspect(word: number) {
    if (this.selected === word) return
    this.selected = word
    this.requestUpdate()
  }
  private pick(word: number) {
    this.inspect(word)
    emit(this, 'pick-word', word)
  }
  private point(event: MouseEvent) {
    const target = (event.target as Element).closest<HTMLElement>('[data-index]')
    if (target) this.pick(Number(target.dataset.index))
  }
  private key(event: KeyboardEvent) {
    const plate = phrasePlate(this.index)
    const word = this.selected >= 0 ? this.selected : this.word >= 0 ? this.word : plate.subject[0] ?? 0
    const last = plate.words.length - 1
    switch (event.key) {
      case 'Home': this.pick(0); break
      case 'End': this.pick(last); break
      case 'ArrowDown':
      case 'ArrowLeft': this.pick(Math.max(0, word - 1)); break
      case 'ArrowUp':
      case 'ArrowRight': this.pick(Math.min(last, word + 1)); break
      case 'Escape': this.pick(-1); break
      default: return
    }
    event.preventDefault()
    event.stopPropagation()
  }

  protected override render() {
    const plate = phrasePlate(this.index)
    const word = this.selected >= 0 ? this.selected : this.word
    const current = word < 0 ? plate.subject : [word]
    const passage = 'Chapter ' + plate.chapter + ' verse ' + plate.verse
    const hint = 'Choose a word or use the arrow keys to light its letters every ' + skip + ' cells. Escape returns to the reading.'
    // Keep adjacent title words together on the printed page even as the light moves.
    const space = (i: number) => i + 1 === plate.words.length ? ''
      : plate.subject.includes(i) && plate.subject.includes(i + 1) ? '\u00a0' : ' '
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
    <div class="line" role="slider" tabindex="0" aria-label=${plate.text}
      data-tip=${hint} aria-description=${hint} data-word=${word}
      aria-valuemin="1" aria-valuemax=${plate.words.length} aria-valuenow=${(current[0] ?? 0) + 1}
      aria-valuetext=${current.map(i => plate.words[i]).join(' ')}
      @click=${this.point} @keydown=${inputDispatcher.focused(this.key)} @blur=${() => this.inspect(-1)}>
      <div class="print" aria-hidden="true">${plate.words.map((token, i) =>
        html`<span data-index=${i} class=${current.includes(i) ? 'lit' : ''}>${i === 0
          ? html`<span class="capital">${filigree}${token[0]}</span>${token.slice(1)}`
          : token}</span>${space(i)}`)}</div>
      ${ribbon}
    </div>`
  }
}
customElements.define('scripture-matrix', ScriptureMatrix)
