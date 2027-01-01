import { css, html, LitElement, nothing, svg } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { clamp, Fast } from '@waterfallmusic/sdk/fast-draw'
import { loadPicture } from '@waterfallmusic/sdk/page-picture'

export type Level = number | readonly [left: number, right: number]

const gloss = svg`<defs>
  <linearGradient id="streak" x1=".1" y1=".9" x2=".7" y2=".1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient>
  <linearGradient id="edge" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#d9fff5" stop-opacity=".18"/><stop offset="1" stop-color="#d9fff5" stop-opacity=".85"/></linearGradient>
  <linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>
<ellipse cx="50" cy="25" rx="38" ry="22" fill="url(#sky)"/>
<path d="M12.5 38C16.5 22.5 28 11.5 45 8.8 34 15 25.5 21.5 20.5 32.5 18.5 37 12 42 12.5 38Z" fill="url(#streak)"/>
<circle cx="50" cy="50" r="49.2" fill="none" stroke="url(#edge)" stroke-width="1.6"/>`

/** A button in a ball of water. It shows the picture behind it upside down,
 * as a real drop does. While it is on, its level and its pulse move the light
 * inside. It suits anything that is on or off: a song, a microphone, a switch.
 *
 * `level` and `pulse` may be set on every frame. They only change
 * transforms and opacity, so they cost no layout and no new picture.
 *
 * The mechanical version uses the same signal to light a lamp in a key.
 * @fires orb-toggle Asks for the other state. The owner sets `on`.
 * @slot off The icon while it is off.
 * @slot on The icon while it is on.
 * @cssprop --orb-size, --orb-icon The ball, and its icon as a share of it.
 * @cssprop --orb-ink, --orb-light The icon and the light inside.
 * @cssprop --orb-water-core, --orb-water, --orb-water-pale, --orb-water-rim The colour of the water from the middle outward.
 * @cssprop --orb-shadow, --orb-focus The shadow under it and the light with the keyboard on it.
 */
