import { LitElement, css, html, svg } from 'lit'
import { inks, iconPixels, iconSvg } from '@sorcerersimulator/sdk/pixels'

export class RelicIcon extends LitElement {
  static override properties = { kind: {}, pixels: {} }
  declare kind: string
  declare pixels: string | undefined
  static override styles =
    css`:host{display:inline-block;width:var(--icon-size,30px);height:var(--icon-size,30px);flex:none}svg{width:100%;height:100%;filter:drop-shadow(1px 2px 0 #0009)}`
  protected override render() {
    const image = iconPixels(this.kind, this.pixels)
    return html`<svg viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true">${[...image].map((k, i) => (k === '.' ? null : svg`<rect x=${i % 14} y=${Math.floor(i / 14)} width="1" height="1" fill=${inks[k]}/>`))}</svg>`
  }
}

const colorNames: Record<string, string> = {
  k: 'Ink',
  b: 'Slate',
  s: 'Steel',
  w: 'Ivory',
  g: 'Gold',
  a: 'Copper',
  d: 'Burgundy',
  r: 'Scarlet',
  t: 'Mint',
  l: 'Ice',
  p: 'Violet',
  c: 'Cobalt',
  '.': 'Erase',
}

/** A controlled editor. Each stroke commits one event. Undefined restores the default icon. */
export class IconPainter extends LitElement {
  static override properties = { kind: {}, pixels: {}, ink: { state: true }, draft: { state: true } }
  declare kind: string
  declare pixels: string | undefined
  declare ink: string
  declare draft: string | undefined
  private pointer: number | undefined
  private last = -1
  constructor() {
    super()
    this.ink = 'g'
  }
  static override styles = css`
    :host{display:grid;gap:10px;color:inherit;--icon-size:42px;font:inherit;min-width:0}
    button,a{cursor:pointer;font:inherit;font-size:13px;background:linear-gradient(#5e4028,#201309);box-shadow:inset 0 0 0 2px #0004,0 2px 3px #070202;border:1px solid #ae834c;color:#ffe3b3;padding:7px 8px;text-decoration:none;text-align:center}
    button:hover,a:hover,button:focus-visible,button[aria-pressed=true]{outline:2px solid #ffdf8b;z-index:1}
    .paper{box-shadow:0 0 0 1px #e9c282,0 0 0 4px #382410,0 1px 6px 3px #020103;margin-block:5px;display:grid;grid-template-columns:repeat(14,1fr);width:min(100%,294px);aspect-ratio:1;justify-self:center;touch-action:none;user-select:none;background:repeating-conic-gradient(#242e40 0 25%,#364460 0 50%) 0 0/14.285714% 14.285714%}
    .paper button{padding:0;border:0;box-shadow:inset 0 0 0 .5px #050c1e66;cursor:crosshair}
    .palette{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
    .palette button{border-radius:4px;min-height:34px;padding:1px}
    .palette button:last-child{grid-column:span 2}
    footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px}
  `
  private commit(pixels?: string) {
    this.dispatchEvent(
      new CustomEvent('pixels-change', { detail: { pixels }, bubbles: true, composed: true }),
    )
  }
  private stroke(e: PointerEvent) {
    if (this.pointer !== e.pointerId) return
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const x = Math.floor((14 * (e.clientX - rect.left)) / rect.width),
      y = Math.floor((14 * (e.clientY - rect.top)) / rect.height)
    if (x < 0 || x >= 14 || y < 0 || y >= 14) {
      this.last = -1
      return
    }
    const next = y * 14 + x
    if (next === this.last) return
    const image = [...(this.draft ?? iconPixels(this.kind, this.pixels))]
    const start = this.last < 0 ? next : this.last,
      dx = (start % 14) - x,
      dy = Math.floor(start / 14) - y
    const steps = Math.max(1, Math.abs(dx), Math.abs(dy))
    for (let t = 0; t <= steps; t++)
      image[Math.round(y + (t * dy) / steps) * 14 + Math.round(x + (t * dx) / steps)] = this.ink
    this.draft = image.join('')
    this.last = next
  }
  private finish(e: PointerEvent) {
    if (this.pointer !== e.pointerId) return
    if (e.type === 'pointerup' && this.draft) this.commit(this.draft)
    this.pointer = undefined
    this.draft = undefined
    this.last = -1
  }
  protected override render() {
    const image = this.draft ?? iconPixels(this.kind, this.pixels)
    return html`<div class="palette">${Object.entries(colorNames).map(
      ([k, name]) =>
        html`<button aria-label=${name} title=${name} aria-pressed=${this.ink === k} style=${'background:' + (inks[k] ?? '#0f1623')} @click=${() => {
          this.ink = k
        }}>${k === '.' ? 'Erase' : ''}</button>`,
    )}</div>
      <div class="paper" @pointerdown=${(e: PointerEvent) => {
        if (e.button !== 0 || this.pointer !== undefined) return
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        this.pointer = e.pointerId
        this.stroke(e)
      }} @pointermove=${this.stroke} @pointerup=${this.finish} @pointercancel=${this.finish} @lostpointercapture=${this.finish}>
      ${[...image].map(
        (k, i) =>
          html`<button aria-label=${'Column ' + ((i % 14) + 1) + ', row ' + (Math.floor(i / 14) + 1) + ', ' + (colorNames[k] ?? '')} style=${'background:' + (inks[k] ?? 'transparent')} @click=${(
            e: MouseEvent,
          ) => {
            if (e.detail === 0) this.commit(image.slice(0, i) + this.ink + image.slice(i + 1))
          }}></button>`,
      )}</div>
      <footer><relic-icon .pixels=${image}></relic-icon>
      <button @click=${() => this.commit('.'.repeat(196))}>Clear</button>
      <button @click=${() => this.commit()}>Restore</button>
      <a download="relic.svg" href=${'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(iconSvg(this.kind, image))}>Save SVG</a></footer>`
  }
}

export function defineIcons() {
  if (!customElements.get('relic-icon')) customElements.define('relic-icon', RelicIcon)
  if (!customElements.get('icon-painter')) customElements.define('icon-painter', IconPainter)
}
