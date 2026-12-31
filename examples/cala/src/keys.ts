import { editsText, focusedKey } from '@waterfallsim/sdk/input/focus'
import type { StudioState, Grid } from '@calastudio/sdk/state'
import { columns, rows, side, index } from '@calastudio/sdk/grid'

export function stepIndex(current: number, key: string, kind: Grid, all = false) {
  const w = kind === 'wall' ? columns : side
  const h = kind === 'wall' ? rows : side
  index(current, w * h)
  switch (key) {
    case 'ArrowLeft':
      return current % w === 0 ? current : current - 1
    case 'ArrowRight':
      return (current + 1) % w === 0 ? current : current + 1
    case 'ArrowUp':
      return current >= w ? current - w : current
    case 'ArrowDown':
      return current + w < w * h ? current + w : current
    case 'Home':
      return all ? 0 : current - (current % w)
    case 'End':
      return all ? w * h - 1 : current + w - 1 - (current % w)
    default:
      return undefined
  }
}

/** Enter and Space use native button activation. Holding either cannot spin a tile endlessly. */
export function gridKeys(state: StudioState, kind: Grid, focus: (next: number) => void) {
  return focusedKey((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing || event.altKey) return
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      return
    }
    const next = stepIndex(state.cursors[kind], event.key, kind, event.ctrlKey || event.metaKey)
    if (next === undefined) return
    event.preventDefault()
    state.select(kind, next)
    focus(next)
  })
}
export function isEditing(event: KeyboardEvent) {
  return event
    .composedPath()
    .some(
      node =>
        node instanceof HTMLElement &&
        (node.isContentEditable || node.matches('input,textarea,select,[role="textbox"],instrument-menu')),
    )
}
/** A slider, color well or list has no undo of its own. */
const slides = (event: KeyboardEvent) =>
  !editsText(event) &&
  !event.composedPath().some(node => node instanceof HTMLElement && node.matches('instrument-menu'))

/** A number field holds its entry until Enter or blur. Hand it over first, under
 * the field's own validation. False if the field turned the entry down. */
function entered(event: KeyboardEvent) {
  const field = event.composedPath()[0]
  if (!(field instanceof HTMLElement) || !field.matches('input[type="number"]')) return true
  const valid = (field as HTMLInputElement).checkValidity()
  // A change event of our own would leave the browser comparing the next entry
  // with an old one, and an entry back to that would go unnoticed.
  field.blur()
  field.focus()
  return valid
}

/** The file would hold neither the edit on screen nor a word about it. */
function waits(state: StudioState) {
  if (state.workshop.previewing) state.notify('Finish the current edit before saving.')
  else if (state.loading) state.notify('Wait for the current file, then save again.')
  else return false
  return true
}

/** Listen on the way down as well. The script field and Apps stop their keys on the way up. */
export function saveKey(state: StudioState) {
  return focusedKey((event: KeyboardEvent) => {
    if (event.altKey || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return
    event.preventDefault()
    // Meanwhile a number still being typed stays in its field. A host may also
    // answer the number with a preview or an export of its own.
    if (event.repeat || waits(state) || !entered(event) || waits(state)) return
    void state.save('project')
  })
}

export function shortcuts(state: StudioState, close: () => void, blocked: () => boolean) {
  const save = saveKey(state)
  return focusedKey((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing || event.altKey || blocked()) return
    save(event)
    if (event.defaultPrevented) return
    const chord = event.ctrlKey || event.metaKey
    const key = event.key.toLowerCase()
    const editing = isEditing(event)
    if (chord && (key === 'z' || key === 'y') && (!editing || slides(event))) {
      event.preventDefault()
      state.undo(event.shiftKey || key === 'y')
    } else if (!chord && event.key === 'Escape' && !editing) {
      event.preventDefault()
      if (!event.repeat) close()
    }
  })
}
