import { css, html, LitElement } from 'lit'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { toggleButton } from '@waterfallsim/sdk/controls/toggle'
import { emit } from '@waterfallsim/studio/ui/events'
import type { SendMode } from '@waterfallsim/studio/scene/mixer'

export type ChannelRename = { channel: number; name: string }

export type RemovalUndo = { label: string | undefined; problem?: string | undefined; run: () => void }

/** The host owns track identity, routing and lifecycle. Both mixers use the same controls.
 * Without `add` there is no room for another one, whatever the count says. */
export function trackControls(
  kind: 'audio' | 'MIDI' | 'return', count: number, capacity: number, selected: string | undefined,
  add: (() => void) | undefined, remove: () => void, undo?: RemovalUndo,
) {
  const one = kind === 'return' ? kind : kind + ' track'
  return html`<button type="button" aria-label=${'Add ' + one} title=${'Add ' + one}
      ?disabled=${!add || count >= capacity} @click=${add}>+</button>
    <span aria-live="polite" aria-label=${one + 's'}>${count}/${capacity}</span>
    <button type="button" aria-label=${'Remove ' + one}
      title=${selected ? 'Remove ' + selected : 'Select a ' + one + ' to remove'}
      ?disabled=${!selected} @click=${remove}>−</button>
    ${removalUndo(undo)}`
}

/** One button for the last thing removed, whatever kind it was. */
export function removalUndo(undo?: RemovalUndo) {
  return html`${undo?.label ? html`<button type="button" class="undo-remove" title=${'Bring back ' + undo.label + ' with its settings and connections'}
      @click=${undo.run}>Undo remove ${undo.label}</button>` : null}
    ${undo?.problem ? html`<span class="undo-problem" role="alert">${undo.problem}</span>` : null}`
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

export type MonitorMode = 'in' | 'auto' | 'off'

/** Input monitoring is controlled by the strip. Arm can sit here or beside Mute and Solo. */
export class MixerChannelMonitor extends LitElement {
  static override properties = {
    label: {}, mode: {}, disabled: { type: Boolean }, armed: { attribute: false },
  }
  declare label: string
  declare mode: MonitorMode
  declare disabled: boolean
  declare armed?: boolean
  static override styles = css`
    :host { display: block; min-width: 0; font: 600 var(--monitor-label, 10px)/1.2 system-ui, sans-serif; }
    .modes { display: flex; gap: 1px; margin-top: 2px; }
    button {
      flex: 1;
      min-width: 0;
      min-height: 24px;
      padding: 0;
      color: inherit;
      font: inherit;
      letter-spacing: -.02em;
      background: var(--monitor-background, linear-gradient(#455964, #2d3d45));
      border: 1px solid #121b21;
      border-radius: 3px;
      cursor: pointer;
    }
    button:nth-child(2) { flex: 1.7; }
    button[aria-pressed=true] { color: #10191d; background: #ffc781; }
    button:first-child[aria-pressed=true] { background: #7adbf6; }
    button:nth-child(4)[aria-pressed=true] { color: #10191d; background: #ff9989; }
    button:disabled { opacity: .65; cursor: default; }
    button:enabled:hover { border-color: #91ebd7; }
    button:focus-visible { outline: 2px solid #ffd791; z-index: 1; }
    /* Three fit a phone strip. Arm gets the next row. */
    @media (pointer: coarse) {
      .modes { display: grid; grid-template-columns: repeat(3, minmax(32px, 1fr)); gap: 0; margin-inline: -1px; }
      button { min-height: 32px; }
      button:nth-child(4) { grid-column: 1 / -1; }
    }
  `
  protected override render() {
    const button = (mode: MonitorMode, text: string, hint: string) => toggleButton({
      text, label: this.label + ' Monitor ' + text, pressed: this.mode === mode,
      disabled: this.disabled, hint: this.disabled ? 'Choose an input to enable monitoring' : hint,
    }, () => emit(this, 'monitor-change', mode))
    return html`<div role="group" aria-label=${this.label + ' Monitor'}>Monitor
      <div class="modes">
        ${button('in', 'In', 'Always monitor the input')}
        ${button('auto', 'Auto', 'Monitor when armed and the channel has no local playback')}
        ${button('off', 'Off', 'Ignore the input during playback')}
        ${this.armed === undefined ? null : channelArm(this.label, this.armed, armed => emit(this, 'arm-change', armed))}
      </div>
    </div>`
  }
}
customElements.define('mixer-channel-monitor', MixerChannelMonitor)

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

export function channelArm(label: string, armed: boolean, change: (armed: boolean) => void) {
  return toggleButton({
    text: '●', label: label + ' Arm', hint: 'Arm the input for Auto monitoring', pressed: armed,
  }, () => change(!armed))
}
