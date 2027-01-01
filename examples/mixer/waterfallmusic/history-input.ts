import type { TreeView } from '@waterfallsim/studio/ui/tree-view'
// Group gestures at the desk boundary. Each embedded desk owns only events
// from its own shadow tree. A release can happen outside the desk.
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

export function historyInput(shell: HTMLElement, history: MusicHistory, page: boolean, signal: AbortSignal) {
  const pointers = new Set<number>()
  const keys = new Set<string>()
  const options = { capture: true, signal }
  const empty = () => !pointers.size && !keys.size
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
    if (!nudge && writing(path)) return
    if (
      !path.includes(shell) &&
      path.some(node => node instanceof HTMLElement && node.hasAttribute('data-music'))
    )
      return
    // Explorer owns its private folder clipboard and Undo. Page history
    // listens in capture phase, before a tree item handles the shortcut.
    // Slotted dials still edit the song and need its key grouping and Undo.
    if (
      path[0] instanceof HTMLElement &&
      path[0].matches(
        '[role=treeitem], .control[data-id], .control > button.address, .folder-bar button',
      ) &&
      path.some(el => el instanceof HTMLElement && el.localName === 'music-explorer') &&
      path.some(
        el =>
          el instanceof HTMLElement &&
          el.localName === 'tree-view' &&
          (el as TreeView).selected?.match(/^~(mine|shared)(\/|$)/),
      )
    )
      return
    if (e.ctrlKey || e.metaKey) {
      const letter = e.key.toLowerCase()
      if (e.altKey || !(letter === 'z' || (letter === 'y' && e.ctrlKey && !e.shiftKey))) return
      e.preventDefault()
      e.stopPropagation()
      if (e.shiftKey || letter === 'y') history.redo()
      else history.undo()
      return
    }
    if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return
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
