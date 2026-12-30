import { adult, hereditary, line, living } from '@4xsimulator/sdk/lineage'
import type { Galaxy } from '@4xsimulator/sdk/model'

/** Current titles and prospective claims, in archive order. */
export function successionInfo(g: Galaxy, id: number) {
  const a = g.archive
  if (!a?.people[id] || !living(a.people[id])) return []

  // A crown and its system titles often share one succession order.
  const claims = new Map<string, { rank: number | null; next: number | null }>()
  return a.titles.flatMap((t, title) => {
    if (t.holder < 0) return []
    const f = g.factions[t.realm]!
    const rule = a.inheritance && hereditary(f.government) ? t.law : 'Appointment'
    const key = [t.realm, t.holder, rule].join('/')
    let claim = claims.get(key)
    if (!claim) {
      const order =
        rule === 'Appointment'
          ? f.leaders.flatMap(l =>
              l.active && l.person !== undefined && l.person !== t.holder && adult(g, l.person)
                ? [l.person]
                : [],
            )
          : line(a, t)
      const index = order.indexOf(id)
      claim = { rank: index < 0 ? null : index + 1, next: order[0] ?? null }
      claims.set(key, claim)
    }
    const holder = t.holder === id
    return holder || claim.rank !== null ? [{ title, holder, rule, ...claim }] : []
  })
}
