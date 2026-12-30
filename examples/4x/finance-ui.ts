import { policy } from '@4xsimulator/sdk/institutions'
import { commodities, type Commodity } from '@4xsimulator/sdk/society'
import { compareTaxes } from '@4xsimulator/sdk/campaign'
import { css, html, nothing, svg } from 'lit'
import { indexedSelect, toggleButton } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { date, type Desk } from '@4xsimulator/sdk/model'
import { forecast, housing, monthlyIncome, planetAccount } from '@4xsimulator/sdk/economy'
import {
  bond,
  bondIssue,
  books,
  choices,
  dealGoods,
  limits,
  market,
  quoteGoods,
  setBudget,
  statement,
  statements,
  journal,
  network,
  receipts,
  type Budget,
  type Statement,
} from '@4xsimulator/sdk/finance'

export const financeStyles = css`
.finance{font-variant-numeric:tabular-nums}
@media(min-width:1010px){
 #desktop-politics:not([floating]), #desktop-systems:not([floating]), #desktop-treasury:not([floating]){left:16px}
 #desktop-households:not([floating]), #desktop-jobs:not([floating]), #desktop-budget:not([floating]){left:calc(100vw - var(--window-width) - 16px)}
}
.finance .ticker{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}
.finance .ticker > *{min-width:0}
.finance .figures{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,115px),1fr));gap:8px}
.finance .figures b{display:block;line-height:1.25;font-size:20px;letter-spacing:-.04em}
.finance .figures>div{border-left:2px solid color-mix(in srgb,var(--mark) 55%,transparent);padding-left:9px}
.finance .gain{color:#8df3ce}
.finance .loss{color:#ffb399}
.finance .amount{font:600 13px/1.5 ui-monospace,monospace;text-align:right}
.finance .flow{display:grid;grid-template-columns:minmax(80px,1fr) minmax(20px,1fr) minmax(4ch,auto);align-items:center;gap:5px 10px;font-size:13px}
.finance .track{display:block;height:6px;border-radius:3px;overflow:hidden;background:#a3c6f21c}
.finance .track i{display:block;height:100%;background:currentColor;border-radius:3px}
.finance .energy-lots{display:flex;gap:3px}
.finance .energy-lots i{flex:1;height:7px;background:var(--mark);clip-path:polygon(0 50%,4px 0,calc(100% - 4px) 0,100% 50%,calc(100% - 4px) 100%,4px 100%)}
.finance .trace{display:block;width:100%;max-height:112px;overflow:visible}
.finance .statement{border-top:1px solid #92b5df35;padding-top:7px}
.finance .journal{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:7px 12px;font-size:13px}
.finance .journal small{display:block;font-size:11px;text-align:inherit}
.finance .journal .entry{grid-column:1/-1;display:grid;grid-template-columns:subgrid;align-items:center;border-top:1px solid #99bbee25;padding-top:8px}
.finance .journal .amount{max-width:15ch}
.finance .row button{padding-inline:7px}
@container(max-width:350px){
 .finance .journal{gap:7px 5px}
 .finance .journal .amount{font-size:12px;max-width:11ch}
 .finance .figures b{font-size:17px}
}
`

const number = new Intl.NumberFormat('en-US')
const fmt = (n: number) => number.format(n || 0)
export const signed = (n: number) => (n > 0 ? '+' : '') + fmt(n)
const ink = (n: number) => (n < 0 ? 'loss' : n > 0 ? 'gain' : '')
const cash = (n: number) => html`<b class="amount ${ink(n)}">${signed(n)}</b>`
type Pair = [string, number | string]

export function figures(...items: Pair[]) {
  return html`<div class="figures">${items.map(
    ([label, value]) => html`<div>
    <small>${label}</small><b class=${String(value).startsWith('-') ? 'loss' : ''}>${typeof value === 'number' ? fmt(value) : value}</b></div>`,
  )}</div>`
}

