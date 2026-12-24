import { previousTitles } from '../sim/config'
import { rate, readRatings, writeRatings, type Criterion, type Ratings } from '../sim/scene-ratings'

// Stars live on this device. They never enter a scene or a link.
const storageKey = 'cascade.scene-ratings.v1'
const changes = new EventTarget()
/** Set once the browser refuses to save, until the page closes. */
let unsaved: Ratings | undefined

export function sceneRatings(): Ratings {
  if (unsaved) return unsaved
  try {
    return readRatings(localStorage.getItem(storageKey), previousTitles)
  } catch {
    return new Map()
  }
}

export function rateScene(scene: string, id: Criterion, stars: number) {
  // Read again first, because another tab may have rated more since.
  const next = rate(sceneRatings(), scene, id, stars)
  try {
    localStorage.setItem(storageKey, writeRatings(next))
    unsaved = undefined
  } catch {
    unsaved = next
  }
  changes.dispatchEvent(new Event('change'))
}

/** Calls back after every change, also from another tab. */
export function watchRatings(changed: () => void) {
  const stored = (event: StorageEvent) => {
    if (!event.key || event.key === storageKey) changed()
  }
  changes.addEventListener('change', changed)
  window.addEventListener('storage', stored)
  return () => {
    changes.removeEventListener('change', changed)
    window.removeEventListener('storage', stored)
  }
}
