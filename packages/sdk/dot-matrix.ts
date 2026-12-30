import { css, html, LitElement, nothing, type TemplateResult } from 'lit'
import { backdrop, type backgrounds, type DotShape, DotFrame } from '@waterfallsim/sdk/dot-matrix/frame'

export {
  dotShapes,
  type MatrixAppearance,
  type DotShape,
  backgrounds,
  skins,
  schemes,
  DotFrame,
} from '@waterfallsim/sdk/dot-matrix/frame'

export interface MatrixButton {
  id: string
  label: string
  face: string | TemplateResult
  side?: 'left' | 'right'
  pressed?: boolean
  disabled?: boolean
}
/** A palette of 0xRRGGBB colors. Ink zero also colors unmapped dots. */
export type DotPalette = readonly number[]

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw Error('Canvas 2D is unavailable')
  return context
}

/** Pixel geometry is independent of the CSS box. Hosts own the clock.
 * Use a new frame property for snapshots or present() for a live buffer. */
export class DotMatrix extends LitElement {
  static override properties = {
    buttons: { attribute: false },
    pattern: {},
    size: { type: Number },
    scanlines: { type: Number },
    frame: { attribute: false },
    palette: { attribute: false },
    shape: {},
    glow: { type: Number },
    label: {},
  }
  static override styles = css`
    :host { position:relative; isolation:isolate; display:block; min-width:0; min-height:0; background:var(--matrix-glass,#08100e) }
    canvas { position:relative; display:block; width:100%; height:100% }
    slot { position:absolute; inset:0; overflow:hidden; pointer-events:none }
    ::slotted(*) { width:100%; height:100%; object-fit:cover }
    .lines { position:absolute; inset:0; pointer-events:none;
      background:repeating-linear-gradient(transparent 0 2px,black 2px 3px) }
    aside { position:absolute; top:50%; transform:translateY(-50%); display:grid; gap:6px }
    aside.left { left:var(--matrix-inset,8px) }
    aside.right { right:var(--matrix-inset,8px) }
    button { display:grid; place-items:center; cursor:pointer; padding:0;
      background:var(--matrix-key,#132421ed); color:var(--matrix-label,#d5e6dd);
      width:var(--matrix-key-size,38px); height:var(--matrix-key-size,38px);
      border:1px solid currentColor; border-color:color-mix(in srgb,currentColor 22%, transparent);
      font:600 17px system-ui; border-radius:6px }
    button:hover,button[aria-pressed=true] { color:var(--matrix-key,#132421); background:var(--matrix-label,#d5e6dd) }
    button:disabled { opacity:.45; cursor:default }
    button svg { width:18px; height:18px }
    button:focus-visible { outline:2px solid currentColor; outline-offset:2px }
  `
  declare frame: DotFrame | undefined
  declare palette: DotPalette
  declare shape: DotShape
  declare pattern: (typeof backgrounds)[number]
  declare size: number
  declare scanlines: number
  declare buttons: readonly MatrixButton[]
  declare glow: number
  declare label: string
  private buffer?: CanvasRenderingContext2D
  private image?: ImageData
  private mask: CanvasPattern | undefined
  private patternFrame: DotFrame | undefined
  private patternKey = ''
  private geometry = ''

  constructor() {
    super()
    this.palette = [0x17251f, 0xbcff85]
    this.buttons = []
    this.pattern = 'Plain'
    this.size = 0.86
    this.scanlines = 0
    this.shape = 'round'
    this.glow = 0.3
    this.label = 'Dot matrix'
  }

  override render() {
    const rail = (side: 'left' | 'right') => html`<aside part=${side} class=${side}>
      ${this.buttons
        .filter(b => (b.side ?? 'right') === side)
        .map(
          b => html`
        <button part="button" title=${b.label} aria-label=${b.label} aria-pressed=${b.pressed ?? nothing}
          ?disabled=${!!b.disabled} @click=${() =>
            this.dispatchEvent(
              new CustomEvent('matrix-action', { detail: b.id, bubbles: true, composed: true }),
            )}>${b.face}</button>`,
        )}
    </aside>`
    return html`<slot name="background"></slot><canvas part="screen" role="img" aria-label=${this.label}></canvas>
      <div class="lines" style=${'opacity:' + Math.max(0, Math.min(1, this.scanlines))}></div>
      ${rail('left')}${rail('right')}`
  }

  protected override updated() {
    this.present()
  }

  /** Composite the live dot layer into a host's video canvas. The host
   * owns its own backdrop. Side keys and DOM decorations stay interactive. */
  drawTo(
    target: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    x = 0,
    y = 0,
    width = target.canvas.width,
    height = target.canvas.height,
  ) {
    const screen = this.renderRoot?.querySelector('canvas')
    if (!screen || !this.buffer) return false
    target.drawImage(screen, x, y, width, height)
    return true
  }

