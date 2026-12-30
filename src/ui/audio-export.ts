import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { exportName } from '@waterfallsim/studio/app/brand'
import { encodeTake, type AudioFormat, type TakeBlock } from '@waterfallsim/studio/scene/audio-export'
import type { PcmSource } from '@waterfallsim/studio/scene/pcm-source'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { MediaFile } from '@waterfallsim/studio/ui/media-file'
import '@waterfallsim/studio/ui/audio-format-picker'
import controls from './styles/audio-file-controls.css'
import styles from './styles/audio-export.css'
import '@waterfallsim/studio/ui/file-transfer'
import '@waterfallsim/studio/ui/progress'

const durations = [5, 15, 30, 60, 120]
type Recording = { tap: ReturnType<PcmSource['capture']>, timer: number, started: boolean, closing: boolean }
type Take = { rate: number, frames: number, blocks: TakeBlock[] }

function clock(seconds: number) {
  const ticks = Math.round(seconds * 10)
  const pair = (n: number) => String(n).padStart(2, '0')
  return `${pair(Math.floor(ticks / 600))}:${pair(Math.floor(ticks / 10) % 60)}.${ticks % 10}`
}

/** The screen owns a single stereo take independently of the playback session.
 * Each export reads the original floats, including after a lossy export. */
export class AudioExport extends LitElement {
  static override styles = [...foundation, controls, styles]
  static override properties = { source: { attribute: false }, paused: { type: Boolean }, label: {}, description: {}, fileStem: {} }
  declare source: PcmSource | undefined
  declare paused?: boolean
  declare label?: string
  declare description?: string
  declare fileStem?: string
  private spec: AudioFormat = { format: 'float' }
  private seconds = 30
  private take: Take | undefined
  private recording: Recording | undefined
  private job: AbortController | undefined
  private progress = 0
  private media: MediaFile | undefined
  private summary = ''
  private error = ''
  private unwatch: (() => void) | undefined

  get busy() { return !!this.recording || !!this.job }

