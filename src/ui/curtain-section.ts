import { html, LitElement, type PropertyValues } from 'lit'
import { designSurface, type DesignTransit } from '../sim/designer-flow'
import { controls, type Settings } from '../sim/settings'
import { cobaltFace, limit, type CobaltFace } from './cobalt-face'
import { CobaltInk, movingWater, sprayStretch } from './cobalt-ink'
import { cobaltWater, wetSteps, type WaterLevels, type WaterPass } from './cobalt-water'
import { emit } from './events'
import { hasJapanese } from './japanese-type'
import { displayValue } from './parameter-help'
import { requiredElements } from './required-element'
import { VisibleMeter } from './visible-meter'
import focus from './styles/focus.css'
import styles from './styles/curtain-section.css'

const grips = {
  airPath: { turn: 58, help: 'Drag down the falls to keep the water clear for longer.' },
  fallChunks: { turn: -29, help: 'Drag away from the falls to break the stream into lobes.' },
  plumeHeight: { turn: -90, help: 'Drag up for a taller plume.' },
  plumeSpread: { turn: 0, help: 'Drag away from the falls for a wider plume.' },
} as const
type Grip = keyof typeof grips
const names = Object.keys(grips) as Grip[]
const share = (key: Grip, s: Settings) => {
  const [, min, max] = controls[key]
  return (s[key] - min) / (max - min)
}
/** Where a grip stands on the picture. */
function gripAt(key: Grip, s: Settings, face: CobaltFace): readonly [number, number] {
  const { flow, foot, base, lerp, jet } = face
  if (key === 'airPath') return jet(flow * (.178 + .203 * share(key, s)), .94)
  if (key === 'fallChunks') return jet(flow * .39, -.78 - .38 * share(key, s))
  if (key === 'plumeHeight') return [foot + lerp(50, 85), base - lerp(128, 177) - (s.plumeHeight - 1.09) * lerp(25, 27)]
  return [foot - lerp(26, 72) - lerp(29, 79) * share(key, s), base - lerp(53, 69)]
}
/** Travel towards a higher value, in pixels. */
const along: Record<Grip, (dx: number, dy: number) => number> = {
  airPath: (dx, dy) => .65 * dy + .45 * dx,
  fallChunks: (dx, dy) => .44 * dy - dx,
  plumeHeight: (_, dy) => -dy,
  plumeSpread: (dx) => -dx,
}

// Small movements of an LFO share one picture.
const near = (n: number, step = .02) => Math.round(n / step) * step
const strength = (n: number, full: number) => near(limit(n / full), .05)
function waterLevels(s: Settings): WaterLevels {
  return {
    airPath: near(s.airPath), airPockets: near(s.airPockets), fallChunks: near(s.fallChunks), frothSize: near(s.frothSize, .05),
    foamJoin: near(s.foamJoin, .05), lace: near(s.fallLace / .73, .05), grain: near(s.fallGrain / .79, .05), bells: near(s.fallBells / .57, .05),
    clear: near(s.crestClarity / .69, .05), glint: near(s.crestGlint / .73, .05), plumeHeight: near(s.plumeHeight), plumeSpread: near(s.plumeSpread),
  }
}

type LayerName = 'ground' | 'threads' | 'sheet' | 'torn' | 'pool' | 'rebound' | 'plume' | 'arcs' | 'light' | 'dry' | 'front'
type Layer = { image: OffscreenCanvas; c: OffscreenCanvasRenderingContext2D; ink: CobaltInk; key: string }
/** One step of a picture: its layer, how strongly, and its stretch. */
type Place = readonly [name: LayerName, alpha: number, stretch?: readonly number[]]

/** The falls on the WHITEWATER face, with four grips on the water. The
 * picture follows the live values. The grips stand at the authored ones, so a
 * drag never picks up automation.
 *
 * Still layers are drawn once per size, a few milliseconds at a time. A changed
 * value redraws or stretches its own layer, and only the threads and drops
 * move from frame to frame.
 *
 * @fires tune the setting of the grip being moved
 */
