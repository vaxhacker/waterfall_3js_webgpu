import { knobHost, knobKey, knobPosition } from '@waterfallsim/studio/ui/knob-response'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { guard } from 'lit/directives/guard.js'
import { cycleChanged, cycleMs, cycleName, cycleTime } from '@waterfallsim/studio/ui/lfo-clock'
import { clockRatio, dialNumber } from '@waterfallsim/studio/ui/setting-step'
import { indexedSelect, selectField } from '@waterfallsim/sdk/controls/select'
import { beatTime, studioBeats } from '@waterfallsim/studio/ui/studio-options'
import { mistbankOptions } from '@waterfallsim/studio/scene/mistbank-design'
import { mistTiming } from '@waterfallsim/studio/ui/mistbank-timing'
import { logarithmicDial } from '@waterfallsim/sdk/parameters/dials'
import { findMarks, type ControlMarks } from '@waterfallsim/studio/ui/control-marks'
import { ControlScene } from '@waterfallsim/studio/ui/control-scene'
import { concealed, onceShown } from '@waterfallsim/studio/ui/concealed'
import { emit } from '@waterfallsim/studio/ui/events'
import { closestAround } from '@waterfallsim/studio/ui/titled-face'
export { emit } from '@waterfallsim/studio/ui/events'
import { isMacro, macroKeys } from '@waterfallsim/studio/scene/macro-dials'
import { macroLabel, macros } from '@waterfallsim/studio/scene/macros'
import { desktopFor } from '@waterfallsim/studio/scene/desktops'
import { isChoice, isSwitch, settingEditor, settingLabel, sliderLabel, type TextSetting } from '@waterfallsim/studio/ui/catalog'
import '@waterfallsim/studio/ui/face-picker'
import { numberEditor } from '@waterfallsim/studio/ui/number-editors'
import '@waterfallsim/studio/ui/precise-value'
import '@waterfallsim/studio/ui/gate-steps'
import type { DialOptions, PreciseValue } from '@waterfallsim/studio/ui/precise-value'
export type { DialOptions } from '@waterfallsim/studio/ui/precise-value'
import { ParameterRoutes, routeSockets } from '@waterfallsim/studio/ui/parameter-routes'
export { lfoColors } from '@waterfallsim/studio/ui/parameter-routes'
import focusStyles from './styles/focus.css'
import rotaryStyles from './styles/rotary.css'
import { DialGesture } from '@waterfallsim/studio/ui/dial-gesture'
import '@waterfallsim/studio/ui/beat-strip'
import '@waterfallsim/studio/ui/dial-switch'
import '@waterfallsim/studio/ui/face-picker'
import '@waterfallsim/studio/ui/picture-choice'
import { valveModels } from '@waterfallsim/studio/scene/valve-design'
import { rhythmChoices, studioDiagrams } from '@waterfallsim/studio/ui/studio-diagrams'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import dressedStyles from './styles/dressed-slider.css'
import type { ControlStyle, LabelStyle, Wallpaper } from '@waterfallsim/studio/scene/macro-look'
import { isKnob } from '@waterfallsim/studio/ui/control-face'
import '@waterfallsim/studio/ui/tape-label'
import { liquidSwatches } from '@waterfallsim/studio/ui/liquid-swatches'
import samples from './styles/selection-swatches.css'
import selectStyles from './styles/select.css'
import settingsStyles from './styles/settings.css'
import switchStyles from './styles/switch.css'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { LitElement, html, nothing, type TemplateResult, type PropertyDeclarations, type PropertyValues } from 'lit'
import { advice } from '@waterfallsim/studio/ui/advice'
import { automatic, displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { controls, defaults, lfoDials, palette, themes, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { assignable } from '@waterfallsim/studio/scene/modulation'
import { onlyMovesWithScene } from '@waterfallsim/studio/scene/slides'
import { icon, type Icon } from '@waterfallsim/studio/ui/icons'

/** Settings a common control can edit. A few are one short text that only their own window writes. */
export type SettingKey<T> = { [K in Exclude<keyof Settings, TextSetting>]: Settings[K] extends T ? K : never }[Exclude<keyof Settings, TextSetting>]
export type Field = SettingKey<number | string | boolean> | TextSetting

/** A drawn control and label for a slider. The range input, the exact value,
 * the routes and the spoken name are the same with or without it. */
export interface SliderDress {
  control: ControlStyle
  label: LabelStyle
  /** The wallpaper behind it. */
  wall?: Wallpaper
  /** Set into a panel that lends its material. A plain window keeps its own slider. */
  inlaid: boolean
  /** Names the scene and the control, so its tape is always the same strip. */
  seed: string
}

/** @fires hold-setting when a hand takes the slider and when it lets go */
export class FlowSlider extends ParameterRoutes {
  static override properties: PropertyDeclarations = {
    dialOptions: { attribute: false },
    rotary: {type:Boolean, reflect:true}, direct: {type:Boolean}, idleHint: {}, dress: { attribute: false }, caption: {},
    stepLabels: { attribute: false }, text: {}, live: {type:Number}, count: {type:Number}, hint: {},
  }
  private readonly gestures = new SceneGesture(this)
  declare rotary: boolean
  declare dialOptions?: DialOptions | undefined
  declare dress?: SliderDress | undefined
  /** Shorter text for a narrow face. The full label stays the name. */
  declare caption?: string
  declare idleHint?: string
  /** The value in words, where its number says little. */
  declare text?: string
  declare stepLabels?: readonly string[]
  /** What automation makes of the value right now. The figure shows it, except
   * while the slider is held: then it shows what is being set. */
  declare live?: number | undefined
  /** See PreciseValue. The slider then moves by one whole thing at a time. */
  declare count?: number
  /** Says what this control does when the setting's own help would mislead. */
  declare hint?: string
  /** A painted control can share the panel’s routing strip with its neighbors. */
  declare direct?: boolean
  private readonly refreshResponse = () => {
    // Scale and direction change the face or tip. Throw changes affect the next
    // gesture directly, without invalidating every dial in an open rack.
    const octaves = this.responseHost?.response?.octaves
    const motion = this.responseHost?.response?.motion
    if (octaves !== this.octaves || motion !== this.motion) this.requestUpdate()
    this.motion = motion
    this.octaves = octaves
  }
  private motion: string | undefined
  private octaves: boolean | undefined
  private responseHost?: ReturnType<typeof knobHost>
  override connectedCallback() {
    super.connectedCallback()
    this.responseHost = knobHost(this)
    this.octaves = this.responseHost?.response?.octaves
    this.motion = this.responseHost?.response?.motion
    this.responseHost?.addEventListener('change', this.refreshResponse)
    if (this.hasUpdated) this.requestUpdate()
  }
  override disconnectedCallback() {
    this.responseHost?.removeEventListener('change', this.refreshResponse)
    super.disconnectedCallback()
  }
  private readonly hand = new DialGesture(this, this.gestures, () => this.param)
  /** The way an arrow key that is down moves the value. */
  private arrow = 0

  /** Tells the window around it that the range has the keyboard, for a window
   * that draws the range itself. Focus that moves inside this slider is not
   * heard outside. */
  private readonly focused = ({ type, target }: FocusEvent) => {
    this.toggleAttribute('data-focus', type === 'focus' && (target as Element).matches(':focus-visible'))
  }

  private sliderHint() {
    if (this.sources && controls[this.param] === lfoDials.division) {
      const ms = cycleMs(this.param, this.sources)
      if (ms !== undefined) return `${cycleName(this.sources[this.param])} · ${cycleTime(ms)} per cycle. ${advice[this.param]}`
    }
    if (!this.sources || !isMacro(this.param)) return advice[this.param]
    const targets = macros(this.sources)[macroKeys.indexOf(this.param)]?.targets ?? []
    const labels = targets.slice(0, 3).map(({ key }) => sliderLabel(key))
    const more = targets.length > labels.length ? ` and ${targets.length - labels.length} more` : ''
    const summary = labels.length ? `Moves ${labels.join(', ')}${more}.` : 'No sliders assigned yet.'
    return `${summary} In Macros (K), use the sliders button beside this fader to edit assignments.`
  }
  static override styles = [...super.styles, rotaryStyles, dressedStyles]
  private told?: string
  /** The hint follows a macro’s targets or a clock’s effective tempo. */
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (super.shouldUpdate(changed)) return true
    if (isMacro(this.param)) return this.sliderHint() !== this.told
    const before = changed.get('sources')
    return !!(before && this.sources && controls[this.param] === lfoDials.division &&
      cycleChanged(this.param, before, this.sources))
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    // A loaded visit survives changes to the settings and routes. Only a
    // slider outside an editor needs the older route and value heuristic.
    const away = changed.has('value') && Math.abs(this.value - (this.hand.value ?? this.value)) > controls[this.param][3] / 2
    const other = changed.has('sources') && changed.get('sources')?.routes !== this.sources?.routes
    if (!changed.has('param') && changed.has('scene') && this.scene && this.hand.follows(this.scene)) return
    if (changed.has('scene') || changed.has('param') || (!this.scene && away && (other || onlyMovesWithScene(this.param)))) {
      this.gestures.retire()
      this.hand.reset()
      this.arrow = 0
    }
  }
  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed)
    const { dress } = this
    if (!changed.has('dress')) return
    if (dress) {
      this.setAttribute('dressed', isKnob(dress.control) ? 'knob' : dress.inlaid ? 'slider' : 'name')
      this.setAttribute('lettering', dress.label)
    } else for (const name of ['dressed', 'lettering']) this.removeAttribute(name)
  }
  protected override render() {
    const [name, low, high, fine, unit] = controls[this.param], { count, dialOptions } = this
    const bounds = dialOptions?.range
    const [min, max, step] = bounds ?? [count ? Math.ceil(low * count) / count : low, high, count ? 1 / count : fine] as const
    const label = this.label ?? name
    // A different mode can narrow the usable range. Leave saved values
    // intact until edited, including exact values between rotary steps.
    const bounded = (v: number) => Math.max(min, Math.min(max, v))
    const saved = this.hand.value ?? this.value
    const value = bounds ? bounded(saved) : saved
    const division = this.rotary && controls[this.param] === lfoDials.division
    const logSteps = division ? Math.log2(max / min) : logarithmicDial(this.param) ? 1000 : 0
    const fraction = (v: number) => logSteps ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min)
    const { dress } = this
    const drawn = !!dress && isKnob(dress.control)
    const turning = this.rotary || drawn
    const domain = { min, max, step, preserveOffset: !!bounds, unit: /Eq(?:Side)?[A-H]Q$|MidQ$/.test(this.param) ? 'Q' : unit }
    const pct = turning && !logSteps && this.responseHost?.response ? knobPosition(value, domain, this.responseHost.response) : fraction(value)
    const digits = String(fine).split('.')[1]?.length ?? 0
    const words = (amount: number) => division ? clockRatio(amount) : this.stepLabels?.[Math.round(amount - low)] ?? (amount < 0 && (this.param === 'diveShafts' || this.param === 'diveParticles')
      ? 'Linked' : automatic(this.param, amount) ? 'Auto' : dialNumber(this.param, amount, digits) + (unit === '%' || unit === '×' ? '' : ' ') + unit)
    const display = this.text ?? words(value)
    const live = this.live === undefined || this.hand.value !== undefined ? undefined : words(this.live)
    const tune = (amount: number) => {
      const tuned = Number(bounded(amount).toFixed(digits))
      this.hand.move(tuned)
      emit(this, 'tune', { [this.param]: tuned })
    }
    const set = (event: Event) => {
      const x = (event.target as HTMLInputElement).valueAsNumber
      const next = Number((logSteps ? min * (max / min) ** (x / logSteps) : x).toFixed(digits))
      // One notch of a logarithmic slider can be finer than its step. An
      // arrow key must still move it.
      const way = logSteps && next === value ? this.arrow : 0
      tune(next + way * step)
    }
    const mappable = assignable(this.param) && (!this.direct || !!this.mask)
    const routing = mappable && (this.rotary || !this.compact || this.mapping)
      ? this.routeRow(label, this.rotary)
      : nothing
    this.told = this.sliderHint()
    const description = this.idleHint ?? this.hint ?? this.told
    const resets = turning || isMacro(this.param)
    const doubleClick = dialOptions?.exactOnDoubleClick ? 'enter an exact value' : isMacro(this.param) ? 'center' : 'reset'
    const motion = this.responseHost?.response?.motion
    const direction = motion === 'vertical' ? 'Drag vertically' : motion === 'horizontal' ? 'Drag horizontally'
      : motion === 'circle' || motion === 'twice' ? 'Turn clockwise to increase' : 'Drag up or right'
    const hint = turning
      ? `${description} ${direction}. Hold Shift for fine changes. Double-click to ${doubleClick}.`
      : resets ? `${description} Double-click to center.` : description
    const start = (e: PointerEvent) => {
      const position = logSteps ? (v: number) => Math.round(fraction(v) * logSteps)
        : bounds ? value : (e.currentTarget as HTMLInputElement).valueAsNumber
      const relative = !turning && !!this.responseHost?.response?.slider
      this.hand.press(e, value, turning || relative ? position : undefined, relative ? 'slider' : 'dial')
    }
    const wheel = (e: WheelEvent) => this.hand.wheel(e)
    const input = html`<input
        part="track"
        id="v"
        data-knob-unit=${!logSteps ? domain.unit : nothing}
        type="range"
        min=${logSteps ? 0 : min}
        max=${logSteps || max}
        step=${logSteps ? 1 : step}
        .value=${String(logSteps ? Math.round(pct * logSteps) : value)}
        aria-label=${this.caption ? label : nothing}
        aria-valuetext=${division ? cycleName(value) :
          this.hand.value === undefined ? display : display + ' · Manual hold'}
        ?disabled=${!!this.idleHint}
        data-tip=${this.idleHint ?? hint}
        aria-description=${this.idleHint ?? (live === undefined ? hint : `Saved ${display}. Live ${live}. ${hint}`)}
        style="--fill:${pct * 100}%"
        @input=${set}
        @pointerdown=${start}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          if (!this.hand.key(e, value)) return
          if (!division && knobKey(e.currentTarget as HTMLElement, e, this.hand.value ?? value, domain, tune)) return
          const way = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key.startsWith('Arrow') ? -1 : 0
          if (logSteps) {
            this.arrow = way
            // Between octave detents start on the side opposite the motion.
            // Native arrow movement will land exactly on the desired stop.
            if (division && way && !e.defaultPrevented) {
              const input = e.currentTarget as HTMLInputElement
              input.valueAsNumber = way > 0 ? Math.floor(pct * logSteps + 1e-9) : Math.ceil(pct * logSteps - 1e-9)
            }
          }
          // Native ranges round their starting number to the coarser grid.
          // Step from the exact value instead, e.g. 0.01 + 0.04 = 0.05.
          else if (bounds && way && !e.defaultPrevented) {
            e.preventDefault()
            const origin = this.hand.value ?? value
            const next = bounded(origin + way * step)
            if (next !== origin) tune(next)
          }
        })}
        @keyup=${inputDispatcher.focused(logSteps ? (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) this.arrow = 0 } : nothing)}
        @focus=${this.focused}
        @blur=${this.focused}
        @pointermove=${turning || this.responseHost ? (e: PointerEvent) => this.hand.turn(e) : nothing}
        @lostpointercapture=${turning || this.responseHost ? this.hand.end : nothing}
        @wheel=${drawn || (turning && this.responseHost?.response) ? wheel : nothing}
        @dblclick=${dialOptions?.exactOnDoubleClick
          ? () => this.renderRoot.querySelector<PreciseValue>('precise-value')?.edit()
          : resets ? () => emit(this, 'tune', { [this.param]: defaults[this.param] }) : nothing}
      />`
    return html`<div class="row" part="row">
        <label part="label" data-tip=${description} for="v"><span>${this.caption ?? label}</span>${
          dress?.label === 'Masking tape' ? html`<tape-label .text=${label} .seed=${dress.seed}></tape-label>` : nothing}</label>
        <precise-value .scene=${this.scene} .dialOptions=${dialOptions} part="value" ?inert=${!!this.idleHint} .param=${this.param} .value=${value} .text=${display} .live=${live} .count=${count} .label=${label}></precise-value>
        ${!mappable || this.rotary ? nothing : this.compact ? this.mapButton(label) : routing}
        <slot></slot>
      </div>
      ${this.rotary ? html`<div class="rotor" part="knob" style=${'--turn:' + pct * 270 + 'deg'}>
        <span class="wheel" part="wheel"></span>${input}
      </div>` : drawn ? html`<control-face .kind=${dress.control} .wall=${dress.wall} .at=${pct}>${input}</control-face>` : input}
      ${this.compact || this.rotary ? routing : nothing} ${mappable && this.editing ? this.amountEditor(label) : nothing}`
  }
}
customElements.define('flow-slider', FlowSlider)

