import { accentTitle } from '@waterfallsim/studio/ui/accent-title'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks, extraBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { entryBays, galleryPower, type hallKeys } from '@waterfallsim/studio/scene/hall-programs'
import { galleryOn } from '@waterfallsim/studio/scene/scene-base'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { SceneUndo } from '@waterfallsim/studio/ui/scene-undo'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import '@waterfallsim/studio/ui/device-power'
import '@waterfallsim/studio/ui/hall-screen'
import styles from './styles/hall-studio.css'

const panelTitle = accentTitle(appTitles.hall, /(\S+)$/, part => html`<b>${part}</b>`)

type Dial = Exclude<(typeof hallKeys)[number], 'hallBypass'> | 'tubeFlicker' | 'tubeRate'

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
  private readonly undo = new SceneUndo(this, patch => this.tune(patch))

  private power(e: CustomEvent<boolean>) {
    emit(e.currentTarget as Element, 'tune', galleryPower(this.settings, e.detail))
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
        <button type="button" aria-label="Undo gallery edit" ?disabled=${!this.undo.available}
          aria-description=${undoTip} data-tip=${undoTip} @click=${this.undo.restore}>${icon('reset', 15)} Undo</button>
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
              <preset-picker .scene=${this.scene} instant compact subject="Tube" .settings=${this.settings}
                .bank=${extraBanks.hall[0]} .hint=${lightTip}></preset-picker>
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
    const powered = galleryOn(s)
    const hint = !s.hallBays
      ? 'Power builds the eight bays shown in the preview. Keeps the pool and river settings.'
      : powered
        ? 'Hide the building, its lights and room reflections. Keeps your gallery settings.'
        : 'Restore this gallery, its lights and room reflections in the scene.'
    return html`<div class="housing" @tune=${this.undo.remember} @pointerdown=${this.undo.begin}
      @pointerup=${this.undo.finish} @pointercancel=${this.undo.finish} @lostpointercapture=${this.undo.finish}>
      <header>
        <h2>${emblem}<span>${panelTitle}</span></h2>
        <div class="program">
          <preset-picker .scene=${this.scene} instant compact subject="Gallery" .settings=${s}
            .bank=${appBanks.hall} .hint=${roomTip}></preset-picker>
          <small>${s.resortEnabled && powered ? 'Riveria pool inside' : s.resortEnabled ? 'Choose a room to bring the pool indoors' : 'Choosing a room turns it on'}</small>
        </div>
        <div class="power">
          <device-power field="hallBypass" label="Power" accessible="${appTitles.hall} power"
            .enabled=${powered} .hint=${hint} @power-change=${this.power}></device-power>
          ${this.pin('hallBypass', 'Bypass Liminal Spaces')}
        </div>
      </header>
      <hall-screen .scene=${this.scene} .settings=${s} .live=${this.live} .running=${this.running}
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