export class CurtainSection extends LitElement {
  static override properties = {
    settings: { attribute: false },
    live: { attribute: false },
    running: { type: Boolean },
    readTime: { attribute: false },
    readTransit: { attribute: false },
    wide: { type: Number },
  }
  static override styles = [focus, styles]
  declare settings: Settings
  declare live?: Settings
  declare running?: boolean
  declare readTime?: () => number
  declare readTransit?: () => DesignTransit | undefined
  declare wide: number
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly pictures = new Map<LayerName, Layer>()
  private readonly spray = movingWater()
  private face: CobaltFace | undefined
  private panels: readonly Path2D[] = []
  private ratio = 0
  private shown = ''
  private job: Generator<void> | undefined
  private frame = 0
  private gesture: { id: number; key: Grip; x: number; y: number; from: number; scale: number } | undefined
  private readonly meter = new VisibleMeter(this, 33, () => {
    if (!this.settings) return false
    this.refresh()
    return !!this.running && !this.motion.matches
  }, () => this.refresh())

  override connectedCallback() {
    super.connectedCallback()
    this.motion.addEventListener('change', this.restart)
    this.shown = ''
  }
  override disconnectedCallback() {
    this.motion.removeEventListener('change', this.restart)
    this.gesture = undefined
    this.discard()
    super.disconnectedCallback()
  }
  private readonly restart = () => this.requestUpdate()

  protected override willUpdate(changes: PropertyValues<this>) {
    if (!changes.has('wide')) return
    this.face = cobaltFace(this.wide)
    this.panels = CobaltInk.panels(this.face)
    this.discard()
  }

