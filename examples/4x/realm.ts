import { html } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import type { Desk } from '@4xsimulator/sdk/model'
import { face } from '@4xsimulator/sdk/court'
import { hereditary, line, years } from '@4xsimulator/sdk/lineage'
import { choose } from '@4xsimulator/sdk/leaders'
import { levy, muster } from '@4xsimulator/sdk/muster'
import { housing, planetAccount, setPopulation, troopCost } from '@4xsimulator/sdk/economy'
import { figures, flow, signed, track } from '@4xsimulator/sdk/finance-ui'
import { constitutions, policy } from '@4xsimulator/sdk/institutions'
import { deposits, goods, jobs, priorities, profiles, setPriority, society } from '@4xsimulator/sdk/society'
import { climateStatus, liveable } from '@4xsimulator/sdk/works'

// Navigation between inspectors never changes who controls the simulation.
export function followWorld(d: Desk) {
  const g = d.game,
    p = g.systems[d.system]!.planets[d.planet]!,
    a = g.archive
  const { t } = levy(g, d.system, d.planet)
  d.realm = p.owner
  d.person = t?.holder ?? -1
  d.titleIndex = t && a ? a.titles.filter(v => v.realm === p.owner).indexOf(t) : 0
  d.faithIndex = p.faith ?? a?.states[p.owner] ?? 0
}

export function localSummary(d: Desk) {
  const a = planetAccount(d.game, d.system, d.planet)
  return html`${a ? html`<small>${a.colony.work.employed} working · ${a.colony.work.idle} idle · ${signed(a.credits)} mana · ${signed(a.ore)} ore · ${signed(a.science)} science / mo</small>` : null}
    <button @click=${() => {
      followWorld(d)
      d.open?.('realm')
    }}>Realm & pops</button>`
}

