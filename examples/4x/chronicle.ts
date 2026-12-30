import type { Galaxy } from '@4xsimulator/sdk/model'
import { years } from '@4xsimulator/sdk/lineage'

export interface FamilyEvent {
  turn: number
  text: string
  other?: number
}

/** Reconstruct dated records from the current branch, even after its event log rolls over. */
export function familyEvents(g: Galaxy, id: number): FamilyEvent[] {
  const a = g.archive
  const person = a?.people[id]
  if (!a || !person) return []
  const events: FamilyEvent[] = []
  const name = (k: number) => a.people[k]!.name
  const parents = person.parents.map(name).join(' and ')
  events.push({ turn: person.born, text: parents ? 'Born to ' + parents : 'Born' })

  for (const u of a.unions) {
    if (u.a !== id && u.b !== id) continue
    const other = u.a === id ? u.b : u.a
    events.push({ turn: u.from, text: 'Married ' + name(other), other })
    if (u.end === null) continue
    if (u.reason === 'Divorce') events.push({ turn: u.end, text: 'Divorced ' + name(other), other })
    else if (person.died !== u.end && a.people[other]!.died === u.end)
      events.push({ turn: u.end, text: 'Widowed when ' + name(other) + ' died', other })
  }

  for (const [k, p] of a.people.entries()) {
    // Adoption dates are not recorded. A child's birth only dates the birth relationship.
    if (p.parents.includes(id)) events.push({ turn: p.born, text: 'Child born · ' + p.name, other: k })
    const b = p.pregnancy
    if (b && (k === id || b.other === id)) {
      const other = k === id ? b.other : k
      events.push({ turn: b.due, text: 'Child due with ' + name(other), other })
    }
  }

  for (const t of a.titles) {
    for (const [i, reign] of t.reigns.entries()) {
      if (reign.person !== id) continue
      const title = t.name + ' of ' + g.factions[t.realm]!.name
      events.push({ turn: reign.turn, text: 'Took office · ' + title })
      const next = t.reigns[i + 1]
      if (!next) continue
      if (next.person < 0) events.push({ turn: next.turn, text: title + ' fell vacant' })
      else
        events.push({ turn: next.turn, text: title + ' passed to ' + name(next.person), other: next.person })
    }
  }

  if (person.died !== null) events.push({ turn: person.died, text: 'Died at age ' + years(g, person) })
  return events.reverse().sort((left, right) => right.turn - left.turn)
}
