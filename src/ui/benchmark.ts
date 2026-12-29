import { titleStripes } from '@waterfallsim/studio/ui/title-stripes'
import '@waterfallsim/studio/ui/progress'
import '@waterfallsim/studio/ui/pace-plot'
import '@waterfallsim/studio/ui/studio-tabs'
import { icon } from '@waterfallsim/studio/ui/icons'
import controls from './styles/performance-controls.css'
import dialogStyles from './styles/dialog.css'
import benchmarkStyles from './styles/benchmark.css'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import type { Lab } from '@waterfallsim/studio/runtime'
import {
  courses,
  benchmarkScenes,
  frameStats,
  plotWindowMs,
  simScore,
  summarize,
  type Course,
  type FrameSample,
} from '@waterfallsim/studio/scene/benchmark'
import '@waterfallsim/studio/ui/device-limits'
import type { DeviceLimitsPanel } from '@waterfallsim/studio/ui/device-limits'
import '@waterfallsim/studio/ui/audio-status'
import type { RayMode } from '@waterfallsim/studio/scene/water-rays'
import type { DeviceLimits } from '@waterfallsim/studio/scene/device-budget'
import { eventLog, logger, sources } from '@waterfallsim/studio/scene/event-log'
import type { EditHistory } from '@waterfallsim/studio/scene/edit-history'
import { debugChains, debugSound } from '@waterfallsim/studio/scene/sound-debug'
import { defaults, preset, presets } from '@waterfallsim/studio/scene/settings'
import { action } from '@waterfallsim/studio/ui/shared'
import { emit } from '@waterfallsim/studio/ui/events'
import { versionLabel } from '@waterfallsim/studio/ui/release'

