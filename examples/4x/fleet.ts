import { ministry } from '@4xsimulator/sdk/diet'
import { deposit, luxuries, reveal, scanned } from '@4xsimulator/sdk/voyages'
import { bonus } from '@4xsimulator/sdk/domains'
import { spell, tradition, rig } from '@4xsimulator/sdk/culture'
import { post } from '@4xsimulator/sdk/finance'
import { landmarks, fortification } from '@4xsimulator/sdk/works'
import { leadership, train } from '@4xsimulator/sdk/leaders'
import { note, type Faction, type Fleet, type Galaxy, type Planet, type System } from '@4xsimulator/sdk/model'

export const buildCost = { credits: 60, ore: 40, power: 24 } as const
export function jumps(f: Faction) {
  return f.design.drive + spell(f, 1) + rig(f, 1) + Math.floor(f.tech.Drives / 4)
}

export function crossing(f: Faction) {
  return (f.crossing ?? 1) === 1 ? 1 : Math.max(2, f.crossing! - Math.floor((jumps(f) - 1) / 2))
}
export function speedLabel(f: Faction) {
  return crossing(f) > 1
    ? crossing(f) + ' mo / lane'
    : jumps(f) + (jumps(f) === 1 ? ' jump' : ' jumps') + '/mo'
}
export function travelMonths(f: Faction, hops: number, elapsed = 0) {
  const duration = crossing(f)
  if (duration === 1) return Math.ceil(hops / jumps(f))
  // A faster drive can finish this lane next month. Time already spent
  // crossing it never carries into the following lane.
  return Math.max(0, hops * duration - Math.min(elapsed, duration - 1))
}
export function surveyYield(f: Faction, skill: number) {
  return 8 + 3 * skill + 10 * spell(f, 5)
}
export function miningStatus(g: Galaxy, ship: Fleet, site = siteOf(g, ship)) {
  if (ship.path.length) return 'In transit'
  const s = g.systems[ship.at]!
  if (!scanned(s, ship.owner)) return 'Awaiting mineral survey'
  const ore = deposit(s, site)
  if (!ore) return 'Choose a deposit'
  return luxuries[ore.type] + ' · +' + (ore.amount + spell(g.factions[ship.owner]!, 11)) + '/mo'
}
export function firepower(f: Faction) {
  return (
    100 +
    10 * ministry(f, 1) +
    5 * (f.blend?.[0] ?? 0) +
    10 * f.tech.Weapons +
    25 * spell(f, 4) +
    10 * tradition(f, 1) +
    15 * rig(f, 2) +
    15 * (f.design.weapons - 1) +
    4 * leadership(f, 'Admiral') +
    (f.policy === 'Warlord' ? 20 : 0)
  )
}

export function armour(f: Faction) {
  return 100 + 20 * (f.design.hull - 1 + spell(f, 2) + spell(f, 15) + tradition(f, 4) + rig(f, 3))
}

export function attrition(f: Faction, power: number) {
  const deficits = Number(f.credits < 0) + Number(f.ore < 0)
  return Math.ceil((power * deficits) / 50)
}