  /** Export the current dots over glass, without controls or slotted media. */
  async toPNG(): Promise<Blob> {
    await this.updateComplete
    const canvas = this.renderRoot.querySelector('canvas')
    if (!canvas || !this.buffer) throw Error('Present a frame before saving the screen.')
    const out = surface(canvas.width, canvas.height)
    out.fillStyle = getComputedStyle(this).backgroundColor
    out.fillRect(0, 0, canvas.width, canvas.height)
    this.drawTo(out)
    return new Promise((resolve, reject) =>
      out.canvas.toBlob(blob => {
        if (blob) resolve(blob)
        else reject(Error('Could not encode the frame.'))
      }, 'image/png'),
    )
  }

  /** Convert viewport coordinates to a cell, excluding points outside the glass. */
  cellAt(clientX: number, clientY: number) {
    const rect = this.renderRoot?.querySelector('canvas')?.getBoundingClientRect()
    if (!rect || !this.buffer || !rect.width || !rect.height) return
    const { width, height } = this.buffer.canvas
    const x = Math.floor(((clientX - rect.left) * width) / rect.width)
    const y = Math.floor(((clientY - rect.top) * height) / rect.height)
    if (x >= 0 && x < width && y >= 0 && y < height) return { x, y }
    return undefined
  }

  /** Repaint without allocating a new frame or scheduling an update. */
  present(frame = this.frame) {
    const canvas = this.renderRoot?.querySelector('canvas')
    if (!canvas) return
    const out = canvas.getContext('2d')
    if (!out) return
    if (!frame) {
      out.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    const { width, height, pixels } = frame
    // Supersample small matrices, bound the backing store for video feeds.
    const pitch = Math.max(
      1,
      Math.min(
        6,
        Math.floor(4096 / Math.max(width, height)),
        Math.floor(Math.sqrt(3_000_000 / pixels.length)),
      ),
    )
    const size = Number.isFinite(this.size) ? Math.max(0.25, Math.min(1, this.size)) : 0.86
    const key = [width, height, this.shape, size].join('/')
    if (this.geometry !== key || !this.buffer || !this.image) {
      canvas.width = width * pitch
      canvas.height = height * pitch
      this.buffer = surface(width, height)
      this.image = this.buffer.createImageData(width, height)
      const tile = surface(pitch, pitch)
      tile.translate(pitch / 2, pitch / 2)
      const r = (pitch * size) / 2
      if (pitch <= 2 || this.shape === 'square') tile.fillRect(-r, -r, 2 * r, 2 * r)
      else if (this.shape === 'slot') tile.fillRect(-r / 2, -r, r, 2 * r)
      else if (this.shape === 'bar') tile.fillRect(-r, -r / 2, 2 * r, r)
      else if (this.shape === 'cross') {
        tile.fillRect(-r, -r / 3, 2 * r, (2 * r) / 3)
        tile.fillRect(-r / 3, -r, (2 * r) / 3, 2 * r)
      } else {
        tile.beginPath()
        if (this.shape === 'diamond' || this.shape === 'hex') {
          const sides = this.shape === 'diamond' ? 4 : 6
          for (let i = 0; i < sides; i++) {
            const a = (i * 2 * Math.PI) / sides
            tile.lineTo(r * Math.cos(a), r * Math.sin(a))
          }
        } else {
          tile.arc(0, 0, r, 0, Math.PI * 2)
          if (this.shape === 'ring') tile.arc(0, 0, r * 0.48, 0, Math.PI * 2, true)
        }
        tile.fill()
      }
      this.mask = out.createPattern(tile.canvas, 'repeat') ?? undefined
      this.geometry = key
    }
    const patternKey = [width, height, this.pattern].join('/')
    if (this.patternKey !== patternKey) {
      this.patternFrame = this.pattern === 'Plain' ? undefined : new DotFrame(width, height)
      if (this.patternFrame) backdrop(this.patternFrame, this.pattern)
      this.patternKey = patternKey
    }
    const background = this.patternFrame?.pixels
    const rgba = this.image.data
    for (let i = 0; i < pixels.length; i++) {
      const color = this.palette[pixels[i] || background?.[i] || 0] ?? this.palette[0] ?? 0
      rgba[4 * i] = (color >>> 16) & 255
      rgba[4 * i + 1] = (color >>> 8) & 255
      rgba[4 * i + 2] = color & 255
      rgba[4 * i + 3] = 255
    }
    this.buffer.putImageData(this.image, 0, 0)
    out.save()
    out.clearRect(0, 0, canvas.width, canvas.height)
    out.imageSmoothingEnabled = false
    out.drawImage(this.buffer.canvas, 0, 0, canvas.width, canvas.height)
    if (this.mask) {
      out.globalCompositeOperation = 'destination-in'
      out.fillStyle = this.mask
      out.fillRect(0, 0, canvas.width, canvas.height)
    }
    if (this.glow > 0) {
      out.globalCompositeOperation = 'lighter'
      out.globalAlpha = Math.min(1, this.glow)
      out.imageSmoothingEnabled = true
      out.drawImage(this.buffer.canvas, 0, 0, canvas.width, canvas.height)
    }
    out.restore()
  }
}

export function defineDotMatrix() {
  if (!customElements.get('wf-dot-matrix')) customElements.define('wf-dot-matrix', DotMatrix)
}

declare global {
  interface HTMLElementTagNameMap {
    'wf-dot-matrix': DotMatrix
  }
}
