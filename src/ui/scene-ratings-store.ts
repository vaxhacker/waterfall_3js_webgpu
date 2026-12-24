import { previousTitles } from '../sim/config'
import { rate, readRatings, writeRatings, type Criterion, type Ratings } from '../sim/scene-ratings'

// Stars live on this device. They never enter a scene or a link.
const storageKey = 'cascade.scene-ratings.v1'
const changes = new EventTarget()
/** What the browser refused to save. It lasts until the page closes. */
let unsaved: [scene: string, id: Criterion, stars: number][] = []

/** Always read again, because another tab may have rated more since. */
export function sceneRatings(): Ratings {
  let stored: string | null = null
  try {
    stored = localStorage.getItem(storageKey)
  } catch {
    // Without storage there are only the ratings of this page.
  }
  return unsaved.reduce((ratings, change) => rate(ratings, ...change), readRatings(stored, previousTitles))
}
export const ratingsSaved = () => !unsaved.length

export function rateScene(scene: string, id: Criterion, stars: number) {
  unsaved.push([scene, id, stars])
  try {
    localStorage.setItem(storageKey, writeRatings(sceneRatings()))
    unsaved = []
  } catch {
    // Tried again with the next star.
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
