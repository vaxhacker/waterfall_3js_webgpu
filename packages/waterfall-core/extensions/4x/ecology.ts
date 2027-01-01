import { html, nothing } from 'lit'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { token } from '@4xsimulator/sdk/board'
import { codex } from '@4xsimulator/sdk/culture'
import { capital } from '@4xsimulator/sdk/domains'
import { growth, housing } from '@4xsimulator/sdk/economy'
import { signed } from '@4xsimulator/sdk/finance-ui'
import { choose, portrait } from '@4xsimulator/sdk/leaders'
import { climates, type Desk, type Faction, type Galaxy, type Planet } from '@4xsimulator/sdk/model'
import { deposits, goods, resources, supplyPlans, type Deposits } from '@4xsimulator/sdk/society'
import { climateStatus, habitability, liveable } from '@4xsimulator/sdk/works'

interface Proposal {
  key: string
  climate: Planet['climate']
  native: number
  grades: Deposits | undefined
}

function shape(p: Planet, f: Faction, plan: Proposal) {
  if (p.climate !== plan.climate) delete p.surface
  p.climate = plan.climate
  if (plan.grades) p.resources = { ...plan.grades }
  else delete p.resources
  const c = codex(f)
  if (c.climate !== plan.native) f.codex = { ...c, climate: plan.native }
}

// A harvest can feed other worlds, and a change of affinity can move migrants.
// Recalculate shared supplies before comparing the two population projections.
function outlook(g: Galaxy, p: Planet) {
  const f = g.factions[p.owner]!
  const plan = supplyPlans(g)[p.owner]!
  const local = plan.colonies.find(c => c.p === p)!
  return {
    fit: local.comfort,
    made: local.work.made,
    supplied: plan.report.supplied,
    growth: growth(p, f, local),
    total: plan.colonies.reduce((sum, c) => sum + growth(c.p, f, c), 0),
  }
}

function comparison(label: string, before: number, after: number, format = signed) {
  return html`<div><small>${label}</small>
    <div class="mono">${format(before)} → <strong class=${after < before ? 'danger' : ''}>${format(after)}</strong></div>
  </div>`
}

const percent = (n: number) => n + '%'

