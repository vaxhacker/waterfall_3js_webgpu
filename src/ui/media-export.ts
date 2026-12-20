import { beginCopy } from './clipboard'
import './progress'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { type AnimationOptions, loopRates, loopWidths, maxLoopSeconds, minLoopSeconds } from '../sim/animated'
import { foundation } from './foundation'
import exportStyles from './styles/media-export.css'
import { animationFromVideo } from './video-frames'

/** The owner of a file keeps its URL alive for both preview and download. */
export class MediaFile {
  readonly url: string
  constructor(
    readonly file: Blob,
    readonly name: string,
    readonly seconds: number,
  ) {
    this.url = URL.createObjectURL(file)
  }
  dispose() {
    URL.revokeObjectURL(this.url)
  }
}

type Settings = Omit<AnimationOptions, 'format'>
const lengths = Array.from({ length: maxLoopSeconds }, (_, i) => i + 1)

/** Accepts any locally playable clip, independently of the recording UI. */
export class MediaExport extends LitElement {
  static override styles = [...foundation, exportStyles]
  static override properties = {
    source: { attribute: false },
    label: {},
    settings: { state: true },
    result: { state: true },
    progress: { state: true },
    notice: { state: true },
  }
  declare source?: MediaFile
  declare label: string
  declare private settings: Settings
  declare private result: MediaFile | undefined
  declare private progress: number | undefined
  declare private notice: string
  private job: AbortController | undefined

  constructor() {
    super()
    this.label = 'video'
    this.settings = { width: 480, fps: 12, start: 0, seconds: 3 }
    this.notice = ''
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('source')) this.reset()
  }
  override disconnectedCallback() {
    this.reset()
    super.disconnectedCallback()
  }
  reset() {
    this.clear()
    this.settings = { ...this.settings, start: 0 }
    const details = this.renderRoot?.querySelector('details')
    if (details) details.open = false
  }
  private clear() {
    this.job?.abort()
    this.job = undefined
    this.progress = undefined
    this.result?.dispose()
    this.result = undefined
    this.notice = ''
  }
  private async copy(asset: MediaFile, label: string) {
    // Match the native MIME type exactly. Copying APNG as ordinary image/png
    // can cause a sanitizing clipboard to discard all but the first frame.
    const type = asset.file.type.split(';')[0]!
    const fallback = `Choose Save ${label} to share the file.`
    let message: string
    try {
      if (
        typeof ClipboardItem === 'undefined' ||
        !navigator.clipboard?.write ||
        (ClipboardItem.supports && !ClipboardItem.supports(type))
      ) {
        message = `This browser cannot copy that format. ${fallback}`
      } else {
        const file = asset.file.type === type ? asset.file : asset.file.slice(0, asset.file.size, type)
        beginCopy()
        await navigator.clipboard.write([new ClipboardItem({ [type]: file })])
        message = `Copied ${label} to the clipboard.`
      }
    } catch {
      message = `Clipboard access failed. ${fallback}`
    }
    if (asset === this.source || asset === this.result) this.notice = message
  }
  private async create(format: AnimationOptions['format']) {
    const source = this.source
    if (!source || this.job) return
    this.clear()
    const job = new AbortController()
    this.job = job
    this.progress = 0
    try {
      const { file, seconds, width, height } = await animationFromVideo(
        source,
        { ...this.settings, format },
        job.signal,
        (done, total) => (this.progress = done / total),
      )
      if (job.signal.aborted) return
      const name = source.name.replace(/\.[^.]+$/, '')
      this.result = new MediaFile(file, `${name}-loop.${format === 'gif' ? 'gif' : 'png'}`, seconds)
      this.notice = `${width} × ${height} · ${seconds.toFixed(2)} s · ${(file.size / 1e6).toFixed(2)} MB`
    } catch (error) {
      if (!job.signal.aborted) this.notice = error instanceof Error ? error.message : 'Animation failed.'
    } finally {
      if (this.job === job) {
        this.job = undefined
        this.progress = undefined
      }
    }
  }
  private actions(asset: MediaFile, label: string) {
    return html`<div class="actions">
      <a href=${asset.url} download=${asset.name}>Save ${label}</a>
      <button type="button" @click=${() => this.copy(asset, label)}>Copy ${label}</button>
    </div>`
  }
  private select(key: keyof Settings, label: string, choices: readonly number[], suffix: string) {
    return html`<label>
      ${label}
      <select
        @change=${(event: Event) => {
          this.clear()
          this.settings = { ...this.settings, [key]: Number((event.target as HTMLSelectElement).value) }
        }}
      >
        ${choices.map((n) => html`<option value=${n} ?selected=${this.settings[key] === n}>${n} ${suffix}</option>`)}
      </select>
    </label>`
  }
  protected override render() {
    if (!this.source) return nothing
    const latest = Math.max(0, Math.floor((this.source.seconds - minLoopSeconds) * 10) / 10)
    const { start, seconds } = this.settings
    const end = Math.min(this.source.seconds, start + seconds)
    const busy = this.progress !== undefined
    return html`
      ${this.actions(this.source, this.label)}
      <details
        @toggle=${(event: Event) => {
          if (!(event.target as HTMLDetailsElement).open) this.clear()
        }}
      >
        <summary>GIF or animated PNG</summary>
        <fieldset aria-label="Animation settings" ?disabled=${busy}>
          <label
            >Start (s)
            <input
              type="number"
              min="0"
              max=${latest}
              step="0.1"
              .value=${String(this.settings.start)}
              @change=${(event: Event) => {
                this.clear()
                const input = event.target as HTMLInputElement
                const start = Math.max(0, Math.min(latest, input.valueAsNumber || 0))
                this.settings = { ...this.settings, start }
                input.value = String(start)
              }}
            />
          </label>
          ${this.select('seconds', 'Loop length', lengths, 's')}
          ${this.select('width', 'Max width', loopWidths, 'px')}
          ${this.select('fps', 'Frame rate', loopRates, 'fps')}
        </fieldset>
        <small
          >Silent loop at normal speed · ${start.toFixed(2)}–${end.toFixed(2)} s of
          ${this.source.seconds.toFixed(2)} s</small
        >
        ${
          busy
            ? html`<div class="actions">
                <flow-progress busy label="Animation progress" .value=${this.progress}></flow-progress>
                ${Math.round(this.progress! * 100)}%
                <button type="button" @click=${this.clear}>Cancel</button>
              </div>`
            : html`<div class="actions">
                <button type="button" @click=${() => this.create('gif')}>Create GIF</button>
                <button type="button" @click=${() => this.create('apng')}>Create animated PNG</button>
              </div>`
        }
        ${
          this.result
            ? this.actions(this.result, this.result.file.type === 'image/gif' ? 'GIF' : 'animated PNG')
            : nothing
        }
      </details>
      <output role="status">${this.notice}</output>
    `
  }
}
customElements.define('media-export', MediaExport)
