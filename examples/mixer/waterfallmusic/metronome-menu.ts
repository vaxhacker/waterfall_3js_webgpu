// The metronome's switch and the small menu beside it.

import { ClockPanel } from '@waterfallmusic/sdk/clock-display'
import {
  countIns,
  divisions,
  fitsBar,
  heardRhythm,
  type MetronomeSettings,
  metronomeSounds,
} from '@waterfallmusic/sdk/metronome'
import { fieldStyles } from '@waterfallmusic/sdk/transport-fields'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { css, html } from 'lit'

/** The room between the menu and the window's edge, or its key. In pixels. */
const gap = 6
const bars = (n: number) => (n ? n + (n === 1 ? ' bar' : ' bars') : 'None')

/** @csspart key The switch and the key that opens the menu.
 * @csspart menu */
export class MusicMetronome extends ClockPanel {
  private listening: AbortController | undefined
  protected paint() {}
  override connectedCallback() {
    super.connectedCallback()
    this.listening = new AbortController()
    this.follow()
  }
  override disconnectedCallback() {
    this.listening?.abort()
    this.listening = undefined
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: Map<PropertyKey, unknown>) {
    if (!changes.has('transport') || !this.listening) return
    this.listening.abort()
    this.listening = new AbortController()
    this.follow()
  }
  private follow() {
    this.transport?.metronome.addEventListener('change', () => this.requestUpdate(), {
      signal: this.listening!.signal,
    })
  }
  private get menu() {
    return this.renderRoot.querySelector<HTMLElement>('#menu')!
  }
  /** Above its key, because the bar lies at the lower edge of the desk. */
  private place() {
    const { menu } = this
    const key = this.getBoundingClientRect()
    const above = key.top - gap - menu.offsetHeight
    menu.style.top =
      (above >= gap ? above : Math.min(key.bottom + gap, innerHeight - gap - menu.offsetHeight)) + 'px'
    menu.style.left =
      Math.max(gap, Math.min(key.right - menu.offsetWidth, innerWidth - gap - menu.offsetWidth)) + 'px'
  }
  private readonly key = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !this.menu.matches(':popover-open')) return
    // The same key would close the window in front.
    event.preventDefault()
    event.stopPropagation()
    this.menu.hidePopover()
    this.renderRoot.querySelector<HTMLElement>('.open')!.focus()
  }
  private pick<T extends string | number>(
    name: keyof MetronomeSettings,
    label: string,
    options: readonly { value: T; text: string; disabled?: boolean }[],
    chosen: T,
  ) {
    return html`<label>${label}<select .value=${String(chosen)} @change=${(e: Event) => {
      const { value } = options[(e.currentTarget as HTMLSelectElement).selectedIndex]!
      this.transport.metronome.set({ [name]: value })
    }}>${options.map(
      ({ value, text, disabled }) =>
        html`<option value=${value} ?disabled=${disabled} ?selected=${value === chosen}>${text}</option>`,
    )}</select></label>`
  }

  protected override render() {
    const { metronome, project } = this.transport
    const { length, signature } = project.sequence
    const measure = { length, unit: signature.unit }
    const { on, countIn, rhythm, sound, onlyRecording } = metronome.describe()
    return html`<button type="button" part="key" aria-label="Metronome" aria-pressed=${on} title="Metronome"
        @click=${() => metronome.set({ on: !on })}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 4h7L19 20H5ZM12 16l6-10M6 16h12"/></svg>
      </button><button type="button" part="key" class="open" aria-label="Metronome settings" aria-haspopup="dialog" popovertarget="menu"
        title="Count-in, rhythm and sound" @keydown=${focusedKey(this.key)}>
        <svg viewBox="0 0 10 6" aria-hidden="true"><path d="m1 5 4-4 4 4"/></svg>
      </button>
      <div id="menu" part="menu" popover="auto" role="dialog" aria-label="Metronome" @keydown=${focusedKey(this.key)}
        @toggle=${(e: ToggleEvent) => e.newState === 'open' && this.place()}>
        ${this.pick(
          'countIn',
          'Count-in',
          countIns.map(value => ({ value, text: bars(value) })),
          countIn,
        )}
        ${this.pick(
          'rhythm',
          'Rhythm',
          [
            { value: 'auto', text: 'Auto' },
            ...divisions.map(value => ({ value, text: value, disabled: !fitsBar(value, measure) })),
          ],
          // A choice that this bar has no room for waits for one that has.
          heardRhythm(rhythm, measure),
        )}
        ${this.pick(
          'sound',
          'Sound',
          metronomeSounds.map(value => ({ value, text: value })),
          sound,
        )}
        <label class="check"><input type="checkbox" .checked=${onlyRecording} @change=${(e: Event) =>
          metronome.set({
            onlyRecording: (e.currentTarget as HTMLInputElement).checked,
          })}>Only while recording</label>
      </div>`
  }
  static override styles = [
    fieldStyles,
    css`
      :host { gap: 0; }
      svg { display: block; width: 18px; margin: auto; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linejoin: round; }
      .open { min-width: 24px; padding-inline: 4px; }
      .open svg { width: 9px; }
      #menu {
        position: fixed;
        inset: auto;
        box-sizing: border-box;
        width: 230px;
        max-width: calc(100dvw - 12px);
        margin: 0;
        padding: 10px;
        color: var(--field-ink, #dbf2ef);
        background: #152329;
        border: 1px solid #50636d;
        border-radius: 6px;
        box-shadow: 0 6px 22px #0009;
      }
      #menu:popover-open { display: grid; gap: 6px; }
      label { display: grid; grid-template-columns: 1fr 120px; align-items: center; min-height: 32px; }
      .check { display: flex; gap: 8px; }
      input[type='checkbox'] { width: 18px; height: 18px; accent-color: #92ebc4; }
      @media (pointer: coarse) { .open { min-width: 32px; } }
    `,
  ]
}
if (!customElements.get('music-metronome')) customElements.define('music-metronome', MusicMetronome)
declare global {
  interface HTMLElementTagNameMap {
    'music-metronome': MusicMetronome
  }
}
