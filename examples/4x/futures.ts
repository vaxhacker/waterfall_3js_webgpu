import { html, nothing, svg } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { advance } from '@4xsimulator/sdk/campaign'
import { books, choices, setBudget, type Budget } from '@4xsimulator/sdk/finance'
import { choose } from '@4xsimulator/sdk/leaders'
import { collectNotes, date, type Desk, type Galaxy } from '@4xsimulator/sdk/model'

const metrics = ['Treasury', 'Residents', 'Science', 'Tax receipts'] as const
type Sample = Record<(typeof metrics)[number], number>
const fields = [
  ['tax', 'Income tax'],
  ['services', 'Services'],
  ['grants', 'Lab grants'],
] as const
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const delta = new Intl.NumberFormat('en-US', { signDisplay: 'exceptZero' })

function sample(g: Galaxy, id: number, previous?: Sample): Sample {
  const f = g.factions[id]!
  let residents = 0
  for (const system of g.systems)
    for (const p of system.planets) if (p.owner === id) residents += p.population
  // Accumulate each close before the 24-month statement ring rolls over.
  const { months } = books(f)
  const entry = months[g.turn % months.length]
  const close = previous && entry?.turn === g.turn ? entry : undefined
  return {
    Treasury: f.credits,
    Residents: residents,
    Science: (previous?.Science ?? 0) + (close?.science ?? 0),
    'Tax receipts': (previous?.['Tax receipts'] ?? 0) + (close?.taxes ?? 0),
  }
}

/** A private copy with the original player and AI restored before the first month. */
export class BudgetPath {
  readonly future: Galaxy
  readonly samples: Sample[]
  readonly events: string[] = []
  firstNegative: number | undefined
  constructor(
    start: Galaxy,
    readonly id: number,
    patch?: Partial<Budget>,
  ) {
    this.future = structuredClone(start)
    const g = this.future
    if (patch) {
      g.player = id
      collectNotes(g, this.events, () => setBudget(g, patch))
      g.player = start.player
    }
    this.samples = [sample(g, id)]
    if (g.factions[id]!.credits < 0) this.firstNegative = g.turn
  }
  tick() {
    const g = this.future
    collectNotes(g, this.events, () => advance(g, 1))
    this.samples.push(sample(g, this.id, this.samples.at(-1)))
    if (g.factions[this.id]!.credits < 0) this.firstNegative ??= g.turn
  }
}

interface Comparison {
  source: Galaxy
  turn: number
  months: number
  current: BudgetPath
  trial: BudgetPath
}

function plot(run: Comparison, metric: keyof Sample, month: number) {
  const a = run.current.samples.map(row => row[metric])
  const b = run.trial.samples.map(row => row[metric])
  const low = Math.min(...a, ...b)
  const high = Math.max(low + 1, ...a, ...b)
  const x = (i: number) => 64 + (314 * i) / run.months
  const y = (v: number) => 12 + (108 * (high - v)) / (high - low)
  const guide = (v: number) => svg`
    <line x1="64" x2="378" y1=${y(v)} y2=${y(v)} stroke="#c1e7ff44" />
    <text x="57" y=${y(v) + 5} text-anchor="end">${compact.format(v)}</text>`
  const trace = (values: number[], color: string, dashed: boolean) => svg`
    <polyline points=${values.map((v, i) => x(i) + ',' + y(v)).join(' ')}
      fill="none" stroke=${color} stroke-width="3" stroke-linejoin="round" stroke-dasharray=${dashed ? '7 5' : 'none'} />
    <circle cx=${x(month)} cy=${y(values[month]!)} r=${dashed ? 5 : 4}
      fill=${dashed ? 'none' : color} stroke=${color} stroke-width="2" />`
  return html`<svg role="img" aria-label=${metric + ' in both futures over ' + run.months + ' months'}
    viewBox="0 0 390 152" style="display:block;width:100%;font:15px system-ui;fill:#c9e5f8">
    ${guide(high)}${guide(low)}${low < 0 && y(0) > 32 && y(0) < 100 ? guide(0) : nothing}
    <line x1=${x(month)} x2=${x(month)} y1="8" y2="124" stroke="#fff9" />
    ${trace(b, '#86f6da', false)}${trace(a, '#ffca85', true)}
    <text x="64" y="145">${date(run.turn)}</text>
    <text x="378" y="145" text-anchor="end">${date(run.turn + run.months)}</text>
  </svg>`
}

