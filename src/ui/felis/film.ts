import { html, LitElement, css } from 'lit'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { webm } from '@waterfallsim/studio/scene/replay'

// Fixed-step local rendering is independent of the cost of an interactive
// frame. Keep at most one raw canvas and a small encoder queue alive.
export class FelisFilm extends LitElement {
  static override styles = css`
    dialog{color-scheme:dark;box-sizing:border-box;width:min(92vw,740px);background:#102226;color:#f4f1e7;padding:20px;border:1px solid #526e70;border-radius:10px}
    dialog::backdrop{background:#040c10cc}
    h2{font:normal 27px Georgia,serif;margin:0}p{color:var(--sub);line-height:1.5}
    header,footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
    button,select,a{font:inherit;color:inherit;padding:8px 10px;border-radius:6px;cursor:pointer;background:#203538;border:1px solid #547270}
    a,footer button{background:var(--mint);color:#092324;text-decoration:none}
    video,canvas,progress{display:block;width:100%;margin:14px 0;accent-color:var(--mint)}
    canvas,video{max-height:56dvh;object-fit:contain}
  `
  private task = 0
  private filename = ''
  private frames = 0
  private done = 0
  private url = ''
  private error = ''
  private width = 640
  private pixel = false
  private busy = false
  private draw?: (time: number, width: number) => ImageData
  private get modal() { return this.renderRoot.querySelector('dialog')! }
  open(name: string, duration: number, draw: (time: number, width: number) => ImageData, pixel: boolean) {
    this.pixel = pixel
    this.filename = name
    this.frames = Math.round(duration * 60)
    this.draw = draw
    this.done = 0
    this.error = ''
    inputDispatcher.showModal(this.modal)
    this.requestUpdate()
  }
  private dispose() {
    ++this.task
    this.busy = false
    if (this.url) URL.revokeObjectURL(this.url)
    this.url = ''
    delete this.draw
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.renderRoot.querySelector('dialog')?.close()
    this.dispose()
    super.disconnectedCallback()
  }
  private async encode() {
    const task = ++this.task
    this.busy = true
    this.error = ''
    this.done = 0
    this.requestUpdate()
    await this.updateComplete
    const groups: EncodedVideoChunk[][] = []
    let encoder: VideoEncoder | undefined, failure: DOMException | undefined
    try {
      const canvas = this.renderRoot.querySelector('canvas')!
      for (let i = 0; i < this.frames; i++) {
        await new Promise(resolve => setTimeout(resolve, 0))
        if (task !== this.task || !this.modal.open) return
        if (failure) throw failure
        const image = this.draw!((i + .5) / 60, this.width)
        if (!encoder) {
          canvas.width = image.width
          canvas.height = image.height
          encoder = new VideoEncoder({
            output: chunk => {
              if (chunk.type === 'key') groups.push([])
              groups.at(-1)!.push(chunk)
            },
            error: cause => { failure = cause },
          })
          encoder.configure({ codec: 'vp8', width: image.width, height: image.height, framerate: 60,
            hardwareAcceleration: 'prefer-software', bitrate: Math.max(2e6, image.width * image.height * 18) })
        }
        canvas.getContext('2d')!.putImageData(image, 0, 0)
        const frame = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / 60) })
        try { encoder.encode(frame, { keyFrame: i % 30 === 0 }) } finally { frame.close() }
        if (encoder.encodeQueueSize > 4) await encoder.flush()
        this.done = i + 1
        this.requestUpdate()
      }
      await encoder!.flush()
      if (task !== this.task) return
      if (failure || groups.reduce((n, group) => n + group.length, 0) !== this.frames) throw Error('Incomplete video')
      this.url = URL.createObjectURL(webm(groups, this.frames * 1000 / 60, canvas.width, canvas.height, undefined, 60))
    } catch {
      if (task === this.task) this.error = 'Could not encode VP8. Try a smaller size or use Save PNG.'
    } finally {
      if (encoder && encoder.state !== 'closed') encoder.close()
      if (task === this.task) { this.busy = false; this.requestUpdate() }
    }
  }
  protected override render() {
    const supported = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined'
    return html`<dialog aria-label="Render motion" @close=${this.dispose}>
      <header><h2>Motion film</h2><button @click=${() => this.modal.close()}>${this.busy ? 'Cancel' : 'Close'}</button></header>
      <p>${this.frames} frames · 60 fps · silent WebM</p>
      ${this.url ? html`<video src=${this.url} muted playsinline controls loop></video>
        <footer><a download=${this.filename} href=${this.url}>Save film</a></footer>` : this.busy ?
        html`<canvas></canvas><progress value=${this.done} max=${this.frames}></progress>
          <output>Rendering ${this.done} / ${this.frames}</output>` : !supported ?
        html`<p>This browser lacks a video encoder. You can still save a PNG.</p>` :
        html`<p>Render the selected cat and camera at normal speed. Detailed fur can take a few minutes. Keep this window open.</p>
          ${this.error ? html`<p role="alert">${this.error}</p>` : ''}
          <footer>${this.pixel ? html`<span>8-bit · 320 px</span>` : html`<select aria-label="Film width" @change=${(e: Event) => { this.width = Number((e.target as HTMLSelectElement).value) }}>
            ${[320, 640, 960, 1280].map(w => html`<option value=${w} .selected=${w === this.width}>${w} px</option>`)}
          </select>`}<button @click=${this.encode}>Render film</button></footer>`}
    </dialog>`
  }
}
customElements.define('felis-film', FelisFilm)