export function track(value: number, total: number) {
  return html`<span class="track" aria-hidden="true"><i style="width:${(100 * Math.abs(value)) / Math.max(1, total)}%"></i></span>`
}

export function flow(rows: [string, number][]) {
  const max = Math.max(1, ...rows.map(([, n]) => Math.abs(n)))
  return html`<div class="flow">${rows.map(
    ([name, n]) => html`<span>${name}</span>
    <span class=${ink(n)}>${track(n, max)}</span>${cash(n)}`,
  )}</div>`
}

export function buttons(
  d: Desk,
  label: string,
  labels: readonly string[],
  active: number,
  select: (i: number) => void,
) {
  return html`<div class="row" role="group" aria-label=${label}>${labels.map((text, i) =>
    toggleButton({ text, pressed: i === active }, () => {
      if (i !== active) {
        select(i)
        d.refresh()
      }
    }),
  )}</div>`
}

function trend<K extends keyof Statement>(
  months: Pick<Statement, K | 'turn'>[],
  next: Pick<Statement, K | 'turn'>,
  key: K,
  label: string,
) {
  const points = [...months].reverse().concat(next)
  if (points.length === 1) return html`<small>History begins after the first month.</small>`
  const values = points.map(m => m[key])
  const lo = Math.min(...values),
    hi = Math.max(...values)
  const x = (i: number) => 6 + (328 * i) / (values.length - 1)
  const y = (n: number) => (hi === lo ? 44 : 80 - (72 * (n - lo)) / (hi - lo))
  const path = values
    .slice(0, -1)
    .map((n, i) => x(i) + ',' + y(n))
    .join(' ')
  const last = values.length - 1
  return html`<div>
    <div class="ticker"><small>${label} · low ${fmt(lo)} / high ${fmt(hi)}</small><strong>${fmt(next[key])}</strong></div>
    <svg class="trace" viewBox="0 0 340 88" role="img" aria-label=${label + ' monthly values, newest last. ' + values.join(', ')}>
      ${[8, 26, 44, 62, 80].map(h => svg`<path d="M6 ${h}H334" stroke="#94c5f127"/>`)}
      ${lo < 0 && hi > 0 ? svg`<path d="M6 ${y(0)}H334" stroke="#ffba9688"/>` : nothing}
      <polygon fill="var(--mark)" opacity=".09" points="6,84 ${path} ${x(last - 1)},84"/>
      <polyline fill="none" stroke="var(--mark)" stroke-width="2" points=${path}/>
      <line x1=${x(last - 1)} x2="334" y1=${y(values[last - 1]!)} y2=${y(next[key])} stroke="var(--mark)" stroke-width="2" stroke-dasharray="4 3"/>
      ${points.map((m, i) => svg`<circle cx=${x(i)} cy=${y(m[key])} r=${i === last ? 4 : 2.5} fill=${i === last ? '#fff' : 'var(--mark)'}><title>${date(m.turn)} · ${fmt(m[key])}</title></circle>`)}
    </svg>
    <div class="ticker"><small>${date(points[0]!.turn)}</small><small>Dashed · ${date(next.turn)} forecast</small></div>
  </div>`
}

const energyRule =
  'Energy is mana stored in physical cells. The rate is 10 mana for 10 Energy in either direction. No fees or customs apply.'

