import { remember, opinion } from '@4xsimulator/sdk/diet'
import { note, type Galaxy } from '@4xsimulator/sdk/model'
import { post } from '@4xsimulator/sdk/finance'
import { adult, marriageTie } from '@4xsimulator/sdk/lineage'
import { route } from '@4xsimulator/sdk/fleet'
import { privileges, sovereign } from '@4xsimulator/sdk/privileges'
import { setRelation } from '@4xsimulator/sdk/council'

export interface Airship {
  name: string
  at: number
  home: number
  host: number
  passenger: number
  stage: 'Docked' | 'Outward' | 'Audience' | 'Returning'
  elapsed: number
  months: number
  path: number[]
}
export const port = (g: Galaxy, i: number) => g.systems.findIndex(s => s.planets.some(p => p.owner === i))
export function buildPacket(g: Galaxy, i: number, name: string) {
  const f = g.factions[i]!,
    home = port(g, i)
  if (
    !name.trim() ||
    name.trim().length > 48 ||
    f.airship ||
    home < 0 ||
    f.extinct ||
    f.credits < 50 ||
    f.ore < 20
  )
    throw Error('A named packet requires a port, 50 mana and 20 ore. One per realm.')
  post(g, i, 'Shipyard', 'Aether packet', -50, -20)
  f.airship = {
    name: name.trim(),
    at: home,
    home,
    stage: 'Docked',
    months: 3,
    elapsed: 0,
    host: -1,
    path: [],
    passenger: -1,
  }
  note(g, f.name + ' launched the interstellar airship ' + f.airship.name + '.')
}
export function envoys(g: Galaxy, i: number) {
  const f = g.factions[i]!
  return [
    ...new Set([sovereign(g, i), ...f.leaders.flatMap(l => (l.person === undefined ? [] : [l.person]))]),
  ].filter(
    k =>
      adult(g, k) &&
      g.archive!.people[k]!.realm === i &&
      !f.leaders.some(l => l.person === k && l.command !== undefined),
  )
}
export function journey(g: Galaxy, i: number, host: number) {
  const f = g.factions[i]!,
    ship = f.airship
  const at = ship?.at ?? port(g, i),
    dest = port(g, host)
  const path = at >= 0 && host !== i && dest >= 0 ? route(g, at, dest) : null
  const months = Math.max(2, Math.max(3, f.crossing ?? 3) - privileges(g, i).courier)
  const fare = 10 + 3 * (path?.length ?? 0)
  return { at, dest, path, months, fare, eta: (path?.length ?? 0) * months }
}
export function depart(g: Galaxy, i: number, host: number, person: number) {
  const f = g.factions[i]!,
    a = f.airship
  const { path, months, fare } = journey(g, i, host)
  if (
    !a ||
    a.stage !== 'Docked' ||
    !envoys(g, i).includes(person) ||
    !path ||
    !g.factions[host] ||
    g.factions[host]!.extinct ||
    f.extinct ||
    f.credits < fare
  )
    throw Error('Choose a free adult envoy, funded ship and reachable foreign court.')
  post(g, i, 'Operations', 'Provisions for the embassy', -fare)
  a.home = a.at
  a.months = months
  a.elapsed = 0
  a.passenger = person
  a.host = host
  a.path = path
  a.stage = path.length ? 'Outward' : 'Audience'
  note(
    g,
    g.archive!.people[person]!.name + ' sailed aboard ' + a.name + ' for ' + g.factions[host]!.name + '.',
  )
}
function dock(g: Galaxy, a: Airship) {
  note(g, a.name + ' returned to ' + g.systems[a.at]!.name + '.')
  a.stage = 'Docked'
  a.host = a.passenger = -1
  a.path = []
  a.elapsed = 0
}
export function recall(g: Galaxy, i: number) {
  const a = g.factions[i]!.airship!
  if (!a || a.stage === 'Docked') throw Error('No embassy abroad.')
  a.stage = 'Returning'
  a.elapsed = 0
  a.path = route(g, a.at, a.home) ?? []
  if (a.at === a.home) dock(g, a)
  else if (!a.path.length) note(g, a.name + ' awaits the reopening of a lane home.')
  else note(g, a.name + ' turned for home.')
}
export const answers = ['Pay tribute', 'Exchange charts', 'Decline'] as const
export function audience(g: Galaxy, i: number) {
  const a = g.factions[i]!.airship!
  const guest = g.archive!.people[a.passenger]!
  const host = g.factions[a.host]!
  const war = g.treaties[i]![a.host] === 'War'
  const kin = marriageTie(g, i, a.host)
  const price = guest.virtues?.includes(5) && sovereign(g, i) === a.passenger ? 0 : kin ? 5 : war ? 30 : 15
  const k = sovereign(g, a.host)
  const standing = k >= 0 ? opinion(g, k, a.passenger).value : 0
  const speaker = g.archive!.people[sovereign(g, a.host)]?.name ?? 'The regent'
  return {
    guest,
    host,
    war,
    kin,
    price: price ? Math.max(0, price - Math.trunc(standing / 5)) : 0,
    speaker,
    standing,
  }
}
export function decide(g: Galaxy, i: number, choice: number) {
  const f = g.factions[i]!,
    a = f.airship
  if (
    a?.stage !== 'Audience' ||
    !answers[choice] ||
    !Number.isInteger(choice) ||
    !adult(g, a.passenger) ||
    g.factions[a.host]!.extinct
  )
    throw Error('No audience in session.')
  const { guest, host, war, price, speaker } = audience(g, i)
  if (choice === 0) {
    if (f.credits < price || host.credits + price > 1e9)
      throw Error('Insufficient funds or room in the receiving treasury.')
    if (price) {
      post(g, i, 'Operations', 'Diplomatic gift', -price)
      post(g, a.host, 'Operations', 'Diplomatic gift received', price)
    }
    setRelation(g, i, a.host, war ? 'Peace' : 'Trade')
  } else if (choice === 1) {
    if (war) throw Error('Chart exchange requires peace.')
    const systems = g.systems.filter(s => s.surveyed.includes(i) !== s.surveyed.includes(a.host))
    for (const s of systems) s.surveyed.push(s.surveyed.includes(i) ? a.host : i)
    note(g, 'The two courts shared ' + systems.length + ' surveys.')
  }
  remember(g, sovereign(g, a.host), a.passenger, [18, 12, -15][choice]!, answers[choice]!)
  remember(g, a.passenger, sovereign(g, a.host), choice === 2 ? -10 : 10, 'Foreign audience')
  note(g, guest.name + ' met ' + speaker + ' · ' + answers[choice] + '.')
  recall(g, i)
}
export function voyageTurn(g: Galaxy) {
  for (const [i, f] of g.factions.entries()) {
    const a = f.airship
    if (!a || a.stage === 'Docked') continue
    if (a.passenger >= 0 && !adult(g, a.passenger)) {
      note(g, 'The court mourns ' + g.archive!.people[a.passenger]!.name + ' aboard ' + a.name + '.')
      a.passenger = -1
      recall(g, i)
      continue
    }
    if (a.stage !== 'Returning' && (g.factions[a.host]!.extinct || port(g, a.host) < 0)) {
      recall(g, i)
      continue
    }
    if (a.stage === 'Audience') continue
    const target = a.stage === 'Returning' ? a.home : port(g, a.host)
    const path = route(g, a.at, target)
    if (!path) {
      if (a.path.length) note(g, a.name + ' awaits an open lane.')
      a.path = []
      a.elapsed = 0
      continue
    }
    if (a.path[0] !== path[0]) a.elapsed = 0
    a.path = path
    if (a.path.length) {
      if (++a.elapsed < a.months) continue
      a.at = a.path.shift()!
      a.elapsed = 0
      note(g, a.name + ' reached ' + g.systems[a.at]!.name + '.')
    }
    if (a.path.length) continue
    if (a.stage === 'Returning') dock(g, a)
    else {
      a.stage = 'Audience'
      const { guest, speaker } = audience(g, i)
      note(g, speaker + ' receives ' + guest.name + '. A decision awaits in Diplomatic Audiences.')
    }
  }
}
