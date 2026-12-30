import type { Archive } from '@4xsimulator/sdk/lineage'

interface Kinship {
  label: string
  path: number[]
  steps: string[]
  common: number[]
}

interface Trail {
  via: number
  depth: number
  adoption: boolean
}

// Breadth first, retaining just one predecessor per person even when several
// branches converge. For equal lengths prefer an entirely birth-based route.
function climb(a: Archive, start: number) {
  const seen = new Map<number, Trail>([[start, { via: -1, depth: 0, adoption: false }]])
  for (const [id, route] of seen) {
    const p = a.people[id]!
    for (const next of [...p.parents, ...p.adopted]) {
      const adoption = route.adoption || !p.parents.includes(next)
      const prev = seen.get(next)
      if (!prev || (prev.depth === route.depth + 1 && prev.adoption && !adoption))
        seen.set(next, { via: id, depth: route.depth + 1, adoption })
    }
  }
  return seen
}

function trace(routes: Map<number, Trail>, end: number) {
  const path: number[] = []
  for (let id = end; id >= 0; id = routes.get(id)!.via) path.push(id)
  return path
}

function relation(up: number, down: number, half: boolean) {
  const near = Math.min(up, down),
    far = Math.max(up, down)
  if (!near && far === 1) return up ? 'Parent' : 'Child'
  if (far === 1) return half ? 'Half-sibling' : 'Sibling'
  if (near < 2) {
    const base = near ? (up > down ? 'Aunt or uncle' : 'Niece or nephew') : up ? 'Grandparent' : 'Grandchild'
    if (far === 2) return base
    return (far === 3 ? 'Great-' : far - 2 + '× great-') + base.toLowerCase()
  }
  const degree = near - 1,
    gap = far - near
  const order = ['First', 'Second', 'Third', 'Fourth', 'Fifth'][degree - 1] ?? 'Degree ' + degree
  const removed = gap === 1 ? 'once' : gap === 2 ? 'twice' : gap + ' times'
  return order + ' cousin' + (gap ? ' ' + removed + ' removed' : '')
}

// Explore marriages and co-parents only when no shared descent explains the tie.
function connection(a: Archive, from: number, to: number) {
  const links = new Map<number, { id: number; step: string }[]>()
  function add(k: number, id: number, step: string) {
    const edges = links.get(k) ?? []
    edges.push({ id, step })
    links.set(k, edges)
  }
  for (let i = a.unions.length - 1; i >= 0; i--) {
    const u = a.unions[i]!
    const step = u.end === null ? 'Spouse' : 'Former spouse'
    if ((u.a === from && u.b === to) || (u.a === to && u.b === from))
      return { label: step, path: [from, to], steps: [step] }
    add(u.a, u.b, step)
    add(u.b, u.a, step)
  }
  a.people.forEach((p, child) => {
    for (const parent of p.parents) {
      add(parent, child, 'Child')
      add(child, parent, 'Parent')
    }
    for (const parent of p.adopted) {
      add(parent, child, 'Adopted child')
      add(child, parent, 'Adoptive parent')
    }
  })
  const routes = new Map([[from, { via: -1, step: '' }]])
  for (const k of routes.keys()) {
    if (routes.has(to)) break
    for (const { id, step } of links.get(k) ?? []) if (!routes.has(id)) routes.set(id, { via: k, step })
  }
  const path: number[] = [],
    steps: string[] = []
  if (!routes.has(to)) return { label: 'No known relation', path, steps }
  for (let k = to; k >= 0; k = routes.get(k)!.via) {
    path.push(k)
    if (k !== from) steps.push(routes.get(k)!.step)
  }
  path.reverse()
  steps.reverse()
  const ties: Record<string, string> = {
    'Child/Parent': 'Co-parent',
    'Parent/Spouse': 'Stepparent',
    'Spouse/Child': 'Stepchild',
    'Spouse/Parent': 'Parent-in-law',
    'Child/Spouse': 'Child-in-law',
    'Parent/Spouse/Child': 'Stepsibling',
  }
  const fallback = steps.includes('Former spouse') ? 'Linked by a former marriage' : 'Extended family'
  const label = ties[steps.join('/')] ?? fallback
  return { label, path, steps }
}

/** Describe to relative to from, including the nearest common ancestors and
 * one concrete path. Each step labels the next person relative to the last. */
export function kinship(a: Archive, from: number, to: number): Kinship {
  const common: number[] = []
  if (!a.people[from] || !a.people[to]) return { label: 'Unknown person', path: [], steps: [], common }
  if (from === to) return { label: 'Self', path: [from], steps: [], common }
  const left = climb(a, from),
    right = climb(a, to)
  let shortest = Infinity,
    adopted = false
  for (const [id, l] of left) {
    const r = right.get(id)
    if (!r) continue
    const distance = l.depth + r.depth,
      adoption = l.adoption || r.adoption
    if (distance < shortest || (distance === shortest && adopted && !adoption)) {
      common.length = 0
      shortest = distance
      adopted = adoption
    }
    if (distance === shortest && adopted === adoption) common.push(id)
  }
  const top = common[0]
  if (top === undefined) return { ...connection(a, from, to), common }
  const up = left.get(top)!.depth,
    down = right.get(top)!.depth
  const path = [...trace(left, top).reverse(), ...trace(right, top).slice(1)]
  const steps = path.slice(1).map((id, i) => {
    const prev = path[i]!
    if (i < up) return a.people[prev]!.parents.includes(id) ? 'Parent' : 'Adoptive parent'
    return a.people[id]!.parents.includes(prev) ? 'Child' : 'Adopted child'
  })
  const half =
    !adopted &&
    common.length === 1 &&
    a.people[from]!.parents.length === 2 &&
    a.people[to]!.parents.length === 2
  let label = relation(up, down, half)
  if (adopted) label = steps.length === 1 ? steps[0]! : label + ' by adoption'
  return { label, path, steps, common }
}
