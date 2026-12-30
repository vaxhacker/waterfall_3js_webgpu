import type { Archive, Person } from '@4xsimulator/sdk/lineage'

const parents = (p: Person) => (p.adopted.length ? [...p.parents, ...p.adopted] : p.parents)

/** Both birth and adoptive links count, even when someone cannot inherit. */
export function familyStats(a: Archive, id: number) {
  const person = a.people[id]
  if (!person) throw Error('Choose a person in the family records.')
  const direct = parents(person)
  const ancestors = new Set(direct)
  const ancestorLevels: number[][] = []
  let generation = [...ancestors]
  while (generation.length) {
    ancestorLevels.push(generation)
    const next: number[] = []
    for (const k of generation) {
      for (const parent of parents(a.people[k]!)) {
        if (ancestors.has(parent)) continue
        ancestors.add(parent)
        next.push(parent)
      }
    }
    generation = next
  }

  const siblings: number[] = []
  const children: number[][] = []
  for (const [k, p] of a.people.entries()) {
    const links = parents(p)
    if (k !== id && links.some(parent => direct.includes(parent))) siblings.push(k)
    for (const parent of links) {
      children[parent] ??= []
      children[parent]!.push(k)
    }
  }

  // First encounter gives the nearest generation. Count only incoming links
  // reachable from this person, since other parents may be outside the branch.
  const incoming = new Uint8Array(a.people.length)
  const levels: number[][] = []
  let frontier = [id]
  while (frontier.length) {
    const next: number[] = []
    for (const k of frontier) {
      for (const child of children[k] ?? []) {
        if (incoming[child] === 0) next.push(child)
        incoming[child] = incoming[child]! + 1
      }
    }
    if (next.length) levels.push(next)
    frontier = next
  }

  // Adoption can put a descendant at two different depths. To measure the
  // longest line, advance each person only after their last parent is visited.
  let generations = 0
  frontier = [id]
  while (frontier.length) {
    const next: number[] = []
    for (const k of frontier) {
      for (const child of children[k] ?? []) {
        incoming[child] = incoming[child]! - 1
        if (incoming[child] === 0) next.push(child)
      }
    }
    if (next.length) generations++
    frontier = next
  }
  return {
    ancestors: [...ancestors],
    ancestorLevels,
    descendants: levels.flat(),
    generations,
    siblings,
    levels,
  }
}
