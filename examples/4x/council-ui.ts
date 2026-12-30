import { marriageTie } from '@4xsimulator/sdk/lineage'
import { html, svg } from 'lit'
import { selectField, toggleButton } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { date, note, policies, relations, type Desk, type Galaxy } from '@4xsimulator/sdk/model'
import {
  contactPatterns,
  councilActive,
  councilIntent,
  councilPowers,
  delegationStats,
  designContacts,
  fullAutonomy,
  setRelation,
} from '@4xsimulator/sdk/council'

const ink = { Trade: '#86f8de', Peace: '#e0d8ff', War: '#ff957c' }
const effect = {
  Peace: 'Fleets share lanes without fighting. No treaty income.',
  Trade:
    'Base income is 5 mana a month per empire while both hold colonies. Trade laws and marriages affect the rate.',
  War: 'Fleets fight at the same site. Land troops to capture a defended world.',
}
const styles = {
  Merchant: 'Seeks up to three trade partners and invests in commerce.',
  Warlord: 'Builds larger forces, arms borders and challenges weaker neighbors.',
  Pioneer: 'Prioritizes fast drives and low-cost expansion.',
  Scholar: 'Builds research colonies and develops habitats.',
}

const policyBenefits = {
  Merchant: 'Each colony earns 2 extra mana per month.',
  Warlord: 'Fleets gain 20% of base firepower.',
  Pioneer: 'A settlement costs 25 less mana and 15 less ore.',
  Scholar: 'Each colony produces 2 extra science before shortages.',
}

export function councilBrief(g: Galaxy, id: number) {
  const f = g.factions[id]!
  if (f.extinct) return null
  const intent = councilIntent(g, id)
  const { holder, element, aim, reason, style, project, focus } = intent
  const mask = f.autonomy ?? fullAutonomy
  const active = councilActive(g, id) && !!mask
  const priorities = active && mask & councilPowers.priorities
  const rule = !f.ai ? 'AI off' : !mask ? 'No powers delegated' : !active ? 'Direct command' : 'AI active'
  const person = g.archive?.people[holder]
  return html`<div class="card" data-council-intent=${id} style="border-left:3px solid ${f.color}">
    <div class="row"><strong>${f.emblem} ${f.name}</strong><small>${rule}</small></div>
    ${element && person ? html`<small>${person.name} · ${element[1]} (${element[0]}) · ${style}</small>` : null}
    <strong>${aim}</strong>
    <p>${reason}</p>
    ${
      priorities
        ? html`<small>Research · ${f.tech[project] >= 10 ? 'Complete' : project}
      ${mask & councilPowers.settlement ? ' · New colonies favour ' + focus : ''}</small>`
        : html`<small>${active ? 'You retain research and production decisions.' : 'Advisory only. This council issues no orders.'}</small>`
    }
    ${
      active
        ? html`<small>${
            mask & councilPowers.diplomacy
              ? 'Next treaty review · ' + date(intent.review)
              : 'Diplomatic decisions are reserved.'
          }</small>`
        : null
    }
  </div>`
}

