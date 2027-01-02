import { appTitles } from '@waterfallsim/studio/app/app-titles'
/**
 * The window of the WF-33: four sounds, the field with its stick, the
 * path the stick can take, and eight faders.
 */
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, type PropertyValues } from 'lit'
import type { Wf33Reading } from '@waterfallsim/studio/scene/wf33'
import {
  type Wf33Element, type Wf33Key, wf33, wf33BarsOf, wf33PathAt, wf33Paths, wf33SoundAt, wf33Sounds,
} from '@waterfallsim/studio/scene/wf33-design'
import { wf33Blend, wf33Way } from '@waterfallsim/studio/scene/wf33-path'
import { wf33Drawing } from '@waterfallsim/studio/scene/wf33-tables'
import { emit } from '@waterfallsim/studio/ui/events'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-base'
import '@waterfallsim/studio/ui/maker-mark'
import { stripStatus } from '@waterfallsim/studio/ui/monitor-status'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import '@waterfallsim/studio/ui/precise-value'
import styles from './styles/wf33.css'
import '@waterfallsim/studio/ui/vector-field'
import type { FieldCorner, FieldPlace } from '@waterfallsim/studio/ui/vector-field'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

type Fader = readonly [key: Wf33Key, label: string]
const axes = [['audioWf33X', 'Left–right'], ['audioWf33Y', 'Down–up']] as const
const groups: readonly { title: string; keys: readonly Fader[] }[] = [
  { title: 'Out', keys: [['audioWf33', 'Volume']] },
  { title: 'Path', keys: [['audioWf33Size', 'Size'], ['audioWf33Bars', 'Length']] },
  { title: 'Tone', keys: [['audioWf33Bright', 'Dark–bright'], ['audioWf33Attack', 'Attack'], ['audioWf33Release', 'Release']] },
  { title: 'Space', keys: [['audioWf33Chorus', 'Chorus'], ['audioWf33Width', 'Width']] },
]

const routable = [
  ['audioWf33Sound', 'Sound'], ['audioWf33Path', 'Path'], ...axes, ...groups.flatMap(group => group.keys),
] as const
const centerHint = 'Return the stick to the center. Its path keeps running around the new position.'

// ── Drawings ────────────────────────────────────────────────────────────

/** One cycle of an element, as it sounds when a note begins. */
function cycleOf(element: Wf33Element) {
  // One turn here means one carrier cycle. With a 3.5 ratio the modulator
  // completes three and a half turns, so Glass returns to zero but the next cycle
  // bends the other way. Both phases repeat after two turns.
  const points = 96
  const values = Array.from({ length: points + 1 }, (_, i) => {
    const at = i / points
    if ('table' in element) return wf33Drawing(element.table, at)
    return Math.sin(2 * Math.PI * at + element.bend * Math.sin(2 * Math.PI * element.ratio * at))
  })
  // Scaling by each drawing's own sampled peak gives all four shapes the same
  // 18-unit height above or below the centre, regardless of the gain in the mix.
  const top = Math.max(...values.map(Math.abs))
  return values.map((v, i) => `${i ? 'L' : 'M'}${((100 * i) / points).toFixed(1)} ${(20 - (18 * v) / top).toFixed(1)}`).join('')
}
const cornersOf = wf33Sounds.map(({ corners }) => {
  let drawn: readonly FieldCorner[] | undefined
  return () => (drawn ??= corners.map((element) => ({ name: element.name, wave: cycleOf(element) })))
})

/** The shape of every path, once, at full size. */
const ways = wf33Paths.map((_, path) => {
  if (!path) return []
  const at = new Float64Array(2)
  return Array.from({ length: 160 }, (_, i): FieldPlace => {
    wf33Way(path, i / 160, at)
    return [at[0]!, at[1]!]
  })
})
const pathIcons = ways.map((way) => way.length
  ? `${way.map(([right, up], i) => `${i ? 'L' : 'M'}${(12 + 8.5 * right).toFixed(1)} ${(12 - 8.5 * up).toFixed(1)}`).join('')}Z`
  : 'M12 12h.1')
function position(value: number) {
  const amount = Math.round(value * 100)
  return amount > 0 ? `+${amount}` : String(amount)
}
const clamp = (value: number) => Math.max(-1, Math.min(1, value))
const stickAxes = ['audioWf33X', 'audioWf33Y'] as const

