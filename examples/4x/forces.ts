import { supplyPlans } from '@4xsimulator/sdk/society'
import { html, nothing } from 'lit'
import { indexedSelect, selectField } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { growth, monthlyIncome, troopCost, troopTrade } from '@4xsimulator/sdk/economy'
import { defence } from '@4xsimulator/sdk/fleet'
import { note, type Desk, type Galaxy, type Planet } from '@4xsimulator/sdk/model'

const number = new Intl.NumberFormat('en-US')
const signed = new Intl.NumberFormat('en-US', { signDisplay: 'exceptZero' })
const limit = 1_000_000

function selection(d: Desk) {
  const { game: g, system, planet } = d
  const star = g.systems[system]!
  const worlds = star.planets.map(p => p.name + ' · ' + (g.factions[p.owner]?.name ?? 'Unclaimed'))
  return html`<div class="grid">
    <label>System${indexedSelect(
      { label: 'Garrison system' },
      g.systems.map(s => s.name),
      system,
      i => d.select(i),
    )}</label>
    <label>Planet${indexedSelect({ label: 'Garrison planet' }, worlds, planet, i => d.select(system, i))}</label>
  </div>`
}

// Keep the projection at the current monthly rate. AI spending, natural growth
// and future policy changes are intentionally outside this comparison.
function projection(label: string, reserve: number, before: number, after: number) {
  const balance = (rate: number, month: number) => Math.max(-1e9, Math.min(1e9, reserve + rate * month))
  const low = Math.min(0, reserve, balance(before, 12), balance(after, 12))
  const high = Math.max(0, reserve, balance(before, 12), balance(after, 12))
  const y = (value: number) => 4 + (42 * (high - value)) / Math.max(high - low, 1)
  const series = (rate: number) =>
    Array.from({ length: 13 }, (_, i) => `${4 + i * 12},${y(balance(rate, i))}`).join(' ')
  const short = reserve < 0
  const debt = short ? 0 : after < 0 ? 1 + Math.floor(reserve / -after) : Infinity
  const when = short
    ? after > 0
      ? 'Debt clears in ' + number.format(Math.ceil(-reserve / after)) + ' mo'
      : 'Already in debt'
    : Number.isFinite(debt)
      ? 'Debt in ' + number.format(debt) + ' mo'
      : 'No shortfall'
  const ink = debt <= 12 ? '#ffad8b' : '#a7f4cd'
  return html`<div class="stack">
    <b>${label}</b>
    <small>Net per month</small>
    <div class="mono">${signed.format(before)} → <span style=${'color:' + ink}>${signed.format(after)}</span></div>
    <svg viewBox="0 0 152 50" style="display:block;width:100%;background:#080e19;border-radius:5px"
      role="img" aria-label=${label + ' after 12 months at these rates, ' + number.format(balance(after, 12))}>
      <rect x="0" y=${y(0)} width="152" height=${50 - y(0)} fill="#ff805511"/>
      <path d=${'M0 ' + y(0) + 'h152'} stroke="#c9dfed52"/>
      <polyline points=${series(before)} fill="none" stroke="#b9cadd" stroke-dasharray="3 3"/>
      <polyline points=${series(after)} fill="none" stroke=${ink} stroke-width="2"/>
      <circle cx="148" cy=${y(balance(after, 12))} r="3" fill=${ink}/>
    </svg>
    <div class="mono">${number.format(reserve)} → ${number.format(balance(after, 12))}</div>
    <small style=${'color:' + ink}>${when}</small>
  </div>`
}

function comparison(label: string, current: number, next: number) {
  return html`<div style="text-align:left">${label}</div><span>${number.format(current)}</span>
    <span style=${next === current ? '' : 'color:var(--mark)'}>${number.format(next)}</span>`
}

