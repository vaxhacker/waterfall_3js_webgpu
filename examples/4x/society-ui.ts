import { classPay, policy, stylesByRegime, constitutions, workingRules } from '@4xsimulator/sdk/institutions'
import { html, nothing } from 'lit'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { advance } from '@4xsimulator/sdk/campaign'
import { forecast, growth, housing } from '@4xsimulator/sdk/economy'
import { buttons, figures, flow, signed, track } from '@4xsimulator/sdk/finance-ui'
import { date, note, type Desk, type Galaxy } from '@4xsimulator/sdk/model'
import {
  configure,
  deposits,
  distributions,
  goods,
  jobs,
  priorities,
  profiles,
  ranges,
  resources,
  setPriority,
  setResource,
  society,
  supplyPlans,
  systems,
  type SystemKind,
} from '@4xsimulator/sdk/society'

const fmt = (n: number) => n.toLocaleString('en-US')
const labels = {
  participation: 'Working share %',
  training: 'Class moves / world',
  migration: 'Migrants / month',
  productivity: 'Job output %',
  consumption: 'Household use %',
}
export function empire(d: Desk) {
  const g = d.game
  return html`<label>Active empire${indexedSelect(
    { label: 'Active empire' },
    g.factions.map(f => f.name + ' · ' + society(f).rules.system),
    g.player,
    i =>
      d.edit(v => {
        v.player = i
      }, 'Select ' + g.factions[i]!.name),
  )}</label>`
}

function trial(g: Galaxy, system?: SystemKind) {
  const draft = structuredClone(g)
  if (system) configure(draft, { system })
  advance(draft, 12)
  const f = draft.factions[g.player]!
  const s = society(f)
  const pop = forecast(draft).accounts[g.player]!.population
  return [
    pop,
    s.last?.employed ?? 0,
    s.last?.idle ?? 0,
    s.last?.supplied ?? 0,
    f.credits,
    s.stores.Energy,
    s.stores.Alloys,
  ]
}
function systemApp(d: Desk): DesktopApp {
  let choice = 5
  let comparison: { g: Galaxy; a: number[]; b: number[] } | undefined
  return {
    id: 'systems',
    title: 'Economic Systems',
    icon: 'sliders',
    width: 486,
    description: 'Choose a society, edit labor and supply rules or simulate competing policies.',
    closed() {
      comparison = undefined
    },
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!,
        r = society(f).rules
      const profile = profiles[r.system]
      const p = forecast(g).accounts[g.player]!
      const alt = systems[choice]!
      const v = comparison?.g === g ? comparison : undefined
      return html`<section class="instrument finance" data-panel="systems" style="--plate:#203541;--mark:#8de0fc">
        ${empire(d)}
        ${
          f.extinct
            ? html`<p>Restore this empire to edit its economy.</p>`
            : html`
        <div class="card">
          <div class="ticker"><h3>Economic system</h3><small>Applies to every colony</small></div>
          ${buttons(d, 'Economic system', systems, systems.indexOf(r.system), i => d.edit(v => configure(v, { system: systems[i]! })))}
          <p>${profile.description}</p>
          <strong>${(constitutions[policy(f).regime].classes ?? profile.classes).join(' · ')}</strong>
        </div>
        ${figures(['Employed', p.employed], ['Supplied', p.supplied + '%'], ['Growth', signed(p.growth)])}
        <div class="card">
          <div class="ticker"><h3>Monthly rules</h3><button @click=${() => d.edit(g => configure(g, { system: r.system }))}>Reset ${r.system}</button></div>
          <p>Choose who receives essentials first during shortages.</p>
          ${buttons(d, 'Distribution', distributions, distributions.indexOf(r.distribution), i => d.edit(v => configure(v, { distribution: distributions[i]! })))}
          <div class="grid">${(Object.keys(ranges) as (keyof typeof ranges)[]).map(k => {
            const [min, max] = ranges[k]
            return numberField(
              labels[k],
              r[k],
              min,
              max,
              'Whole numbers from ' + min + ' to ' + max,
              n => d.edit(g => configure(g, { [k]: n })),
              true,
            )
          })}</div>
          <p>Political Economy sets ${policy(f).caste.toLowerCase()} mobility. The effective limit is ${workingRules(f).training} class moves per world. A new labor system resets these monthly rules.</p>
        </div>
        <div class="card">
          <h3>One year from today</h3>
          <label>Compare with preset${indexedSelect({ label: 'Compare with preset' }, systems, choice, i => {
            choice = i
            comparison = undefined
            d.refresh()
          })}</label>
          <button class="primary" ?disabled=${g.turn > Number.MAX_SAFE_INTEGER - 13} @click=${() => {
            comparison = { g, a: trial(g), b: trial(g, alt) }
            d.refresh()
          }}>Compare systems</button>
          ${
            v
              ? html`<div class="journal"><small>${date(g.turn + 12)}</small><b>Current</b><b>${alt}</b>
            ${['Population', 'Employed', 'Idle', 'Supplied %', 'Mana', 'Energy', 'Alloys'].map(
              (label, i) => html`<div class="entry">
              <span>${label}</span><b class="amount">${fmt(v.a[i]!)}</b><b class="amount">${fmt(v.b[i]!)}</b></div>`,
            )}</div>`
              : html`<p>Run both economies with the current galaxy and AI orders. Your timeline stays unchanged.</p>`
          }
        </div>`
        }
      </section>`
    },
  }
}

