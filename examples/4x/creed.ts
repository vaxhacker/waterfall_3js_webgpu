import { html } from 'lit'
import { capital } from '@4xsimulator/sdk/domains'
import { monthlyIncome } from '@4xsimulator/sdk/economy'
import { buttons, flow, track } from '@4xsimulator/sdk/finance-ui'
import { isName } from '@4xsimulator/sdk/institutions'
import { choose, text } from '@4xsimulator/sdk/leaders'
import { type Archive, doctrines, ensureFamilies, faithAt } from '@4xsimulator/sdk/lineage'
import { type Desk, type Galaxy, note } from '@4xsimulator/sdk/model'

type Foundation = Omit<Archive['faiths'][number], 'head'>
type Choice = number | Foundation
export const adoptions = [
  'Keep local exceptions',
  'Capital only',
  'All worlds',
  'Keep every local faith',
] as const
type Adoption = (typeof adoptions)[number]

const gifts = {
  Pilgrimage: '+2 credits',
  Inquiry: '+2 science',
  Stewardship: '+2 ore',
  'Martial order': '+2 credits with a home garrison',
}
const seals = {
  Pilgrimage:
    'M30 5 34 23 46 14 37 26 55 30 37 34 46 46 34 37 30 55 26 37 14 46 23 34 5 30 23 26 14 14 26 23Z',
  Inquiry: 'M8 30 Q30 5 52 30 Q30 55 8 30 M30 9 34 14 30 19 26 14Z M30 41 34 46 30 51 26 46Z',
  Stewardship:
    'M30 50 Q5 43 12 15 Q34 22 30 50 M30 50 Q55 43 48 15 Q26 22 30 50 M30 8 Q43 21 30 30 Q17 21 30 8',
  'Martial order': 'M30 6 35 15 33 33 46 30 43 37 32 37 34 49 30 52 26 49 28 37 17 37 14 30 27 33 25 15Z',
}

const effects = {
  'Keep local exceptions': 'Worlds that follow the crown convert. Local faiths stay in place.',
  'All worlds': 'Every colony follows the crown, replacing all local faiths.',
  'Capital only': 'The capital follows the crown. Other worlds keep their beliefs.',
  'Keep every local faith': 'The crown alone converts. Each world keeps its beliefs.',
}

function problem(a: Archive, choice: Choice) {
  if (typeof choice === 'number')
    return Number.isInteger(choice) && a.faiths[choice] ? '' : 'Choose an existing faith.'
  if (a.faiths.length >= 256) return 'All 256 faiths are in use. Adopt an existing faith.'
  if (!doctrines.includes(choice.doctrine)) return 'Choose a doctrine.'
  if (!isName(choice.name) || !isName(choice.office))
    return 'Give the faith and its office names of up to 48 characters.'
  if (a.faiths.some(f => f.name.trim().toLowerCase() === choice.name.trim().toLowerCase()))
    return 'This faith already exists. Give the new faith a distinct name.'
  return ''
}

// Only write to a detached projection or a Desk edit. A local faith is a fixed
// belief, while a missing value follows the state even after the next reform.
function enact(g: Galaxy, id: number, choice: Choice, adoption: Adoption) {
  const f = g.factions[id]
  if (!f || f.extinct || !Number.isInteger(id)) throw Error('Choose an active realm.')
  if (!adoptions.includes(adoption)) throw Error('Choose which worlds will convert.')
  const a = g.archive ?? ensureFamilies(g)
  const error = problem(a, choice)
  if (error) throw Error(error)
  const old = a.states[id]!
  const state = typeof choice === 'number' ? choice : a.faiths.length
  if (typeof choice !== 'number')
    a.faiths.push({
      name: choice.name.trim(),
      office: choice.office.trim(),
      doctrine: choice.doctrine,
      head: -1,
    })
  a.states[id] = state
  const seat = capital(g, id)
  const faith = a.faiths[state]!
  const worlds = []
  for (const [i, s] of g.systems.entries()) {
    for (const [j, p] of s.planets.entries()) {
      if (p.owner !== id) continue
      const capitalWorld = seat?.[0] === i && seat[1] === j
      const local = p.faith
      const was = local ?? old
      if (adoption === 'All worlds' || (adoption === 'Capital only' && capitalWorld)) delete p.faith
      else if (adoption !== 'Keep local exceptions' && old !== state) p.faith = was
      const now = p.faith ?? state
      const aligned = !!faithAt(g, p)
      const eligible = aligned && (faith.doctrine !== 'Martial order' || !!p.troops[id])
      worlds.push({
        name: p.name,
        capital: capitalWorld,
        was: a.faiths[was]!.name,
        now: a.faiths[now]!.name,
        follows: p.faith === undefined,
        changed: p.faith !== local,
        converted: was !== now,
        aligned,
        eligible,
      })
    }
  }
  const peers = g.factions.filter((other, i) => i !== id && !other.extinct && a.states[i] === state)
  return {
    worlds,
    peers: peers.map(other => other.name),
    changed: old !== state || worlds.some(w => w.changed),
    following: worlds.filter(w => w.changed && w.follows).length,
    converted: worlds.filter(w => w.converted).length,
    aligned: worlds.filter(w => w.aligned).length,
    eligible: worlds.filter(w => w.eligible).length,
    name: faith.name,
  }
}

