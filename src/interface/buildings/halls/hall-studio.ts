import { html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import { entryBays, hallPrograms, tubePrograms, type hallKeys } from '../../../simulation/buildings/halls/hall-programs'
import { controls, type Settings } from '../../../simulation/settings/settings'
import { emit } from '../../controls/events'
import { icon } from '../../controls/icons'
import { InstrumentPanel } from '../../instruments/instrument-panel'
import { matchesRecipe } from '../../settings/preset-picker'
import { displayValue } from '../../settings/parameter-help'
import '../../effects/device-power'
import './hall-screen'
import styles from './hall-studio.css'

type Dial = Exclude<(typeof hallKeys)[number], 'hallBypass'> | 'tubeFlicker' | 'tubeRate'
type Change = { before: Partial<Settings>; after: Partial<Settings> }

const main = ['hallBays', 'hallWidth', 'tubePower', 'hallMist'] as const
const sections = [
  [
    'Architecture',
    ['hallLength', 'hallHeight', 'hallAisles', 'hallBeam', 'hallArch', 'hallCut', 'hallCeiling', 'hallSlats'],
  ],
  [
    'Walkways & stairs',
    ['hallDeck', 'hallBack', 'hallPassages', 'hallStairs', 'hallStep', 'hallRails', 'hallSigns', 'exitGlow'],
  ],
  ['Porcelain', ['tileWidth', 'tileGrout', 'tileHue', 'tileTint', 'tileWear', 'tileGlaze', 'tileStripe']],
  [
    'Fluorescents',
    ['tubeKelvin', 'tubeGreen', 'tubeHue', 'tubeTint', 'tubeSides', 'tubeVariance', 'tubeFault', 'tubeWear'],
  ],
  ['Gallery spill', ['tubeThrow', 'tubeBounce', 'tubeSpec', 'tubeSoft', 'tubeBridge']],
  ['Shared ballast', ['tubeFlicker', 'tubeRate']],
] as const satisfies readonly (readonly [string, readonly Dial[]])[]

const roomTip =
  'A room preset rebuilds the gallery and turns it on. Remove building clears it. Keeps camera, water, sound, mappings and shared ballast timing.'
const lightTip =
  'Set fluorescent tone, brightness, faults and neighbor fill. Keeps room power, architecture and shared ballast timing.'
const undoTip = 'Undo the last gallery edit or preset. Keeps unrelated scene changes.'
const jumpTip =
  'Scroll to a group of controls without changing the gallery. All groups are also available by scrolling.'
const emblem = html`<svg viewBox="0 0 57 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4">
  <path d="M3 38V20a16 16 0 0 1 32 0v4M11 34V20a8 8 0 0 1 16 0v8"/>
  <path d="M35 7a15 15 0 0 1 19 14v5M42 15a7 7 0 0 1 5 7v4"/>
  <path class="ripples" d="M3 45h10v-5h10v-5h10v-5h22M29 42h11v-5h15M46 44h9"/>
</svg>`

export class HallStudio extends InstrumentPanel {
  static override properties = {
    live: { attribute: false },
    readTime: { attribute: false },
    watchVideo: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare live?: Settings
  declare readTime?: () => number
  declare watchVideo?: VideoFeed
  private undo: Change | undefined
  private gesture: { previous: Change | undefined; edit?: Change } | undefined

  private begin(event: PointerEvent) {
    const target = event.composedPath()[0]
    this.gesture = target instanceof HTMLInputElement && target.type === 'range' ? { previous: this.undo } : undefined
  }
  private finish() {
    this.gesture = undefined
  }
  private remember(e: CustomEvent<Partial<Settings>>) {
    const keys = Object.keys(e.detail) as (keyof Settings)[]
    const original = Object.fromEntries(keys.map((k) => [k, this.settings[k]]))
    const edit = {
      before: { ...original, ...this.gesture?.edit?.before },
      after: { ...this.gesture?.edit?.after, ...e.detail },
    }
    if (this.gesture) this.gesture.edit = edit
    this.undo = matchesRecipe(edit.after, edit.before) ? this.gesture?.previous : edit
  }
  private restore() {
    if (!this.undo) return
    const { before } = this.undo
    this.undo = undefined
    this.tune(before)
    this.requestUpdate()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('settings') && this.undo && !matchesRecipe(this.settings, this.undo.after)) {
      this.finish()
      this.undo = undefined
    }
  }
  override disconnectedCallback() {
    this.finish()
    super.disconnectedCallback()
  }

  private power(e: CustomEvent<boolean>) {
    const patch =
      e.detail && !this.settings.hallBays ? { hallBypass: false, hallBays: entryBays } : { hallBypass: !e.detail }
    emit(e.currentTarget as Element, 'tune', patch)
  }

  private jump(e: Event) {
    const list = e.currentTarget as HTMLSelectElement
    const section = this.renderRoot.querySelector<HTMLElement>(`#part-${list.value}`)
    const scroll = section?.parentElement
    if (section && scroll) {
      scroll.scrollTop = section.offsetTop
      section.querySelector('h3')?.focus({ preventScroll: true })
    }
    list.selectedIndex = 0
  }

  private caption(key: Dial) {
    const s = this.live ?? this.settings
    if (key === 'hallBays')
      return s.hallBays ? `${(s.hallLength * s.hallBays).toFixed(1)} m long` : `Power adds ${entryBays}`
    if (key === 'hallCut') return ['Share banks', 'Fit to banks', 'Replace'][s.hallCut]
    if (key === 'hallWidth') return `${(s.hallWidth * 2).toFixed(2)} m wide`
    if (key === 'hallSlats' && s.hallCeiling === 1) return 'Open roof'
    if (key === 'hallStep' && !s.hallStairs) return 'Add stairs'
    if (key === 'exitGlow' && !s.hallSigns) return 'Add signs'
    if (key === 'hallBack' && s.hallCut < 2 && s.riverEnabled) return 'River on'
    if ((key === 'tubeHue' && !s.tubeTint) || (key === 'tileHue' && !s.tileTint)) return 'Raise tint'
    if (key === 'tubeRate' && !s.tubeFlicker) return 'Add drift'
    return nothing
  }

  private controlRow(key: Dial, rotary = false) {
    const [label, , , step] = controls[key]
    const current = this.live?.[key]
    const mapped = current !== undefined && (this.settings.routes[key] || this.settings[key] !== current)
    const precision = String(step).split('.')[1]?.length ?? 0
    const reading = mapped ? displayValue(key, Number(current.toFixed(precision))) : ''
    const caption = this.caption(key)
    return html`<div class=${rotary ? 'knob' : 'parameter'} ?data-live=${mapped || caption !== nothing}>
      ${rotary ? this.dial(key, label) : this.slider(key)}
      <output aria-live="off" data-tip=${mapped ? `${label} · live ${reading}` : nothing}>
        ${mapped ? `→ ${reading}` : caption}
      </output>
    </div>`
  }

  private controls() {
    const s = this.live ?? this.settings
    return html`<section class="detail" aria-label="Gallery details">
      <div class="bar">
        <select aria-label="Find gallery controls" data-tip=${jumpTip} aria-description=${jumpTip} @change=${this.jump}>
          <option disabled selected>Find controls…</option>
          ${sections.map(([title], i) => html`<option value=${i}>${title}</option>`)}
        </select>
        <button type="button" aria-label="Undo gallery edit" ?disabled=${!this.undo}
          aria-description=${undoTip} data-tip=${undoTip} @click=${this.restore}>${icon('reset', 15)} Undo</button>
      </div>
      <div class="scroll" tabindex="0" role="region" aria-label="Gallery parameters">
        ${repeat(
          sections,
          ([name]) => name,
          ([name, keys], i) => html`
          <section id=${`part-${i}`} class="group" aria-label=${name}>
            <h3 tabindex="-1"><span>0${i + 1}</span>${name}</h3>
            ${
              name === 'Fluorescents'
                ? html`<div class="lights">
              <preset-picker instant compact subject="Tube" .settings=${this.settings}
                .recipes=${tubePrograms} .hint=${lightTip}></preset-picker>
              <small>Lights only · Keeps gallery power</small>
            </div>`
                : nothing
            }
            ${
              name === 'Shared ballast'
                ? html`<p>Also affects studio lamps with fluorescent response.
              ${!s.tubeMotion ? 'Raise Circuit motion in World.' : !this.running ? 'Playback is paused.' : ''}
              <span>Reduced motion keeps working lamps steady.</span></p>`
                : nothing
            }
            ${repeat(
              keys,
              (key) => key,
              (key) => this.controlRow(key),
            )}
          </section>`,
        )}
      </div>
    </section>`
  }

  protected override render() {
    const s = this.settings
    const powered = !s.hallBypass && s.hallBays > 0
    const hint = !s.hallBays
      ? 'Power builds the eight bays shown in the preview using the current gallery settings.'
      : powered
        ? 'Hide the building, its lights and room reflections. Keeps your gallery settings.'
        : 'Restore this gallery, its lights and room reflections in the scene.'
    return html`<div class="housing" @tune=${this.remember} @pointerdown=${this.begin}
      @focusout=${this.finish} @pointerup=${this.finish} @pointercancel=${this.finish} @lostpointercapture=${this.finish}>
      <header>
        <h2>${emblem}<span>Liminal <b>Spaces</b></span></h2>
        <div class="program">
          <preset-picker instant compact subject="Gallery" .settings=${s}
            .recipes=${hallPrograms} .hint=${roomTip}></preset-picker>
          <small>Choosing a room turns it on</small>
        </div>
        <div class="power">
          <device-power field="hallBypass" label="Power" accessible="Liminal Spaces power"
            .enabled=${powered} .hint=${hint} @power-change=${this.power}></device-power>
          ${this.pin('hallBypass', 'Bypass Liminal Spaces')}
        </div>
      </header>
      <hall-screen .settings=${s} .live=${this.live} .running=${this.running}
        .watchVideo=${this.watchVideo} .readTime=${this.readTime}></hall-screen>
      <section class="master" aria-label="Gallery controls">
        ${repeat(
          main,
          (key) => key,
          (key) => this.controlRow(key, true),
        )}
      </section>
      ${this.controls()}
    </div>`
  }
}
customElements.define('hall-studio', HallStudio)
