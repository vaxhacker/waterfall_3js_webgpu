import { logger } from '../sim/event-log'
import { emit } from './events'
import { exportName } from '../brand'
import { html, LitElement, nothing } from 'lit'
import './photo-proof'
import type { PhotoProof } from '../sim/photo-proof'
import { movieRates, moves, type Movie } from '../gpu/movie'
import type { Lab } from '../lab'
import {
  photoEdges,
  photoSamples,
  photoBounces,
  photoShutters,
  shutterCurves,
  type Exposure,
  type PhotoOptions,
  type PhotoPlan,
  type PhotoProgress,
} from '../sim/photo'
import { foundation } from './foundation'
import { action } from './shared'
import { icon } from './icons'
import { MediaFile } from './media-export'
import './progress'
import './file-transfer'
import dialogStyles from './styles/dialog.css'
import photoStyles from './styles/photo.css'

const log = logger('Capture')

const sizes = ['Screen', 'HD', '4K', '8K', '12K', '16K']
const numbers = new Intl.NumberFormat()
const dimensions = (p: PhotoPlan) => `${numbers.format(p.width)} × ${numbers.format(p.height)}`
const optionsLabel = (plan: PhotoPlan) => Math.round((plan.duration ?? 0) * 1000) + ' ms simulated'
const formats = ['Current', 'Ultra'] as const
const budgets = ['Small', 'Normal', 'Large'] as const

/** A held frame can be developed repeatedly without restarting its tour,
 * changing the user's pause setting or losing an in-progress mix. */
