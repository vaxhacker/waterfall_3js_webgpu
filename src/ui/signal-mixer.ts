import { LitElement, html, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { channels } from '@waterfallsim/studio/scene/setting-options'
import { scoreSource } from '@waterfallsim/studio/scene/scene-signals'
import { contributing, mixModes, mixSource, sourceLimit, type MixLane, type MixReading, type MixSource, type SignalMix } from '@waterfallsim/studio/scene/signal-mix'
import type { Request } from '@waterfallsim/studio/scene/input-source'
import { controlAvailable, keepsFocus } from '@waterfallsim/studio/ui/concealed'
import { closeOutside } from '@waterfallsim/studio/ui/floating-choice'
import { signalName, simulationSources } from '@waterfallsim/studio/ui/input-routing'
import { levelText, type MixSourceRow } from '@waterfallsim/studio/ui/mix-source'
import { labelWords } from '@waterfallsim/studio/ui/screen-words'
import '@waterfallsim/studio/ui/route-sources'
import shared from './styles/signal-controls.css'
import terminal from './styles/signal-terminal.css'
import styles from './styles/signal-mixer.css'

const palette = ['var(--source-a, #ffbc6b)', 'var(--source-b, #87bdff)', 'var(--source-c, #cda1ff)']
const letters = 'ABC'
// Kick, Rain level, Impact trigger, the first LFO and the Octopus dial.
const starters = [30, 7, 12, 'A', 'Manual'] as const
const hints = {
  Mix: 'Weighted average. One source alone stays at full strength.',
  Add: 'Add the weighted signals and limit the result to 100%.',
  Subtract: 'Start with the first audible source and subtract the rest.',
  Multiply: 'Multiply weighted signals. A source at zero closes the gate.',
}

/** No scene or destination dependencies. A host passes a patch, its
 * sampled values and the current input. All edits return a new patch. */
export class SignalMixer extends LitElement {
  static override styles = [shared, styles, terminal]
  static override properties = {
    mix: { attribute: false }, reading: { attribute: false }, mode: {}, device: { attribute: false },
    choosing: { state: true }, frozen: { state: true },
  }
  declare mix: SignalMix
  declare reading?: MixReading
  declare mode?: Request
  declare device?: object
  declare private choosing: number | undefined
  declare private frozen: MixReading | undefined
  private readonly simulation = simulationSources(this)
  private readonly words = labelWords(this)

  constructor() {
    super()
    closeOutside(this, () => this.renderRoot.querySelector('.picker'), () => { this.choosing = undefined })
  }

  private label(lane: MixLane) {
    return typeof lane === 'number' ? signalName(lane, this.mode) : lane === 'Manual' ? lane : 'LFO ' + lane
  }
  private edit(change: Partial<SignalMix>) {
    if (!controlAvailable(this)) return
    this.dispatchEvent(new CustomEvent('mix-edit', { detail: { ...this.mix, ...change } }))
  }
  private async returnFocus(index: number) {
    const current = keepsFocus(this)
    await this.updateComplete
    if (!current() || !controlAvailable(this)) return
    const row = this.renderRoot.querySelectorAll<MixSourceRow>('mix-source')[index]
    if (row) row.focus()
    else this.renderRoot.querySelector<HTMLButtonElement>('.add')?.focus()
  }
  private cancel() {
    const index = this.choosing
    this.choosing = undefined
    if (index !== undefined) void this.returnFocus(index)
  }
  private async choose(index: number) {
    if (this.choosing === index) return this.cancel()
    const current = keepsFocus(this)
    this.choosing = index
    await this.updateComplete
    if (current() && this.choosing === index && controlAvailable(this))
      this.renderRoot.querySelector<HTMLButtonElement>('.picker button')?.focus()
  }
  private picker(index: number) {
    const { sources } = this.mix, before = sources[index], device = this.device
    const pick = (lane: MixLane) => {
      if (this.choosing !== index || this.device !== device || this.mix.sources[index] !== before) return
      const rows = this.mix.sources.slice()
      rows[index] = before ? { ...before, lane } : mixSource(lane)
      this.choosing = undefined
      this.frozen = undefined
      this.edit({ sources: rows })
      void this.returnFocus(index)
    }
    return keyed(device, html`<div class="picker ${before ? '' : 'adding'}" @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); this.cancel() }
    })}>
      <div class="tools">
        <strong>${before ? this.words('Replace ' + letters[index], 'Replace ' + this.label(before.lane)) : this.words('Add ' + letters[index], 'Add source')}</strong>
        <button @click=${this.cancel}>Cancel</button>
      </div>
      <route-sources .pickOnly=${true} .mode=${this.mode}
        .lane=${typeof before?.lane === 'number' ? before.lane : undefined}
        @lane-change=${(event: CustomEvent<MixLane>) => pick(event.detail)}></route-sources>
      <div class="tools internal">
        <small>${this.words('Internal', 'LFOs')}</small>
        ${[...channels, 'Manual' as const].map(lane => html`<button aria-pressed=${before?.lane === lane}
          @click=${() => pick(lane)}>${this.label(lane)}</button>`)}
      </div>
    </div>`)
  }
  private row(source: MixSource, i: number, sample?: MixReading) {
    const { sources, solo } = this.mix
    const remove = () => {
      this.choosing = undefined
      this.frozen = undefined
      this.edit({ sources: sources.filter((_, j) => j !== i), solo: solo === i ? -1 : solo > i ? solo - 1 : solo })
      void this.returnFocus(Math.min(i, sources.length - 2))
    }
    return keyed(source.lane, html`<mix-source .source=${source} .letter=${letters[i]} .label=${this.label(source.lane)}
      .value=${sample?.values[i]} .time=${sample?.time} .color=${palette[i]} .solo=${solo === i}
      .choosing=${this.choosing === i} ?data-open=${this.choosing === i} .paused=${!!this.frozen} ?dimmed=${!contributing(this.mix, i)}
      @source-edit=${(e: CustomEvent<MixSource>) => this.edit({ sources: sources.map((s, j) => i === j ? e.detail : s) })}
      @solo-source=${() => this.edit({ solo: i === solo ? -1 : i })}
      @replace-source=${() => this.choose(i)} @remove-source=${remove}></mix-source>`)
  }
  protected override updated() {
    // A host can make room for the list while it is open.
    this.toggleAttribute('data-open', this.choosing !== undefined)
  }
  protected override render() {
    const { sources, mode, bypass } = this.mix
    const sample = this.frozen ?? this.reading
    const op = mode === 'Multiply' ? ' × ' : mode === 'Subtract' ? ' − ' : ' + '
    const total = sources.reduce((sum, s, i) => sum + (contributing(this.mix, i) ? s.weight : 0), 0)
    const share = (weight: number) => mode === 'Mix' && total ? +(100 * weight / total).toFixed(1) : weight
    const audible = sources.flatMap(({ lane, weight }, i) => contributing(this.mix, i) ?
      [html`<span style="color:${palette[i]}">${share(weight)}% ${this.label(lane)}</span>`] : [])
    const sampleId = JSON.stringify(sources.map(s => s.lane))
    const index = this.choosing
    return html`<section class="sheet" aria-label="Sources">
      <div class="rail"><b>01</b><strong>Sources</strong><small>${sources.length} / ${sourceLimit}</small>
        <button class="add" ?disabled=${sources.length >= sourceLimit} aria-expanded=${this.choosing === sources.length}
          @click=${() => this.choose(sources.length)}>+ Add source</button>
      </div>
      ${sources.map((s, i) => this.row(s, i, sample))}
      ${index !== undefined && index <= sources.length ? this.picker(index) : !sources.length ? html`<div class="empty">
        <strong>Start with a signal</strong>
        <small>Blend up to three envelopes, then map the result below.</small>
        <div class="tools">${starters.filter(lane => typeof lane !== 'number' || scoreSource(lane) || this.simulation()).map(lane =>
          html`<button @click=${() => this.edit({ sources: [mixSource(lane)] })}>+ ${this.label(lane)}</button>`)}
        </div></div>` : nothing}
    </section>
    <section class="sheet result" aria-label="Result">
      <div class="rail"><b>02</b><strong>Result</strong>
        <button type="button" ?disabled=${!sources.length} aria-pressed=${bypass}
          @click=${() => this.edit({ bypass: !bypass })}>${bypass ? 'Bypassed' : 'Bypass'}</button>
        <div class="modes" role="group" aria-label="How to combine sources">
          ${mixModes.map(name => html`<button title=${hints[name]} aria-pressed=${mode === name} ?disabled=${!sources.length}
            @click=${() => this.edit({ mode: name })}>${name}</button>`)}
        </div>
        <output aria-label="Combined level" aria-live="off">${levelText(sample?.value)}</output>
      </div>
      <signal-scope .identity=${sampleId} .colors=${[...palette.slice(0, sources.length), 'var(--mint)']}
        .sample=${sample && { time: sample.time, values: [...sample.values, sample.value] }} .paused=${!!this.frozen}></signal-scope>
      <div class="readout">
        <div>${bypass ? html`<strong>Bypassed · </strong>` : nothing}
          ${audible.length ? audible.map((term, i) => html`${i ? op : ''}${term}`) :
            sources.length ? 'All sources muted' : 'Waiting for a source'}
        </div>
        <button ?disabled=${!sample} aria-pressed=${!!this.frozen}
          @click=${() => { this.frozen = this.frozen ? undefined : this.reading }}>
          ${this.frozen ? 'Resume scope' : 'Pause scope'}</button>
      </div>
      <small>4 s · ${hints[mode]}${this.frozen ? ' Scope frozen. Destinations remain live.' : ''}</small>
    </section>`
  }
}
customElements.define('signal-mixer', SignalMixer)
