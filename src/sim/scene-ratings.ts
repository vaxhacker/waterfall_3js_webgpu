/** What a scene can be rated on, in the order of the rows. */
export const criteria = {
  overall: 'Overall',
  picture: 'Picture',
  water: 'Water',
  camera: 'Camera',
  sound: 'Sound',
  originality: 'Originality',
} as const
export type Criterion = keyof typeof criteria
export const criterionIds = Object.keys(criteria) as Criterion[]

export const mostStars = 5
/** One to five stars for each thing that was rated. */
export type SceneRating = Readonly<Partial<Record<Criterion, number>>>
/** By the name of the scene. A scene without stars is not in it. */
export type Ratings = ReadonlyMap<string, SceneRating>

const isStars = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= mostStars

function readRating(data: unknown) {
  const rating: Partial<Record<Criterion, number>> = {}
  if (data && typeof data === 'object')
    for (const id of criterionIds) {
      const stars = (data as Record<string, unknown>)[id]
      if (isStars(stars)) rating[id] = stars
    }
  return rating
}

/** Scenes that were renamed keep their stars. Anything unreadable is left out. */
export function readRatings(data: string | null, renamed?: ReadonlyMap<string, string>): Ratings {
  const ratings = new Map<string, SceneRating>()
  try {
    const saved: unknown = JSON.parse(data ?? '{}')
    if (saved && typeof saved === 'object' && !Array.isArray(saved))
      for (const [name, value] of Object.entries(saved)) {
        const rating = readRating(value)
        if (Object.keys(rating).length) ratings.set(renamed?.get(name) ?? name, rating)
      }
  } catch {
    // A damaged entry must not keep the library from opening.
  }
  return ratings
}

export const writeRatings = (ratings: Ratings) => JSON.stringify(Object.fromEntries(ratings))

/** No stars takes the rating away. */
export function rate(ratings: Ratings, scene: string, id: Criterion, stars: number): Ratings {
  const next = new Map(ratings)
  const { [id]: _, ...others } = ratings.get(scene) ?? {}
  const rating = isStars(stars) ? { ...others, [id]: stars } : others
  if (Object.keys(rating).length) next.set(scene, rating)
  else next.delete(scene)
  return next
}

/** The stars that stand for a whole scene: Overall, or else the average of the rest. */
export function wholeStars(rating: SceneRating | undefined) {
  const given = Object.values(rating ?? {})
  return rating?.overall ?? (given.length ? Math.round(given.reduce((sum, stars) => sum + stars, 0) / given.length) : 0)
}

export interface RatedScene {
  readonly name: string
  readonly group: string
}

/** The text to paste elsewhere, in the order of the library. */
export function ratingsJSON(ratings: Ratings, scenes: readonly RatedScene[], version: string, day: string) {
  return JSON.stringify({
    app: 'WaterfallSim',
    version,
    exported: day,
    stars: `1 to ${mostStars}`,
    scenes: scenes.flatMap(({ name, group }) => {
      const rating = ratings.get(name)
      if (!rating) return []
      return [{ name, group, ...Object.fromEntries(criterionIds.filter(id => rating[id]).map(id => [id, rating[id]])) }]
    }),
  }, null, 2)
}
