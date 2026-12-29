import { html, nothing } from 'lit'
import { glyph } from '@waterfallsim/studio/ui/console-glyphs'

/** Keep both buttons in the host's focus order while the page turns.
 * Page indices are zero based. The counter uses reader-facing numbers. */
export function pageControls(page: number, pages: number, select: (page: number) => void) {
  if (pages < 2) return nothing
  const turn = (by: number) => select((page + by + pages) % pages)
  return html`<div class="pager" role="group" aria-label="Pages">
    <button type="button" class="lit" aria-label="Previous page" @click=${() => turn(-1)}>${glyph('previous')}</button>
    <output aria-live="polite" aria-atomic="true">${page + 1} of ${pages}</output>
    <button type="button" class="lit" aria-label="Next page" @click=${() => turn(1)}>${glyph('next')}</button>
  </div>`
}