export function panel(d: Desk, realm: () => number): () => unknown {
  let selection: string | undefined
  let draft: Proposal | undefined
  return () => {
    const g = d.game,
      id = realm(),
      f = g.factions[id]!,
      seat = capital(g, id)
    if (!seat || f.extinct) return html`<p>${f.name} has no active colony to reshape.</p>`
    const worlds = g.systems.flatMap((s, i) =>
      s.planets.flatMap((p, j) => {
        if (p.owner !== id) return []
        const home = i === seat[0] && j === seat[1]
        const key = JSON.stringify([g.seed, id, i, j, s.name, p.name])
        return [{ i, j, s, p, key, home, label: (home ? 'Capital · ' : '') + p.name + ' · ' + s.name }]
      }),
    )
    const chosen = worlds.find(w => w.key === selection) ?? worlds.find(w => w.home)!
    const { i, j, s, p } = chosen
    const c = codex(f)
    const key = JSON.stringify([chosen.key, c.climate, p.climate, p.richness, p.resources])
    const plan: Proposal =
      draft?.key === key ? draft : { key, climate: p.climate, native: c.climate, grades: p.resources }
    const update = (patch: Partial<Proposal>) => {
      selection = chosen.key
      draft = { ...plan, ...patch }
      d.refresh()
    }
    const reset = () => {
      draft = undefined
      d.refresh()
    }

    const world = { ...p },
      species = { ...f }
    shape(world, species, plan)
    const grades = deposits(world)
    const adapted = c.climate !== plan.native
    const reshaped =
      p.climate !== plan.climate ||
      resources.some(resource => p.resources?.[resource] !== plan.grades?.[resource])
    const changed = reshaped || adapted
    const atRisk = adapted
      ? worlds.filter(w => w !== chosen && liveable(w.p, f) && !liveable(w.p, species))
      : []
    const before = outlook(g, p)
    let after = before
    if (changed) {
      const systems = g.systems.slice(),
        planets = s.planets.slice(),
        factions = g.factions.slice()
      planets[j] = world
      systems[i] = { ...s, planets }
      factions[id] = species
      after = outlook({ ...g, factions, systems }, world)
    }
    const apply = () => {
      if (!changed) return
      const saved = d.edit(
        next => {
          const target = next.systems[i]?.planets[j]
          if (target?.owner !== id || target.name !== p.name) throw Error('Choose an owned world again.')
          shape(target, next.factions[id]!, plan)
        },
        [reshaped && 'Reshaped ' + p.name, adapted && 'Adapted ' + f.species].filter(Boolean).join(' · '),
      )
      if (saved) reset()
    }

    return html`
      ${choose(
        'World',
        worlds.map(w => w.label),
        worlds.indexOf(chosen),
        n => {
          selection = worlds[n]!.key
          reset()
        },
      )}
      <div class="portrait-picker">
        ${portrait({ role: 'Governor', portrait: c.portrait }, f.color, 48)}
        ${choose('Native climate · ' + f.species, climates, plan.native, native => update({ native }))}
      </div>
      <small>Native climate affects the whole realm. Terrain changes only on ${p.name}.</small>

      <h3>World climate · habitability</h3>
      ${p.surface && p.climate !== plan.climate ? html`<small>Changing climate class resets the custom atmosphere and oceans.</small>` : nothing}
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(76px,1fr));gap:5px">
        ${climates.map(climate => {
          const candidate = { ...world, climate }
          const status = climateStatus(candidate, species, s)
          return html`<button style="display:grid;grid-template-columns:auto auto;justify-content:center;align-items:center;padding:4px 2px;gap:0 3px;min-width:0"
            aria-label=${climate} aria-description=${status} title=${status}
            aria-pressed=${plan.climate === climate} @click=${() => update({ climate })}>
            ${token(candidate, j, 28)}
            <small class=${liveable(candidate, species) ? '' : 'danger'}>${percent(habitability(candidate, species, s))}</small>
            <span style="grid-column:1/-1">${climate}</span>
          </button>`
        })}
      </div>

      <div class="card">
        <div class="row">
          <h3>Deposits · 0–5</h3>
          <button ?disabled=${!plan.grades} @click=${() => update({ grades: undefined })}>Use climate grades</button>
        </div>
        <small>${plan.grades ? 'Custom grades stay fixed across climates.' : 'Grades follow the climate and ore richness.'}</small>
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(103px,1fr))">${resources.map(
          (resource, k) => {
            const good = goods[k]!
            return html`<div>
            ${numberField(
              resource === 'Soil' ? 'Soil fertility' : resource,
              grades[resource],
              0,
              5,
              'Deposit grade from 0 to 5',
              n => update({ grades: { ...grades, [resource]: n } }),
              true,
            )}
            <small>${good} / mo · ${before.made[good]} → ${after.made[good]}</small>
          </div>`
          },
        )}</div>
      </div>

      <div class="card" aria-live="polite">
        <h3>${p.climate} → ${world.climate}</h3>
        <small>${p.population} residents · ${housing(p, f)} housing</small>
        <div class="grid">
          ${comparison('Habitability', before.fit, after.fit, percent)}
          ${comparison('Growth / mo', before.growth, after.growth)}
          ${comparison('Realm supplied', before.supplied, after.supplied, percent)}
          ${comparison('Realm growth / mo', before.total, after.total)}
        </div>
        ${!liveable(world, species) ? html`<p class="danger">This climate needs a habitat for population growth.</p>` : nothing}
        ${adapted ? html`<p>${f.species} across the realm · ${climates[c.climate]} → ${climates[plan.native]}</p>` : nothing}
        ${
          atRisk.length
            ? html`<p class="danger">Other colonies that would need habitats · ${atRisk
                .slice(0, 3)
                .map(w => w.p.name)
                .join(', ')}${atRisk.length > 3 ? ' and ' + (atRisk.length - 3) + ' more' : ''}</p>`
            : nothing
        }
      </div>
      <div class="row">
        <button ?disabled=${!changed} @click=${reset}>Discard</button>
        <button class="primary" ?disabled=${!changed} @click=${apply}>Apply ecology</button>
      </div>
    `
  }
}
