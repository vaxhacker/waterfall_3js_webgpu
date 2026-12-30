import { html, nothing, svg } from 'lit'
import { cost, settlePod } from '@4xsimulator/sdk/colonies'
import { shield } from '@4xsimulator/sdk/court-ui'
import { capital } from '@4xsimulator/sdk/domains'
import { settlementCost } from '@4xsimulator/sdk/economy'
import { limits } from '@4xsimulator/sdk/finance'
import { choose } from '@4xsimulator/sdk/leaders'
import { climates, owner, type Desk, type Galaxy, type Planet } from '@4xsimulator/sdk/model'
import { facilities, habitability, liveable } from '@4xsimulator/sdk/works'

export interface Frontier {
  count: number
  shape: 'compact' | 'outward'
  climate?: Planet['climate'] | undefined
  sealed: boolean
}

interface Landing {
  from: number
  system: number
  planet: number
  jumps: number
  preferred: boolean
  sealed: boolean
  fit: number
}

const counts = Array.from({ length: 12 }, (_, i) => String(i + 1))

function better(a: Landing, b: Landing, plan: Frontier) {
  if (a.preferred !== b.preferred) return a.preferred
  if (a.jumps !== b.jumps) return plan.shape === 'compact' ? a.jumps < b.jumps : a.jumps > b.jumps
  if (a.sealed !== b.sealed) return !a.sealed
  return a.fit > b.fit
}

export function previewFrontier(g: Galaxy, id: number, plan: Frontier) {
  const f = g.factions[id]
  const seat = capital(g, id)
  if (!Number.isInteger(id) || !f || f.extinct || !seat) throw Error('Choose a realm with a capital.')
  if (!Number.isInteger(plan.count) || plan.count < 1 || plan.count > counts.length)
    throw Error('Choose between 1 and 12 new colonies.')
  if (
    !['compact', 'outward'].includes(plan.shape) ||
    typeof plan.sealed !== 'boolean' ||
    (plan.climate !== undefined && !climates.includes(plan.climate))
  )
    throw Error('Choose a border shape, climate and habitat policy.')

  const links = g.systems.map((): number[] => [])
  for (const [a, b] of g.links) {
    links[a]!.push(b)
    links[b]!.push(a)
  }
  const held = g.systems.map(s => s.planets.some(p => p.owner === id))
  const sites: Landing[] = []
  const candidates = new Map<number, Landing | undefined>()
  let blockedByClimate = false
  // Survey each border system once. Only its route changes between landings.
  const candidate = (system: number, from: number, jumps: number) => {
    if (candidates.has(system)) {
      const cached = candidates.get(system)
      return cached && { ...cached, from, jumps }
    }
    const star = g.systems[system]!
    let pick: Landing | undefined
    if (owner(star) < 0) {
      for (const [planet, p] of star.planets.entries()) {
        const sealed = !liveable(p, f)
        if (p.owner !== -1 || (sealed && !plan.sealed)) continue
        const world = sealed ? { ...p, works: [...(p.works ?? []), { kind: 'Habitat', owner: id }] } : p
        const site = {
          from,
          system,
          planet,
          jumps,
          preferred: p.climate === plan.climate,
          sealed,
          fit: habitability(world, f, star),
        }
        if (!pick || better(site, pick, plan)) pick = site
      }
      if (!pick && !plan.sealed) blockedByClimate = true
    }
    candidates.set(system, pick)
    return pick
  }

  // Revisit the connected component after each landing. A new link to an
  // isolated estate can open another border or shorten the road to the seat.
  while (sites.length < plan.count) {
    const queue = [seat[0]]
    const hops = new Map([[seat[0], 0]])
    let best: Landing | undefined
    for (const from of queue) {
      const jumps = hops.get(from)! + 1
      for (const system of links[from]!) {
        if (hops.has(system)) continue
        hops.set(system, jumps)
        if (held[system]) {
          queue.push(system)
          continue
        }
        const site = candidate(system, from, jumps)
        if (site && (!best || better(site, best, plan))) best = site
      }
    }
    if (!best) break
    held[best.system] = true
    sites.push(best)
  }

  const pods = settlementCost(f)
  const habitat = cost('Habitat')
  const sealed = sites.filter(s => s.sealed).length
  const credits = sites.length * pods.credits + sealed * habitat.credits
  const ore = sites.length * pods.ore + sealed * habitat.ore
  const upkeep = sealed * facilities.find(item => item.kind === 'Habitat')!.cost
  const population = sites.reduce(
    (n, s) => n + Math.max(12, g.systems[s.system]!.planets[s.planet]!.population),
    0,
  )
  let issue = ''
  if (sites.length < plan.count) {
    issue = sites.length ? 'Choose fewer colonies.' : 'No reachable empty systems.'
    if (blockedByClimate) issue += ' Allow sealed habitats to open more routes.'
  } else if (Math.min(f.credits - credits, f.ore - ore) < -limits.balance) {
    issue = 'This plan exceeds the debt limit. Reduce the count or replenish reserves.'
  }
  return { seat, sites, population, credits, ore, upkeep, issue }
}

