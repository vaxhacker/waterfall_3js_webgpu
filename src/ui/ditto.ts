import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { accentTitle } from '@waterfallsim/studio/ui/accent-title'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import { keyed } from 'lit/directives/keyed.js'
import { brand } from '@waterfallsim/studio/app/brand'
import { logo } from '@waterfallsim/studio/ui/icons'
import { keepConflict, noteConflict, presetNote, savePresetNote, watchPresetNote } from '@waterfallsim/studio/ui/preset-notes'
import styles from './styles/ditto.css'

const panelTitle = accentTitle(appTitles.ditto, /(\d+)$/, part => html`<span>${part}</span>`)

/** A single, private, plain-text document for the loaded scene. */
class DittoEditor extends LitElement {
  static override properties = { scene: {}, preview: { type: Boolean } }
  static override styles = styles
  declare scene: string
  declare preview?: boolean
  private conflict: { saved: string; draft: string } | undefined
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
    if (changes.has('scene') || changes.has('preview')) {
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
    this.conflict = undefined
    if (!this.scene) return { text: '', status: '' }
    const saved = presetNote(this.scene)
    const draft = this.preview ? null : noteConflict(this.scene)
    if (draft === null) return saved
    if (draft === saved.text && saved.status !== 'Session only') {
      keepConflict(this.scene, null)
      return saved
    }
    this.conflict = { saved: saved.text, draft }
    return { text: draft, status: 'Unsaved draft' }
  }
  private readonly refresh = () => {
    const field = this.shadowRoot?.querySelector('textarea')
    if (!this.writing && !this.preview && field && this.shadowRoot?.activeElement === field &&
        field.dataset.scene === this.scene && field.value !== presetNote(this.scene).text)
      keepConflict(this.scene, field.value)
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
    if (!this.preview && scene && scene === this.scene && this.isConnected && field.isConnected) {
      // Storage events are asynchronous. Re-read before the next keystroke.
      if (this.conflict || presetNote(scene).text !== this.entry.text) {
        keepConflict(scene, field.value)
        this.entry = this.read()
      } else this.commit(field.value)
    }
    this.caret(event)
  }

  private commit(text: string, resolving = false) {
    this.writing = true
    try { return savePresetNote(this.scene, text, resolving) }
    finally { this.writing = false }
  }

  private resolve(scene: string, mine: boolean, shown: { saved: string; draft: string }) {
    if (this.preview || !this.isConnected || this.scene !== scene || this.conflict !== shown) return
    // The choice applies only to the versions shown beside the buttons.
    const { draft, saved } = shown
    let failed = false
    if (presetNote(scene).text === saved && noteConflict(scene) === draft) {
      if (mine) failed = !this.commit(draft, true)
      else keepConflict(scene, null)
    }
    this.entry = this.read()
    if (failed) this.entry.status = 'Save failed'
    this.requestUpdate()
  }

  protected override render() {
    const { scene, conflict } = this
    return html`<article>
      <header>
        <div class="wordmark" aria-label=${brand.name}>${logo}<span>${brand.wordmark}</span></div>
        <strong>${panelTitle}</strong>
      </header>
      <div class="file">
        <svg width="17" height="18" viewBox="0 0 17 18" aria-hidden="true">
          <path fill="#fffcf1" stroke="#223767" d="M2 1h9l4 4v12H2Z"/><path stroke="#223767" fill="#80c5dc" d="M11 1v4h4M4 8h8m-8 3h8m-8 3h5"/>
        </svg>
        <b title=${this.scene || brand.name}>${this.scene || brand.name}.txt</b>
        <span>UTF-8</span>
      </div>
      ${conflict && !this.preview ? html`<div class="conflict" role="status">
        ${this.entry.status === 'Save failed' ? 'Could not save locally. Both versions are still here.'
          : 'This note changed in another editor. Your draft is still here.'}
        <details><summary>Show saved text</summary><pre>${conflict.saved}</pre></details>
        <button type="button" @click=${() => this.resolve(scene, true, conflict)}>Save my draft</button>
        <button type="button" @click=${() => this.resolve(scene, false, conflict)}>Use saved text</button>
      </div>` : nothing}
      <div class="page">
        <div class="ruler" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => html`<span>${i + 1}</span>`)}</div>
        ${keyed(
          this.scene,
          html`<textarea spellcheck="true" dir="auto" aria-label=${`Notes for ${this.scene}`}
          ?readonly=${this.preview || !this.scene} data-scene=${this.scene} .value=${live(this.entry.text)}
          @input=${this.write} @keyup=${inputDispatcher.focused(this.caret)} @pointerup=${this.caret} @select=${this.caret}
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
