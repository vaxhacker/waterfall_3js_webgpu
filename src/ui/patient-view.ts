import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, LitElement, nothing, type PropertyValues, svg } from 'lit'
import { farthestTurn, faceParts, facePlace, faceTop, type FaceLook } from '@waterfallsim/studio/graphics/face-view'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/face-glass'
import { faceHandles, type Handle, leversOf, pullHandle } from '@waterfallsim/studio/ui/face-pull'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { arrowStep, PressDrag, snap } from '@waterfallsim/studio/ui/press-drag'
import styles from './styles/patient-view.css'

/** The face looks a little past the visitor. */
const usual = .3

const back = 'M62 640V376Q64 300 140 290 270 272 400 290 476 300 478 376V640'
/** The back is upholstered in channels, each with a light of its own. */
const channels = Array.from({ length: 8 }, (_, i) => {
  const y = 276 + 46 * i
  return svg`<path class="channel" clip-path="url(#back)" d=${`M50 ${y + 14}Q270 ${y - 8} 490 ${y + 14}V${y + 60}Q270 ${y + 38} 50 ${y + 60}Z`}/>`
})
const room = svg`<svg class="chair" viewBox="0 0 540 620" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <clipPath id="back"><path d=${`${back}Z`}/></clipPath>
    <linearGradient id="vinyl" y2="1" x2="0"><stop stop-color="#1c7461"/><stop offset=".22" stop-color="#4bb39b"/><stop offset=".6" stop-color="#258672"/><stop offset="1" stop-color="#0b4236"/></linearGradient>
    <linearGradient id="round"><stop stop-color="#04261e" stop-opacity=".62"/><stop offset=".2" stop-color="#04261e" stop-opacity="0"/><stop offset=".8" stop-color="#04261e" stop-opacity="0"/><stop offset="1" stop-color="#04261e" stop-opacity=".62"/></linearGradient>
    <linearGradient id="chrome" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".38" stop-color="#b9c7c2"/><stop offset=".52" stop-color="#66766f"/><stop offset=".75" stop-color="#d3deda"/><stop offset="1" stop-color="#fbfffd"/></linearGradient>
  </defs>
  <path class="post" d="M196 300V150h12V300ZM332 300V150h12V300Z"/>
  <path class="rest" d="M158 176Q156 128 208 122 270 114 332 122 384 128 382 176V214Q380 246 270 248 160 246 158 214Z"/>
  ${channels}
  <path class="round" d=${back}/><path class="piping" d=${back}/>
  ${[1, -1].map((side) => svg`<g transform=${`translate(270 0) scale(${side} 1)`}><path class="post" d="M213 520h15V640h-15Z"/>
    <path class="arm" d="M182 508Q182 488 204 487H262Q284 488 284 508T262 529H204Q182 528 182 508Z"/><path class="light" d="M196 496Q230 490 270 496"/></g>`)}
</svg>`
const lamp = svg`<svg class="lamp" viewBox="0 0 300 84" aria-hidden="true">
  <defs><linearGradient id="dish" y2="1"><stop stop-color="#f8fdfb"/><stop offset=".45" stop-color="#a9dcc7"/><stop offset="1" stop-color="#5fa88e"/></linearGradient>
    <radialGradient id="glass" cy=".25"><stop stop-color="#fff"/><stop offset=".7" stop-color="#fff6cf"/><stop offset="1" stop-color="#f3dc9a"/></radialGradient></defs>
  <path class="tube" d="M150 26V-20"/><path class="dish" d="M56 52Q60 14 118 8H182Q240 14 244 52Z"/>
  <ellipse class="ring" cx="150" cy="53" rx="98" ry="15"/><ellipse cx="150" cy="55" rx="84" ry="10.500" fill="url(#glass)"/>
</svg>`

/** The face in a dentist's chair, drawn by the scene's own mesh, with handles
 * on the parts that a hand can move. A drag beside them turns the head, which
 * belongs to this picture alone.
 *
 * The handles take the pointer only. Give each setting its own slider for the keyboard.
 * @fires tune the settings that change */
