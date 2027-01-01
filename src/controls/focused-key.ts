export type KeyHandler = (event: KeyboardEvent) => void
const wrappers = new WeakMap<KeyHandler, KeyHandler>()

export function claimed(event: KeyboardEvent) {
  return event.defaultPrevented || event.cancelBubble || event.isComposing || event.keyCode === 229
}

const plain = ['range', 'color', 'checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'image']

/** Whether the focused control edits text, and so has an undo of its own.
 * Sliders, color wells, switches and menus leave Ctrl or Command + Z to the app. */
export function editsText(event: KeyboardEvent) {
  return event.composedPath().some(node => node instanceof HTMLElement && (node.isContentEditable ||
    node.matches('textarea,[role=textbox]') || (node.matches('input') && !plain.includes((node as HTMLInputElement).type))))
}

/** Keep Lit's host receiver and the browser's currentTarget intact.
 * A child can take a key with preventDefault alone. Cleanup on keyup
 * always runs, even if a child took the corresponding press. */
export function focusedKey(run: KeyHandler): KeyHandler
export function focusedKey(run: KeyHandler | symbol | undefined): KeyHandler | symbol | undefined
export function focusedKey(run: KeyHandler | symbol | undefined) {
  if (typeof run !== 'function') return run
  let wrapper = wrappers.get(run)
  if (!wrapper) {
    wrapper = function(this: unknown, e: KeyboardEvent) {
      if (e.type === 'keyup' || !claimed(e)) run.call(this, e)
    }
    wrappers.set(run, wrapper)
  }
  return wrapper
}
