import { settlePod } from '@4xsimulator/sdk/colonies'
import { speedLabel } from '@4xsimulator/sdk/fleet'
import { delight } from '@4xsimulator/sdk/voyages'
import { podPanel } from '@4xsimulator/sdk/colony-ui'
import { climateStatus } from '@4xsimulator/sdk/works'
import { deposits, society } from '@4xsimulator/sdk/society'
import { books, setReserves, tax } from '@4xsimulator/sdk/finance'
import { html, nothing } from 'lit'
import { indexedSelect, toggleButton } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { icon } from '@waterfallsim/studio/ui/icons'
import { economies, research, note, type Desk, type Planet } from '@4xsimulator/sdk/model'
import {
  forecast,
  focusOutput,
  growth,
  housing,
  monthlyIncome,
  planetAccount,
  researchCost,
  setFocus,
  setProject,
  troopTrade,
  upgrade,
  upgradeCost,
  upgradeIssue,
} from '@4xsimulator/sdk/economy'

function selectors(d: Desk) {
  const { game: g, system, planet } = d
  const stations = new Set(g.fleets.filter(f => f.owner === g.player).map(f => f.at))
  const systems = g.systems.map((s, id) => {
    const count = s.planets.filter(p => p.owner === g.player).length
    return s.name + (count ? ' · ' + count + ' owned' : '') + (stations.has(id) ? ' · fleet' : '')
  })
  const planets = g.systems[system]!.planets.map(
    p => p.name + (p.owner === g.player ? ' · owned' : p.owner < 0 ? ' · open' : ' · foreign'),
  )
  return html`<div class="grid">
    <label>System${indexedSelect({ label: 'Colony system' }, systems, system, i => d.select(i))}</label>
    <label>Planet${indexedSelect({ label: 'Colony planet' }, planets, planet, i => d.select(system, i))}</label>
  </div>`
}

function development(d: Desk, p: Planet, next: ReturnType<typeof forecast>) {
  const { game: g, system, planet } = d
  const f = next.factions[p.owner]!
  if (f.extinct) return html`<p>This empire has dissolved.</p>`
  const issue = upgradeIssue(g, system, planet)
  const cost = upgradeCost(p)
  const capacity = housing(p, f)
  const plan = next.plans[p.owner]!
  const colony = plan.colonies.find(c => c.p === p)
  const columns =
    'display:grid;grid-template-columns:1.45fr 1fr .7fr 1fr;align-items:center;text-align:right;gap:3px;padding:5px 8px'
  return html`<div class="card">
    <div class="row">
      <strong>Population ${p.population} / ${capacity}</strong>
      <small>${signed(growth(p, f, colony))} per month</small>
    </div>
    <progress aria-label="Housing occupied" value=${p.population} max=${capacity}
      style="width:100%;accent-color:var(--mark)"></progress>
    ${colony ? html`<small>${colony.work.employed} working · ${colony.work.idle} idle · ${signed(colony.migration)} migration · ${plan.report.supplied}% supplied</small>` : nothing}
    <h3>Monthly production</h3>
    <small style=${columns}><span style="text-align:left">Focus</span><span>Mana</span><span>Ore</span><span>Science</span></small>
    ${economies.map(focus => {
      const y = focusOutput(g, system, planet, focus, next)
      return html`<button style=${columns} aria-pressed=${focus === p.focus}
        aria-label=${`${focus} · ${y.credits} mana, ${y.ore} ore, ${y.science} science`}
        @click=${() => {
          if (p.focus !== focus) d.edit(g => setFocus(g, system, planet, focus))
        }}>
        <span style="text-align:left">${focus}</span>
        <span class="mono">${y.credits}</span><span class="mono">${y.ore}</span><span class="mono">${y.science}</span>
      </button>`
    })}
    <p>Choose a focus. Gross output includes ${troopTrade(p)} mana from local trade. Facilities and upkeep are separate. Income tax adds ${tax(p, f)} mana at ${books(f).budget.tax}%.</p>
  </div>
  <div class="card">
    <h3>Infrastructure · ${p.level} / 10</h3>
    ${
      p.level < 10
        ? html`
      <p>Each level adds output, 20 housing and stronger defenses. ${f.name} pays even if reserves run out.</p>
      <button class="primary" ?disabled=${!!issue}
        @click=${() => d.edit(g => upgrade(g, system, planet))}>
        Upgrade · ${cost.credits} mana · ${cost.ore} ore
      </button>`
        : nothing
    }
    ${issue ? html`<p>${issue}</p>` : nothing}
  </div>`
}

