import { html, nothing, svg } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { date, type Desk, type Galaxy } from '@4xsimulator/sdk/model'
import { advance } from '@4xsimulator/sdk/campaign'
import { monthlyIncome } from '@4xsimulator/sdk/economy'
import { setBudget } from '@4xsimulator/sdk/finance'
import { buttons, figures, flow, signed, track } from '@4xsimulator/sdk/finance-ui'
import { empire } from '@4xsimulator/sdk/society-ui'
import { profiles, society, supplyPlans, type Plan } from '@4xsimulator/sdk/society'
import {
  castes,
  charter,
  constitution,
  constitutions,
  customs,
  governments,
  mandates,
  policy,
  ranks,
  reform,
  regimes,
  titleRate,
  titles,
  vote,
  workingRules,
  type Regime,
  type Totals,
} from '@4xsimulator/sdk/institutions'

const fmt = (n: number) => n.toLocaleString('en-US')
function nameField(label: string, value: string, change: (name: string) => void) {
  return html`<label>${label}<input type="text" required maxlength="48" .value=${value} @change=${(
    event: Event,
  ) => {
    const input = event.target as HTMLInputElement
    const v = input.value.trim()
    input.value = v || value
    if (v && v !== value) change(v)
  }} @keydown=${(event: KeyboardEvent) => {
    if (event.key === 'Enter') (event.currentTarget as HTMLInputElement).blur()
  }}></label>`
}
function splitBar(t: Totals) {
  const amounts = [t.public, t.crown + t.companies, t.investors, t.dividend + t.clinics + t.labs]
  const labels = ['Public', 'Titled', 'Owners', 'Council / fund']
  const colors = ['#85d5ff', '#ffcd81', '#f8a6c1', '#73e4be']
  return html`<div class="stack">
    <div class="ticker"><h3>Commercial surplus</h3><b>${fmt(t.gross)} cr</b></div>
    <div style="display:flex;border-radius:3px;height:12px;overflow:hidden;background:#abc4de26">
      ${amounts.map((n, i) => html`<span title=${labels[i] + ' · ' + n + ' cr'} style="flex:${n};background:${colors[i]}"></span>`)}
    </div>
    <div class="ticker">${amounts.map((n, i) => html`<small style="color:${colors[i]}">${labels[i]} ${fmt(n)}</small>`)}</div></div>`
}
function council(d: Desk, plan: Plan) {
  const f = d.game.factions[d.game.player]!,
    v = policy(f)
  return html`<div class="card">
    <div class="ticker"><h3>Floor vote</h3><strong>${plan.result.winner} leads</strong></div>
    <p>Each working-age resident has one vote. Choose each bloc’s position. Ties favor the first listed motion.</p>
    ${ranks.map(
      i => html`<div class="ticker"><b>${constitutions.Marxism.classes[i]}</b><small>${fmt(plan.classes[i])} votes</small></div>
      ${buttons(d, 'Bloc ' + (i + 1), mandates, mandates.indexOf(v.ballot[i]), j => d.edit(g => vote(g, i, mandates[j]!)))}`,
    )}
    ${flow(mandates.map((m, i) => [m, plan.result.counts[i]!]))}
    <small>Dividends return surplus to residents. Clinics add one growth at two credits per colony. Research converts each two credits into one science.</small>
  </div>`
}
function interfaceFor(d: Desk, plan: Plan) {
  const g = d.game,
    f = g.factions[g.player]!,
    v = policy(f),
    t = plan.households.totals
  const rate = (key: 'capture' | 'automation' | 'fee', label: string) =>
    numberField(
      label,
      v[key],
      0,
      100,
      'Whole numbers from 0 to 100',
      n => d.edit(g => reform(g, { [key]: n })),
      true,
    )
  const fees = rate('fee', 'Service price index')
  const automation = rate('automation', 'Automation %')
  const payout = rate('capture', 'Owner share %')
  const board = html`<div class="grid">${payout}${automation}</div>`
  switch (constitution(v.regime).screen) {
    case 'council':
      return html`${council(d, plan)}${automation}`
    case 'investor':
      return html`<div class="card">
      <div class="ticker"><h3>Distribution to capital</h3><strong>${fmt(t.investors + t.fees)} cr</strong></div>
      ${flow([
        ['Dividends to owners', t.investors],
        ['Housing rent', t.fees],
        ['Public share', t.public],
      ])}
      ${board}${rate('fee', 'Housing rent index')}
      <small>Wages by tier · 2 / 5 / 10 cr. Automation raises throughput and reduces production jobs.</small></div>`
    case 'fund':
      return html`<div class="card">
      <div class="ticker"><h3>The dividend statement</h3><b class="${t.dividend >= t.fees ? 'gain' : 'loss'}">${signed(t.dividend - t.fees)} cr</b></div>
      ${flow([
        ['Social dividend', t.dividend],
        ['Subscriptions', -t.fees],
      ])}
      <p>${t.dividend > 0 && t.fees > t.dividend ? 'Subscription charges consume the entire payout and reach into wages.' : 'Compare the common payout with the fees residents actually pay.'}</p>
      <div class="grid">${automation}${rate('capture', 'Trustee share %')}</div>${rate('fee', 'Subscription index')}
      <button @click=${() => d.edit(g => reform(g, { capture: 0, fee: 0 }))}>Make access universal</button></div>`
    case 'platform':
      return html`<div class="card">
      <h3>Identity network</h3>
      ${figures(['Paid licenses', t.workers - t.excluded], ['Locked out', t.excluded], ['Owner income', t.fees + t.investors])}
      ${track(t.workers - t.excluded, t.workers)}
      <p>One login controls work and services. License prices rise with colony size until 200 residents.</p>
      ${board}${rate('fee', 'License index')}</div>`
    case 'franchise':
      return html`<div class="card">
      <h3>Private city invoice</h3>
      ${['Road tolls', 'Water franchise', 'Emergency cover'].map((label, i) => html`<div class="ticker"><span>${label}</span><b class="mono">${fmt(Math.floor(t.billed / 3) + (i < t.billed % 3 ? 1 : 0))} cr</b></div>`)}
      <div class="ticker statement"><b>Unpaid charges</b><b class="loss">${fmt(t.billed - t.fees)} cr</b></div>
      ${fees}${board}
      <button @click=${() => d.edit(g => setBudget(g, { tax: 0, services: 0 }))}>Abolish income tax and public services</button>
      <p>Income tax ${f.finance!.budget.tax}% · public services ${f.finance!.budget.services} cr per colony. The Budget app can restore either.</p></div>`
    case 'company':
      return html`<div class="card"><h3>Letters patent</h3>
      ${figures(['Held colonies', plan.colonies.filter(c => c.p.charter).length], ['Title income', t.companies], ['Directors', t.investors])}
      <p>Use Title Registry to grant a named company the rights to a colony’s commercial income.</p>${board}${fees}</div>`
    default:
      return html`<div class="card"><h3>Public remittance</h3><p>Commerce returns to the treasury after any crown or company claims. Choose another constitution for its control panel.</p>${board}${fees}</div>`
  }
}
function run(g: Galaxy, alternative?: Regime) {
  const copy = structuredClone(g)
  if (alternative) reform(copy, { regime: alternative })
  advance(copy, 12)
  const f = copy.factions[copy.player]!
  const year = society(f).institutions.history.filter(x => x && x.turn > g.turn)
  const sum = (k: keyof Totals) => year.reduce((n, x) => n + x!.totals[k], 0)
  return [
    monthlyIncome(copy).population,
    f.credits,
    sum('net'),
    sum('fees'),
    sum('investors'),
    sum('excluded'),
  ]
}
function politicalApp(d: Desk): DesktopApp {
  let other: Regime = 'Capitalism'
  let comparison: { g: Galaxy; a: number[]; b: number[] } | undefined
  return {
    id: 'politics',
    title: 'Political Economy',
    icon: 'sliders',
    width: 478,
    description: 'Compare capitalism, Marxism, monarchy, mercantilism, castes and platform societies.',
    closed() {
      comparison = undefined
    },
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!,
        v = policy(f)
      const plan = supplyPlans(g)[g.player]!,
        profile = constitutions[v.regime]
      const t = plan.households.totals
      const sample = comparison?.g === g ? comparison : undefined
      return html`<section class="instrument finance" data-panel="politics" style="--mark:${profile.accent};--plate:#232638">
        ${empire(d)}
        ${
          f.extinct
            ? html`<small>Choose an active empire.</small>`
            : html`
        ${buttons(d, 'Constitution', regimes, regimes.indexOf(v.regime), i => d.edit(v => reform(v, { regime: regimes[i]! })))}
        <div class="ticker"><h2 style="margin:0;color:var(--mark)">${profile.banner}</h2><small>${date(g.turn + 1)}</small></div>
        <div style="border-left:3px solid var(--mark);padding-left:10px;line-height:1.45;font:italic 16px/1.4 Georgia,serif">${profile.critique}</div>
        ${splitBar(t)}
        ${interfaceFor(d, plan)}
        <div class="card">
          <h3>Government</h3>
          ${buttons(d, 'Government', governments, governments.indexOf(v.government), i => d.edit(g => reform(g, { government: governments[i]! })))}
          ${
            v.government === 'Monarchy'
              ? html`${nameField('Royal house', v.dynasty, dynasty => d.edit(g => reform(g, { dynasty })))}
            <p>${v.dynasty} takes the first fifth of each colony’s commercial surplus, rounded up. ${fmt(t.crown)} cr goes to the royal purse next month.</p>`
              : nothing
          }
          <h3>Trade policy</h3>
          ${buttons(d, 'Trade policy', customs, customs.indexOf(v.trade), i => d.edit(g => reform(g, { trade: customs[i]! })))}
          <p>Protected ports charge 4 cr per import lot and earn 1 extra cr per export lot. A protected seller earns 7 cr from an open trade partner. A protected partner pays only 3 cr.</p>
          <h3>Class mobility</h3>
          ${buttons(d, 'Class mobility', castes, castes.indexOf(v.caste), i => d.edit(g => reform(g, { caste: castes[i]! })))}
          <small>${v.caste === 'Hereditary' ? 'Inherited castes keep their class shares. Training cannot move anyone between tiers.' : 'Local follows Economic Systems. Open allows at least two class transfers per colony.'} Current limit ${workingRules(f).training}.</small>
        </div>
        <div class="card">
          <h3>Run the same year twice</h3>
          <label>Alternative constitution${indexedSelect(
            { label: 'Alternative constitution' },
            regimes,
            regimes.indexOf(other),
            i => {
              other = regimes[i]!
              comparison = undefined
              d.refresh()
            },
          )}</label>
          <button class="primary" ?disabled=${g.turn > Number.MAX_SAFE_INTEGER - 13} @click=${() => {
            comparison = { g, a: run(g), b: run(g, other) }
            d.refresh()
          }}>Compare constitutions</button>
          ${
            sample
              ? html`<div class="journal"><span>Year end</span><b>Current</b><b>${other}</b>
            ${[
              'Population',
              'Treasury',
              'Net income · year',
              'Private fees · year',
              'Investors · year',
              'Excluded person-months',
            ].map(
              (name, i) => html`<div class="entry"><span>${name}</span>
              <span class="amount">${fmt(sample.a[i]!)}</span><span class="amount">${fmt(sample.b[i]!)}</span></div>`,
            )}</div>`
              : nothing
          }
          <p>Both trials keep government, mobility, titles, trade policy and the labor system. The alternative loads its own fee and automation defaults.</p>
        </div>`
        }
      </section>`
    },
  }
}

