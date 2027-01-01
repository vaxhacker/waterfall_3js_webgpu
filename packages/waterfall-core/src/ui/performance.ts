import { html, LitElement, nothing } from 'lit'
import { courses, frameStats, plotWindowMs } from '@waterfallsim/studio/scene/benchmark'
import type { DeviceLimits } from '@waterfallsim/studio/scene/display'
import type { DisplayControl } from '@waterfallsim/studio/scene/display-control'
import '@waterfallsim/studio/ui/pace-plot'
import '@waterfallsim/studio/ui/progress'
import '@waterfallsim/studio/ui/performance-settings'
import { titleStripes } from '@waterfallsim/studio/ui/title-stripes'
import { action } from '@waterfallsim/studio/ui/shared'
import '@waterfallsim/studio/ui/studio-tabs'
import controls from './styles/performance-controls.css'
import dialogStyles from './styles/dialog.css'
import benchmarkStyles from './styles/benchmark.css'
import { foundation } from '@waterfallsim/studio/ui/foundation'
export const performanceStyles = [...foundation, dialogStyles, controls, benchmarkStyles]
const views = [
  { id: 'Graphics', help: 'Set the performance profile, image scaling, frame rate and effects.' },
  { id: 'Monitor', help: 'Inspect live frame times.' },
  { id: 'Benchmark', help: 'Measure rendering performance.' },
] as const
export type PerformanceView = (typeof views)[number]['id']

/** The host owns the native dialog, the readings and the benchmark workload. */
export function performanceScreen(
  stripes: ReturnType<typeof titleStripes>,
  view: PerformanceView,
  close: () => void,
  select: (view: PerformanceView) => void,
  body: unknown,
) {
  return html`
    <header>
      <h2 class="handle" ${stripes}>Performance</h2>
      ${action('close', 'Close performance', close)}
    </header>
    <studio-tabs label="Performance" .tabs=${views} .selected=${view} scrollable
      @change-view=${(e: CustomEvent<PerformanceView>) => select(e.detail)}>
      ${body}
    </studio-tabs>`
}

const check = courses['Quick check']
const millis = (n?: number) => (n === undefined ? '—' : n.toFixed(1) + ' ms')

/** Independent Performance dialog for hosts that submit their own frames. */
export class StudioPerformance extends LitElement {
  static override properties = { display: { attribute: false }, renderer: {} }
  static override styles = performanceStyles
  declare display: DisplayControl
  declare renderer?: string
  private readonly stripes = titleStripes(this)
  private view: PerformanceView = 'Graphics'
  private timer = 0
  private begin = 0
  private result = ''
  private get dialog() {
    return this.renderRoot.querySelector('dialog')
  }
  get active() {
    return !!this.dialog?.open
  }

