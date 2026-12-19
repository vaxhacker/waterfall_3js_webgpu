import dialogStyles from './styles/dialog.css'
import benchmarkStyles from './styles/benchmark.css'
import { foundation } from './foundation'
import { LitElement, css, html, nothing, svg } from 'lit'
import type { Lab } from '../lab'
import { courses, benchmarkScenes, frameStats, mean, simScore, type Course } from '../sim/benchmark'
import { frameTargets } from '../sim/performance'
import { preset, presets } from '../sim/settings'
import { action } from './shared'
import { emit } from './fields'

class PacePlot extends LitElement {
  static override properties = { data: { attribute: false } }
  declare data: readonly number[]
  static override styles = css`
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 55px;
      background: #0004;
      border-radius: 5px;
    }
  `
  protected override render() {
    const max = Math.max(33.34, ...this.data)
    const y = (ms: number) => 53 - (50 * ms) / max
    const points = this.data
      .map((value, i) => `${(i * 300) / Math.max(1, this.data.length - 1)},${y(value)}`)
      .join(' ')
    return svg`<svg viewBox="0 0 300 55" preserveAspectRatio="none" aria-label="Frame time history in milliseconds">
    <path d=${'M0 ' + y(1000 / 60) + ' h300'} stroke="#ffffff66" stroke-dasharray="3 3"/>
    <polyline fill="none" stroke="var(--aqua)" stroke-width="1.4" points=${points}/>
  </svg>`
  }
}
customElements.define('pace-plot', PacePlot)

