import { html, LitElement, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import '@waterfallmusic/sdk/dropdown'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import {
  bindKnobs,
  knobPosition,
  rangeKey,
  type KnobMotion,
  type KnobResponse,
} from '@waterfallsim/studio/ui/knob-response'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { rangeInput } from '@waterfallsim/sdk/controls/range'
import styles from './knob-settings.css'

const motions: Record<KnobMotion, string> = {
  vertical: 'Vertical',
  horizontal: 'Horizontal',
  axis: 'Axis lock',
  diagonal: 'Up + right',
  circle: 'Circular · 270°',
  twice: 'Two turns · 720°',
}
const balanced: KnobResponse = {
  motion: 'axis',
  travel: 320,
  fine: 8,
  center: 1.5,
  octaves: true,
  semitones: 1,
  accelerate: true,
  slider: 320,
  wheel: 1,
}
const lab: KnobResponse = { ...balanced, motion: 'vertical', travel: 260 }
const factory = new Map<string, KnobResponse | undefined>([
  ['Lab Custom', lab],
  ['Quick', { ...balanced, travel: 190, slider: 190, semitones: 2, wheel: 2 }],
  ['Balanced', balanced],
  ['Long', { ...balanced, travel: 440, slider: 440, semitones: 0.5, wheel: 0.5 }],
  ['Rotary', { ...balanced, motion: 'circle' }],
  ['Original', undefined],
])
const storageKey = 'waterfallmusic.knobs.v1'
const draft = 'Edited'
const validName = (v: unknown): v is string => typeof v === 'string' && !!v.trim() && v.length <= 32
const between = (n: unknown, low: number, high: number) => typeof n === 'number' && n >= low && n <= high
function valid(p: KnobResponse | undefined): p is KnobResponse {
  return (
    !!p &&
    typeof p.motion === 'string' &&
    Object.hasOwn(motions, p.motion) &&
    between(p.travel, 100, 640) &&
    between(p.fine, 2, 16) &&
    between(p.center, 0, 5) &&
    typeof p.octaves === 'boolean' &&
    between(p.semitones, 0.25, 3) &&
    typeof p.accelerate === 'boolean' &&
    (p.slider === 0 || between(p.slider, 100, 640)) &&
    between(p.wheel, 0.25, 4)
  )
}

/** One selection per desk, independent of the song, undo history and automation. */
export class KnobPreferences extends EventTarget {
  readonly presets = new Map(factory)
  selected = 'Original'
  persistent = false
  get response() {
    return this.presets.get(this.selected)
  }
  constructor(private readonly page: boolean) {
    super()
    if (!page) return
    const selected = this.readBank()
    if (typeof selected === 'string' && this.presets.has(selected)) this.selected = selected
  }
  // Refresh the shared bank before a write. A background tab must not erase
  // new names or resurrect deleted ones when the performer switches presets.
  private readBank(): unknown {
    try {
      const state = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
      for (const id of this.presets.keys()) if (!factory.has(id)) this.presets.delete(id)
      if (Array.isArray(state?.saved)) {
        for (const entry of state.saved) {
          if (!Array.isArray(entry)) continue
          const [name, p] = entry
          if (validName(name) && !factory.has(name) && valid(p)) this.presets.set(name, p)
        }
      }
      this.persistent = true
      return state?.selected
    } catch {
      this.persistent = false
      return undefined
    }
  }
  choose(name: string) {
    if (this.persistent) this.readBank()
    this.select(name)
  }
  private select(name: string) {
    if (this.presets.has(name)) this.selected = name
    else if (!this.presets.has(this.selected)) this.selected = 'Original'
    if (this.page) {
      try {
        const saved = [...this.presets].filter(([id]) => !factory.has(id))
        localStorage.setItem(storageKey, JSON.stringify({ selected: this.selected, saved }))
        this.persistent = true
      } catch {
        this.persistent = false
      }
    }
    this.dispatchEvent(new Event('change'))
  }
  edit(change: Partial<KnobResponse>) {
    const p = { ...(this.response ?? lab), ...change }
    if (!valid(p)) return
    if (this.persistent) this.readBank()
    this.presets.set(draft, p)
    this.select(draft)
  }
  canSave(name: string) {
    return (
      !!this.response && validName(name.trim()) && !this.presets.has(name.trim()) && name.trim() !== draft
    )
  }
  save(name: string) {
    const p = this.response
    if (!p || !this.canSave(name)) return false
    if (this.persistent) this.readBank()
    if (this.presets.has(name.trim())) {
      this.dispatchEvent(new Event('change'))
      return false
    }
    this.presets.set(name.trim(), p)
    this.select(name.trim())
    return true
  }
  remove(name: string) {
    if (factory.has(name)) return
    if (this.persistent) this.readBank()
    this.presets.delete(name)
    this.select(this.selected === name ? 'Lab Custom' : this.selected)
  }
}

const samples = [
  { label: 'Frequency', min: 20, max: 20000, step: 1, unit: 'Hz', start: 1200 },
  { label: 'Gain', min: -12, max: 12, step: 0.1, unit: 'dB', start: 0 },
  { label: 'Pan', min: -100, max: 100, step: 1, unit: '%', start: 0 },
]
const keys = 'Drag or use arrows · Shift for fine control · Double-click to reset'
class KnobSettings extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { settings: { attribute: false } }
  declare settings: KnobPreferences
  private readonly samples = samples.map(d => ({ ...d, value: d.start, drag: new RotaryDrag() }))
  private level = 65
  private name = ''
  private deleting = ''
  private readonly refresh = () => {
    this.deleting = ''
    this.requestUpdate()
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.settings.addEventListener('change', this.refresh)
  }
  protected override firstUpdated() {
    this.settings.addEventListener('change', this.refresh)
  }
  override disconnectedCallback() {
    this.settings?.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  private test() {
    return html`<div class="tests">
      ${this.samples.map(d => {
        const { value, drag } = d
        const position = knobPosition(value, d, this.settings.response)
        const text =
          d.label === 'Pan'
            ? value
              ? Math.abs(value) + (value > 0 ? ' R' : ' L')
              : 'Center'
            : value.toFixed(d.step < 1 ? 1 : 0) + ' ' + d.unit
        return html`<label class="sample" title=${keys}>
          <span>${d.label}</span>
          <span class="dial" style=${`--arc:${position * 270}deg`}>
            <i></i>
            <input type="range" aria-label=${'Test ' + d.label} aria-valuetext=${text}
              min=${d.min} max=${d.max} step=${d.step} data-knob-unit=${d.unit} .value=${live(String(value))}
              @pointerdown=${(e: PointerEvent) => drag.start(e, value)}
              @pointermove=${(e: PointerEvent) => drag.move(e)}
              @pointerup=${(e: PointerEvent) => {
                drag.move(e)
                drag.end(e)
              }}
              @lostpointercapture=${(e: PointerEvent) => drag.end(e)}
              @wheel=${(e: WheelEvent) => drag.wheel(e)} @keydown=${rangeKey}
              @input=${(e: Event) => {
                d.value = (e.currentTarget as HTMLInputElement).valueAsNumber
                this.requestUpdate()
              }}
              @dblclick=${() => {
                d.value = d.start
                this.requestUpdate()
              }} />
          </span>
          <output>${text}</output>
        </label>`
      })}
      <label class="level">Level ${rangeInput({
        label: 'Test level',
        value: this.level,
        min: 0,
        max: 100,
        unit: '%',
        step: 1,
        tip: 'Drag or use arrows · Shift for fine control',
        response: 'slider',
        change: n => {
          this.level = n
          this.requestUpdate()
        },
      })}<output>${this.level}%</output></label>
      <div class="hint">Test only · Shift for fine control</div>
    </div>`
  }
  private range(
    label: string,
    key: 'travel' | 'fine' | 'slider' | 'center' | 'wheel' | 'semitones',
    min: number,
    max: number,
    step: number,
    unit: string,
  ) {
    const p = this.settings.response!
    const value = p[key]
    return html`<label class="range">
      <span>${label}</span><output>${value}${unit}</output>
      ${rangeInput({ label, value, min, max, step, unit, tip: label, change: n => this.settings.edit({ [key]: n }) })}
    </label>`
  }
  private toggle(label: string, key: 'octaves' | 'accelerate' | 'slider', on: string, off: string) {
    const pressed = !!this.settings.response![key]
    return html`<button class="toggle" @click=${() =>
      this.settings.edit(key === 'slider' ? { slider: pressed ? 0 : 320 } : { [key]: !pressed })}>
      ${label} <b>${pressed ? on : off}</b></button>`
  }
  private controls(p: KnobResponse) {
    const circular = p.motion === 'circle' || p.motion === 'twice'
    return html`<div class="controls">
      <div class="motion">Turn ${rowMenu(
        html,
        { label: 'Turn direction' },
        Object.entries(motions).map(([id, label]) => ({ id, label })),
        p.motion,
        id => this.settings.edit({ motion: id as KnobMotion }),
      )}</div>
      ${this.toggle('Frequency', 'octaves', 'Octaves', 'Linear')}
      ${
        circular
          ? html`<div class="fixed">Full turn <b>${p.motion === 'circle' ? '270°' : '720°'}</b></div>`
          : this.range('Knob throw', 'travel', 100, 640, 10, ' px')
      }
      ${this.range('Shift precision', 'fine', 2, 16, 1, '×')}
      ${this.range('Center snap', 'center', 0, 5, 0.25, '%')}
      ${this.range('Wheel step', 'wheel', 0.25, 4, 0.25, '%')}
      ${this.range('Arrow step', 'semitones', 0.25, 3, 0.25, ' st')}
      ${this.toggle('Hold arrows', 'accelerate', 'Speed up', 'Steady')}
      ${this.toggle('Sliders', 'slider', 'Relative', 'Absolute')}
      ${p.slider ? this.range('Slider throw', 'slider', 100, 640, 10, ' px') : nothing}
    </div>`
  }
  protected override render() {
    const s = this.settings
    const list = [...s.presets.keys()]
    const pick = (id: string) =>
      html`<button class="pick" aria-pressed=${s.selected === id} @click=${() => s.choose(id)}>${id}</button>`
    const saved = list.filter(id => !factory.has(id))
    const user = !factory.has(s.selected)
    const save = () => {
      if (s.save(this.name)) this.name = ''
    }
    return html`<section>
      <header>Global response <small>${s.persistent ? 'This browser' : 'This session'}</small></header>
      <div class="bank">${[...factory.keys()].map(pick)}</div>
      <div class="body">
        ${this.test()}
        ${
          s.response
            ? this.controls(s.response)
            : html`<div class="original">Each instrument uses its original controls.
          <button class="primary" @click=${() => s.choose('Lab Custom')}>Try Lab Custom</button></div>`
        }
      </div>
      ${saved.length ? html`<div class="saved">${saved.map(pick)}</div>` : nothing}
      ${s.presets.has(draft) ? html`<small>Edited holds one draft. Save a named copy before you make other edits.</small>` : nothing}
      ${
        s.response
          ? html`<div class="save">
        <input type="text" placeholder="New preset name" aria-label="New preset name" maxlength="32" .value=${live(this.name)}
          @input=${(e: Event) => {
            this.name = (e.currentTarget as HTMLInputElement).value
            this.requestUpdate()
          }}
          @keydown=${(e: KeyboardEvent) => {
            e.stopPropagation()
            if (e.key === 'Enter') save()
          }} />
        <button class="primary" ?disabled=${!s.canSave(this.name)} @click=${save}>Save as</button>
        ${
          user
            ? html`<button @click=${() => {
                if (this.deleting === s.selected) s.remove(s.selected)
                else {
                  this.deleting = s.selected
                  this.requestUpdate()
                }
              }}>${this.deleting ? 'Confirm' : 'Delete'}</button>`
            : nothing
        }
      </div>`
          : nothing
      }
    </section>`
  }
}
customElements.define('music-knob-settings', KnobSettings)

export function knobSettingsApp(shell: HTMLElement, page: boolean, signal: AbortSignal): DesktopApp {
  const settings = new KnobPreferences(page)
  bindKnobs(shell, settings, signal)
  return {
    id: 'knobs',
    title: 'Knob Settings',
    description: 'Global knob, slider, wheel and arrow response.',
    icon: 'sliders',
    width: 760,
    view: () => html`<music-knob-settings data-no-tips .settings=${settings}></music-knob-settings>`,
  }
}
