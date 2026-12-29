import { note } from '@waterfallsim/studio/scene/gallery'

// Text lives on this device. It never enters a scene, a URL, or a photograph.
const prefix = 'waterfallsim.ditto.v1.'
const storageKey = (scene: string) => prefix + encodeURIComponent(scene)
const drafts = new Map<string, { text: string; original: string }>()
const conflicts = new Map<string, string | null>()
const conflictKey = (scene: string) => 'waterfallsim.ditto.conflict.v1.' + encodeURIComponent(scene)

/** Only unresolved edits need a private recovery copy. sessionStorage is
 * per tab and survives a reload. Storage can also be unavailable or full. */
export function noteConflict(scene: string) {
  if (conflicts.has(scene)) return conflicts.get(scene) ?? null
  try { return sessionStorage.getItem(conflictKey(scene)) }
  catch { return null }
}

export function keepConflict(scene: string, text: string | null) {
  const key = conflictKey(scene)
  try {
    if (text === null) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, text)
    conflicts.delete(scene)
  } catch {
    // Mask any older recovery copy for the rest of this document.
    conflicts.set(scene, text)
  }
}

const notify = new EventTarget()

function storedNote(scene: string) {
  const original = note(scene)
  try {
    const text = localStorage.getItem(storageKey(scene))
    if (text !== null) return { text, status: 'Saved locally' }
    return { text: original, status: original ? 'Original' : 'Local note' }
  } catch {
    return { text: original, status: 'Session only' }
  }
}

export function presetNote(scene: string) {
  const draft = drafts.get(scene)
  const saved = storedNote(scene)
  if (!draft) return saved
  if (draft.original === saved.text) return { text: draft.text, status: 'Session only' }
  // A local write failed, then a second tab succeeded. Keep both versions.
  if (draft.text !== saved.text) keepConflict(scene, draft.text)
  drafts.delete(scene)
  return saved
}

/** A failed explicit resolution must leave the previously saved note
 * readable. Substituting an in-memory value for it would hide the conflict. */
export function savePresetNote(scene: string, text: string, resolving = false) {
  const key = storageKey(scene)
  try {
    if (text === note(scene)) localStorage.removeItem(key)
    else localStorage.setItem(key, text)
    drafts.delete(scene)
    if (resolving) keepConflict(scene, null)
  } catch {
    if (resolving) return false
    drafts.set(scene, { text, original: storedNote(scene).text })
  }
  notify.dispatchEvent(new Event(key))
  return true
}

/** Notify open local editors and the preset library, including other tabs. */
export function watchPresetNote(scene: string, update: () => void) {
  const key = storageKey(scene)
  const storage = (event: StorageEvent) => {
    if (!event.key || event.key === key) update()
  }
  notify.addEventListener(key, update)
  window.addEventListener('storage', storage)
  return () => {
    notify.removeEventListener(key, update)
    window.removeEventListener('storage', storage)
  }
}
