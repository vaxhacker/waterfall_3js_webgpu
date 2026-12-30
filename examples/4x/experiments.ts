import { supplyPlans } from '@4xsimulator/sdk/society'
import { books } from '@4xsimulator/sdk/finance'
import { html, svg, nothing } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { date, type Desk, type Galaxy } from '@4xsimulator/sdk/model'
import { advance, standings } from '@4xsimulator/sdk/campaign'

const metrics = [
  'Population',
  'Colonies',
  'Fleet power',
  'Discoveries',
  'Credits',
  'Ore',
  'Operating net',
  'Income tax',
  'Transit riders',
  'Bond principal',
  'Public spending',
  'Employed',
  'Unemployed',
  'Essentials supplied %',
  'Migration',
  'Food',
  'Water',
  'Energy',
  'Crystals',
  'Alloys',
  'Household net',
  'People priced out',
  'Private fees',
  'Crown receipts',
  'Charter income',
  'Owner payouts',
  'Social dividends',
  'Jobs displaced',
]
function sample(g: Galaxy) {
  const opening = g.factions.some(f => !books(f).society.last) ? supplyPlans(g) : undefined
  const people = g.factions.map(() => 0)
  for (const s of g.systems)
    for (const p of s.planets) if (p.owner >= 0) people[p.owner] = people[p.owner]! + p.population
  return standings(g).map(({ id, worlds, power, tech, faction }) => {
    const b = books(faction)
    const entry = b.society.institutions.history[g.turn % 24]
    const t = entry?.turn === g.turn ? entry.totals : opening?.[id]?.households.totals
    const m = b.months[g.turn % b.months.length]
    const labor = b.society.last ?? opening?.[id]?.report
    const current = m?.turn === g.turn ? m : undefined
    return [
      people[id]!,
      worlds,
      power,
      tech,
      faction.credits,
      faction.ore,
      current?.credits ?? 0,
      current?.taxes ?? 0,
      current?.passengers ?? 0,
      b.debt,
      current ? current.grants + current.services : 0,
      labor?.employed ?? 0,
      labor?.idle ?? 0,
      labor?.supplied ?? 100,
      labor?.migrants ?? 0,
      b.society.stores.Food,
      b.society.stores.Water,
      b.society.stores.Energy,
      b.society.stores.Crystals,
      b.society.stores.Alloys,
      t?.net ?? 0,
      t?.excluded ?? 0,
      t?.fees ?? 0,
      t?.crown ?? 0,
      t?.companies ?? 0,
      t?.investors ?? 0,
      t?.dividend ?? 0,
      t?.displaced ?? 0,
    ]
  })
}

/** A detached run of the same clock. Viewing or abandoning a forecast never changes history. */
export class Experiment {
  readonly future: Galaxy
  readonly samples: number[][][]
  readonly events: string[] = []
  constructor(
    readonly start: Galaxy,
    readonly months: number,
  ) {
    this.future = structuredClone(start)
    this.samples = [sample(start)]
  }
  get done() {
    return this.samples.length > this.months
  }
  tick() {
    if (this.done) return
    advance(this.future, 1)
    const prefix = 'T' + this.future.turn + ' · '
    this.events.push(...this.future.log.filter(line => line.startsWith(prefix)).reverse())
    this.samples.push(sample(this.future))
  }
}
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
function display(run: Experiment, index: number) {
  const g = run.start
  const rows = g.factions.map((f, i) => ({ f, values: run.samples.map(sample => sample[i]![index]!) }))
  const values = rows.flatMap(row => row.values)
  const min = Math.min(0, ...values)
  const max = Math.max(1, ...values)
  const y = (v: number) => 12 + ((max - v) / (max - min)) * 157
  const x = (i: number) => 55 + (353 * i) / run.months
  const guide = (
    v: number,
  ) => svg`<line x1="55" x2="410" y1=${y(v)} y2=${y(v)} stroke="#c1f5ff38" stroke-dasharray="4 3"/>
   <text x="49" y=${y(v) + 4} text-anchor="end">${compact.format(v)}</text>`
  return html`<div class="card">
    <svg role="img" aria-label=${metrics[index] + ' by empire over ' + run.months + ' months'} viewBox="0 0 422 200" style="display:block;width:100%;font:12px ui-monospace,monospace;fill:#c3ddec">
      ${guide(max)}${guide(min)}${min < 0 && y(0) - y(max) > 15 && y(min) - y(0) > 15 ? guide(0) : nothing}
      ${rows.map(
        ({
          f,
          values,
        }) => svg`<polyline points=${values.map((v, i) => x(i) + ',' + y(v)).join(' ')} stroke=${f.color} stroke-width="2.1" fill="none" stroke-linejoin="round"/>
        <circle r="3" cx=${x(values.length - 1)} cy=${y(values.at(-1)!)} fill=${f.color}/>`,
      )}
      <text x="55" y="193">${date(g.turn)}</text><text x="410" y="193" text-anchor="end">${date(g.turn + run.months)}</text>
    </svg>
    ${rows.map(
      ({ f, values }) => html`<div class="row">
      <b style="color:${f.color}">${f.emblem} ${f.name}</b>
      <span class="mono" style="text-align:right">${values[0]!.toLocaleString()} → ${values.at(-1)!.toLocaleString()}</span>
    </div>`,
    )}
  </div>`
}

