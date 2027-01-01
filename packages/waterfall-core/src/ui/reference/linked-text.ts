import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html } from 'lit'
import { splitLinks } from '@waterfallsim/studio/ui/reference/links'

/** Hot words. They carry no address of their own, because the page address
 * belongs to the simulator. */
export function hotWords(words: unknown, target: string, follow: (target: string) => void, hint = '') {
  return html`<a
    role="link"
    tabindex="0"
    data-tip=${hint}
    @click=${() => follow(target)}
    @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
      if (e.key !== 'Enter') return
      e.preventDefault()
      e.stopPropagation()
      follow(target)
    })}
  >${words}</a>`
}
export const linkedText = (text: string, follow: (target: string) => void, hint?: (target: string) => string) =>
  splitLinks(text).map((part) => typeof part === 'string' ? part : hotWords(part.words, part.target, follow, hint?.(part.target)))