function frontier(d: Desk, p: Planet) {
  const { game: g, system, planet } = d
  const f = g.factions[g.player]!
  if (f.extinct) return html`<p>Choose an active empire to establish a colony.</p>`
  // Rehearse the same purchase as the pod panel, including a sealed habitat
  // if required. This keeps its cost, debt effects and local output together.
  const draft = structuredClone(g)
  settlePod(draft, system, planet, g.player, undefined, true)
  const after = draft.factions[g.player]!
  const y = planetAccount(draft, system, planet)!
  return html`<div class="card">
    <h3>Settlement forecast · ${p.focus}</h3>
    <strong>${f.species} · ${climateStatus(p, f, g.systems[system])}</strong>
    <p>Local balance · ${signed(y.credits)} mana · ${signed(y.ore)} ore · ${signed(y.science)} science per month</p>
    <p>Housing ${housing(p, f)} · Buy a pod to settle immediately, even without a fleet.</p>
    <small class=${after.credits < 0 || after.ore < 0 ? 'danger' : ''}>
      After purchase · ${after.credits} mana · ${after.ore} ore
      ${after.credits < 0 || after.ore < 0 ? ' · Debt halts growth.' : ''}
    </small>
  </div>
  ${podPanel(d)}`
}

function colonies(d: Desk) {
  const { game: g, system, planet } = d
  const p = g.systems[system]!.planets[planet]!
  const empire = p.owner < 0 ? g.player : p.owner
  const f = g.factions[empire]!
  const next = forecast(g)
  const income = next.accounts[empire]!
  return html`<section class="instrument" data-panel="colonies" style="--mark:#d6efa2;--plate:#193233">
    <div class="card">
      <div class="row"><strong>${f.name}</strong><small>${income.colonies} settled</small></div>
      <div class="row">
        <span class="mono">${f.credits} mana <strong>${signed(income.credits)}</strong></span>
        <span class="mono">${f.ore} ore <strong>${signed(income.ore)}</strong></span>
      </div>
      <small>Monthly balances include tax, transit, trade and expenses.</small>
    </div>
    ${selectors(d)}
    <div>
      <h2>${p.name}</h2>
      <p>${p.climate} · Size ${p.size} · Ore richness ${p.richness} / 5</p>
      <small>${Object.entries(deposits(p))
        .map(([key, n]) => key + ' ' + n)
        .join(' · ')}</small>
    </div>
    ${p.owner >= 0 ? development(d, p, next) : frontier(d, p)}
  </section>`
}

const benefits = {
  Drives: 'At levels 4 and 8, fleets gain one extra jump per month.',
  Weapons: 'Each level adds 10% of base power to fleet strength.',
  Habitats: 'Each level adds 25 housing per world and cuts settlement costs by 3 mana and 2 ore.',
}

function laboratory(d: Desk) {
  const g = d.game
  const f = g.factions[g.player]!
  const income = monthlyIncome(g)
  return html`<section class="instrument" data-panel="research" style="--mark:#c9bcff;--plate:#272444">
    <div class="card">
      <div class="row">${icon('atom', 22)} <strong>${f.name}</strong></div>
      <div class="row"><span class="mono">${f.science} science</span><strong>+${income.science} per month</strong></div>
      <p>Science carries over when you switch projects. Complete one level per month at most.</p>
    </div>
    ${research.map(project => {
      const level = f.tech[project]
      const complete = level === 10
      const active = f.project === project && !complete
      const cost = researchCost(level)
      const months =
        f.science >= cost && income.colonies
          ? 1
          : income.science
            ? Math.max(1, Math.ceil((cost - f.science) / income.science))
            : 0
      return html`<div class="card">
        <div class="row">
          <strong>${project} · ${level} / 10</strong>
          <span style="margin-left:auto" class="mono">${complete ? 'Complete' : months ? months + ' mo' : 'No output'}</span>
        </div>
        <p>${
          project === 'Drives' && (f.crossing ?? 1) > 1
            ? 'Fleet speed · ' +
              speedLabel(f) +
              '. Levels 4 and 8 each add one drive point. Every two extra points shorten a crossing by one month, down to two months.'
            : benefits[project]
        }</p>
        ${
          complete
            ? nothing
            : html`
          <progress aria-label=${project + ' science'} value=${Math.min(cost, f.science)} max=${cost}
            style="width:100%;accent-color:var(--mark)"></progress>
          <div class="row">
            ${toggleButton(
              { text: active ? 'Researching ' + project : 'Study ' + project, pressed: active },
              () => {
                if (!active) d.edit(g => setProject(g, project))
              },
            )}
            <small>${cost} science for level ${level + 1}</small>
          </div>`
        }
      </div>`
    })}
    <p>At level 10, research moves to the next unfinished field.</p>
  </section>`
}