// Label and value stay plain text. Browsers with native customizable lists
// can paint the actual caption, paper and accent beside each theme name.
const windowSamples = new Map<string, string>(themes.map(name => {
  const desktop = desktopFor(name)
  const {glassTint, glassSaturation, accentHue, roundness} = palette(name)
  const face = `hsl(${glassTint} ${glassSaturation}% ${desktop?.paper ?? 12}%)`
  const bar = desktop?.bar ?? `hsl(${accentHue} 83% 68%)`
  const ink = (desktop?.paper ?? 12) < 50 ? '#fffa' : '#000a'
  const chip = `linear-gradient(${ink},${ink}) 4px 11px/12px 2px no-repeat,` +
    `linear-gradient(transparent 6px,${face} 6px),${bar}`
  return [name, `--option-window:${chip};--option-radius:${Math.round(roundness / 3)}px`]
}))

export class FlowSelect extends LitElement {
  static override properties = { label: {}, field: {}, value: {}, options: { attribute: false }, compact: { type: Boolean } }
  declare compact?: boolean
  declare label: string
  declare field: SettingKey<string> | Parameter
  declare value: string | number
  declare options: readonly string[]
  static override styles = [focusStyles, selectStyles, samples]
  private get swatches() {
    return this.field === 'liquid' || this.field === 'liquidB' || this.field === 'liquidC' || this.field === 'liquidD'
      ? liquidSwatches : undefined
  }
  private readonly option = (o: string) => {
    const paint = this.field === 'theme' ? windowSamples.get(o) : this.swatches?.[o]
    const name = this.swatches && o === 'Liquid metal' ? (this.compact ? 'Mercury' : 'Mercury · Liquid metal') : o
    return html`<option value=${o} .selected=${o === this.value} style=${paint ?? nothing}>${name}</option>`
  }
  private choices() {
    if (this.field !== 'theme') return this.options.map(this.option)
    const groups = new Map<string, string[]>()
    for (const value of this.options) {
      const key = desktopFor(value)?.group ?? 'Glass'
      const list = groups.get(key) ?? []
      list.push(value)
      groups.set(key, list)
    }
    return Array.from(
      groups,
      ([label, list]) => html`<optgroup label=${label}>${list.map(this.option)}</optgroup>`,
    )
  }
  protected override render() {
    const { field, label, value } = this
    const select = { id: 'v', label, hint: advice[field] }
    const choose = (next: string | number) => emit(this, 'tune', { [field]: next })
    return html`<div class="row">
        <label part="label" data-tip=${advice[this.field]} for="v">${this.label}</label><slot></slot>
      </div>
      <div class="input" part="input" data-tip=${advice[this.field]}>
        ${this.swatches ? html`<span aria-hidden="true" class="liquid-drop" style=${this.swatches[String(value)]}></span>` : nothing}
        ${typeof value === 'number' && !isChoice(field)
          ? indexedSelect(select, this.options, Math.round(value), choose, controls[field][1])
          : selectField({ ...select, swatches: !!this.swatches, themes: field === 'theme' }, this.choices(), choose)}${icon('down', 16)}
      </div>`
  }
}
customElements.define('flow-select', FlowSelect)

