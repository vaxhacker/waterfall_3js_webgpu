import { html, LitElement, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import { keyed } from 'lit/directives/keyed.js'
import { brand } from '../../brand'
import { logo } from '../controls/icons'
import { presetNote, savePresetNote, watchPresetNote } from '../scenes/preset-notes'
import styles from './ditto.css'

/** A single, private, plain-text document for the loaded scene. */
class DittoEditor extends LitElement {
  static override properties = { scene: {}, preview: { type: Boolean } }
  static override styles = styles
  declare scene: string
  declare preview?: boolean
  private subscription: (() => void) | undefined
  private entry = { text: '', status: '' }
  private line = 1
  private column = 1

  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated && this.scene) {
      this.observe()
      this.refresh()
    }
  }
  override disconnectedCallback() {
    this.subscription?.()
    this.subscription = undefined
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('scene')) {
      this.line = this.column = 1
      this.entry = this.scene ? presetNote(this.scene) : { text: '', status: '' }
      this.observe()
    }
  }

  private observe() {
    this.subscription?.()
    if (this.scene && this.isConnected) this.subscription = watchPresetNote(this.scene, this.refresh)
  }
  private readonly refresh = () => {
    this.entry = presetNote(this.scene)
    this.requestUpdate()
  }
  private caret(event: Event) {
    const field = event.currentTarget as HTMLTextAreaElement
    const prefix = field.value.slice(
      0,
      field.selectionDirection === 'backward' ? field.selectionStart : field.selectionEnd,
    )
    this.line = prefix.split('\n').length
    this.column = Array.from(prefix.slice(prefix.lastIndexOf('\n') + 1)).length + 1
    this.requestUpdate()
  }
  private write(event: Event) {
    const field = event.currentTarget as HTMLTextAreaElement
    const scene = field.dataset.scene
    if (!this.preview && scene) savePresetNote(scene, field.value)
    this.caret(event)
  }

  protected override render() {
    return html`<article>
      <header>
        <div class="wordmark" aria-label=${brand.name}>${logo}<span>${brand.wordmark}</span></div>
        <strong>DITT<span>0</span></strong>
      </header>
      <div class="file">
        <svg width="17" height="18" viewBox="0 0 17 18" aria-hidden="true">
          <path fill="#fffcf1" stroke="#223767" d="M2 1h9l4 4v12H2Z"/><path stroke="#223767" fill="#80c5dc" d="M11 1v4h4M4 8h8m-8 3h8m-8 3h5"/>
        </svg>
        <b title=${this.scene || brand.name}>${this.scene || brand.name}.txt</b>
        <span>UTF-8</span>
      </div>
      <div class="page">
        <div class="ruler" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => html`<span>${i + 1}</span>`)}</div>
        ${keyed(
          this.scene,
          html`<textarea spellcheck="true" dir="auto" aria-label=${`Notes for ${this.scene}`}
          ?readonly=${this.preview || !this.scene} data-scene=${this.scene} .value=${live(this.entry.text)}
          @input=${this.write} @keyup=${this.caret} @pointerup=${this.caret} @select=${this.caret}
          placeholder="Write a note…"></textarea>`,
        )}
      </div>
      <footer>
        <span class="disk">${this.entry.status}</span>
        <span class="words">${this.entry.text.match(/\S+/gu)?.length ?? 0} words</span>
        <span>Ln ${this.line} · Col ${this.column}</span>
      </footer>
    </article>`
  }
}
customElements.define('ditto-editor', DittoEditor)
