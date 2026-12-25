/**
 * The window of the WATERFALL-33: three sounds, the field with its stick, the
 * path the stick can take, and a few sliders.
 */
import { html, type PropertyValues } from 'lit'
import type { Wf33Reading } from '../sim/wf33'
import { sampleTables, wf33Card } from '../sim/wf33-card'
import './sample-card'
import {
  type Wf33Element, type Wf33Key, wf33PathAt, wf33Paths, wf33SoundAt, wf33Sounds,
} from '../sim/wf33-design'
import { wf33Way } from '../sim/wf33-path'
import { wf33Drawing } from '../sim/wf33-tables'
import { emit } from './events'
import type { Settings } from '../sim/settings'
import { InstrumentPanel } from './instrument-panel'
import './maker-mark'
import { monitorStatus } from './monitor-status'
import { openStrip } from './open-strip'
import styles from './styles/wf33.css'
import './vector-field'
import type { FieldCorner, FieldPlace } from './vector-field'
import { VisibleMeter } from './visible-meter'

const groups = [
  { title: 'Path', keys: [['audioWf33Size', 'Size'], ['audioWf33Bars', 'Length']] },
  { title: 'Tone', keys: [['audioWf33Bright', 'Dark–bright'], ['audioWf33Attack', 'Attack'], ['audioWf33Release', 'Release']] },
  { title: 'Space', keys: [['audioWf33Detune', 'Detune'], ['audioWf33Chorus', 'Chorus'], ['audioWf33Width', 'Width']] },
] as const satisfies readonly { title: string; keys: readonly (readonly [Wf33Key, string])[] }[]

// ── Drawings ────────────────────────────────────────────────────────────