export function realmApp(d: Desk): DesktopApp {
  let tab = 0
  return {
    id: 'realm',
    title: 'Realm & Pops',
    icon: 'layers',
    width: 470,
    description: 'Inspect a planet’s people, ruler, monthly balance, resources and levies.',
    view() {
      const g = d.game,
        s = g.systems[d.system]!,
        p = s.planets[d.planet]!,
        id = p.owner
      const a = planetAccount(g, d.system, d.planet)
      const go = (app: string, label: string, person?: number) =>
        html`<button @click=${() => {
          followWorld(d)
          if (person !== undefined) d.person = person
          d.open?.(app)
        }}>${label}</button>`
      const header = html`<div class="grid">
        ${choose(
          'System',
          g.systems.map(v => v.name),
          d.system,
          i => d.select(i),
        )}
        ${choose(
          'World',
          s.planets.map(v => v.name),
          d.planet,
          i => d.select(d.system, i),
        )}
      </div>`
      const resources = html`<small>${Object.entries(deposits(p))
        .map(([k, n]) => k + ' ' + n)
        .join(' · ')} · Ore grade ${p.richness}</small>
        <div class="row">${go('resources', 'Resources')}${go('planet-works', 'Buildings')}${go('colonies', 'Colonies')}</div>`
      if (!a)
        return html`<section class="instrument" data-panel="realm">${header}
        <h2>${p.name}</h2><p>Unclaimed · ${p.climate} · ${p.population} pops</p>
        <div class="card"><h3>Settlement potential</h3>
        <p>${g.factions[g.player]!.species} · ${climateStatus(p, g.factions[g.player], s)} · Room for ${housing(p, g.factions[g.player]!)} residents</p>
        ${resources}</div>
        <small>Assign an owner in the world designer to populate this planet directly. A foreign garrison still draws pay and ore from its own realm.</small>
        <div class="row">${go('worlds', 'Design world')}${go('garrisons', 'Garrisons')}</div>
      </section>`
      const { colony: c, f, households: h, realm: r } = a,
        w = c.work,
        limit = housing(p, f)
      const names = constitutions[policy(f).regime].classes ?? profiles[society(f).rules.system].classes
      const { t, ruler, force, issue } = levy(g, d.system, d.planet)
      const archive = g.archive
      const heir = archive?.inheritance && hereditary(f.government) && t ? line(archive, t)[0] : undefined
      const faith = archive?.faiths[p.faith ?? archive.states[id]!]
      const n = p.troops[id]!,
        raised = troopCost(n + force)
      const local = g.log
        .filter(v => v.includes(p.name) || v.includes(f.name) || (ruler && v.includes(ruler.name)))
        .slice(0, 4)
      const warnings = [
        f.credits < 0 || f.ore < 0 ? 'Debt stops growth and cuts research.' : null,
        !liveable(p, f) ? 'A habitat is needed for growth.' : null,
        p.population >= limit ? 'Housing is full.' : null,
        p.troops.reduce((a, b) => a + b, 0) > p.population
          ? 'Troops outnumber residents and drive people away.'
          : null,
        r.supplied < 100 ? 'Essential supplies cover ' + r.supplied + '% of demand.' : null,
        h.totals.excluded ? h.totals.excluded + ' workers cannot afford services.' : null,
      ].filter(Boolean)
      const overview = () => html`
        <div class="card"><div class="ticker"><h3>${t?.name ?? 'Vacant title'}</h3><small>${f.government}</small></div>
        ${
          ruler && t
            ? html`<div class="portrait-picker">${face(g, t.holder, 50)}
          <div><b>${ruler.name} · House ${ruler.house}</b>
          <p>Age ${years(g, ruler)} · Health ${ruler.health}/100 · ${ruler.ill ? 'Ill' : 'Well'}</p></div></div>`
            : null
        }
        <div class="row">${go('dynasty', 'Dynasty')}${go('family', 'Family tree')}${go('health', 'Health')}</div>
        ${heir !== undefined ? go('family', 'Heir · ' + archive!.people[heir]!.name, heir) : html`<small>${archive?.inheritance && hereditary(f.government) && t?.law !== 'Appointment' ? 'No living heir' : 'Successor by appointment'}</small>`}
        ${faith ? go('faiths', faith.name + ' · ' + faith.doctrine) : null}
        </div>
        <div class="card"><div class="ticker"><h3>${n} defenders</h3><small>${a.cost.credits} mana · ${a.cost.ore} ore / mo</small></div>
        <p>${issue || 'An additional levy costs ' + (raised.credits - a.cost.credits) + ' mana and ' + (raised.ore - a.cost.ore) + ' ore each month before local trade.'}</p>
        <div class="row"><button ?disabled=${!!issue} @click=${() => d.edit(v => muster(v, d.system, d.planet))}>Raise ${force} levies</button>
        ${go('landing', 'Planet battle')}${go('garrisons', 'Garrisons')}</div></div>
        <div class="card"><h3>${f.name}</h3>
        ${figures(['Worlds', r.colonies], ['Pops', r.population], ['Mana / mo', signed(r.credits)])}
        <div class="row">${go('economy', 'Economy')}${go('species', 'Species')}${go('magic', 'Magic')}</div>
        ${local.map(text => html`<small>${text}</small>`)}${go('events', 'Event Viewer')}</div>`
      const people = () => html`
        <div class="grid">${numberField('Population', p.population, 0, 1000, 'Residents on this world', n => d.edit(g => setPopulation(g, d.system, d.planet, n)), true)}
        ${choose('Staff first', priorities, priorities.indexOf(p.priority ?? 'Balanced'), i => d.edit(g => setPriority(g, d.system, d.planet, priorities[i]!, id)))}</div>
        <div class="card">${figures(['Working', w.employed], ['Idle', w.idle], ['Dependents', w.dependents])}
        <p>${limit} homes · ${signed(c.migration)} migration · ${signed(a.growth - c.migration)} other change</p>
        ${track(Math.min(limit, p.population), limit)}
        ${h.rows.map(
          (
            v,
            i,
          ) => html`<div><div class="ticker"><b>${names[i]}</b><span>${w.occupied[i]} / ${v.count} working</span></div>
        <small>${a.access[i]}% supplied · ${v.net} mana take-home · ${v.excluded} excluded</small></div>`,
        )}</div>
        <div class="card"><h3>Positions filled</h3>
        ${jobs.map((job, i) => html`<div><div class="ticker"><span>${job}</span><b>${w.filled[i]} / ${w.caps[i]}</b></div>${track(w.filled[i]!, w.caps[i]!)}</div>`)}</div>`
      const economy = () => html`<div class="card"><h3>Local mana / month</h3>
        ${flow([
          ['Output', a.income.credits - a.income.localTrade],
          ['Garrison trade', a.income.localTrade],
          ['Payroll tax', a.taxes],
          ['Buildings, net', a.building.credits],
          ['Garrison pay', -a.cost.credits],
          ['Public services', -a.services],
          ['Grants', -a.grants],
        ])}
        <p>${h.totals.wages} mana wages · ${h.totals.fees} mana fees · ${h.totals.net} mana take-home</p>
        <small>Local totals include the owner’s buildings and troops here. Fleets, trade, transit, debt and refining settle across the realm.</small>
        ${go('economy', 'Empire ledger')}</div>
        <div class="card"><h3>Supply before transfers</h3>
        <div class="rank"><span>Good</span><span>Made</span><span>Need</span><span>Net</span></div>
        ${goods.map(
          key => html`<div class="rank"><span>${key}</span><span>${w.made[key]}</span><span>${w.needs[key]}</span>
        <strong class=${w.made[key] < w.needs[key] ? 'loss' : 'gain'}>${signed(w.made[key] - w.needs[key])}</strong></div>`,
        )}
        <small>Alloys show foundry capacity. The realm refines ${r.refined} with available energy and ore. Local gaps draw on shared reserves.</small>
        ${resources}</div>`
      return html`<section class="instrument finance" data-panel="realm" style="--plate:#202a41;--mark:#f6d294">
        ${header}
        <div class="ticker"><h2>${p.name}</h2><strong>${f.name}</strong></div>
        <small>${p.climate} · ${f.species} · ${c.comfort}% habitability · ${p.focus}</small>
        <div class="card">
          <div class="ticker"><h3>${p.population} pops · ${a.growth === 0 ? 'stable' : signed(a.growth) + ' / mo'}</h3><small>${w.employed} working</small></div>
          ${figures(['Mana / mo', signed(a.credits)], ['Ore / mo', signed(a.ore)], ['Science / mo', signed(a.science)])}
          ${warnings.length ? html`<small class="danger">${warnings.join(' ')}</small>` : null}
        </div>
        <div class="row">${['Realm', 'Pops & jobs', 'Economy'].map(
          (label, i) =>
            html`<button aria-pressed=${i === tab} @click=${() => {
              tab = i
              d.refresh()
            }}>${label}</button>`,
        )}</div>
        ${tab === 1 ? people() : tab === 2 ? economy() : overview()}
      </section>`
    },
  }
}
