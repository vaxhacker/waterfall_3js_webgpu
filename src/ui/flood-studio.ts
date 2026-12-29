import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { advice } from '@waterfallsim/studio/ui/advice'
import { sliderLabel } from '@waterfallsim/studio/ui/catalog'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { type FloodKey, floodKeys, waterline } from '@waterfallsim/studio/ui/flood-cycle'
import '@waterfallsim/studio/ui/flood-picture'
import '@waterfallsim/studio/ui/flood-strip'
import '@waterfallsim/studio/ui/maker-mark'
import styles from './styles/flood-studio.css'

const dials: readonly FloodKey[] = ['floodPeriod', 'floodHold', 'floodSoak', 'floodDry', 'floodPocket', 'floodStain', 'floodMoss', 'floodLife']

/** Flood Memory: the scene's own waterline in a window, one flood as a strip
 * of time, and a dial for everything that isn't a water level. */
export class FloodStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false },
    running: { type: Boolean },
    preview: { type: Boolean, reflect: true },
    rig: { attribute: false },
    terrain: { attribute: false },
    watchVideo: { attribute: false },
    readTime: { attribute: false },
    chosen: { state: true },
    lit: { state: true },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean
  declare rig?: CameraRig | undefined
  declare terrain?: Terrain | undefined
  declare watchVideo?: VideoFeed | undefined
  declare readTime?: () => number
  /** The control on the bottom line: the last one touched or focused. */
  private declare chosen: FloodKey
  private declare lit: FloodKey | ''
  private fade = 0

  constructor() {
    super()
    this.chosen = 'floodPulse'
    this.lit = ''
  }
  override disconnectedCallback() {
    clearTimeout(this.fade)
    super.disconnectedCallback()
  }
  private readonly take = (event: Event) => {
    const key = event.composedPath().find((el): el is HTMLElement => el instanceof HTMLElement && !!el.dataset.key)?.dataset.key as FloodKey | undefined
    if (!key) return
    this.chosen = key
    if (event.type === 'focusin') return
    this.lit = key
    clearTimeout(this.fade)
    this.fade = window.setTimeout(() => { this.lit = '' }, 1600)
  }
  /** Moving a control turns the flood on with the same edit, as HEADWORKS
   * does. Loading a scene, mapping and pinning leave the switch alone. */
  private readonly engage = (event: CustomEvent<Partial<Settings>>) => {
    this.take(event)
    const patch = event.detail, s = this.settings
    if (s.floodEnabled || s.hardFloor || worksRunning(s) || patch.floodEnabled !== undefined || !Object.keys(patch).some(key => (floodKeys as readonly string[]).includes(key))) return
    event.stopPropagation()
    this.tune({ ...patch, floodEnabled: true })
  }
  private face(key: FloodKey, idle?: string) {
    return html`<div class="dial" data-key=${key}>
      <flow-slider .param=${key} .label=${sliderLabel(key)} .rotary=${true} .compact=${true} .direct=${true} .mask=${0}
        .idleHint=${idle} .value=${this.settings[key]}></flow-slider>
      ${this.settings.routes[key] ? html`<i title="Mapped"></i>` : nothing}
    </div>`
  }
  protected override render() {
    const { settings: s, preview, chosen } = this, live = this.live ?? s, running = !!this.running && !preview
    const works = worksRunning(live), name = sliderLabel(chosen as Parameter)
    const idle = live.hardFloor ? 'Hard floor uses its own water volume.' : undefined
    const held = idle ?? (works ? 'HEADWORKS sets the waterline.' : undefined), hint = held ?? advice.floodEnabled
    return html`<article aria-label=${appTitles.flood} ?inert=${preview} @focusin=${this.take} @pointerdown=${this.take} @choose-level=${(event: CustomEvent<FloodKey>) => { this.chosen = event.detail }} @tune=${this.engage}>
      <flood-picture .settings=${s} .live=${live} .running=${running} .rig=${this.rig} .terrain=${this.terrain} .readTime=${this.readTime}
        .watchVideo=${preview ? undefined : this.watchVideo}></flood-picture>
      <div class="panel">
        <flood-strip .settings=${live} .running=${running} .readTime=${this.readTime} .lit=${this.lit} ?data-off=${works || live.hardFloor || !live.floodEnabled}></flood-strip>
        <div class="dials">${dials.map(key => this.face(key, waterline.includes(key) ? held : idle))}</div>
        <footer>
          <button type="button" class="power" data-setting="floodEnabled" aria-label="Flood memory" aria-pressed=${s.floodEnabled} ?disabled=${!!held}
            aria-description=${hint} data-tip=${hint} @click=${() => this.tune({ floodEnabled: !s.floodEnabled })}><i></i>${s.floodEnabled ? 'On' : 'Off'}</button>
          ${this.pin('floodEnabled', 'Flood memory')}
          <div class="strip" role="group" aria-label=${`Mapping and pin for ${name}`}>
            <p>Move <b>${name.toLowerCase()}</b> with an LFO (A&nbsp;to&nbsp;D) or the sidechain (SC)</p>
            ${this.routing(chosen, name)}
          </div>
          <maker-mark></maker-mark>
        </footer>
      </div>
    </article>`
  }
}
customElements.define('flood-studio', FloodStudio)