export class PhotoStudio extends LitElement {
  static override styles = [...foundation, dialogStyles, photoStyles]
  static override properties = {
    options: { state: true },
    movie: { state: true },
    detail: { state: true },
    progress: { state: true },
    file: { state: true },
    message: { state: true },
    cancelling: { state: true },
  }
  declare private movie: Movie | undefined
  declare private options: PhotoOptions
  declare private detail: Exposure['detail']
  declare private progress: PhotoProgress | undefined
  declare private file: MediaFile | undefined
  declare private message: string
  declare private cancelling: boolean
  private lab: Lab | undefined
  private proof: PhotoProof | undefined
  private started = 0
  private firstPass = 0
  constructor() {
    super()
    this.options = { edge: 3840, samples: 4, budget: 'Normal' }
    this.detail = 'Current'
    this.message = ''
  }
  private get dialog() {
    return this.renderRoot.querySelector('dialog')!
  }
  get busy() {
    return !!this.lab
  }
  open(lab: Lab) {
    if (this.busy) return
    const blocked = lab.beginPhoto()
    if (blocked) return lab.onNotice(blocked)
    this.lab = lab
    this.requestUpdate()
    try {
      this.dialog.showModal()
    } catch (error) {
      this.release()
      throw error
    }
  }
  override disconnectedCallback() {
    this.release()
    super.disconnectedCallback()
  }
  private discard = () => {
    this.file?.dispose()
    this.file = undefined
    this.proof = undefined
    this.message = ''
  }
  private release = () => {
    this.lab?.endPhoto()
    this.lab = undefined
    this.progress = undefined
    this.discard()
  }
  private close = () => {
    this.dialog.close()
    this.release()
  }
  private quick = () => {
    const lab = this.lab
    const controls = lab?.photoControls
    this.close()
    void lab?.snapshot(false, controls)
  }
  private cancel = () => {
    this.cancelling = true
    this.lab?.cancelPhoto()
  }
  private escape = (event: Event) => {
    event.preventDefault()
    if (this.progress) this.cancel()
    else this.close()
  }
  private plan(lab: Lab) {
    return this.movie ? lab.moviePlan(this.options, this.movie) : lab.photoPlan(this.options)
  }
  private develop = async () => {
    const lab = this.lab
    if (!lab || this.progress) return
    this.discard()
    this.cancelling = false
    this.started = performance.now()
    this.firstPass = 0
    try {
      const plan = this.plan(lab)
      const movie = this.movie
      const blob = await lab.expose(
        this.options,
        this.detail,
        (progress) => {
          if (this.lab !== lab) return
          if (progress.phase === 'Rendering' && progress.done === 1) this.firstPass = performance.now()
          this.progress = progress
        },
        (proof) => {
          if (this.lab === lab && !this.cancelling) this.proof = proof
        },
        (pixels, width, height, sample) => {
          if (this.lab !== lab || this.cancelling) return
          const canvas = this.renderRoot.querySelector('canvas')
          if (!canvas) return
          canvas.width = width
          canvas.height = height
          canvas.getContext('2d')?.putImageData(new ImageData(pixels, width, height), 0, 0)
          canvas.setAttribute('aria-label', `Path preview at ${sample} samples`)
        },
        movie,
      )
      if (this.lab !== lab || this.cancelling) return
      this.file = new MediaFile(blob, exportName(movie ? 'webm' : 'png', `${plan.width}x${plan.height}`), movie?.seconds ?? 0)
      if (!movie) emit(this, 'photo-developed', plan.width)
      this.message = `${(blob.size / 1e6).toFixed(2)} MB · ${((performance.now() - this.started) / 1000).toFixed(1)} s`
      log.info('Photo developed', `${plan.width} × ${plan.height} · ${this.message}`)
    } catch (error) {
      if (this.lab === lab && !this.cancelling) log.error('The photo could not be developed', error)
      if (this.lab === lab)
        this.message = this.cancelling
          ? 'Cancelled. The shot is still frozen.'
          : error instanceof Error
            ? error.message
            : 'Could not render this photo. Try a smaller GPU budget.'
    } finally {
      if (this.lab === lab) this.progress = undefined
    }
  }
  private select<T extends string | number>(
    title: string,
    hint: string,
    values: readonly T[],
    current: T,
    set: (value: T) => void,
  ) {
    return html`<label data-tip=${hint}>${title}
      <select aria-label=${title} aria-description=${hint}
        @change=${(e: Event) => set(values[(e.target as HTMLSelectElement).selectedIndex]!)}>
        ${values.map((v) => html`<option .selected=${v === current}>${v}</option>`)}
      </select></label>`
  }
  private choices() {
    const { options, movie } = this
    return html`
      ${this.select('Output', 'Hold the current frame or advance a private copy at a fixed frame rate.',
        ['Photo', 'Offline video'] as const, movie ? 'Offline video' : 'Photo', (value) => {
          this.movie = value === 'Photo' ? undefined : { edge: 3840, fps: 24, seconds: 3, move: 'Push in' }
          this.message = ''
        })}
      ${movie ? html`
        ${this.select('Movie size', '16∶9 output width in pixels', [1920, 3840, 7680] as const, movie.edge,
          (edge) => { this.movie = { ...movie, edge } })}
        ${this.select('Camera move', 'Accelerate and settle smoothly over the whole shot.', moves, movie.move,
          (move) => { this.movie = { ...movie, move } })}
        ${this.select('Seconds', 'Duration in simulated seconds', [1, 3, 5, 10] as const, movie.seconds,
          (seconds) => { this.movie = { ...movie, seconds } })}
        ${this.select('Frames per second', 'Playback speed is independent of how long it takes to render each frame.', movieRates, movie.fps,
          (fps) => { this.movie = { ...movie, fps } })}
      ` : html`<div class="sizes" role="group" aria-label="Photo size">
        ${photoEdges.map(
          (edge, i) => html`<button
          aria-pressed=${edge === options.edge}
          data-tip=${edge ? `${numbers.format(edge)} pixels on the longer side` : 'Current screen resolution'}
          @click=${() => {
            this.options = { ...options, edge }
          }}>${sizes[i]}</button>`,
        )}
      </div>`}
      ${this.select(
        'Water lighting',
        'Path tracing samples reflected and indirect light in the pool, even with live rays off.',
        ['Live', 'Path tracing'] as const,
        options.pathTracing ? 'Path tracing' : 'Live',
        (value) => { this.options = { ...options, pathTracing: value === 'Path tracing' } },
      )}
      ${this.select(
        'Samples per pixel',
        'Each ray is another exposure. For slow shutters this sets the minimum number of instants. Increase to smooth fast motion.',
        options.pathTracing ? photoSamples.filter((n) => n >= 8) : photoSamples,
        options.pathTracing && options.samples < 8 ? 8 : options.samples,
        (samples) => {
          this.options = { ...options, samples }
        },
      )}
      ${options.pathTracing ? html`
        ${this.select(
          'Indirect bounces',
          'Maximum number of diffuse reflections after light reaches the pool bed. Longer paths take more time.',
          photoBounces,
          options.bounces ?? 3,
          (bounces) => { this.options = { ...options, bounces } },
        )}
        <p class="timing">${movie ? 'Each frame accumulates light from rocks beyond the view.' : 'Render photo to see a preview as the light samples build up.'}</p>` : movie ? nothing : this.select(
        'Shutter',
        'Freeze the pose or gather light over simulated time. The camera stays still while water, droplets and objects move in a private copy.',
        Object.keys(photoShutters) as (keyof typeof photoShutters)[],
        options.shutter ?? 'Frozen',
        (shutter) => {
          this.options = { ...options, shutter }
        },
      )}
      ${
        !movie && !options.pathTracing && options.shutter && options.shutter !== 'Frozen'
          ? this.select(
              'Shutter curve',
              'Soft edges tapers both ends. Front and rear sync keep a crisp opening or closing pose. Strobe samples four bright pulses.',
              shutterCurves,
              options.curve ?? 'Even',
              (curve) => {
                this.options = { ...options, curve }
              },
            )
          : nothing
      }
      ${this.select(
        'Detail',
        'Keep the current quality or use Ultra geometry and shading. Waves keep the current grid resolution.',
        formats,
        this.detail,
        (value) => {
          this.detail = value
        },
      )}
      ${this.select(
        'GPU budget',
        'Small works in more passes with less memory. Large is for dedicated graphics cards.',
        budgets,
        options.budget,
        (budget) => {
          this.options = { ...options, budget }
        },
      )}
    `
  }
  private status(p: PhotoProgress) {
    const ratio = p.done / p.total
    const rendering = p.phase === 'Rendering'
    const done = rendering ? (this.movie ? 1 : .9) * ratio : p.phase === 'Encoding' ? 0.9 + 0.1 * ratio : 0
    const remaining = ((performance.now() - this.firstPass) * (p.total - p.done)) / (p.done - 1) / 1000
    const estimate =
      rendering && p.done > 2 && remaining > 2
        ? ` · ~${remaining > 90 ? Math.ceil(remaining / 60) + ' min' : Math.ceil(remaining) + ' s'} left`
        : ''
    const label = this.cancelling
      ? 'Cancelling…'
      : rendering
        ? `${this.movie ? 'Frame' : 'Exposure'} ${numbers.format(p.done)} of ${numbers.format(p.total)}${estimate}`
        : p.phase === 'Encoding'
          ? `Encoding PNG · ${Math.round(100 * ratio)}%`
          : 'Preparing textures…'
    return html`<section>
      ${!this.movie && this.options.pathTracing ? html`<canvas aria-label="Path preview"></canvas>` : nothing}
      <div>${label}</div>
      <flow-progress busy label="Photo progress" .value=${done} .description=${label}></flow-progress>
    </section>
    <footer>
      <span>${((performance.now() - this.started) / 1000).toFixed(1)} s</span>
      <button ?disabled=${this.cancelling} @click=${this.cancel}>Cancel render</button>
    </footer>`
  }
  private body() {
    if (!this.lab) return nothing
    let plan: PhotoPlan
    try {
      plan = this.plan(this.lab)
    } catch (error) {
      return html`${this.choices()}<p role="alert">${String(error)}</p>`
    }
    const pixels = plan.width * plan.height
    const movie = this.movie
    const work = plan.exposures * (movie ? movie.fps * movie.seconds : 1)
    return html`
      <div class="dimensions"><strong>${dimensions(plan)}</strong> <span>${(pixels / 1e6).toFixed(1)} MP</span></div>
      ${this.file && this.proof ? html`<photo-viewer .proof=${this.proof}></photo-viewer>` : nothing}
      ${this.file || this.progress ? nothing : this.choices()}
      ${
        this.progress
          ? this.status(this.progress)
          : html`
        ${plan.duration && !this.file ? html`<p class="timing">${plan.samples} instants per pixel · ${optionsLabel(plan)}. Scene time stays put.</p>` : nothing}
        ${movie ? html`<p>${movie.fps * movie.seconds} frames · ${numbers.format(work)} exposures · Silent VP9 WebM.
            ${this.file ? nothing : 'Rendering may take several minutes per frame.'}</p>
          ${this.file ? html`<video controls muted src=${this.file.url}></video>` : nothing}` : html`<p>${numbers.format(work)} ${work === 1 ? 'exposure' : 'exposures'} · SDR PNG with scene settings.
          ${
            this.file
              ? 'Open the file in Scene JSON to restore it.'
              : pixels > 32e6
                ? `Allow at least ${Math.ceil((pixels * 4) / 1e6)} MB for pixel data. Large prints can take several minutes.`
                : 'Photo size applies to this shot only.'
          }</p>`}
        <output role="status">${this.message}</output>
        ${
          this.file
            ? html`
          <file-transfer label=${movie ? 'WebM' : 'PNG'} .media=${this.file} .separatePreview=${!!this.proof}
            .compact=${this.proof && this.proof.overview.width < plan.width ? this.proof.overview : undefined}></file-transfer>
          <footer><button @click=${this.discard}>Change settings</button>
          <button class="primary" @click=${this.close}>Done</button></footer>`
            : html`
          <footer>
            ${movie ? nothing : html`<button aria-label="Save PNG (C)" data-tip="Save now at the live device limit. Shortcut C."
              @click=${this.quick}>Quick PNG <kbd>C</kbd></button>`}
            <button class="primary" @click=${this.develop}>${movie ? 'Render video' : 'Render photo'}</button>
          </footer>`
        }
      `
      }
    `
  }
  protected override render() {
    return html`<dialog class="glass" ?data-proof=${!!this.file} aria-labelledby="photo" @cancel=${this.escape}>
      <header><h2 id="photo">${icon('camera', 18)} Photo</h2>
        ${action('close', 'Close photo', this.close, 16)}</header>
      ${this.body()}
    </dialog>`
  }
}
customElements.define('photo-studio', PhotoStudio)
