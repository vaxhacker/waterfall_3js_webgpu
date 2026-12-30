import { html, nothing } from 'lit'
import { cost, enqueue, geology, spots } from '@4xsimulator/sdk/colonies'
import { spell, tradition } from '@4xsimulator/sdk/culture'
import { limits } from '@4xsimulator/sdk/finance'
import { choose } from '@4xsimulator/sdk/leaders'
import { date, type Desk, type Galaxy, type Planet } from '@4xsimulator/sdk/model'
import { facilities } from '@4xsimulator/sdk/works'

const seals = {
  Market: 'M5 13 9 6H23L27 13Q24 19 21 13Q16 19 11 13Q8 19 5 13ZM8 16V26H24V16M8 21H24M13 6 11 13M19 6 21 13',
  Mine: 'M3 24 11 8 15 12 20 5 29 24ZM11 24V19A5 5 0 0 1 21 19V24M9 26H23M16 14V24',
  Laboratory:
    'M6 15A10 10 0 1 0 26 15A10 10 0 1 0 6 15M6 21C-2 11 20 7 26 9C34 19 12 23 6 21ZM21 3 11 27M8 27H23M14 15H18M16 13V17',
  Fortress: 'M5 7H9V11H13V7H19V11H23V7H27V14L24 17 26 26H6L8 17 5 14ZM8 17H24M13 26V22Q16 17 19 22V26',
  Habitat: 'M4 22C4 1 28 1 28 22ZM10 22C10 1 22 1 22 22M6 15H26M16 6V3M3 26H29',
  'Clear land': 'M3 24H29M6 20 9 14 15 11 18 15 15 20ZM18 15 26 7M22 4Q28 5 29 12M21 20H25',
}
type Project = keyof typeof seals
export const projects = Object.keys(seals) as Project[]
type World = readonly [number, number]
interface Job {
  kind: string
  label: string
  finish: number
}

function estates(g: Galaxy, id: number) {
  return g.systems.flatMap((s, i) => s.planets.flatMap((p, j) => (p.owner === id ? [{ p, i, j }] : [])))
}

function survey(p: Planet, order: readonly Project[], speed: number) {
  const queue = p.construction ?? []
  const works = p.works ?? []
  const capacity = spots(p)
  const occupied =
    works.filter(w => w.kind !== 'Habitat').length +
    queue.filter(w => w.kind !== 'Habitat' && !w.kind.startsWith('Clear ')).length
  let free = Math.max(0, capacity - occupied)
  const blocks = geology(p).cells.filter(c => c.blocked)
  const clearing = queue.some(w => w.kind.startsWith('Clear '))
  const skipped: string[] = []
  const jobs: Job[] = []
  // A crew finishes at most one job per month. Spare progress never carries over.
  let finish = 0
  const waiting = queue.map(({ kind, remaining }) => {
    finish += Math.ceil(remaining / speed)
    const terrain = blocks.find(c => kind === 'Clear ' + c.index)
    return { kind, label: terrain ? 'Clear ' + terrain.name : kind, finish }
  })
  let shortfall = 0
  for (const project of order) {
    let kind: string = project
    let label: string = project
    if (project === 'Clear land') {
      // The lower-numbered sector always costs less. Only completed clearance opens a site.
      const cell = blocks[0]
      if (clearing || !cell) {
        skipped.push(clearing ? 'Clearance queued' : 'Land already clear')
        continue
      }
      kind = 'Clear ' + cell.index
      label = 'Clear ' + cell.name
    } else if (works.some(w => w.kind === project)) {
      skipped.push(project + ' built')
      continue
    } else if (queue.some(w => w.kind === project)) {
      skipped.push(project + ' queued')
      continue
    } else if (project !== 'Habitat') {
      if (!free) {
        shortfall++
        skipped.push(project + ' needs a site')
        continue
      }
      free--
    }
    finish += Math.ceil(cost(kind).months / speed)
    jobs.push({ kind, label, finish })
  }
  const reserved = Math.max(0, capacity - occupied) - free
  const canClear = shortfall > 0 && !clearing && blocks.length > 0 && !order.includes('Clear land')
  return { jobs, waiting, skipped, capacity, occupied, reserved, shortfall, canClear, blocks: blocks.length }
}

