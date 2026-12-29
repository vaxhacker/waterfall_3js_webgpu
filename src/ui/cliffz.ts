import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { formationKeys } from '@waterfallsim/studio/ui/cliffz-app'
import { drawSection } from '@waterfallsim/studio/ui/cliffz-landscape'
import { type Formation, type Handle, handles, limit, markers, moved, sectionHeight, sectionWidth } from '@waterfallsim/studio/ui/cliffz-section'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import styles from './styles/cliffz.css'

const captions = { rockHeight: 'Height', rockWidth: 'Width', rockTilt: 'Tilt', mineralHeight: 'Tide line' }
type Drag = {
  key: Handle
  start: Settings
  scene: object | undefined
  pointer: number
  x: number
  y: number
  value: number
}

/** Sketch a change first. Rebuilding the banks on every pointer event would
 * stall the main scene. A release makes a single edit, like setting a value. */
export class CliffzStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    scene: { attribute: false }, live: { attribute: false }, preview: { type: Boolean },
  }
  declare scene?: object
  declare live?: Settings
  declare preview?: boolean
  private drag: Drag | undefined
  private last = ''
  private readonly resize = new ResizeObserver(() => this.paint())

  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
    window.addEventListener('blur', this.cancel)
  }
  override disconnectedCallback() {
    this.cancel()
    this.resize.disconnect()
    window.removeEventListener('blur', this.cancel)
    super.disconnectedCallback()
  }

  private get drawing(): Formation {
    const s = this.live ?? this.settings, d = this.drag
    // A live frame can inherit most of its values from the authored scene.
    return d ? Object.assign(Object.create(s) as Formation, { [d.key]: d.value }) : s
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (this.drag && !this.current(this.drag)) this.drag = undefined
  }
  protected override updated() { this.paint() }
  private paint() {
    const canvas = this.renderRoot?.querySelector('canvas')
    if (!canvas) return
    const scale = Math.min(2, devicePixelRatio || 1)
    const width = Math.round(canvas.clientWidth * scale), height = Math.round(canvas.clientHeight * scale)
    if (!width || !height) return
    const s = this.drawing
    const key = [width, height, ...formationKeys.map(k => s[k])].join(',')
    if (key === this.last) return
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    drawSection(canvas, s)
    this.last = key
  }

  private current(d: Drag) {
    return !this.preview && this.scene === d.scene && this.settings[d.key] === d.start[d.key]
  }
  private start(e: PointerEvent, key: Handle) {
    if (this.preview || this.drag || e.button !== 0 || !e.isPrimary) return
    const button = e.currentTarget as HTMLElement
    button.setPointerCapture(e.pointerId)
    button.focus({ preventScroll: true })
    this.drag = { key, pointer: e.pointerId, x: e.clientX, y: e.clientY,
      scene: this.scene, start: this.settings, value: this.settings[key] }
    this.requestUpdate()
  }
  private move(e: PointerEvent) {
    const d = this.drag
    if (!d || d.pointer !== e.pointerId) return
    const box = this.renderRoot.querySelector('canvas')!.getBoundingClientRect()
    if (!box.width || !box.height || !this.current(d)) return this.cancel()
    const next = moved(d.key, d.start, (e.clientX - d.x) * sectionWidth / box.width, (e.clientY - d.y) * sectionHeight / box.height)
    if (next === d.value) return
    d.value = next
    this.requestUpdate()
  }
  private finish(e: PointerEvent) {
    this.move(e)
    const d = this.drag
    if (!d || d.pointer !== e.pointerId) return
    this.cancel()
    if (d.value !== this.settings[d.key]) this.tune({ [d.key]: d.value })
  }
  private readonly cancel = () => {
    if (!this.drag) return
    this.drag = undefined
    this.requestUpdate()
  }
  private lost(e: PointerEvent) {
    if (e.pointerId === this.drag?.pointer) this.cancel()
  }
  private keydown(e: KeyboardEvent, key: Handle) {
    if (this.preview) return
    if (e.key === 'Escape' && this.drag) {
      e.stopPropagation()
      e.preventDefault()
      this.cancel()
      return
    }
    if (this.drag || e.metaKey || e.ctrlKey || e.altKey) return
    const [, min, max, step] = controls[key], value = this.settings[key]
    const direction = key === 'rockWidth' ? -1 : 1
    const delta = step * (e.shiftKey ? 10 : 1)
    const keys: Record<string, number> = {
      Home: min, End: max, ArrowUp: value + delta, ArrowDown: value - delta,
      ArrowLeft: value - delta * direction, ArrowRight: value + delta * direction,
    }
    if (!Object.hasOwn(keys, e.key)) return
    e.stopPropagation()
    e.preventDefault()
    const next = limit(key, keys[e.key]!)
    if (next !== value) this.tune({ [key]: next })
  }

  private marker(key: Handle, position: ReturnType<typeof markers>[Handle], value: number) {
    const { x, y, dy } = position
    const [name, min, max] = controls[key], active = this.drag?.key === key
    return html`<button type="button" class="handle" data-drag=${key} role="slider"
      style=${`left:${x / sectionWidth * 100}%;top:${y / sectionHeight * 100}%`}
      ?data-active=${active} ?disabled=${this.preview} aria-label=${`Shape ${name.toLowerCase()}`}
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${value} aria-valuetext=${displayValue(key, value)}
      aria-orientation=${dy ? 'vertical' : 'horizontal'}
      @pointerdown=${(e: PointerEvent) => this.start(e, key)}
      @pointermove=${this.move} @pointerup=${this.finish}
      @lostpointercapture=${this.lost} @pointercancel=${this.lost}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.keydown(e, key))}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M9 8l-4 4 4 4m6-8 4 4-4 4"/></svg>
      <span>${captions[key]} ${displayValue(key, value)}</span>
    </button>`
  }
  private adjuster(key: typeof formationKeys[number]) {
    const d = this.drag
    return html`<div class="adjuster" ?data-sketch=${d?.key === key}>
      ${d?.key === key ? this.slider(key, controls[key][0], undefined, false, undefined, undefined, d.value) : this.slider(key)}
    </div>`
  }
  protected override render() {
    const s = this.drawing, points = markers(s)
    return html`<div class="panel">
      <div class="section">
        <canvas aria-hidden="true"></canvas>
        <h2>${appTitles.cliffz}</h2>
        ${handles.map(key => key === 'mineralHeight' && !s.efflorescence
          ? nothing : this.marker(key, points[key], s[key]))}
      </div>
      <div class="caption"><svg viewBox="0 0 26 16" aria-hidden="true"><path d="M1 14 8 3l4 6 5-8 8 13ZM8 3l1 8 3-2m5-8 2 10 3-2"/></svg>
        Drag the markers to shape both banks.</div>
      <div class="controls">
        <section aria-label="Formation"><h3>Formation</h3>
          ${formationKeys.slice(0, 5).map(key => this.adjuster(key))}
        </section>
        <section aria-label="Minerals"><h3>Minerals</h3>
          ${formationKeys.slice(5).map(key => this.adjuster(key))}
          <p>${s.efflorescence ? 'The tide line limits how high crystals grow.' : 'Raise Efflorescence to reveal mineral deposits.'}</p>
        </section>
      </div>
    </div>`
  }
}
customElements.define('cliffz-studio', CliffzStudio)