  private discard() {
    cancelAnimationFrame(this.frame)
    this.job = undefined
    this.frame = 0
    this.pictures.clear()
    this.shown = ''
  }
  private layer(face: CobaltFace): Layer {
    const image = new OffscreenCanvas(Math.round(face.width * this.ratio), Math.round(face.height * this.ratio))
    const c = image.getContext('2d')
    if (!c) throw new Error('No canvas for the falls')
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0)
    return { image, c, ink: new CobaltInk(c, face), key: '' }
  }

  /** The still pictures, the quick ones first. A layer shows once it is done. */
  private *build(face: CobaltFace) {
    const ground = this.layer(face), plain = this.layer(face)
    ground.ink.ground()
    plain.ink.plain()
    const light = this.layer(face)
    light.ink.sunlight()
    this.pictures.set('ground', ground).set('light', light).set('dry', plain)
    yield
    const slow: [LayerName, (ink: CobaltInk) => Generator<void>][] = [
      ['torn', function* (ink) { yield* ink.strands(false); yield* ink.flung() }],
      ['arcs', (ink) => ink.arcs()],
      ['rebound', (ink) => ink.rebound()],
      ['threads', (ink) => ink.strands(true)],
      ['front', (ink) => ink.front()],
    ]
    for (const [name, draw] of slow) {
      const layer = this.layer(face)
      yield* draw(layer.ink)
      layer.key = 'done'
      this.pictures.set(name, layer)
    }
  }
  private readonly work = () => {
    this.frame = 0
    if (!this.meter.shown || !this.job) return
    const end = performance.now() + 6
    while (performance.now() < end) {
      if (!this.job.next().done) continue
      this.job = undefined
      break
    }
    this.refresh()
  }

  private refresh() {
    const { face, settings } = this
    if (!face || !this.meter.shown) return
    const get = requiredElements(this.renderRoot)
    const art = get<HTMLCanvasElement>('#art'), mist = get<HTMLCanvasElement>('#spray')
    const ratio = Math.min(2, Math.max(1, window.devicePixelRatio))
    if (ratio !== this.ratio || art.width !== Math.round(face.width * ratio)) {
      this.discard()
      this.ratio = ratio
      for (const canvas of [art, mist]) {
        canvas.width = Math.round(face.width * ratio)
        canvas.height = Math.round(face.height * ratio)
      }
    }
    if (!this.pictures.size) {
      this.job ??= this.build(face)
      this.job.next()
    }
    if (this.job && !this.frame) this.frame = requestAnimationFrame(this.work)
    const s = this.live ?? settings
    const time = this.readTime?.() ?? 0
    const surface = designSurface(s, time, this.readTransit?.())
    // The last water keeps falling after the tap closes.
    const speeds = Array.from({ length: wetSteps }, (_, i) => surface.station(i / (wetSteps - 1)).speed)
    const wet = speeds.map((speed) => near(limit((speed - .05) / .3), .125))
    this.compose(art, face, s, wet)

    const g = mist.getContext('2d')
    if (!g) return
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    if (this.motion.matches) {
      g.clearRect(0, 0, face.width, face.height)
      return
    }
    this.spray(g, face, this.panels, time, {
      threads: s.threadScale, pace: 1, lift: s.toeLift, reach: s.toeReach, impulse: s.plunge, fine: s.sprayGrain,
      spray: strength(s.spray, 20), wet: (t) => wet[Math.round(t * (wetSteps - 1))] ?? 0,
    })
  }

  /** Water that depends on a value, from the shader. */
  private pour(pass: WaterPass, face: CobaltFace, levels: WaterLevels, wet: readonly number[], key: string) {
    let layer = this.pictures.get(pass)
    if (layer?.key === key) return
    const water = cobaltWater()
    if (!water) return
    layer ??= this.layer(face)
    this.pictures.set(pass, layer)
    layer.key = key
    layer.c.clearRect(0, 0, face.width, face.height)
    if (pass === 'plume') {
      const scale = face.lerp(.78, 1)
      layer.ink.halo(scale * (120 + levels.plumeHeight * 53), scale * (129 + levels.plumeSpread * 76))
    }
    layer.c.drawImage(water.paint(pass, face, this.ratio, levels, wet), 0, 0, face.width, face.height)
  }
  private compose(art: HTMLCanvasElement, face: CobaltFace, s: Settings, wet: readonly number[]) {
    const levels = waterLevels(s), landing = wet.at(-1) ?? 0
    const carried = wet.reduce((sum, n) => sum + n, 0) / wet.length
    const lift = near(s.toeLift), reach = near(s.toeReach), thrown = strength(s.spray, 20) * landing
    const mist = strength(s.mist, 15) * near(limit(.2 + 1.05 * s.plumeDensity), .05) * landing
    const { plumeHeight, plumeSpread, ...curtain } = levels
    // The line is cobalt on the white splash, and white where there is none.
    this.toggleAttribute('dark', mist < .4)
    this.pour('pool', face, levels, wet, 'still')
    if (carried) this.pour('sheet', face, levels, wet, JSON.stringify([curtain, wet]))
    if (mist) this.pour('plume', face, levels, wet, `${plumeHeight} ${plumeSpread}`)
    const stack: readonly Place[] = [
      ['ground', 1], ['threads', carried], ['sheet', carried && 1], ['torn', carried], ['pool', 1],
      ['rebound', thrown, sprayStretch.rebound(lift, reach)], ['plume', mist],
      ['arcs', thrown, sprayStretch.arcs(lift, reach)], ['light', carried], [landing && this.pictures.has('front') ? 'front' : 'dry', 1],
    ]
    const shown = JSON.stringify(stack.map((place) => [place, this.pictures.get(place[0])?.key]))
    if (shown === this.shown) return
    this.shown = shown
    const c = art.getContext('2d')
    if (!c) return
    const { width: w, height: h, foot, base } = face
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0)
    c.clearRect(0, 0, w, h)
    c.save()
    for (const [name, alpha, stretch] of stack) {
      const layer = this.pictures.get(name)
      if (!layer || !alpha) continue
      c.globalAlpha = alpha
      if (stretch) {
        const [x = 1, y = 1] = stretch, floor = base + 5
        c.drawImage(layer.image, foot - foot * x, floor - floor * y, w * x, h * y)
      } else c.drawImage(layer.image, 0, 0, w, h)
      if (name !== 'ground') continue
      // The enamel has its own rim. Water stays inside it.
      const inside = new Path2D()
      inside.roundRect(5, 4, w - 10, h - 10, 10)
      c.clip(inside)
    }
    c.restore()
  }

  private start(event: PointerEvent, key: Grip) {
    if (event.button || !event.isPrimary || this.gesture) return
    const grip = event.currentTarget as HTMLElement
    event.preventDefault()
    grip.focus({ preventScroll: true })
    grip.setPointerCapture(event.pointerId)
    const scale = this.getBoundingClientRect().width / this.wide || 1
    this.gesture = { id: event.pointerId, key, x: event.clientX, y: event.clientY, from: this.settings[key], scale }
  }
  private move(event: PointerEvent) {
    const drag = this.gesture
    if (drag?.id !== event.pointerId) return
    const [, min, max] = controls[drag.key]
    const pixels = along[drag.key](event.clientX - drag.x, event.clientY - drag.y) / drag.scale
    this.send(drag.key, drag.from + pixels * (max - min) / (this.face?.compact ? 136 : 220))
  }
  private stop(event: PointerEvent) {
    if (this.gesture?.id === event.pointerId) this.gesture = undefined
  }
  private send(key: Grip, value: number) {
    const [, min, max] = controls[key]
    const next = Math.round(limit(value, min, max) * 100) / 100
    if (next !== this.settings[key]) emit(this, 'tune', { [key]: next } satisfies Partial<Settings>)
  }
  private key(event: KeyboardEvent, key: Grip) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const [, min, max] = controls[key], step = event.shiftKey ? .01 : .1, at = this.settings[key]
    const to = { ArrowRight: at + step, ArrowUp: at + step, ArrowLeft: at - step, ArrowDown: at - step, Home: min, End: max }[event.key]
    if (to === undefined) return
    event.preventDefault()
    event.stopPropagation()
    this.send(key, to)
  }

  protected override render() {
    const s = this.settings, face = this.face
    if (!s || !face) return
    return html`<canvas id="art" role="img" aria-label="Section through the falls: crest, sheet, plume and return spray"></canvas>
      <canvas id="spray" aria-hidden="true"></canvas>
      ${hasJapanese() ? html`<span lang="ja" aria-hidden="true" style=${face.compact
        ? `top:${face.base + 14}px;right:34px;font-size:34px`
        : `top:${face.base - 47}px;right:44px;font-size:${face.lerp(20, 39)}px`}>滝を、浴びろ。</span>` : ''}
      ${names.map((key) => {
        const [name, min, max] = controls[key], [x, y] = gripAt(key, s, face), { turn, help } = grips[key]
        return html`<div class="grip" role="slider" tabindex="0" data-grip=${key} ?data-compact=${face.compact}
          style=${`left:${x.toFixed(1)}px;top:${y.toFixed(1)}px`}
          aria-label=${name + ' on the picture'} aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${s[key]}
          aria-valuetext=${displayValue(key, s[key])} aria-description=${help + ' Arrow keys move it, Shift moves it finely.'}
          @pointerdown=${(e: PointerEvent) => this.start(e, key)} @pointermove=${this.move}
          @pointerup=${this.stop} @pointercancel=${this.stop} @lostpointercapture=${this.stop}
          @keydown=${(e: KeyboardEvent) => this.key(e, key)}>
          <i></i><svg viewBox="0 0 24 24" aria-hidden="true" style=${`rotate:${turn}deg`}><path d="M0 12L7 5V10.3H17V5L24 12L17 19V13.7H7V19Z"/></svg>
          <b aria-hidden="true">${name}&ensp;${displayValue(key, s[key])}</b>
        </div>`
      })}`
  }
}
customElements.define('curtain-section', CurtainSection)