function treasury(d: Desk): DesktopApp {
  let metric = 0,
    month = -1
  const keys = ['closing', 'credits', 'population', 'science'] as const
  const labels = ['Cash', 'Net', 'Population', 'Science']
  return {
    id: 'treasury',
    title: 'Treasury',
    icon: 'calculator',
    width: 474,
    description: 'Store or release mana in Energy cells and review 24 months of cash flow.',
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!,
        b = books(f)
      const { accounts, plans } = forecast(g)
      const next = statement(g, g.player, accounts[g.player]!, g.turn + 1, market(g).ask)
      const store = quoteGoods(g, 'Energy', 'Buy', 1, plans)
      const release = quoteGoods(g, 'Energy', 'Sell', 1, plans)
      const plan = plans[g.player]!
      const months = statements(b)
      const m = months.find(v => v.turn === month) ?? next
      const periods = [next, ...months]
      const revenue = m.sales + m.trade + m.taxes + m.tickets
      return html`<section class="instrument finance" data-panel="treasury" style="--plate:#10383c;--mark:#8ff6d6">
        <div class="ticker"><h3>${f.name}</h3><small>${date(g.turn)} · Mana</small></div>
        ${figures(['Treasury mana', f.credits], ['Next month', signed(next.credits)], ['After liabilities', f.credits - b.debt])}
        <div class="card">
          <div class="ticker"><h3>Energy cells</h3><strong>${fmt(store.stock)} Energy</strong></div>
          <p>Treasury mana pays the realm’s bills. ${energyRule}</p>
          <div class="row">
            <button ?disabled=${!!store.issue} @click=${() => d.edit(g => dealGoods(g, 'Energy', 'Buy', 1), 'Stored 10 mana in Energy cells')}>Store 10 mana</button>
            <button ?disabled=${!!release.issue} @click=${() => d.edit(g => dealGoods(g, 'Energy', 'Sell', 1), 'Returned 10 mana to the treasury')}>Release 10 mana</button>
          </div>
          ${store.issue ? html`<small class="loss">${store.issue}</small>` : nothing}
          ${release.issue && release.issue !== store.issue ? html`<small class="loss">${release.issue}</small>` : nothing}
          <div class="ticker"><small>Monthly Energy lots</small><b>${store.volume} of ${limits.lots} used</b></div>
          <div class="energy-lots" aria-hidden="true">
            ${Array.from({ length: limits.lots }, (_, i) => html`<i style="opacity:${i < store.volume ? 1 : 0.2}"></i>`)}
          </div>
          <small>Each transfer uses one lot. Energy trades at the Commodity Exchange count toward the same limit.</small>
          <div class="ticker statement"><small>Energy after next settlement</small><b>${fmt(plan.closing.Energy)}</b></div>
          ${plan.report.unmet.Energy ? html`<small class="loss">Projected shortage of ${fmt(plan.report.unmet.Energy)} Energy.</small>` : nothing}
        </div>
        <div class="card">
          ${buttons(d, 'Chart series', labels, metric, i => {
            metric = i
          })}
          ${trend(months, next, keys[metric]!, labels[metric]!)}
        </div>
        <div class="card">
          <label>Operating statement
          ${indexedSelect(
            { label: 'Operating statement' },
            periods.map((p, i) => date(p.turn) + (i ? ' · Settled' : ' · Forecast')),
            periods.indexOf(m),
            i => {
              month = i ? periods[i]!.turn : -1
              d.refresh()
            },
          )}</label>
          <div class="ticker"><h3>Receipts</h3>${cash(revenue)}</div>
          ${flow([
            ['Colony output', m.sales],
            ['Income tax', m.taxes],
            ['Trade pacts', m.trade],
            ['Tickets', m.tickets],
          ])}
          <div class="ticker statement"><h3>Payments</h3>${cash(-m.fleet - m.troops - m.interest - m.running - m.services - m.grants)}</div>
          ${flow([
            ['Fleet upkeep', -m.fleet],
            ['Garrisons', -m.troops],
            ['Bond interest', -m.interest],
            ['Line costs', -m.running],
            ['Services & facilities', -m.services],
            ['Lab grants', -m.grants],
          ])}
          ${m.overflow ? html`<small>Balance limit adjustment · ${signed(-m.overflow)}.</small>` : nothing}
          <div class="ticker statement"><strong>Net operating cash</strong>${cash(m.credits)}</div>
          <div class="ticker"><small>Opening ${fmt(m.closing - m.credits)}</small><b class="amount">Closing ${fmt(m.closing)}</b></div>
        </div>
        <p>Colony output includes the public share of commerce. Household Accounts shows private claims. Balances are taken at monthly settlement, before new orders. Purchases, construction and borrowing are separate ledger entries.</p>
      </section>`
    },
  }
}