export function settleFrontier(g: Galaxy, id: number, plan: Frontier) {
  const proposal = previewFrontier(g, id, plan)
  if (proposal.issue) throw Error(proposal.issue)
  for (const s of proposal.sites) settlePod(g, s.system, s.planet, id, undefined, s.sealed)
  return proposal
}

function chart(g: Galaxy, id: number, { seat, sites }: ReturnType<typeof previewFrontier>) {
  const f = g.factions[id]!
  const held = g.systems.map(s => s.planets.some(p => p.owner === id))
  // Frame the capital, its estates and the proposed march in chart coordinates.
  const focus = [seat[0], ...sites.flatMap(s => [s.from, s.system])]
  const xs = focus.map(i => g.systems[i]!.x * g.columns)
  const ys = focus.map(i => g.systems[i]!.y * g.rows)
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2
  const scale = Math.min(
    55,
    310 / (Math.max(...xs) - Math.min(...xs) + 1),
    155 / (Math.max(...ys) - Math.min(...ys) + 1),
  )
  const visible = new Set<number>()
  const points = g.systems.map((s, i) => {
    const x = Math.round(180 + (s.x * g.columns - cx) * scale)
    const y = Math.round(100 + (s.y * g.rows - cy) * scale)
    if (x > -12 && x < 372 && y > -12 && y < 212) visible.add(i)
    return x + ',' + y
  })
  const road = (a: number, b: number) => 'M' + points[a] + 'L' + points[b]
  const lands = g.links
    .filter(([a, b]) => held[a] && held[b])
    .map(([a, b]) => road(a, b))
    .join('')
  const span = new Set(sites.map(s => s.system))
  const routes = sites.map(s => road(s.from, s.system)).join('')
  const border = g.links
    .filter(([a, b]) => (held[a] || span.has(a)) && (held[b] || span.has(b)))
    .map(([a, b]) => road(a, b))
    .join('')
  const home = g.systems[seat[0]]!
  return html`<svg viewBox="0 0 360 200" role="img" aria-label=${'Starpaths from ' + home.name + ' in landing order'}
      style="width:100%;display:block;overflow:hidden;border-radius:8px;background:radial-gradient(ellipse at 50% 48%,#172e4a,#040b19)">
    <g fill="none" stroke-linecap="round">
      <path d=${g.links.map(([a, b]) => road(a, b)).join('')} stroke="#557793" stroke-opacity=".5"/>
      <path d=${border} stroke=${f.color} stroke-width="19" stroke-opacity=".14"/>
      <path d=${lands} stroke=${f.color} stroke-width="3"/>
      <path d=${routes} stroke="#ffe0a2" stroke-width="2.5" stroke-dasharray="5 5"/>
    </g>
    ${Array.from(visible, i => {
      const star = g.systems[i]!
      const lord = held[i] ? f : g.factions[owner(star)]
      return svg`<g transform=${'translate(' + points[i] + ')'}>
        <title>${star.name} · ${lord?.name ?? 'Unclaimed'}</title>
        ${lord ? svg`<circle r="12" fill=${lord.color} opacity=".24"/>` : nothing}
        <circle r=${lord ? 5 : 2.4} fill=${lord?.color ?? '#9cb7d2'} stroke="#061223"/>
      </g>`
    })}
    <g transform=${'translate(' + points[seat[0]] + ') translate(-13,-15)'}>${shield(f, 26)}</g>
    ${sites.map(
      (s, i) => svg`<g transform=${'translate(' + points[s.system] + ')'}>
      <title>${g.systems[s.system]!.planets[s.planet]!.name}</title>
      <circle r="11" stroke=${f.color} stroke-width="2" fill="#fff1cd"/>
      <text text-anchor="middle" y="4.5" fill="#16243c" font-size="13" font-weight="bold">${i + 1}</text>
    </g>`,
    )}
  </svg>`
}