export class Wf33Studio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { stick: { state: true }, state: { state: true }, waking: { state: true } }
  /** Where the voice has the stick now. */
  private declare stick: FieldPlace | undefined
  declare readTime?: () => number
  private readonly path = new Float64Array(2)
  private drawing?: { x: number; y: number; size: number; path: number; points: FieldPlace[] }
  private declare state: Wf33Reading['state'] | undefined
  /** Pressed while the app's sound was off: lit until it runs. */
  private declare waking: boolean
  private readonly held = new HeldSettings(this, this.gestures)
  private readonly blend = new Float64Array(4)
  private wakeTimer = 0
  private startedAt = -Infinity

  constructor() {
    super()
    this.waking = false
    new VisibleMeter(this, 33, () => !!this.running && this.settings.audioWf33 > 0, () => {
      const voice = this.readVoice?.() as Wf33Reading | undefined
      this.state = voice?.state
      // The voice reuses its own pair of numbers.
      const s = this.settings
      const path = wf33PathAt(s)
      // Music renders this receiver from MIDI. Its song clock is available
      // even though the scene's voice is absent.
      let position = voice?.stick
      if (!position && this.readTime && path && s.audioWf33Size) {
        wf33Way(path, (this.readTime() * s.audioTempo / (240 * wf33BarsOf(s))) % 1, this.path)
        const [x, y] = this.center()
        const size = s.audioWf33Size / 100
        position = [clamp(x + size * this.path[0]!), clamp(y + size * this.path[1]!)]
      }
      if (position?.[0] !== this.stick?.[0] || position?.[1] !== this.stick?.[1])
        this.stick = position && [position[0], position[1]]
    }, () => { this.stick = undefined })
  }
  override disconnectedCallback() {
    clearTimeout(this.wakeTimer)
    this.waking = false
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (changed.has('scene')) {
      clearTimeout(this.wakeTimer)
      this.startedAt = -Infinity
      this.waking = false
      this.stick = undefined
      this.state = undefined
    }
    this.followVolume('audioWf33', this.own.audioWf33)
    if (this.running) this.waking = false
  }

  // ── Sounds ────────────────────────────────────────────────────────────

  /** What keeps it from being heard, or nothing. */
  private get blocked() { return stripStatus(this.settings, this.running || this.waking, 'Wf33', 'Strip') }
  /** Enable this sound at the current master level. Press the lit one to stop. */
  private press(index: number, clicks: number) {
    // The browser can recognize a double click even if a long paint delayed its delivery.
    if (clicks > 1) return
    const s = this.settings
    if ((this.running || this.waking) && this.voiceOn('audioWf33') && wf33SoundAt(s) === index) {
      // Keep the short guard for two independent taps as well.
      if (performance.now() - this.startedAt < 600) return
      this.tune(this.switchOff('audioWf33'))
      return
    }
    this.startedAt = performance.now()
    this.editOwn({
      audioWf33Sound: index,
      ...this.bringBack('audioWf33', wf33Sounds[index]!.name),
    })
    if (this.running || this.waking) return
    this.waking = true
    clearTimeout(this.wakeTimer)
    this.wakeTimer = window.setTimeout(() => { this.waking = false }, 2000)
    emit(this, 'wake-voice', 'Wf33')
  }
  private sounds() {
    const s = this.settings
    const playing = (this.running || this.waking) && this.voiceOn('audioWf33') ? wf33SoundAt(s) : -1
    return html`<div class="sounds" role="group" aria-label="Sound" data-setting="audioWf33Sound">
      ${wf33Sounds.map(({ name, hint }, i) => html`<button type="button" aria-pressed=${i === playing}
        data-tip=${hint} aria-description=${`${hint} Press again to turn it off.`}
        @click=${(e: MouseEvent) => this.press(i, e.detail)}>
        <span aria-hidden="true">0${i + 1}</span>${name}</button>`)}
    </div>`
  }

  // ── Stick and path ────────────────────────────────────────────────────

  private center(): FieldPlace {
    return [
      (this.modulated('audioWf33X') ? this.settings : this.own).audioWf33X / 100,
      (this.modulated('audioWf33Y') ? this.settings : this.own).audioWf33Y / 100,
    ]
  }
  private field() {
    const s = this.settings
    // A drag starts from the scene's own place. The path runs round the live one.
    const live = this.center()
    const [x, y] = live
    const size = s.audioWf33Size / 100
    const path = wf33PathAt(s)
    const previous = this.drawing
    if (!previous || previous.x !== x || previous.y !== y || previous.size !== size || previous.path !== path) {
      const points = size ? (ways[path] ?? []).map(([right, up]): FieldPlace =>
        [clamp(x + size * right), clamp(y + size * up)]) : []
      this.drawing = { x, y, size, path, points }
    }
    return html`<vector-field .corners=${cornersOf[wf33SoundAt(s)]?.() ?? []} .base=${this.own} .axes=${stickAxes}
      .scene=${this.sliderVisit} .now=${this.stick ?? live} .way=${this.drawing!.points} ?on=${s.audioWf33 > 0 && !this.blocked}
      hint="Drag toward a corner to bring out its voice. Double-click the grip to center the blend."></vector-field>`
  }
  private paths() {
    const path = wf33PathAt(this.settings)
    return html`<div class="paths" role="group" aria-label="Path of the stick" data-setting="audioWf33Path">
      ${wf33Paths.map(({ name, hint }, i) => html`<button type="button" aria-pressed=${i === path} data-tip=${hint}
        aria-description=${hint} @click=${() => this.editOwn({ audioWf33Path: i })}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${pathIcons[i] ?? ''}/></svg>${name}</button>`)}
    </div>`
  }

  // A full-width native range under each scale keeps the whole strip touchable.
  private fader(key: Wf33Key, label: string, idle?: string) {
    const [, min, max, step] = wf33.controls[key]
    const amount = this.held.value(key, this.own[key])
    const describe = (value: number) => key === 'audioWf33Bars' && Math.round(value) === 1
      ? '1 bar' : displayValue(key, Math.round(value))
    const text = describe(amount)
    const live = amount === this.settings[key] || this.held.holding(key) ? undefined : describe(this.settings[key])
    const axis = key === 'audioWf33X' ? 'X' : key === 'audioWf33Y' ? 'Y' : ''
    const hint = idle ?? `${wf33.advice[key]} Drag the cap or tap the scale. Double-click to reset.`
    return html`<div class="fader" ?data-idle=${!!idle} ?data-bipolar=${min < 0}>
      <label for=${key} data-tip=${hint}>${axis || (key === 'audioWf33Bright' ? 'Bright' : label)}</label>
      <div class="lane">
        <input type="range" id=${key} data-setting=${key} min=${min} max=${max} step=${step}
          .value=${String(amount)} aria-label=${label} aria-valuetext=${text} ?disabled=${!!idle}
          aria-orientation=${axis ? 'horizontal' : 'vertical'} aria-description=${hint} data-tip=${hint}
          @pointerdown=${(e: PointerEvent) => this.held.press(e, key, amount)}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.held.key(e, key, amount))}
          @blur=${() => this.held.end(key)}
          @input=${(e: Event) => {
            const value = (e.currentTarget as HTMLInputElement).valueAsNumber
            this.held.move(key, value)
            this.tune({ [key]: value })
          }}
          @dblclick=${() => this.tune({ [key]: wf33.defaults[key] })}>
      </div>
      <precise-value .scene=${this.sliderVisit} .param=${key} .label=${label}
        .value=${amount} .text=${text} .live=${live} ?inert=${!!idle}></precise-value>
    </div>`
  }

  private group({ title, keys }: (typeof groups)[number]) {
    const s = this.settings
    const still = title === 'Path' && !wf33PathAt(s) && !s.routes.audioWf33Path
      ? 'The stick stays in its place. Choose a path to use this.' : undefined
    return html`<fieldset style=${`--count:${keys.length}`}><legend>${title}</legend>
      ${keys.map(([key, label]) => this.fader(key, label, still))}</fieldset>`
  }

  private display() {
    const s = this.settings
    const voice = wf33SoundAt(s)
    const on = (this.running || this.waking) && this.voiceOn('audioWf33')
    const destination = this.outputs.destination
    const label = !on ? 'Off' : this.blocked || (!destination ? 'Muted' : destination === 'stream' ? 'Stream' : wf33Paths[wf33PathAt(s)]?.name)
    const [x, y] = this.stick ?? this.center()
    wf33Blend(x, y, this.blend)
    return html`<div class="display" role="group" aria-label="Vector display" data-tip="The bars show the blend from the top left to the bottom right, one row at a time.">
      ${this.state === 'unavailable' && s.audioWf33 ? 'This browser cannot play it.' : html`
        <div class="program"><b>0${voice + 1}</b> ${wf33Sounds[voice]?.name}
          <span>${label}</span></div>
        <div class="position" aria-hidden="true">
          <span>X ${position(x)}</span><span>Y ${position(y)}</span>
          <div class="blend">${Array.from(this.blend, gain => html`<i style=${`--mix:${Math.round(gain * 6)}`}></i>`)}</div>
        </div>`}
    </div>`
  }

  openSetting() { this.showRouting(false) }

  protected override render() {
    return this.faces(appTitles.wf33, html`<article aria-label="${appTitles.wf33} vector synthesizer">
      <header>
        <div class="model">
          <h1>${appTitles.wf33}<svg viewBox="0 0 184 35" aria-hidden="true">
            <g transform="translate(7 1) skewX(-10)" stroke="currentColor" fill="none" stroke-width="2">
              <path d="M1 1H11L14 23L20 1H31L37 23L40 1H50L43 32H31L25 13L20 32H8Z"/>
              <path d="M54 1H88V8H64V14H85V21H64V32H54Z"/>
            </g>
            <g fill="currentColor" transform="translate(7 1) skewX(-10)">
              <path d="M89 14H103V20H89Z"/>
              <path id="three" d="M106 1H131Q140 1 140 8V11Q140 16 135 17Q140 18 140 22V25Q140 32 131 32H106V25H128Q130 25 130 23V22Q130 20 128 20H111V14H128Q130 14 130 12V10Q130 8 128 8H106Z"/>
              <use href="#three" x="37"/>
            </g>
          </svg></h1>
          <p>Dynamic vector synthesis</p>
        </div>
        ${this.display()}
        ${this.sounds()}
      </header>
      ${this.field()}
      ${this.paths()}
      <div class="axes">
        ${axes.map(([key, name]) => this.fader(key, name))}
        <button type="button" data-tip=${centerHint} aria-description=${centerHint}
          @click=${() => this.editOwn({ audioWf33X: 0, audioWf33Y: 0 })}>Center</button>
      </div>
      <section class="bank">${groups.map(group => this.group(group))}</section>
      <footer><maker-mark></maker-mark></footer>
    </article>`, routable)
  }
}
customElements.define('wf33-studio', Wf33Studio)