function rates(d: Desk, key: keyof Budget, label: string) {
  const g = d.game,
    budget = books(g.factions[g.player]!).budget
  const values = choices[key]
  return buttons(
    d,
    label,
    values.map(n => n + (key === 'tax' ? '%' : ' mana')),
    values.indexOf(budget[key]),
    i => d.edit(draft => setBudget(draft, { [key]: values[i] })),
  )
}

function projection(result: ReturnType<typeof compareTaxes>) {
  const { turn, empire, baseline: a, alternative: b } = result
  const rows = [
    ['Tax collected', 'receipts'],
    ['Operating net', 'operations'],
    ['Science produced', 'research'],
    ['Ending cash', 'credits'],
    ['Ending ore', 'ore'],
    ['Residents', 'population'],
  ] as const
  return html`<div class="stack">
    <small>${empire} · ${date(turn)} to ${date(turn + 12)}</small>
    <div class="journal">
      <small>After 12 months</small><b class="amount">${a.tax}%</b><strong class="amount">${b.tax}%</strong>
      ${rows.map(
        ([label, k]) => html`<div class="entry"><span>${label}</span>
        <span class="amount">${fmt(a[k])}</span><span class="amount">${fmt(b[k])}<small>${cash(b[k] - a[k])}</small></span></div>`,
      )}
    </div>
    <small>Both runs include current AI orders, construction and conflict. Changes below the second column are relative to the first.</small>
  </div>`
}

function budgetApp(d: Desk): DesktopApp {
  let trialRate = 30
  let trial: ReturnType<typeof compareTaxes> | undefined
  let source: Desk['game'] | undefined

  return {
    id: 'budget',
    title: 'Budget',
    closed() {
      trial = undefined
      source = undefined
    },
    icon: 'sliders',
    width: 445,
    description: 'Set taxes, fund services and labs, issue or retire treasury bonds.',
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!,
        b = books(f),
        n = monthlyIncome(g)
      const target = (b.budget.services + b.budget.grants) * n.colonies
      return html`<section class="instrument finance" data-panel="budget" style="--plate:#342b30;--mark:#ffda93">
        <div class="ticker"><h3>${f.name}</h3><small>${date(g.turn + 1)} forecast</small></div>
        ${figures(['Net mana', signed(n.credits)], ['Population', signed(n.growth)], ['Science', signed(n.science)])}
        <div class="card">
          <div class="ticker"><h3>Income tax</h3>${cash(n.taxes)}</div>
          ${rates(d, 'tax', 'Income tax')}
          <p>${fmt(n.payroll)} taxable wages. ${['Hive', 'Machine'].includes(b.society.rules.system) ? 'Drones receive supplies directly. Tax changes have no effect.' : 'Each 10 points above 10% costs one growth per world. Zero tax adds one.'}</p>
        </div>
        <div class="card">
          <div class="ticker"><h3>Services & facilities</h3>${cash(-n.services)}</div>
          ${rates(d, 'services', 'Public services')}
          <div class="ticker"><h3>Lab grants</h3>${cash(-n.grants)}</div>
          ${rates(d, 'grants', 'Lab grants')}
          <p>Every 2 mana per colony adds one biological growth or one science. Machine assembly needs staffed foundries. A negative mana or ore balance stops growth and halves science output.</p>
          <div class="ticker"><small>${n.colonies} worlds · Monthly bill</small><b>${fmt(target)} mana</b></div>
          ${n.closing < 0 || f.ore + n.ore < 0 ? html`<b class="loss">Projected shortage. Spending continues despite the deficit.</b>` : nothing}
        </div>
        <div class="card">
          <h3>Tax comparison</h3>
          <label>Alternative rate${indexedSelect(
            { label: 'Alternative rate' },
            choices.tax.map(t => t + '%'),
            choices.tax.indexOf(trialRate),
            i => {
              trialRate = choices.tax[i]!
              trial = undefined
              d.refresh()
            },
          )}</label>
          <button ?disabled=${trialRate === b.budget.tax || g.turn > Number.MAX_SAFE_INTEGER - 13 || f.extinct} @click=${() => {
            trial = compareTaxes(g, trialRate)
            source = g
            d.refresh()
          }}>Compare 12 months</button>
          ${
            f.extinct
              ? html`<p>Choose an active empire.</p>`
              : g.turn > Number.MAX_SAFE_INTEGER - 13
                ? html`<p>The calendar ends in less than a year.</p>`
                : trialRate === b.budget.tax
                  ? html`<p>Choose a different rate to compare.</p>`
                  : html`<p>Simulate two copies. Your live history stays unchanged.</p>`
          }
          ${trial && source === g ? projection(trial) : nothing}
        </div>
        <div class="card">
          <div class="ticker"><h3>Treasury bonds</h3><b>${b.debt / 100} / 10</b></div>
          ${figures(['Principal', b.debt], ['Interest / mo', n.interest], ['Cash less bonds', f.credits - b.debt])}
          ${track(b.debt, 1000)}
          <p>${fmt(f.credits)} mana available. Each bond costs 2 mana every month until repaid.</p>
          <div class="row">${(['Issue', 'Repay'] as const).map(
            action => html`<button
            ?disabled=${!!bondIssue(g, action)} @click=${() => d.edit(v => bond(v, action))}>${action} 100</button>`,
          )}</div>
          ${(['Issue', 'Repay'] as const).map(a => (bondIssue(g, a) ? html`<small>${bondIssue(g, a)}</small>` : nothing))}
        </div>
      </section>`
    },
  }
}

