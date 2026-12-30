import { html } from 'lit'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { capital } from '@4xsimulator/sdk/domains'
import { housing, researchCost, troopCost } from '@4xsimulator/sdk/economy'
import { limits, post } from '@4xsimulator/sdk/finance'
import { choose } from '@4xsimulator/sdk/leaders'
import { date, note, policies, research, type Desk, type Faction, type Galaxy } from '@4xsimulator/sdk/model'

type Decree = NonNullable<Faction['decrees']>[number]
const capacity = 32
const horizon = 1200
const lastTurn = Number.MAX_SAFE_INTEGER - 1

// Kind and choice indices are stored in campaign files. Append new options at the end.
export const directives = [
  'Treasury grant',
  'Ore shipment',
  'Science grant',
  'Migration to capital',
  'Capital garrison',
  'Imperial policy',
  'Research project',
] as const

const reserves = ['credits', 'ore', 'science'] as const
interface Rule {
  min: number
  max: number
  initial: number
  label: string
  options?: readonly string[]
}

function rules(kind: number): Rule {
  switch (kind) {
    case 3:
      return { min: 1, max: 1000, initial: 40, label: 'Arrivals' }
    case 4:
      return { min: -1e6, max: 1e6, initial: 20, label: 'Troops (±)' }
    case 5:
      return { min: 0, max: policies.length - 1, initial: 1, label: 'Policy', options: policies }
    case 6:
      return { min: 0, max: research.length - 1, initial: 0, label: 'Project', options: research }
    default:
      return { min: 1, max: limits.balance, initial: 100, label: 'Amount' }
  }
}

function valid(g: Galaxy, { turn, kind, amount }: Decree) {
  if (!Number.isInteger(kind) || !directives[kind]) return false
  const { min, max } = rules(kind)
  return (
    Number.isInteger(turn) &&
    turn > g.turn &&
    turn <= lastTurn &&
    turn - g.turn <= horizon &&
    Number.isInteger(amount) &&
    amount >= min &&
    amount <= max &&
    !(kind === 4 && amount === 0)
  )
}

export function checkDecrees(g: Galaxy, id: number): void {
  const queue = g.factions[id]!.decrees
  if (queue === undefined) return
  if (!Array.isArray(queue) || queue.length > capacity) throw Error('Invalid 4XSimulator save · decree queue')
  let previous = g.turn
  for (const decree of queue) {
    if (
      !decree ||
      typeof decree !== 'object' ||
      Array.isArray(decree) ||
      Object.keys(decree).length !== 3 ||
      !valid(g, decree) ||
      decree.turn < previous
    )
      throw Error('Invalid 4XSimulator save · decree')
    previous = decree.turn
  }
}

function description({ kind, amount }: Decree) {
  const choice = rules(kind).options?.[amount]
  return directives[kind] + ' · ' + (choice ?? (amount > 0 ? '+' : '') + amount)
}

export function schedule(g: Galaxy, id: number, turn: number, kind: number, amount: number) {
  const f = g.factions[id]
  if (!Number.isInteger(id) || !f || f.extinct) throw Error('Choose an active empire.')
  const decree = { turn, kind, amount }
  if (!valid(g, decree)) throw Error('Choose a valid decree and a date within the next 100 years.')
  const queue = f.decrees ?? []
  if (queue.length >= capacity) throw Error('Cancel a pending decree to make room.')
  f.decrees = [...queue, decree].sort((a, b) => a.turn - b.turn)
  note(g, f.name + ' scheduled ' + description(decree) + ' for ' + date(turn) + '.')
}

export function cancel(g: Galaxy, id: number, index: number) {
  const f = g.factions[id]
  if (
    !Number.isInteger(id) ||
    !Number.isInteger(index) ||
    !f?.decrees ||
    index < 0 ||
    index >= f.decrees.length
  )
    throw Error('Choose a pending decree.')
  const decree = f.decrees.splice(index, 1)[0]!
  note(g, f.name + ' cancelled ' + description(decree) + ' for ' + date(decree.turn) + '.')
}

