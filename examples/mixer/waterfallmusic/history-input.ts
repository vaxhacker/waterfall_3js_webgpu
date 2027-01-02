import type { TreeView } from '@waterfallsim/studio/ui/tree-view'
// Group gestures at the desk boundary. Each embedded desk owns only events
// from its own shadow tree. A release can happen outside the desk.
import { DragNumber } from '@waterfallmusic/sdk/drag-number'
import type { MusicExplorer } from '@waterfallmusic/sdk/explorer'
import type { MusicHistory } from '@waterfallmusic/sdk/history'

function writing(path: EventTarget[]) {
  return path.some(
    el =>
      el instanceof HTMLElement &&
      (el.isContentEditable ||
        el.matches(
          'textarea, select, [role=textbox], input:not([type=range],[type=checkbox],[type=button],[type=radio])',
        )),
  )
}

/** The Add device dialog lies over the song. Undo in there would take back an
 * edit that nobody sees, or the very track the device is for. */
function choosing(path: EventTarget[]) {
  return (
    path.some(el => el instanceof HTMLDialogElement && el.open) &&
    path.some(el => el instanceof HTMLElement && el.localName === 'music-add-device')
  )
}

/** The control under the wheel. A dial or a number is redrawn while it turns,
 * but its label stays. Without one it is the only control of its element. */
function wheeled(path: EventTarget[]) {
  return (
    path.find(el => el instanceof HTMLElement && el.matches('label, button')) ??
    path.find(el => el instanceof HTMLInputElement) ??
    path.find(el => el instanceof ShadowRoot)
  )
}

export function historyInput(shell: HTMLElement, history: MusicHistory, page: boolean, signal: AbortSignal) {
  const pointers = new Set<number>()
  const keys = new Set<string>()
  const options = { capture: true, signal }
  // A wheel never says that it has stopped. Its notches are one edit until the
  // control has rested for 300 ms, as long as the tempo waits before it is set.
  let turning: EventTarget | undefined
  let rest = 0
  const settle = () => {
    window.clearTimeout(rest)
    turning = undefined
  }
  const empty = () => !pointers.size && !keys.size && !turning
  // A number keeps what the wheel has reached until the rest is over. Undo and Redo
  // leave that behind, or the next notch would count on from it. Only an edit makes a
  // step that is newer than all others.
  let turned: DragNumber | undefined
  let here = history.line.at
  let newest = here
  history.addEventListener(
    'change',
    () => {
      const { at } = history.line
      if (at !== here && at <= newest) turned?.discard()
      here = at
      newest = Math.max(newest, at)
    },
    { signal },
  )
  // Blur commits a typed name. If a press caused the blur, separate the
  // completed name from whatever the button or dial is about to do.
  shell.addEventListener(
    'focusout',
    e => {
      if (e.composedPath().some(el => el instanceof HTMLElement && el.localName === 'mixer-channel-name'))
        history.look()
    },
    options,
  )
  const finish = () => {
    // A browser can drain microtasks between the capture and target phases.
    // Let the control finish up/cancel and the resulting click first.
    if (empty())
      window.setTimeout(() => {
        if (empty() && !signal.aborted) history.end()
      }, 0)
  }
  shell.addEventListener(
    'pointerdown',
    e => {
      settle()
      if (e.isPrimary && pointers.has(e.pointerId)) pointers.delete(e.pointerId)
      if (empty()) history.begin()
      pointers.add(e.pointerId)
    },
    options,
  )
  const release = (e: PointerEvent) => {
    if (pointers.delete(e.pointerId)) finish()
  }
  window.addEventListener('pointerup', release, options)
  window.addEventListener('pointercancel', release, options)
  const press = (e: KeyboardEvent) => {
    const path = e.composedPath()
    if (e.defaultPrevented || e.isComposing) return
    // Number-field arrows can repeat while the field keeps native Undo.
    const nudge =
      (e.key === 'ArrowUp' || e.key === 'ArrowDown') &&
      path[0] instanceof HTMLInputElement &&
      path[0].type === 'number' &&
      !e.ctrlKey &&
      !e.metaKey
    if (!nudge && writing(path)) {
      // What a key does in a field is an edit of its own, after the turn of the wheel.
      // Only Escape in the same field is part of it, because it takes the turn back.
      if (turning && !(e.key === 'Escape' && path.includes(turning))) {
        settle()
        history.end()
      }
      return
    }
    if (
      !path.includes(shell) &&
      path.some(node => node instanceof HTMLElement && node.hasAttribute('data-music'))
    )
      return
    const letter = e.key.toLowerCase()
    const travel =
      (e.ctrlKey || e.metaKey) &&
      !e.altKey &&
      (letter === 'z' || (letter === 'y' && e.ctrlKey && !e.shiftKey))
    // Explorer owns its private folder clipboard, and the Undo of a folder edit
    // that is newer than the song's last one. Page history listens in capture
    // phase, before a tree item handles the shortcut. Slotted dials still edit
    // the song and need its key grouping and Undo.
    const explorer = path.find(
      (el): el is MusicExplorer => el instanceof HTMLElement && el.localName === 'music-explorer',
    )
    if (
      explorer &&
      path[0] instanceof HTMLElement &&
      path[0].matches('[role=treeitem], .control[data-id], .control > button.address, .folder-bar button') &&
      path.some(
        el =>
          el instanceof HTMLElement &&
          el.localName === 'tree-view' &&
          (el as TreeView).selected?.match(/^~(mine|shared)(\/|$)/),
      ) &&
      (!travel || explorer.takesUndo(e, history.step(history.line.at)?.at ?? 0))
    )
      return
    if (e.ctrlKey || e.metaKey) {
      if (!travel || choosing(path)) return
      e.preventDefault()
      e.stopPropagation()
      if (e.shiftKey || letter === 'y') history.redo()
      else history.undo()
      return
    }
    if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return
    settle()
    if (empty()) history.begin()
    keys.add(e.code || e.key)
  }
  if (page) window.addEventListener('keydown', press, options)
  else shell.addEventListener('keydown', press, options)
  window.addEventListener(
    'keyup',
    e => {
      if (keys.delete(e.code || e.key)) finish()
    },
    options,
  )
  shell.addEventListener(
    'wheel',
    e => {
      // A wheel under a held pointer or key belongs to that edit.
      if (pointers.size || keys.size) return
      const path = e.composedPath()
      const control = wheeled(path)
      turned = path.find(el => el instanceof DragNumber) ?? turned
      const first = turning !== control
      // The notches of the control before this one become their own step here.
      if (first) history.begin()
      turning = control
      const stop = () => {
        settle()
        finish()
      }
      window.clearTimeout(rest)
      rest = window.setTimeout(stop, 300)
      // A control that turns keeps the wheel from scrolling its panel. One that
      // only scrolls edits nothing, and other edits must not wait for it.
      if (first)
        window.setTimeout(() => {
          if (!e.defaultPrevented && turning === control) stop()
        }, 0)
    },
    { ...options, passive: true },
  )
  window.addEventListener(
    'blur',
    () => {
      pointers.clear()
      keys.clear()
      finish()
    },
    { signal },
  )
}