function signed(value: number) {
  return value > 0 ? '+' + value : value < 0 ? '−' + Math.abs(value) : '0'
}

function resource(label: string, reserve: number, net: number, expense: number) {
  const gross = net + expense
  const scale = Math.max(1, gross, expense)
  const debt = reserve < 0
  const alert = debt || net < 0
  const outlook =
    net < 0 && !debt
      ? 'Debt in ' + (Math.floor(reserve / -net) + 1) + ' mo'
      : debt && net > 0
        ? 'Clears in ' + Math.ceil(-reserve / net) + ' mo'
        : debt
          ? 'In debt'
          : 'In reserve'
  return html`<div class="card">
    <h3>${label}</h3>
    <span class="mono" style="font-size:16px;color:${debt ? '#ffad92' : '#fff'}">${reserve}</span>
    <small class=${alert ? 'danger' : ''}>${outlook}</small>
    <div aria-hidden="true" style="display:grid;gap:3px;background:#deffff10;border-radius:2px;overflow:hidden">
      <i style="height:6px;background:#83f3df;width:${(gross / scale) * 100}%"></i>
      <i style="height:6px;background:#ffad92;width:${(expense / scale) * 100}%"></i>
    </div>
    <small style="color:#83f3df">Output ${gross}</small>
    <small style="color:#ffad92">Expenses ${expense}</small>
    <span class="mono" style="color:${net < 0 ? '#ffad92' : '#83f3df'}">${signed(net)} / mo</span>
  </div>`
}