const benefits = {
  Pioneer: 'Settling costs 25 fewer credits and 15 less ore.',
  Scholar: 'Each colony gains 2 science per month before shortages.',
  Warlord: 'Fleets gain 20% of base firepower.',
  Merchant: 'Each colony earns 2 extra credits per month.',
}

interface Effect {
  summary: string
  detail?: string
  apply?: () => void
}

// Preview and execution share the same limits. Re-resolve on the due date so a
// change of ruler or capital cannot redirect the decree to a different empire.
function resolve(g: Galaxy, id: number, { kind, amount }: Decree): Effect {
  const f = g.factions[id]!
  if (f.extinct) return { summary: 'Skipped · empire dissolved' }
  const key = reserves[kind]
  if (key) {
    const grant = Math.min(limits.balance - f[key], amount)
    return {
      summary: key + ' ' + f[key] + ' → ' + (f[key] + grant),
      detail:
        grant < amount
          ? 'The reserve limit would reduce this grant to ' + grant + '.'
          : key === 'science'
            ? 'Counts toward the active project on the due date.'
            : 'The grant appears in the ledger before monthly settlement.',
      apply() {
        if (!grant) return
        if (key === 'science') f.science += grant
        else
          post(g, id, 'Scenario', directives[kind]!, key === 'credits' ? grant : 0, key === 'ore' ? grant : 0)
      },
    }
  }
  if (kind === 5) {
    const policy = policies[amount]!
    return {
      summary: f.policy + ' → ' + policy,
      detail: benefits[policy],
      apply() {
        f.policy = policy
      },
    }
  }
  if (kind === 6) {
    const project = research[amount]!
    const level = f.tech[project]
    return {
      summary: f.project + ' → ' + project,
      detail:
        level === 10
          ? 'Completed. Research will move to an unfinished project if available.'
          : 'Level ' +
            (level + 1) +
            ' costs ' +
            researchCost(level) +
            ' science. AI may change the project later.',
      apply() {
        f.project = project
      },
    }
  }
  const seat = capital(g, id)
  if (!seat) return { summary: 'Skipped · no capital', detail: 'Requires a settled world on the due date.' }
  const p = g.systems[seat[0]]!.planets[seat[1]]!
  if (kind === 3) {
    const next = Math.min(1000, p.population + amount)
    return {
      summary: p.name + ' · residents ' + p.population + ' → ' + next,
      detail: 'Arrivals go to the capital on the due date. Current housing holds ' + housing(p, f) + '.',
      apply() {
        p.population = next
      },
    }
  }
  const before = p.troops[id]!
  const next = Math.max(0, Math.min(1e6, before + amount))
  const cost = troopCost(next)
  return {
    summary: p.name + ' · troops ' + before + ' → ' + next,
    detail:
      'At the capital on the due date. Garrison upkeep · ' +
      cost.credits +
      ' credits and ' +
      cost.ore +
      ' ore per month.',
    apply() {
      p.troops[id] = next
    },
  }
}

// Realm indices survive renaming, dissolution and restoration. Names may be shared.
const eventLabel = (id: number) => 'Decree · Realm ' + (id + 1) + ' · '

export function decreeTurn(g: Galaxy): void {
  for (const [id, f] of g.factions.entries()) {
    const queue = f.decrees
    while (queue?.length && queue[0]!.turn <= g.turn) {
      const decree = queue.shift()!
      const effect = resolve(g, id, decree)
      effect.apply?.()
      note(g, eventLabel(id) + f.name + ' · ' + description(decree) + ' · ' + effect.summary)
    }
  }
}

