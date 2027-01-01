import { html } from 'lit'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { capital } from '@4xsimulator/sdk/domains'
import { growth, housing, setPopulation } from '@4xsimulator/sdk/economy'
import { signed, track } from '@4xsimulator/sdk/finance-ui'
import { choose } from '@4xsimulator/sdk/leaders'
import type { Desk } from '@4xsimulator/sdk/model'
import { supplyPlans } from '@4xsimulator/sdk/society'

const limit = 1000
const patterns = ['As settled', 'By housing', 'Even', 'Capital ×3']

/** Fill worlds that would exceed the editor limit first, then assign the remaining
 * residents by largest remainder. Equal fractions follow the original chart order. */
export function allocatePopulation(total: number, weights: readonly number[]): number[] {
  const result = weights.map(() => 0)
  const shares = weights.map((weight, i) => ({
    i,
    weight: Number.isFinite(weight) ? Math.max(0, Math.round(weight)) : 0,
  }))
  let left = Math.max(0, Math.min(limit * shares.length, Math.round(total) || 0))
  let mass = shares.reduce((n, row) => n + row.weight, 0)
  shares.sort((a, b) => b.weight - a.weight)
  for (const { i, weight } of shares) {
    if (!mass || left * weight < limit * mass) break
    result[i] = limit
    left -= limit
    mass -= weight
  }
  if (!left) return result
  const remaining = left
  // An empty realm or a full core leaves only zero-weight worlds. Split those evenly.
  const open = shares.filter(({ i }) => result[i] !== limit)
  const divisor = mass || open.length
  const order = open
    .map(({ i, weight }) => {
      const amount = remaining * (mass ? weight : 1)
      result[i] = Math.floor(amount / divisor)
      left -= result[i]!
      return { i, fraction: amount % divisor }
    })
    .sort((a, b) => b.fraction - a.fraction || a.i - b.i)
  for (const { i } of order.slice(0, left)) result[i] = result[i]! + 1
  return result
}

export function panel(d: Desk, realm: () => number): () => unknown {
  let pattern = 0
  let selected = ''
  let draft: { scope: string; total: number } | undefined
  return () => {
    const g = d.game
    const id = realm()
    const f = g.factions[id]!
    const seat = capital(g, id)
    const key = g.seed + '/' + id
    const worlds = g.systems.flatMap((s, system) =>
      s.planets.flatMap((p, planet) =>
        p.owner === id
          ? [
              {
                p,
                system,
                planet,
                key: key + '/' + system + '/' + planet,
                capital: seat?.[0] === system && seat[1] === planet,
                homes: housing(p, f),
              },
            ]
          : [],
      ),
    )
    if (!worlds.length) return html`<p>This realm has no colonies to populate.</p>`
    const index = worlds.findIndex(w => w.key === selected)
    const single = worlds[index]
    const scope = single?.key ?? key
    const targets = single ? [single] : worlds
    const current = targets.reduce((n, w) => n + w.p.population, 0)
    const max = targets.length * limit
    const total = draft?.scope === scope ? Math.min(max, draft.total) : current
    const amounts = allocatePopulation(
      total,
      targets.map(w => {
        if (pattern === 0) return w.p.population
        if (pattern === 1) return w.homes
        return pattern === 3 && w.capital ? 3 : 1
      }),
    )
    const proposed = new Map(targets.map((w, i) => [w.p, amounts[i]!]))
    const changed = targets.filter(w => proposed.get(w.p) !== w.p.population)

    // Plan each world's growth and migration against the same proposed population.
    const systems = changed.length
      ? g.systems.map(s => ({
          ...s,
          planets: s.planets.map(p => (proposed.has(p) ? { ...p, population: proposed.get(p)! } : p)),
        }))
      : g.systems
    const plan = supplyPlans({ ...g, systems })[id]!
    const rows = plan.colonies.map(c => ({
      c,
      p: g.systems[c.system]!.planets[c.planet]!,
      homes: housing(c.p, f),
      delta: growth(c.p, f, c),
    }))
    const before = worlds.reduce((n, w) => n + w.p.population, 0)
    const after = before - current + total
    const crowded = rows.filter(row => row.c.p.population > row.homes).length
    const change = rows.reduce((n, row) => n + row.delta, 0)

    function setTotal(n: number) {
      draft = { scope, total: n }
      d.refresh()
    }
    function apply() {
      if (!changed.length) return
      if (d.game !== g || realm() !== id) return d.refresh()
      if (
        d.edit(next => {
          for (const w of changed) setPopulation(next, w.system, w.planet, proposed.get(w.p)!)
        }, 'Set population · ' + f.name)
      ) {
        pattern = 0
        draft = undefined
        d.refresh()
      }
    }

    return html`<div class="card finance">
      ${
        worlds.length > 1
          ? choose(
              'Apply to',
              ['All colonies', ...worlds.map(w => w.p.name + ' · ' + g.systems[w.system]!.name)],
              index + 1,
              i => {
                selected = worlds[i - 1]?.key ?? ''
                draft = undefined
                d.refresh()
              },
            )
          : html`<p>${worlds[0]!.p.name} is the realm’s only colony. It receives the full total.</p>`
      }
      <div class=${targets.length > 1 ? 'grid' : 'stack'}>
        ${numberField(
          single ? 'Colony population' : 'Realm population',
          total,
          0,
          max,
          'Up to 1,000 residents per colony',
          setTotal,
          true,
        )}
        ${
          targets.length > 1
            ? choose('Distribution', patterns, pattern, i => {
                pattern = i
                d.refresh()
              })
            : null
        }
      </div>
      <div class="row">
        <button aria-pressed=${draft?.scope !== scope} @click=${() => {
          draft = undefined
          d.refresh()
        }}>Keep total · ${current}</button>
        <button @click=${() => {
          if (targets.length > 1) pattern = 1
          setTotal(targets.reduce((n, w) => n + Math.min(limit, w.homes), 0))
        }}>Fill homes</button>
      </div>
      <div class="ticker"><h3>${changed.length ? 'Realm preview' : 'Realm census'}</h3>
        <strong>${before === after ? after : before + ' → ' + after} pops</strong></div>
      <p><span class=${crowded ? 'danger' : ''}>${crowded} of ${worlds.length} crowded</span> · ${plan.report.idle} idle</p>
      <small>Next month · ${signed(change)} pops${worlds.length > 1 ? ' · ' + plan.report.migrants + ' moving between worlds' : ''}</small>
      <button class="primary" ?disabled=${!changed.length} @click=${apply}>
        ${changed.length ? 'Apply to ' + changed.length + (changed.length === 1 ? ' colony' : ' colonies') : 'Population unchanged'}
      </button>
    </div>
    <div class="card finance">
      <h3>Residents and housing</h3>
      ${rows.map(({ c, p, homes, delta }) => {
        if (!proposed.has(p)) return null
        const n = c.p.population
        const over = n - homes
        return html`<div class="stack">
          <div class="ticker"><b>${p.name}${seat?.[0] === c.system && seat[1] === c.planet ? ' · Capital' : ''}</b>
            <strong>${p.population === n ? n : p.population + ' → ' + n}</strong></div>
          <div class=${over > 0 ? 'loss' : 'gain'}>${track(Math.min(n, homes), homes)}</div>
          <small>${homes} homes · <span class=${over > 0 ? 'danger' : ''}>${over > 0 ? over + ' over capacity' : over === 0 ? 'Full' : -over + ' free'}</span>
            · ${signed(delta)}/mo${c.migration ? ' including ' + signed(c.migration) + ' migration' : ''}</small>
        </div>`
      })}
    </div>`
  }
}
