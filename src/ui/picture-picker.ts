import { css, html, LitElement, nothing } from 'lit'
import { emit } from './events'
import focus from './styles/focus.css'

export interface PictureChoice { name: string; image: string; hint?: string }

/** The caller supplies the picture as a CSS background so a whole set can
 * share one atlas. Both pickers are controlled by their parent. */
class PicturePicker extends LitElement {
  static override properties = { choices: { attribute: false }, current: {}, label: {} }
  declare choices: PictureChoice[]
  declare current: string
  declare label: string
  static override styles = [focus, css`
    :host { display: block; container-type: inline-size }
    div { display:grid; gap:8px; grid-template-columns:repeat(4,minmax(0,1fr)) }
    button { display:grid; gap:6px; font:600 12px/1.3 system-ui,sans-serif; background:#142e33;
      border-radius:7px; border:1px solid #3a5558; color:#d8e3da; padding:3px 3px 7px;
      align-content:start; cursor:pointer; overflow-wrap:anywhere }
    i { display:block; aspect-ratio:16/9; width:100%; border-radius:4px }
    button[aria-pressed=true] { background:var(--choice-accent,#8af3d2); color:#0a3033; border-color:transparent }
    button:hover { border-color:white; filter:brightness(1.12) }
    button:focus-visible { background:#ffe49a; color:#10292d; text-decoration:underline }
    @container (max-width:490px) { div {grid-template-columns:repeat(3,minmax(0,1fr))} }
    @container (max-width:356px) { div {grid-template-columns:repeat(2,minmax(0,1fr))} }
  `]
  protected override render() {
    return html`<div role="group" aria-label=${this.label}>${this.choices.map(({ name, image, hint }) => html`
      <button type="button" aria-pressed=${name === this.current} title=${hint ?? nothing}
        @click=${() => emit(this, 'picture-choice', name)}><i style=${`background:${image}`}></i>${name}</button>`)}</div>`
  }
}
customElements.define('picture-picker', PicturePicker)

/** One line of a composition. Selection opens the picker. Locks protect
 * against random changes, leaving a deliberate manual edit available. */
class PartSelector extends LitElement {
  static override properties = {
    label: {}, choice: { attribute: false }, active: { type: Boolean, reflect: true }, locked: { type: Boolean },
    automatic: { type: Boolean }, field: {}, hint: {},
  }
  declare label: string
  declare choice: PictureChoice
  declare active: boolean
  declare locked: boolean
  declare automatic: boolean
  declare field?: string
  declare hint: string
  static override styles = [focus, css`
    :host{display:flex;gap:2px;align-items:stretch;border:1px solid #365257;border-radius:7px;background:#142e33}
    :host([active]) {border-color:var(--choice-accent,#8af3d2);background:#204245}
    button {font:600 13px/1.25 system-ui,sans-serif;border:0;border-radius:6px;background:none;color:inherit;
      padding:5px;cursor:pointer;min-width:0}
    button:disabled {opacity:.35;cursor:default}
    button:enabled:hover {background:#ffffff12}
    .select {display:flex;flex:auto;text-align:left;align-items:center;gap:9px}
    small {display:block;font:600 10px/1.6 ui-monospace,monospace;letter-spacing:.09em;color:#a2c2be;text-transform:uppercase}
    em {font:inherit;color:#8af3d2}
    i {width:clamp(56px,28%,100px);aspect-ratio:16/9;display:block;flex:none;border-radius:4px}
    svg {display:block;width:18px;fill:none;stroke:currentColor;stroke-linejoin:round;stroke-linecap:round;stroke-width:1.6}
    .action {flex:none;width:32px;display:grid;place-items:center;color:#a4c2c0}
    .action[aria-pressed=true]{color:#ffcd7c}
    button:enabled:focus-visible {background:#ffe49a;color:#10292d;text-decoration:underline}
    button:focus-visible :is(small,em) {color:inherit}
  `]
  protected override render() {
    return html`<button type="button" class="select" aria-pressed=${this.active} data-setting=${this.field ?? nothing} aria-description=${this.hint}
      aria-label=${`Choose ${this.label} · ${this.choice.name}`} @click=${() => emit(this,'choose-part',null)}>
      <i style=${`background:${this.choice.image}`}></i>
      <span><small>${this.label} ${this.automatic ? html`<em>· Auto</em>` : nothing}</small>${this.choice.name}</span></button>
      <button type="button" class="action" aria-label=${`Lock ${this.label}`} title="Keep this choice when shuffling"
        aria-pressed=${this.locked} @click=${() => emit(this,'lock-part',null)}>
        <svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/>
        <path d=${this.locked ? 'M8 10V7a4 4 0 018 0v3M12 14v3' : 'M8 10V7a4 4 0 018 0M12 14v3'} /></svg></button>
      <button type="button" class="action" aria-label=${`Shuffle ${this.label}`} title="Choose another at random"
        ?disabled=${this.locked} @click=${() => emit(this,'roll-part',null)}>
        <svg viewBox="0 0 24 24"><g transform="rotate(12 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/>
        <path stroke-width="2.8" d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/></g></svg></button>`
  }
}
customElements.define('part-selector', PartSelector)