export function preview(g: Galaxy, id: number, choice: Choice, adoption: Adoption) {
  const base = g.archive ? g : structuredClone(g)
  const archive = base.archive ?? ensureFamilies(base)
  // Do not clone histories and family trees to change just the state and its colonies.
  const next = {
    ...base,
    archive: { ...archive, states: archive.states.slice(), faiths: archive.faiths.slice() },
    systems: base.systems.map(s => ({
      ...s,
      planets: s.planets.map(p => (p.owner === id ? { ...p } : p)),
    })),
  }
  const plan = enact(next, id, choice, adoption)
  const before = monthlyIncome(base, id)
  const after = plan.changed ? monthlyIncome(next, id) : before
  return { ...plan, before, after }
}

export function adopt(g: Galaxy, id: number, choice: Choice, adoption: Adoption) {
  const result = enact(g, id, choice, adoption)
  if (result.changed)
    note(g, `${g.factions[id]!.name} · ${result.name} · ${adoption} · ${result.converted} converted`)
}

function foundation(a: Archive): Foundation {
  let name = 'Synod of the Ninth Sun'
  const names = new Set(a.faiths.map(f => f.name.trim().toLowerCase()))
  for (let i = 2; names.has(name.toLowerCase()); i++) name = 'Synod of the Ninth Sun ' + i
  return { name, office: 'Sunwarden', doctrine: 'Inquiry' }
}

interface Draft {
  scope: string
  faith: number
  founding: boolean
  order: Foundation
  adoption: Adoption
}