// Keep the controls in the owning panel's shadow root so layout, focus and
// composed tune/map-lfo events work the same in standalone and nested panels.
export abstract class SettingsPanel extends LitElement {
  /** Shared Studio panels may be several shadow roots below their owning desk. */
  protected get allowsFileImports() {
    return !closestAround(this, '[data-internal-sources]')
  }

  static override properties: PropertyDeclarations = {
    settings: { attribute: false },
    editVisit: { attribute: false },
    pins: { attribute: false },
    compactSliders: { type: Boolean },
    localDials: { type: Boolean },
  }
  declare settings: Settings
  declare editVisit?: object | undefined
  declare pins: readonly Field[] | undefined
  declare compactSliders?: boolean
  declare localDials?: boolean

  static override styles = [...foundation, switchStyles, settingsStyles]

  protected override shouldUpdate(changed: PropertyValues<this>) {
    // Keep the live value on the editor even while its window is folded.
    // Authoring, scene and transport changes still run their normal hooks.
    if (this.hasUpdated && changed.size === 1 && changed.has('settings')) {
      const frame = this.parentElement
      if ((frame?.localName === 'studio-window' || frame?.localName === 'desktop-window') && concealed(frame)) {
        if (!this.wake) {
          this.wake = onceShown(frame, () => {
            this.wake = undefined
            this.requestUpdate()
          })
        }
        return false
      }
    }
    return true
  }
  private wake: MutationObserver | undefined
  private controlScene: ControlScene | undefined
  protected marks: ControlMarks | undefined
  override connectedCallback() {
    super.connectedCallback()
    this.controlScene = ControlScene.find(this)
    this.marks = this.findMarks()
    this.marks?.join(this)
  }
  /** Buttons from a surrounding view, beside each pin. */
  protected findMarks() {
    return findMarks(this)
  }
  override disconnectedCallback() {
    this.controlScene = undefined
    this.marks?.leave(this)
    this.marks = undefined
    this.wake?.disconnect()
    this.wake = undefined
    super.disconnectedCallback()
  }

