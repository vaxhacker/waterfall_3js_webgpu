// Counts describe actions by opted-in visitors, not unique people or saved state.
export function rankings(rows, catalog) {
  const tables = { scenes: new Map(), apps: new Map(), tours: new Map(), ratings: new Map() }
  for (const row of rows) {
    const { blob1: action, blob5: category, double3: index, double4: value } = row
    const count = Number(row.total)
    const group = action.startsWith('scene_') ? 'scenes' : action.startsWith('app_') ? 'apps' : 'tours'
    const name = catalog[group][index]
    if (!name || !Number.isSafeInteger(count) || count <= 0) continue
    const table = tables[group]
    const item = table.get(index) ?? { name, ...(group === 'tours' ? { starts: 0, completions: 0 } : {
      ...(group === 'scenes' ? { selections: 0, browse: 0, random: 0 } : { launches: 0 }),
      favorites: 0, removals: 0, overall: '—', votes: 0,
    }) }
    table.set(index, item)
    if (action === 'scene_select') item.selections += count
    if (action === 'scene_browse') item.browse += count
    if (action === 'scene_random') item.random += count
    if (action === 'app_launch') item.launches += count
    if (action === 'tour_start') item.starts += count
    if (action === 'tour_complete') item.completions += count
    if (action.endsWith('_favorite')) item[value === 1 ? 'favorites' : 'removals'] += count
    if (!action.endsWith('_rating')) continue
    const key = [group, index, category].join('/')
    const rating = tables.ratings.get(key) ?? { group, name, category, mean: '—', submissions: 0, clears: 0, stars: 0 }
    tables.ratings.set(key, rating)
    if (value === 0) {
      rating.clears += count
      continue
    }
    rating.stars += count * value
    rating.submissions += count
    rating.mean = (rating.stars / rating.submissions).toFixed(2)
    if (category === 'overall') {
      item.votes = rating.submissions
      item.overall = rating.mean
    }
  }
  const sorted = (table, field) => [...table.values()].sort((a,b) => b[field] - a[field] || a.name.localeCompare(b.name))
  return {
    scenes: sorted(tables.scenes, 'selections'),
    apps: sorted(tables.apps, 'launches'),
    tours: sorted(tables.tours, 'starts'),
    ratings: sorted(tables.ratings, 'submissions'),
  }
}
