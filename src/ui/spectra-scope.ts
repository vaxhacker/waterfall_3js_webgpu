import { formatDb } from '@waterfallsim/studio/ui/level-reading'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { sampleTogether } from '@waterfallsim/studio/ui/visible-meter'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { mixerBuses, type MeterId } from '@waterfallsim/studio/scene/mixer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { decibels, openSpectra, type SpectraFrame } from '@waterfallsim/studio/scene/spectra'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { paintGorge } from '@waterfallsim/studio/ui/spectra-gorge'
import { paletteKey, palettes, plotArea, type Probe, type SpectraPalette, SpectraPlot, type SpectraView, views } from '@waterfallsim/studio/ui/spectra-plot'
import { sourceStatus } from '@waterfallsim/studio/ui/app-activity'
import { menuMeter, MenuMeters } from '@waterfallsim/studio/ui/menu-meters'
import { choiceIcon } from '@waterfallsim/studio/ui/spectra-choice'
import meterStyles from './styles/menu-meters.css'
import styles from './styles/spectra-scope.css'
import rotary from './styles/rotary.css'
import { emit } from '@waterfallsim/studio/ui/events'
import { SpectraDisplay, type Display } from '@waterfallsim/studio/ui/spectra-display'
import { measureSpectra, type SpectraReading } from '@waterfallsim/studio/scene/meter-tap'

const sourceNames = new Map<MeterId, string>([
  ['Master', 'Master'], ['TapeA', 'Return A'], ['TapeB', 'Return B'],
  ...mixerBuses.map(({ id, name }) => [id, name] as const),
])
const logo = html`<svg aria-hidden="true" viewBox="0 0 68 66" fill="none" stroke="currentColor" stroke-width="2.6">
  <path d="M5 40A30 30 0 1 1 63 40M3 45H18Q27 45 27 36V27Q27 20 20 20H7
    M6 50H19Q32 50 32 37V26Q32 15 19 15H11 M39 30V42Q39 50 47 50H62
    M65 45H48Q44 45 44 41V33Q44 27 50 27H63M39 35V28Q39 22 47 22H61
    M10 55H58M18 60H50M29 64H39"/>
  <path d="M13 41V26M7 36L13 27L19 36M5 42L13 32L21 42M34 50L36 46L38 50"/>
  <circle cx="40" cy="12" r="4" fill="currentColor" stroke="none"/>
</svg>`

const sourceHelp = 'Master follows the final mix. Returns follow their outputs. Strips follow dry gain and pan on the leading cue. Choosing a tap never solos or enables it.'
const holdHelp = 'Hold the display for inspection. Playback and loudness measurement continue. Changing source clears the display.'
const paletteHelp = 'Change the display colours immediately. The sound and scene stay the same.'
const signalMetrics = [
  ['Peak', 'dBFS', 'Maximum sample amplitude across both channels.'],
  ['RMS', 'dBFS', 'Root mean square across both channels.'],
  ['Strongest', 'Hz', 'Frequency of the strongest line between 20 Hz and 20 kHz.'],
  ['Correlation', '', 'Left and right agreement. +1 is mono, 0 is unrelated and −1 is opposite polarity.'],
]
const levelMetrics = [
  ['Left peak', 'dBTP', 'True peak on the left, including peaks between samples.'],
  ['Right peak', 'dBTP', 'True peak on the right, including peaks between samples.'],
  ['Left RMS', 'dBFS', 'Average level on the left over 300 milliseconds.'],
  ['Right RMS', 'dBFS', 'Average level on the right over 300 milliseconds.'],
] as const
const loudMetrics = [
  ['Now', 'LUFS', 'Loudness over the last 400 milliseconds.'],
  ['3 seconds', 'LUFS', 'Loudness over the last three seconds.'],
  ['Average', 'LUFS', 'Gated loudness since this measurement started.'],
  ['True peak', 'dBTP', 'Highest true peak across both channels for this pass.'],
]