function exchangeApp(d: Desk): DesktopApp {
  let lots = 1
  let good: Commodity = 'Ore'
  return {
    id: 'market',
    title: 'Commodity Exchange',
    icon: 'swap',
    width: 442,
    description: 'Trade six goods with outside merchants and track prices for two years.',
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!,
        b = books(f),
        plans = forecast(g).plans,
        m = market(g, good, plans)
      const k = good
      const series =
        k === 'Ore'
          ? statements(b)
          : b.society.prices
              .flatMap(row => (row ? [{ turn: row.turn, price: row.asks[k] }] : []))
              .sort((a, b) => b.turn - a.turn)
      const preview = { turn: g.turn + 1, price: m.ask }
      const buy = quoteGoods(g, k, 'Buy', lots, plans),
        sell = quoteGoods(g, k, 'Sell', lots, plans)
      const label = k.toLowerCase()
      return html`<section class="instrument finance" data-panel="market" style="--plate:#3b2823;--mark:#ffbf87">
        <div class="ticker"><h3>Galactic spot market</h3><small>Mana per 10 ${label}</small></div>
        ${buttons(d, 'Commodity', commodities, commodities.indexOf(good), i => {
          good = commodities[i]!
        })}
        ${figures(['Bid · sell', m.bid], ['Ask · buy', m.ask], ['Net lots bought', signed(m.orders)])}
        ${k !== 'Energy' && policy(f).trade === 'Mercantilism' ? html`<small>Mercantilist port · add 4 mana per import lot, earn 1 extra mana per export lot. The order totals include these adjustments.</small>` : nothing}
        <div class="card">
          ${trend(series, preview, 'price', 'Ask price')}
          <div class="ticker"><small>Supply index ${fmt(m.supply)}</small><small>Demand index ${fmt(m.demand)}</small></div>
          <div style="display:flex;gap:2px;height:6px" aria-hidden="true"><i style="background:#82e6cb;flex:${m.supply}"></i><i style="background:var(--mark);flex:${m.demand}"></i></div>
          ${
            k === 'Energy'
              ? html`<p>${energyRule}</p>`
              : html`<p>${k === 'Ore' ? 'Mines supply ore for construction, foundries and fleets.' : 'Jobs, natural resources and household needs determine the market.'} Orders move this price until the next month.</p>`
          }
        </div>
        <div class="card">
          <div class="ticker"><h3>${f.name}</h3><small>${limits.lots - buy.volume} lots remaining</small></div>
          ${figures(['Mana', f.credits], [k, buy.stock])}
          <label>Order size
          ${indexedSelect(
            { label: 'Order size' },
            Array.from(
              { length: limits.lots },
              (_, i) => i + 1 + (i ? ' lots' : ' lot') + ' · ' + (i + 1) * 10 + ' ' + label,
            ),
            lots,
            i => {
              lots = i
              d.refresh()
            },
            1,
          )}</label>
          <div class="grid">${(['Buy', 'Sell'] as const).map(side => {
            const q = side === 'Buy' ? buy : sell
            return html`<div class="stack">
              <button class=${side === 'Buy' ? 'primary' : ''} ?disabled=${!!q.issue}
                @click=${() => d.edit(v => dealGoods(v, k, side, lots), side + ' · ' + signed(q.credits) + ' mana')}>${side} ${10 * lots} ${label}</button>
              <div class="ticker"><small>Mana</small>${cash(q.credits)}</div>
              ${q.issue ? html`<small class="loss">${q.issue}</small>` : html`<small>Leaves ${fmt(f.credits + q.credits)} mana and ${fmt(q.stock + q.units)} ${label}</small>`}
            </div>`
          })}</div>
        </div>
        <p>${k === 'Energy' ? 'Both purchases and sales count toward the same monthly limit as Treasury transfers.' : 'Each successive lot changes your quote by up to one mana. The displayed total includes the spread.'} Each empire can trade ${limits.lots} lots per commodity each month.</p>
      </section>`
    },
  }
}

