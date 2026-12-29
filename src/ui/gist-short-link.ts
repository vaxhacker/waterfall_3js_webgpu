import { html, LitElement, nothing } from 'lit'
import { gistURL } from '@waterfallsim/studio/scene/gist'
import { recognise } from '@waterfallsim/studio/scene/incoming'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import '@waterfallsim/studio/ui/link-button'
import { shareBase } from '@waterfallsim/studio/ui/sharing-text'
import styles from './styles/sharing-form.css'

/** Turn the address of a finished gist into a link that opens here. */
export class GistShortLink extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { address: { state: true } }
  declare private address: string

  constructor() {
    super()
    this.address = ''
  }
  private result() {
    if (!this.address.trim()) return nothing
    const found = recognise(this.address)
    if (found.kind !== 'gist') return html`<p>This is not the address of a gist. It starts with https://gist.github.com/.</p>`
    const link = gistURL(found.gist, shareBase())
    return html`<div class="made">
      <input type="text" readonly aria-label="Short link" .value=${link}
        @focus=${(event: Event) => (event.target as HTMLInputElement).select()} />
      <copy-value label="Copy short link" .item=${link}></copy-value>
    </div>`
  }
  protected override render() {
    return html`<label>
        <span>Saved the gist? Paste its address here for a short link that opens in one click.</span>
        <input type="url" autocomplete="off" spellcheck="false" placeholder="https://gist.github.com/…" .value=${this.address}
          @input=${(event: Event) => {
            this.address = (event.target as HTMLInputElement).value
          }} />
      </label>
      <div role="status">${this.result()}</div>`
  }
}
customElements.define('gist-short-link', GistShortLink)
