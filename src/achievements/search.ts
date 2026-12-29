import { searchEntry, searchQuery } from '@waterfallsim/studio/scene/library-search'
import { achievements, categories, levels, type Achievement } from '@waterfallsim/studio/achievements/catalog'
import type { AchievementProgress } from '@waterfallsim/studio/achievements/progress'

export const orders = {
  catalog: 'In order', closest: 'Closest to done', newest: 'Newest first', hardest: 'Hardest first',
} as const
export type Order = keyof typeof orders

/** One achievement as the search sees it. */
interface Row {
  readonly item: Achievement
  readonly hidden: boolean
  readonly entry: ReturnType<typeof searchEntry>
}

/** What a locked secret is about stays out of the search, its tags included. */
export function row(item: Achievement, progress: AchievementProgress): Row {
  const unlocked = !!progress.unlockedAt(item)
  const hidden = !!item.secret && !unlocked
  const state = unlocked ? 'unlocked' : progress.steps(item).done ? 'started' : 'locked'
  return {
    item, hidden,
    entry: hidden ? searchEntry('Secret', ['secret', item.level])
      : searchEntry(item.title, [item.category, ...item.tags, item.level, state], unlocked ? `${item.task} ${item.lore}` : item.task),
  }
}

/** The achievements that match, in one category or, without one, in all.
 * A locked secret is only among all of them. */
export function find(rows: readonly Row[], query: string, category = '') {
  const { matches } = searchQuery(query)
  return rows.filter(({ item, hidden, entry }) => (!category || (!hidden && item.category === category)) && matches(entry))
    .map(({ item }) => item)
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
    hardest: (a, b) => levels.indexOf(b.level) - levels.indexOf(a.level),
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
