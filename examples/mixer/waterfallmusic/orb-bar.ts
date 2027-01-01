import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { css, html, LitElement, nothing } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import type { SoftKey } from '@waterfallmusic/sdk/soft-key'
import '@waterfallmusic/sdk/soft-key'
import '@waterfallmusic/sdk/still-glass'

/** The least width of the bar for each arrangement, in pixels. Each one leaves
 * the fader of the level at least 80 of them beside the widest numbers,
 * and 64 on a phone of 320. */
const rooms = [
  ['wide', 1200],
  ['narrow', 940],
  ['small', 720],
  ['phone', 0],
] as const
type Room = (typeof rooms)[number][0]

/** Layout only: a flat sheet of water at the foot of the desk. A round button
 * stands free at the left, a long slider runs over a row of controls. What
 * does not fit moves into a panel, as the same elements.
 * The deck attribute puts the main key beside the other keys below the dial.
 * @slot orb The round button. The bar gives it its size in --orb-size.
 * @slot slider The long slider.
 * @slot keys, clock, pace, level The row. They stay in it at any width.
 * @slot feel, level-icon They leave the row below 940 px. `feel` goes to the panel.
 * @slot output It moves into the panel below 1200 px.
 * @slot timing Song length, meter and loop settings.
 * @slot tuning What is chosen once. Always in the panel, so that the row stays calm.
 * @slot more-icon The icon of the key that opens the panel.
 * @cssprop --bar-tint, --bar-edge The colour of the water and of the line along its top.
 * @cssprop --bar-radius, --bar-shadow The corners and shadow of a floating bar.
 * @cssprop --bar-font The typeface.
 * @cssprop --bar-foot How far the water runs on below the bar, as on a phone that keeps its lower edge free.
 */
