import { DonutBook } from '@waterfallsim/donut/book'
import { html } from 'lit'
import { selectField } from '@waterfallsim/sdk/controls'
import { calculate } from '@waterfallsim/donut/calculator'
import { surveyResults, type ControlReading } from '@waterfallsim/donut/encyclopedia'
import { gridTrial } from '@waterfallsim/donut/research'
import { fmtPair, PRESETS, presetById, presetTerms, type Pair } from '@waterfallsim/donut/math'
import { readPoint, type Scene } from '@waterfallsim/donut/scene'

const display = (n: number) => Number(n.toPrecision(11)).toString()
const pairText = (p: Pair) => p.y === 0 ? display(p.x) :
  display(p.x) + (p.y < 0 ? ' − ' : ' + ') + display(Math.abs(p.y)) + 'i'
const input = (e: Event) => e.currentTarget as HTMLInputElement

/** Local reading position, calculator memory and experimental controls.
 * The reference views only read the shared scene. */
export class ReferenceApps {
  readonly book: DonutBook
  private expression = 'abs(z)'
  private ans = { x: 0, y: 0 }
  private history: { text: string, result: string }[] = []
  private error = ''
  private preset = 'd-smeared'
  private count = 5
  constructor(private readonly update: () => void) { this.book = new DonutBook(update) }

  encyclopedia(s: Scene, controls: ControlReading[] = []) {
    return this.book.render(s, controls, () => this.calculator(s), () => this.research())
  }

  calculator(s: Scene) {
    const set = (text: string) => { this.expression = text; this.error = ''; this.update() }
    const run = () => {
      try {
        this.ans = calculate(this.expression, s, this.ans)
        this.history.unshift({ text: this.expression, result: pairText(this.ans) })
        this.history.length = Math.min(10, this.history.length)
        this.error = ''
      } catch (e) { this.error = e instanceof Error ? e.message : 'Invalid expression.' }
      this.update()
    }
    return html`<div class="row"><b>Degrees · complex</b><output>z = ${fmtPair(readPoint(s))}</output></div>
      <form class="row" @submit=${(e: Event) => { e.preventDefault(); run() }}>
        <input aria-label="Expression" maxlength="300" spellcheck="false" autocomplete="off"
          .value=${this.expression} @input=${(e: Event) => set(input(e).value)}>
        <button type="submit" class="primary" aria-label="Evaluate">=</button>
      </form>
      ${this.error ? html`<p role="alert">${this.error}</p>` : html`<output aria-live="polite">ans = ${pairText(this.ans)}</output>`}
      <div class="keypad">${['sin','cos','tan','abs','arg','sqrt','(',')','^','÷','7','8','9','π','×','4','5','6','i','−',
        '1','2','3','z','+','0','.','ans','⌫','Clear'].map(key => html`<button @click=${(e: Event) => {
          const box = input(e).closest('.worksheet, .instrument')!.querySelector<HTMLInputElement>('input[aria-label="Expression"]')!
          const start = box.selectionStart ?? this.expression.length
          const end = box.selectionEnd ?? start
          const fn = ['sin','cos','tan','abs','arg','sqrt'].includes(key)
          if (key === 'Clear') box.value = ''
          else if (key === '⌫') box.setRangeText('', start === end ? Math.max(0,start - 1) : start,end,'end')
          else box.setRangeText(fn ? key + '(' : key,start,end,'end')
          set(box.value)
        }}>${key}</button>`)}</div>
      <small>Use × between factors. Try cis(u) or abs(z)^2−x^2−y^2. See Calculator in Encyclopedia for all functions. Choose a calculation to reuse it.</small>
      ${this.history.map(row => html`<button class="entry" @click=${() => set(row.text)}>${row.text}<strong>${row.result}</strong></button>`)}`
  }

  research() {
    const report = surveyResults()
    const eligible = new Set(report.rows.map(r => r.id))
    const list = PRESETS.filter(p => eligible.has(p.id))
    const row = report.rows.find(r => r.id === this.preset && r.n === this.count)!
    const t = gridTrial(presetTerms(presetById(row.id)!), row.k, row.n)
    return html`<h3>Does a finer grid always help?</h3>
      <p>Estimate wave k on the striped donut. Compare N samples with the average of two grids offset by half a spacing.</p>
      ${selectField({ label: 'Study list' }, list.map(p =>
        html`<option value=${p.id} .selected=${p.id === this.preset}>${p.name} · ${p.id}</option>`),
        v => { this.preset = v; this.update() })}
      <div class="row"><b>k = ${row.k}</b>
        ${selectField({ label: 'Grid size' }, Array.from({ length: 16 }, (_,i) =>
          html`<option .selected=${this.count === i+1} value=${i+1}>N = ${i+1}</option>`),
          v => { this.count = Number(v); this.update() })}</div>
      <dl>${Object.entries({ Actual: t.expected, First: t.first, Shifted: t.half, Combined: t.combined,
        'Direct 2N': t.twice, Predicted: t.predicted }).map(([key,p]) =>
          html`<dt>${key}</dt><dd>${fmtPair(p)}</dd>`)}</dl>
      <output>Error ${t.before.toPrecision(5)} → ${t.after.toPrecision(5)}</output>
      <p>Surviving numbers satisfy n = k + 2Nq for integer q. Here they are ${t.survivors.join(', ')}.</p>
      <section><b>${report.rows.length} trials · ${eligible.size} lists</b>
        <p>${report.better} improved, ${report.worse} worsened, ${report.unchanged} tied within 10⁻⁸.</p></section>
      <small>Repeats count. The grids together use twice as many samples. See Half-step sampling in Encyclopedia for the derivation, limitations and counterexample.</small>`
  }
}
