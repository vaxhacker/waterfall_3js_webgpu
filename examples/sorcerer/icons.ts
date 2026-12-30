import { LitElement, css, html, svg } from 'lit'
import { fittings } from '@sorcerersimulator/sdk/finish'
import { defineInstruments, selector } from '@sorcerersimulator/sdk/instruments'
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

const brushes = ['Point', 'Cross', 'Fill', 'Sample'] as const
type Brush = (typeof brushes)[number]
const hints: Record<Brush, string> = {
  Point: 'Arrows move · Space paints',
  Cross: 'Paint a five-pixel cross',
  Fill: 'Fill a connected area',
  Sample: 'Pick ink from a pixel',
}

function neighbors(i: number) {
  const adjacent: number[] = []
  if (i % 14) adjacent.push(i - 1)
  if (i % 14 < 13) adjacent.push(i + 1)
  if (i >= 14) adjacent.push(i - 14)
  if (i + 14 < 196) adjacent.push(i + 14)
  return adjacent
}

function paint(image: string, ink: string, brush: Exclude<Brush, 'Sample'>, end: number, start = end) {
  const cells = [...image]
  if (brush === 'Fill') {
    const old = image[end]!
    if (old === ink) return image
    const stack = [end]
    while (stack.length) {
      const i = stack.pop()!
      if (cells[i] !== old) continue
      cells[i] = ink
      stack.push(...neighbors(i))
    }
  } else {
    const x = end % 14,
      y = Math.floor(end / 14)
    const dx = (start % 14) - x,
      dy = Math.floor(start / 14) - y
    const steps = Math.max(Math.abs(dx), Math.abs(dy))
    for (let t = 0; t <= steps; t++) {
      const f = steps ? t / steps : 0
      const col = Math.round(x + dx * f),
        row = Math.round(y + dy * f)
      const i = row * 14 + col
      cells[i] = ink
      if (brush === 'Cross') for (const neighbor of neighbors(i)) cells[neighbor] = ink
    }
  }
  return cells.join('')
}