  protected control(key: Field, alias?: string) {
    const label = alias || (isMacro(key) ? macroLabel(this.settings, key) : settingLabel(key))
    const editor = settingEditor(key)
    switch (editor.kind) {
      case 'structured': {
        const summary = displayValue(key, this.settings[key])
        return html`<div class="toggle-row"><span class="field-name">${label}</span>
          ${this.directEdits ? html`<output aria-label=${label}>${summary}</output>`
            : html`<button class="link" data-setting=${key} aria-label=${`${label}, open ${editor.app}`} aria-description=${advice[key]}
              @click=${() => emit(this, 'open-apps', key)}>${summary} · ${editor.app} ↗</button>`}</div>`
      }
      case 'select': return this.select(label, editor.key, editor.options)
      case 'switch': return this.toggle(label, editor.key)
      default: return this.numeric(editor, label)
    }
  }
  protected tune(patch: Partial<Settings>) {
    emit(this, 'tune', patch)
  }

  protected pin(field: Field, label: string): unknown {
    if (!this.pins) return nothing
    const pin = this.pinButton(field, label, this.pins)
    return this.marks ? html`<span class="beside">${this.marks.draw(field, label)}${pin}</span>` : pin
  }
  private pinButton(field: Field, label: string, pins: readonly Field[]) {
    const pinned = pins.includes(field)
    const action = (pinned ? 'Unpin ' : 'Pin ') + label
    return html`<button
      class="pin"
      aria-label=${action}
      aria-description=${pinned ? 'Remove this shortcut from Favorites.' : 'Keep this control in Favorites across scenes.'}
      aria-pressed=${pinned}
      @click=${(e: Event) => emit(e.currentTarget as Element, 'pin-setting', field)}
    >
      ${icon('pin', 15)}
    </button>`
  }