type Segment = { name: string; frames: number[]; samples: FrameSample[] }
const views = [
  { id: 'Graphics', help: 'Set the performance profile, image scaling, frame rate and effects.' },
  { id: 'Monitor', help: 'Inspect live frame times and audio timing.' },
  { id: 'Benchmark', help: 'Test three scenes and compare results.' },
] as const
type View = (typeof views)[number]['id']
const modes = Object.keys(courses) as Course[]
function downloadJSON(name: string, result: unknown) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(result)], { type: 'application/json' }))
  a.download = `${name}-${Date.now()}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}

// Describe the current branch without serializing saved values, custom labels,
// imported files, links, scripts or console text. Only run on explicit export.
function debugHistory(history?: EditHistory) {
  if (!history) return
  const steps = []
  for (let id = history.line.at; id && steps.length < 50;) {
    const step = history.step(id)
    if (!step) break
    const { at, kind, origin, visit, after, parent } = step
    const fields = Object.keys(after).filter(key => Object.hasOwn(defaults, key))
    steps.push({
      id, parent, at, kind, scene: visit.index, input: origin.input, fields: fields.slice(0, 64),
      fieldCount: fields.length, effects: debugChains(after.effectChains),
    })
    id = parent
  }
  return { began: history.began, root: history.root.index, at: history.line.at, tip: history.line.tip, steps: steps.reverse() }
}

const milliseconds = (n?: number) => (n === undefined ? '—' : `${n.toFixed(1)} ms`)

export class ScorePanel extends LitElement {
  private readonly stripes = titleStripes(this)
  static override properties = {
    lab: { attribute: false },
    history: { attribute: false },
    running: { state: true },
    monitor: { state: true },
    view: { state: true },
    concealed: { type: Boolean },
    replaying: { type: Boolean },
    mode: { state: true },
    status: { state: true },
  }
  declare lab: Lab
  declare history?: EditHistory
  declare running: boolean
  declare monitor: boolean
  declare view: View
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
  private get comparing() { return !!this.lab?.detailComparison }
  private get dialog() {
    return this.renderRoot.querySelector('dialog')
  }
  get busy() {
    return this.running || !!this.renderRoot?.querySelector('dialog[open]')
  }
  constructor() {
    super()
    this.monitor = this.running = false
    this.view = 'Graphics'
    this.mode = '1080p Ultra'
    this.status = ''
  }
  private permitted(mode: Course) {
    if (mode === 'Quick check') return true
    const { edge, fps, quality, trace, shadows, ao, renderScale } = this.lab.budget.limits
    return (
      renderScale === 100 &&
      !fps &&
      quality === 'Ultra' &&
      ao &&
      trace &&
      shadows &&
      (!edge || edge >= courses[mode].width)
    )
  }
  protected override updated(changes: PropertyValues<this>) {
    if (!changes.has('running') || !this.dialog?.open) return
    // The action that owned focus is gone. Return to a safe reading position.
    this.renderRoot
      .querySelector<HTMLElement>('.progress, .results, .setup select')
      ?.focus({ preventScroll: true })
  }
  private applyLimits(event: CustomEvent<DeviceLimits | null>) {
    if (event.detail) this.lab.setLimits(event.detail)
    else this.lab.recheck()
    if (!this.permitted(this.mode)) this.mode = 'Quick check'
    this.status = ''
    this.requestUpdate()
  }
  private applyRays(event: CustomEvent<RayMode>) {
    if (this.lab.recordSize) return
    this.lab.budget.rays.select(event.detail)
    this.lab.invalidate()
    this.requestUpdate()
  }
  private applyReflections(event: CustomEvent<boolean>) {
    this.lab.setHalfReflections(event.detail)
    this.requestUpdate()
  }
  // The Performance launcher is always a safe entry to the graphics settings.
  // Only the explicit link from the monitor can open the benchmark directly.
  open(view: View = 'Graphics') {
    if (this.running) return
    if (!this.permitted(this.mode)) this.mode = 'Quick check'
    this.status = ''
    this.dialog?.showModal()
    this.changeView(view)
    this.requestUpdate()
  }
  async openCinematic() {
    this.open()
    await this.updateComplete
    this.renderRoot.querySelector<DeviceLimitsPanel>('device-limits')?.focusCinematic()
  }
  private compare(before?: boolean, lightOnly = this.lab.detailComparison?.lightOnly ?? false) {
    this.lab.detailComparison = before === undefined ? undefined : { before, lightOnly }
    this.lab.invalidate()
    this.requestUpdate()
    void this.updateComplete.then(() => {
      if (this.comparing) this.renderRoot.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
      else if (this.dialog?.open) this.renderRoot.querySelector<DeviceLimitsPanel>('device-limits')?.focusCinematic()
    })
  }
  private changeView(view: View) {
    this.view = view
    if (view === 'Benchmark' && !this.permitted(this.mode)) this.mode = 'Quick check'
    this.syncMonitor()
  }
  private syncMonitor() {
    if (this.running) return
    const active = this.monitor || (this.dialog?.open && this.view === 'Monitor')
    if (this.lab.stats.enabled !== !!active) {
      this.lab.stats.enabled = !!active
      this.lab.stats.reset()
    }
  }
  private closed() {
    if (this.comparing) this.compare()
    this.syncMonitor()
    this.requestUpdate()
  }
  showWidget() {
    if(!this.monitor && !this.running) this.watch()
  }
  hideWidget() {
    if (this.monitor) this.watch()
  }
  private watch = () => {
    this.monitor = !this.monitor
    if (this.monitor) this.dialog?.close()
    this.syncMonitor()
  }
  override connectedCallback() {
    super.connectedCallback()
    document.addEventListener('visibilitychange', this.visibility)
    this.tick = window.setInterval(() => {
      if (this.busy || (this.monitor && !this.concealed)) this.requestUpdate()
    }, 240)
  }
  override disconnectedCallback() {
    if (this.comparing) this.compare()
    clearInterval(this.tick)
    document.removeEventListener('visibilitychange', this.visibility)
    if (this.running) this.stop('Run canceled')
    super.disconnectedCallback()
  }
  private visibility = () => {
    if (document.hidden && this.running) this.stop('Run canceled because the tab was hidden.')
    if (document.hidden && this.lab.stats.enabled) this.lab.stats.suspend()
  }
  private get unavailable() {
    if (!this.lab.ready) return 'Waiting for the first frame.'
    if (this.replaying) return 'Turn off instant replay before testing.'
    if (this.lab.chain.mode) return 'Disconnect the sidechain before testing.'
    if (this.lab.recordSize) return 'Finish recording before testing.'
    return ''
  }
  private start() {
    if (
      this.view !== 'Benchmark' ||
      this.running ||
      !this.dialog?.open ||
      !this.permitted(this.mode) ||
      this.unavailable
    )
      return
    const lab = this.lab
    // Save both slots before the shell releases the second renderer.
    this.previous = lab.json()
    emit(this, 'begin-score', null)
    this.reduced = lab.camera.reducedMotion
    // Sound that is still starting counts as on, and must not join halfway.
    this.priorAudio = lab.audio.state !== 'off'
    if (this.priorAudio) lab.audio.mute()
    this.lastMode = this.mode
    this.running = true
    this.sections = []
    this.progress = 0
    this.moving = false
    lab.stats.enabled = true
    lab.stats.onFrame = this.frame
    const { width, height } = courses[this.mode]
    lab.stage.scored = this.mode !== 'Quick check'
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
    lab.stage.scored = false
    lab.recordSize = undefined
    if (this.priorAudio) void lab.audio.resume().then(() => lab.onStats(), (error: unknown) => {
      logger('Sound').warn('Sound did not return after the score', error)
    })
    lab.camera.reducedMotion = this.reduced
    lab.applyScene(this.previous, undefined, lab.audio.ceiling)
    emit(this, 'end-score', null)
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
  trace() {
    const { lab } = this
    const samples = lab.stats.recent()
    const events = eventLog.events.slice(-100).map(({ at, since, count, source, level, message, detail }) => ({
      at, since, count, level, source: sources.find(name => name === source),
      audioFailure: message === 'The sound failed. The picture goes on' || undefined,
      error: /^(?:TypeError|ReferenceError|RangeError|InvalidStateError|NotSupportedError|Error):/.exec(detail)?.[0].slice(0, -1),
    }))
    downloadJSON('Waterfall-Trace-v1', {
      ...this.metadata(),
      display: this.lab.hdrActive ? 'HDR' : 'SDR',
      targetFps: this.lab.governor.target,
      capturedAtMs: performance.now(),
      paused: this.lab.sim.paused,
      timing: 'Main canvas only. Completion is queue notification latency. GPU is sampled main graphics passes.',
      summary: summarize(samples),
      samples,
      debug: {
        capturedAt: Date.now(),
        scene: { index: lab.index, name: presets[lab.index]?.name, ...debugSound(lab.settings) },
        audio: { ...lab.audio.debugState(), updateFailed: lab.audioUpdateFailed },
        history: debugHistory(this.history), events,
      },
    })
  }
  static override styles = [...foundation, dialogStyles, controls, benchmarkStyles]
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
        <span title="Submissions in the last second">${samples.length ? `${fps} FPS` : sim.paused ? '— FPS' : 'Waiting for frames'}</span>
        <span title="Mean interval between submissions">Mean ${milliseconds(frameMs?.mean)}</span>
        <span>1% low · ${lowFps?.toFixed(1) ?? '—'}</span>
      </div>
      <pace-plot .data=${samples} .end=${end} .span=${plotWindowMs}></pace-plot>
      <div class="readings">
        <div class="row">
          <span class="gap" title="Intervals of at least 100 ms">Long gaps ${gaps100ms}</span>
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
            >GPU · ${gpuMs ? milliseconds(gpuMs.mean) : !stats.gpuAvailable ? 'Unavailable' : sim.paused ? '—' : 'Sampling'}</span
          >
        </div>
        ${stats.gpuAvailable && this.lab.stage.renderer?.lightTimes ?
          html`<small title="Last sampled GPU passes. The pool includes reflection and refraction shading.">
            ${Object.entries(this.lab.stage.renderer.lightTimes).map(([name, ms]) => `${name} ${ms < .05 ? '<0.1 ms' : milliseconds(ms)}`).join(' · ')}
          </small>` : nothing}
        <small>${adapterLabel} · ${hdrActive ? 'HDR' : 'SDR'} · LFO ${Math.round(live.tempo)} BPM</small>
      </div>`
  }
  private graphics() {
    const { fit, budget, dimensions, sim, pacer, settings } = this.lab
    return html`<device-limits
      ?data-cinematic=${this.lab.geometry.options.enabled && !!this.lab.geometry.options.cinematic}
      .limits=${budget.limits}
      .geometry=${this.lab.geometry.options}
      .geometrySaved=${this.lab.geometrySaved}
      .surfaceStatus=${this.lab.surfaceStatus}
      .sheetSize=${this.lab.sheetSize}
      .liveQuality=${budget.render(settings).quality}
      .lightAvailable=${settings.model === 'Physical' &&
        (settings.look === 'Photorealistic' || settings.look === 'Ultra photorealistic')}
      .reduced=${this.lab.geometry.reduced}
      .dense=${this.lab.geometry.scale().cinematic?.denseWater}
      @compare-detail=${() => this.compare(true, false)}
      @compare-light=${() => this.compare(true, true)}
      @cinematic-shot=${() => this.dialog?.close()}
      @use-ultra=${() => {
        if (this.lab.recordSize) return
        if (budget.limits.quality !== 'Ultra') this.lab.setLimits({ ...budget.limits, quality: 'Ultra' })
        if (settings.quality !== 'Ultra') emit(this, 'tune', { quality: 'Ultra' })
        this.requestUpdate()
      }}
      @geometry-change=${(e: CustomEvent<import('@waterfallsim/studio/scene/geometry-detail').GeometryOptions>) => {
        this.lab.setGeometry(e.detail)
        this.requestUpdate()
      }}
      .rayScale=${budget.rays.scale}
      .rayMode=${budget.rays.mode}
      .rayLevel=${budget.render(settings).trace ? budget.rays.level : -1}
      .rayTarget=${budget.rayTarget}
      .raysSaved=${budget.rays.saved}
      @water-rays=${this.applyRays}
      .halfReflections=${budget.halfReflections}
      .reflectionsSaved=${this.lab.reflectionsSaved}
      .automatic=${!!fit}
      .assessment=${fit ? (sim.paused ? 'Resume to measure' : fit.phase) : ''}
      .measured=${fit?.fps ?? 0}
      .software=${pacer.software}
      .actual=${dimensions + ' · ' + budget.render(settings).quality}
      .locked=${!!this.lab.recordSize}
      .saved=${this.lab.limitsSaved}
      .temporary=${this.lab.liteStart}
      @limits-change=${this.applyLimits}
      @half-reflections=${this.applyReflections}
    ></device-limits>`
  }
  private get current() {
    const { sim, stats, budget, settings, dimensions } = this.lab
    if (sim.paused) return stats.recent().length ? 'Paused · last frames' : 'Paused · no frames yet'
    return budget.render(settings).quality + ' · ' + dimensions
  }
  private diagnostics() {
    const { audio, sim, stats, governor } = this.lab
    return html`<section class="diagnostics">
      <div class="row">
        <strong>${this.current}</strong>
        <button class="command" @click=${this.watch}>
          ${icon('pin', 15)} ${this.monitor ? 'Hide monitor' : 'Show monitor'}
        </button>
      </div>
      ${this.readings()}
      <small>60 FPS dashed line · Amber for a full queue · Red for gaps of 100 ms or more</small>
      <audio-status .audio=${audio} .paused=${sim.paused} .timing=${audio.timing}></audio-status>
      <div class="tools">
        <small>${stats.gpuAvailable ? 'GPU timing covers the main graphics passes.' : 'GPU timing unavailable in this browser.'}
          ${governor.target ? 'Target ' + governor.target + ' FPS.' : ''}</small>
        <button class="command" @click=${this.trace}>Download trace</button>
      </div>
    </section>`
  }
  widgetPreview() {
    const lab = this.lab
    if (!lab) return nothing
    const { sim, stats, audio, live, budget, settings } = lab
    const fps = sim.paused ? 0 : Math.round(lab.fps || 0)
    const report = stats.enabled ? stats.snapshot(performance.now(),sim.paused) : undefined
    const timing = audio?.timing
    const ms = fps ? milliseconds(1000 / fps) : '—'
    return html`<article class="widget-preview" aria-label="Live performance">
      <header><span>WaterfallSim</span><span>${lab.hdrActive ? 'HDR' : 'SDR'} · ${budget.render(settings).quality}</span></header>
      <div class="widget-speed"><b>${sim.paused?'Paused':fps || '—'}</b> ${sim.paused?nothing:'FPS'}
        <strong>${lab.dimensions}</strong>
      </div>
      ${report?.samples.length
        ? html`<pace-plot .data=${report.samples} .end=${report.end} .span=${plotWindowMs}></pace-plot>`
        : html`<div class="ticks" style=${'--fill:' + Math.min(100,fps/1.44)+'%'}></div>
          <div class="legend"><span>0</span><span>36</span><span>72</span><span>108</span><span>144+</span></div>`}
      <dl>
        <div><dt>Frame</dt><dd>${ms}</dd></div>
        <div><dt>LFO tempo</dt><dd>${Math.round(live.tempo)} BPM</dd></div>
        <div><dt>Audio output</dt><dd>${timing ? milliseconds(timing.output) : 'Off'}</dd></div>
      </dl>
      <footer>${lab.adapterLabel}</footer>
    </article>`
  }
  private overlay() {
    const governor = this.lab.governor
    return html`<article class="monitor glass">
      <header>
        <span>${this.current}</span>
        ${action('close', 'Hide performance monitor', this.watch)}
      </header>
      ${this.readings()}
      <audio-status compact .audio=${this.lab.audio} .timing=${this.lab.audio?.timing}></audio-status>
      ${governor.target ? html`<small>Target ${governor.target} FPS · Next blend ${Math.round(governor.incomingScale * 100)}%</small>` : nothing}
      <footer>
        <button class="command" @click=${this.trace}>Download trace</button>
        <button class="command" @click=${() => this.open('Benchmark')}>Benchmark</button>
      </footer>
    </article>`
  }
  private results() {
    return html`<section class="results" aria-label="Results" tabindex="-1">
      <div class="row">
        <strong>${this.lastMode} · v1</strong>
        <output>${this.score === null ? 'Unscored' : this.score + ' pts'}</output>
      </div>
      ${this.sections.map((s) => {
        const { fps, low } = frameStats(s.frames)
        return html`<div class="row">${s.name}<span>${fps.toFixed(1)} FPS · 1% low ${low.toFixed(1)}</span></div>`
      })}
      ${this.coursePlot()}
      <button class="command" aria-description="Save the results and scene timings as JSON." @click=${this.download}>Download results</button>
    </section>`
  }
  private benchmark() {
    const quick = this.mode === 'Quick check'
    const size = courses[this.mode]
    const seconds = Math.round(size.duration / 1000)
    const unavailable = this.unavailable
    return html`<section class="course">
      ${this.sections.length ? this.results() : nothing}
      <div class="row">
        <strong>Waterfall Sim score</strong><span>${benchmarkScenes.length} scenes · ${seconds} s target per scene · SDR</span>
      </div>
      <div class="setup">
        <label>Test resolution
          <select aria-label="Test resolution" @change=${(e: Event) => {
            this.status = ''
            this.mode = (e.target as HTMLSelectElement).value as Course
          }}>
            ${modes.map((m) => html`<option ?disabled=${!this.permitted(m)} .selected=${m === this.mode}>${m}</option>`)}
          </select>
        </label>
        <div>
          <strong>${size.width} × ${size.height}</strong>
          <small>${quick ? 'Unscored playback with your current limits.' : '8 seconds per scene after warmup at Ultra detail.'}</small>
        </div>
      </div>
      ${
        this.permitted('4K Ultra')
          ? nothing
          : html`<small>${this.permitted('1080p Ultra') ? '4K scores' : 'Scored tests'} require higher limits. The Unrestricted profile allows both resolutions.</small>`
      }
      ${
        this.sections.length
          ? nothing
          : html`<ol aria-label="Test scenes">
        ${benchmarkScenes.map((scene) => html`<li>${scene}</li>`)}
      </ol>`
      }
      <div class="start">
        <small id="notice">Stops slides and tours. Restores your scene afterward. Keep this tab visible.</small>
        <button class="command" @click=${this.start} aria-describedby="notice"
          ?disabled=${!!unavailable || !this.permitted(this.mode)}>${icon('play', 15)} Run test</button>
      </div>
      ${
        unavailable || (this.status && this.status !== 'Complete')
          ? html`<span role="status">${unavailable || this.status}</span>`
          : nothing
      }
      ${!quick || this.score !== null ? html`<small>1,000 points at a steady 60 FPS. Each scene counts 80% average FPS and 20% slowest 1%. Compare at the same resolution and refresh rate.</small>` : nothing}
    </section>`
  }
  private progressView() {
    return html`<article class="progress" aria-label="Benchmark in progress" tabindex="-1">
      <header>
        <strong>Waterfall Sim score</strong>
        <button class="command" @click=${() => this.stop('Canceled')}>Cancel run</button>
      </header>
      <div class="row">
        ${this.sections.length}/${benchmarkScenes.length} · ${this.sections.at(-1)?.name}
        <span>${this.status} · ${this.mode}</span>
      </div>
      <flow-progress label="Benchmark progress" .value=${this.progress}></flow-progress>
      ${this.readings()}
    </article>`
  }
  protected override render() {
    if (!this.lab) return nothing
    const open = this.dialog?.open
    const light = this.lab.detailComparison?.lightOnly
    return html`
      ${this.monitor && !this.running && !this.concealed && !open ? this.overlay() : nothing}
      <dialog class=${this.running ? 'glass run' : this.comparing ? 'glass compare' : 'glass'} aria-label="Performance"
        @close=${this.closed}
        @cancel=${(e: Event) => {
          if (this.running) {
            e.preventDefault()
            this.stop('Canceled')
          }
        }}>
        ${
          this.running
            ? this.progressView()
            : this.comparing ? html`
              <button class="command" aria-pressed=${String(this.lab.comparingBefore)} @click=${() => this.compare(true)}>
                ${light ? 'Light 0%' : 'Before'}
              </button>
              <button class="command" aria-pressed=${String(!this.lab.comparingBefore)} @click=${() => this.compare(false)}>
                ${light ? `Light ${this.lab.geometry.options.cinematic?.light}%` : 'After'}
              </button>
              <button class="command" @click=${() => this.compare()}>Done</button>`
            : html`
          <header>
            <h2 class="handle" ${this.stripes}>Performance</h2>
            ${action('close', 'Close performance', () => this.dialog?.close())}
          </header>
          <studio-tabs label="Performance" .tabs=${views} .selected=${this.view} scrollable
            @change-view=${(e: CustomEvent<View>) => this.changeView(e.detail)}>
            ${
              !open
                ? nothing
                : this.view === 'Graphics'
                  ? this.graphics()
                  : this.view === 'Monitor'
                    ? this.diagnostics()
                    : this.benchmark()
            }
          </studio-tabs>`
        }
      </dialog>`
  }
}
customElements.define('score-panel', ScorePanel)
