import { css, html, LitElement } from 'lit'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { toggleButton } from '@waterfallsim/sdk/controls/toggle'
import { emit } from '@waterfallsim/studio/ui/events'
import type { SendMode } from '@waterfallsim/studio/scene/mixer'

export type ChannelRename = { channel: number; name: string }

/** The host owns track identity, routing and lifecycle. Both mixers use the same controls.
 * Without `add` there is no room for another one, whatever the count says. */
export function trackControls(
  kind: 'audio' | 'MIDI' | 'return', count: number, capacity: number, selected: string | undefined,
  add: (() => void) | undefined, remove: () => void,
) {
  const one = kind === 'return' ? kind : kind + ' track'
  return html`<button type="button" aria-label=${'Add ' + one} title=${'Add ' + one}
      ?disabled=${!add || count >= capacity} @click=${add}>+</button>
    <span aria-live="polite" aria-label=${one + 's'}>${count}/${capacity}</span>
    <button type="button" aria-label=${'Remove ' + one}
      title=${selected ? 'Remove ' + selected : 'Select a ' + one + ' to remove'}
      ?disabled=${!selected} @click=${remove}>−</button>`
}

/** What an empty mixer shows over its water: the one thing to do there. */
export const firstTrack = (kind: 'audio' | 'MIDI', add: () => void) =>
  html`<div class="empty"><button type="button" class="first" @click=${add}>+ ${kind} track</button></div>`

/** Preserve the draft during meter and transport updates. Commit on blur or Enter. */
export class MixerChannelName extends LitElement {
  static override properties = {
    kind: {}, channel: { type: Number }, value: {}, placeholder: {}, fallback: { reflect: true },
    label: {},
  }
  declare kind: string
  declare channel: number
  /** What the name belongs to, when that is not a numbered channel. */
  declare label?: string | undefined
  declare value: string
  declare placeholder?: string
  /** The name to show while `value` is empty. It is never sent as a rename.
   * With one, the field reads as a label until it is edited. */
  declare fallback?: string | undefined
  /** Kept through an edit, so a default that changes cannot replace the draft. */
  private editing: string | undefined
  private get shown() { return this.value || this.fallback || '' }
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
    :host([fallback]) input:not(:hover, :focus) { background: transparent; border-color: transparent; }
    :host([fallback]) input:not(:focus) { cursor: pointer; }
    input:hover { border-color: var(--lit, #7ce6cd); }
    input:focus-visible { outline: 2px solid var(--accent, #ffd791); outline-offset: 1px; }
  `
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector('input')?.focus(options)
  }
  private start(event: Event) {
    if (!this.fallback) return
    this.editing = this.shown
    ;(event.currentTarget as HTMLInputElement).select()
  }
  private commit(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const name = input.value.replace(/[\r\n\t]/g, ' ').trim()
    const kept = name === this.editing
    this.editing = undefined
    input.value = name || (this.value ? '' : this.shown)
    this.requestUpdate()
    if (name !== this.value && !kept)
      emit<ChannelRename>(this, 'channel-name-change', { channel: this.channel, name })
  }
  private key(event: KeyboardEvent) {
    event.stopPropagation()
    if (event.key !== 'Escape' && event.key !== 'Enter') return
    event.preventDefault()
    const input = event.currentTarget as HTMLInputElement
    if (event.key === 'Escape') input.value = this.editing = this.shown
    input.blur()
  }
  protected override render() {
    const label = this.label ?? this.kind + ' channel ' + this.channel
    return html`<input part="field" type="text" maxlength="32" spellcheck="false"
      aria-label=${label + ' name'} placeholder=${this.placeholder ?? 'Name'}
      title=${this.fallback ? this.shown + ' · Rename' : this.value || 'Rename ' + label} .value=${this.editing ?? this.shown}
      @focus=${this.start}
      @blur=${this.commit} @keydown=${focusedKey(this.key)}>`
  }
}
customElements.define('mixer-channel-name', MixerChannelName)

/** Where the sends to one return start: before the level, pan and mute of a channel,
 * or behind them. An older song can still start them behind pan alone. */
export class MixerSendMode extends LitElement {
  static override properties = { label: {}, mode: {} }
  declare label: string
  declare mode: SendMode
  static override styles = css`
    :host { display: grid; gap: 2px; min-width: 0; font: 600 10px/1.2 system-ui, sans-serif; }
    button {
      width: 100%;
      min-height: 26px;
      padding: 0 3px;
      color: var(--route-ink, inherit);
      font: 600 11px/1.2 system-ui, sans-serif;
      background: var(--route-field, #222522);
      border: 1px solid var(--route-line, #121b21);
      border-radius: 3px;
      cursor: pointer;
    }
    button[aria-pressed=true] { color: #10191d; background: #ffc781; }
    button:hover { border-color: #91ebd7; }
    button:focus-visible { outline: 2px solid #ffd791; }
    @media (pointer: coarse) { button { min-height: 32px; } }
  `
  protected override render() {
    const pre = this.mode === 'pre'
    return html`Sends ${toggleButton({
      text: pre ? 'Pre' : this.mode === 'post' ? 'Post' : 'Post Pan',
      label: this.label + ' Pre', pressed: pre,
      hint: pre ? 'Before pan, level and mute' : this.mode === 'post' ? 'After pan, level and mute' : 'After pan and mute, before level',
    }, () => emit<SendMode>(this, 'send-mode-change', pre ? 'post' : 'pre'))}`
  }
}
customElements.define('mixer-send-mode', MixerSendMode)
