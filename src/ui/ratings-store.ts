import { popularity } from '@waterfallsim/studio/app/analytics'
import { renamedScenes } from '@waterfallsim/studio/scene/config'
import { appCriteria, appHints, rate, readRatings, sceneCriteria, writeRatings, type Ratings } from '@waterfallsim/studio/scene/star-ratings'

/** The stars of one kind of thing. They live on this device, and never enter
 * a scene or a link. */
export class RatingsStore<Id extends string = string> {
  private readonly changes = new EventTarget()
  private readonly ids: readonly Id[]
  /** What the browser refused to save. It lasts until the page closes. */
  private unsaved: [name: string, id: Id, stars: number][] = []

  constructor(
    readonly criteria: Readonly<Record<Id, string>>,
    private readonly key: string,
    private readonly renamed?: ReadonlyMap<string, string>,
    readonly hints?: Readonly<Partial<Record<Id, string>>>,
    private readonly event?: 'scene_rating' | 'app_rating',
  ) {
    this.ids = Object.keys(criteria) as Id[]
  }

  /** Always read again, because another tab may have rated more since. */
  all(): Ratings<Id> {
    let stored: string | null = null
    try {
      stored = localStorage.getItem(this.key)
    } catch {
      // Without storage there are only the ratings of this page.
    }
    return this.unsaved.reduce((ratings, change) => rate(ratings, ...change), readRatings(stored, this.ids, this.renamed))
  }
  get saved() {
    return !this.unsaved.length
  }

  rate(name: string, id: Id, stars: number) {
    this.unsaved.push([name, id, stars])
    try {
      localStorage.setItem(this.key, writeRatings(this.all()))
      this.unsaved = []
    } catch {
      // Tried again with the next star.
    }
    if (this.event) popularity(this.event, name, id, stars)
    this.changes.dispatchEvent(new Event('change'))
  }

  /** Calls back after every change, also from another tab. */
  watch(changed: () => void) {
    const stored = (event: StorageEvent) => {
      if (!event.key || event.key === this.key) changed()
    }
    this.changes.addEventListener('change', changed)
    window.addEventListener('storage', stored)
    return () => {
      this.changes.removeEventListener('change', changed)
      window.removeEventListener('storage', stored)
    }
  }
}

export const sceneRatings = new RatingsStore(sceneCriteria, 'cascade.scene-ratings.v1', renamedScenes, undefined, 'scene_rating')
/** By the id of the app, which stays when its title changes. */
export const appRatings = new RatingsStore(appCriteria, 'waterfallsim.app-ratings.v1', undefined, appHints, 'app_rating')
