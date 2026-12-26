import { desktopFor } from '../sim/desktops'
import type { Settings } from '../sim/settings'
import { windowTokens } from './window-theme'

/** Desktops that draw smooth lines. The older ones are made of whole pixels. */
const smooth = new Set(['luna', 'aero', 'metro', 'fluent', 'aqua', 'brushed', 'dark'])

// The two outlines share a central neck. Leave room inside the cursor for
// the corners of the caps, even when the glass turns on its side.
const round = 'M9 5H23V8C23 12 17 14 17 16S23 20 23 24V27H9V24C9 20 15 18 15 16S9 12 9 8Z'
const steps = 'M10 6H22V11H21V12H20V13H19V14H18V15H17V17H18V18H19V19H20V20H21V21H22V26H10V21H11V20H12V19H13V18H14V17H15V15H14V14H13V13H12V12H11V11H10Z'
const frameMs = 100
const frames = 20
const cycle = 3 * frames

type Inks = { line: string; glass: string; sand: string; edge: string }

const half = (x: number) => Math.round(x * 2) / 2
const bead = (x: number, y: number, r: number) =>
  `<circle cx="${half(x)}" cy="${half(y)}" r="${r}"/>`

/** A falling drop, then two beads that spring back off the pool. */
function splash(t: number) {
  if (t < 6) return bead(16, 16 + t * t / 4, 1.5)
  const x = t - 5, y = 23 - x * (5 - x) / 2
  return bead(16 - x, y, 1) + bead(16 + x, y, 1)
}

/** Weave a pair of trails in front of and behind the waist. */
function orbit(t: number, back: boolean, inks: Inks) {
  let trail = ''
  for (let i = 4; i >= 0; i--) {
    const a = (t - i * .56) * 2 * Math.PI / frames
    const side = (Math.sin(a) < 0) === back ? 1 : -1
    trail += bead(16 + side * 13 * Math.cos(a), 16 + side * 6 * Math.sin(a - .6), (10 - i * 2) / 5)
  }
  return `<g fill="${inks.sand}" stroke="${inks.edge}" stroke-width=".8" paint-order="stroke">${trail}</g>`
}

function draw({ pixel, inks }: { pixel: boolean; inks: Inks }, frame: number) {
  const { line, glass, sand, edge } = inks
  const t = frame % frames, pouring = frame < frames, turning = !pouring && frame < 2 * frames
  const vessel = pixel ? steps : round
  const outline = vessel + 'M8 5H24M8 27H24'
  // Empty the upper bulb, turn the glass, then drain back to the starting level.
  const flip = turning && t >= 7 && t < 14
  const angle = flip ? Math.round(90 - 90 * Math.cos((t - 7) * Math.PI / 7)) : 0
  const level = !turning ? 0 : t < 14 ? Math.min(1, t / 7) : (t - frames) / 6
  const top = half(10 + level * (level < 0 ? 4 : 6))
  const bottom = half(23 - level * (level < 0 ? 4 : 6))
  const wave = pouring ? half(2 * Math.sin(t * Math.PI / 5)) : 0
  const fall = pouring ? splash(t % 10) : flip ? '' : bead(16, 17 + t % 3 * 2, 1)
  const spin = !pouring && !turning
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" ${pixel ? 'shape-rendering="crispEdges"' : 'stroke-linecap="round" stroke-linejoin="round"'}>` +
    `<clipPath id="bulbs"><path d="${vessel}"/></clipPath>` +
    (spin ? orbit(t, true, inks) : '') +
    `<g transform="rotate(${angle} 16 16)">` +
    `<path fill="none" stroke="${edge}" stroke-width="4" d="${outline}"/>` +
    `<g clip-path="url(#bulbs)"><path fill="${glass}" d="${vessel}"/>` +
    `<g fill="${sand}"><path d="M9 ${top}q3 ${wave} 7 0t7 0V16H9ZM9 ${bottom}q3 ${-wave} 7 0t7 0V27H9Z"/>${fall}</g></g>` +
    `<path fill="none" stroke="${line}" stroke-width="2" d="${outline}"/></g>` +
    (spin ? orbit(t, false, inks) : '') + '</svg>'
}

function palette(s: Settings) {
  const chrome = desktopFor(s.theme)?.chrome
  const tokens: Record<string, string | number> = windowTokens(s)
  const dark = !chrome || tokens['desk-style'] === 'dark'
  const inks: Inks = {
    line: dark ? '#fff' : '#000',
    glass: chrome ? String(dark ? tokens['desk-select'] : '#fff') : '#031419b0',
    sand: String(tokens['desk-color'] ?? tokens['window-accent']),
    edge: dark ? '#031419' : '#fff',
  }
  const pixel = !!chrome && !smooth.has(chrome)
  return { pixel, inks, theme: s.theme, hue: s.accentHue, urls: [] as string[] }
}

