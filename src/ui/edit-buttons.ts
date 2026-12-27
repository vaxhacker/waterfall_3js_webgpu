import { html, nothing } from 'lit'

interface EditButtons {
  subject: string
  undo?: (() => void) | undefined
  redo?: (() => void) | undefined
  compact?: boolean
  undoHint?: string
  redoHint?: string
}

/** Only the editor knows whether its current gesture can be undone. */
export function editButtons({ subject, undo, redo, compact, undoHint, redoHint }: EditButtons) {
  return html`<button type="button" aria-label=${`Undo ${subject}`} aria-description=${undoHint ?? nothing}
      ?disabled=${!undo} @click=${undo}>${compact ? '↶' : 'Undo'}</button>
    <button type="button" aria-label=${`Redo ${subject}`} aria-description=${redoHint ?? nothing}
      ?disabled=${!redo} @click=${redo}>${compact ? '↷' : 'Redo'}</button>`
}
