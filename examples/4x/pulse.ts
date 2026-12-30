import { html, nothing, svg } from 'lit'
import { books, journal, statements, type Finance, type Statement } from '@4xsimulator/sdk/finance'
import { figures, flow, signed } from '@4xsimulator/sdk/finance-ui'
import { choose } from '@4xsimulator/sdk/leaders'
import { date, type Desk } from '@4xsimulator/sdk/model'
import { goods, housingSpace, supplyPlans, type Plan } from '@4xsimulator/sdk/society'

const fmt = new Intl.NumberFormat('en-US').format

// Each trace has its own vertical scale. Leave gaps where no settlement was recorded.
function trace(rows: Statement[], key: keyof Statement, label: string, ink: string) {
  const first = rows[0]!
  const last = rows[rows.length - 1]!
  if (first === last)
    return html`<div class="ticker"><small>${label}</small><b style="color:${ink}">${fmt(last[key])}</b></div>`
  const values = rows.map(m => m[key])
  const low = Math.min(...values)
  const high = Math.max(...values)
  const x = (m: Statement) => 4 + (192 * (m.turn - first.turn)) / (last.turn - first.turn)
  const y = (v: number) => (high === low ? 18 : 31 - (26 * (v - low)) / (high - low))
  const path = rows
    .map((m, i) => {
      const command = rows[i - 1]?.turn === m.turn - 1 ? 'L' : 'M'
      return command + x(m) + ',' + y(m[key])
    })
    .join(' ')
  const change = last[key] - first[key]
  return html`<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);align-items:center;gap:8px">
    <div>
      <small>${label}</small>
      <div style="font-weight:620;color:${ink}">${fmt(last[key])}
        <small>(${signed(change)})</small>
      </div>
    </div>
    <svg viewBox="0 0 200 36" role="img" style="width:100%;height:38px" preserveAspectRatio="none"
      aria-label=${label + ' · ' + rows.map(m => date(m.turn) + ' ' + fmt(m[key])).join(', ')}>
      <path d="M4 5H196M4 18H196M4 31H196" stroke="#a6ceff22"/>
      ${low < 0 && high > 0 ? svg`<path d="M4 ${y(0)}H196" stroke="#ffa688" stroke-dasharray="4 3"/>` : nothing}
      <path d=${path} fill="none" stroke=${ink} stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      ${rows.map(
        m => svg`<circle cx=${x(m)} cy=${y(m[key])} r=${m === last ? 3.5 : 2} fill=${m === last ? '#fff' : ink}>
        <title>${date(m.turn)} · ${fmt(m[key])}</title></circle>`,
      )}
    </svg>
  </div>`
}