  /** Summarize structured values here. Numeric controls always offer their first connection. */
  protected get directEdits(): boolean { return false }

  /** Off-state devices may audition defaults before the first committed edit. */
  protected get dialValues(): Settings { return this.settings }
  protected get sliderVisit() { return this.editVisit }
  /** Sound editors present a live scene and keep an authored snapshot.
   * Only the latter is a safe starting point for a relative movement. */
  protected writtenFor(settings: Settings) { return this.controlScene?.base(settings) ?? settings }
  protected get writtenDials(): Settings { return this.writtenFor(this.settings) }

  /** Cache a bank of controls between live frames. A new visit must reach
   * the controls even if it reused the same settings and pins. */
  protected guardControls(inputs: readonly unknown[], draw: () => unknown) {
    return guard([this.sliderVisit, this.settings, this.writtenDials, this.pins, this.compactSliders, ...inputs], draw)
  }

  protected slider(key: Parameter, label: string = controls[key][0], action?: TemplateResult, rotary: boolean | DialOptions = false, idleHint?: string,
    dress?: SliderDress, live?: number) {
    return this.numeric(numberEditor(key), label, action, rotary, idleHint, dress, live)
  }

  private numeric(editor: ReturnType<typeof numberEditor>, label: string, action?: TemplateResult,
    rotary: boolean | DialOptions = false, idleHint?: string, dress?: SliderDress, live?: number): TemplateResult {
    const { key } = editor
    const stepLabels = typeof rotary === 'object' ? rotary.labels : undefined
    // The oscillator face turns in octaves. Its pinned row still offers
    // all 128 quarter-beat positions on the shared rhythm strip.
    if (!(rotary && controls[key] === lfoDials.division) && studioBeats(key))
      return this.beatStrip(key, label, this.settings, idleHint)
    if (editor.kind === 'indexed' && stepLabels?.length !== editor.options.length) {
      if (editor.options === mistbankOptions.audioMistClock || editor.options === mistbankOptions.audioMistFeel)
        return this.indexed(key, label, idleHint)
      return this.select(label, key, editor.options)
    }
    if (editor.kind === 'switch') return this.toggle(label, key)
    const dials = this.dialValues
    const now = dials[key]
    const saved = dials === this.settings ? this.writtenDials[key] : now
    const moved = live ?? (now !== saved ? now : undefined)
    const compact = this.compactSliders ?? !!this.pins
    if (editor.kind === 'steps') return html`<div class="toggle-row">
      <span class="field-name">${label}</span>${this.routing(key, label)}</div>
      <gate-steps .field=${key} .label=${label} .value=${saved}></gate-steps>`
    if (editor.kind === 'number') return html`<div class="number-entry" ?data-rotary=${rotary} data-setting=${key}
      data-idle-hint=${idleHint ?? nothing} data-tip=${idleHint ?? advice[key]}>
      <span class="field-name">${label}</span>
      <precise-value entry tabindex="-1" .scene=${this.sliderVisit} ?inert=${!!idleHint} .param=${key} .label=${label}
        .value=${saved} .text=${displayValue(key, saved)}
        .live=${moved === undefined ? undefined : displayValue(key, moved)}></precise-value>
      ${action}${this.routing(key, label, !rotary && compact)}
    </div>`
    return html`<flow-slider
      .direct=${!!this.localDials}
      .scene=${this.sliderVisit}
      .param=${key}
      .label=${label}
      .dress=${dress}
      .rotary=${!!rotary}
      .dialOptions=${typeof rotary === 'object' ? rotary : undefined}
      .idleHint=${idleHint}
      .stepLabels=${stepLabels}
      ?data-stepped=${stepLabels && stepLabels.length > 1}
      style=${stepLabels && stepLabels.length > 1 ? `--dial-step:${270 / (stepLabels.length - 1)}deg` : nothing}
      .compact=${!!rotary || compact}
      .mask=${this.settings.routes[key] ?? 0}
      .amounts=${this.settings.routeAmounts?.[key]}
      .ranges=${this.settings.routeRanges?.[key]}
      .sources=${this.settings}
      .value=${saved}
      .live=${moved}
      >${action}${this.pin(key, label)}</flow-slider
    >`
  }

