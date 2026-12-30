import { css, html, LitElement } from 'lit'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { emit } from '@waterfallsim/studio/ui/events'

export type ChannelRename = { channel: number; name: string }

/** Preserve the draft during meter and transport updates. Commit on blur or Enter. */
export class MixerChannelName extends LitElement {
  static override properties = {
    kind: {}, channel: { type: Number }, value: {}, placeholder: {},
  }
  declare kind: string
  declare channel: number
  declare value: string
  declare placeholder?: string
  static override styles = css`
    :host { display: block; min-width: 0; }
    input {
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      display: block;
      height: 28px;
      padding: 2px 5px;
      text-overflow: ellipsis;
      text-align: center;
      background: #15242c;
      border: 1px solid #455964;
      border-radius: 4px;
      color: #f1faf8;
      font: 600 12px system-ui, sans-serif;
    }
    input::placeholder { opacity: .72; color: inherit; }
    input:hover { border-color: var(--lit, #7ce6cd); }
    input:focus-visible { outline: 2px solid var(--accent, #ffd791); outline-offset: 1px; }
  `
  private commit(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const name = input.value.replace(/[\r\n\t]/g, ' ').trim()
    input.value = name
    if (name !== this.value)
      emit<ChannelRename>(this, 'channel-name-change', { channel: this.channel, name })
  }
  private key(event: KeyboardEvent) {
    event.stopPropagation()
    if (event.key !== 'Escape' && event.key !== 'Enter') return
    event.preventDefault()
    const input = event.currentTarget as HTMLInputElement
    if (event.key === 'Escape') input.value = this.value
    input.blur()
  }
  protected override render() {
    const label = this.kind + ' channel ' + this.channel
    return html`<input part="field" type="text" maxlength="32" spellcheck="false"
      aria-label=${label + ' name'} placeholder=${this.placeholder ?? 'Name'}
      title=${this.value || 'Rename ' + label} .value=${this.value}
      @blur=${this.commit} @keydown=${focusedKey(this.key)}>`
  }
}
customElements.define('mixer-channel-name', MixerChannelName)