function transitApp(d: Desk): DesktopApp {
  let sort = 0
  return {
    id: 'transit',
    title: 'Transit',
    icon: 'link',
    width: 461,
    description: 'Price tickets and compare traffic, capacity and margins across safe jump lanes.',
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!,
        { fare } = books(f).budget
      const lines = network(g, g.player),
        n = receipts(lines)
      const networkHub = lines[0]?.hub
      const fares = choices.fare.map(rate => receipts(rate === fare ? lines : network(g, g.player, rate)))
      const names = ['Profit', 'Demand', 'Hops']
      const margins = lines.map(l => ({ ...l, profit: l.tickets - l.running }))
      const by = (['profit', 'demand', 'distance'] as const)[sort]!
      margins.sort((a, b) => b[by] - a[by])
      return html`<section class="instrument finance" data-panel="transit" style="--mark:#8bdaff;--plate:#18344b">
        <div class="ticker"><h3>${f.name}</h3><small>${lines.length} ports · Monthly</small></div>
        ${figures(['Riders', n.passengers], ['Tickets', n.tickets], ['Line profit', signed(n.tickets - n.running)])}
        <div class="card">
          <h3>Ticket price · Mana</h3>
          ${rates(d, 'fare', 'Ticket price')}
          ${flow(fares.map((v, i) => [choices.fare[i] + ' mana · ' + fmt(v.passengers) + ' riders', v.tickets - v.running]))}
          <p>Bars compare monthly profit at each fare. Higher fares reduce demand. Trade districts and gardens attract visitors. Infrastructure and drives add seats.</p>
        </div>
        ${
          networkHub === undefined
            ? html`<p>No ports. Settling a system starts local service.</p>`
            : html`
          <div class="ticker"><h3>Hub · ${g.systems[networkHub]!.name}</h3><small>Costs ${fmt(n.running)} mana</small></div>
          <p>The most populous system runs local service and connects the other ports. Hostile fleets or colonies close lanes. Unprofitable routes pause automatically.</p>
          ${buttons(d, 'Sort ports by', names, sort, i => {
            sort = i
          })}
          ${margins.map(
            l => html`<div class="card">
            <div class="ticker"><strong>${g.systems[l.system]!.name}</strong>${cash(l.profit)}</div>
            <div class="ticker"><small>${l.status} ${l.distance > 0 ? '· ' + l.distance + ' hops' : ''}</small>
              <small>${l.passengers} / ${l.capacity} seats · ${l.demand} wanted</small></div>
            ${track(l.passengers, l.capacity)}
            <small>Fares ${fmt(l.tickets)} · Costs ${fmt(l.running)} · ${l.demand - l.passengers} unserved</small>
          </div>`,
          )}
        `
        }
      </section>`
    },
  }
}

