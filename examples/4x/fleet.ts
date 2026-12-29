import { post } from '@4xsimulator/sdk/finance'
import { leadership } from '@4xsimulator/sdk/leaders'
import { note, type Faction, type Fleet, type Galaxy, type Planet } from '@4xsimulator/sdk/model'

export const buildCost = { credits: 60, ore: 40, power: 24 } as const
export function jumps(f: Faction) {
  return f.design.drive + Math.floor(f.tech.Drives / 4)
}

export function firepower(f: Faction) {
  return (
    100 +
    10 * f.tech.Weapons +
    15 * (f.design.weapons - 1) +
    4 * leadership(f, 'Admiral') +
    (f.policy === 'Warlord' ? 20 : 0)
  )
}

export function armour(f: Faction) {
  return 100 + 20 * (f.design.hull - 1)
}

export function attrition(f: Faction, power: number) {
  const deficits = Number(f.credits < 0) + Number(f.ore < 0)
  return Math.ceil((power * deficits) / 50)
}

export function strength(g: Galaxy, fleet: Fleet) {
  return Math.round((fleet.power * firepower(g.factions[fleet.owner]!)) / 100)
}

function lanes(g: Galaxy) {
  const graph = g.systems.map((): number[] => [])
  for (const [a, b] of g.links) {
    graph[a]!.push(b)
    graph[b]!.push(a)
  }
  return graph
}

// Orders and previews use the same breadth-first search. The origin is
// already occupied and is never included in a fleet's remaining hops.
export function route(g: Galaxy, from: number, to: number): number[] | null {
  if (!Number.isInteger(from) || !Number.isInteger(to) || !g.systems[from] || !g.systems[to])
    throw Error('Select a system on this chart.')
  const graph = lanes(g)
  const prev = new Int32Array(graph.length).fill(-1)
  prev[from] = from
  const queue = [from]
  for (const i of queue) {
    if (i === to) {
      const path = []
      for (let at = to; at !== from; at = prev[at]!) path.push(at)
      return path.reverse()
    }
    for (const next of graph[i]!) {
      if (prev[next] !== -1) continue
      prev[next] = i
      queue.push(next)
    }
  }
  return null
}

export function order(g: Galaxy, id: number, to: number) {
  const fleet = g.fleets.find(f => f.id === id && f.owner === g.player)
  if (!fleet) throw Error('Select a fleet under your command.')
  const path = route(g, fleet.at, to)
  if (!path) throw Error('There is no open lane to that system.')
  fleet.path = path
  note(g, fleet.name + (path.length ? ' bound for ' : ' holding at ') + g.systems[to]!.name)
}

export function launchIssue(g: Galaxy, system: number) {
  if (!Number.isInteger(system) || !g.systems[system]) return 'Choose a system on this chart.'
  if (g.factions[g.player]!.extinct) return 'Choose an active empire or restore this one first.'
  if (g.nextFleet >= Number.MAX_SAFE_INTEGER - 1) return 'No fleet IDs remain.'
  if (g.fleets.length >= 512) return 'The chart already contains 512 fleets.'
  return ''
}

export function buildIssue(g: Galaxy, system: number, groups: number) {
  const reason = launchIssue(g, system)
  if (reason) return reason
  if (!Number.isInteger(groups) || groups < 1 || groups > 8) return 'Choose 1 to 8 squadrons.'
  if (!g.systems[system]!.planets.some(p => p.owner === g.player))
    return 'Paid launches require a colony in this system.'
  const f = g.factions[g.player]!
  if (f.credits < groups * buildCost.credits || f.ore < groups * buildCost.ore)
    return 'The treasury cannot cover this launch.'
  return ''
}

export function spawnFleet(g: Galaxy, system: number, name: string, power: number) {
  const reason = launchIssue(g, system)
  if (reason) throw Error(reason)
  const title = name.trim()
  if (!title || title.length > 48) throw Error('Fleet names need 1–48 characters.')
  if (!Number.isInteger(power) || power < 1 || power > 9999) throw Error('Choose 1 to 9999 hull power.')
  g.fleets.push({ id: g.nextFleet++, name: title, at: system, owner: g.player, power, path: [] })
  const star = g.systems[system]!
  if (!star.surveyed.includes(g.player)) star.surveyed.push(g.player)
  note(g, g.factions[g.player]!.name + ' launched ' + title + ' at ' + star.name)
}

export function buildFleet(g: Galaxy, system: number, name: string, groups = 1) {
  const reason = buildIssue(g, system, groups)
  if (reason) throw Error(reason)
  spawnFleet(g, system, name, groups * buildCost.power)
  post(g, g.player, 'Shipyard', name.trim(), -buildCost.credits * groups, -buildCost.ore * groups)
}

export function defence(p: Planet) {
  if (p.owner < 0) return 0
  const garrison = p.troops[p.owner]!
  return 4 + 2 * p.level + Math.ceil(Math.sqrt(p.population)) + Math.ceil(2 * Math.sqrt(garrison))
}