function preview(d: Desk, id: number, p: Planet, count: number) {
  const { game: g, system, planet } = d
  const empire = g.factions[id]!
  const original = monthlyIncome(g, id)
  const oldCost = troopCost(p.troops[id]!)
  const newCost = troopCost(count)
  // Reuse the actual ledger on a copy of just the affected branch. A foreign
  // garrison can boost the host's trade without making its own upkeep cheaper.
  const changed = { ...p, troops: p.troops.slice() }
  changed.troops[id] = count
  const star = g.systems[system]!
  const copy: Galaxy = { ...g, systems: g.systems.slice() }
  copy.systems[system] = { ...star, planets: star.planets.slice() }
  copy.systems[system]!.planets[planet] = changed
  const income = count === p.troops[id] ? original : monthlyIncome(copy, id)
  const host = g.factions[p.owner]
  const colony = host ? supplyPlans(g)[p.owner]!.colonies.find(c => c.p === p) : undefined
  return html`<div class="card">
    <h3>${p.name} · ${host?.name ?? 'Unclaimed'}</h3>
    <small>Monthly upkeep and local effects</small>
    <div class="mono" style="display:grid;grid-template-columns:minmax(0,1.3fr) repeat(2,minmax(0,1fr));gap:6px;text-align:right">
      <small></small><small>Current</small><small>Proposed</small>
      ${comparison('Soldiers', p.troops[id]!, count)}
      ${comparison('Credits / mo', oldCost.credits, newCost.credits)}
      ${comparison('Ore / mo', oldCost.ore, newCost.ore)}
      ${
        host
          ? html`${comparison('Trade / mo', troopTrade(p), troopTrade(changed))}
        ${comparison('Defence', defence(p, star), defence(changed, star))}
        ${comparison('Growth / mo', growth(p, host, colony), growth(changed, host, colony))}`
          : nothing
      }
    </div>
    ${
      host && changed.troops.reduce((sum, n) => sum + n, 0) > p.population
        ? html`<small class="danger">Soldiers outnumber the ${number.format(p.population)} residents. Trade has reached its limit and crowding reduces growth.</small>`
        : nothing
    }
    <small>${
      host
        ? 'The sending empire pays upkeep. The host earns local trade. Only its own troops defend the colony.'
        : 'The sending empire pays upkeep even here. Unclaimed worlds have no trade or colony defence.'
    }</small>
  </div>
  <div class="card">
    <h3>${empire.name} · 12-month forecast</h3>
    <div class="grid">
      ${projection('Credits', empire.credits, original.credits, income.credits)}
      ${projection('Ore', empire.ore, original.ore, income.ore)}
    </div>
    <p>Balances run from today to month 12 at fixed rates. Dashed lines show the current plan. Solid lines include the proposed force.</p>
  </div>`
}

export function forcesApps(d: Desk): DesktopApp[] {
  let selected = -1
  let key = ''
  let draft: string | undefined
  return [
    {
      id: 'garrisons',
      title: 'Garrisons',
      icon: 'layers',
      width: 452,
      description: 'Station soldiers on any planet and forecast upkeep, trade, defence and debt',
      closed: () => {
        selected = -1
        draft = undefined
      },
      view: () => {
        const { game: g, system, planet } = d
        const p = g.systems[system]!.planets[planet]!
        const active = g.factions.map((_, i) => i).filter(i => !g.factions[i]!.extinct)
        const id = [selected, d.realm ?? -1, g.player, ...active].find(i => active.includes(i))
        if (id === undefined)
          return html`<section class="instrument" data-panel="garrisons">${selection(d)}
        <p>Every empire has dissolved. Troops need an active empire.</p></section>`
        const target = [g.seed, g.columns, g.rows, system, planet, id].join('/')
        if (key !== target) {
          key = target
          draft = undefined
        }
        const current = p.troops[id]!
        const value = draft ?? String(current)
        const count = Number(value)
        const valid = value !== '' && Number.isInteger(count) && count >= 0 && count <= limit
        const stage = (v: string) => {
          draft = v
          d.refresh()
        }
        function apply() {
          if (!valid || current === count) return
          if (
            d.edit(
              next => {
                const star = next.systems[system]!
                const world = star.planets[planet]!
                const empire = next.factions[id!]!
                world.troops[id!] = count
                note(
                  next,
                  `${empire.name} changed its garrison on ${world.name} in ${star.name} from ${number.format(current)} to ${number.format(count)} soldiers.`,
                )
              },
              count ? 'Garrison updated.' : 'Garrison withdrawn.',
            )
          )
            draft = undefined
        }
        return html`<section class="instrument" data-panel="garrisons" style="--mark:#ffcf87;--plate:#343030">
        ${selection(d)}
        <label>Sending empire · soldiers here
          ${selectField(
            { label: 'Sending empire' },
            active.map(
              i => html`<option value=${i} .selected=${i === id}>
            ${g.factions[i]!.name} · ${number.format(p.troops[i]!)}</option>`,
            ),
            v => {
              selected = Number(v)
              d.refresh()
            },
          )}
        </label>
        <form class="stack" @submit=${(e: SubmitEvent) => {
          e.preventDefault()
          apply()
        }}>
        <label>Proposed soldiers
          <input type="number" min="0" max=${limit} step="1" required inputmode="numeric"
            .value=${value} aria-invalid=${!valid}
            @input=${(e: Event) => stage((e.currentTarget as HTMLInputElement).value)}/>
        </label>
        <div class="row">
          ${[0, 100, 1000, 10000, limit].map(
            n => html`<button type="button" aria-pressed=${valid && count === n}
            @click=${() => stage(String(n))}>${number.format(n)}</button>`,
          )}
        </div>
        <small>${valid ? 'Placement is free. Upkeep starts next month.' : 'Enter a whole number from 0 to 1,000,000.'}</small>
        <div class="row">
          <button type="submit" class="primary" ?disabled=${!valid || count === current}>
            ${valid && count === 0 && current > 0 ? 'Withdraw garrison' : 'Set garrison'}
          </button>
          <button type="button" ?disabled=${draft === undefined} @click=${() => {
            draft = undefined
            d.refresh()
          }}>Reset preview</button>
        </div>
        </form>
        ${valid ? preview(d, id, p, count) : nothing}
      </section>`
      },
    },
  ]
}