function network(g: Galaxy, ids: number[], left: number, right: number, choose: (i: number) => void) {
  const points = ids.map((i, n) => {
    const angle = (n * 2 * Math.PI) / ids.length - (ids.length === 2 ? 0 : Math.PI / 2)
    return { i, x: 200 + 165 * Math.cos(angle), y: 124 + 94 * Math.sin(angle) }
  })
  const links = points
    .flatMap((a, n) =>
      points.slice(n + 1).map(b => ({
        a,
        b,
        status: g.treaties[a.i]![b.i]!,
        selected: (a.i === left && b.i === right) || (a.i === right && b.i === left),
      })),
    )
    .sort((a, b) => Number(a.selected) - Number(b.selected))
  return html`<svg viewBox="0 0 400 248" role="group" aria-label="Diplomatic network"
      style="width:100%;max-height:220px;display:block;background:radial-gradient(ellipse,#30294c,#060e20);border-radius:9px">
    <g fill="none" stroke="#efdbff25">
      <ellipse cx="200" cy="124" rx="165" ry="94" stroke-dasharray="3 5"/>
      <ellipse cx="200" cy="124" rx="128" ry="70"/>
    </g>
    ${links.map(
      ({ a, b, status, selected }) => svg`<line x1=${a.x} x2=${b.x} y1=${a.y} y2=${b.y}
      stroke=${ink[status]} stroke-width=${selected ? 4 : status === 'Peace' ? 1 : 2}
      opacity=${selected ? 1 : status === 'Peace' ? 0.22 : 0.7} stroke-dasharray=${status === 'War' ? '8 3' : 'none'}>
      <title>${g.factions[a.i]!.name} · ${status} · ${g.factions[b.i]!.name}</title>
    </line>`,
    )}
    ${points.map(({ x, y, i }) => {
      const f = g.factions[i]!
      const selected = i === left || i === right
      return svg`<g transform="translate(${x} ${y})" style="cursor:pointer" role="button"
        aria-label=${'Select ' + f.name} aria-pressed=${selected} tabindex="0"
        @click=${() => choose(i)} @keydown=${(e: KeyboardEvent) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault()
            choose(i)
          }
        }}>
        <title>${f.name} · ${f.policy}</title>
        <circle r="21" fill="#10192c" stroke=${f.color} stroke-width=${selected ? 3 : 1}/>
        <circle r="17" fill=${f.color} opacity=${selected ? 0.24 : 0.06}/>
        <text text-anchor="middle" y="7" fill=${f.color} font-size=${f.emblem.length > 2 ? 12 : 22}>${f.emblem.slice(0, 4)}</text>
      </g>`
    })}
  </svg>
  <div class="row">${relations.map(
    status => html`<span class="mono" style="color:${ink[status]};text-align:center">
    ${links.filter(l => l.status === status).length} ${status}
  </span>`,
  )}</div>`
}