function damage(fleets: Fleet[], loss: number) {
  // Apply hits to one hull at a time, avoiding rounding losses per fleet.
  for (const fleet of fleets) {
    const hit = Math.min(loss, fleet.power)
    fleet.power -= hit
    loss -= hit
    if (!loss) return
  }
}

function groups(fleets: Fleet[], key: 'owner' | 'at') {
  const result = new Map<number, Fleet[]>()
  for (const fleet of fleets) {
    const id = fleet[key]
    const group = result.get(id)
    if (group) group.push(fleet)
    else result.set(id, [fleet])
  }
  return result
}

// Calculate simultaneous losses before changing strength. A faction divides
// its fire between hostile sides, leaving uninvolved visitors untouched.
function encounter(g: Galaxy, at: number, visitors: Fleet[]) {
  const s = g.systems[at]!
  const power = (ships: Fleet[]) => ships.reduce((n, f) => n + strength(g, f), 0)
  const sides = groups(visitors, 'owner')
  const fire = new Map<number, number>()
  for (const [id, fleets] of sides) {
    const targets = [...sides.keys()].filter(other => g.treaties[id]![other] === 'War')
    if (!targets.length) continue
    const salvo = power(fleets) / targets.length
    for (const other of targets) fire.set(other, (fire.get(other) ?? 0) + salvo)
  }
  for (const [id, hits] of fire) {
    const fleets = sides.get(id)!
    const loss = Math.ceil((hits * 100) / armour(g.factions[id]!))
    damage(fleets, loss)
    if (!fleets.some(f => f.power)) {
      sides.delete(id)
      note(g, g.factions[id]!.name + ' lost its fleet presence at ' + s.name)
    }
  }
  for (const p of s.planets) {
    if (p.owner < 0) continue
    // Only a side with no remaining hostile fleet in orbit can land.
    const invaders = [...sides].filter(
      ([id, fleets]) =>
        g.treaties[id]![p.owner] === 'War' &&
        fleets.some(f => f.power) &&
        ![...sides.keys()].some(other => g.treaties[id]![other] === 'War'),
    )
    if (!invaders.length) continue
    const [attacker, fleets] = invaders.sort((a, b) => power(b[1]) - power(a[1]) || a[0] - b[0])[0]!
    const force = power(fleets)
    const guard = defence(p)
    if (force <= guard) {
      damage(fleets, Infinity)
      sides.delete(attacker)
      note(g, p.name + ' repelled ' + g.factions[attacker]!.name)
    } else {
      const armourLoss = Math.ceil((guard * 50) / armour(g.factions[attacker]!))
      damage(fleets, Math.min(armourLoss, fleets.reduce((n, f) => n + f.power, 0) - 1))
      p.troops[p.owner] = 0
      p.owner = attacker
      note(g, g.factions[attacker]!.name + ' captured ' + p.name + ' in ' + s.name)
    }
  }
}

export function fleetTurn(g: Galaxy) {
  // One logistics adjustment per month, independent of drive speed.
  for (const fleet of g.fleets) {
    const loss = attrition(g.factions[fleet.owner]!, fleet.power)
    fleet.power -= loss
    if (!fleet.power) note(g, fleet.name + ' disbanded after supplies ran out.')
  }
  g.fleets = g.fleets.filter(f => f.power > 0)
  const graph = lanes(g)
  const max = Math.max(...g.factions.map(jumps))
  for (let step = 0; step < max; step++) {
    // Each jump is simultaneous. Even fast fleets stop for a hostile system.
    const arriving = new Set<number>()
    for (const fleet of g.fleets) {
      if (step >= jumps(g.factions[fleet.owner]!)) continue
      const next = fleet.path[0]
      if (next !== undefined) {
        if (!graph[fleet.at]!.includes(next)) {
          fleet.path = []
          note(g, fleet.name + ' halted at a closed lane.')
        } else {
          fleet.at = next
          fleet.path.shift()
          arriving.add(next)
        }
      }
      const s = g.systems[fleet.at]!
      if (!s.surveyed.includes(fleet.owner)) {
        s.surveyed.push(fleet.owner)
        note(g, fleet.name + ' surveyed ' + s.name)
      }
    }
    const occupied = groups(g.fleets, 'at')
    for (const [at, visitors] of occupied) {
      if (step && !arriving.has(at)) continue
      const local = new Set([...visitors.map(f => f.owner), ...g.systems[at]!.planets.map(p => p.owner)])
      let contested = false
      for (const fleet of visitors) {
        if ([...local].some(id => g.treaties[fleet.owner]![id] === 'War')) {
          contested = true
          fleet.path = []
        }
      }
      if (contested) encounter(g, at, visitors)
    }
    g.fleets = g.fleets.filter(f => f.power > 0)
    if (!arriving.size) break
  }
}