export class PatientView extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, watchVideo: { attribute: false }, resting: { type: Boolean, reflect: true }, vacant: { type: Boolean },
    turn: { state: true }, top: { state: true }, held: { state: true },
  }
  /** What the handles set. */
  declare settings: Settings
  /** The settings right now, with automation on top. The picture shows these. */
  declare live?: Settings | undefined
  declare watchVideo?: VideoFeed | undefined
  /** The scene has no face, so there is nothing to pull. */
  declare resting: boolean
  /** Nobody sits in the chair, so it has no handles either. */
  declare vacant: boolean
  declare private turn: number
  /** The height that fits into the picture. It follows the crown once the hand lets go. */
  declare private top: number
  /** The handle in the hand. */
  declare private held: Handle | undefined
  private readonly pull = new PressDrag()
  private box = { width: 540, height: 620 }
  private frame = 0

  constructor() {
    super()
    observeSize(this, (entries) => {
      const { width, height } = entries.at(-1)!.contentRect
      if (!width || !height) return
      this.box = { width, height }
      this.requestUpdate()
    })
    this.resting = this.vacant = false
    this.turn = usual
    this.top = 0
  }
  override disconnectedCallback() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    // The handle leaves before it hears the pointer come up.
    if (this.resting) this.drop()
    if (!changes.has('settings')) return
    const wanted = faceTop(this.settings)
    if (!this.top) this.top = wanted
    else if (!this.held && Math.abs(wanted - this.top) > .005) this.ease()
  }
  /** Steps back, or closer, over a moment. */
  private ease() {
    if (this.frame || !this.isConnected) return
    let before = performance.now()
    const step = (now: number) => {
      const wanted = faceTop(this.settings), rest = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.exp((before - now) / 90)
      before = now
      this.top = wanted + (this.top - wanted) * rest
      this.frame = 0
      if (this.held) return
      if (Math.abs(wanted - this.top) > .005) this.frame = requestAnimationFrame(step)
      else this.top = wanted
    }
    this.frame = requestAnimationFrame(step)
  }

  private get facing(): FaceLook { return { turn: this.turn, top: this.top } }
  private look(turn: number) { this.turn = snap(turn, -farthestTurn, farthestTurn, .01) }
  private readonly swing = (event: PointerEvent) => {
    const { turn } = this
    this.pull.start(event, { move: (across) => this.look(turn + across / this.box.width * 2), undo: () => this.look(turn) })
  }
  private readonly keys = (event: KeyboardEvent) => {
    if (this.pull.escape(event)) return
    const step = arrowStep(event)
    if (!step && event.key !== 'Home') return
    event.preventDefault()
    this.look(step ? this.turn + step[0] * .05 : usual)
  }
  private grab(event: PointerEvent, handle: Handle) {
    if (this.resting) return
    const start = this.settings, { width, height } = this.box, levers = leversOf(handle, start, this.facing, width, height)
    const set = (patch: Partial<Settings>) => {
      const now = this.settings
      const changed = Object.entries(patch).filter(([key, value]) => now[key as Parameter] !== value)
      if (changed.length) emit(this, 'tune', Object.fromEntries(changed))
    }
    this.held = handle
    this.pull.start(event, {
      move: (across, down) => set(pullHandle(handle, start, levers, across, down)),
      undo: () => set(Object.fromEntries(Object.keys(handle.moves).map((key) => [key, start[key as Parameter]]))),
    })
  }
  /** Lets go of a handle and puts nothing back. For a scene that is no longer the same. */
  drop() {
    if (!this.held) return
    this.pull.drop()
    this.held = undefined
  }
  private readonly release = (event: PointerEvent) => {
    if (event.type === 'pointercancel') this.pull.cancel(event)
    else this.pull.end(event)
    this.held = undefined
    if (Math.abs(faceTop(this.settings) - this.top) > .005) this.ease()
  }
  /** What a handle sets, in the words of the sliders. */
  private reading({ name, moves }: Handle) {
    const keys = Object.keys(moves) as Parameter[]
    return html`${name}<b>${keys.map((key) => displayValue(key, this.settings[key])).join(' · ')}</b>`
  }
  protected override render() {
    const { pull, settings: s, facing, box: { width, height } } = this, parts = faceParts(s)
    const degrees = Math.round(this.turn * 180 / Math.PI)
    return html`${room}<div class="beam"></div>
      <face-glass .watchVideo=${this.watchVideo} .settings=${this.live ?? s} .facing=${facing} label="The face with your settings"></face-glass>
      ${lamp}
      <div class="hand" role="slider" tabindex="0" aria-label="Turn the head" aria-valuemin=${-54} aria-valuemax=${54} aria-valuenow=${degrees}
        aria-valuetext=${degrees ? `${Math.abs(degrees)}° ${degrees > 0 ? 'right' : 'left'}` : 'Straight ahead'} aria-description="The arrow keys turn it. The scene stays as it is."
        @keydown=${inputDispatcher.focused(this.keys)} @pointerdown=${this.swing} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}></div>
      ${this.resting || this.vacant ? nothing : faceHandles.map((handle) => {
        const { x, y } = facePlace(parts[handle.part], facing, width / height)
        return html`<div class="grip" data-part=${handle.part} aria-hidden="true" ?data-held=${this.held === handle}
          style=${`left:${(100 * x).toFixed(2)}%;top:${(100 * y).toFixed(2)}%`}
          @pointerdown=${(event: PointerEvent) => this.grab(event, handle)} @pointermove=${pull.move} @pointerup=${this.release} @pointercancel=${this.release}
          ><i></i><span>${this.reading(handle)}</span></div>`
      })}`
  }
}
customElements.define('patient-view', PatientView)
