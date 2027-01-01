import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { Color, SRGBColorSpace } from 'three'
import { parseHex } from '@waterfallsim/studio/scene/color'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { colorHold } from '@waterfallsim/studio/ui/color-panel'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import {
  fromHsl, hueGuide, hueSlice, paintSlice, toHsl, toOKLCH, type ColorPoint, type OKLCH,
} from '@waterfallsim/studio/ui/perceptual-color'
import styles from './styles/color-plane.css'
export type { ColorPoint } from '@waterfallsim/studio/ui/perceptual-color'

const limit = (value: number) => Math.min(1, Math.max(0, value))
const guide = 'Right increases chroma up to the sRGB limit for this lightness and hue. Up increases lightness. Drag or use arrows. Shift + arrows adjusts finely.'
const coordinates = {
  l: ['Lightness', 'L %', 100, 0.1],
  c: ['Chroma', 'C', 0.4, 0.001],
  h: ['Hue', 'h °', 360, 0.1],
} as const

/** A single editable color. Only the display uses OKLCH. The same three
 * scene controls receive all edits, so existing routes stay attached. */
export class ColorPlane extends LitElement {
  static override styles = [...foundation, styles, colorHold]
  static override properties = {
    scene: { attribute: false },
    channels: { attribute: false },
    base: { attribute: false },
    subject: {},
    hue: { type: Number },
    saturation: { type: Number },
    lightness: { type: Number },
    hueOnly: { type: Boolean, reflect: true, attribute: 'hue-only' },
    folded: { type: Boolean, reflect: true },
    notice: { state: true },
  }
  declare scene?: object | undefined
  declare channels?: readonly [Parameter, Parameter, Parameter]
  declare base?: Settings
  declare subject: string
  declare hue: number
  declare saturation: number
  declare lightness: number
  declare hueOnly?: boolean
  /** Only the swatch, which opens the system picker, and its HEX field. */
  declare folded?: boolean
  declare private notice: string | undefined
  private point: OKLCH = { l: 0, c: 0, h: 0 }
  private ratio = 0
  private active = ''
  private draft: string | undefined
  private frame?: ImageData
  private drawn = -1
  private readonly gestures = new SceneGesture(this)
  private readonly hands = new HeldSettings(this, this.gestures)
  private binding = {}

  private get saved(): ColorPoint {
    if (!this.base || !this.channels) return this
    const [h, s, l] = this.channels
    return { hue: this.base[h], saturation: this.base[s], lightness: this.base[l] }
  }
  // Keep the cursor live. Relative input, hue rotation and locked coordinates
  // use the written color, including its last chosen hue on a neutral.
  private writtenPoint() {
    const color = this.saved
    if (color.hue === this.hue && color.saturation === this.saturation && color.lightness === this.lightness)
      return { point: this.point, ratio: this.ratio }
    const fallback = toOKLCH(fromHsl({ hue: color.hue, saturation: 100, lightness: 50 })).h
    const point = toOKLCH(fromHsl(color), fallback)
    const max = hueSlice(point.h).extent(point.l)
    return { point, ratio: max ? limit(point.c / max) : color.saturation / 100 }
  }

  // The three HSL channels are one color in perceptual coordinates.
  private begin(event: PointerEvent | KeyboardEvent) {
    if (!this.channels || !this.base) return true
    const base = this.base
    return this.channels.every(key => event instanceof KeyboardEvent
      ? this.hands.key(event, key, base[key]) : this.hands.press(event, key, base[key]))
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    const rgb = fromHsl(this)
    this.active = '#' + rgb.getHexString(SRGBColorSpace)
    if (changes.has('subject') || changes.has('scene')) {
      this.gestures.retire()
      this.binding = {}
      this.draft = this.notice = undefined
      this.ratio = 0
      this.point.h = toOKLCH(fromHsl({hue: this.hue, saturation: 100, lightness: 50})).h
    }
    if (this.hueOnly) return
    this.point = toOKLCH(rgb, this.point.h)
    const max = hueSlice(this.point.h).extent(this.point.l)
    // Preserve the horizontal position at black and white, where chroma
    // is zero throughout the entire row. Keep the last hue on gray too.
    if (max > 0) this.ratio = limit(this.point.c / max)
  }
  protected override updated() {
    const canvas = this.renderRoot.querySelector('canvas')
    const hue = Math.round(this.point.h * 10) / 10
    if (!canvas || hue === this.drawn) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    this.drawn = hue
    this.frame ??= ctx.createImageData(canvas.width, canvas.height)
    paintSlice(this.frame, hue)
    ctx.putImageData(this.frame, 0, 0)
  }

