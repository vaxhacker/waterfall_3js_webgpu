import { searchEntry, searchQuery } from '../sim/library-search'
import { achievements, categories, sizes, type Achievement } from './catalog'
import type { AchievementProgress } from './progress'

export const orders = {
  catalog: 'In order', closest: 'Closest to done', newest: 'Newest first', largest: 'Largest first',
} as const
export type Order = keyof typeof orders

export const states = ['Unlocked', 'Started', 'Locked', 'Secret'] as const
type State = (typeof states)[number]

/** Every tag the achievements bring, in order. */
export const builtInTags = [...new Set(achievements.flatMap(({ tags }) => tags))].sort()

/** One achievement as the filters and the search see it. */
interface Row {
  readonly item: Achievement
  /** Filter keys, such as `tag:water`, by group. */
  readonly keys: Readonly<Record<Group, readonly string[]>>
  readonly entry: ReturnType<typeof searchEntry>
}
const groups = ['category', 'state', 'tag', 'size', 'own'] as const
export type Group = (typeof groups)[number]
export const filterKey = (group: Group, name: string) => `${group}:${name.toLowerCase()}`

const state = (item: Achievement, progress: AchievementProgress): State =>
  progress.unlockedAt(item) ? 'Unlocked' : item.secret ? 'Secret' : progress.steps(item).done ? 'Started' : 'Locked'

/** What a locked secret is about stays out of the search, its tags included. */
export function row(item: Achievement, progress: AchievementProgress, own: readonly string[]): Row {
  const now = state(item, progress)
  const hidden = now === 'Secret'
  const tags = hidden ? [] : item.tags
  const mine = hidden ? [] : own
  return {
    item,
    keys: {
      category: hidden ? [] : [filterKey('category', item.category)],
      state: [filterKey('state', now)], size: [filterKey('size', item.size)],
      tag: tags.map((tag) => filterKey('tag', tag)), own: mine.map((tag) => filterKey('own', tag)),
    },
    entry: hidden ? searchEntry('Secret', ['secret', item.size])
      : searchEntry(item.title, [item.category, ...tags, ...mine, item.size, now], now === 'Unlocked' ? `${item.task} ${item.lore}` : item.task),
  }
}

/** The achievements that match, and how many each filter would show. A filter
 * matches any choice within its group and every group with a choice. */
export function find(rows: readonly Row[], query: string, picked: ReadonlySet<string>) {
  const { matches } = searchQuery(query)
  const active = groups.filter((group) => [...picked].some((key) => key.startsWith(`${group}:`)))
  const counts = new Map<string, number>()
  const found: Achievement[] = []
  for (const { item, keys, entry } of rows) {
    if (!matches(entry)) continue
    const misses = active.filter((group) => !keys[group].some((key) => picked.has(key)))
    if (!misses.length) found.push(item)
    for (const group of groups)
      if (misses.every((miss) => miss === group)) for (const key of keys[group]) counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return { found, counts }
}

export function sorted(items: readonly Achievement[], order: Order, progress: AchievementProgress) {
  const time = (item: Achievement) => progress.unlockedAt(item) ?? 0
  // Unlocked ones are done already, and a secret must not show it is close.
  const share = (item: Achievement) => {
    if (time(item)) return -2
    if (item.secret) return -1
    const { done, goal } = progress.steps(item)
    return done / goal
  }
  const by: Record<Order, (a: Achievement, b: Achievement) => number> = {
    catalog: () => 0,
    closest: (a, b) => share(b) - share(a),
    newest: (a, b) => time(b) - time(a),
    largest: (a, b) => sizes[b.size] - sizes[a.size],
  }
  return [...items].sort(by[order])
}

/** Progress in each category. Secrets are left out, so that the totals do not
 * say where to look for them. */
export function tallies(progress: AchievementProgress) {
  return categories.map((name) => {
    const items = achievements.filter((item) => item.category === name && !item.secret)
    return { name, done: items.filter((item) => progress.unlockedAt(item)).length, total: items.length }
  })
}