export class WaterOrb extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    on: { type: Boolean, reflect: true },
    label: {},
    toggle: { type: Boolean },
    disabled: { type: Boolean, reflect: true },
    picture: {},
    mechanical: { type: Boolean, reflect: true },
  }
  declare on: boolean
  /** The accessible name. Say what a press does, such as Play or Pause. */
  declare label: string
  /** The name stays the same and the state is read out as pressed or not. */
  declare toggle: boolean
  declare disabled: boolean
  /** The address of the picture behind the page. Without it the water is plain. */
  declare picture: string | undefined
  declare mechanical: boolean

  private sides: readonly [number, number] = [0, 0]
  private phase = 1
  private swing = 0
  private drawn = 0
  private painted = ''
  private readonly fast = Fast.parts(
    this,
    () => ({
      light: this.layer('light').style,
      wave: this.layer('wave').style,
      world: this.layer('world').style,
      shimmer: this.layer('shimmer').style,
    }),
    ({ light, wave, world, shimmer }) => this.draw(light, wave, world, shimmer),
  )
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly motion = () => this.fast.mark()
  private readonly size = new ResizeObserver(() => void this.paint())

  constructor() {
    super()
    this.on = this.toggle = this.disabled = false
    this.label = ''
  }
  /** 0 to 1, or one number for each side. */
  get level(): Level {
    return this.sides
  }
  set level(value: Level) {
    this.sides = typeof value === 'number' ? [value, value] : value
    this.fast.mark()
  }
  /** 0 on the beat, 1 just before the next one. Each beat sends out a ring. */
  get pulse() {
    return this.phase
  }
  set pulse(value: number) {
    this.phase = value
    this.fast.mark()
  }
  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
    this.still.addEventListener('change', this.motion)
  }
  override disconnectedCallback() {
    this.size.disconnect()
    this.still.removeEventListener('change', this.motion)
    super.disconnectedCallback()
  }
  private layer(name: string) {
    return this.renderRoot.querySelector<HTMLElement>('.' + name)!
  }

  private draw(
    light: CSSStyleDeclaration,
    wave: CSSStyleDeclaration,
    world: CSSStyleDeclaration,
    shimmer: CSSStyleDeclaration,
  ) {
    const [left, right] = this.sides
    const loud = clamp((left + right) / 2)
    const { on, phase } = this
    const calm = this.still.matches
    if (this.mechanical) {
      light.opacity = !on ? '0' : calm ? '1' : String(Math.min(1, 0.6 + loud + Math.max(0, 0.4 - phase)))
      return
    }
    const now = performance.now()
    if (on && !calm) this.swing += Math.min(0.1, (now - this.drawn) / 1000)
    this.drawn = now
    if (calm) {
      light.opacity = on ? '.85' : '.34'
      wave.opacity = '0'
      world.transform = shimmer.transform = light.transform = ''
      return
    }
    const s = Math.sin(this.swing * 1.8)
    const c = Math.cos(this.swing * 1.26)
    world.transform = `rotate(${(s * 5).toFixed(2)}deg) scale(${(1 + loud * 0.045).toFixed(4)})`
    shimmer.transform = `rotate(${(-c * 8).toFixed(2)}deg) translateY(${(s * 5).toFixed(2)}%)`
    light.opacity = (on ? 0.5 + loud * 0.62 : 0.34 + loud * 0.5).toFixed(3)
    light.transform = `scale(${(0.92 + loud * 0.3).toFixed(3)})`
    wave.opacity = on ? Math.max(0, 0.6 - phase * 0.9).toFixed(3) : '0'
    wave.transform = `scale(${(0.34 + phase * 0.7).toFixed(3)})`
  }

  /** Draw the refracted picture. It runs for a new size, picture or colour and
   * never for a frame. Without a picture the ball holds plain water. */
  async paint() {
    if (this.mechanical) return
    const { picture } = this
    const image = picture ? await loadPicture(picture) : undefined
    await this.updateComplete
    const size = this.offsetWidth
    if (!size || picture !== this.picture) return
    const look = getComputedStyle(this)
    const tint = ['core', '', 'pale', 'rim'].map(
      (name, i) =>
        look.getPropertyValue(name ? '--orb-water-' + name : '--orb-water').trim() ||
        ['#24908a', '#4fbcae', '#b4eddd', '#5fae9f'][i]!,
    )
    const key = [picture, size, devicePixelRatio, ...tint].join()
    if (key === this.painted) return
    this.painted = key
    refract(this.layer('world') as HTMLCanvasElement, image, size * 1.1, tint)
    refract(this.layer('shimmer') as HTMLCanvasElement, image, size * 1.18, [
      tint[2]!,
      tint[2]!,
      tint[2]!,
      tint[2]!,
    ])
  }
  protected override updated() {
    void this.paint()
  }

  protected override render() {
    const { on, label, toggle, disabled } = this
    return html`<button type="button" part="key" aria-label=${label} title=${label} aria-pressed=${toggle ? String(on) : nothing} ?disabled=${disabled}
        @click=${() => emit(this, 'orb-toggle', !on)}>
        <span class="ball">
          <canvas class="world"></canvas><canvas class="shimmer"></canvas>
          <i class="deep"></i><i class="light"></i><i class="wave"></i>
          <svg class="gloss" viewBox="0 0 100 100" aria-hidden="true">${gloss}</svg>
          <span class="icon off"><slot name="off"></slot></span><span class="icon on"><slot name="on"></slot></span>
        </span>
      </button>`
  }
  static override styles = css`
    :host {
      --size: var(--orb-size, 100px);
      --glow: var(--orb-light, #7df3cf);
      display: block;
      position: relative;
      width: var(--size);
      height: var(--size);
    }
    button {
      all: unset;
      position: absolute;
      inset: 0;
      border-radius: 50%;
      cursor: pointer;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
    .ball,
    .ball > * {
      position: absolute;
      border-radius: 50%;
      pointer-events: none;
    }
    .ball {
      inset: 0;
      overflow: hidden;
      background: #0a3437;
      box-shadow: var(--orb-shadow, 0 4px 10px #0007);
      transition: transform 0.14s;
    }
    .ball > * {
      inset: 0;
    }
    .ball > .world {
      inset: -5%;
      width: 110%;
      height: 110%;
      will-change: transform;
    }
    /* A second, paler view through the water. It drifts against the first. */
    .ball > .shimmer {
      inset: -9%;
      width: 118%;
      height: 118%;
      opacity: 0;
      transition: opacity 0.5s;
      will-change: transform, opacity;
      mask: repeating-linear-gradient(172deg, #0000 0 9%, #000 15% 19%, #0000 26%);
    }
    :host([on]) .shimmer {
      opacity: 0.34;
    }
    .deep {
      background:
        radial-gradient(circle at 50% 46%, #02282c66 0, #02282c00 40%),
        radial-gradient(closest-side, #021a1e00 62%, #021a1e66 82%, #011213d9 97%, #011213e6);
    }
    /* Light gathers low in the ball, as it does under a glass of water. */
    .ball > .light {
      inset: 36% 8% -12%;
      background: radial-gradient(
        closest-side,
        color-mix(in srgb, var(--glow) 62%, #ffffffe6) 0,
        color-mix(in srgb, var(--glow) 72%, #0000) 30%,
        color-mix(in srgb, var(--glow) 30%, #0000) 62%,
        #0000 100%
      );
      will-change: transform, opacity;
    }
    .ball > .wave {
      inset: 4%;
      background: radial-gradient(closest-side, #e2fff600 74%, #e2fff6b3 90%, #e2fff600);
      opacity: 0;
      will-change: transform, opacity;
    }
    .gloss {
      width: 100%;
      height: 100%;
    }
    .icon {
      display: grid;
      place-items: center;
      color: var(--orb-ink, #fff);
      filter: drop-shadow(0 1px 1px #00181cd9) drop-shadow(0 3px 7px #00181cb8);
      transition:
        opacity 0.16s,
        transform 0.22s cubic-bezier(0.3, 1.5, 0.5, 1);
    }
    ::slotted(*) {
      display: block;
      width: calc(var(--size) * var(--orb-icon, 0.49));
      height: calc(var(--size) * var(--orb-icon, 0.49));
    }
    .icon.on,
    :host([on]) .icon.off {
      opacity: 0;
      transform: scale(0.7);
    }
    :host([on]) .icon.on {
      opacity: 1;
      transform: none;
    }
    button:hover .gloss {
      filter: brightness(1.12);
    }
    button:active .ball {
      transform: scale(0.965);
    }
    button:focus-visible .ball {
      box-shadow:
        0 0 0 2px var(--orb-focus, #ffd791),
        0 0 14px color-mix(in srgb, var(--orb-focus, #ffd791) 63%, #0000);
    }
    button:focus-visible .icon {
      color: var(--orb-focus, #ffd791);
    }
    :host([mechanical]) .ball {
      border-radius: inherit;
      background: none;
      box-shadow: none;
      transform: none;
    }
    :host([mechanical]) button:active .ball {
      transform: translateY(3px);
    }
    :host([mechanical]) .ball > :is(canvas, .deep, .gloss, .wave) {
      display: none;
    }
    :host([mechanical]) ::slotted(*) {
      width: auto;
      height: auto;
    }
    :host([mechanical]) .icon {
      color: inherit;
      filter: none;
      align-content: center;
      padding-bottom: 5px;
    }
    :host([mechanical]) .ball::before,
    :host([mechanical]) .ball > .light {
      content: '';
      position: absolute;
      inset: 6px auto auto 6px;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #3a2115;
      box-shadow: inset 0 2px 2px #140900, 0 1px #ffce8a;
    }
    :host([mechanical]) .ball > .light {
      background: #fff8b0;
      box-shadow: 0 0 7px #ffdf62;
    }
    :host([disabled]) {
      opacity: 0.5;
    }
    :host([disabled]) button {
      cursor: default;
    }
    @media (prefers-reduced-motion: reduce) {
      * {
        transition: none !important;
      }
    }
    @media (forced-colors: active) {
      button {
        border: 2px solid ButtonText;
      }
      button:focus-visible {
        outline: 2px solid Highlight;
        outline-offset: 2px;
      }
      .ball {
        background: ButtonFace;
      }
      .icon {
        color: ButtonText;
        filter: none;
      }
      :host([on]) .ball {
        forced-color-adjust: none;
        background: Highlight;
      }
      :host([on]) .icon {
        forced-color-adjust: none;
        color: HighlightText;
      }
      canvas,
      .deep,
      .light,
      .gloss {
        display: none;
      }
    }
  `
}