  open() {
    if (this.active) return
    if (!this.dialog) return
    this.dialog.showModal()
    this.view = 'Graphics'
    this.timer = window.setInterval(() => this.refresh(), 250)
    this.requestUpdate()
  }
  private stop() {
    window.clearInterval(this.timer)
    this.begin = 0
  }
  override disconnectedCallback() {
    this.stop()
    super.disconnectedCallback()
  }
  private refresh() {
    const display = this.display
    if (this.begin && (display.paused || document.hidden)) {
      this.begin = 0
      this.result = 'Check interrupted. Resume the picture to measure again.'
    }
    if (this.begin && performance.now() >= this.begin + check.duration) {
      const frames = display.log
        .recent(this.begin)
        .filter(frame => frame.kind === 'submit' && frame.atMs <= this.begin + check.duration)
      const stats = frameStats(frames.slice(1).map(frame => frame.frameMs ?? 0))
      this.result = stats.count
        ? display.stage +
          ' · ' +
          stats.fps.toFixed(1) +
          ' FPS · ' +
          stats.low.toFixed(1) +
          ' FPS 1% low · ' +
          stats.count +
          ' intervals'
        : 'Too few frames to measure. Try a lower resolution.'
      this.begin = 0
    }
    this.requestUpdate()
  }
  private graphics(d: DisplayControl) {
    return html`<performance-settings
      .limits=${d.limits} .automatic=${d.automatic} .temporary=${d.temporary} .saved=${d.saved}
      .assessment=${d.phase} .measured=${d.measured} .actual=${d.stage}
      @limits-change=${(e: CustomEvent<DeviceLimits | null>) => {
        d.apply(e.detail)
        this.requestUpdate()
      }}>
      <section class="diagnostics output-settings">
        <div class="metrics">Output <span>${this.renderer}</span></div>
        <label>Resolution
          <select aria-label="Resolution" @change=${(e: Event) => {
            const size = d.choices[(e.currentTarget as HTMLSelectElement).selectedIndex]
            if (size) d.select(size)
            this.requestUpdate()
          }}>
            ${d.choices.map(size => html`<option .selected=${d.size === size}>${size}</option>`)}
          </select>
        </label>
        <small>Auto follows the window. Fixed sizes use 16:9 for this session and respect manual caps.</small>
        ${this.dimensions(d)}
        <div class="row"><strong>Graphics adapter</strong>
          <button type="button" class="command" ?disabled=${d.detecting}
            @click=${async () => {
              const pending = d.detect()
              this.requestUpdate()
              await pending
              this.requestUpdate()
            }}>Detect</button>
        </div>
        <small role="status">${d.detecting ? 'Checking adapter…' : d.adapter}</small>
      </section>
    </performance-settings>`
  }
  private dimensions(d: DisplayControl) {
    return html`<div class="readings">
      <div class="row">Stage <b>${d.stage}</b></div>
      ${d.effects ? html`<div class="row">Effects <b>${d.effects}</b></div>` : nothing}
    </div>`
  }
  private monitor(d: DisplayControl) {
    const sample = d.log.snapshot(performance.now(), d.paused)
    return html`<section class="diagnostics">
      <div class="metrics"><span>${d.paused ? 'Idle' : sample.fps + ' FPS'}</span>
        <span>${sample.lowFps?.toFixed(1) ?? '—'} FPS 1% low</span></div>
      <pace-plot .data=${sample.samples} .end=${sample.end} .span=${plotWindowMs}></pace-plot>
      ${this.dimensions(d)}
      <div class="row">Frame interval <b>${millis(sample.frameMs?.mean)}</b></div>
      <div class="row">95th percentile <b>${millis(sample.frameMs?.p95)}</b></div>
      <div class="row">CPU submission <b>${millis(sample.cpuMs?.mean)}</b></div>
      <small>Submitted frames over the last eight seconds. The FPS counter covers the latest second.</small>
    </section>`
  }
  private benchmark(d: DisplayControl) {
    return html`<section class="course">
      <div class="metrics">Quick check</div>
      ${this.dimensions(d)}
      <small>Measure the current picture for one second after warmup. Auto fit and frame limits stay active.</small>
      <div class="row">
        <button class="command" ?disabled=${d.paused} @click=${() => {
          this.begin = this.begin ? 0 : performance.now() + check.warmup
          this.result = ''
          this.requestUpdate()
        }}>${this.begin ? 'Cancel run' : 'Run quick check'}</button>
        ${d.paused ? html`<small>Resume the picture to run the check.</small>` : nothing}
      </div>
      ${
        this.begin
          ? html`<flow-progress label="Benchmark progress"
        .value=${Math.max(0, (performance.now() - this.begin) / check.duration)}></flow-progress>`
          : nothing
      }
      <div class="metrics" role="status">${this.result}</div>
    </section>`
  }
  protected override render() {
    const d = this.display
    return html`<dialog class="glass" aria-label="Performance" @close=${this.stop}>
      ${performanceScreen(
        this.stripes,
        this.view,
        () => this.dialog?.close(),
        view => {
          this.view = view
          this.begin = 0
          this.requestUpdate()
        },
        !this.active || !d
          ? nothing
          : this.view === 'Graphics'
            ? this.graphics(d)
            : this.view === 'Monitor'
              ? this.monitor(d)
              : this.benchmark(d),
      )}
    </dialog>`
  }
}
customElements.define('studio-performance', StudioPerformance)