/** A controlled editor. One change per stroke or transform. Undefined restores the default icon. */
export class IconPainter extends LitElement {
  static override properties = {
    kind: {},
    pixels: {},
    ink: { state: true },
    draft: { state: true },
    brush: { state: true },
    cursor: { state: true },
  }
  declare kind: string
  declare pixels: string | undefined
  declare ink: string
  declare draft: string | undefined
  declare private brush: Brush
  declare private cursor: number
  private pointer: number | undefined
  private last = -1
  constructor() {
    super()
    this.ink = 'g'
    this.brush = 'Point'
    this.cursor = 0
  }
  static override styles = css`
    ${fittings}
    :host{display:grid;grid-template-columns:minmax(0,1fr);gap:9px;min-width:0;container-type:inline-size;color:#ffedc4;font:14px/1.25 Georgia,serif}
    *{box-sizing:border-box}
    header{display:grid;align-items:center;grid-template-columns:minmax(0,1fr) 68px;gap:10px;padding:4px 10px 4px 5px;
      background:var(--grain,none),linear-gradient(105deg,#17120f,#352723 55%,#140f0e);
      border:1px solid #a77e45;border-radius:5px;box-shadow:inset 0 0 0 3px #09060199,0 2px 4px #0c0606}
    .preview{display:grid;place-items:center;width:68px;aspect-ratio:1;--icon-size:42px;border-radius:50%;
      background:conic-gradient(from 22deg,#996331,#f1d396,#563719,#db9d50,#553718,#f7de98,#996331);
      box-shadow:0 2px 5px #000,inset 0 0 0 2px #291409}
    relic-icon{display:grid;place-items:center;padding:6px;box-sizing:content-box;
      border-radius:50%;box-shadow:inset 0 3px 7px #050309,0 0 0 2px #301804,0 0 0 3px #e6b065;
      background:radial-gradient(ellipse at 40% 20%,var(--enamel,#6b4086),#120e13)}
    .palette{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}
    .palette .swatch{display:grid;place-items:center;border:1px solid #bb945b;border-radius:8px;padding:0;min-height:34px;cursor:pointer;
      color:#ffe7bc;font:14px Georgia,serif;background:linear-gradient(165deg,#fff4,transparent 43%,#0003),var(--ink);
      box-shadow:inset 0 0 0 2px #19100d,inset 0 0 0 3px #ffeac540,0 2px 3px #090402}
    .palette button:last-child{grid-column:span 2}
    .palette button:hover,.palette button[aria-pressed=true]{border-color:#ffeca8;outline:1px solid #ffdb87}
    .palette button[aria-pressed=true]::before{content:'';height:8px;width:8px;background:#fff5c4;transform:rotate(45deg);box-shadow:0 0 0 2px #140c0c}
    .palette button:last-child[aria-pressed=true]{display:flex;gap:6px;justify-content:center}
    .palette button:focus-visible{outline:2px solid var(--jewel,#fff)}
    .readout{display:flex;justify-content:space-between;gap:6px;color:#f1ddbe;font:13px/1.3 system-ui}
    .readout b{color:var(--jewel,#ffe1a6)}
    .paper{box-shadow:0 0 0 1px #160f0a,0 0 0 2px #e9c282,0 0 0 5px #412716,0 0 0 6px #976935,0 4px 9px 5px #02010399;
      margin-block:5px;display:grid;grid-template:repeat(14,1fr)/repeat(14,1fr);width:min(100% - 14px,294px);aspect-ratio:1;
      justify-self:center;touch-action:none;user-select:none;background:repeating-conic-gradient(#242e40 0 25%,#364460 0 50%) 0 0/14.285714% 14.285714%}
    .paper button{min-width:0;min-height:0;padding:0;border:0;box-shadow:inset 0 0 0 .5px #050c1e66;cursor:crosshair}
    .paper button:hover,.paper button:focus-visible{box-shadow:inset 0 0 0 1px #111;outline:2px solid #fff4b2;outline-offset:0;z-index:1}
    footer{display:grid;grid-template-columns:1fr 1fr .85fr 1fr 1.2fr;gap:4px}
    footer button:not(.swatch),footer a.cast-key{display:grid;align-content:center;justify-items:center;gap:3px;padding:6px 1px;text-decoration:none;font-size:14px}
    footer svg{width:18px;height:18px;stroke:#ffcf79;stroke-width:1.6;fill:none;stroke-linejoin:round;stroke-linecap:round}
    @container(max-width:290px){
      header{grid-template-columns:minmax(0,1fr) 60px;padding-right:6px;gap:5px}
      .preview{width:60px}
      relic-icon{padding:2px}
      footer button:not(.swatch),footer a.cast-key{font-size:13px}
    }
    @media(forced-colors:active){.swatch{forced-color-adjust:none}.paper button:focus-visible{outline-color:Highlight}}
  `
  private commit(pixels?: string) {
    if (this.pointer !== undefined) return
    if (pixels === undefined ? this.pixels === undefined : pixels === iconPixels(this.kind, this.pixels))
      return
    this.dispatchEvent(
      new CustomEvent('pixels-change', { detail: { pixels }, bubbles: true, composed: true }),
    )
  }
  private cancel() {
    this.pointer = undefined
    this.draft = undefined
    this.last = -1
  }
  override disconnectedCallback() {
    this.cancel()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    if (changed.has('kind') || changed.has('pixels') || changed.has('ink') || changed.has('brush'))
      this.cancel()
  }
  private stroke(e: PointerEvent) {
    if (this.pointer !== e.pointerId) return
    if (e.type !== 'pointerdown' && (this.brush === 'Fill' || this.brush === 'Sample')) return
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const x = Math.floor((14 * (e.clientX - rect.left)) / rect.width),
      y = Math.floor((14 * (e.clientY - rect.top)) / rect.height)
    if (x < 0 || x >= 14 || y < 0 || y >= 14) {
      this.last = -1
      return
    }
    const next = y * 14 + x
    if (next === this.last) return
    if (this.brush !== 'Sample')
      this.draft = paint(
        this.draft ?? iconPixels(this.kind, this.pixels),
        this.ink,
        this.brush,
        next,
        this.last < 0 ? next : this.last,
      )
    this.last = next
  }
  private finish(e: PointerEvent) {
    if (this.pointer !== e.pointerId) return
    if (e.type === 'pointerup') this.stroke(e)
    const { draft, last } = this
    this.cancel()
    if (e.type !== 'pointerup') return
    if (draft) this.commit(draft)
    else if (this.brush === 'Sample' && last >= 0) this.sample(last)
  }
  private sample(i: number) {
    this.ink = iconPixels(this.kind, this.pixels)[i]!
    this.brush = 'Point'
  }
  private keyboard(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const i = Number((e.target as HTMLButtonElement).value)
    const row = i - (i % 14)
    const keys: Record<string, number> = {
      ArrowRight: Math.min(row + 13, i + 1),
      ArrowLeft: Math.max(row, i - 1),
      ArrowDown: i + 14 < 196 ? i + 14 : i,
      ArrowUp: i >= 14 ? i - 14 : i,
      Home: row,
      End: row + 13,
    }
    if (!Object.hasOwn(keys, e.key)) return
    e.preventDefault()
    const cell = (e.currentTarget as HTMLElement).children[keys[e.key]!] as HTMLButtonElement
    cell.focus()
  }
  private transform(action: 'spin' | 'reflect') {
    const image = iconPixels(this.kind, this.pixels)
    // Read from the source so a quarter turn or reflection commits exactly once.
    const result = [...image].map((_, i) => {
      const x = i % 14,
        y = Math.floor(i / 14)
      return image[action === 'spin' ? (13 - x) * 14 + y : y * 14 + 13 - x]
    })
    this.commit(result.join(''))
  }
  protected override render() {
    const image = this.draft ?? iconPixels(this.kind, this.pixels)
    const glyph = (d: string) => html`<svg viewBox="0 0 20 20" aria-hidden="true"><path d=${d}/></svg>`
    return html`<header>
      ${selector('Brush', brushes, brushes.indexOf(this.brush), n => {
        this.brush = brushes[n]!
      })}
      <div class="preview" role="img" aria-label="Live icon preview" title="Live icon preview">
        <relic-icon .pixels=${image}></relic-icon>
      </div>
    </header>
    <div class="palette" role="group" aria-label="Ink palette">${Object.entries(colorNames).map(
      ([k, name]) =>
        html`<button class="swatch" aria-label=${name} title=${k === '.' ? 'Erase to transparency' : name} aria-pressed=${this.ink === k}
        style=${'--ink:' + (inks[k] ?? '#161123')} @click=${() => {
          this.ink = k
          if (this.brush === 'Sample') this.brush = 'Point'
        }}>${k === '.' ? 'Erase' : ''}</button>`,
    )}</div>
    <div class="readout" role="status"><b>${colorNames[this.ink]}</b><span>${hints[this.brush]}</span></div>
    <div class="paper" role="group" aria-label="Icon pixels. Use arrow keys to move and Space to apply the brush."
      @focusin=${(e: FocusEvent) => {
        this.cursor = Number((e.target as HTMLButtonElement).value)
      }}
      @keydown=${this.keyboard}
      @pointerdown=${(e: PointerEvent) => {
        if (!e.isPrimary || e.button !== 0 || this.pointer !== undefined) return
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        this.pointer = e.pointerId
        this.stroke(e)
      }} @pointermove=${this.stroke} @pointerup=${this.finish} @pointercancel=${this.finish} @lostpointercapture=${this.finish}>
      ${[...image].map((k, i) => {
        const label =
          'Column ' +
          ((i % 14) + 1) +
          ', row ' +
          (Math.floor(i / 14) + 1) +
          ', ' +
          (k === '.' ? 'Transparent' : colorNames[k])
        return html`<button class="swatch" value=${i} tabindex=${this.cursor === i ? 0 : -1}
          title=${label} aria-label=${label} style=${'background:' + (inks[k] ?? 'transparent')}
          @click=${(e: MouseEvent) => {
            if (e.detail || this.pointer !== undefined) return
            if (this.brush === 'Sample') this.sample(i)
            else this.commit(paint(image, this.ink, this.brush, i))
          }}></button>`
      })}</div>
      <footer>
        <button title="Reflect the icon from left to right" @click=${() => this.transform('reflect')}>
          ${glyph('M10 2v16M7 4 2 15h5ZM13 4l5 11h-5Z')}Reflect</button>
        <button title="Spin the icon 90° clockwise" @click=${() => this.transform('spin')}>
          ${glyph('M17 8a7.2 7.2 0 1 0 0 5M17 3v5h-5')}Spin</button>
        <button title="Erase every pixel" @click=${() => this.commit('.'.repeat(196))}>
          ${glyph('M2 12 12 2l6 6-9 9H7ZM6 8l6 6M9 17h9')}Clear</button>
        <button title="Restore the original icon" @click=${() => this.commit()}>
          ${glyph('M3 3v5h5M3 8a7.2 7.2 0 1 1 0 5M10 7v4l3 1')}Restore</button>
        <a class="cast-key" title="Download this icon as a transparent SVG" download="relic.svg"
          href=${'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(iconSvg(this.kind, image))}>
          ${glyph('M10 2v11M5 8l5 5 5-5M3 13v4h14v-4')}Save SVG</a>
      </footer>`
  }
}

export function defineIcons() {
  defineInstruments()
  if (!customElements.get('relic-icon')) customElements.define('relic-icon', RelicIcon)
  if (!customElements.get('icon-painter')) customElements.define('icon-painter', IconPainter)
}
