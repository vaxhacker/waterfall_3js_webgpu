/** What a scene can be rated on, in the order of the rows. */
export const sceneCriteria = {
  overall: 'Overall',
  picture: 'Picture',
  water: 'Water',
  camera: 'Camera',
  sound: 'Sound',
  originality: 'Originality',
} as const
/** What an app can be rated on. */
export const appCriteria = {
  overall: 'Overall',
  look: 'Look',
  controls: 'Controls',
  effect: 'Effect',
  speed: 'Speed',
  fun: 'Fun',
} as const
/** What is meant, where the word alone doesn't say it. */
export const appHints = {
  effect: 'What it does to the scene or the sound',
  speed: 'How fast it opens and how smoothly it runs',
} as const

export const mostStars = 5
/** One to five stars for each thing that was rated. */
export type Rating<Id extends string = string> = Readonly<Partial<Record<Id, number>>>
/** By the name of the scene or the id of the app. One without stars is not in it. */
export type Ratings<Id extends string = string> = ReadonlyMap<string, Rating<Id>>

const isStars = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= mostStars

function readRating<Id extends string>(data: unknown, ids: readonly Id[]) {
  const rating: Partial<Record<Id, number>> = {}
  if (data && typeof data === 'object')
    for (const id of ids) {
      const stars = (data as Record<string, unknown>)[id]
      if (isStars(stars)) rating[id] = stars
    }
  return rating
}

/** Renamed scenes keep their stars. Anything unreadable is left out. */
export function readRatings<Id extends string>(data: string | null, ids: readonly Id[], renamed?: ReadonlyMap<string, string>): Ratings<Id> {
  const ratings = new Map<string, Rating<Id>>()
  try {
    const saved: unknown = JSON.parse(data ?? '{}')
    if (saved && typeof saved === 'object' && !Array.isArray(saved))
      for (const [name, value] of Object.entries(saved)) {
        const rating = readRating(value, ids)
        if (Object.keys(rating).length) ratings.set(renamed?.get(name) ?? name, rating)
      }
  } catch {
    // A damaged entry must not keep the library from opening.
  }
  return ratings
}

export const writeRatings = (ratings: Ratings) => JSON.stringify(Object.fromEntries(ratings))

/** No stars takes the rating away. */
export function rate<Id extends string>(ratings: Ratings<Id>, name: string, id: Id, stars: number): Ratings<Id> {
  const next = new Map(ratings)
  const rating: Partial<Record<Id, number>> = { ...ratings.get(name) }
  if (isStars(stars)) rating[id] = stars
  else delete rating[id]
  if (Object.keys(rating).length) next.set(name, rating)
  else next.delete(name)
  return next
}

/** The stars that stand for the whole: Overall, or else the average of the rest. */
export function wholeStars(rating: Rating<'overall'> | undefined) {
  const given = Object.values(rating ?? {})
  return rating?.overall ?? (given.length ? Math.round(given.reduce((sum, stars) => sum + stars, 0) / given.length) : 0)
}

/** One kind of thing that has stars, with its whole catalog. */
interface Rated {
  readonly ratings: Ratings
  readonly criteria: Readonly<Record<string, string>>
  /** Rated by the id, or by the name if there is none. */
  readonly catalog: readonly { readonly name: string; readonly id?: string; readonly group: string }[]
}

/** The rated ones, in the order of their catalog. */
const listRated = ({ ratings, criteria, catalog }: Rated) => catalog.flatMap(({ name, id, group }) => {
  const rating = ratings.get(id ?? name)
  if (!rating) return []
  return [{ name, ...(id && { id }), group, ...Object.fromEntries(Object.keys(criteria).filter(of => rating[of]).map(of => [of, rating[of]])) }]
})

/** The text to paste elsewhere. Scenes and apps each have their own part. */
export function ratingsJSON(scenes: Rated, apps: Rated, version: string, day: string) {
  return JSON.stringify({
    app: 'WaterfallSim',
    version,
    exported: day,
    stars: `1 to ${mostStars}`,
    scenes: listRated(scenes),
    apps: listRated(apps),
  }, null, 2)
}