type Segment = { name: string; frames: number[]; gpu: number[] }
const modes = Object.keys(courses) as Course[]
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
  private priorOffset = false
  private reduced = false
  private sections: Segment[] = []
  private tick = 0
  private readyAt = 0
  private measuredAt = 0
  private moving = false
  private lastMode: Course = '1080p Ultra'
  private priorAudio = false
  private get dialog() {
    return this.renderRoot.querySelector('dialog')!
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
  open() {
    this.status = ''
    this.dialog.showModal()
    this.requestUpdate()
  }
  private watch = () => {
    this.monitor = !this.monitor
    this.lab.stats.enabled = this.monitor
    this.lab.stats.reset()
    if (this.monitor) this.dialog.close()
  }
  override connectedCallback() {
    super.connectedCallback()
    document.addEventListener('visibilitychange', this.visibility)
    this.tick = window.setInterval(() => {
      if (this.monitor || this.running) this.requestUpdate()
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
  }
  private start() {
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
    emit(this, 'begin-score', null)
    this.previous = lab.json()
    this.priorOffset = lab.offset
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
    lab.offset = false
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
    this.sections.push({ name, frames: [], gpu: [] })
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
    lab.stats.onGpu = undefined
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
    const part = this.sections.at(-1)!
    if (!this.measuredAt) {
      this.measuredAt = now
      this.status = 'Measuring'
      this.lab.stats.onGpu = (ms) => part.gpu.push(ms)
      return
    }
    if (delta > 0) part.frames.push(delta)
    this.progress =
      (this.sections.length - 1 + Math.min(1, (now - this.measuredAt) / duration)) / benchmarkScenes.length
    if (now - this.measuredAt < duration || part.frames.length < 2) return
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
    lab.stats.onFrame = lab.stats.onGpu = undefined
    lab.stats.enabled = this.monitor
    lab.stats.reset()
    lab.recordSize = undefined
    lab.offset = this.priorOffset
    lab.audio.enabled = this.priorAudio
    lab.camera.reducedMotion = this.reduced
    lab.applyScene(this.previous)
    lab.onStats()
    lab.invalidate()
  }
  private get score() {
    return this.lastMode === 'Quick check' ? null : simScore(this.sections.map((s) => s.frames))
  }
  private download() {
    const result = {
      version: 1,
      course: this.lastMode,
      ...courses[this.lastMode],
      score: this.score,
      unit: 'ms',
      adapter: this.lab.adapterLabel,
      display: 'SDR',
      gpuTimestamps: this.lab.stats.gpuAvailable,
      timing: 'Animation frame submission, GPU time for main graphics passes',
      scenes: this.sections.map((s) => ({ ...s, ...frameStats(s.frames) })),
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }))
    a.download = 'Waterfall-Sim-v1-' + Date.now() + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  }
  static override styles = [...foundation, dialogStyles, benchmarkStyles]
  private readings() {
    const { frames, gpu, gpuAvailable } = this.lab.stats
    const { fps, ms, low } = frameStats(frames)
    return html`<div class="metrics">
        <span>${fps.toFixed(1)} FPS</span><span>${ms.toFixed(1)} ms</span
        ><span>1% low · ${low.toFixed(1)}</span>
      </div>
      <pace-plot .data=${frames.slice(-150)}></pace-plot>
      <small>${this.lab.adapterLabel} · ${this.lab.hdrActive ? 'HDR' : 'SDR'}</small>
      <div class="row">
        <span
          >GPU ·
          ${gpu.length ? mean(gpu).toFixed(2) + ' ms' : gpuAvailable ? 'Sampling' : 'Unavailable'}</span
        ><span>${Math.round(this.lab.live.tempo)} BPM</span>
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
                ${paused ? 'Paused · last frames' : this.lab.live.quality + ' · ' + this.lab.dimensions}
                ${action('close', 'Hide performance monitor', this.watch)}
              </header>
              ${this.readings()}
              ${this.lab.governor.target ? html`<small>Target ${this.lab.governor.target} FPS · Next blend ${Math.round(this.lab.governor.incomingScale * 100)}%</small>` : nothing}
              <button class="download" @click=${() => this.open()}>Waterfall Sim score</button>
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
            <strong>Waterfall Sim score</strong>
            ${this.running ? html`<button @click=${() => this.stop('Canceled')}>Cancel run</button>` : action('close', 'Close performance', () => this.dialog.close())}
          </header>
          ${
            this.running
              ? html`
                  <div class="row">
                    ${this.sections.length}/3 · ${this.sections.at(-1)?.name}<span
                      >${this.status} · ${this.mode}</span
                    >
                  </div>
                  <progress max="1" value=${this.progress}></progress>${this.readings()}
                `
              : html`
                  ${
                    this.sections.length
                      ? html`
                          <div class="row">
                            ${this.lastMode} · v1
                            <output>${this.score === null ? 'Unscored' : this.score + ' pts'}</output>
                          </div>
                          ${this.sections.map((s) => {
                            const { fps, low } = frameStats(s.frames)
                            return html`<div class="row">
                              ${s.name}<span>${fps.toFixed(1)} FPS · ${low.toFixed(1)} low</span>
                            </div>`
                          })}
                          <pace-plot .data=${this.sections.flatMap((s) => s.frames)}></pace-plot>
                          <button class="download" @click=${this.download}>Download results</button>
                        `
                      : nothing
                  }
                  <label>
                    Quality lock
                    <select
                      aria-label="Quality lock"
                      @change=${(e: Event) => {
                        const index = (e.currentTarget as HTMLSelectElement).selectedIndex
                        this.lab.governor.target = frameTargets[index] ?? 0
                        this.requestUpdate()
                      }}
                    >
                      ${frameTargets.map((rate) => html`<option .value=${String(rate)} ?selected=${rate === this.lab.governor.target}>${rate ? rate + ' FPS' : 'Off'}</option>`)}
                    </select>
                  </label>
                  <small
                    >Target a steady frame rate by adapting Auto resolution and the incoming view in morphs.
                    Fixed output dimensions stay unchanged. Actual FPS depends on your GPU and display.</small
                  >
                  <label
                    >Test resolution<select
                      @change=${(e: Event) => (this.mode = (e.target as HTMLSelectElement).value as Course)}
                    >
                      ${modes.map((m) => html`<option ?selected=${m === this.mode}>${m}</option>`)}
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
                    The graph shows frame time. The dashed line marks 60 FPS.</small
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