export function strength(g: Galaxy, fleet: Fleet) {
  const command = commander(g, fleet)
  return fleet.science || fleet.mining
    ? 0
    : Math.round(
        (fleet.power *
          (firepower(g.factions[fleet.owner]!) +
            3 * bonus(g.factions[fleet.owner]!, 3) +
            5 * (command?.skill ?? 0))) /
          100,
      )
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
  directOrder(g, id, to)
}
export function directOrder(g: Galaxy, id: number, to: number) {
  const fleet = vessel(g, id)
  if (fleet.science && fleet.at !== to && !commander(g, fleet))
    throw Error('Assign a scientist in Starships before departure.')
  const path = route(g, fleet.at, to)
  if (!path) throw Error('There is no open lane to that system.')
  if (fleet.science) fleet.explore = false
  if (fleet.path[0] !== path[0]) delete fleet.passage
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

export function spawnFleet(g: Galaxy, system: number, name: string, power: number, science = false) {
  const reason = launchIssue(g, system)
  if (reason) throw Error(reason)
  const title = name.trim()
  if (!title || title.length > 48) throw Error('Fleet names need 1–48 characters.')
  if (!Number.isInteger(power) || power < 1 || power > 9999) throw Error('Choose 1 to 9999 hull power.')
  g.fleets.push({
    id: g.nextFleet++,
    name: title,
    at: system,
    owner: g.player,
    power,
    path: [],
    ...(science ? { science: true } : {}),
  })
  const star = g.systems[system]!
  if (!science && !star.surveyed.includes(g.player)) star.surveyed.push(g.player)
  note(g, g.factions[g.player]!.name + ' launched ' + title + ' at ' + star.name)
}

export function buildFleet(g: Galaxy, system: number, name: string, groups = 1) {
  const reason = buildIssue(g, system, groups)
  if (reason) throw Error(reason)
  spawnFleet(g, system, name, groups * buildCost.power)
  post(g, g.player, 'Shipyard', name.trim(), -buildCost.credits * groups, -buildCost.ore * groups)
}

export function defence(p: Planet, s?: System) {
  if (p.owner < 0) return 0
  const garrison = p.troops[p.owner]!
  return (
    4 +
    fortification(s, p.owner) +
    fortification(p, p.owner) +
    2 * p.level +
    Math.ceil(Math.sqrt(p.population)) +
    Math.ceil(2 * Math.sqrt(garrison))
  )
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
function encounter(g: Galaxy, at: number, visitors: Fleet[], site: number) {
  const s = g.systems[at]!
  const power = (ships: Fleet[]) => ships.reduce((n, f) => n + strength(g, f), 0)
  const location = s.planets[site]?.name ?? landmarks[-site - 1]?.name ?? 'Gate'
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
    if (loss)
      note(g, g.factions[id]!.name + ' lost ' + loss + ' hull in battle at ' + location + ' · ' + s.name)
    if (!fleets.some(f => f.power)) {
      sides.delete(id)
      note(g, g.factions[id]!.name + ' lost its fleet presence at ' + s.name)
    }
  }
  for (const [slot, p] of s.planets.entries()) {
    if (slot !== site || p.owner < 0 || p.siege) continue
    // Only a side with no remaining hostile fleet in orbit can land.
    const invaders = [...sides].filter(
      ([id, fleets]) =>
        g.treaties[id]![p.owner] === 'War' &&
        fleets.some(f => !f.science && !f.mining && f.power && f.site === undefined) &&
        ![...sides.keys()].some(other => g.treaties[id]![other] === 'War'),
    )
    if (!invaders.length) continue
    const [attacker, fleets] = invaders.sort((a, b) => power(b[1]) - power(a[1]) || a[0] - b[0])[0]!
    const force = power(fleets)
    const guard = defence(p, s)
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

export function siteOf(g: Galaxy, f: Fleet) {
  if (f.site !== undefined) return f.site
  const s = g.systems[f.at]!
  const at = s.planets.findIndex(p => p.owner === f.owner)
  if (at >= 0) return at
  return Math.max(
    0,
    s.planets.findIndex(p => g.treaties[f.owner]![p.owner] === 'War'),
  )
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
      const realm = g.factions[fleet.owner]!
      const duration = crossing(realm)
      if (step >= jumps(realm) || (duration > 1 && step)) continue
      if (fleet.science) {
        if (!commander(g, fleet)) continue
        if (fleet.explore && !fleet.path.length) {
          const path = unexplored(g, fleet, graph)
          if (path === null) {
            fleet.explore = false
            note(g, fleet.name + ' finished surveying all reachable systems.')
          } else fleet.path = path
        }
      }
      const next = fleet.path[0]
      if (next !== undefined) {
        if (!graph[fleet.at]!.includes(next)) {
          delete fleet.passage
          fleet.path = []
          note(g, fleet.name + ' halted at a closed lane.')
        } else {
          if ((fleet.passage ?? 0) + 1 < duration) {
            fleet.passage = (fleet.passage ?? 0) + 1
            continue
          }
          delete fleet.passage
          if (fleet.site !== undefined) fleet.site = -1
          fleet.at = next
          fleet.path.shift()
          arriving.add(next)
        }
      }
      const s = g.systems[fleet.at]!
      const discovery = fleet.science && !scanned(s, fleet.owner)
      if (!s.surveyed.includes(fleet.owner) || discovery) {
        if (discovery) reveal(g, fleet.at, fleet.owner)
        else s.surveyed.push(fleet.owner)
        const officer = commander(g, fleet)
        const gain = discovery && officer ? surveyYield(g.factions[fleet.owner]!, officer.skill) : 0
        if (gain && officer) {
          const empire = g.factions[fleet.owner]!
          empire.science = Math.min(1e9, empire.science + gain)
          train(officer, 15)
        }
        note(
          g,
          fleet.name +
            (discovery ? ' surveyed ' : ' charted ') +
            s.name +
            (gain ? ' · +' + gain + ' science' : ''),
        )
      }
    }
    const occupied = groups(g.fleets, 'at')
    for (const [at, visitors] of occupied) {
      if (step && !arriving.has(at)) continue
      const sites = new Map<number, Fleet[]>()
      for (const f of visitors) {
        if (f.mining) continue
        const k = siteOf(g, f)
        const ships = sites.get(k) ?? []
        ships.push(f)
        sites.set(k, ships)
      }
      for (const [site, ships] of sites) {
        const local = new Set([...ships.map(f => f.owner), g.systems[at]!.planets[site]?.owner ?? -1])
        let contested = false
        for (const fleet of ships) {
          if ([...local].some(id => g.treaties[fleet.owner]![id] === 'War')) {
            contested = true
            delete fleet.passage
            fleet.path = []
          }
        }
        if (contested) encounter(g, at, ships, site)
      }
    }
    g.fleets = g.fleets.filter(f => f.power > 0)
    if (!arriving.size) break
  }
  const present = new Set(g.fleets.map(f => f.id))
  for (const f of g.factions)
    for (const l of f.leaders) if (l.command !== undefined && !present.has(l.command)) delete l.command
}

// Combat ships carry eight hull points each. Damage is applied to the
// trailing ship first, so earlier scenarios with aggregate power still work.
export const hull = 8
export function shipCount(f: Fleet) {
  return f.science || f.mining ? 1 : Math.ceil(f.power / hull)
}
export function vessel(g: Galaxy, id: number) {
  const f = g.fleets.find(v => v.id === id)
  if (!f) throw Error('Choose a ship in service.')
  return f
}
export function commander(g: Galaxy, f: Fleet) {
  return g.factions[f.owner]!.leaders.find(l => l.command === f.id)
}
export function assignCommand(g: Galaxy, id: number, index: number) {
  const f = vessel(g, id)
  const officers = g.factions[f.owner]!.leaders
  const leader = officers[index]
  if (leader?.person !== undefined && g.factions[f.owner]!.airship?.passenger === leader.person)
    throw Error('This officer is abroad.')
  if (f.mining) throw Error('Mining vessels do not take commanders.')
  const role = f.science ? 'Scientist' : 'General'
  if (index !== -1 && leader?.role !== role) throw Error('Choose a ' + role + '.')
  for (const officer of officers) if (officer.command === id) delete officer.command
  if (leader) leader.command = id
  note(g, leader ? leader.name + ' took command of ' + f.name : f.name + ' released its ' + role + '.')
}
export function retireShip(g: Galaxy, id: number) {
  const f = vessel(g, id)
  const l = commander(g, f)
  if (l) delete l.command
  g.fleets = g.fleets.filter(v => v.id !== id)
  note(g, f.name + ' removed from service.')
}
export function explore(g: Galaxy, id: number) {
  const f = vessel(g, id)
  if (!f.science || !commander(g, f)) throw Error('Assign a scientist to a science ship first.')
  delete f.passage
  f.path = []
  f.explore = true
  note(g, f.name + ' began an automated survey.')
}
function unexplored(g: Galaxy, f: Fleet, edges: number[][]) {
  const queue = [f.at],
    seen = new Set(queue)
  for (const i of queue) {
    if (!scanned(g.systems[i]!, f.owner)) return route(g, f.at, i)
    for (const n of edges[i]!)
      if (!seen.has(n)) {
        seen.add(n)
        queue.push(n)
      }
  }
  return null
}
export function resizeStack(g: Galaxy, id: number, by: 1 | -1) {
  const f = vessel(g, id)
  if (f.science || f.mining || f.power + by * hull <= 0 || f.power + by * hull > 9999)
    throw Error('Cannot resize this stack.')
  f.power += by * hull
  note(g, f.name + ' now has ' + shipCount(f) + ' ships.')
}
export function splitStack(g: Galaxy, id: number) {
  const f = vessel(g, id)
  if (
    f.science ||
    f.mining ||
    shipCount(f) < 2 ||
    g.fleets.length >= 512 ||
    g.nextFleet >= Number.MAX_SAFE_INTEGER - 1
  )
    throw Error('Cannot split this fleet.')
  const power = Math.floor(shipCount(f) / 2) * hull
  f.power -= power
  const name = 'Wing ' + g.nextFleet
  g.fleets.push({
    id: g.nextFleet++,
    at: f.at,
    owner: f.owner,
    name,
    power,
    path: [],
    ...(f.site !== undefined ? { site: f.site } : {}),
  })
  note(g, name + ' detached from ' + f.name)
}
export function mergeStack(g: Galaxy, id: number, other: number) {
  const a = vessel(g, id),
    b = vessel(g, other)
  if (
    a.mining ||
    b.mining ||
    a === b ||
    a.owner !== b.owner ||
    a.at !== b.at ||
    a.science ||
    b.science ||
    a.power + b.power > 9999
  )
    throw Error('Choose two friendly fleets at one star.')
  if (siteOf(g, a) !== siteOf(g, b)) throw Error('Move the two fleets to the same site first.')
  if ((a.pods ?? 0) + (b.pods ?? 0) > 99 || (a.marines ?? 0) + (b.marines ?? 0) > 1e9)
    throw Error('The combined fleet exceeds transport capacity.')
  if (b.pods) a.pods = (a.pods ?? 0) + b.pods
  a.marines = (a.marines ?? 0) + (b.marines ?? 0)
  a.power += b.power
  retireShip(g, b.id)
  note(g, b.name + ' joined ' + a.name + ' · ' + a.power + ' hull')
}