function ledgerApp(d: Desk): DesktopApp {
  let filter = 0,
    period = 0,
    selection = -1
  return {
    id: 'ledger',
    title: 'General Ledger',
    icon: 'list',
    width: 505,
    description: 'Review individual transactions, construction costs and running balances.',
    view: () => {
      const g = d.game,
        id = g.factions[selection] ? selection : g.player,
        f = g.factions[id]!
      const filters = ['All entries', 'Operations', 'Construction', 'Market', 'Bonds', 'Scenario edits']
      const groups = [
        'Operations',
        'Settlement|Shipyard|Infrastructure',
        'Ore purchase|Ore sale|Goods purchase|Goods sale',
        'Bond issue|Bond repayment',
        'Scenario',
      ]
      const rows = journal(books(f)).filter(
        e =>
          (!filter || groups[filter - 1]!.split('|').includes(e.category)) &&
          (!period || g.turn - e.turn < [0, 1, 3, 12][period]!),
      )
      const inflow = rows.reduce((n, r) => n + Math.max(0, r.credits), 0)
      const outflow = rows.reduce((n, r) => n + Math.min(0, r.credits), 0)
      return html`<section class="instrument finance" data-panel="ledger" style="--plate:#242e43;--mark:#c1d3ff">
        <label>Account
          ${indexedSelect(
            { label: 'Ledger account' },
            g.factions.map(v => v.name),
            id,
            i => {
              selection = i
              d.refresh()
            },
          )}</label>
        <div class="grid">
          <label>Category${indexedSelect({ label: 'Category' }, filters, filter, i => {
            filter = i
            d.refresh()
          })}</label>
          <label>Period${indexedSelect(
            { label: 'Period' },
            ['All available', 'This month', 'Last 3 months', 'Last 12 months'],
            period,
            i => {
              period = i
              d.refresh()
            },
          )}</label>
        </div>
        ${figures(['Cash in', inflow], ['Cash out', -outflow], ['Net change', signed(inflow + outflow)])}
        <div class="ticker"><h3>${rows.length} entries</h3><b>Balance ${fmt(f.credits)} mana</b></div>
        <div class="card">
          ${
            !rows.length
              ? html`<p>${filter || period ? 'No entries match this selection.' : 'No transactions yet. Advance a month or place an order to begin.'}</p>`
              : html`
          <div class="journal">
            <small>Newest first</small><small style="text-align:right">Change</small><small style="text-align:right">Balance</small>
            ${rows.map(
              r => html`<div class="entry">
              <div><small>${date(r.turn)}</small><b>${r.category}</b>${r.category === 'Operations' ? nothing : html`<small>${r.memo}</small>`}</div>
              <div class="amount">${cash(r.credits)}<small>${r.category.startsWith('Goods') ? (r.credits > 0 ? 'Sold' : 'Bought') : signed(r.ore) + ' ore'}</small></div>
              <b class="amount">${fmt(r.balance)}</b>
            </div>`,
            )}
          </div>`
          }
        </div>
        <small>The latest ${limits.entries} transactions are retained. Totals cover the rows shown. Each balance includes every transaction up to that point.</small>
      </section>`
    },
  }
}