export function experimentsApp(d: Desk, report: (message: string, error?: boolean) => void): DesktopApp {
  let run: Experiment | undefined
  let metric = 0
  let scheduled = 0
  const cancel = () => {
    cancelAnimationFrame(scheduled)
    run = undefined
  }
  const begin = (years: number) => {
    d.speed = 0
    cancel()
    const trial = new Experiment(d.game, years * 12)
    run = trial
    report('Started a ' + years + '-year forecast')
    const step = () => {
      if (run !== trial || trial.start !== d.game) return
      try {
        const deadline = performance.now() + 14
        do trial.tick()
        while (!trial.done && performance.now() < deadline)
        if (!trial.done) scheduled = requestAnimationFrame(step)
        else report('Completed forecast to ' + date(trial.future.turn))
      } catch (e) {
        cancel()
        report(e instanceof Error ? e.message : 'Forecast stopped', true)
      }
      d.refresh()
    }
    scheduled = requestAnimationFrame(step)
  }
  return {
    id: 'experiments',
    title: 'Experiments',
    icon: 'meter',
    width: 492,
    description: 'Forecast up to ten years and compare the growth of every empire.',
    closed: cancel,
    view() {
      if (run && run.start !== d.game) cancel()
      const trial = run
      return html`<section class="instrument" data-panel="experiments" style="--plate:#143243;--mark:#8ff5ff">
        <h2>What happens next?</h2>
        <p>Pause the clock and run a copy of this galaxy. The same policies, leaders, wars and upkeep apply. Changes to the live galaxy discard the preview.</p>
        <div class="row">${[1, 5, 10].map(n => html`<button aria-pressed=${trial?.months === n * 12} @click=${() => begin(n)}>${n === 1 ? '1 year' : n + ' years'}</button>`)}</div>
        ${
          trial
            ? html`<label>Compare empires ${indexedSelect(
                { label: 'Forecast metric' },
                metrics,
                metric,
                n => {
                  metric = n
                  d.refresh()
                },
              )}</label>
        ${display(trial, metric)}
        ${
          !trial.done
            ? html`<progress aria-label="Forecast progress" max=${trial.months} value=${trial.samples.length - 1} style="width:100%"></progress>`
            : html`
          <div class="card"><h3>Latest developments</h3>
          ${trial.events
            .slice(-5)
            .reverse()
            .map(message => html`<small>${message}</small>`)}
          <small>${trial.events.length.toLocaleString()} events in this forecast</small></div>
          <button class="primary" @click=${() => {
            if (d.game !== trial.start) return
            d.edit(
              draft => Object.assign(draft, trial.future),
              'Applied forecast to ' + date(trial.future.turn),
              trial.events,
            )
          }}>Apply forecast to ${date(trial.future.turn)}</button>
          <small>Apply creates one step in History. Undo it to try another design.</small>
        `
        }
        <button @click=${() => {
          cancel()
          d.refresh()
        }}>Discard forecast</button>`
            : html`<p>Try changing a treaty, adding soldiers or appointing a scientist before the next forecast.</p>`
        }
      </section>`
    },
  }
}