/** One cycle of an element, as it sounds when a note begins. */
function cycleOf(element: Wf33Element) {
  const points = 96
  const values = Array.from({ length: points + 1 }, (_, i) => {
    const at = i / points
    if ('table' in element) return wf33Drawing(element.table, at)
    return Math.sin(2 * Math.PI * at + element.bend * Math.sin(2 * Math.PI * element.ratio * at))
  })
  return drawing(values)
}
function drawing(values: number[]) {
  const points = values.length - 1
  const top = Math.max(1e-9, ...values.map(Math.abs))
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
const clamp = (value: number) => Math.max(-1, Math.min(1, value))

export class Wf33Studio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { stick: { state: true }, state: { state: true }, waking: { state: true } }
  /** Where the voice has the stick now. */
  private declare stick: FieldPlace | undefined
  private declare state: Wf33Reading['state'] | undefined
  /** Pressed while the app's sound was off: lit until it runs. */
  private declare waking: boolean
  private wakeTimer = 0
  private startedAt = -Infinity

  constructor() {
    super()
    this.addEventListener('tune', event => this.switchOn((event as CustomEvent<Partial<Settings>>).detail, 'audioWf33', 'audioMixWf33Mute'))
    this.waking = false
    new VisibleMeter(this, 33, () => !!this.running && this.settings.audioWf33 > 0, () => {
      const voice = this.readVoice?.() as Wf33Reading | undefined
      this.state = voice?.state
      // The voice reuses its own pair of numbers.
      const [x, y] = voice?.stick ?? []
      if (x !== this.stick?.[0] || y !== this.stick?.[1]) this.stick = x === undefined || y === undefined ? undefined : [x, y]
    }, () => { this.stick = undefined })
  }
  private readonly local: (FieldCorner | undefined)[] = []
  private stopWatching?: () => void
  override connectedCallback() {
    super.connectedCallback()
    const update = () => {
      for (let i = 0; i < 2; i++) {
        const clip = wf33Card.playing(i)
        if (!clip) { this.local[i] = undefined; continue }
        const cycle = sampleTables(clip)[0]!
        const values = Array.from({ length: 97 }, (_, j) => cycle[Math.round((cycle.length - 1) * j / 96)]!)
        this.local[i] = { name: clip.name, wave: drawing(values) }
      }
      this.requestUpdate()
    }
    this.stopWatching = wf33Card.watch(update)
    update()
  }
  override disconnectedCallback() {
    this.stopWatching?.()
    clearTimeout(this.wakeTimer)
    this.waking = false
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.followVolume('audioWf33', this.own.audioWf33)
    if (this.running) this.waking = false
  }

  // ── Sounds ────────────────────────────────────────────────────────────

  /** What keeps it from being heard, or nothing. */
  private get blocked() { return monitorStatus(this.settings, this.running || this.waking, 'Wf33', 'Strip') }
  /** Play this sound now, whatever kept it quiet. Press the lit one to stop. */
  private press(index: number, clicks: number) {
    // The browser can recognize a double click even if a long paint delayed its delivery.
    if (clicks > 1) return
    const s = this.settings
    if (!this.blocked && s.audioWf33 && wf33SoundAt(s) === index) {
      // Keep the short guard for two independent taps as well.
      if (performance.now() - this.startedAt < 600) return
      this.tune({ ...this.switchOff('audioWf33', 'audioMixWf33Mute'), audioMixWf33Solo: 0 })
      return
    }
    this.startedAt = performance.now()
    this.editOwn({
      audioWf33Sound: index,
      ...this.bringBack('audioWf33', 'audioMixWf33Mute', wf33Sounds[index]!.name),
      ...openStrip(s, 'Wf33'),
    })
    if (this.running || this.waking) return
    this.waking = true
    clearTimeout(this.wakeTimer)
    this.wakeTimer = window.setTimeout(() => { this.waking = false }, 2000)
    emit(this, 'wake-voice', 'Wf33')
  }
  private sounds() {
    const s = this.settings
    const playing = s.audioWf33 && !this.blocked ? wf33SoundAt(s) : -1
    return html`<div class="sounds" role="group" aria-label="Sound" data-setting="audioWf33Sound">
      ${wf33Sounds.map(({ name, hint }, i) => html`<button type="button" aria-pressed=${i === playing}
        data-tip=${hint} aria-description=${`${hint} Press again to turn it off.`} @click=${(e: MouseEvent) => this.press(i, e.detail)}>${name}</button>`)}
      ${this.routing('audioWf33Sound', 'Sound')}
    </div>`
  }

  // ── Stick and path ────────────────────────────────────────────────────

  private readonly place = ({ detail: [right, up] }: CustomEvent<FieldPlace>) => {
    this.editOwn({ audioWf33X: Math.round(100 * right), audioWf33Y: Math.round(100 * up) })
  }
  private field() {
    const s = this.settings
    // A drag starts from the scene's own place. The path runs round the live one.
    const own: FieldPlace = [this.own.audioWf33X / 100, this.own.audioWf33Y / 100]
    const live: FieldPlace = [s.audioWf33X / 100, s.audioWf33Y / 100]
    const size = s.audioWf33Size / 100
    const way = (ways[wf33PathAt(s)] ?? []).map(([right, up]): FieldPlace =>
      [clamp(live[0] + size * right), clamp(live[1] + size * up)])
    const factory = cornersOf[wf33SoundAt(s)]?.() ?? []
    const corners = this.local[0] || this.local[1]
      ? factory.map((item, i) => i % 2 ? item : this.local[i / 2] ?? item) : factory
    return html`<vector-field .corners=${corners} .own=${own} .now=${this.stick ?? live}
      .way=${size ? way : []} ?on=${s.audioWf33 > 0 && !this.blocked} @place=${this.place}
      hint="Drag the stick. Each corner holds one element of the sound."></vector-field>`
  }
  private paths() {
    const path = wf33PathAt(this.settings)
    return html`<div class="paths" role="group" aria-label="Path of the stick" data-setting="audioWf33Path">
      ${wf33Paths.map(({ name, hint }, i) => html`<button type="button" aria-pressed=${i === path} data-tip=${hint}
        aria-description=${hint} @click=${() => this.editOwn({ audioWf33Path: i })}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${pathIcons[i] ?? ''}/></svg>${name}</button>`)}
    </div>`
  }

  private group({ title, keys }: (typeof groups)[number]) {
    const s = this.settings
    const path = title === 'Path'
    const still = path && !wf33PathAt(s) && !s.routes.audioWf33Path
      ? 'The stick stays in its place. Choose a path to use this.' : undefined
    return html`<fieldset class=${title.toLowerCase()}><legend>${title}</legend>
      ${path ? this.routing('audioWf33Path', 'Path') : ''}
      ${keys.map(([key, label]) => this.slider(key, label, undefined, false, still))}</fieldset>`
  }
  protected override render() {
    const trouble = this.state === 'unavailable' && this.settings.audioWf33 ? 'This browser cannot play it.' : ''
    return html`<article aria-label="WATERFALL-33 vector synthesizer">
      <header>
        <h1>WATERFALL<b>33</b></h1><p>${trouble || 'Vector synthesizer'}</p><maker-mark></maker-mark>
      </header>
      ${this.sounds()}
      <section class="motion">${this.field()}${this.paths()}
        <div class="stick">${this.slider('audioWf33X', 'Left–right')}${this.slider('audioWf33Y', 'Down–up')}</div></section>
      <section class="controls">
        ${this.slider('audioWf33', 'Volume')}
        ${groups.map((group) => this.group(group))}
      </section>
    </article>
    <sample-card .card=${wf33Card} purpose="Take a waveform from each sound for the two left corners"></sample-card>`
  }
}
customElements.define('wf33-studio', Wf33Studio)