function censusApp(d: Desk): DesktopApp {
  let sort = 0,
    scope = 0,
    first = 0
  return {
    id: 'census',
    title: 'Census',
    icon: 'layers',
    width: 474,
    description: 'Rank empires or colonies by output, resources, growth and population.',
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!
      const fields = ['Population', 'Growth', 'Mana', 'Ore', 'Science']
      const next = forecast(g),
        { accounts: all, plans } = next
      const empires = g.factions.map((side, i) => {
        const y = all[i]!
        return {
          inspect: () => {
            d.realm = i
            d.person = -1
            d.titleIndex = 0
            d.open?.('economy')
          },
          name: side.name,
          detail: side.extinct
            ? 'Dissolved'
            : books(side).society.rules.system +
              ' · ' +
              y.colonies +
              ' worlds · ' +
              y.employed +
              ' working · ' +
              y.supplied +
              '% supplied',
          color: side.color,
          values: [y.population, y.growth, y.credits, y.ore, y.science],
        }
      })
      const plan = plans[g.player]!
      const colonies = plan.colonies.map(c => {
        const { p, work } = c
        const y = planetAccount(g, c.system, c.planet, next)!
        return {
          inspect: () => {
            d.select(c.system, c.planet)
            d.open?.('realm')
          },
          name: p.name,
          detail:
            g.systems[c.system]!.name +
            ' · ' +
            p.focus +
            ' · ' +
            p.population +
            '/' +
            housing(p, f) +
            ' housed · ' +
            work.employed +
            ' employed · ' +
            work.idle +
            ' idle',
          color: f.color,
          values: [p.population, y.growth, y.credits, y.ore, y.science],
        }
      })
      const rows = scope ? colonies : empires
      rows.sort((a, b) => b.values[sort]! - a.values[sort]!)
      const start = first < rows.length ? first : 0
      const highest = rows.reduce((n, r) => Math.max(n, Math.abs(r.values[sort]!)), 0)
      return html`<section class="instrument finance" data-panel="census" style="--plate:#33244d;--mark:#d8baff">
        ${buttons(d, 'Census scope', ['All empires', 'Own colonies'], scope, i => {
          scope = i
          first = 0
        })}
        <div class="ticker"><h3>${scope ? f.name : 'Galaxy'} · ${rows.length} ${scope ? 'worlds' : 'empires'}</h3>
          <small>${fmt(rows.reduce((n, r) => n + r.values[0]!, 0))} residents</small></div>
        <label>Rank by${indexedSelect({ label: 'Rank by' }, fields, sort, i => {
          sort = i
          first = 0
          d.refresh()
        })}</label>
        <p>${scope ? 'Local balances include tax, buildings, public spending and the owner’s garrison.' : 'Monthly net output includes trade, transit and all recurring expenses.'}</p>
        ${!rows.length ? html`<p>No colonies in this empire.</p>` : nothing}
        ${rows.slice(start, start + 12).map(
          (r, i) => html`<div class="card" style="border-left:3px solid ${r.color}">
          <div class="ticker"><strong>${start + i + 1} · ${r.name}</strong><b class=${ink(r.values[sort]!)}>${fmt(r.values[sort]!)} ${fields[sort]}</b></div>
          <span class=${ink(r.values[sort]!)}>${track(r.values[sort]!, highest)}</span>
          <small>${r.detail}</small>
          <button @click=${r.inspect}>${scope ? 'Realm & pops' : 'Empire ledger'}</button>
          <div class="ticker mono"><span>Pop ${fmt(r.values[0]!)} (${signed(r.values[1]!)})</span>
            <span>Mana ${signed(r.values[2]!)}</span><span>Ore ${signed(r.values[3]!)}</span><span>Sci ${signed(r.values[4]!)}</span></div>
        </div>`,
        )}
        ${
          rows.length > 12
            ? html`<div class="row">
          <button ?disabled=${!start} @click=${() => {
            first = start - 12
            d.refresh()
          }}>Previous 12</button>
          <button ?disabled=${start + 12 >= rows.length} @click=${() => {
            first = start + 12
            d.refresh()
          }}>Next 12</button>
        </div>`
            : nothing
        }
      </section>`
    },
  }
}

export function financeApps(d: Desk): DesktopApp[] {
  return [treasury(d), budgetApp(d), exchangeApp(d), transitApp(d), ledgerApp(d), censusApp(d)]
}