const timeDomainViews = new Set<SpectraView>([
  'Waveform', 'Mid / Side', 'Stereo field', 'Level history', 'Levels', 'Loudness',
])

export interface SpectraSettings {
  source: MeterId
  view: SpectraView
  palette: SpectraPalette
  display: Display
}

/** A read-only monitor. All choices stay local to this window. */
export class SpectraScope extends LitElement {
  static override properties = {
    audio: { attribute: false }, settings: { attribute: false },
    playing: { type: Boolean }, audible: { type: Boolean },
    source: { state: true }, view: { state: true }, palette: { state: true }, held: { state: true },
  }
  static override styles = [...foundation, meterStyles, rotary, styles]
  declare audio?: Pick<FallsAudio, 'scopeTap' | 'state'>
  declare settings?: Settings
  declare playing: boolean
  declare audible: boolean
  declare private source: MeterId
  declare private view: SpectraView
  declare private palette: SpectraPalette
  declare private held: boolean
  private get projection() { return this.hasAttribute('projection') }
  private readonly plot = new SpectraPlot()
  private readonly display = new SpectraDisplay()
  private measure: ReturnType<typeof measureSpectra> | undefined
  private frozen: SpectraReading | undefined
  private trace?: HTMLCanvasElement
  private status?: HTMLElement
  private holdButton?: HTMLButtonElement
  private metrics: HTMLElement[] = []
  private reader: ReturnType<typeof openSpectra> | undefined
  private frame: SpectraFrame | undefined
  private probe: Probe | undefined
  private timer: (() => void) | undefined
  private cadence = 0
  private analysisFailed = false
  private sourceMenuOpen() {
    return CSS.supports('appearance', 'base-select') && CSS.supports('selector(select:open)') &&
      this.renderRoot?.querySelector('select[data-bus]:open')
  }
  private readonly meters = new MenuMeters(this, () =>
    this.playing && this.audible && this.sourceMenuOpen() ? this.audio : undefined)
  private visible = false
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private stopWatching?: () => void
  private area?: ReturnType<typeof plotArea>
  private repaint: number | undefined
  private readonly resize = new ResizeObserver(() => {
    if (this.trace) this.area = plotArea(this.trace)
    this.paint()
  })