function jobsApp(d: Desk): DesktopApp {
  return {
    id: 'jobs',
    title: 'Workforce',
    icon: 'layers',
    width: 486,
    description: 'Inspect classes, assign job priorities and track unemployment and migration.',
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!,
        r = society(f).rules
      const plan = supplyPlans(g)[g.player]!
      const pay = classPay(f, profiles[r.system].pay)
      const rules = policy(f)
      const classes = constitutions[rules.regime].classes ?? profiles[r.system].classes
      const { colonies, report } = plan
      const i = Math.max(
        0,
        colonies.findIndex(c => c.system === d.system && c.planet === d.planet),
      )
      const c = colonies[i]
      if (!c)
        return html`<section class="instrument finance" data-panel="jobs">${empire(d)}<p>No active colonies. Settle a planet or select another empire.</p></section>`
      const w = c.work,
        p = c.p
      const outputs = [
        w.made.Food + ' food',
        w.made.Water + ' water',
        w.made.Energy + ' energy',
        w.ore + ' ore',
        w.made.Crystals + ' crystals',
        w.made.Alloys + ' alloy capacity',
        w.science + ' science with planners',
        w.commerce + ' mana with coordinators',
        'Earns commercial income',
        'Adds research output',
      ]
      return html`<section class="instrument finance" data-panel="jobs" style="--plate:#253041;--mark:#b4d9ff">
        ${empire(d)}
        ${figures(['Employed', report.employed], ['Idle', report.idle], ['Dependents', plan.dependents])}
        <div class="card">
          <div class="ticker"><h3>${rules.regime === 'Standard' ? r.system : stylesByRegime[rules.regime]} · ${rules.caste === 'Hereditary' ? 'Castes' : 'Classes'}</h3><small>${report.trained} class moves</small></div>
          <div style="display:flex;height:10px;border-radius:5px;overflow:hidden">
          ${plan.classes.map((n, i) => html`<i style="flex:${n};background:${['#82ebd3', '#a1c5ff', '#ffcb83'][i]}"></i>`)}</div>
          ${classes.map(
            (label, i) => html`<div>
            <div class="ticker"><b style="color:${['#82ebd3', '#a1c5ff', '#ffcb83'][i]}">${label}</b><strong>${fmt(plan.occupied[i]!)} / ${fmt(plan.classes[i]!)} working</strong></div>
            <div class="ticker"><small>${pay[i] ? pay[i] + ' mana per job' : 'Pooled output'}</small><small>${plan.access[i]}% of essential needs met</small></div></div>`,
          )}
          <small>${rules.caste} mobility · ${plan.households.totals.displaced} displaced by automation</small>
          <small>${fmt(plan.payroll)} mana payroll · ${report.migrants} relocating for work</small>
        </div>
        <label>Work site${indexedSelect(
          { label: 'Work site' },
          colonies.map(c => c.p.name + ' · ' + c.p.focus),
          i,
          j => d.select(colonies[j]!.system, colonies[j]!.planet),
        )}</label>
        <div class="ticker"><h3>${p.name}</h3><small>${p.population} / ${housing(p, f)} housed · ${signed(growth(p, f, c))} next month</small></div>
        <label>Staff first${indexedSelect({ label: 'Staff first' }, priorities, priorities.indexOf(p.priority ?? 'Balanced'), j => d.edit(v => setPriority(v, c.system, c.planet, priorities[j]!)))}</label>
        <small>${w.employed} working · ${w.idle} idle · ${signed(c.migration)} migration</small>
        <div class="card">
          <p>Fill a job first within its class. Remaining workers share open positions. Output shows potential before shortages.</p>
          ${jobs.map(
            (
              job,
              j,
            ) => html`${[0, 5, 8].includes(j) ? html`<h3>${classes[j === 0 ? 0 : j === 5 ? 1 : 2]}</h3>` : nothing}
            <div>
            <div class="ticker"><b>${job}</b><span class="amount">${w.filled[j]} / ${w.caps[j]}</span></div>
            ${track(w.filled[j]!, w.caps[j]!)}
            <small>${w.caps[j] ? outputs[j] : 'Unavailable here'}</small></div>`,
          )}
        </div>
      </section>`
    },
  }
}

