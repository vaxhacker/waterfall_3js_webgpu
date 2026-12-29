import { html, LitElement, nothing, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { glueVoice, glueVoices } from '@waterfallsim/studio/scene/glue-models'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { harmonicFloor, probeBank, probeViews, type Probe, type ProbeDials, type ProbeView } from '@waterfallsim/studio/ui/glue-probes'
import styles from './styles/glue-bench.css'

const ticks = [0, 1, 2, 3, 4]
const names = ['Strip', 'Compare']
// Saved strips keep an independent base selector. The detector, graph,
// labels and reference swap all need the same resolved voice instead.
const voice = (s: ProbeDials) => glueVoice(s.audioGlueModel, s.audioGlueMachine)
const unit = (view: ProbeView) => view === 'Waveform' ? '% FS' : view === 'Harmonics' ? 'dBc' : 'dB'
const fixed = (x: number, digits: number) => Number(x.toFixed(digits)).toString().replace('-', '−')
const reading = (view: ProbeView, n: number) => {
  if (view === 'Harmonics') return n <= harmonicFloor ? '< −100' : fixed(n, 1)
  return view === 'Waveform' ? fixed(n * 100, 1) : n.toFixed(2)
}

// A signed sample is not a loudness measurement. Likewise two clipped
// spectrum bins do not tell us the distance between their true levels.
function difference(view: ProbeView, a: number, b: number, model: number, reference: number) {
  const stronger = glueVoices[a > b ? model : reference]
  const other = glueVoices[a > b ? reference : model]
  const gap = Math.abs(a - b)
  if (view === 'Harmonics') {
    if (Math.max(a, b) <= harmonicFloor) return 'Both readings are below the display floor.'
    if (Math.min(a, b) <= harmonicFloor) return `Only ${stronger} rises above the display floor here.`
    if (gap < .05) return 'The relative levels agree within 0.05 dB.'
    return `This harmonic is ${fixed(gap, 1)} dB stronger on ${stronger} relative to the fundamental.`
  }
  if (view === 'Waveform') {
    if (gap < .0005) return 'The samples agree within 0.05% of full scale.'
    return `The samples differ by ${fixed(gap * 100, 1)}% of full scale.`
  }
  if (gap < .005) return 'Both circuits show the same reduction within 0.005 dB.'
  return `${stronger} applies ${gap.toFixed(2)} dB more reduction than ${other}.`
}

function position(view: ProbeView, fraction: number, frequency: number) {
  if (view === 'Harmonics') return `H${2 + Math.round(fraction * 7)}`
  if (view === 'Waveform') return `${fixed(fraction * 1000 / frequency, 3)} ms`
  if (view === 'Attack') return `${fixed(fraction * 20, 3)} ms`
  return `${fixed(fraction * 1200, 0)} ms`
}

// Use the same vertical scale for both circuits. The gain display runs
// downwards from zero like Glue's small pulse. On the audio views positive
// sample values and stronger partials go up. Leave room for overshoot.
function scale(view: ProbeView, a: number[], b: number[], peak: number) {
  if (view === 'Harmonics') return [0, harmonicFloor] as const
  if (view === 'Waveform') {
    const highest = Math.max(peak, ...a, ...b, -Math.min(...a, ...b))
    const edge = Math.ceil(highest * 8) / 8
    return [edge, -edge] as const
  }
  const max = Math.max(1, ...a, ...b)
  return [0, Math.ceil(max / 2) * 2] as const
}

/** Scratch measurements in the rack. Browsing the reference, choosing a
 * test and reading a sample never tune the instrument. Only the Use button
 * requests a single write through the parent strip's normal editing path. */
export class GlueBench extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { dials: { attribute: false } }
  declare dials: ProbeDials
  private readonly measure = probeBank()
  private view: ProbeView = 'Attack'
  private reference = 2
  private above = 12
  private hold = 1000
  private frequency: 80 | 1000 = 1000
  private peak = .5
  // Remember a time for each view. A normalized phase also keeps the same
  // point on the waveform selected when switching from 1 kHz to 80 Hz.
  private readonly cursor = { Attack: .05, Release: .25, Waveform: .25, Harmonics: 0 }

  protected override willUpdate(changes: Map<PropertyKey, unknown>) {
    const previous = changes.get('dials') as ProbeDials | undefined
    const current = voice(this.dials)
    // This also covers a preset, Undo, or a circuit edited in another
    // window. Wait for the parent to confirm the change before swapping.
    if (this.reference === current) {
      const other = previous && voice(previous)
      this.reference = other !== undefined && other !== current ? other : current === 2 ? 1 : 2
    }
  }

  private group<T extends string | number>(label: string, choices: readonly T[], selected: T,
    set: (v: T) => void, text: (v: T) => string = String) {
    return html`<div class="choices" role="group" aria-label=${label}>
      ${choices.map(v => html`<button aria-pressed=${v === selected}
        @click=${() => { set(v); this.requestUpdate() }}>${text(v)}</button>`)}
    </div>`
  }

  private controls(probe: Probe) {
    return probe.kind === 'Tone' ? html`
      ${this.group('Test frequency', [80, 1000] as const, this.frequency,
        v => { this.frequency = v }, hz => hz === 80 ? '80 Hz' : '1 kHz')}
      ${this.group('Test peak', [.25, .5, 1], this.peak, v => { this.peak = v }, v => `${v * 100}% peak`)}
    ` : html`
      ${this.group('Key above threshold', [6, 12, 24], this.above, v => { this.above = v }, v => `+${v} dB`)}
      ${probe.kind === 'Release' ? this.group('Hold before release', [10, 160, 1000], this.hold,
        v => { this.hold = v }, v => v === 1000 ? '1 s hold' : `${v} ms hold`) : nothing}
    `
  }

  private chart(a: number[], b: number[], index: number, description: string) {
    const view = this.view
    const spectrum = view === 'Harmonics'
    const [top, bottom] = scale(view, a, b, this.peak)
    const height = (n: number) => (n - top) / (bottom - top)
    const last = a.length - 1
    const x = (i: number) => spectrum ? (i + .5) / a.length : i / last
    const path = (samples: number[]) => samples.map((n, i) =>
      `${i ? 'L' : 'M'}${(x(i) * 600).toFixed(2)} ${(height(n) * 180).toFixed(2)}`).join('')
    const axis = spectrum ? a.map((_, i) => i) : ticks.map(i => i * last / 4)
    const caption = spectrum ? 'Harmonics · dBc' : view === 'Waveform' ? 'Amplitude · % FS' : 'Reduction · dB'
    return html`<div class="scope">
      <div class="axis"><span>${caption}</span><span>${spectrum ? 'Order' : 'Time · ms'}</span></div>
      <div class="plot">
        ${ticks.map(i => html`<span class="y" style="top:${25 * i}%">${fixed(
          (top + (bottom - top) * i / 4) * (view === 'Waveform' ? 100 : 1), 2)}</span>`)}
        ${axis.map(i => html`<span class="x" style="left:${100 * x(i)}%">${position(view, i / last, this.frequency).replace(' ms', '')}</span>`)}
        ${guard([view, a, b], () => svg`<svg aria-hidden="true" viewBox="0 0 600 180" preserveAspectRatio="none">
          ${ticks.map(i => svg`<path class="grid" d=${`M0 ${45 * i}h600`}/>`)}
          ${axis.map(i => svg`<path class="grid" d=${`M${x(i) * 600} 0v180`}/>`)}
          ${[a,b].map((samples, side) => spectrum
            ? samples.map((n, i) => svg`<rect class=${side ? 'other' : 'own'}
              x=${x(i) * 600 + (side ? 2 : -24)} y=${height(n) * 180}
              width="22" height=${(1 - height(n)) * 180}/>`)
            : svg`<path class=${side ? 'other' : 'own'} d=${path(samples)}/>`)}
        </svg>`)}
        <div class=${spectrum ? 'cursor band' : 'cursor'} style="left:${100 * x(index)}%">
          ${spectrum ? nothing : [a,b].map((samples,i) => html`<i class=${i ? 'other' : 'own'}
            style="top:${100 * height(samples[index] ?? 0)}%"></i>`)}
        </div>
        <input type="range" aria-label="Measurement cursor" aria-valuetext=${description}
          min="0" max=${last} .value=${String(index)} class=${spectrum ? 'bins' : ''}
          @input=${(e: Event) => {
            this.cursor[view] = (e.currentTarget as HTMLInputElement).valueAsNumber / last
            this.requestUpdate()
          }}>
      </div>
    </div>`
  }

  protected override render() {
    if (!this.dials) return nothing
    const view = this.view, model = voice(this.dials), ref = this.reference
    const probe: Probe = view === 'Attack' || view === 'Release'
      ? { kind: view, above: this.above, hold: this.hold }
      : { kind: 'Tone', frequency: this.frequency, peak: this.peak }
    const field = view === 'Harmonics' ? 'harmonics' : 'wave'
    const a = this.measure(this.dials, model, probe)[field]
    const b = this.measure(this.dials, ref, probe)[field]
    const index = Math.round(this.cursor[view] * (a.length - 1))
    const time = position(view, index / (a.length - 1), this.frequency)
    const values = [a[index] ?? 0, b[index] ?? 0]
    const labels = [model, ref].map((id, side) =>
      `${glueVoices[id]} ${reading(view, values[side] ?? 0)} ${unit(view)}`)
    const description = [time, ...labels].join(', ')
    const note = probe.kind === 'Tone'
      ? `Color ${fixed(this.dials.audioGlueColor, 1)}%. A sine at unity ratio isolates the color stage. ` +
        (view === 'Harmonics' ? 'Each bar is relative to its own fundamental.' : 'One cycle after 250 ms of warmup.')
      : `The key rises ${this.above} dB above threshold. ` +
        (view === 'Release' ? `Time starts when the ${this.hold} ms hold ends.` : 'Time starts at the leading edge.')
    return html`
      <section aria-label="Circuit comparison">
        <header><strong>Compare circuits</strong><small>Silent test · 48 kHz</small>
          <button class="close" aria-label="Close comparison"
            @click=${() => this.dispatchEvent(new Event('dismiss'))}>×</button></header>
        <div class="toolbar">
          ${this.group('Measurement', probeViews, view, v => { this.view = v })}
          ${this.controls(probe)}
        </div>
        <div class="display">
          ${this.chart(a, b, index, description)}
          <div class="readings">
            <div class="time">${time}</div>
            ${labels.map((label, i) => html`<div role="group" class=${i ? 'other' : 'own'} aria-label=${label}>
              <small>${names[i]} · ${glueVoices[i ? ref : model]}</small>
              <b>${reading(view, values[i] ?? 0)} <span>${unit(view)}</span></b>
            </div>`)}
            <button class="apply" data-tip="Swap the strip and comparison circuits. Keep all other settings."
              @click=${() => this.dispatchEvent(new CustomEvent('use-circuit', { detail: ref }))}>Use ${glueVoices[ref]}</button>
          </div>
        </div>
        <div class="difference">${difference(view, a[index] ?? 0, b[index] ?? 0, model, ref)}</div>
        <div class="compare" role="group" aria-label="Comparison circuit">
          ${glueVoices.map((name, id) => html`<button ?disabled=${id === model} aria-pressed=${id === ref}
            @click=${() => { this.reference = id; this.requestUpdate() }}>${name}</button>`)}
        </div>
        <p>${note} Drag the cursor or use the arrow keys. Press Use to switch circuits.</p>
      </section>
    `
  }
}
customElements.define('glue-bench', GlueBench)