export function previewWorks(g: Galaxy, id: number, order: readonly Project[], target?: World) {
  const f = g.factions[id]
  if (!Number.isInteger(id) || !f || f.extinct) throw Error('Choose a living realm.')
  if (order.some(kind => !Object.hasOwn(seals, kind)) || new Set(order).size !== order.length)
    throw Error('Choose each project at most once.')
  const speed = 1 + spell(f, 10) + tradition(f, 10)
  const worlds = estates(g, id)
  const sites = worlds
    .filter(({ i, j }) => target === undefined || (i === target[0] && j === target[1]))
    .map(({ p, i, j }) => ({ name: p.name, i, j, ...survey(p, order, speed) }))
  let credits = 0,
    ore = 0,
    upkeep = 0,
    revenue = 0,
    minerals = 0,
    science = 0,
    defence = 0,
    housing = 0,
    habitats = 0,
    jobs = 0,
    finish = 0,
    shortfall = 0
  for (const site of sites) {
    shortfall += site.shortfall
    for (const job of site.jobs) {
      const price = cost(job.kind)
      credits += price.credits
      ore += price.ore
      jobs++
      finish = Math.max(finish, job.finish)
      const item = facilities.find(v => v.kind === job.kind)
      if (item) {
        revenue += item.credits
        minerals += item.ore
        science += item.science
        defence += item.defence
        upkeep += item.cost
        if (item.kind === 'Habitat') habitats++
      } else housing += 10
    }
  }
  let issue = ''
  if (!sites.length) issue = 'Choose a world held by this realm.'
  else if (!order.length) issue = 'Select a project to begin.'
  else if (!jobs)
    issue = shortfall ? 'No new work fits. Check the site list below.' : 'No new work needed for this order.'
  else if (Math.min(f.credits - credits, f.ore - ore) < -limits.balance)
    issue = 'This exceeds the debt limit. Reduce the order or replenish reserves.'
  return {
    worlds: worlds.map(({ i, j, p }) => ({ i, j, name: p.name })),
    sites,
    jobs,
    finish,
    credits,
    ore,
    upkeep,
    revenue,
    minerals,
    science,
    defence,
    housing,
    habitats,
    shortfall,
    issue,
  }
}

export function queueWorks(g: Galaxy, id: number, order: readonly Project[], target?: World) {
  const plan = previewWorks(g, id, order, target)
  if (plan.issue) throw Error(plan.issue)
  for (const site of plan.sites) for (const job of site.jobs) enqueue(g, site.i, site.j, job.kind)
}

function seal(project: Project, active: boolean) {
  return html`<svg width="33" height="36" viewBox="0 0 32 36" aria-hidden="true" style="flex:none">
    <path d="M1 2H31V22Q31 30 16 35Q1 30 1 22Z" fill=${active ? '#185057' : '#182945'} stroke="currentColor" stroke-opacity=".55"/>
    <path d=${seals[project]} stroke=${active ? '#a2ffdc' : '#f4cc8c'} stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
  </svg>`
}

function effects(plan: ReturnType<typeof previewWorks>) {
  const { revenue, upkeep, minerals, science, defence, housing, habitats } = plan
  const cash = revenue - upkeep
  const monthly = [
    upkeep && (cash > 0 ? '+' : '') + cash + ' credits net',
    minerals && '+' + minerals + ' ore',
    science && '+' + science + ' science',
  ].filter(Boolean)
  const assets = [
    defence && '+' + defence + ' local defence in total',
    housing && '+' + housing + ' housing',
    habitats && 'Life support on ' + habitats + (habitats === 1 ? ' world' : ' worlds'),
  ].filter(Boolean)
  return html`
    ${monthly.length ? html`<small>Per month once complete · ${monthly.join(' · ')} (upkeep of ${upkeep} included)</small>` : nothing}
    ${assets.length ? html`<small>${assets.join(' · ')}</small>` : nothing}
  `
}

function schedule(site: ReturnType<typeof survey>, span: number) {
  const { jobs, waiting, skipped, capacity, occupied, reserved, blocks } = site
  const captions = (orders: Job[]) => orders.map(j => j.label + ' · ' + j.finish + ' mo').join(' → ')
  const all = [...waiting, ...jobs]
  return html`
    <small>${occupied}/${capacity} sites taken${reserved ? ' · ' + reserved + ' planned' : ''} · ${blocks} blocked ${blocks === 1 ? 'sector' : 'sectors'}</small>
    ${
      all.length
        ? html`
      <div style="display:flex;height:7px;border-radius:4px;overflow:hidden;background:#96b4db20" aria-hidden="true">
        ${all.map(({ finish }, i) => {
          const duration = finish - (all[i - 1]?.finish ?? 0)
          const color = i < waiting.length ? '#a6b9d5' : 'var(--mark)'
          return html`<span style="width:${(100 * duration) / span}%;background:${color};box-shadow:inset -2px 0 #122338"></span>`
        })}
      </div>`
        : nothing
    }
    ${waiting.length ? html`<small>Queued · ${captions(waiting)}</small>` : nothing}
    ${jobs.length ? html`<strong>Plan · ${captions(jobs)}</strong>` : nothing}
    ${skipped.length ? html`<small>Skipped · ${skipped.join(' · ')}</small>` : nothing}
  `
}