  protected routing(key: Parameter, label = controls[key][0], compact = false) {
    if (this.localDials) return html``
    return routeSockets(this.settings, key, label, this.sliderVisit, compact, this.pin(key, label))
  }
  /** A stepped numeric setting, with the same mapping and pin controls as
   * its continuous counterpart. Selection applies the setting immediately. */
  protected indexed(key: Parameter, label: string, idle?: string, diagrams?: readonly TemplateResult[]) {
    const editor = numberEditor(key)
    if (editor.kind !== 'indexed') return this.control(key, label)
    const { options } = editor
    if (studioBeats(key)) return this.beatStrip(key, label, this.settings, idle)
    if (options === mistbankOptions.audioMistClock || options === mistbankOptions.audioMistFeel)
      return mistTiming(key, label, this.settings, this.writtenDials, this.sliderVisit, this.routing(key, label)) ?? html``
    const selected = Math.round(this.writtenDials[key])
    if (diagrams && diagrams.length === editor.options.length) {
      const choose = (event: CustomEvent<string>) => {
        event.stopPropagation()
        const index = editor.options.indexOf(event.detail)
        if (index >= 0 && index !== selected) this.tune({ [key]: index })
      }
      return html`<div class="device-choice">
        <div class="sketched" data-tip=${idle ?? advice[key]}>${label}
          <face-picker .label=${label} .setting=${key} .value=${editor.options[selected]}
            .hint=${idle ?? advice[key]} @choose=${choose}
            .options=${guard([diagrams, editor.options], () => editor.options.map((name, i) =>
              ({ id: name, label: name, diagram: diagrams[i] })))}></face-picker>
        </div>
        ${this.routing(key, label)}
      </div>`
    }
    const rhythm = rhythmChoices(options)
    const pictures = rhythm ? undefined : studioDiagrams(options)
    if (rhythm || pictures) {
      const choose = (event: CustomEvent<string>) => {
        event.stopPropagation()
        const index = options.indexOf(event.detail)
        if (index >= 0 && index !== selected) this.tune({ [key]: index })
      }
      if (rhythm) return html`<div class="device-choice rhythm-choice" data-choices=${rhythm.length}>
        <span data-tip=${idle ?? advice[key]}>${label}</span>
        <picture-choice style=${`--columns:${rhythm.length}`} .label=${label} .setting=${key} .value=${options[selected]}
          .hint=${idle ?? advice[key]} .options=${rhythm} @choose=${choose}></picture-choice>
        ${this.routing(key, label)}
      </div>`
      return html`<div class="device-choice">
        <div class="sketched" data-tip=${idle ?? advice[key]}>${label}
          <face-picker ?data-valve=${options === valveModels} .label=${label} .setting=${key} .value=${options[selected]}
            .hint=${idle ?? advice[key]} .options=${pictures} @choose=${choose}></face-picker>
        </div>
        ${this.routing(key, label)}
      </div>`
    }
    return html`<div class="device-choice">
      <label data-tip=${idle ?? advice[key]}>${label}
        ${indexedSelect({ label, hint: idle ?? advice[key], setting: key }, editor.options, selected,
          value => this.tune({ [key]: value }), controls[key][1])}
      </label>
      ${this.routing(key, label)}
    </div>`
  }
  protected dial(key: Parameter, label: string, options?: DialOptions) {
    return this.slider(key, label, undefined, options ?? true)
  }