export function councilApps(d: Desk): DesktopApp[] {
  let first = d.game.player,
    second = -1,
    perspective = ''
  const select = (a: number, b: number) => {
    first = a
    second = b
    d.refresh()
  }
  return [
    {
      id: 'diplomacy',
      title: 'Diplomacy',
      icon: 'swap',
      width: 456,
      description: 'Design diplomatic networks, edit any treaty and choose AI styles.',
      view: () => {
        const g = d.game
        const ids = g.factions.flatMap((f, i) => (f.extinct ? [] : [i]))
        if (ids.length < 2)
          return html`<section class="instrument" data-panel="diplomacy">
        <h2>Diplomatic network</h2><p>With fewer than two active empires there are no treaties.</p>
      </section>`
        const seat = [g.seed, g.player, g.observer, g.decade?.rival].join('/')
        if (perspective !== seat) {
          perspective = seat
          first = g.player
          second = g.decade?.rival ?? -1
        }
        const left = ids.includes(first) ? first : ids[0]!
        const right = ids.includes(second) && second !== left ? second : ids.find(i => i !== left)!
        const a = g.factions[left]!,
          b = g.factions[right]!
        const status = g.treaties[left]![right]!
        const us = delegationStats(g, left),
          them = delegationStats(g, right)
        const delegation = (id: number, label: string) => html`<label>${label}
        ${selectField(
          { label },
          ids.map(
            i => html`<option value=${i} .selected=${i === id}>
          ${g.factions[i]!.emblem} ${g.factions[i]!.name}</option>`,
          ),
          value => {
            const i = Number(value)
            if (id === left) select(i, i === right ? left : right)
            else select(i === left ? right : left, i)
          },
        )}
      </label>`
        const comparison = (title: string, x: number, y: number) => {
          const share = x + y ? (100 * x) / (x + y) : 50
          return html`<div>
          <div class="row">
            <b class="mono">${x}</b><small style="text-align:center">${title}</small>
            <b class="mono" style="text-align:right">${y}</b>
          </div>
          <div aria-hidden="true" style="display:flex;height:4px;gap:3px;margin-top:4px">
            <i style="background:${a.color};flex:${share}"></i>
            <i style="background:${b.color};flex:${100 - share}"></i>
          </div>
        </div>`
        }
        const profile = (id: number) => {
          const f = g.factions[id]!
          const treaties = g.treaties[id]!
          const wars = treaties.filter(status => status === 'War').length
          const trade = treaties.filter(status => status === 'Trade').length
          return html`<div style="text-align:${id === left ? 'left' : 'right'}">
          <b>${f.emblem} ${f.name}</b>
          <p>${f.policy} · ${f.government}</p>
          <small>${wars} at war · ${trade} trading</small>
          ${f.credits < 0 || f.ore < 0 ? html`<div class="danger">In debt</div>` : null}
        </div>`
        }
        const policy = (id: number) => {
          const f = g.factions[id]!
          const running = councilActive(g, id) && (f.autonomy ?? fullAutonomy) !== 0
          return html`<div class="stack">
          <label>${f.name} · ${running ? 'AI active' : 'Manual'}
            ${selectField(
              { label: 'AI style for ' + f.name },
              policies.map(p => html`<option .selected=${f.policy === p}>${p}</option>`),
              (_, n) =>
                d.edit(game => {
                  const actor = game.factions[id]!
                  actor.policy = policies[n]!
                  note(game, actor.name + ' adopted the ' + actor.policy + ' policy.')
                }),
            )}
          </label>
          <p>${g.decade ? policyBenefits[f.policy] : styles[f.policy]}</p>
        </div>`
        }
        const tie = marriageTie(g, left, right)
        return html`<section class="instrument" data-panel="diplomacy" style="--plate:#262342;--mark:#d9c9ff">
          <div class="row"><button @click=${() => d.open?.('wars')}>Wars & peace treaties</button><button @click=${() => d.open?.('feudal')}>Feudalism</button></div>
        <h3>Diplomatic network</h3>
        ${network(g, ids, left, right, i => {
          if (i !== right) select(right, i)
        })}
        <small>Pick two emblems in succession or use the delegation lists.</small>
        <div class="grid">${delegation(left, 'First delegation')}${delegation(right, 'Second delegation')}</div>
        <div class="card" style="border-left:3px solid ${ink[status]}">
          <small>Sandbox override · Direct relations bypass truces and end active wars with occupations in place.</small>
          <div class="row" role="group" aria-label="Treaty">
          ${relations.map(choice =>
            toggleButton({ text: choice, pressed: choice === status, hint: effect[choice] }, () => {
              if (choice !== status)
                d.edit(
                  game => setRelation(game, left, right, choice),
                  a.name + ' · ' + choice + ' · ' + b.name,
                )
            }),
          )}
          </div>
          <p>${effect[status]}</p>
          ${
            tie
              ? html`<button @click=${() => {
                  d.realm = g.archive!.people[tie.a]!.realm
                  d.person = tie.a
                  d.open?.('family')
                }}>${g.archive!.people[tie.a]!.name} × ${g.archive!.people[tie.b]!.name}</button>
          <small>Marriage links these courts. Envoys seek peace and trade. A trade pact earns each realm 2 extra mana per month.</small>`
              : null
          }
          ${
            status === 'Trade' && (!us.holdings.length || !them.holdings.length)
              ? html`<small>Trade suspended until both sides hold colonies.</small>`
              : null
          }
        </div>
        ${g.decade ? html`<h3>Council aims</h3>${councilBrief(g, left)}${councilBrief(g, right)}` : null}
        <details>
          <summary>AI styles</summary>
          <div class="stack">
            <p>Each style sets the empire’s policy, including its economic or military benefits. AI governments review treaties yearly.</p>
            ${g.decade ? html`<p>In First Decade, a ruler’s element guides delegated orders. The empire keeps its policy bonuses when rulers change.</p>` : null}
            ${policy(left)}${policy(right)}
          </div>
        </details>
        <div class="card">
          <div class="grid">
            ${profile(left)}${profile(right)}
          </div>
          ${comparison('Settled systems', us.systems.size, them.systems.size)}
          ${comparison('Colonies', us.holdings.length, them.holdings.length)}
          ${comparison('Combat strength', us.power, them.power)}
        </div>
        <details>
          <summary>Design contacts across all empires</summary>
          <div class="stack">
            <p>Replace all treaties. The ring links neighboring emblems by trade. Rival blocs trade within each half of the circle and fight the other half.</p>
            <div class="row">${contactPatterns.map(
              pattern => html`
              <button @click=${() => d.edit(game => designContacts(game, pattern), pattern.name)}>${pattern.name}</button>`,
            )}</div>
          </div>
        </details>
      </section>`
      },
    },
  ]
}