export function panel(d: Desk, realm: () => number): () => unknown {
  let plan: Frontier = { count: 2, shape: 'compact', sealed: false }
  const change = (patch: Partial<Frontier>) => {
    plan = { ...plan, ...patch }
    d.refresh()
  }
  return () => {
    const g = d.game
    const id = realm()
    const f = g.factions[id]!
    if (f.extinct || !capital(g, id)) return html`<p>This realm needs a capital to chart a frontier.</p>`
    const draft = plan
    const proposal = previewFrontier(g, id, draft)
    const { sites, seat, population, credits, ore, upkeep, issue } = proposal
    const home = g.systems[seat[0]]!
    const matches = sites.filter(s => s.preferred).length
    const colonies = draft.count === 1 ? '1 colony' : draft.count + ' colonies'
    const apply = () =>
      d.edit(
        next => {
          if (d.game !== g || realm() !== id || draft !== plan)
            throw Error('The frontier has changed. Review the new route.')
          settleFrontier(next, id, draft)
        },
        f.name + ' founded ' + colonies,
      )
    return html`<div class="grid">
      ${choose('New colonies', counts, draft.count - 1, i => change({ count: i + 1 }))}
      ${choose('Border shape', ['Compact', 'Outward'], Number(draft.shape === 'outward'), i => change({ shape: i ? 'outward' : 'compact' }))}
      ${choose('Favor climate', ['Any', ...climates], draft.climate ? climates.indexOf(draft.climate) + 1 : 0, i => change({ climate: climates[i - 1] }))}
      ${choose('Sealed habitats', ['Exclude', 'Allow'], Number(draft.sealed), i => change({ sealed: !!i }))}
    </div>
    <div class="card">
      <h3>${home.planets[seat[1]]!.name} · ${home.name}</h3>
      ${chart(g, id, proposal)}
      <small>Start at the shield and settle one world per empty system in numbered order. ${draft.shape === 'compact' ? 'Favor fewer jumps from the capital.' : 'Favor the farthest reachable border.'}</small>
      ${draft.climate ? html`<small>${draft.climate} worlds take priority · ${matches} of ${sites.length} landings</small>` : nothing}
      ${sites.map((s, i) => {
        const p = g.systems[s.system]!.planets[s.planet]!
        return html`<small><strong>${i + 1}.</strong> ${g.systems[s.from]!.name} → <b>${p.name}</b> · ${p.climate} · ${s.fit}% habitable${s.sealed ? ' · Sealed' : ''}</small>`
      })}
    </div>
    <div class="card" aria-live="polite">
      <h3>${sites.length} of ${draft.count} planned · +${population} residents</h3>
      <div class="grid">
        <div><small>Cost · ${credits} credits</small><div class="mono">${f.credits} → ${f.credits - credits}</div></div>
        <div><small>Cost · ${ore} ore</small><div class="mono">${f.ore} → ${f.ore - ore}</div></div>
      </div>
      ${upkeep ? html`<small>Habitat upkeep · ${upkeep} credits per month</small>` : nothing}
      ${issue ? html`<small class="danger">${issue}</small>` : f.credits < credits || f.ore < ore ? html`<small class="danger">Settlement leaves the realm in debt.</small>` : nothing}
      <button class="primary" ?disabled=${!!issue} @click=${apply}>Found ${colonies}</button>
    </div>`
  }
}
