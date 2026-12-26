import { note } from '../../simulation/scenes/collections/gallery'

// Text lives on this device. It never enters a scene, a URL, or a photograph.
const prefix = 'waterfallsim.ditto.v1.'
const storageKey = (scene: string) => prefix + encodeURIComponent(scene)
const drafts = new Map<string, string>()
const notify = new EventTarget()

export function presetNote(scene: string) {
  const draft = drafts.get(scene)
  if (draft !== undefined) return { text: draft, status: 'Session only' }
  const original = note(scene)
  try {
    const text = localStorage.getItem(storageKey(scene))
    if (text !== null) return { text, status: 'Saved locally' }
    return { text: original, status: original ? 'Original' : 'Local note' }
  } catch {
    return { text: original, status: 'Session only' }
  }
}

export function savePresetNote(scene: string, text: string) {
  const key = storageKey(scene)
  try {
    if (text === note(scene)) localStorage.removeItem(key)
    else localStorage.setItem(key, text)
    drafts.delete(scene)
  } catch {
    drafts.set(scene, text)
  }
  notify.dispatchEvent(new Event(key))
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
