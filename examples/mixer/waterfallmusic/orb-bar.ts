import { css, html, LitElement, nothing } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import type { SoftKey } from '@waterfallmusic/sdk/soft-key'
import '@waterfallmusic/sdk/soft-key'
import '@waterfallmusic/sdk/still-glass'

/** Layout only: a flat sheet of water at the foot of the desk. A round button
 * stands free at the left, a long slider runs over a row of controls. What
 * does not fit moves into a panel, as the same elements.
 * @slot orb The round button. The bar gives it its size in --orb-size.
 * @slot slider The long slider.
 * @slot keys, clock, pace, feel, level, level-icon, level-number The row. `feel` moves into the panel below 860 px.
 * @slot tuning, output Rarely touched. They move into the panel below 1100 px.
 * @slot more-icon The icon of the key that opens the panel.
 * @cssprop --bar-tint, --bar-edge The colour of the water and of the line along its top.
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
  declare private room: 'wide' | 'medium' | 'small' | 'phone'
  private readonly panel = createRef<HTMLElement>()
  private readonly key = createRef<SoftKey>()
  private readonly size = new ResizeObserver(() => {
    const width = this.clientWidth
    this.room = width < 500 ? 'phone' : width < 860 ? 'small' : width < 1100 ? 'medium' : 'wide'
    this.place()
  })
  /** The panel lies on top of the page, so it has to be told where the bar is. */
  private readonly place = () => {
    const panel = this.panel.value
    if (!panel) return
    const { top, right } = this.getBoundingClientRect()
    panel.style.inset = `auto ${innerWidth - right + 10}px ${innerHeight - top + 8}px auto`
  }

  constructor() {
    super()
    this.label = this.more = ''
    this.room = 'wide'
  }
  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
  }
  override disconnectedCallback() {
    this.size.disconnect()
    super.disconnectedCallback()
  }
  protected override updated() {
    if (this.key.value) this.key.value.opens = this.panel.value
  }
  protected override render() {
    const { room } = this
    const rare = html`<div class="group"><slot name="tuning"></slot></div><slot name="output"></slot>`
    const feel = html`<slot name="feel"></slot>`
    const tight = room === 'phone' || room === 'small'
    return html`<section role="toolbar" class=${room} aria-label=${this.label}>
      <still-glass .picture=${this.picture}></still-glass>
      <slot name="orb"></slot>
      <slot name="slider"></slot>
      <div class="row">
        <div class="keys"><slot name="keys"></slot></div>
        <slot name="clock"></slot>
        <div class="push"></div>
        <div class="group"><slot name="pace"></slot>${tight ? nothing : feel}</div>
        <div class="level">${tight ? nothing : html`<slot name="level-icon"></slot>`}<slot name="level"></slot>${tight ? nothing : html`<slot name="level-number"></slot>`}</div>
        ${room === 'wide' ? rare : html`<soft-key ${ref(this.key)} .label=${this.more}><slot name="more-icon"></slot></soft-key>`}
      </div>
      ${room === 'wide' ? nothing : html`<div class="panel" popover ${ref(this.panel)} @beforetoggle=${this.place}>${tight ? feel : nothing}${rare}</div>`}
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
      gap: 28px;
    }
    .keys {
      display: flex;
      margin-right: -4px;
    }
    .push {
      flex: 1;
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
    ::slotted([slot='tuning']) {
      --number-size: 15px;
      --number-weight: 500;
      --number-ink: #cfe9e4;
    }
    .panel {
      position: fixed;
      margin: 0;
      padding: 18px 20px;
      border: 0;
      border-radius: 18px;
      color: inherit;
      background: #06292ef2;
      box-shadow:
        0 0 0 1px #cffcee4d,
        0 14px 40px #000a;
    }
    .panel:popover-open {
      display: flex;
      align-items: center;
      gap: 26px;
    }
    .medium .row {
      gap: 20px;
    }
    .medium .level {
      width: 210px;
    }
    .small {
      --start: 146px;
    }
    .small .row {
      gap: 16px;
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
      top: 41px;
      --slider-text: 11px;
    }
    .phone ::slotted([slot='clock']) {
      position: absolute;
      left: 116px;
      bottom: 102px;
      --clock-size: 25px;
    }
    .phone .row {
      left: 6px;
      right: 6px;
      bottom: 0;
      gap: 10px;
    }
    .phone .keys {
      margin: 0;
    }
    .phone .push {
      display: none;
    }
    .phone .level {
      flex: 1;
      width: auto;
    }
  `
}

if (!customElements.get('orb-bar')) customElements.define('orb-bar', OrbBar)
