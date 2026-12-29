import { appBanks, extraBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { skyboxEntry } from '@waterfallsim/studio/scene/skybox-programs'
import type { SkyFeed } from '@waterfallsim/studio/graphics/sky-monitor'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { icon } from '@waterfallsim/studio/ui/icons'
import { SceneUndo } from '@waterfallsim/studio/ui/scene-undo'
import { wordmark } from '@waterfallsim/studio/ui/skybox-art'
import '@waterfallsim/studio/ui/sky-screen'
import styles from './styles/skybox.css'

type Dial = readonly [Parameter, string]

const panorama: Dial[] = [['skyYaw', 'Rotation'], ['skyRise', 'Horizon'], ['skyDrift', 'Drift']]
const picture: Dial[] = [
  ['skyPower', 'Brightness'], ['skyContrast', 'Contrast'], ['skySaturation', 'Saturation'], ['skyBlur', 'Softness'],
]
const haze: Dial = ['aerialHaze', 'Haze']
const atmosphere: Dial[] = [
  ['hazeHue', 'Hue'], ['hazeAltitude', 'Height'], ['hazeClouds', 'Clouds'],
]
const galaxy: Dial[] = [
  ['stars', 'Stars'], ['galaxyGain', 'Milky Way'], ['galaxyTilt', 'Roll'], ['nebula', 'Nebula'], ['eclipse', 'Eclipse'],
]
const display: Dial[] = [
  ['codeGlow', 'Glow'], ['codeDensity', 'Density'], ['codeHue', 'Phosphor'],
  ['codeRows', 'Rows'], ['codeLayers', 'Layers'], ['codeDream', 'Spectrum'],
]
const motion: Dial[] = [
  ['codeSpeed', 'Fall speed'], ['codeRefresh', 'Refresh'], ['codeTrail', 'Trail'],
  ['codeSkew', 'Slant'], ['codeArc', 'Wave'], ['codePulse', 'Pulse'],
]
const undoHint = 'Restore the settings from before your last sky adjustment or preset.'
const skyHint = 'Set the background picture, haze and any star field or digital pattern. Lighting and orbits stay unchanged.'

type Section = { id: string; title: string; dials: Dial[] }

export class SkyboxStudio extends InstrumentPanel {
  static override properties = {
    watchSky: { attribute: false },
    live: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare watchSky?: SkyFeed
  declare live?: Settings
  private readonly undo = new SceneUndo(this, patch => this.tune(patch))

  // Mount the detail dials from the authored state so an LFO crossing zero
  // cannot interrupt a pointer drag or throw keyboard focus out of the rack.
  private sections() {
    const s = this.undo.layout
    const active = (dials: Dial[]) => dials.filter(([key]) => skyboxEntry(key, s)?.focus === key)
    const pan = active(panorama)
    const stars = active(galaxy)
    const primary: Section[] = [
      { id: 'pan', title: pan.length ? 'Horizon' : 'Air', dials: [...pan, haze] },
      { id: 'image', title: 'Picture', dials: [...active(picture), ...(stars.length === 1 ? stars : [])] },
    ]
    const detail: Section[] = [
      { id: 'clouds', title: 'Horizon haze', dials: active(atmosphere) },
      { id: 'stars', title: 'Star field', dials: stars.length === 1 ? [] : stars },
      { id: 'digital', title: s.backdrop, dials: active(display) },
      { id: 'motion', title: 'Glyph motion', dials: active(motion) },
    ]
    return { primary, detail }
  }

  private knob([key, label]: Dial, rotary: boolean) {
    const live = this.live ?? this.settings
    const [name, , , step, unit] = controls[key]
    const mapped = !!this.settings.routes[key] || this.settings[key] !== live[key]
    const precision = String(step).split('.')[1]?.length ?? 0
    const display = Number(live[key].toFixed(precision)) + unit
    const paused = !this.running && live[key] !== 0 && ['skyDrift', 'codeRefresh', 'codeSpeed'].includes(key)
    const blocked = skyboxEntry(key, live)?.hint
    const hue = key.endsWith('Hue') ? `--ring:hsl(${live[key]} 100% 75%)` : nothing
    return html`<div class=${rotary ? 'dial' : 'rail'} style=${hue} ?data-muted=${!!blocked}>
      ${this.slider(key, label, undefined, rotary)}
      <output aria-live="off" data-tip=${blocked ?? (mapped ? `${name} · live ${display}` : nothing)}>
        ${mapped ? `→ ${display}` : blocked ? 'Off' : paused ? 'Paused' : nothing}
      </output>
    </div>`
  }
  private section(group: Section, rotary: boolean) {
    const count = group.dials.length
    if (!count) return nothing
    return html`<section id=${group.id} class=${group.id} aria-label=${group.title} style=${`--count:${count}`}>
      <h3>${group.title}</h3>
      <div class="knobs">
        ${repeat(group.dials, ([key]) => key, dial => this.knob(dial, rotary))}
      </div>
    </section>`
  }
  protected override render() {
    const s = this.live ?? this.settings
    const { primary, detail } = this.sections()
    return html`<div class="console" @pointerdown=${this.undo.begin} @pointerup=${this.undo.finish}
      @pointercancel=${this.undo.finish} @lostpointercapture=${this.undo.finish} @tune=${this.undo.remember}>
      <header>
        <div class="badge">${wordmark}</div>
        <preset-picker .scene=${this.scene} instant compact subject="Sky" .settings=${this.settings} .hint=${skyHint}
          .bank=${extraBanks.skybox[0]}></preset-picker>
        ${this.control('backdrop')}
        <button class="undo" type="button" data-tip=${undoHint} aria-description=${undoHint}
          aria-label="Undo sky edit" ?disabled=${!this.undo.available} @click=${this.undo.restore}>
          ${icon('reset', 17)} Undo
        </button>
      </header>
      <sky-screen .scene=${this.scene} .settings=${this.settings} .live=${s} .watchSky=${this.watchSky} .running=${this.running}>
      </sky-screen>
      <div class="atmosphere">
        <preset-picker .scene=${this.scene} instant compact subject="Haze" .settings=${this.settings} .bank=${appBanks.skybox}
          hint="Set the amount, color, height and cloud cover of the horizon haze."></preset-picker>
        <preset-picker .scene=${this.scene} instant compact subject="Digital sky" .settings=${this.settings} .bank=${extraBanks.skybox[1]}
          hint="Choose a digital backdrop and set its glyphs and motion."></preset-picker>
      </div>
      <div class="rack">
        <div class="row">${primary.map(group => this.section(group, true))}</div>
        <div class="details">${detail.map(group => this.section(group, false))}</div>
      </div>
    </div>`
  }
}
customElements.define('skybox-studio', SkyboxStudio)
