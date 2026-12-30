import { date, research, type Galaxy, type Planet } from '@4xsimulator/sdk/model'
import { contests } from '@4xsimulator/sdk/voyages'

type Check = (next: Galaxy) => string | undefined
interface Condition {
  label: string
  read(g: Galaxy, id: number): string
  arm(g: Galaxy, id: number, threshold: number): Check
}

function population(g: Galaxy, id: number) {
  let total = 0
  for (const s of g.systems) for (const p of s.planets) if (p.owner === id) total += p.population
  return total
}

// The clock advances in place. Keep just the previous value at each fixed planet
// address so simultaneous gains and losses cannot cancel each other out.
function planetChange(
  g: Galaxy,
  measure: (p: Planet) => number,
  describe: (p: Planet, before: number) => string | undefined,
): Check {
  const baseline = g.systems.map(s => s.planets.map(measure))
  return next => {
    for (const [i, s] of next.systems.entries())
      for (const [j, p] of s.planets.entries()) {
        const before = baseline[i]![j]!
        const current = measure(p)
        if (current === before) continue
        baseline[i]![j] = current
        const reason = describe(p, before)
        if (reason) return reason
      }
  }
}

function conflict(begins: boolean): Condition {
  return {
    label: begins ? 'War begins' : 'War ends',
    read(g, id) {
      const count = g.treaties[id]!.filter(state => state === 'War').length
      return count === 1 ? '1 active war' : count + ' active wars'
    },
    arm(g, id) {
      // Track each opponent through intervening truces and renewed wars.
      const enemies = g.treaties[id]!.map(state => state === 'War')
      return next => {
        for (const [other, state] of next.treaties[id]!.entries()) {
          const hostile = state === 'War'
          if (enemies[other] === hostile) continue
          enemies[other] = hostile
          if (hostile === begins)
            return (begins ? 'War began with ' : 'War ended with ') + next.factions[other]!.name
        }
      }
    },
  }
}

function crown(g: Galaxy, id: number) {
  return g.archive?.titles.find(t => t.realm === id && t.seat < 0)
}

function ruler(g: Galaxy, id: number) {
  const office = crown(g, id)
  if (!office) return 'No ruler recorded'
  return office.name + ' · ' + (g.archive?.people[office.holder]?.name ?? 'Vacant')
}

const conditions: readonly Condition[] = [
  {
    label: 'No condition',
    read: () => 'No early stop',
    arm: () => () => undefined,
  },
  {
    label: 'Treasury below',
    read: (g, id) => g.factions[id]!.credits + ' credits',
    arm: (_, id, threshold) => next => {
      const credits = next.factions[id]!.credits
      if (credits < threshold) return credits + ' credits · below ' + threshold
    },
  },
  {
    label: 'Population reaches',
    read: (g, id) => 'Population ' + population(g, id),
    arm: (_, id, threshold) => next => {
      const count = population(next, id)
      if (count >= threshold) return 'Population reached ' + count
    },
  },
  conflict(true),
  {
    label: 'Colony gained or lost',
    read(g, id) {
      let count = 0
      for (const s of g.systems) for (const p of s.planets) if (p.owner === id) count++
      return count === 1 ? '1 colony' : count + ' colonies'
    },
    arm: (g, id) =>
      planetChange(
        g,
        p => p.owner,
        (p, before) => {
          if (p.owner === id) return 'Gained ' + p.name
          if (before === id) return 'Lost ' + p.name
        },
      ),
  },
  {
    label: 'Research completed',
    read: (g, id) => research.map(key => key + ' ' + g.factions[id]!.tech[key]).join(' · '),
    arm(g, id) {
      const before = { ...g.factions[id]!.tech }
      return next => {
        const tech = next.factions[id]!.tech
        const key = research.find(k => tech[k] > before[k])
        if (key) return 'Completed ' + key + ' ' + tech[key]
      }
    },
  },
  {
    label: 'Ruler succession',
    read: ruler,
    arm(g, id) {
      // An older save can initialize its first reign on the first advance.
      const reigns = crown(g, id)?.reigns.length ?? 1
      return next => {
        const office = crown(next, id)
        if (office && office.reigns.length > reigns) return ruler(next, id)
      }
    },
  },
  {
    label: 'Tournament result',
    read(g, id) {
      const last = g.factions[id]!.games?.[0]
      return last ? 'Last tournament · ' + last.venue + ' · ' + date(last.turn) : 'No tournaments yet'
    },
    arm(g, id) {
      const turn = g.turn
      return next => {
        const result = next.factions[id]!.games?.[0]
        if (!result || result.turn <= turn) return
        const winner = next.archive!.people[result.standings[0]!.person]!
        return contests[result.contest] + ' at ' + result.venue + ' · ' + winner.name + ' won'
      }
    },
  },
  {
    label: 'Building completed',
    read(g, id) {
      let count = 0
      for (const s of g.systems)
        for (const p of s.planets)
          if (p.owner === id)
            for (const task of p.construction ?? []) if (!task.kind.startsWith('Clear ')) count++
      return count === 1 ? '1 building queued' : count + ' buildings queued'
    },
    // A completion appends an installation. Conquest can transfer existing
    // installations, and clearing terrain can shorten a queue without building.
    arm: (g, id) =>
      planetChange(
        g,
        p => p.works?.length ?? 0,
        (p, before) => {
          const installed = p.works?.find((work, index) => index >= before && work.owner === id)
          if (installed) return installed.kind + ' completed at ' + p.name
        },
      ),
  },
  conflict(false),
]

export const signals: readonly string[] = conditions.map(c => c.label)

export function observed(g: Galaxy, id: number, signal: number): string {
  return conditions[signal]!.read(g, id)
}

/** Arm once per run, then check each successive month until the first match. */
export function watch(g: Galaxy, id: number, signal: number, threshold: number): Check {
  return conditions[signal]!.arm(g, id, threshold)
}