export function panel(d: Desk, realm: () => number): () => unknown {
  let draft: { id: number; seed: number; values: Partial<Budget> } | undefined
  let run: Comparison | undefined
  let years = 1
  let metric = 0
  let month = 0
  let error = ''
  const valid = (r: Comparison) =>
    run === r && !d.speed && d.game === r.source && r.turn === d.game.turn && realm() === r.trial.id
  const reset = () => {
    run = undefined
    error = ''
    d.refresh()
  }
  const begin = (source: Galaxy, id: number, changes: Partial<Budget>) => {
    if (d.game !== source || realm() !== id) return
    d.speed = 0
    error = ''
    const months = years * 12
    const comparison = {
      source,
      turn: source.turn,
      months,
      current: new BudgetPath(source, id),
      trial: new BudgetPath(source, id, changes),
    }
    run = comparison
    month = months
    const { current, trial } = comparison
    const step = () => {
      if (!valid(comparison)) {
        if (run === comparison) reset()
        return
      }
      try {
        const deadline = performance.now() + 9
        do {
          const next = current.samples.length === trial.samples.length ? current : trial
          next.tick()
        } while (trial.samples.length <= months && performance.now() < deadline)
        if (trial.samples.length <= months) requestAnimationFrame(step)
      } catch (e) {
        run = undefined
        error = e instanceof Error ? e.message : 'Comparison stopped.'
      }
      d.refresh()
    }
    requestAnimationFrame(step)
    d.refresh()
  }
  const adopt = (r: Comparison, path: BudgetPath, name: string) => {
    if (!valid(r) || r.trial.samples.length <= r.months || month !== r.months) return
    d.speed = 0
    if (
      d.edit(g => Object.assign(g, path.future), name + ' budget to ' + date(path.future.turn), path.events)
    ) {
      draft = undefined
      reset()
    }
  }
  const results = (r: Comparison) => {
    const a = r.current.samples[month]!
    const b = r.trial.samples[month]!
    const first = (turn?: number) => (turn === undefined ? 'never' : date(turn))
    return html`<div class="card">
      ${choose('Chart', metrics, metric, i => {
        metric = i
        d.refresh()
      })}
      <div class="row"><b style="color:#ffca85">┄ Current</b><b style="color:#86f6da">━ Trial</b></div>
      ${plot(r, metrics[metric]!, month)}
      <label>Inspect ${date(r.turn + month)}
        ${rangeInput({
          label: 'Inspect month',
          value: month,
          min: 0,
          max: r.months,
          step: 1,
          unit: 'months',
          tip: 'Inspect both paths from ' + date(r.turn) + ' to ' + date(r.turn + r.months),
          change: value => {
            month = value
            d.refresh()
          },
        })}
      </label>
      <table aria-label=${'Budget comparison at ' + date(r.turn + month)}
        style="width:100%;table-layout:fixed;text-align:right;font:13px system-ui;font-variant-numeric:tabular-nums">
        <thead><tr><th style="text-align:left">Measure</th>
          <th style="color:#ffca85">Current</th><th style="color:#86f6da">Trial</th>
        </tr></thead>
        <tbody>${metrics.map(
          key => html`
          <tr style="vertical-align:top">
            <th scope="row" style="text-align:left;font-weight:500">${key}</th>
            <td>${a[key].toLocaleString()}</td>
            <td>${b[key].toLocaleString()}<small style="display:block">${delta.format(b[key] - a[key])}</small></td>
          </tr>`,
        )}</tbody>
      </table>
      <small>Science and tax receipts add up from the start. Differences compare the trial with the current budget.</small>
      ${
        r.current.firstNegative !== undefined || r.trial.firstNegative !== undefined
          ? html`<small>First negative balance over ${r.months} months · Current ${first(r.current.firstNegative)} · Trial ${first(r.trial.firstNegative)}</small>`
          : nothing
      }
    </div>
    ${
      month === r.months
        ? html`<small>Advance the entire galaxy to ${date(r.turn + month)}. Undo restores the starting month.</small>
        <div class="grid">
          <button @click=${() => adopt(r, r.current, 'Current')}>Adopt current</button>
          <button class="primary" @click=${() => adopt(r, r.trial, 'Trial')}>Adopt trial</button>
        </div>`
        : html`<button @click=${() => {
            month = r.months
            d.refresh()
          }}>Return to final month</button>`
    }`
  }
  return () => {
    const g = d.game
    const id = realm()
    const { budget, society } = books(g.factions[id]!)
    const wageFree = ['Hive', 'Machine'].includes(society.rules.system)
    const values: Partial<Budget> =
      draft?.id === id && draft.seed === g.seed ? draft.values : { grants: budget.grants === 4 ? 0 : 4 }
    const changes: Partial<Budget> = {}
    const controls = fields.map(([key, label]) => {
      if (key === 'tax' && wageFree) return nothing
      const rates = choices[key]
      const amount = values[key] ?? budget[key]
      if (amount !== budget[key]) changes[key] = amount
      return choose(
        label,
        rates.map(n => n + (key === 'tax' ? '%' : ' mana')),
        rates.indexOf(amount),
        i => {
          draft = { id, seed: g.seed, values: { ...values, [key]: rates[i]! } }
          reset()
        },
      )
    })
    const result = run && valid(run) ? run : undefined
    const issue = !Object.keys(changes).length
      ? 'Change a trial amount to compare budgets.'
      : g.turn >= Number.MAX_SAFE_INTEGER - years * 12
        ? 'Choose a shorter period before the calendar ends.'
        : ''
    return html`<div class="card">
      <h3>Trial budget</h3>
      <small>Current · ${wageFree ? 'No wage tax' : budget.tax + '% tax'} · ${budget.services} mana services · ${budget.grants} mana lab grants</small>
      <div class="row">${controls}</div>
      <small>Services and grants cost credits per colony each month.</small>
      <div class="row">${[1, 3, 5].map(
        n =>
          html`<button aria-pressed=${years === n} @click=${() => {
            if (years === n) return
            years = n
            reset()
          }}>${n === 1 ? '1 year' : n + ' years'}</button>`,
      )}</div>
      ${
        result
          ? html`<button @click=${reset}>${result.trial.samples.length <= result.months ? 'Cancel comparison' : 'Discard comparison'}</button>`
          : html`<button class="primary" ?disabled=${!!issue} @click=${() => begin(g, id, changes)}>Compare futures</button>
          <small>${issue || 'Pause the clock and run two copies from ' + date(g.turn) + '. Both keep the same starting orders.'}</small>`
      }
    </div>
    ${error ? html`<p role="alert">${error}</p>` : nothing}
    ${
      result
        ? result.trial.samples.length <= result.months
          ? html`<progress aria-label="Comparison progress" style="width:100%" max=${result.months} value=${result.trial.samples.length - 1}></progress>`
          : results(result)
        : nothing
    }`
  }
}
