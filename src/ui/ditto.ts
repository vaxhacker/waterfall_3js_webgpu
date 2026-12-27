import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import { keyed } from 'lit/directives/keyed.js'
import { brand } from '../brand'
import { logo } from './icons'
import { presetNote, savePresetNote, watchPresetNote } from './preset-notes'
import styles from './styles/ditto.css'

/** A single, private, plain-text document for the loaded scene. */
class DittoEditor extends LitElement {
  static override properties = { scene: {}, preview: { type: Boolean } }
  static override styles = styles
  declare scene: string
  declare preview?: boolean
  // Keep the old draft through scene changes and cached window detaches.
  // Never upload it or put it into scene history.
  private readonly conflicts = new Map<string, string>()
  private writing = false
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
      this.entry = this.read()
      this.observe()
    }
  }

  private observe() {
    this.subscription?.()
    if (this.scene && this.isConnected) this.subscription = watchPresetNote(this.scene, this.refresh)
  }
  private read() {
    const draft = this.conflicts.get(this.scene)
    if (draft !== undefined) return { text: draft, status: 'Unsaved draft' }
    return this.scene ? presetNote(this.scene) : { text: '', status: '' }
  }
  private readonly refresh = () => {
    const field = this.shadowRoot?.querySelector('textarea')
    if (!this.writing && !this.preview && field && this.shadowRoot?.activeElement === field &&
        field.dataset.scene === this.scene && field.value !== presetNote(this.scene).text)
      this.conflicts.set(this.scene, field.value)
    this.entry = this.read()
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
    if (!this.preview && scene && scene === this.scene) {
      // Storage events are asynchronous. Re-read before the next keystroke.
      if (this.conflicts.has(scene) || presetNote(scene).text !== this.entry.text) {
        this.conflicts.set(scene, field.value)
        this.entry = this.read()
      } else this.commit(field.value)
    }
    this.caret(event)
  }

  private commit(text: string) {
    this.writing = true
    try { savePresetNote(this.scene, text) }
    finally { this.writing = false }
  }

  private resolve(scene: string, mine: boolean) {
    const draft = this.conflicts.get(scene)
    if (this.preview || this.scene !== scene || draft === undefined) return
    this.conflicts.delete(scene)
    if (mine) this.commit(draft)
    this.entry = this.read()
    this.requestUpdate()
  }

  protected override render() {
    const scene = this.scene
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
      ${this.conflicts.has(scene) && !this.preview ? html`<div class="conflict" role="status">
        This note changed in another editor. Your draft is still here.
        <details><summary>Show saved text</summary><pre>${presetNote(scene).text}</pre></details>
        <button type="button" @click=${() => this.resolve(scene, true)}>Save my draft</button>
        <button type="button" @click=${() => this.resolve(scene, false)}>Use saved text</button>
      </div>` : nothing}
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
