import { html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { hasPanorama, skyboxPrograms } from '../sim/skybox-programs'
import type { SkyFeed } from '../gpu/sky-monitor'
import { InstrumentPanel } from './instrument-panel'
import { icon } from './icons'
import { matchesRecipe } from './preset-picker'
import { wordmark } from './skybox-art'
import './sky-screen'
import styles from './styles/skybox.css'

type Dial = readonly [Parameter, string, string?]
type Edit = { before: Partial<Settings>; after: Partial<Settings> }
const manualPosition = ['sun', 'elevation'] as const

function special(s: Settings): Dial[] {
  const backdrop = s.backdrop
  if (backdrop === 'ASCII sky' || backdrop === 'Matrix rain') {
    const dials: Dial[] = [
      ['codeHue', 'Phosphor'], ['codeGlow', 'Code glow'], ['codeRows', 'Rows'],
      ['codeDensity', 'Density'], ['codeSpeed', 'Fall speed'], ['codeRefresh', 'Refresh'],
    ]
    if (backdrop === 'Matrix rain') dials.push(['codeTrail', 'Trail'])
    return dials
  }
  if (backdrop === 'Milky Way' || backdrop === 'Red eclipse' || backdrop === 'Blood firmament') {
    const dials: Dial[] = [
      ['stars', 'Stars'], ['galaxyGain', 'Milky Way'], ['galaxyTilt', 'Roll'], ['nebula', 'Nebula'],
    ]
    if (backdrop === 'Red eclipse' && !s.orreryEnabled) dials.push(['eclipse', 'Eclipse'])
    return dials
  }
  return []
}

export class SkyboxStudio extends InstrumentPanel {
  static override properties = {
    watchSky: { attribute: false },
    live: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare watchSky?: SkyFeed
  declare live?: Settings
  private undo: Edit | undefined
  private gesture?: { prior: Edit | undefined; edit?: Edit }

  private start() {
    this.gesture = { prior: this.undo }
  }
  private finish() {
    delete this.gesture
  }
  // A two-axis drag can move one coordinate long before the other.
  // Remember each field's original value once and leave other edits alone.
  private remember(event: CustomEvent<Partial<Settings>>) {
    const patch = event.detail
    const prior = Object.fromEntries(
      (Object.keys(patch) as (keyof Settings)[]).map(key => [key, this.settings[key]]),
    )
    const previous = this.gesture?.edit
    const edit = {
      before: { ...prior, ...previous?.before },
      after: { ...previous?.after, ...patch },
    }
    if (this.gesture) this.gesture.edit = edit
    if (!matchesRecipe(edit.after, edit.before)) this.undo = edit
    else if (this.gesture) this.undo = this.gesture.prior
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('settings') && this.undo && !matchesRecipe(this.settings, this.undo.after)) {
      this.undo = undefined
      this.finish()
    }
  }
  private restore() {
    if (!this.undo) return
    const { before } = this.undo
    this.undo = undefined
    this.tune(before)
    this.requestUpdate()
  }
  private knob([key, label, idle]: Dial) {
    const live = this.live ?? this.settings
    const [name, , , step, unit] = controls[key]
    const mapped = !!this.settings.routes[key] || this.settings[key] !== live[key]
    const precision = String(step).split('.')[1]?.length ?? 0
    const display = Number(live[key].toFixed(precision)) + unit
    const detail = mapped ? `${name} · live ${display}` : idle
    const note = key === 'skyBlur' || (key === 'skyDrift' && !this.running) ? idle : nothing
    return html`<div class="dial" ?data-idle=${!!idle}>
      ${this.dial(key, label)}
      <output aria-live="off" data-tip=${detail || nothing}>
        ${mapped ? `→ ${display}` : note}
      </output>
    </div>`
  }
  private bank(kind: string, label: string, dials: Dial[], note = '') {
    return html`<section class=${kind} aria-label=${label}>
      <h3>${label}<span class="note">${note}</span></h3>
      <div class="bank" style=${`--count:${dials.length}`}>
        ${repeat(dials, ([key]) => key, dial => this.knob(dial))}
      </div>
    </section>`
  }
  protected override render() {
    const s = this.live ?? this.settings
    const landscape = s.backdrop === 'Landscape'
    const pan = hasPanorama(s)
    const fixed = !pan && !(s.aerialHaze && s.hazeClouds)
    const orbit = s.orreryEnabled ? 'Orrery' : ''
    const extra = special(s)
    const soft = pan && !['Aurora', 'Deep space', 'Violet dusk'].includes(s.backdrop)
    const noHaze = !s.aerialHaze ? 'Raise haze' : ''
    const undoHint = 'Restore the settings from before your last sky adjustment or sky preset.'
    const skyHint = 'Sets the skybox, light, color, panorama and haze dials immediately. Keeps orbits and mappings.'
    return html`<div class="console" @pointerdown=${this.start} @pointerup=${this.finish}
      @pointercancel=${this.finish} @lostpointercapture=${this.finish} @tune=${this.remember}>
      <header>
        <div class="badge">${wordmark}<span>Stadium sky suite</span></div>
        <div class="program">
          <preset-picker instant compact subject="Sky" .settings=${this.settings} .hint=${skyHint}
            .preserve=${orbit ? manualPosition : undefined} .recipes=${skyboxPrograms}></preset-picker>
          <small>${orbit ? 'Keeps Orrery positions' : 'Sets sky, light and haze'}</small>
        </div>
        <div class="selectors">${this.control('backdrop')}${this.control('sky')}</div>
        <button class="undo" type="button" data-tip=${undoHint} aria-description=${undoHint}
          aria-label="Undo sky edit" ?disabled=${!this.undo} @click=${this.restore}>
          ${icon('reset', 17)} Undo
        </button>
      </header>
      <sky-screen .settings=${this.settings} .live=${s} .watchSky=${this.watchSky} .running=${this.running}></sky-screen>
      <div class="controls">
        ${this.bank('light', 'Light', [
          ['sun', 'Azimuth', orbit], ['elevation', 'Elevation', orbit], ['sunlight', 'Intensity'],
        ], orbit ? 'Orrery sets position' : !s.sunlight ? 'Light off' : 'Scene lighting')}
        ${this.bank('image', 'Picture', [
          ['skyPower', 'Brightness'], ['skyContrast', 'Contrast'], ['skySaturation', 'Saturation'],
          ['skyBlur', 'Softness', soft ? '' : 'Photos only'],
        ])}
        ${this.bank('pan', 'Panorama', [
          ['skyYaw', 'Rotation', fixed ? 'Next skybox' : ''],
          ['skyRise', 'Horizon', !pan ? 'Next skybox' : ''],
          ['skyDrift', 'Drift', fixed ? 'Next skybox' : this.running ? '' : 'Paused'],
        ], fixed ? 'Choose another skybox' : !pan ? 'Cloud banks only' : landscape && orbit ? 'Woodland by day' : '')}
        ${this.bank('atmosphere', 'Atmosphere', [
          ['aerialHaze', 'Haze'], ['hazeHue', 'Hue', noHaze], ['hazeAltitude', 'Height', noHaze],
          ['hazeClouds', 'Clouds', noHaze],
        ], noHaze ? 'Raise haze for clouds' : '')}
        ${extra.length ? this.bank('extra', s.backdrop, extra) : nothing}
      </div>
    </div>`
  }
}
customElements.define('skybox-studio', SkyboxStudio)
