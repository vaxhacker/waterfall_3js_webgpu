import { logger } from '@waterfallsim/studio/scene/event-log'
import { emit } from '@waterfallsim/studio/ui/events'
import { brand, exportName } from '@waterfallsim/studio/app/brand'
import dialogStyles from './styles/dialog.css'
import recorderStyles from './styles/recorder.css'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { LitElement, html, nothing } from 'lit'
import type { Lab } from '@waterfallsim/studio/runtime'
import { action } from '@waterfallsim/studio/ui/shared'
import { type MediaExport, MediaFile } from '@waterfallsim/studio/ui/media-export'

const log = logger('Capture')

const formats = [
  { name: 'WebM · VP9', type: 'video/webm;codecs=vp9', extension: 'webm' },
  { name: 'WebM · VP8', type: 'video/webm;codecs=vp8', extension: 'webm' },
  { name: 'MP4 · AVC', type: 'video/mp4;codecs=avc1.42001f', extension: 'mp4' },
  { name: 'WebM · Auto', type: 'video/webm', extension: 'webm' },
  { name: 'MP4 · Auto', type: 'video/mp4', extension: 'mp4' },
]

export class ClipRecorder extends LitElement {
  static override properties = {
    recording: { state: true },
    elapsed: { state: true },
    message: { state: true },
    format: { state: true },
    duration: { state: true },
    fps: { state: true },
    rate: { state: true },
    clip: { state: true },
    sound: { state: true },
  }
  declare private recording: boolean
  declare private elapsed: number
  declare private message: string
  declare private format: string
  declare private duration: number
  declare private fps: number
  declare private rate: number
  declare private clip: MediaFile | undefined
  declare private sound: boolean
  private readonly available =
    typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream
      ? []
      : formats.filter((f) => MediaRecorder.isTypeSupported(f.type))
  private canvas?: HTMLCanvasElement
  private lab?: Lab
  private recorder: MediaRecorder | undefined
  private tick = 0
  private deadline = 0
  private discard = false
  private detach: (() => void) | undefined
  private closePicture: (() => void) | undefined
  private previousPause = false
  private get dialog() {
    return this.renderRoot.querySelector('dialog')!
  }
  constructor() {
    super()
    this.recording = false
    this.elapsed = 0
    this.message = ''
    this.format = this.available[0]?.type ?? ''
    this.fps = 30
    this.duration = 15
    this.rate = 16
    this.sound = false
  }
  get busy() {
    return this.recording || !!this.renderRoot?.querySelector('dialog[open]')
  }
  get capturing() { return this.recording }
  open(lab: Lab, canvas: HTMLCanvasElement) {
    if (this.recording) {
      this.stop()
      return
    }
    this.lab = lab
    this.canvas = canvas
    this.sound = lab.audio.enabled
    this.message = ''
    this.requestUpdate()
    this.dialog.showModal()
  }
  private clearClip() {
    this.clip?.dispose()
    this.clip = undefined
  }
  private closePreview() {
    this.renderRoot.querySelector('video')?.pause()
    this.renderRoot.querySelector<MediaExport>('media-export')?.reset()
  }
  override disconnectedCallback() {
    this.discard = true
    this.stop()
    this.clearClip()
    super.disconnectedCallback()
  }
  private stop() {
    clearTimeout(this.deadline)
    clearInterval(this.tick)
    if (this.recorder?.state === 'recording') this.recorder.stop()
  }
  private releaseStream(stream: MediaStream) {
    clearTimeout(this.deadline)
    clearInterval(this.tick)
    this.closePicture?.()
    this.closePicture = undefined
    this.detach?.()
    this.detach = undefined
    for (const track of stream.getTracks()) track.stop()
    this.recording = false
    this.recorder = undefined
    if (this.lab) {
      this.lab.recordSize = undefined
      if (this.previousPause) this.lab.sim.paused = true
      this.lab.invalidate()
      this.lab.onStats()
    }
  }
  private start() {
    const lab = this.lab!,
      canvas = this.canvas!
    if (!lab.ready) {
      this.message = 'Wait for the first frame before recording.'
      return
    }
    const format = this.available.find((f) => f.type === this.format)
    if (!format) return
    let stream: MediaStream | undefined
    this.previousPause = lab.sim.paused
    try {
      const feed = lab.recordPicture?.(canvas)
      this.closePicture = feed?.close
      stream = (feed?.canvas ?? canvas).captureStream(this.fps)
      const audio = this.sound && lab.audio.enabled ? lab.audio.capture() : undefined
      if (audio) {
        this.detach = audio.detach
        // Firefox takes the rate of the sound from the first track. The
        // picture has the rate of the device, which can be faster than ours.
        stream = new MediaStream([audio.track, ...stream.getTracks()])
      }
      const capture = stream
      const mime =
        format.type +
        (audio && format.type.includes('codecs=')
          ? format.extension === 'mp4'
            ? ',mp4a.40.2'
            : ',opus'
          : '')
      // Browsers choose 128 kb/s, where dense water has audible coding errors.
      const recorder = new MediaRecorder(capture, {
        mimeType: mime, videoBitsPerSecond: this.rate * 1e6, ...(audio ? { audioBitsPerSecond: 256_000 } : {}),
      })
      const chunks: Blob[] = []
      let failed = false
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      recorder.onerror = (event) => {
        // The browser stops by itself and then hands over what it has.
        log.error('The video recording failed', (event as Event & { error?: unknown }).error)
        failed = true
        this.stop()
      }
      // The final dataavailable event can arrive after stop() returns. Assemble here so
      // the last chunk survives both a normal stop and a partial recording after an
      // error.
      recorder.onstop = () => {
        this.releaseStream(capture)
        if (!this.isConnected) return
        if (!this.discard) {
          if (chunks.length) {
            this.clearClip()
            const file = new Blob(chunks, { type: recorder.mimeType || format.type })
            const seconds = (performance.now() - start) / 1000
            this.clip = new MediaFile(file, exportName(format.extension), seconds)
            emit(this, 'clip-ready', seconds)
            const size = `${(file.size / 1e6).toFixed(2)} MB`
            this.message = failed
              ? `Encoding failed after ${seconds.toFixed(1)} s. The part before that is ready · ${size}`
              : `Clip ready · ${size}`
            log.info('Video recorded', `${seconds.toFixed(1)} s, ${size}, ${file.type}`)
          } else if (failed) this.message = 'Encoding failed. Try WebM at a lower resolution or frame rate.'
          else {
            this.message = 'No frames were encoded. Try WebM or a smaller canvas.'
            log.error('The video has no pictures in it', format.type)
          }
        }
        if (!this.discard || this.message) this.dialog.showModal()
      }
      this.discard = false
      this.message = ''
      this.elapsed = 0
      recorder.start(1000)
      this.recorder = recorder
      this.recording = true
      // Keep the canvas dimensions fixed for the encoder. releaseStream clears this
      // override and restores the user's pause state even if the preview was discarded.
      lab.recordSize = { width: canvas.width, height: canvas.height }
      lab.sim.paused = false
      lab.invalidate()
      lab.onStats()
      this.dialog.close()
      const start = performance.now()
      this.tick = window.setInterval(() => {
        this.elapsed = Math.floor((performance.now() - start) / 1000)
      }, 250)
      this.deadline = window.setTimeout(() => this.stop(), this.duration * 1000)
    } catch (error) {
      log.error('The video could not be recorded', error)
      if (stream) this.releaseStream(stream)
      else { this.closePicture?.(); this.closePicture = undefined }
      this.message = 'This encoder could not start. Try a different format or smaller resolution.'
    }
  }
  static override styles = [...foundation, dialogStyles, recorderStyles]
  protected override render() {
    const canvas = this.canvas
    return html`<dialog
        class="glass"
        aria-label="Video export"
        ?data-review=${!!this.clip}
        @close=${this.closePreview}
      >
        <header>
          <strong>Video export</strong>${action('close', 'Close video export', () => this.dialog.close())}
        </header>
        <section>
          ${this.clip ? html`<video playsinline muted controls src=${this.clip.url}></video>` : nothing}
          <output role="status">${this.message}</output>
          ${this.clip ? html`<media-export .source=${this.clip}></media-export>` : nothing}
        </section>
        <section>
          ${
            !this.available.length
              ? html`<small>This browser has no supported canvas video encoder.</small>`
              : html`<small
                    >${canvas?.width} × ${canvas?.height} · Captures the scene in real time without controls.
                    Recording resumes playback. The browser sets the actual frame rate.
                    ${this.clip ? nothing : 'When you stop, save the video or create a GIF or animated PNG.'}</small
                  >
                  <label
                    >Format<select
                      .value=${this.format}
                      @change=${(e: Event) => (this.format = (e.target as HTMLSelectElement).value)}
                    >
                      ${this.available.map((f) => html`<option value=${f.type}>${f.name}</option>`)}
                    </select></label
                  >
                  <label
                    >Length (seconds)<input
                      type="number"
                      min="1"
                      max="300"
                      .value=${String(this.duration)}
                      @change=${(e: Event) => {
                        this.duration = Math.max(
                          1,
                          Math.min(300, Math.round((e.target as HTMLInputElement).valueAsNumber || 15)),
                        )
                        ;(e.target as HTMLInputElement).value = String(this.duration)
                      }}
                  /></label>
                  <label
                    >Frame rate<select
                      @change=${(e: Event) => (this.fps = Number((e.target as HTMLSelectElement).value))}
                    >
                      ${[24, 30, 50, 60].map((n) => html`<option .selected=${this.fps === n} value=${n}>${n} fps</option>`)}
                    </select></label
                  >
                  <label
                    >Video bit rate<select
                      @change=${(e: Event) => (this.rate = Number((e.target as HTMLSelectElement).value))}
                    >
                      ${[4, 8, 16, 32, 64, 100].map((n) => html`<option .selected=${this.rate === n} value=${n}>${n} Mb/s</option>`)}
                    </select></label
                  >
                  <label
                    >Waterfall audio<input
                      type="checkbox"
                      .checked=${this.sound}
                      ?disabled=${!this.lab?.audio.enabled}
                      @change=${(e: Event) => (this.sound = (e.target as HTMLInputElement).checked)}
                  /></label>
                  <small
                    >${this.lab?.audio.enabled ? `Captures the full ${brand.name} mix.` : 'Enable audio before opening this panel to record sound.'}
                    Target size ≈ ${((this.duration * this.rate) / 8).toFixed(1)} MB. Keep this tab
                    visible.</small
                  >
                  <footer>
                    <button @click=${this.start}>Start recording</button>
                  </footer>`
          }
        </section>
      </dialog>
      ${
        this.recording
          ? html`<div class="recording glass">
              <span class="dot"></span>${this.elapsed} / ${this.duration} s
              <button @click=${this.stop}>Stop recording</button
              ><button
                @click=${() => {
                  this.discard = true
                  this.stop()
                }}
              >
                Discard
              </button>
            </div>`
          : nothing
      }`
  }
}
customElements.define('clip-recorder', ClipRecorder)
