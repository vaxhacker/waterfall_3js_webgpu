import { html, nothing, type TemplateResult } from 'lit'
import { icon } from '@waterfallsim/studio/ui/icons'

interface Sequence {
  item: string
  previous: boolean
  next: boolean
  previousTitle?: string
  nextTitle?: string
  size: number
  buttonClass?: string
  step(direction: -1 | 1): void
}

/** Playback can wrap or be mid-transition. The player decides which steps
 * are available. The editor can use simple list bounds instead. */
export function sequenceSteps(sequence: Sequence, center: TemplateResult) {
  const button = (direction: -1 | 1) => {
    const back = direction === -1
    const label = back ? 'Previous' : 'Next'
    const title = back ? sequence.previousTitle : sequence.nextTitle
    return html`<button class=${sequence.buttonClass ?? nothing} aria-label=${`${label} ${sequence.item}`}
      title=${title ?? nothing} ?disabled=${!(back ? sequence.previous : sequence.next)}
      @click=${() => sequence.step(direction)}>${icon(back ? 'left' : 'right', sequence.size)}</button>`
  }
  return html`${button(-1)}${center}${button(1)}`
}

export function arrangeItem(item: string, index: number, count: number, move: (to?: number) => void) {
  const name = `${item} ${index + 1}`
  return html`
    <button aria-label=${`Move ${name} earlier`} ?disabled=${index === 0}
      @click=${() => move(index - 1)}>${icon('left', 14)}Earlier</button>
    <button aria-label=${`Move ${name} later`} ?disabled=${index + 1 >= count}
      @click=${() => move(index + 1)}>Later${icon('right', 14)}</button>
    <button aria-label=${`Remove ${name}`} ?disabled=${count <= 1} @click=${() => move()}>Remove</button>`
}