  override connectedCallback() {
    super.connectedCallback()
    this.unwatch = this.source?.watch(this.stateChange)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('paused') && this.paused) this.stop()
    if (!changed.has('source')) return
    this.unwatch?.()
    if (this.isConnected) this.unwatch = this.source?.watch(this.stateChange)
    this.stop()
    this.seconds = Math.min(this.seconds, this.limit)
  }
  override disconnectedCallback() {
    this.unwatch?.()
    this.unwatch = undefined
    this.cancel()
    super.disconnectedCallback()
  }
  private readonly stateChange = () => {
    if (!this.source?.running) this.stop()
    this.requestUpdate()
  }
  private get limit() { return (this.source?.sampleRate ?? 0) > 96000 ? 30 : 120 }

  private detach() {
    const recording = this.recording
    this.recording = undefined
    if (recording) {
      window.clearTimeout(recording.timer)
      recording.tap.close()
    }
  }
  private clearFile() {
    this.media?.dispose()
    this.media = undefined
    this.error = ''
    this.summary = ''
    this.requestUpdate()
  }
  /** Closing the window or discarding the take must also retire late events. */
  cancel() {
    this.detach()
    this.take = undefined
    this.cancelEncoding()
    this.clearFile()
  }

  private async record() {
    const source = this.source
    if (this.busy || this.take || this.paused || !source?.running || !source.supported) return
    this.clearFile()
    const take: Take = { rate: source.sampleRate, frames: 0, blocks: [] }
    this.take = take
    const fail = () => this.finish(take, 'Recording interrupted.')
    try {
      const tap = source.capture(this.seconds, chunk => {
        if (this.take !== take || !this.recording) return
        const before = take.frames
        if (chunk.at) {
          take.blocks.push(chunk)
          take.frames += chunk.at
        }
        if (chunk.done) this.finish(take)
        else if (Math.floor(before * 10 / take.rate) !== Math.floor(take.frames * 10 / take.rate))
          this.requestUpdate()
      }, fail)
      this.recording = { tap, started: false, closing: false, timer: window.setTimeout(fail, 5000) }
      await tap.ready
      if (this.recording?.tap !== tap) return
      window.clearTimeout(this.recording.timer)
      this.recording.started = true
      this.recording.timer = window.setTimeout(fail, (this.seconds + 5) * 1000)
      this.requestUpdate()
    } catch {
      fail()
    }
  }
  private stop() {
    const recording = this.recording, take = this.take
    if (!recording || !take || recording.closing) return
    if (!recording.started) return this.cancel()
    recording.closing = true
    window.clearTimeout(recording.timer)
    // Give the worklet time to flush the final partial block.
    recording.timer = window.setTimeout(() => this.finish(take, 'The final block did not arrive.'), 1500)
    recording.tap.stop()
    this.requestUpdate()
  }
  private finish(take: Take, reason = '') {
    if (this.take !== take) return
    this.detach()
    if (!take.frames) {
      this.take = undefined
      this.error = 'No audio arrived. Check playback and try again.'
    } else if (reason) this.error = reason + ' You can still export the recorded portion.'
    else void this.prepare()
    this.requestUpdate()
  }

  private cancelEncoding() {
    this.job?.abort()
    this.job = undefined
    this.requestUpdate()
  }
  private async prepare() {
    const take = this.take
    if (!take?.frames || this.busy) return
    this.clearFile()
    const job = new AbortController()
    this.job = job
    this.progress = 0
    const spec = this.spec
    try {
      const { file, summary } = await encodeTake(take.rate, take.blocks, spec, job.signal, value => {
        if (job.signal.aborted) return
        this.progress = value
        this.requestUpdate()
      })
      if (job.signal.aborted) return
      const tag = spec.format === 'pcm' ? spec.settings.bits + 'bit' : spec.format === 'mp3' ? spec.kbps + 'k' : 'float'
      this.media = new MediaFile(file, exportName(spec.format === 'mp3' ? 'mp3' : 'wav', (this.fileStem ?? 'take') + '-' + tag),
        take.frames / take.rate)
      this.summary = summary
    } catch (error) {
      if (!job.signal.aborted) this.error = error instanceof Error ? error.message : 'Audio export failed.'
    } finally {
      if (this.job === job) {
        this.job = undefined
        this.requestUpdate()
      }
    }
  }

  protected override render() {
    const { source, take, recording, job, media } = this
    const rate = take?.rate ?? source?.sampleRate
    const elapsed = take ? take.frames / take.rate : 0
    const ready = !this.paused && source?.running && source.supported
    const status = recording ? recording.closing ? 'Stopping' : recording.started ? 'Recording' : 'Starting'
      : job ? 'Preparing ' + Math.round(this.progress * 100) + '%' : media ? 'File ready'
      : take ? 'Recorded' : this.paused ? 'Resume playback to record'
      : !source?.running ? 'Start audio to record' : ready ? 'Ready' : 'Recording unavailable'
    const extension = this.spec.format === 'mp3' ? 'MP3' : 'WAV'
    return html`
      <div class="transport" ?data-recording=${!!recording}>
        <div class="readout">
          <div>
            <strong role="status">${status}</strong>
            <span>${this.label ?? 'Stereo'}${rate ? ' · ' + rate + ' Hz' : ''}</span>
          </div>
          <time datetime=${`PT${elapsed.toFixed(3)}S`}>${clock(elapsed)}</time>
        </div>
        ${job ? html`<flow-progress label="Encoding" .value=${this.progress}></flow-progress>`
          : !take || recording ? html`<flow-progress label="Recording" .max=${this.seconds} .value=${elapsed}></flow-progress>` : nothing}
        <div class="actions">
          ${!take ? html`<label class="inline">Time limit
            <select @change=${(e: Event) => {
              this.seconds = Number((e.target as HTMLSelectElement).value)
              this.requestUpdate()
            }}>
              ${durations.filter(n => n <= this.limit).map(n => html`<option value=${n} .selected=${this.seconds === n}>${n} s</option>`)}
            </select>
          </label>
          <button type="button" class="record" ?disabled=${!ready} @click=${this.record}>Record</button>`
          : recording ? html`<span>Up to ${this.seconds} s</span>
            <button type="button" class="stop" ?disabled=${recording.closing} @click=${this.stop}>Stop</button>`
          : job ? html`<button type="button" @click=${this.cancelEncoding}>Cancel export</button>`
          : html`<span>${take.frames.toLocaleString()} frames</span>
            <button type="button" @click=${this.cancel}>Discard take</button>`}
        </div>
      </div>
      <small>${take && !recording ? 'Choose another format to reuse this take. Save before closing.'
        : this.description ?? 'Choose a time limit, then record the stereo input.'}</small>
      <audio-format-picker .value=${this.spec} .disabled=${this.busy}
        @format-change=${(event: CustomEvent<AudioFormat>) => {
          this.spec = event.detail
          this.clearFile()
        }}></audio-format-picker>
      ${this.error ? html`<p role="alert">${this.error}</p>` : nothing}
      ${media ? html`<div class="result">
        <span>${this.summary} · ${(media.file.size / 1e6).toFixed(2)} MB</span>
        <file-transfer .media=${media} .label=${extension}></file-transfer>
      </div>` : take && !this.busy ? html`<button class="prepare" type="button" @click=${this.prepare}>Prepare ${extension}</button>` : nothing}`
  }
}
customElements.define('audio-export', AudioExport)