function ledger(d: Desk): DesktopApp {
  // Freeze only the field being typed while the other balances keep advancing.
  let typing: { id: number; key: string; value: number } | undefined
  return {
    id: 'economy',
    title: 'Economy',
    icon: 'calculator',
    width: 455,
    description: 'Compare earnings, garrison and fleet upkeep, debt and reserves for every empire.',
    closed() {
      typing = undefined
    },
    view() {
      const g = d.game
      const i = d.realm !== undefined && g.factions[d.realm] ? d.realm : g.player,
        f = g.factions[i]!
      const y = monthlyIncome(g, i)
      const debt = f.credits < 0 || f.ore < 0
      const editor = (key: 'credits' | 'ore' | 'science', label: string) => html`
        <div @focusin=${() => {
          typing = { id: i, key, value: f[key] }
        }}
          @focusout=${() => {
            typing = undefined
            d.refresh()
          }}>
          ${numberField(
            label,
            typing?.id === i && typing.key === key ? typing.value : f[key],
            key === 'science' ? 0 : -1e9,
            1e9,
            'Set the balance immediately. Enter a whole number.',
            n =>
              d.edit(draft => {
                const side = draft.factions[i]!
                if (key === 'science') side.science = n
                else setReserves(draft, i, key === 'credits' ? n : side.credits, key === 'ore' ? n : side.ore)
                note(draft, f.name + ' · ' + label + ' set to ' + n + '.')
              }),
            true,
          )}
        </div>`
      const row = (label: string, credits: number, ore: number) => html`
        <span>${label}</span><span class="mono" style="text-align:right">${signed(credits)}</span>
        <span class="mono" style="text-align:right">${signed(ore)}</span>`
      return html`<section class="instrument" data-panel="economy" style="--plate:#243238;--mark:#ffd99a">
        <label>Empire ledger${indexedSelect(
          { label: 'Empire ledger' },
          g.factions.map(v => v.name + (v.extinct ? ' · dissolved' : '')),
          i,
          id => {
            d.realm = id
            d.person = -1
            d.titleIndex = 0
            d.refresh()
          },
        )}</label>
        <small>${f.vault?.[0] ?? 0} gold in the vault · Expedition luxuries add ${delight(f)} mana per colony.</small>
        ${books(f).debt ? html`<small>Bonds outstanding · ${books(f).debt} mana · ${y.interest} mana in monthly interest</small>` : nothing}
        ${
          i === g.player && !f.extinct
            ? html`<div class="row">
          <button @click=${() => d.open?.('budget')}>Budget</button>
          <button @click=${() => d.open?.('treasury')}>Treasury</button>
          <button @click=${() => d.open?.('luxuries')}>Gold exchange</button>
        </div>`
            : nothing
        }
        <small>Facilities contribute ${y.facilityCredits} mana, ${y.facilityOre} ore and ${y.facilityScience} science. Upkeep costs ${y.facilityCost} mana.</small>
        <small>${society(f).rules.system} · ${y.employed} employed · ${y.unemployed} idle · ${y.supplied}% supplied</small>
        <small>${society(f).institutions.policy.regime} · ${y.householdNet} mana take-home · ${y.privateFees} mana fees · ${y.excluded} priced out</small>
        <div class="grid">${resource('Mana', f.credits, y.credits, y.upkeepCredits + y.services + y.grants + y.running + y.interest)}${resource('Ore', f.ore, y.ore, y.upkeepOre + 2 * y.refined)}</div>
        ${
          f.extinct
            ? html`<p>This empire is dissolved. It earns no income and pays no upkeep.</p>`
            : html`
          <p class=${debt ? 'danger' : ''}>${
            debt
              ? 'Debt stops population growth, halves science output and wears down fleets.'
              : y.credits < 0 || y.ore < 0
                ? 'Monthly costs exceed income. Reserves cover the shortfall until they run out.'
                : 'Income covers monthly costs.'
          } Estimates exclude construction and new orders.</p>`
        }
        <div class="card">
          <div style="display:grid;grid-template-columns:minmax(0,1.5fr) repeat(2,minmax(0,1fr));gap:6px;font-size:13px">
            <h3>Monthly</h3><small style="text-align:right">Mana</small><small style="text-align:right">Ore</small>
            ${row('Colonies', y.sales - y.localTrade - y.governance - y.facilityCredits, y.ore + y.upkeepOre + 2 * y.refined - y.facilityOre)}
            ${row('Facilities', y.facilityCredits, y.facilityOre)}
            ${row('Governor', y.governance, 0)}
            ${row('Local trade', y.localTrade, 0)}
            ${row('Trade pacts', y.trade, 0)}
            ${row('Income tax', y.taxes, 0)}
            ${row('Transit fares', y.tickets, 0)}
            ${row('Line costs', -y.running, 0)}
            ${row('Public services', -y.services + y.facilityCost, 0)}
            ${row('Facility upkeep', -y.facilityCost, 0)}
            ${row('Lab grants', -y.grants, 0)}
            ${row('Bond interest', -y.interest, 0)}
            ${y.overflow ? row('Balance limit', -y.overflow, 0) : nothing}
            ${row('Smelting', 0, -2 * y.refined)}
            ${row('Garrisons', -y.troopCredits, -y.troopOre)}
            ${row('Fleets', -y.fleetCredits, -y.fleetOre)}
            ${row('Net change', y.credits, y.ore)}
          </div>
          <p>${y.colonies} colonies · Population ${y.population} (${signed(y.growth)} / mo)</p>
          <small>Garrisons buy supplies locally. When troops outnumber residents, growth falls by up to 3 per month.</small>
          <p>Science ${f.science} (${signed(y.science)} / mo) · Grants ${signed(y.grants / 2)} · Scientists ${signed(y.researchBonus)} · Debt ${signed(-y.scienceLost)}</p>
        </div>
        <div class="card">
          <h3>Set reserves</h3>
          <div class="grid">${editor('credits', 'Mana')}${editor('ore', 'Ore')}</div>
          ${editor('science', 'Science')}
          ${
            debt
              ? html`<button class="primary" @click=${() =>
                  d.edit(draft => {
                    const target = draft.factions[i]!
                    setReserves(draft, i, Math.max(0, target.credits), Math.max(0, target.ore))
                    note(draft, f.name + ' received aid to clear its debt.')
                  })}>Clear debt</button>`
              : nothing
          }
          <p>Enter a negative mana or ore balance to simulate a shortage.</p>
        </div>
      </section>`
    },
  }
}

export function economyApps(d: Desk): DesktopApp[] {
  return [
    ledger(d),
    {
      id: 'colonies',
      title: 'Colonies',
      icon: 'pin',
      width: 430,
      description: 'Settle worlds, manage population and choose production for each colony',
      view: () => colonies(d),
    },
    {
      id: 'research',
      title: 'Research',
      icon: 'math',
      width: 410,
      description: 'Invest science in drives, weapons and habitats',
      view: () => laboratory(d),
    },
  ]
}