function householdApp(d: Desk): DesktopApp {
  let chart = 0
  return {
    id: 'households',
    title: 'Household Accounts',
    icon: 'calculator',
    width: 464,
    description: 'Trace wages, subscriptions, excluded residents and commercial income by class.',
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!,
        v = policy(f),
        s = society(f)
      const profile = constitutions[v.regime],
        classes = profile.classes ?? profiles[s.rules.system].classes
      const plan = supplyPlans(g)[g.player]!
      const { totals: t, rows } = plan.households
      const series = ['net', 'fees', 'excluded', 'dividend'] as const
      const key = series[chart]!
      const history = s.institutions.history.flatMap(r => (r ? [r] : [])).sort((a, b) => a.turn - b.turn)
      const peak = Math.max(0, ...history.map(row => row.totals[key]))
      const ceiling = Math.max(1, peak)
      const dx = 344 / Math.max(history.length, 1)
      return html`<section class="instrument finance" data-panel="households" style="--mark:${profile.accent};--plate:#172d39">
        ${empire(d)}
        <div class="ticker"><h3>${v.regime} · ${date(g.turn + 1)}</h3><small>Next month</small></div>
        ${figures(['Take-home', t.net], ['Fees paid', t.fees], ['Priced out', t.excluded])}
        <div class="card">
          <div class="ticker"><h3>Who gets paid?</h3><small>Credits</small></div>
          ${flow([
            ['Gross wages', t.wages],
            ['Social dividend', t.dividend],
            ['Income tax', -t.taxes],
            [profile.service, -t.fees],
          ])}
          <div class="ticker statement"><b>After tax and fees</b><strong>${fmt(t.net)} cr</strong></div>
          <small>Private charges consume ${Math.round((100 * t.fees) / Math.max(1, t.net + t.fees))}% of disposable earnings. ${fmt(t.billed - t.fees)} cr remains unpaid.</small>
        </div>
        <div class="card">
          <div class="ticker"><h3>${v.caste === 'Hereditary' ? 'Castes' : 'Classes'} · net income</h3><small>${t.displaced} jobs automated</small></div>
          ${rows.map(
            (r, i) => html`<div class="stack">
            <div class="ticker"><b>${classes[i]} · ${fmt(r.count)}</b><b class="amount">${fmt(r.net)} cr</b></div>
            <span style="color:${['#88e9d2', '#8cc5ff', '#ffcd89'][i]}">${track(r.net, t.net)}</span>
            <div class="ticker"><small>${r.count ? (r.net / r.count).toFixed(2) : '0'} cr per member · ${fmt(r.fees)} cr fees</small>
            <small class=${r.excluded ? 'danger' : ''}>${fmt(r.excluded)} priced out</small></div></div>`,
          )}
        </div>
        <div class="card">
          <h3>Last 24 settlements</h3>
          ${buttons(d, 'Household chart', ['Income', 'Fees', 'Exclusion', 'Dividend'], chart, i => {
            chart = i
          })}
          ${
            history.length
              ? html`<svg role="img" aria-label=${key + ' by month'} viewBox="0 0 350 90" class="trace">
            ${[7, 43, 80].map(y => svg`<path d="M2 ${y}H348" stroke="#a9ccee30"/>`)}
            ${history.map((row, i) => {
              const h = (76 * row.totals[key]) / ceiling
              return svg`<rect x=${3 + dx * i} y=${80 - h} width=${Math.max(2, dx - 3)} height=${h} rx="2" fill="var(--mark)">
                <title>${date(row.turn)} · ${row.regime} · ${fmt(row.totals[key])}</title></rect>`
            })}
          </svg><div class="ticker"><small>${date(history[0]!.turn)}</small><small>Peak ${fmt(peak)}</small><small>${date(history.at(-1)!.turn)}</small></div>`
              : html`<small>Advance one month for actuals.</small>`
          }
        </div>
        <div class="card">
          ${splitBar(t)}
          ${flow([
            ['Public share', t.public],
            ['Crown purse', t.crown],
            ['Title holders', t.companies],
            ['Investors', t.investors],
            ['Dividends', t.dividend],
            ['Clinics', t.clinics],
            ['Research', t.labs],
          ])}
        </div>
        <small>Fees come out of household income. The commercial surplus is a separate account. Each class pools its cash. Unpaid fees estimate how many members lose access. Public services soften the effect on growth.</small>
      </section>`
    },
  }
}
function registryApp(d: Desk): DesktopApp {
  let holder = 'Meridian Navigation Company',
    rank = 1
  return {
    id: 'charters',
    title: 'Title Registry',
    icon: 'star',
    width: 456,
    description: 'Grant or revoke corporate baronies, counties and duchies on colonies.',
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!,
        v = policy(f)
      const plan = supplyPlans(g)[g.player]!,
        colonies = plan.colonies
      const i = Math.max(
        0,
        colonies.findIndex(c => c.system === d.system && c.planet === d.planet),
      )
      const c = colonies[i]
      if (!c)
        return html`<section class="instrument finance" data-panel="charters">${empire(d)}<p>Choose an empire with a settled world.</p></section>`
      const current = c.p.charter
      const claims = colonies.flatMap((c, j) =>
        c.p.charter ? [{ c, title: c.p.charter, paid: plan.accounts[j]!.totals.companies }] : [],
      )
      return html`<section class="instrument finance" data-panel="charters" style="--mark:#f7cd88;--plate:#332736">
        ${empire(d)}
        <div class="ticker"><h3>${v.government === 'Monarchy' ? v.dynasty : 'Civil registry'}</h3><small>${claims.length} grants in force</small></div>
        ${figures(['Crown / mo', plan.households.totals.crown], ['Companies / mo', plan.households.totals.companies])}
        <label>Territory${indexedSelect(
          { label: 'Territory' },
          colonies.map(c => c.p.name + ' · ' + (c.p.charter?.rank ?? 'Unassigned')),
          i,
          j => d.select(colonies[j]!.system, colonies[j]!.planet),
        )}</label>
        ${
          current
            ? html`<div class="card">
          <h3>${current.rank} of ${c.p.name}</h3>
          <strong>${current.holder}</strong>
          <p>${titleRate(current)}% after the crown · ${fmt(current.receipts ?? 0)} cr collected under this grant</p>
          <button @click=${() => d.edit(v => charter(v, c.system, c.planet, null))}>Revoke title</button>
        </div>`
            : nothing
        }
        <div class="card">
          <h3>New letters patent</h3>
          ${nameField('Corporate holder', holder, name => {
            holder = name
          })}
          ${buttons(d, 'Title rank', titles, rank, i => {
            rank = i
          })}
          <p>The grant adds two credits of trade before shortages. The holder receives ${(rank + 1) * 10}% of local commercial surplus after the crown. Residents also face a concession charge of ${((rank + 1) / 10).toFixed(1)} cr per working-age member.</p>
          <button class="primary" @click=${() => d.edit(v => charter(v, c.system, c.planet, { holder, rank: titles[rank]! }))}>${current ? 'Replace title' : 'Grant title'}</button>
          <small>The title follows the land through changes of government or ownership. A replacement starts a new account.</small>
        </div>
        ${claims.map(
          ({ c, title, paid }) => html`<button class="stack" @click=${() => d.select(c.system, c.planet)}>
          <span class="ticker"><b>${title.rank} of ${c.p.name}</b><strong>${paid} cr / mo</strong></span>
          <small>${title.holder} · collected ${fmt(title.receipts ?? 0)} cr</small></button>`,
        )}
      </section>`
    },
  }
}
export function institutionApps(d: Desk): DesktopApp[] {
  return [politicalApp(d), householdApp(d), registryApp(d)]
}