  /** An on/off setting in the place of a dial, for a row of dials. */
  protected dialSwitch(key: Parameter, label: string = controls[key][0]) {
    const { routes, routeAmounts, routeRanges } = this.settings
    return html`<dial-switch .direct=${!!this.localDials} .scene=${this.sliderVisit} .param=${key} .label=${label}
      .value=${this.writtenDials[key]} .mask=${routes[key] ?? 0} .amounts=${routeAmounts?.[key]}
      .ranges=${routeRanges?.[key]} .sources=${this.settings}>${this.pin(key, label)}</dial-switch>`
  }

  protected beatStrip(key: Parameter, label: string, live = this.settings, idle?: string) {
    const scale = studioBeats(key)
    if (!scale) return this.slider(key, label)
    return html`<beat-strip .scene=${this.sliderVisit} .param=${key} .label=${label}
      .value=${this.writtenDials[key]} .live=${live[key]} .scale=${scale} .ms=${beatTime(key, scale, live)}
      .hint=${advice[key]} .idle=${idle}>${this.routing(key, label)}</beat-strip>`
  }

  protected sliders(...keys: Parameter[]) {
    return keys.map((key) => this.slider(key))
  }

  protected select(label: string, field: SettingKey<string> | Parameter, options: readonly string[], compact = false) {
    const indexed = !isChoice(field)
    return html`<flow-select
      ?compact=${compact}
      .label=${label}
      .field=${field}
      .options=${options}
      .value=${indexed ? this.writtenDials[field] : this.settings[field]}
      >${indexed ? this.routing(field, label) : this.pin(field, label)}</flow-select
    >`
  }

  protected toggle(label: string, field: SettingKey<boolean> | Parameter, options: { icon?: Icon; text?: boolean } = {}) {
    const numeric = !isSwitch(field)
    const on = numeric ? this.writtenDials[field] >= 0.5 : this.settings[field]
    // Start the edit inside the panel so local Undo can observe it before the scene changes.
    const toggle = html`<button
      class=${options.text ? 'toggle' : 'toggle with-switch'}
      aria-label=${label}
      data-setting=${field}
      data-tip=${advice[field]}
      aria-description=${advice[field]}
      aria-pressed=${on}
      @click=${(event: Event) => emit(event.currentTarget as Element, 'tune', { [field]: numeric ? Number(!on) : !on })}
    >
      ${options.icon ? icon(options.icon, 19) : nothing} ${label}
      ${options.text ? html`<span>${on ? 'On' : 'Off'}</span>` : html`<span class="switch"></span>`}
    </button>`
    return this.pins || numeric
      ? html`<div class="toggle-row">${toggle}${numeric ? this.routing(field, label) : this.pin(field, label)}</div>`
      : toggle
  }
}