/** A ball of water turns what is behind it upside down, large in the middle
 * and pressed together at the rim. Draw it as rings, each at its own scale.
 * That needs no pixel access, so a page opened from a file works too. */
function refract(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement | undefined,
  size: number,
  tint: readonly string[],
) {
  const pixels = Math.round(size * Math.min(3, devicePixelRatio || 1))
  const g = canvas.getContext('2d')!
  canvas.width = canvas.height = pixels
  const R = pixels / 2
  const disc = (radius: number) => {
    g.beginPath()
    g.arc(0, 0, radius, 0, 7)
  }
  g.translate(R, R)
  if (image) {
    // Grade a small copy first: more contrast and colour than the photograph.
    const h = 480
    const w = Math.round((h * image.naturalWidth) / image.naturalHeight)
    const small = document.createElement('canvas')
    const s = small.getContext('2d')!
    small.width = w
    small.height = h
    s.drawImage(image, 0, 0, w, h)
    s.globalCompositeOperation = 'overlay'
    s.globalAlpha = 0.7
    s.drawImage(image, 0, 0, w, h)
    const rings = Math.ceil(R / 1.5)
    for (let i = rings; i > 0; i--) {
      const p = i / rings
      const reach = (0.37 * p + 0.15 * p ** 5) * h
      g.save()
      disc(R * p)
      g.clip()
      g.rotate(Math.PI)
      g.scale((R * p) / reach, (R * p) / reach)
      g.drawImage(small, -w / 2, -h * 0.47)
      g.restore()
    }
  } else {
    const plain = g.createLinearGradient(0, -R, 0, R)
    plain.addColorStop(0, '#5f8f8c')
    plain.addColorStop(1, '#ffffff')
    g.fillStyle = plain
    disc(R)
    g.fill()
  }
  // Water takes the red out of white light, most where it is deepest.
  const water = g.createRadialGradient(0, 0, 0, 0, 0, R)
  for (const [i, colour] of tint.entries()) water.addColorStop([0, 0.4, 0.72, 1][i]!, colour)
  g.globalCompositeOperation = 'multiply'
  g.fillStyle = water
  disc(R)
  g.fill()
}

if (!customElements.get('water-orb')) customElements.define('water-orb', WaterOrb)
