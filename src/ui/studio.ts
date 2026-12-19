import { shareURL } from '../sim/share'
import { LitElement, css, html } from 'lit'
import type { Shuffle } from '../sim/config'
import { sceneFromPNG } from '../sim/png'
import { emit } from './fields'
import { icon } from './icons'
import { action, shared } from './shared'

export type StudioMode = 'shuffle' | 'json'

export class SceneStudio extends LitElement {
  static override properties = { mode: {}, options: { attribute: false }, status: { state: true } }
  declare mode: StudioMode
  declare options: Shuffle
  declare status: string
  private get editor() {
    return this.renderRoot.querySelector('textarea')!
  }
  private get dialog() {
    return this.renderRoot.querySelector('dialog')!
  }
  private apply!: (text: string) => void

  constructor() {
    super()
    this.options = { wild: false, tilt: 0, shape: 1, strength: 1, includeDisplay: false }
  }
  async open(mode: StudioMode, json: string, apply: (text: string) => void) {
    this.link = ''
    this.mode = mode
    this.status = ''
    this.apply = apply
    await this.updateComplete
    if (mode === 'json') this.editor.value = this.pretty(json)
    this.dialog.showModal()
  }
  private pretty(text: string) {
    const scene = JSON.parse(text)
    return JSON.stringify(scene, null, scene.physics?.bodies?.length > 100 ? 0 : 2)
  }
  private async copyLink() {
    let url: string
    try {
      url = await shareURL(
        this.editor.value,
        location.protocol === 'file:' ? 'https://vaxhacker.github.io/waterfall_3js_webgpu/' : location.href,
      )
    } catch {
      this.status = 'Check the scene JSON before sharing.'
      return
    }
    this.link = url
    this.requestUpdate()
    try {
      await navigator.clipboard.writeText(url)
      this.status = 'Scene URL copied.'
    } catch {
      await this.updateComplete
      this.renderRoot.querySelector<HTMLInputElement>('.url')?.select()
      this.status = 'Press Ctrl+C or ⌘C to copy the link.'
    }
  }
  private link = ''
  private async copy() {
    try {
      await navigator.clipboard.writeText(this.editor.value)
      this.status = 'Scene copied.'
    } catch {
      this.editor.select()
      this.status = 'Press Ctrl+C or ⌘C to copy the selection.'
    }
  }
  private save() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([this.editor.value], { type: 'application/json' }))
    a.download = 'Cascade-' + Date.now() + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  private async read(event: Event) {
    const field = event.target as HTMLInputElement
    const file = field.files?.[0]
    if (!file) return
    field.value = ''
    try {
      const png = file.name.toLowerCase().endsWith('.png')
      if (!png && file.size > 8 * 1024 * 1024) throw Error('Choose a JSON file under 8 MB.')
      this.link = ''
      this.editor.value = this.pretty(png ? await sceneFromPNG(file) : await file.text())
      this.status = 'Loaded ' + file.name + '. Choose Apply to restore it.'
    } catch (error) {
      this.status = String(error)
    }
  }
  private restore() {
    try {
      this.apply(this.editor.value)
      this.dialog.close()
    } catch (error) {
      this.status = String(error)
    }
  }
  private slider(key: 'strength' | 'shape' | 'tilt', label: string, lo: number, hi: number) {
    return html`<label
      >${label}<output>${this.options[key].toFixed(2)}</output>
      <input
        type="range"
        min=${lo}
        max=${hi}
        .value=${String(this.options[key])}
        step="0.05"
        @input=${(event: Event) => (this.options = { ...this.options, [key]: (event.target as HTMLInputElement).valueAsNumber })}
    /></label>`
  }
  private shuffle() {
    const { wild, includeDisplay } = this.options
    return html`<div>
        ${['Coherent', 'All random'].map((label, i) => html`<button aria-pressed=${!!i === wild} @click=${() => (this.options = { ...this.options, wild: !!i })}>${label}</button>`)}
      </div>
      <p>
        ${wild ? 'Mix every material, landscape, switch and slider independently.' : 'Start with a curated preset, then vary its physics, lens and lighting.'}
        Tilt favors higher or lower values. Higher shape keeps more values near the center.
      </p>
      ${this.slider('strength', 'Strength', 0, 1.5)} ${this.slider('tilt', 'Tilt', -1, 1)}
      ${this.slider('shape', 'Shape', 0.1, 4)}
      ${wild ? html`<label><input type="checkbox" .checked=${includeDisplay} @change=${() => (this.options = { ...this.options, includeDisplay: !includeDisplay })} /> Include quality, debug views and up to 16K resolution</label>` : ''}
      <button
        class="primary"
        @click=${() => {
          emit(this, 'shuffle', this.options)
          this.dialog.close()
        }}
      >
        ${icon('shuffle', 16)} Randomize scene
      </button>`
  }
  private json() {
    return html`<p>
        Edit this snapshot or load a saved scene. Cascade PNGs store the same data in EXIF. Restoring
        restarts the ripple grid. Links share your camera and settings. Use a file to keep thrown objects.
      </p>
      <textarea
        @input=${() => {
          if (this.link) {
            this.link = ''
            this.status = ''
            this.requestUpdate()
          }
        }}
        aria-label="Scene JSON"
        spellcheck="false"
        autocapitalize="off"
      ></textarea>
      <input type="file" accept=".json,.png" hidden @change=${this.read} />
      <div>
        <button @click=${this.copyLink}>Copy URL</button>
        <button @click=${this.copy}>Copy JSON</button>
        <button @click=${this.save}>Save JSON</button>
        <button @click=${() => this.renderRoot.querySelector('input')!.click()}>Open PNG / JSON</button>
        <button class="primary" @click=${this.restore}>Apply</button>
      </div>
      ${this.link ? html`<input class="url" aria-label="Share URL" readonly style="width:100%" .value=${this.link} @focus=${(e: FocusEvent) => (e.target as HTMLInputElement).select()} />` : ''}
      <output role="status">${this.status}</output>`
  }
  protected override render() {
    return html`<dialog class="glass" aria-labelledby="studio-title">
      <header>
        <h2 id="studio-title">
          ${icon(this.mode ?? 'json')}${this.mode === 'json' ? 'Scene JSON' : 'Randomize'}
        </h2>
        ${action('close', 'Close', () => this.dialog.close())}
      </header>
      ${this.mode === 'json' ? this.json() : this.shuffle()}
    </dialog>`
  }
  static override styles = [
    shared,
    css`
      dialog {
        width: min(490px, 94vw);
        max-height: 90dvh;
        padding: 20px 24px;
        color: inherit;
        scrollbar-width: thin;
      }
      dialog::backdrop {
        background: #0311118a;
        backdrop-filter: blur(4px);
      }
      header,
      div {
        display: flex;
        gap: 8px;
        align-items: center;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      p,
      label {
        display: block;
        font-size: 13px;
        line-height: 1.55;
        color: #c7dada;
        margin: 12px 0;
      }
      button:not(.square) {
        font-size: 13px;
        border: 1px solid #ffffff26;
        padding: 9px 10px;
        flex: auto;
      }
      .primary {
        background: var(--aqua);
        color: #0d2627;
        font-weight: 600;
      }
      .primary:hover {
        background: color-mix(in srgb, var(--aqua) 55%, white);
        color: #0e2021;
      }
      input {
        accent-color: var(--aqua);
      }
      input[type='range'] {
        display: block;
        width: 100%;
        margin: 6px 0 15px;
      }
      output {
        color: var(--aqua);
        font-size: 13px;
        overflow-wrap: anywhere;
      }
      label output {
        float: right;
      }
      textarea {
        width: 100%;
        resize: vertical;
        height: min(38dvh, 420px);
        color: #cafff6;
        background: #020c0e66;
        border: 1px solid #ffffff26;
        border-radius: 9px;
        padding: 12px;
        font: 12px/1.5 monospace;
        margin-bottom: 12px;
        scrollbar-width: thin;
      }
    `,
  ]
}
customElements.define('scene-studio', SceneStudio)
