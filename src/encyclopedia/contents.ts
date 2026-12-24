import { isFall, regions, subjects, type Entry, type Region, type Subject } from './entry'
import { entries } from './index'
import { lava } from './lava'
import { life } from './life'
import { people } from './people'
import { rock } from './rock'
import { find, fold, type Filters } from './search'
import { water } from './water'

export type Scope = Subject | Region | ''
export type Order = 'grouped' | 'alphabetical'
export interface Chapter {
  title: string
  articles: readonly Entry[]
}

export const topics: readonly Subject[] = ['water', 'rock', 'lava', 'life', 'people', 'falls']
export const places = Object.keys(regions) as Region[]
const sections: readonly Chapter[] = [
  { title: subjects.water.title, articles: water },
  { title: subjects.rock.title, articles: rock },
  { title: subjects.lava.title, articles: lava },
  { title: subjects.life.title, articles: life },
  { title: subjects.people.title, articles: people },
  ...places.map((region) => ({
    title: regions[region],
    articles: entries.filter((entry) => isFall(entry) && entry.region === region),
  })),
]

/** A place is already a subset of “Falls of the world”. A single scope
 * prevents contradictory combinations like geology in South America. */
export function contents(query = '', scope: Scope = '', media: Filters['media'] | '' = '', order: Order = 'grouped'): Chapter[] {
  const filters: Filters = { media: media || undefined }
  if (scope && scope in regions) filters.region = scope as Region
  else if (scope) filters.subject = scope as Subject
  const matches = find(entries, query, filters)
  if (!matches.length) return []
  if (order === 'alphabetical') {
    const keep = new Set(matches)
    return [{ title: 'A–Z', articles: entries.filter((entry) => keep.has(entry)) }]
  }
  // Never bury the best match below the first chapter.
  if (fold(query)) return [{ title: 'Search results', articles: matches }]
  const keep = new Set(matches)
  return sections.map(({ title, articles }) => ({ title, articles: articles.filter((entry) => keep.has(entry)) }))
    .filter(({ articles }) => articles.length)
}