  private select(rgb: Color) {
    const next = toHsl(rgb)
    if (this.hueOnly && !next.saturation) {
      this.notice = 'Gray has no hue.'
      return
    }
    // Store the existing scene hue on achromatic colors. Rounding the
    // displayed RGB to 8 bits here would cause drift during a long drag.
    if (next.saturation < 0.00001) next.hue = this.saved.hue
    if (this.channels) {
      const [h, s, l] = this.channels
      this.hands.move(h, next.hue)
      this.hands.move(s, next.saturation)
      this.hands.move(l, next.lightness)
    }
    emit(this, 'edit-color', next)
  }
  private move(l: number, fraction: number, h = this.point.h) {
    const slice = hueSlice(h)
    this.notice = undefined
    this.ratio = limit(fraction)
    this.point.h = h
    const light = limit(l)
    this.select(slice.at(light, this.ratio * slice.extent(light)))
    this.requestUpdate()
  }
  private paint(event: PointerEvent) {
    const field = event.currentTarget as HTMLElement
    if (event.type === 'pointerdown') {
      if (event.button !== 0 || event.ctrlKey || !this.begin(event)) return event.preventDefault()
      field.setPointerCapture(event.pointerId)
      field.focus({ preventScroll: true })
    }
    if (!field.hasPointerCapture(event.pointerId)) return
    const rect = field.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const x = (event.clientX - rect.left) / rect.width
    const y = (rect.bottom - event.clientY) / rect.height
    const { point, ratio } = this.writtenPoint()
    this.move(event.altKey ? point.l : y, event.shiftKey ? ratio : x, point.h)
  }
  private nudge(e: KeyboardEvent) {
    const delta = e.shiftKey ? 0.001 : 0.01
    const vertical = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
    const horizontal = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!vertical && !horizontal && e.key !== 'Home' && e.key !== 'End') return
    e.preventDefault()
    e.stopPropagation()
    if (!this.begin(e)) return
    const { point, ratio } = this.writtenPoint()
    this.move(point.l + vertical * delta, e.key === 'Home' ? 0 : e.key === 'End' ? 1 : ratio + horizontal * delta, point.h)
  }

  private coordinate(key: keyof OKLCH) {
    const [name, unit, max, step] = coordinates[key]
    const digits = key === 'c' ? 4 : 2
    const value = ((key === 'l' ? 100 : 1) * this.point[key]).toFixed(digits)
    return html`<label>${unit}<input type="number" min="0" max=${max} step=${step}
      aria-label=${this.subject + ' OKLCH ' + name.toLowerCase()} .value=${value}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.key(e, value))}
      @change=${(e: Event) => {
        const input = e.currentTarget as HTMLInputElement
        if (!input.isConnected) return
        const n = input.valueAsNumber
        if (Number.isFinite(n) && n >= 0 && n <= max) {
          const point = { ...this.writtenPoint().point, [key]: key === 'l' ? n / 100 : n }
          const slice = hueSlice(point.h)
          const cap = slice.extent(point.l)
          this.notice = point.c > cap + 0.00001 ? 'Chroma limited to ' + cap.toFixed(4) : undefined
          this.point.h = point.h
          this.select(slice.at(point.l, Math.min(point.c, cap)))
          this.requestUpdate()
        } else this.notice = name + ' needs 0–' + max + '.'
        input.value = value
      }}></label>`
  }
  private key(e: KeyboardEvent, initial: string) {
    e.stopPropagation()
    const field = e.currentTarget as HTMLInputElement
    if (e.key === 'Escape') {
      field.value = initial
      this.draft = undefined
      this.notice = undefined
    }
    if (e.key === 'Enter' || e.key === 'Escape') field.blur()
  }
  private hex(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    if (!input.isConnected) return
    this.notice = undefined
    this.draft = input.value
    const hex = parseHex(input.value)
    const complete = hex && input.value.trim().replace(/^#/, '').length === 6
    if (e.type === 'input' && !complete) return
    if (hex && hex !== this.active) this.select(new Color(hex))
    if (e.type === 'change') {
      if (!hex) this.notice = 'Use 3 or 6 HEX digits.'
      this.draft = undefined
      input.value = this.active
    }
  }
  private swatch() {
    const hint = this.hueOnly ? 'Only hue is used.' : 'The color updates immediately.'
    return keyed(this.binding, html`<div class="swatch">
      <input type="color" aria-label=${this.subject + ' color picker'} .value=${this.active}
        aria-description=${'Choose a color in the system picker. ' + hint}
        @input=${(e: Event) => {
          if (!(e.currentTarget as HTMLInputElement).isConnected) return
          this.notice = this.draft = undefined
          this.select(new Color((e.currentTarget as HTMLInputElement).value))
        }} />
      <input type="text" autocomplete="off" spellcheck="false" maxlength="7"
        aria-label=${this.subject + ' HEX'} .value=${this.draft ?? this.active}
        aria-description=${'Type six HEX digits or press Enter for three. Escape cancels incomplete input. ' + hint}
        @input=${this.hex} @change=${this.hex} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.key(e, this.active))} />
    </div>`)
  }
  protected override render() {
    if (this.hueOnly || this.folded) return html`${this.swatch()}${this.notice ? html`<small role="status">${this.notice}</small>` : nothing}`
    const { l, c, h } = this.point
    const cap = hueSlice(h).extent(l)
    return html`<div class="picker" role="group" aria-label=${this.subject + ' perceptual color'}>
      <div class="paint">
        <div class="field" tabindex="0" role="slider" aria-label=${this.subject + ' chroma and lightness'}
          aria-valuemin="0" aria-valuemax="100" aria-valuenow=${(100 * this.ratio).toFixed(1)}
          aria-valuetext=${'Chroma ' + c.toFixed(4) + ', lightness ' + (100 * l).toFixed(1) + '%'}
          data-tip=${guide} aria-description=${guide}
          style=${'--x:' + this.ratio * 100 + '%;--y:' + l * 100 + '%;--ink:' + this.active}
          @pointerdown=${this.paint} @pointermove=${this.paint} @keydown=${inputDispatcher.focused(this.nudge)}>
          <canvas width="384" height="192" aria-hidden="true"></canvas>
        </div>
        <input class="hues" type="range" min="0" max="360" step="0.1" .value=${String(h)}
          style=${'--spectrum:linear-gradient(90deg,' + hueGuide + ')'}
          aria-label=${this.subject + ' hue strip'} aria-valuetext=${h.toFixed(1) + '°'}
          aria-description="Rotate the hue while keeping the current lightness and relative chroma."
          @pointerdown=${(e: PointerEvent) => { if (!this.begin(e)) e.preventDefault() }}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
            if (/^(Arrow|Home|End|Page)/.test(e.key) && this.begin(e))
              (e.currentTarget as HTMLInputElement).valueAsNumber = this.writtenPoint().point.h
          })}
          @input=${(e: Event) => {
            const { point, ratio } = this.writtenPoint()
            this.move(point.l, ratio, (e.currentTarget as HTMLInputElement).valueAsNumber)
          }}/>
      </div>
      <div class="values">
        ${this.swatch()}
        ${keyed(this.binding, html`<div class="numbers">${this.coordinate('l')}${this.coordinate('c')}${this.coordinate('h')}</div>`)}
        <small role="status" data-tip="The field runs from gray to the most vivid sRGB color at this lightness and hue.">
          ${this.notice ?? ('OKLCH · sRGB · C ≤ ' + cap.toFixed(4))}
        </small>
      </div>
    </div>`
  }
}
customElements.define('color-plane', ColorPlane)