export function panel(d: Desk, realm: () => number): () => unknown {
  let delay = 12
  let kind = 0
  let amount = rules(kind).initial
  const setDelay = (n: number) => {
    delay = n
    d.refresh()
  }
  const setAmount = (n: number) => {
    amount = n
    d.refresh()
  }
  return () => {
    const g = d.game
    const id = realm()
    const f = g.factions[id]!
    const queue = f.decrees ?? []
    const max = Math.min(horizon, lastTurn - g.turn)
    const turn = g.turn + Math.min(delay, max)
    const spec = rules(kind)
    const preview = resolve(g, id, { turn, kind, amount })
    const blocked = !max
      ? 'End of calendar.'
      : queue.length >= capacity
        ? 'Cancel a decree to make room.'
        : ''
    const label = eventLabel(id)
    const recent = g.log.filter(line => line.startsWith(label, line.indexOf(' · ') + 3)).slice(0, 3)
    return html`
      <div class="card" style="border-top:2px solid ${f.color}">
        <div class="row"><h3>New decree</h3><small style="text-align:right">Today · ${date(g.turn)}</small></div>
        ${choose('Intervention', directives, kind, n => {
          kind = n
          setAmount(rules(n).initial)
        })}
        <div class="grid">
          ${numberField('Months ahead', turn - g.turn, max ? 1 : 0, max, 'Choose a month up to 100 years ahead.', setDelay, true)}
          ${
            spec.options
              ? choose(spec.label, spec.options, amount, setAmount)
              : numberField(
                  spec.label,
                  amount,
                  spec.min,
                  spec.max,
                  kind === 4 ? 'Positive to reinforce, negative to withdraw.' : 'Whole units to add.',
                  setAmount,
                  true,
                  n => (n === 0 ? 'Enter a nonzero change.' : ''),
                )
          }
        </div>
        <div style="display:grid;gap:5px;grid-template-columns:repeat(4,minmax(0,1fr))">
          ${[1, 12, 120, horizon].map(
            n => html`
            <button style="padding-inline:3px" ?disabled=${n > max} aria-pressed=${n === turn - g.turn} @click=${() => setDelay(n)}>
              ${n === 1 ? '1 mo' : n / 12 + ' yr'}
            </button>`,
          )}
        </div>
        <p>If applied today · <strong>${preview.summary}</strong></p>
        <small>${preview.detail}</small>
        <button class="primary" ?disabled=${!!blocked} @click=${() =>
          d.edit(
            draft => schedule(draft, id, turn, kind, amount),
            'Schedule decree',
          )}>Schedule for ${date(turn)}</button>
        ${blocked ? html`<small class="danger">${blocked}</small>` : null}
      </div>
      <div class="row"><h3>Pending decrees</h3><small style="text-align:right">${queue.length} / ${capacity}</small></div>
      <p>Decrees take effect once, in the order shown, before the monthly accounts close.</p>
      ${queue.map(
        (decree, index) => html`
        <div class="card" style="grid-template-columns:minmax(0,1fr) auto;align-items:center;border-left:3px solid ${index === 0 ? 'var(--mark)' : f.color}">
          <div>
            <strong>${date(decree.turn)}</strong> <small>· in ${decree.turn - g.turn} mo</small>
            <p>${description(decree)}</p>
          </div>
          <button aria-label=${'Cancel ' + description(decree) + ' on ' + date(decree.turn)} @click=${() =>
            d.edit(draft => {
              const entry = draft.factions[id]?.decrees?.[index]
              if (
                !entry ||
                entry.turn !== decree.turn ||
                entry.kind !== decree.kind ||
                entry.amount !== decree.amount
              )
                throw Error('The schedule changed. Choose a pending decree.')
              cancel(draft, id, index)
            }, 'Cancel decree')}>Cancel</button>
        </div>`,
      )}
      ${
        recent.length
          ? html`
        <div class="card">
          <h3>Recent outcomes</h3>
          ${recent.map(line => html`<p>${line.replace(label, '')}</p>`)}
        </div>`
          : null
      }
    `
  }
}