  constructor() {
    super()
    this.source = 'Master'
    this.view = 'Waterfall'
    this.palette = 'Jade falls'
    this.held = false
  }
  /** A projection owns its own analyser and history. The original window
   * can close without disconnecting or freezing the projection. */
  get configuration(): SpectraSettings {
    return { source: this.source, view: this.view, palette: this.palette, display: { ...this.display.values } }
  }
  set configuration(options: SpectraSettings | undefined) {
    if (!options) return
    this.source = options.source
    this.view = options.view
    this.palette = options.palette
    const keys = Object.keys(options.display) as (keyof Display)[]
    if (keys.some(key => options.display[key] !== this.display.values[key])) {
      Object.assign(this.display.values, options.display)
      this.requestUpdate('configuration')
    }
  }
  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.reset)
    document.addEventListener('visibilitychange', this.sync)
    if (this.trace) this.watch(this.trace)
  }
  override disconnectedCallback() {
    this.display.end()
    this.stopWatching?.()
    delete this.stopWatching
    this.resize.disconnect()
    delete this.area
    this.reduced.removeEventListener('change', this.reset)
    document.removeEventListener('visibilitychange', this.sync)
    this.visible = false
    this.stop()
    super.disconnectedCallback()
  }
  private watch(trace: HTMLCanvasElement) {
    this.stopWatching = watchMeter(trace, visible => {
      this.visible = visible
      this.sync()
    })
    this.resize.observe(trace)
  }
  protected override firstUpdated() {
    this.trace = this.renderRoot.querySelector<HTMLCanvasElement>('.trace')!
    this.status = this.renderRoot.querySelector<HTMLElement>('.state')!
    this.holdButton = this.renderRoot.querySelector('.controls button')!
    this.metrics = [...this.renderRoot.querySelectorAll<HTMLElement>('dd b')]
    paintGorge(this.renderRoot.querySelector('.gorge')!, this.renderRoot.querySelector('.banner')!)
    this.watch(this.trace)
  }
  // The scene can be modulated every frame. Only a changed silence reason
  // matters here, and all the menu choices are independent of scene data.
  protected override shouldUpdate(changes: PropertyValues) {
    if (changes.size !== 1 || !changes.has('settings')) return true
    if (this.sourceMenuOpen()) return true
    if (!this.projection && !this.frame && this.status) {
      const reason = this.idleLabel()
      if (this.status.textContent !== reason) this.status.textContent = reason
    }
    return false
  }
  protected override updated(changes: PropertyValues) {
    if (changes.has('source') || changes.has('audio')) {
      this.held = false
      this.stop()
    }
    if (changes.has('held')) this.frozen = this.held ? this.measure?.reading(true) : undefined
    // Report a held loudness reading of the full mix, in whole seconds measured.
    // The Audio Engineer achievements count it. Silence has no average to hold.
    if (this.view === 'Loudness' && this.source === 'Master' && (changes.has('held') || changes.has('view'))) {
      const reading = this.frozen?.loud.at(-1)
      if (reading && Number.isFinite(reading.integrated)) emit(this, 'master-reading-held', Math.floor(reading.time))
    }
    if (changes.has('view')) this.display.end()
    if (changes.has('source') || changes.has('view') || changes.has('palette')) emit(this, 'spectra-change', this.configuration)
    if (changes.has('view') || changes.has('source')) this.probe = undefined
    this.syncMeter()
    this.sync()
    // A switch from a meter to a spectrum may need a transform before the
    // next scheduled sample, even if the audio clock has not advanced.
    if (changes.has('view') && this.projection && this.timer) this.tick()
    this.paint()
  }
  private stop() {
    if (this.repaint !== undefined) cancelAnimationFrame(this.repaint)
    this.repaint = undefined
    this.timer?.()
    this.timer = undefined
    this.release()
    if (!this.held) {
      this.frozen = undefined
      this.frame = undefined
    }
  }
  private release() {
    this.measure?.close()
    this.measure = undefined
    this.reader?.close()
    this.reader = undefined
  }
  // A window keeps its meter running across views for Hold and loudness history.
  // A wallpaper only needs the worklet for meters or a stereo trail.
  private syncMeter() {
    if (!this.reader) return
    if (!this.projection || this.measured || (this.view === 'Stereo field' && this.display.values.trail)) {
      this.measure ??= measureSpectra(this.reader.tap)
      this.measure.options.hold = this.display.values.peaks
    } else if (this.measure) {
      this.measure.close()
      this.measure = undefined
    }
  }
  private readonly reset = () => {
    this.timer?.()
    this.timer = undefined
    this.sync()
  }
  private readonly sync = () => {
    const active = this.playing && this.audible && this.audio
    if (!active) this.held = false
    if (!this.isConnected || !this.visible || document.hidden || !active) {
      this.stop()
      this.paint()
      return
    }
    if (!this.analysisFailed && !this.timer && !(this.held && !this.reader)) this.tick()
  }
  private stopAnalysis(cause: unknown) {
    // A failed FFT stays failed. Retire this view once, including its meter
    // worklet. Visibility, palette edits and new taps cannot restart polling.
    this.analysisFailed = true
    this.held = false
    this.probe = undefined
    this.stop()
    this.paint()
    console.error('SPECTRASCOPE analysis stopped', cause)
  }
  private readonly tick = () => {
    // The query can change while the browser is still painting the trace.
    // Read it on each pass in case that change event never reached this scope.
    const cadence = this.reduced.matches ? 250 : 50
    // Align the projection and window so their shared tap can reuse one
    // FFT per audio timestamp. A failed first read must cancel its own tick.
    if (!this.timer || cadence !== this.cadence) {
      this.timer?.()
      this.cadence = cadence
      this.timer = sampleTogether(this.tick, cadence)
    }
    const tap = this.audio?.state === 'running' ? this.audio.scopeTap(this.source) : undefined
    if (tap !== this.reader?.tap || (!tap && this.frame)) {
      this.release()
      this.held = false
      this.frozen = undefined
      if (tap) {
        try {
          this.reader = openSpectra(tap, this.needsSpectrum)
        } catch (cause) {
          this.stopAnalysis(cause)
          return
        }
        this.syncMeter()
      }
      this.frame = undefined
      this.paint()
    }
    if (this.held || !this.reader) return
    try {
      if (!this.reader.read(this.needsSpectrum)) return
    } catch (cause) {
      this.stopAnalysis(cause)
      return
    }
    const frame = this.reader.frame
    if (!this.frame && frame.levels.peak < 1e-7 && !this.measured) return
    this.frame = frame.levels.peak >= 1e-7 ? frame : undefined
    this.paint()
  }
  private get measured() { return this.view === 'Levels' || this.view === 'Loudness' }
  private get needsSpectrum() {
    // Windows also report the strongest frequency alongside their plots.
    return !this.projection || !timeDomainViews.has(this.view)
  }
  private idleLabel() {
    if (this.analysisFailed) return 'Analysis failed'
    if (!this.audible || !this.audio || this.audio.state === 'off') return 'Audio off'
    if (!this.playing || this.audio.state === 'suspended') return 'Paused'
    return sourceStatus(this.settings, this.source) || 'Silent'
  }
  private paint() {
    if (!this.projection) return this.draw()
    // A wallpaper has no probe. Capture on the audio clock, but coalesce
    // resize, source and sample changes into one draw per display frame.
    if (!this.visible || document.hidden || this.repaint !== undefined) return
    this.repaint = requestAnimationFrame(() => {
      this.repaint = undefined
      this.draw()
    })
  }
  private draw() {
    const canvas = this.trace, frame = this.frame
    if (!canvas || !this.status || !this.isConnected) return
    const meters = this.frozen ?? this.measure?.reading()
    const area = this.area ?? plotArea(canvas)
    if (!area.visible) this.probe = undefined
    const value = this.plot.draw(canvas, area, this.view, this.palette, this.display.values, frame, meters, this.probe, this.reduced.matches, this.projection)
    this.toggleAttribute('signal', !!frame)
    if (this.projection) return
    const text = this.held ? 'Held' : frame ? 'Live' : this.idleLabel()
    const state = this.measured && meters?.failed ? 'Meter unavailable' :
      frame ? text.toUpperCase() + ' · ' + frame.rate / 1000 + ' kHz' : text
    if (this.status.textContent !== state) this.status.textContent = state
    if (this.holdButton) this.holdButton.disabled = !frame
    const level = frame?.levels, phase = level?.correlation
    const ears = meters?.levels?.ears, loud = meters?.loud.at(-1)
    const values = this.view === 'Levels' ? [
      ears?.[0].tp, ears?.[1].tp, ears?.[0].rms, ears?.[1].rms,
    ].map(formatDb) : this.view === 'Loudness' ? [
      loud && loud.time >= .4 ? loud.momentary : undefined,
      loud && loud.time >= 3 ? loud.short : undefined,
      loud && loud.time >= .4 ? loud.integrated : undefined, loud?.maxTP,
    ].map(formatDb) : [
      formatDb(level && decibels(level.peak)), formatDb(level && decibels(level.rms)),
      frame?.strongest ? String(Math.round(frame.strongest)) : '—',
      phase === undefined ? '—' : (phase > 0 ? '+' : '') + phase.toFixed(2),
    ]
    this.metrics.forEach((cell, i) => {
      if (cell.textContent !== values[i]) cell.textContent = values[i]!
    })
    if (this.cartesian) {
      const next = String(Math.round((this.probe?.x ?? .5) * 100))
      if (canvas.ariaValueNow !== next) canvas.ariaValueNow = next
      if (canvas.ariaValueText !== (value || text)) canvas.ariaValueText = value || text
    } else {
      canvas.ariaValueNow = null
      canvas.ariaValueText = null
    }
  }

  private get cartesian() { return this.view !== 'Stereo field' && this.view !== 'Sunburst' && this.view !== 'Levels' }
  private inspect(e: PointerEvent) {
    if (!this.cartesian || !this.frame) return
    const canvas = this.trace!
    const box = canvas.getBoundingClientRect()
    const area = plotArea(canvas)
    if (!area.visible || box.width <= 0 || box.height <= 0) {
      this.leave(e)
      return
    }
    const unit = (n: number) => Math.min(1, Math.max(0, n))
    this.probe = {
      x: unit(((e.clientX - box.left) * area.width / box.width - area.x0) / area.w),
      y: unit(((e.clientY - box.top) * area.height / box.height - area.y0) / area.h),
    }
    this.paint()
  }
  private focusPlot() {
    if (this.frame && this.cartesian && this.trace?.matches(':focus-visible')) {
      this.probe = { x: .5, y: .5 }
      this.paint()
    }
  }
  private leave(e: Event) {
    if (e.type === 'pointerleave' && (e as PointerEvent).pointerType === 'touch') return
    if (!this.probe) return
    this.probe = undefined
    this.paint()
  }
  private move(e: KeyboardEvent) {
    if (!this.cartesian || !this.frame) return
    if (e.key === 'Escape' && this.probe) {
      e.stopPropagation()
      this.leave(e)
      return
    }
    if (!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return
    e.preventDefault()
    e.stopPropagation()
    const p = this.probe ?? { x: .5, y: .5 }
    const step = e.shiftKey ? .1 : .01
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
    this.probe = {
      x: e.key === 'Home' ? 0 : e.key === 'End' ? 1 : Math.max(0, Math.min(1, p.x + dx)),
      y: Math.max(0, Math.min(1, p.y + dy)),
    }
    this.paint()
  }
  private choice<T extends string>(label: string, value: T, items: Iterable<[T, string]>, hint: string, change: (v: T) => void) {
    const source = label === 'Source'
    return html`<label>
      <span>${label}</span>
      <select aria-label=${label} aria-description=${hint} data-tip=${hint} ?data-bus=${source}
        @pointerdown=${source ? this.meters.wake : nothing}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          // Customizable select dispatches keys from the focused option.
          // Escape and type-to-find belong to this picker, even in a window.
          e.stopPropagation()
          if (source) this.meters.wake()
        })}
        @change=${(e: Event) => change((e.currentTarget as HTMLSelectElement).value as T)}>
        ${Array.from(items, ([id, name]) => {
          const status = source ? sourceStatus(this.settings, id as MeterId) : ''
          const description = source ? status || 'Stereo level' : label === 'View' ? views[id as SpectraView] : paletteHelp
          return html`<option value=${id} .selected=${value === id}
            aria-description=${description} ?data-active=${source && !status}
            data-reason=${status && status !== 'Source off' ? status : nothing}>
            ${choiceIcon(label, id)}${name}${source ? menuMeter(id as MeterId) : nothing}
          </option>`
        })}
      </select>
      <span aria-hidden="true" class="selected">${choiceIcon(label, value)}</span>
    </label>`
  }
  protected override render() {
    const names = <T extends string>(options: Record<T, unknown>) => (Object.keys(options) as T[]).map(k => [k, k] as [T,string])
    const ink = palettes[this.palette]
    const heat = this.view === 'Waterfall' || this.view === 'Spectrogram'
    const mid = this.view === 'Mid / Side'
    const metrics = this.view === 'Levels' ? levelMetrics : this.view === 'Loudness' ? loudMetrics : signalMetrics
    const { range, light } = this.display.values
    const axis = this.view === 'Levels' ? `Peak ${levelMetrics[0][1]} · RMS ${levelMetrics[2][1]}` : this.view === 'Loudness' ? 'LUFS' :
      this.view === 'Stereo field' ? 'Phase' :
      this.view === 'Level history' ? 'Peak · RMS' :
      mid || this.view === 'Waveform' ? 'Time · ms' : 'Frequency · Hz'
    const description = views[this.view] + (this.cartesian ? ' Inspect with the pointer or arrow keys.' : '')
    return html`<article style=${'--left:' + ink[3] + ';--right:' + ink[4]}>
      <header>
        <canvas class="banner" aria-hidden="true"></canvas>
        ${logo}<div><h2>${appTitles.spectra}</h2><span class="state"></span></div>
      </header>
      <div class="controls">
        ${this.choice('Source', this.source, sourceNames, sourceHelp, v => this.source = v)}
        ${this.choice('View', this.view, names(views), views[this.view], v => this.view = v)}
        ${this.choice('Palette', this.palette, names(palettes), paletteHelp, v => this.palette = v)}
        <button type="button" ?disabled=${!this.playing || !this.audible || !this.audio} aria-pressed=${this.held}
          data-tip=${holdHelp} aria-description=${holdHelp} @click=${() => this.held = !this.held}>
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="M7 0V14M1 3.5L13 10.5M1 10.5L13 3.5M4.7 1L7 3L9.3 1M4.7 13L7 11L9.3 13"/>
          </svg>Hold
        </button>
      </div>
      <div class="screen" ?data-curtains=${this.view === 'Curtains'}>
        <canvas aria-hidden="true" class="gorge"></canvas>
        <div class="legend" data-tip=${description}>
          <strong>${axis}</strong>
          ${this.view === 'Loudness' ? html`<span class="left">Now</span><span class="right">3 s</span><span class="average">Average</span>`
            : heat ? html`<span>−${range}</span><i style=${'background:linear-gradient(90deg,' + paletteKey(this.palette) + ')'}></i>0 dBFS`
            : this.view === 'Ridges' || this.view === 'Curtains' ? '−' + range + ' … 0 dBFS'
            : html`<span class="left">${mid ? 'Mid' : 'L'}</span><span class="right">${mid ? 'Side' : 'R'}</span>${
              this.view === 'Levels' ? nothing : ['Waveform','Mid / Side','Stereo field'].includes(this.view) ? 'Amplitude' : 'dBFS'}`}
        </div>
        <span hidden id="plot-help">${description}</span>
        <canvas class="trace" role=${this.cartesian ? 'slider' : 'img'} tabindex=${this.cartesian ? 0 : nothing}
          style=${light === 100 ? nothing : 'filter:brightness(' + light + '%)'}
          aria-label=${sourceNames.get(this.source) + ' ' + this.view} aria-describedby="plot-help"
          @focus=${this.focusPlot} @keydown=${inputDispatcher.focused(this.move)} @pointermove=${this.inspect} @pointerdown=${this.inspect}
          @pointerleave=${this.leave} @pointercancel=${this.leave} @blur=${this.leave}></canvas>
      </div>
      <footer>
        ${this.display.render(this.view, () => {
          this.requestUpdate()
          emit(this, 'spectra-change', this.configuration)
        })}
        <dl>
          ${metrics.map(([name, unit, help]) => html`
            <div data-tip=${help}><dt>${name}</dt><dd><b>—</b>${unit}</dd></div>`)}
        </dl>
      </footer>
    </article>`
  }
}
customElements.define('spectra-scope', SpectraScope)