// Reconcile the change in reserves separately from the change in monthly income.
// A label alone cannot identify a close because other operations share its category.
function movements(finance: Finance, rows: Statement[]) {
  const first = rows[0]!
  const last = rows[rows.length - 1]!
  const entries = journal(finance)
  const close = (m: Statement) =>
    entries.findIndex(
      e =>
        e.turn === m.turn &&
        e.category === 'Operations' &&
        e.memo === 'Monthly settlement' &&
        e.balance === m.closing,
    )
  const from = close(first)
  const to = close(last)
  const total = last.closing - first.closing
  const operating = rows.slice(1).reduce((sum, m) => sum + m.credits, 0)
  const totals = new Map<string, number>()
  if (to >= 0 && from > to) {
    for (const entry of entries.slice(to, from)) {
      const key =
        entry.category === 'Operations'
          ? entry.memo === 'Monthly settlement'
            ? 'Monthly net'
            : 'Other operations'
          : entry.category
      totals.set(key, (totals.get(key) ?? 0) + entry.credits)
    }
  }
  const items = [...totals].filter(([, n]) => n !== 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
  const complete =
    items.length > 0 &&
    (totals.get('Monthly net') ?? 0) === operating &&
    items.reduce((sum, [, n]) => sum + n, 0) === total
  return html`<details class="statement">
    <summary>Between closes · ${signed(total)} mana</summary>
    ${complete ? flow(items) : html`<small>Recorded monthly net ${signed(operating)} mana · Other movements ${signed(total - operating)} mana</small>`}
  </details>`
}

function drivers(last: Statement, base?: Statement) {
  const delta = (key: keyof Statement) => last[key] - (base?.[key] ?? 0)
  const changes: [string, number][] = [
    ['Local receipts', delta('sales')],
    ['Tax', delta('taxes')],
    ['Pacts', delta('trade')],
    ['Tickets', delta('tickets')],
    ['Transit costs', -delta('running')],
    ['Fleet upkeep', -delta('fleet')],
    ['Troop upkeep', -delta('troops')],
    ['Interest', -delta('interest')],
    ['Services & works', -delta('services')],
    ['Grants', -delta('grants')],
    ['Reserve limit', -delta('overflow')],
  ]
  const active = changes.filter(([, n]) => n !== 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
  return html`<div class="card">
    <div class="ticker">
      <h3>${base ? 'Change in operating net' : 'Operating net'}</h3>
      <b>${signed(delta('credits'))} mana</b>
    </div>
    ${active.length ? flow(active) : html`<small>${base ? 'Receipts and costs held steady.' : 'No operating activity.'}</small>`}
    ${base && active.length ? html`<small>Lower costs add to net income. Higher costs reduce it.</small>` : nothing}
  </div>`
}

function provisions(plan: Plan, finance: Finance) {
  const { report, needs, capacity, refined } = plan
  const { made, used, unmet } = report
  const { last, stores } = finance.society
  return html`<div class="card">
    <div class="ticker"><h3>Current supply plan</h3><strong>${report.supplied}% essentials</strong></div>
    ${last && last.supplied !== report.supplied ? html`<small>Last settlement covered ${last.supplied}% of essential needs.</small>` : nothing}
    <small>${fmt(report.employed)} working · ${fmt(report.idle)} idle · ${fmt(plan.households.totals.excluded)} priced out of services</small>
    <small>Production / need · <span style="color:#91f2d7">Fresh supply</span> ·
      <span style="color:#ffd186">From stores</span> · <span class="loss">Unmet</span></small>
    ${goods.map(k => {
      const need = needs[k]
      const produced = Math.min(need, made[k])
      const draw = used[k] - produced
      const note = [
        draw && fmt(draw) + ' of ' + fmt(stores[k]) + ' from stores',
        unmet[k] && fmt(unmet[k]) + ' short',
      ]
        .filter(Boolean)
        .join(' · ')
      return html`<div>
        <div class="ticker">
          <span>${k} · ${fmt(made[k])} / ${fmt(need)}</span>
          <small style="color:${unmet[k] ? '#ffb399' : '#ffd186'}">${note}</small>
        </div>
        <div class="track" aria-hidden="true" style="display:flex;margin-top:4px">
          <span style="flex:${produced};background:#91f2d7"></span>
          <span style="flex:${draw};background:#ffd186"></span>
          <span style="flex:${unmet[k]};background:#ffb399"></span>
        </div>
      </div>`
    })}
    ${capacity > refined ? html`<small>Foundries can make ${fmt(refined)} of ${fmt(capacity)} alloys. Each needs two ore and one energy after household use.</small>` : nothing}
    ${plan.scienceRate < 100 ? html`<small>Crystal supply and specialist access leave lab workers at ${plan.scienceRate}% output.</small>` : nothing}
  </div>`
}

export function panel(d: Desk, realm: () => number): () => unknown {
  let baseline = -1
  return () => {
    const g = d.game
    const id = realm()
    const f = g.factions[id]!
    const finance = books(f)
    const history = statements(finance).reverse()
    const last = history.at(-1)
    const previous = history.slice(0, -1)
    const start = Math.max(
      0,
      previous.findIndex(m => m.turn === baseline),
    )
    const rows = history.slice(start)
    const base = previous[start]
    const plan = supplyPlans(g)[id]!
    const residents = plan.colonies.reduce((sum, c) => sum + c.p.population, 0)
    const full = plan.colonies.filter(c => c.p.population >= housingSpace(c.p, f))
    return html`<div class="finance stack" data-pulse>
      <div class="card">
        <div class="ticker"><h3>${date(g.turn)} · Now</h3><small>${plan.colonies.length} ${plan.colonies.length === 1 ? 'world' : 'worlds'} · ${fmt(residents)} residents</small></div>
        ${figures(['Mana', f.credits], ['Ore', f.ore], ['Science', f.science])}
        ${last && last.closing !== f.credits ? html`<small>${signed(f.credits - last.closing)} mana since the last settlement.</small>` : nothing}
        ${f.credits < 0 || f.ore < 0 ? html`<p class="loss">Negative reserves stop natural growth and halve base colony science.</p>` : nothing}
        ${full.length ? html`<small>Housing blocks growth on ${full[0]!.p.name}${full.length > 1 ? ' and ' + (full.length - 1) + ' more' : ''}.</small>` : nothing}
      </div>
      ${
        last
          ? html`<div class="card">
        <div class="ticker"><h3>Last settlement</h3><b>${date(last.turn)}</b></div>
        ${
          base
            ? choose(
                'Compare with',
                previous.map(m => date(m.turn)),
                start,
                i => {
                  baseline = previous[i]!.turn
                  d.refresh()
                },
              )
            : nothing
        }
        ${base ? html`<small>Latest value (change) · Each line uses its own scale.</small>` : nothing}
        ${trace(rows, 'closing', 'Closing mana', '#ffd186')}
        ${trace(rows, 'credits', 'Operating net', '#91f2d7')}
        ${trace(rows, 'ore', 'Net ore', '#ffa98a')}
        ${trace(rows, 'science', 'Science earned', '#cfb6ff')}
        ${trace(rows, 'population', 'Opening residents', '#95d7ff')}
        ${base ? movements(finance, rows) : nothing}
      </div>
      ${drivers(last, base)}`
          : html`<small>Monthly records begin at the first settlement. Two records unlock comparisons.</small>`
      }
      ${provisions(plan, finance)}
    </div>`
  }
}
