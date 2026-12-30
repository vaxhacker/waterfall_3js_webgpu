import { superior } from '@4xsimulator/sdk/fealty'
import { lordship, bonus } from '@4xsimulator/sdk/domains'
import { tradition } from '@4xsimulator/sdk/culture'
import { note, type Galaxy } from '@4xsimulator/sdk/model'
import { landmarks } from '@4xsimulator/sdk/works'
import { adult } from '@4xsimulator/sdk/lineage'
import { defence, siteOf, vessel, commander } from '@4xsimulator/sdk/fleet'

export const stances = ['Fortify', 'Advance', 'Storm'] as const
export function levy(g: Galaxy, at: number, j: number) {
  const p = g.systems[at]!.planets[j]!,
    a = g.archive
  const t =
    a?.titles.find(t => t.realm === p.owner && t.seat === at && t.world === j) ??
    lordship(g, at, p.owner) ??
    a?.titles.find(t => t.realm === p.owner && t.seat < 0)
  const ruler = a?.people[t?.holder ?? -1]
  const remaining = Math.max(0, (p.levied ?? -12) + 12 - g.turn)
  const potential =
    Math.max(3, Math.ceil(p.population / 4) + p.level * 3) +
    (p.owner >= 0 ? bonus(g.factions[p.owner]!, 2) + 4 * tradition(g.factions[p.owner]!, 7) : 0)
  const oath = t && superior(g, t)?.holder !== t.holder ? t.oath : undefined
  const force = oath ? Math.ceil((potential * oath.levy) / 100) : potential
  const issue =
    oath && oath.loyalty < 25
      ? 'Lord refuses service'
      : !force
        ? 'No levies owed'
        : p.owner < 0
          ? 'No colony'
          : !t || !ruler
            ? 'Title vacant'
            : !adult(g, t.holder)
              ? 'Ruler under regency'
              : ruler.ill || ruler.health < 35
                ? 'Ruler unfit to muster'
                : remaining
                  ? 'Next levy in ' + remaining + ' months'
                  : ''
  return { t, ruler, force, issue }
}
export function muster(g: Galaxy, at: number, j: number) {
  const p = g.systems[at]!.planets[j]!,
    { ruler, force, issue } = levy(g, at, j)
  if (issue) throw Error(issue)
  if (p.troops[p.owner]! + force > 1e6) throw Error('Garrison full.')
  p.troops[p.owner]! += force
  p.levied = g.turn
  note(g, ruler!.name + ' raised ' + force + ' soldiers at ' + p.name + ' for House ' + ruler!.house + '.')
}
export function moveTo(g: Galaxy, id: number, at: number, site: number) {
  const f = vessel(g, id)
  if (
    f.at !== at ||
    !Number.isInteger(site) ||
    site < -landmarks.length ||
    site >= g.systems[at]!.planets.length
  )
    throw Error('Choose a site in this system.')
  if (f.science && !commander(g, f)) throw Error('A scientist is required.')
  f.site = site
  delete f.passage
  f.path = []
  if (f.science) f.explore = false
  note(g, f.name + ' moved to ' + (g.systems[at]!.planets[site]?.name ?? landmarks[-site - 1]!.name))
}
export function embark(g: Galaxy, id: number, at: number, slot: number, n: number, stance = 1) {
  const f = vessel(g, id),
    p = g.systems[at]!.planets[slot]!,
    i = f.owner
  if (f.at !== at || siteOf(g, f) !== slot || f.science || f.mining)
    throw Error('Move a military fleet to this world first.')
  if (!Number.isInteger(n) || !n || n > p.troops[i]! || p.troops[i]! - n > 1e6 || -n > (f.marines ?? 0))
    throw Error('Choose available soldiers.')
  const enemy = p.owner >= 0 && p.owner !== i
  if (n < 0 && enemy && g.treaties[i]![p.owner] !== 'War')
    throw Error('Declare war in Diplomacy before landing on foreign territory.')
  if (n < 0 && enemy && p.siege && p.siege.attacker !== i) throw Error('Another army is landing.')
  if (
    n < 0 &&
    enemy &&
    g.fleets.some(
      v =>
        v.at === at && siteOf(g, v) === slot && !v.science && !v.mining && g.treaties[i]![v.owner] === 'War',
    )
  )
    throw Error('Break the orbital blockade first.')
  f.marines = (f.marines ?? 0) + n
  p.troops[i]! -= n
  if (n > 0 && p.owner === i) {
    const house = levy(g, at, slot).ruler?.house
    if (house) f.banner = house
  }
  if (n < 0 && enemy) p.siege ??= { attacker: i, stance, progress: 0, round: 0 }
  if (p.siege?.attacker === i && !p.troops[i]) delete p.siege
  note(g, f.name + (n > 0 ? ' embarked ' : ' landed ') + Math.abs(n) + ' troops at ' + p.name)
}
export function siegeTurn(g: Galaxy) {
  for (const [at, s] of g.systems.entries())
    for (const [j, p] of s.planets.entries()) {
      const b = p.siege
      if (!b) continue
      const i = b.attacker,
        owner = p.owner
      if (owner < 0 || g.treaties[i]![owner] !== 'War' || !p.troops[i]) {
        delete p.siege
        note(g, 'Landing ended at ' + p.name)
        continue
      }
      const force = p.troops[i]!,
        guard = defence(p, s),
        defenders = p.troops[owner]!
      const general = g.fleets
        .filter(f => f.owner === i && f.at === at && !f.science && !f.mining && siteOf(g, f) === j)
        .reduce((n, f) => Math.max(n, commander(g, f)?.skill ?? 0), 0)
      const pressure = (force * (100 + 5 * general)) / (100 * (guard + defenders))
      const loss = Math.min(force, Math.ceil((guard + defenders) * [0.04, 0.1, 0.2][b.stance]!))
      const enemyLoss = Math.min(defenders, Math.ceil(force * [0.04, 0.14, 0.22][b.stance]!))
      p.troops[i]! -= loss
      p.troops[owner]! -= enemyLoss
      b.round++
      b.progress += Math.min(55, Math.floor([6, 23, 40][b.stance]! * pressure))
      note(
        g,
        p.name +
          ' · ' +
          stances[b.stance] +
          ' · ' +
          Math.min(100, b.progress) +
          '% secured · ' +
          loss +
          ' attackers and ' +
          enemyLoss +
          ' defenders lost',
      )
      if (!p.troops[i]) {
        note(g, p.name + ' repelled the landing.')
        delete p.siege
      } else if (b.progress >= 100) {
        p.troops[owner] = 0
        p.owner = i
        delete p.siege
        note(g, g.factions[i]!.name + ' seized the citadel of ' + p.name)
      }
    }
}