export function panel(d: Desk, realm: () => number): () => unknown {
  const pageSize = 6
  let page = 0
  const go = (n: number) => {
    page = n
    d.refresh()
  }
  let target: World | undefined
  let order: Project[] = ['Market', 'Mine']
  return () => {
    const g = d.game
    const id = realm()
    const f = g.factions[id]!
    const selected = target
    const draft = order
    const plan = previewWorks(g, id, draft, selected)
    const { worlds, sites, credits, ore, finish, jobs, issue, shortfall } = plan
    if (!worlds.length) return html`<p>This realm needs a settled world to commission public works.</p>`
    const index = selected ? worlds.findIndex(w => w.i === selected[0] && w.j === selected[1]) : -1
    const labels = ['All settled worlds', ...worlds.map(w => w.name + ' · ' + g.systems[w.i]!.name)]
    if (selected && index < 0) labels.push('World no longer held')
    const count = sites.filter(site => site.jobs.length).length
    const span = Math.max(finish, ...sites.map(s => s.waiting.at(-1)?.finish ?? 0))
    const start = Math.min(page, Math.max(0, Math.ceil(sites.length / pageSize) - 1)) * pageSize
    const visible = sites.slice(start, start + pageSize)
    const covered = count + (count === 1 ? ' world' : ' worlds')
    const action = 'Queue ' + jobs + (jobs === 1 ? ' project' : ' projects')
    const month = g.turn
    const apply = () =>
      d.edit(
        next => {
          if (d.game !== g || g.turn !== month || realm() !== id || draft !== order || target !== selected)
            throw Error('The plan changed. Review the new estimate.')
          queueWorks(next, id, draft, selected)
        },
        f.name + ' commissioned work on ' + covered,
      )
    return html`
      ${choose('Construction sites', labels, selected && index < 0 ? labels.length - 1 : index + 1, n => {
        const world = worlds[n - 1]
        if (n && !world) return
        target = world ? [world.i, world.j] : undefined
        go(0)
      })}
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(130px,100%),1fr));gap:6px">
        ${projects.map(project => {
          const active = draft.includes(project)
          return html`<button aria-pressed=${active} style="display:flex;align-items:center;justify-content:start;padding:5px 7px" @click=${() => {
            order = active ? draft.filter(k => k !== project) : [...draft, project]
            d.refresh()
          }}>${seal(project, active)}${project}</button>`
        })}
      </div>
      <p>Choose projects in order. Select again to remove.</p>
      <div class="card" aria-live="polite">
        ${draft.length ? html`<strong>${draft.join(' → ')}</strong>` : nothing}
        ${draft.includes('Clear land') ? html`<small>Clear one sector per world, cheapest first. Queue buildings for new sites after clearance.</small>` : nothing}
        ${
          jobs
            ? html`
          <small>${covered} · Last completion in ${finish} mo at current pace · ${date(month + finish)}</small>
          <div class="grid">
            <div><small>Pay ${credits} credits now</small><div class="mono">${f.credits} → ${f.credits - credits}</div></div>
            <div><small>Pay ${ore} ore now</small><div class="mono">${f.ore} → ${f.ore - ore}</div></div>
          </div>
          ${effects(plan)}
        `
            : nothing
        }
        ${shortfall ? html`<small>${shortfall} ${shortfall === 1 ? 'building needs' : 'buildings need'} more room. ${sites.some(s => s.canClear) ? 'Select Clear land to open sites.' : ''}</small>` : nothing}
        ${issue ? html`<p class=${jobs ? 'danger' : ''}>${issue}</p>` : credits > f.credits || ore > f.ore ? html`<p class="danger">Negative reserves slow growth and research.</p>` : nothing}
        <button class="primary" ?disabled=${!!issue} @click=${apply}>${jobs ? action : 'Queue projects'}</button>
      </div>
      ${sites.length ? html`<h3>Site list${span ? ' · Next ' + span + (span === 1 ? ' month' : ' months') : ''}</h3>` : nothing}
      ${visible.map(
        site => html`<div class="card">
        <div><b>${site.name}</b> <small>· ${g.systems[site.i]!.name}</small></div>
        ${schedule(site, span)}
      </div>`,
      )}
      ${
        sites.length > pageSize
          ? html`<div class="row">
        <button ?disabled=${!start} @click=${() => go(start / pageSize - 1)}>Previous</button>
        <small>${start + 1}–${start + visible.length} of ${sites.length}</small>
        <button ?disabled=${start + visible.length === sites.length} @click=${() => go(start / pageSize + 1)}>Next</button>
      </div>`
          : nothing
      }
    `
  }
}
