import './progress'
import './pace-plot'
import dialogStyles from './styles/dialog.css'
import benchmarkStyles from './styles/benchmark.css'
import { foundation } from './foundation'
import { LitElement, html, nothing } from 'lit'
import type { Lab } from '../lab'
import {
  courses,
  benchmarkScenes,
  frameStats,
  plotWindowMs,
  simScore,
  summarize,
  type Course,
  type FrameSample,
} from '../sim/benchmark'
import './device-limits'
import './audio-status'
import type { DeviceLimits } from '../sim/device-budget'
import { preset, presets } from '../sim/settings'
import { action } from './shared'
import { emit } from './fields'
import { versionLabel } from './release'

type Segment = { name: string; frames: number[]; samples: FrameSample[] }
const modes = Object.keys(courses) as Course[]
function downloadJSON(name: string, result: unknown) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(result)], { type: 'application/json' }))
  a.download = `${name}-${Date.now()}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}

const milliseconds = (n?: number) => (n === undefined ? '—' : `${n.toFixed(1)} ms`)

export class ScorePanel extends LitElement {
  static override properties = {
    lab: { attribute: false },
    running: { state: true },
    monitor: { state: true },
    concealed: { type: Boolean },
    replaying: { type: Boolean },
    mode: { state: true },
    status: { state: true },
  }
  declare lab: Lab
  declare running: boolean
  declare monitor: boolean
  declare concealed: boolean
  declare replaying: boolean
  declare mode: Course
  declare status: string
  private progress = 0
  private previous = ''
  private reduced = false
  private sections: Segment[] = []
  private tick = 0
  private readyAt = 0
  private measuredAt = 0
  private moving = false
  private lastMode: Course = '1080p Ultra'
  private priorAudio = false
  private get dialog() {
    return this.renderRoot.querySelector('dialog')
  }
  get busy() {
    return this.running || !!this.renderRoot?.querySelector('dialog[open]')
  }
  constructor() {
    super()
    this.monitor = this.running = false
    this.mode = '1080p Ultra'
    this.status = ''
  }
  private permitted(mode: Course) {
    if (mode === 'Quick check') return true
    const { edge, fps, quality, trace, shadows, ao, renderScale } = this.lab.budget.limits
    return renderScale === 100 && !fps && quality === 'Ultra' && ao && trace && shadows && (!edge || edge >= courses[mode].width)
  }
  private applyLimits(event: CustomEvent<DeviceLimits | null>) {
    if(event.detail) this.lab.setLimits(event.detail)
    else this.lab.recheck()
    if (!this.permitted(this.mode)) this.mode = 'Quick check'
    this.status = ''
    this.requestUpdate()
  }
  open() {
    if (!this.permitted(this.mode)) this.mode = 'Quick check'
    this.status = ''
    this.dialog?.showModal()
    this.dialog?.scrollTo(0,0)
    this.requestUpdate()
  }
  private watch = () => {
    this.monitor = !this.monitor
    this.lab.stats.enabled = this.monitor
    this.lab.stats.reset()
    if (this.monitor) this.dialog?.close()
  }
  override connectedCallback() {
    super.connectedCallback()
    document.addEventListener('visibilitychange', this.visibility)
    this.tick = window.setInterval(() => {
      if (this.busy || (this.monitor && !this.concealed)) this.requestUpdate()
    }, 240)
  }
  override disconnectedCallback() {
    clearInterval(this.tick)
    document.removeEventListener('visibilitychange', this.visibility)
    if (this.running) this.stop('Run canceled')
    super.disconnectedCallback()
  }
  private visibility = () => {
    if (document.hidden && this.running) this.stop('Run canceled because the tab was hidden.')
    if (document.hidden && this.monitor) this.lab.stats.suspend()
  }
  private start() {
    if(!this.permitted(this.mode)) return
    const lab = this.lab
    if (!lab.ready) {
      this.status = 'Wait for the first frame.'
      return
    }
    if (this.replaying) {
      this.status = 'Turn off instant replay before running a scored test.'
      return
    }
    if (lab.chain.mode || lab.recordSize) {
      this.status = 'Disconnect the sidechain and finish recording before running the test.'
      return
    }
    // Save both slots before the shell releases the second renderer.
    this.previous = lab.json()
    emit(this, 'begin-score', null)
    this.reduced = lab.camera.reducedMotion
    this.priorAudio = lab.audio.enabled
    if (this.priorAudio) {
      lab.audio.update(0, 0, true)
      lab.audio.enabled = false
    }
    this.lastMode = this.mode
    this.running = true
    this.sections = []
    this.progress = 0
    this.moving = false
    lab.stats.enabled = true
    lab.stats.onFrame = this.frame
    const { width, height } = courses[this.mode]
    lab.recordSize = { width, height }
    this.next()
  }
  private next() {
    const lab = this.lab
    const name = benchmarkScenes[this.sections.length]
    if (!name) {
      this.stop('Complete')
      return
    }
    this.sections.push({ name, frames: [], samples: [] })
    lab.index = presets.findIndex((item) => item.name === name)
    lab.settings = {
      ...preset(lab.index),
      size: this.mode === '4K Ultra' ? '4K' : '1080p',
      quality: this.mode === 'Quick check' ? 'Low' : 'Ultra',
      hdr: false,
      intro: 0,
      path: 'Drift',
    }
    lab.clear()
    lab.camera.reducedMotion = false
    lab.sim.paused = false
    lab.stats.reset()
    this.measuredAt = this.readyAt = 0
    this.status = 'Warming up'
    this.moving = false
    lab.onStats()
  }
  private frame = (now: number, delta: number) => {
    if (this.moving || !this.running) return
    const { warmup, duration } = courses[this.mode]
    if (!this.readyAt) this.readyAt = now
    if (now - this.readyAt < warmup) return
    const part = this.sections.at(-1)
    if (!part) return
    if (!this.measuredAt) {
      this.measuredAt = now
      this.status = 'Measuring'
      this.lab.stats.clearSamples()
      return
    }
    if (delta > 0) part.frames.push(delta)
    this.progress =
      (this.sections.length - 1 + Math.min(1, (now - this.measuredAt) / duration)) / benchmarkScenes.length
    if (now - this.measuredAt < duration || part.frames.length < 2) return
    part.samples = this.lab.stats.recent()
    this.moving = true
    queueMicrotask(() => {
      if (this.running) this.next()
    })
  }
  private stop(message: string) {
    if (!this.running) return
    this.running = false
    this.status = message
    if (message !== 'Complete') this.sections = []
    const lab = this.lab
    lab.stats.onFrame = undefined
    lab.stats.enabled = this.monitor
    lab.stats.reset()
    lab.recordSize = undefined
    lab.audio.enabled = this.priorAudio
    lab.camera.reducedMotion = this.reduced
    lab.applyScene(this.previous)
    lab.onStats()
    lab.invalidate()
  }
  private get score() {
    return this.lastMode === 'Quick check' ? null : simScore(this.sections.map((s) => s.frames))
  }
  private metadata() {
    return {
      version: 1,
      build: versionLabel,
      browser:
        navigator.userAgent.match(/(?:Firefox|Edg)\/\d+/)?.[0] ??
        navigator.userAgent.match(/(?:Chrome|Version)\/\d+/)?.[0],
      unit: 'ms',
      adapter: this.lab.adapterLabel,
      gpuTimestamps: this.lab.stats.gpuAvailable,
    }
  }
  private download() {
    downloadJSON('Waterfall-Sim-v1', {
      ...this.metadata(),
      course: this.lastMode,
      ...courses[this.lastMode],
      score: this.score,
      display: 'SDR',
      timing:
        'Submitted animation frame timestamps for score. Diagnostics use wall time. GPU covers main graphics passes.',
      scenes: this.sections.map(({ name, frames, samples }) => ({
        name,
        frames,
        gpu: samples.flatMap((s) => s.gpuMs ?? []),
        ...frameStats(frames),
        diagnostics: summarize(samples),
      })),
    })
  }
  private trace() {
    const samples = this.lab.stats.recent()
    downloadJSON('Waterfall-Trace-v1', {
      ...this.metadata(),
      display: this.lab.hdrActive ? 'HDR' : 'SDR',
      targetFps: this.lab.governor.target,
      capturedAtMs: performance.now(),
      paused: this.lab.sim.paused,
      timing:
        'Main canvas only. Completion is queue notification latency. GPU is sampled main graphics passes.',
      summary: summarize(samples),
      samples,
    })
  }
  static override styles = [...foundation, dialogStyles, benchmarkStyles]
  private coursePlot() {
    let end = 0
    const data = this.sections
      .flatMap((s) => s.frames)
      .map((frameMs) => {
        end += frameMs
        return { atMs: end, frameMs, kind: 'submit' }
      })
    return html`<pace-plot .data=${data} .end=${end} .span=${end}></pace-plot>`
  }
  private readings() {
    const { stats, sim, adapterLabel, hdrActive, live } = this.lab
    const {
      end,
      samples,
      fps,
      age,
      frameMs,
      callbackMs,
      cpuMs,
      gpuMs,
      gaps100ms,
      queueSkips,
      pacedSkips,
      lowFps,
    } = stats.snapshot(performance.now(), sim.paused)
    return html`<div class="metrics">
        <span title="Submissions in the last second">${fps} FPS</span>
        <span title="Mean interval between submissions">${milliseconds(frameMs?.mean)}</span>
        <span>1% low · ${lowFps?.toFixed(1) ?? '—'}</span>
      </div>
      <pace-plot .data=${samples} .end=${end} .span=${plotWindowMs}></pace-plot>
      <div class="readings">
        <div class="row">
          <span class="gap" title="Intervals of at least 100 ms">${gaps100ms} ≥100 ms</span>
          <span class="blocked" title="Callbacks skipped because the queue limit was reached"
            >Queue full ${queueSkips}</span
          >
          <span title="Callbacks skipped to stay on pace">Paced ${pacedSkips}</span>
        </div>
        <div class="row">
          <span title="95th percentile interval between animation callbacks"
            >Callback p95 · ${milliseconds(callbackMs?.p95)}</span
          >
          <span
            >${age >= 500 ? `Waiting ${milliseconds(age)}` : `Max gap · ${milliseconds(frameMs?.max)}`}</span
          >
        </div>
        <div class="row">
          <span title="Mean wall time from callback entry through command submission"
            >CPU submit · ${milliseconds(cpuMs?.mean)}</span
          >
          <span title="Sampled main graphics passes on the active scene"
            >GPU · ${gpuMs ? milliseconds(gpuMs.mean) : stats.gpuAvailable ? 'Sampling' : 'Unavailable'}</span
          >
        </div>
        <small>${adapterLabel} · ${hdrActive ? 'HDR' : 'SDR'} · ${Math.round(live.tempo)} BPM</small>
      </div>`
  }
  protected override render() {
    if (!this.lab) return nothing
    const size = courses[this.mode]
    const paused = this.lab.sim.paused
    return html`${
        this.monitor && !this.running && !this.concealed
          ? html`<article class="monitor glass">
              <header>
                ${paused ? 'Paused · last frames' : `${this.lab.budget.render(this.lab.settings).quality} · ${this.lab.dimensions}`}
                ${action('close', 'Hide performance monitor', this.watch)}
              </header>
              ${this.readings()}
              ${this.lab.governor.target ? html`<small>Target ${this.lab.governor.target} FPS · Next blend ${Math.round(this.lab.governor.incomingScale * 100)}%</small>` : nothing}
              <footer>
                <button @click=${this.trace}>Download trace</button>
                <button @click=${() => this.open()}>Waterfall Sim score</button>
              </footer>
            </article>`
          : nothing
      }
      <dialog
        class=${this.running ? 'glass run' : 'glass'}
        aria-label="Performance"
        @cancel=${() => this.stop('Canceled')}
      >
        <article>
          <header>
            <strong>${this.running ? 'Waterfall Sim score' : 'Performance'}</strong>
            ${this.running ? html`<button @click=${() => this.stop('Canceled')}>Cancel run</button>` : action('close', 'Close performance', () => this.dialog?.close())}
          </header>
          ${
            this.running
              ? html`
                  <div class="row">
                    ${this.sections.length}/3 · ${this.sections.at(-1)?.name}<span
                      >${this.status} · ${this.mode}</span
                    >
                  </div>
                  <flow-progress label="Benchmark progress" .value=${this.progress}></flow-progress
                  >${this.readings()}
                `
              : html`
                  ${
                    this.sections.length && this.dialog?.open
                      ? html`
                          <div class="row">
                            ${this.lastMode} · v1
                            <output>${this.score === null ? 'Unscored' : `${this.score} pts`}</output>
                          </div>
                          ${this.sections.map((s) => {
                            const { fps, low } = frameStats(s.frames)
                            return html`<div class="row">
                              ${s.name}<span>${fps.toFixed(1)} FPS · ${low.toFixed(1)} low</span>
                            </div>`
                          })}
                          ${this.coursePlot()}
                          <button class="download" @click=${this.download}>Download results</button>
                        `
                      : nothing
                  }
                  <device-limits
                    .limits=${this.lab.budget.limits}
                    .automatic=${!!this.lab.fit}
                    .assessment=${this.lab.fit ? (this.lab.sim.paused ? 'Resume to measure' : this.lab.fit.phase) : ''}
                    .measured=${this.lab.fit?.fps ?? 0}
                    .software=${this.lab.pacer.software}
                    .actual=${this.lab.dimensions + ' · ' + this.lab.budget.render(this.lab.settings).quality}
                    .locked=${!!this.lab.recordSize}
                    .saved=${this.lab.limitsSaved}
                    .temporary=${this.lab.liteStart}
                    @limits-change=${this.applyLimits}
                  ></device-limits>
                  <audio-status .audio=${this.lab.audio} .paused=${this.lab.sim.paused}
                    .timing=${this.dialog?.open ? this.lab.audio.timing : undefined}></audio-status>
                  <strong class="course">Waterfall Sim score</strong>
                  <small>Quick check uses your current limits. Choose Unrestricted for native-resolution scores.</small>
                  <label
                    >Test resolution<select
                      @change=${(e: Event) => (this.mode = (e.target as HTMLSelectElement).value as Course)}
                    >
                      ${modes.map((m) => html`<option ?disabled=${!this.permitted(m)} .selected=${m === this.mode}>${m}</option>`)}
                    </select></label
                  >
                  <small
                    >${size.width} × ${size.height} ·
                    ${this.mode === 'Quick check' ? 'Playback check only' : '3 scenes · 8 seconds each after warmup'}.
                    Runs in SDR. Stops slides and tours, then restores your scene. Keep this tab
                    visible.</small
                  >
                  <small
                    >1,000 points at a steady 60 FPS. Each scene contributes 80% average FPS and 20% slowest
                    1%. Compare the same resolution and display refresh rate.</small
                  >
                  <small
                    >${this.lab.stats.gpuAvailable ? 'GPU time covers the main graphics passes. It does not measure total GPU usage.' : 'WebGPU is rendering. This browser does not expose GPU timing.'}
                    The live graph shows 8 seconds of submissions. The dashed line marks 60 FPS. Amber ticks
                    mark a full queue and red marks gaps of 100 ms or more.</small
                  >
                  ${this.status && this.status !== 'Complete' ? html`<span role="status">${this.status}</span>` : nothing}
                  <footer>
                    <button @click=${this.start}>Run test</button
                    ><button @click=${this.watch}>${this.monitor ? 'Hide monitor' : 'Show monitor'}</button>
                  </footer>
                `
          }
        </article>
      </dialog>`
  }
}
customElements.define('score-panel', ScorePanel)