// Cache just the still cursor until motion starts. Keep one palette at a
// time, even when the accent dial is moving.
let last: ReturnType<typeof palette> | undefined

export function waitPointer(s: Settings, frame = 0, preload = false) {
  if (!last || s.theme !== last.theme || s.accentHue !== last.hue) last = palette(s)
  const i = frame % cycle
  if (!last.urls[i]) {
    const src = `data:image/svg+xml,${encodeURIComponent(draw(last, i))}`
    // Firefox first loads each image when its keyframe comes up, showing
    // the system spinner in between. Start the loads as we build the keys.
    if (preload) new Image().src = src
    last.urls[i] = `url("${src}") 16 16, wait`
  }
  return last.urls[i]
}

/** Keep one still frame over the whole interface. Only animate the element
 * under the pointer, so a tick never restyles all the open windows. */
export class WaitCursor {
  private x = -1
  private y = -1
  private motion: Animation | undefined
  private tracking?: number
  private start = cycle - frames
  private settings: Settings | undefined
  private still = ''
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly contrast = matchMedia('(forced-colors: active)')

  constructor(private readonly host: HTMLElement) {
    // The mouse can already be over a button when a slow scene starts.
    const point = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      this.x = event.clientX
      this.y = event.clientY
      if (!this.settings) return
      const leaf = event.composedPath()[0]
      this.follow(leaf instanceof Element && leaf !== host ? leaf : null)
    }
    const capture = { capture: true, passive: true }
    host.addEventListener('pointerover', point, capture)
    // Moves within a shadow root need not reach the host as pointerover.
    host.addEventListener('pointermove', point, capture)
    host.addEventListener('pointerleave', event => {
      if (event.pointerType === 'touch') return
      this.x = -1
      this.follow(null)
    })
  }

  // A menu may have closed under a stationary pointer. Resolve the new
  // control after Lit has updated, including inside any open windows.
  private locate() {
    if (this.x < 0) return
    let leaf = this.host.shadowRoot?.elementFromPoint(this.x, this.y)
    while (leaf?.shadowRoot) {
      const child = leaf.shadowRoot.elementFromPoint(this.x, this.y)
      if (!child || child === leaf) break
      leaf = child
    }
    this.follow(leaf && leaf !== this.host ? leaf : null)
  }

  private follow(leaf: Element | null) {
    const effect = this.motion?.effect
    if (effect instanceof KeyframeEffect) {
      if (effect.target !== leaf) effect.target = leaf
      return
    }
    const s = this.settings
    if (!leaf || !s || this.reduced.matches || this.contrast.matches) return
    const keys = Array.from({ length: cycle + 1 }, (_, i) =>
      ({ cursor: waitPointer(s, this.start + i, true), easing: 'step-end' }))
    this.motion = leaf.animate(keys, { duration: cycle * frameMs, iterations: Infinity })
    // A menu can cover or uncover a stationary pointer without a pointer
    // event or a change to the host. Recheck only while the glass moves.
    this.tracking = window.setInterval(() => this.locate(), frameMs)
  }

  // Firefox can show the system cursor for an entire short wait if the
  // first image hasn't loaded, especially when reduced motion keeps it still.
  prepare(settings: Settings) {
    if (this.x < 0 || this.contrast.matches) return
    waitPointer(settings, 0, true)
    if (!this.reduced.matches) waitPointer(settings, this.start + frames, true)
  }

  show(settings?: Settings) {
    if (settings && !this.settings) {
      this.start = (this.start + frames) % cycle
      this.reduced.addEventListener('change', this.play)
      this.contrast.addEventListener('change', this.play)
    } else if (!settings && this.settings) {
      this.reduced.removeEventListener('change', this.play)
      this.contrast.removeEventListener('change', this.play)
    }
    this.settings = settings
    const still = settings ? waitPointer(settings) : ''
    if (this.still !== still) {
      this.still = still
      this.play()
    } else if (settings && this.motion?.effect instanceof KeyframeEffect && !this.motion.effect.target?.isConnected) {
      this.locate()
    }
  }

  private play = () => {
    if (this.motion) window.clearInterval(this.tracking)
    this.motion?.cancel()
    this.motion = undefined
    this.host.style.setProperty('--busy', this.settings && this.contrast.matches ? 'wait' : this.still)
    if (this.settings) this.locate()
  }
}