export class OrbBar extends LitElement {
  static override properties = { label: {}, more: {}, picture: {}, room: { state: true } }
  declare label: string
  /** The name of the key that opens the panel. */
  declare more: string
  /** The address of the picture behind the page. */
  declare picture: string | undefined
  declare private room: Room
  private readonly panel = createRef<HTMLElement>()
  private readonly key = createRef<SoftKey>()
  /** The panel is on screen. */
  private open = false
  private readonly size = new ResizeObserver(() => {
    const width = this.clientWidth
    this.room = rooms.find(([, least]) => width >= least)![0]
    this.place()
  })
  /** A clock supplied by the host can open this panel too. */
  showSettings() {
    this.panel.value?.showPopover()
    this.querySelector<HTMLElement>('[slot="timing"] :is(select,music-dropdown)')?.focus({
      preventScroll: true,
    })
  }
  /** Close the panel, so that what is behind it can be read. */
  close() {
    this.panel.value?.hidePopover()
  }
  /** The panel lies on top of the page, so it has to be told where the bar is. */
  private readonly place = () => {
    const panel = this.panel.value
    if (!panel || !this.open) return
    const { top, right } = this.getBoundingClientRect()
    panel.style.inset = `auto ${innerWidth - right + 10}px ${innerHeight - top + 8}px auto`
    panel.style.maxHeight = `${top - 16}px`
  }
  private readonly toggled = (event: ToggleEvent) => {
    this.open = event.newState === 'open'
    this.place()
  }
  /** Escape closes the open panel. Without this the page would take the key for
   * itself and close the window in front instead. */
  private readonly keydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !this.open) return
    event.preventDefault()
    event.stopPropagation()
    this.panel.value!.hidePopover()
    // What had the focus may be out of sight now.
    this.key.value?.focus()
  }

  constructor() {
    super()
    this.label = this.more = ''
    this.room = 'wide'
  }
  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
    // A centred bar can move on resize without changing its width.
    window.addEventListener('resize', this.place)
  }
  override disconnectedCallback() {
    window.removeEventListener('resize', this.place)
    this.size.disconnect()
    super.disconnectedCallback()
  }
  protected override updated() {
    if (this.key.value) this.key.value.opens = this.panel.value
  }
  protected override render() {
    // How many arrangements are narrower than this one.
    const left = rooms.length - 1 - rooms.findIndex(([name]) => name === this.room)
    const feel = html`<slot name="feel"></slot>`
    const output = html`<slot name="output"></slot>`
    return html`<section role="toolbar" class=${this.room} aria-label=${this.label}
      @keydown=${inputDispatcher.focused(this.keydown)}>
      <still-glass part="cabinet" .picture=${this.picture}></still-glass>
      <slot name="orb"></slot>
      <slot name="slider"></slot>
      <div class="row">
        <div class="keys"><slot name="keys"></slot></div>
        <slot name="clock"></slot>
        <div class="group pace" part="pace"><slot name="pace"></slot>${left > 1 ? feel : nothing}</div>
        <div class="level" part="level">${left > 1 ? html`<slot name="level-icon"></slot>` : nothing}<slot name="level"></slot></div>
        <div class="keys">${left > 2 ? output : nothing}<soft-key exportparts="key" ${ref(this.key)} .label=${this.more}><slot name="more-icon"></slot></soft-key></div>
      </div>
      <div class="panel" part="panel" popover tabindex="-1" ${ref(this.panel)} @beforetoggle=${this.toggled}>
        <slot name="timing"></slot>
        <div class="group">${left > 1 ? nothing : feel}<slot name="tuning"></slot></div>
        ${left > 2 ? nothing : output}
      </div>
    </section>`
  }
  static override styles = css`
    :host {
      display: block;
      --number-flow: column;
      --number-caption-size: 13px;
      font-family: var(--bar-font, Inter, 'Segoe UI', Arial, sans-serif);
    }
    section {
      --ball: 88px;
      --height: 108px;
      --start: 162px;
      position: relative;
      height: var(--height);
    }
    still-glass {
      position: absolute;
      inset: 0 0 calc(-1 * var(--bar-foot, 0px));
      border-top: 1px solid var(--bar-edge, #dcfff42e);
      border-radius: var(--bar-radius, 0);
      box-shadow: var(--bar-shadow, none);
      --glass-tint: var(--bar-tint, linear-gradient(#0a3b40d1, #04272ce6));
    }
    ::slotted([slot='orb']) {
      --orb-size: var(--ball);
      position: absolute;
      left: 26px;
      top: calc((var(--height) - var(--ball)) / 2);
    }
    ::slotted([slot='slider']) {
      position: absolute;
      left: var(--start);
      right: 24px;
      top: 9px;
    }
    .row {
      position: absolute;
      left: calc(var(--start) - 3px);
      right: 22px;
      bottom: 2px;
      height: 44px;
      display: flex;
      align-items: center;
      gap: 24px;
    }
    .keys {
      display: flex;
      margin-right: -4px;
    }
    .pace {
      margin-left: auto;
    }
    .group {
      display: flex;
      align-items: baseline;
      gap: 24px;
    }
    .level {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 236px;
    }
    ::slotted([slot='level']) {
      flex: 1;
    }
    ::slotted([slot='level-icon']) {
      flex: none;
      color: #a5cbc6;
    }
    @media (forced-colors: active) {
      ::slotted([slot='level-icon']) {
        color: CanvasText;
      }
      .panel {
        outline: 1px solid;
        outline-offset: -1px;
      }
    }
    ::slotted([slot='tuning']) {
      --number-size: 15px;
      --number-weight: 500;
      --number-ink: #cfe9e4;
    }
    .panel {
      position: fixed;
      box-sizing: border-box;
      max-width: calc(100vw - 44px);
      width: 360px;
      overflow: auto;
      margin: 0;
      padding: 18px 20px;
      border: 0;
      border-radius: 18px;
      outline: none;
      color: inherit;
      background: #06292e;
      box-shadow:
        0 0 0 1px #cffcee4d,
        0 4px 20px #0007;
    }
    .panel:popover-open {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 14px;
      justify-content: space-between;
    }
    .narrow .row {
      gap: 12px;
    }
    .narrow .group {
      gap: 16px;
    }
    .narrow .level {
      width: 210px;
    }
    .small {
      --start: 146px;
    }
    .small .row {
      gap: 8px;
      --clock-size: 25px;
      --clock-gap: 5px;
      right: 12px;
    }
    .small .group {
      gap: 18px;
    }
    .small .level {
      width: 130px;
    }
    .phone {
      --ball: 72px;
      --number-flow: row;
      --number-caption-size: 12px;
      --height: 140px;
      --start: 112px;
    }
    .phone ::slotted([slot='orb']) {
      left: 12px;
      top: 13px;
    }
    .phone ::slotted([slot='slider']) {
      right: 8px;
      /* The clock, slider and keys take 44, 52 and 44 px respectively. */
      top: 44px;
      --slider-hit-top: 0px;
      --slider-text: 11px;
    }
    .phone ::slotted([slot='clock']) {
      position: absolute;
      left: 110px;
      bottom: 96px;
      --clock-gap: 6px;
      --clock-size: 25px;
    }
    .phone .row {
      left: 6px;
      right: 6px;
      bottom: 0;
      gap: 6px;
    }
    .phone .keys,
    .phone .pace {
      margin: 0;
    }
    .phone .panel .group {
      justify-content: space-between;
      gap: 10px;
      width: 100%;
    }
    .phone .level {
      flex: 1;
      width: auto;
    }

    /* One bank of keys under the full-width dial. On a phone the main
       key moves beside the dial and clock, leaving room for the volume. */
    :host([deck]) section {
      --side: 12px;
      --ball: 68px;
      --start: calc(var(--side) + var(--ball) + 7px);
      --number-flow: row;
      --number-caption-size: 12px;
    }
    :host([deck]) ::slotted([slot='orb']) {
      left: var(--side);
      top: auto;
      bottom: 7px;
      height: 44px;
    }
    :host([deck]) ::slotted([slot='slider']) {
      left: var(--side);
      right: var(--side);
      top: 7px;
      --slider-hit-top: 0px;
    }
    :host([deck]) .row {
      left: var(--start);
      right: var(--side);
      bottom: 7px;
      gap: 14px;
    }
    :host([deck]) .keys {
      gap: 2px;
      margin: 0;
    }
    :host([deck]) .pace {
      gap: 16px;
      margin: 0;
    }
    :host([deck]) .level {
      flex: 1;
      min-width: 0;
    }
    :host([deck]) .phone {
      --side: 8px;
      --ball: 60px;
    }
    :host([deck]) .phone ::slotted([slot='orb']) {
      top: 7px;
      bottom: auto;
      height: 78px;
    }
    :host([deck]) .phone ::slotted([slot='slider']) {
      left: var(--start);
      top: 47px;
    }
    :host([deck]) .phone ::slotted([slot='clock']) {
      left: calc(var(--start) - var(--side));
      right: 0;
      bottom: 88px;
      justify-content: space-around;
    }
    :host([deck]) .phone .row {
      left: var(--side);
      gap: 4px;
      bottom: 5px;
    }
    :host([deck]) .phone .keys {
      gap: 1px;
    }
  `
}

if (!customElements.get('orb-bar')) customElements.define('orb-bar', OrbBar)