function storesApp(d: Desk): DesktopApp {
  let mode = 0
  return {
    id: 'supplies',
    title: 'Stockpiles',
    icon: 'list',
    width: 474,
    description: 'Track resource inputs, production, essential supplies and shortages.',
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!,
        s = society(f)
      const p = supplyPlans(g)[g.player]!
      const last = mode === 1 ? s.last : null
      const report = last ?? p.report
      return html`<section class="instrument finance" data-panel="supplies" style="--plate:#283537;--mark:#a2efcf">
        ${empire(d)}
        ${
          s.last
            ? buttons(d, 'Stock period', ['Next month', 'Last settlement'], mode, i => {
                mode = i
              })
            : nothing
        }
        <div class="ticker"><h3>${last ? 'Last settlement' : 'Next month'} · ${date(g.turn + (last ? 0 : 1))}</h3><b class=${report.supplied < 100 ? 'loss' : 'gain'}>${report.supplied}% supplied</b></div>
        <div class="card">
          <h3>Net production</h3>
          ${flow(goods.map(k => [k, report.made[k] - report.used[k]]))}
          ${!last ? html`<small>Foundries consume ${2 * p.refined} ore + ${p.refined} Energy to make ${p.refined} of ${p.capacity} possible alloys. Households receive Energy first.</small>` : nothing}
        </div>
        ${goods.map(k => {
          const used = report.used[k],
            short = report.unmet[k],
            made = report.made[k],
            need = used + short
          const stock = s.stores[k],
            delta = made - used
          return html`<div class="card">
            <div class="ticker"><h3>${k}</h3><strong>${fmt(stock)} held ${last ? '' : '→ ' + fmt(p.closing[k])}</strong></div>
            ${k === 'Energy' ? html`<small>Energy is mana stored in physical cells. Release it in lots of 10 to spend it from the treasury.</small>` : nothing}
            <div class="ticker"><small>Made ${fmt(made)} · Used ${fmt(used)} · Needed ${fmt(need)}</small><b class=${delta < 0 ? 'loss' : 'gain'}>${signed(delta)}</b></div>
            <div class=${short ? 'loss' : 'gain'}>${track(need ? used : 1, need || 1)}</div>
            <small>${short ? 'Short by ' + fmt(short) + ' units' : !last && delta < 0 ? Math.floor(stock / -delta) + ' full months at this rate' : 'Demand covered'}</small>
          </div>`
        })}
        <p>Trade reserves in Commodity Exchange. Shortages affect growth, worker output and laboratory research. Fleets consume alloys, and mechanical colonies need them for upkeep.</p>
      </section>`
    },
  }
}
function surveyApp(d: Desk): DesktopApp {
  let sort = 0,
    scope = 0,
    first = 0
  const fields = ['Ore', ...resources] as const
  return {
    id: 'resources',
    title: 'Natural Resources',
    icon: 'droplet',
    width: 454,
    description: 'Survey planetary geology, locate deposits and change grades.',
    view: () => {
      const { game: g, system, planet } = d
      const p = g.systems[system]!.planets[planet]!
      const natural = deposits(p)
      const field = fields[sort]!
      const all = g.systems
        .flatMap((s, a) =>
          s.planets.map((world, b) => ({
            system: a,
            planet: b,
            world,
            grade: field === 'Ore' ? world.richness : deposits(world)[field],
          })),
        )
        .filter(({ world }) => !scope || (scope === 1 ? world.owner === g.player : world.owner < 0))
      all.sort((a, b) => b.grade - a.grade || b.world.size - a.world.size)
      const start = first < all.length ? first : 0
      return html`<section class="instrument finance" data-panel="resources" style="--plate:#303621;--mark:#e0ed91">
        <div class="ticker"><h3>${p.name}</h3><small>${p.climate} · ${g.factions[p.owner]?.name ?? 'Unclaimed'}</small></div>
        <div class="card">
          <div class="ticker"><h3>Deposit grades</h3><small>0 absent · 5 rich</small></div>
          <div class="grid">
          ${resources.map((key, i) => numberField(key + ' · ' + goods[i], natural[key], 0, 5, 'Set deposit grade', n => d.edit(v => setResource(v, system, planet, key, n)), true))}
          ${numberField(
            'Ore richness',
            p.richness,
            1,
            5,
            'Set mineral richness',
            n =>
              d.edit(v => {
                v.systems[system]!.planets[planet]!.richness = n
                note(v, p.name + ' · ore richness set to ' + n + '.')
              }),
            true,
          )}
          </div>
          ${
            p.resources
              ? html`<button @click=${() =>
                  d.edit(v => {
                    delete v.systems[system]!.planets[planet]!.resources
                  }, 'Use local climate')}>Restore climate grades</button>`
              : nothing
          }
          <p>${p.resources ? 'Custom grades stay fixed when climate changes.' : 'Climate determines soil, groundwater and available power. Mineral richness also affects crystal deposits.'} Jobs turn each deposit into goods.</p>
        </div>
        <label>Find deposits${indexedSelect({ label: 'Find deposits' }, fields, sort, i => {
          sort = i
          first = 0
          d.refresh()
        })}</label>
        ${buttons(d, 'Territory', ['All worlds', 'Own', 'Unclaimed'], scope, i => {
          scope = i
          first = 0
        })}
        <div class="ticker"><h3>${field} · ${all.length} worlds</h3><small>Richest first</small></div>
        ${all.slice(start, start + 8).map(
          row => html`<button aria-pressed=${row.world === p} @click=${() => d.select(row.system, row.planet)}>
          <span class="ticker"><b>${row.world.name}</b><span>${row.grade} / 5</span></span>
          <span class="ticker"><small>${g.systems[row.system]!.name} · ${row.world.climate}</small><small>${g.factions[row.world.owner]?.name ?? 'Unclaimed'}</small></span>
          ${track(row.grade, 5)}</button>`,
        )}
        <div class="row"><button ?disabled=${!start} @click=${() => {
          first = start - 8
          d.refresh()
        }}>Previous</button>
        <small>${all.length ? start + 1 : 0}–${Math.min(start + 8, all.length)} of ${all.length}</small>
        <button ?disabled=${start + 8 >= all.length} @click=${() => {
          first = start + 8
          d.refresh()
        }}>Next</button></div>
      </section>`
    },
  }
}
export function societyApps(d: Desk): DesktopApp[] {
  return [systemApp(d), jobsApp(d), storesApp(d), surveyApp(d)]
}