export function panel(d: Desk, realm: () => number): () => unknown {
  let draft: Draft | undefined
  return () => {
    const game = d.game
    const id = realm()
    const g = game.archive ? game : structuredClone(game)
    const a = g.archive ?? ensureFamilies(g)
    const current = a.states[id]!
    const scope = g.seed + '/' + id + '/' + current
    const form: Draft =
      draft?.scope === scope && a.faiths[draft.faith]
        ? draft
        : {
            scope,
            faith: current,
            founding: false,
            order: foundation(a),
            adoption: 'Keep local exceptions',
          }
    const update = (values: Partial<Draft>) => {
      draft = { ...form, ...values }
      d.refresh()
    }
    const { faith, founding, order, adoption } = form
    const choice = founding ? order : faith
    const target = founding ? order : a.faiths[faith]!
    const head = founding ? -1 : a.faiths[faith]!.head
    const error = problem(a, choice)
    const plan = error ? undefined : preview(g, id, choice, adoption)
    const reset = () => {
      draft = undefined
      d.refresh()
    }
    const apply = () => {
      if (!plan?.changed || game !== d.game || id !== realm()) return d.refresh()
      if (d.edit(next => adopt(next, id, choice, adoption), 'State faith · ' + plan.name)) reset()
    }

    return html`<div class="card finance">
      <div class="ticker"><h3>State faith</h3><strong>${a.faiths[current]!.name}</strong></div>
      ${buttons(d, 'State faith', ['Adopt a faith', 'Found a faith'], Number(founding), i => {
        draft = { ...form, founding: i === 1 }
      })}
      ${
        founding
          ? html`${text('New faith', order.name, name => update({ order: { ...order, name } }))}
              <div class="grid">
              ${text('Office', order.office, office => update({ order: { ...order, office } }))}
              ${choose('Doctrine', doctrines, doctrines.indexOf(order.doctrine), i =>
                update({ order: { ...order, doctrine: doctrines[i]! } }),
              )}
              </div>`
          : choose(
              'Religion',
              a.faiths.map(f => f.name),
              faith,
              n => update({ faith: n }),
            )
      }
      <div class="portrait-picker">
        <svg width="52" height="52" viewBox="0 0 60 60" aria-hidden="true" style="color:var(--mark)">
          <circle cx="30" cy="30" r="27" fill="#121b36" stroke="currentColor"/>
          <circle cx="30" cy="30" r="22" fill="none" stroke="currentColor" stroke-dasharray="1 3"/>
          <path d=${seals[target.doctrine]} fill="currentColor"/>
          <circle cx="30" cy="30" r="3" fill="#121b36"/>
        </svg>
        <div><b>${target.doctrine}</b>
          <p>${gifts[target.doctrine]} per aligned world each month.</p>
          <small>${target.office} · ${a.people[head]?.name ?? 'Vacant'}</small>
        </div>
      </div>
      ${
        plan?.worlds.length
          ? html`${choose('Worlds joining the state faith', adoptions, adoptions.indexOf(adoption), i =>
              update({ adoption: adoptions[i]! }),
            )}
          <small>${effects[adoption]} Personal beliefs stay unchanged.</small>`
          : null
      }
      ${!game.archive ? html`<small>Applying also creates the founding families for this older save.</small>` : null}
    </div>
    ${
      plan
        ? html`<div class="card finance" aria-live="polite">
            <div class="ticker"><h3>${plan.changed ? 'After adoption' : 'Current alignment'}</h3>
              <strong>${plan.worlds.length ? plan.aligned + ' of ' + plan.worlds.length + ' aligned' : 'No colonies'}</strong>
            </div>
            ${
              plan.worlds.length
                ? html`<div class="gain">${track(plan.aligned, plan.worlds.length)}</div>
                  <p>${plan.converted} converting · ${plan.eligible} earning the bonus</p>
                  ${
                    plan.following
                      ? html`<small>${plan.following} more ${plan.following === 1 ? 'world will' : 'worlds will'} follow future changes to the state faith.</small>`
                      : null
                  }`
                : html`<p>The state can adopt a faith while its people seek a new home.</p>`
            }
            <small>${plan.changed ? 'Change in monthly income' : 'Monthly income'}</small>
            ${flow(
              (['credits', 'ore', 'science'] as const).map((key): [string, number] => [
                key[0]!.toUpperCase() + key.slice(1),
                plan.after[key] - (plan.changed ? plan.before[key] : 0),
              ]),
            )}
            <p>${
              plan.peers.length
                ? 'Shared with ' + plan.peers.join(', ') + '. Holy war requires different state faiths.'
                : 'No other realm shares this state faith.'
            }</p>
            <div class="row">
              <button class="primary" ?disabled=${!plan.changed} @click=${apply}>${
                !plan.changed ? 'No changes' : founding ? 'Found and adopt' : 'Apply faith'
              }</button>
              <button @click=${reset}>Reset draft</button>
            </div>
          </div>
          <details class="card" ?hidden=${!plan.worlds.length}>
            <summary>Faith by world · ${plan.worlds.length}</summary>
            <div class="stack">${plan.worlds.map(
              w => html`<div>
              <b>${w.name}${w.capital ? ' · Capital' : ''}</b>
              <p>${w.converted ? w.was + ' → ' : ''}${w.now} · ${w.follows ? 'Follows crown' : 'Local'}
                ${w.eligible ? ' · ' + gifts[target.doctrine] : ''}</p>
            </div>`,
            )}</div>
          </details>`
        : html`<p class="danger" role="alert">${error}</p><button @click=${reset}>Reset draft</button>`
    }`
  }
}
