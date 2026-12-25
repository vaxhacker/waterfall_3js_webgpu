import { html } from 'lit'
import type { CameraRig } from '../../../simulation/camera/camera'
import { diveDefaults, diveKeys } from '../../../simulation/camera/moves/dive-design'
import { framingKeys } from '../../../simulation/camera/framing'
import type { Settings } from '../../../simulation/settings/settings'
import { emit, SettingsPanel, type Field } from '../../settings/fields'
import { gripKeys } from './motion-layout'
import { revealSetting } from '../../settings/reveal'
import { framing } from './shot-scope'
import '../../windows/studio-tabs'
import './dive-scope'
import { matchesRecipe, type Recipe } from '../../settings/preset-picker'
import styles from './grip-hand.css'

const shotBase = { diveEnabled: false }
const overhead = { ...shotBase, path: 'Manual', roll: 0, inverted: false, intro: 0, breath: 0 } as const
const riverShot = (s: Settings) => ({
  ...overhead, frameRadius: 10, frameX: -.72, frameY: 6.48,
  frameZ: Math.max(-10, -3.26 - .23 * s.riverLength), frameYaw: 12, framePitch: 61,
})
const moves: readonly Recipe[] = [
  { name: 'Locked tripod', patch: { ...overhead }, partial: true,
    description: 'Stop automatic movement and level the camera.' },
  { name: 'Floating head', patch: { path: 'Manual', intro: .43, settle: 3.2, breath: .6, breathPeriod: 9, rollArc: 1.1 },
    description: 'Soft continuous sway with a short entrance.' },
  { name: 'Survey', patch: { path: 'Drift', drift: .2, panArc: 20, tiltArc: 4, intro: .6, settle: 3, breath: 0 },
    description: 'Sweep twenty degrees to each side with a gentle lift.' },
  { name: 'Push in', patch: { path: 'Dolly', drift: .25, push: .31, intro: 0, breath: 0 },
    description: 'Roll in to 38% of the starting distance and return.' },
  { name: 'High jib', patch: { path: 'Crane', drift: .2, crane: 38, intro: 0, breath: 0 },
    description: 'Rise through a long arc above the target and ease down.' },
  { name: 'Slow orbit', patch: { path: 'Orbit', drift: .1, bankGuard: 100, bankSpace: .4, bankLookahead: 10, intro: 0, breath: 0 },
    description: 'Circle the target in just over a minute with bank clearance.' },
  { name: 'Waterline', patch: { ...diveDefaults, diveEnabled: true },
    description: 'Glide through the waterline and hold below the surface. Keep the current aim and motion path.' },
  { name: 'River view', patch: {}, resolve: riverShot, matches: s => matchesRecipe(s, riverShot(s)),
    description: 'Aim across the upper channel. The upstream river must be enabled to see water here.' },
  { name: 'Print view', patch: { ...overhead, frameRadius: 2.8, frameX: -.3, frameY: .15, frameZ: 2.55, frameYaw: 1, framePitch: 88 },
    description: 'Look down at the pool from 2.8 metres. Keep the current lens and focus.' },
]

const tabs = [
  { id: 'Travel', help: 'Set travel geometry and adjust how the camera clears the banks.' },
  { id: 'Framing', help: 'Set the starting position, target, roll and letterbox bars.' },
  { id: 'Sway', help: 'Shape the entrance and continuous motion.' },
  { id: 'Dive', help: 'Control camera height, crossings, bubbles, lens drips and underwater acoustics.' },
] as const
type Page = typeof tabs[number]['id']
const frame = [...framingKeys, 'roll', 'bars', 'inverted'] as const
const sway = ['intro', 'settle', 'breath', 'breathPeriod', 'rollArc'] as const
const relevant = [...gripKeys, 'pi', 'riverEnabled', 'macroRatio', 'macroRail', 'lensMm', 'fov', 'sensor'] as const
const changed = (a?: Settings, b?: Settings) => relevant.some(k => a?.[k] !== b?.[k])

export class GripHand extends SettingsPanel {
  static override properties = {
    live: { attribute: false, hasChanged: changed },
    rig: { attribute: false },
    page: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare live?: Settings
  declare rig?: CameraRig
  declare private page?: Page

  async reveal(key: Field) {
    if (!gripKeys.some(k => k === key)) return false
    if (diveKeys.some(k => k === key)) this.page = 'Dive'
    else if (this.page === 'Dive' || !this.page && this.settings.diveEnabled || !['path', 'drift', 'smoothing'].includes(key))
      this.page = frame.some(k => k === key) ? 'Framing' : sway.some(k => k === key) ? 'Sway' : 'Travel'
    await this.updateComplete
    return revealSetting(this, key)
  }

  /** With automatic framing a stored azimuth alone has no effect. Promote
   * the actual orbit to an explicit shot on the first framing gesture. */
  private editFrame(e: CustomEvent<Partial<Settings>>) {
    if (this.settings.frameRadius || !framingKeys.some(k => e.detail[k] !== undefined)) return
    e.stopPropagation()
    this.tune({ ...framing(this.settings, this.rig), ...e.detail })
  }
  private status(s: Settings) {
    if (this.rig?.auto) return 'Frozen orbit'
    if (s.path === 'Upstream' && !s.riverEnabled) return 'River off'
    if (s.path === 'Upstream' && this.rig?.reducedMotion) return 'Reduced motion'
    if (s.path !== 'Manual') return `${(2 * Math.PI / s.drift).toFixed(1)} s / ${s.path === 'Drift' ? 'pan' : 'cycle'}`
    if (s.breath && !this.rig?.reducedMotion) return `${s.breathPeriod.toFixed(1)} s / sway`
    return s.frameRadius ? 'Custom frame' : 'Auto frame'
  }
  private dive(s: Settings, reduced: boolean) {
    const status = !s.diveEnabled ? 'Off' : reduced ? 'Reduced motion' :
      s.diveLoop && s.diveTravel ? `${s.divePeriod.toFixed(1)} s / cycle` : 'Single dive'
    return html`<dive-scope .settings=${this.settings} .live=${s} .rig=${this.rig}></dive-scope>
      <div class="transport">
        ${this.control('diveEnabled')}
        <div ?data-idle=${!s.diveEnabled}>${this.slider('diveHeight')}</div>
        <div ?data-idle=${!s.diveEnabled || reduced}>${this.slider('diveEase')}</div>
        <output>${status}</output>
        <button class="take" type="button" ?disabled=${reduced || !s.diveEnabled || !s.diveEase}
          aria-description="Return to the original path and repeat the descent. Keep simulation and path time."
          @click=${() => emit(this, 'replay', 'dive')}>Replay dive</button>
      </div>`
  }
  private diveControls(s: Settings) {
    const reduced = this.rig?.reducedMotion
    return html`<section>
      <div>
        <h2>Cycle</h2>
        <div ?data-idle=${reduced || !s.diveEnabled}>${this.control('diveLoop')}</div>
        <div class="stack" ?data-idle=${reduced || !s.diveEnabled || !s.diveLoop}>
          ${this.sliders('divePeriod', 'diveTravel')}
        </div>
      </div>
      <div>
        <h2>Water &amp; glass</h2>
        <div class="stack" ?data-idle=${!s.diveEnabled}>${this.sliders('diveBubbles', 'diveWet')}</div>
        <div ?data-idle=${!s.diveEnabled || !s.diveWet}>${this.slider('diveDry')}</div>
      </div>
      <div>
        <h2>Listener</h2>
        <div ?data-idle=${!s.diveEnabled}>${this.slider('diveMuffle')}</div>
        <div ?data-idle=${!s.diveEnabled || !s.diveMuffle}>${this.slider('diveCutoff')}</div>
      </div>
    </section>`
  }
  private panel(page: Page, s: Settings) {
    if (page === 'Dive') return this.diveControls(s)
    if (page === 'Framing') return html`<section class="frame" @tune=${this.editFrame}>
      <div><h2>${s.frameRadius ? 'Starting view' : 'Auto framing'}</h2>
        ${this.sliders('frameRadius', 'frameYaw', 'framePitch')}</div>
      <div><h2>Target</h2>${this.sliders('frameX', 'frameY', 'frameZ')}</div>
      <div><h2>Composition</h2>${this.slider('roll')}${this.control('bars')}${this.control('inverted')}</div>
    </section>`
    if (page === 'Sway') return html`<section class="sway" ?data-idle=${this.rig?.reducedMotion || this.rig?.auto}>
      <div><h2>Entrance</h2>${this.slider('intro')}<div ?data-idle=${!s.intro}>${this.slider('settle')}</div></div>
      <div><h2>Continuous</h2>${this.slider('breath')}<div ?data-idle=${!s.breath}>${this.slider('breathPeriod')}</div></div>
      <div><h2>Roll</h2><div ?data-idle=${!s.intro && !s.breath}>${this.slider('rollArc')}</div>
        ${this.rig?.reducedMotion ? html`<small>Reduced motion · sway off</small>` : ''}
      </div>
    </section>`
    return html`<section>
      <div>
        <h2>Drift</h2>
        <div class="dials" ?data-idle=${s.path !== 'Drift' || this.rig?.auto}>
          ${this.dial('panArc', 'Drift arc')}${this.dial('tiltArc', 'Drift pitch')}
        </div>
        ${this.slider('zoomRise')}
      </div>
      <div>
        <h2>Dolly &amp; crane</h2>
        <div ?data-idle=${s.path !== 'Dolly' || this.rig?.auto}>${this.slider('push')}</div>
        <div ?data-idle=${s.path !== 'Crane' || this.rig?.auto}>${this.slider('crane')}</div>
      </div>
      <div>
        <h2>${s.macroRatio ? 'Macro · guard off' : 'Clearance'}</h2>
        <div ?data-idle=${s.macroRatio}>${this.slider('bankGuard')}</div>
        <div class="stack" ?data-idle=${!s.bankGuard || s.macroRatio}>${this.sliders('bankSpace', 'bankLookahead')}</div>
      </div>
    </section>`
  }
  protected override render() {
    const s = this.live ?? this.settings
    const page = this.page ?? (s.diveEnabled ? 'Dive' : s.path === 'Manual' ? 'Framing' : 'Travel')
    const moving = !!this.rig?.auto || (s.path !== 'Manual' && (s.path !== 'Upstream' || s.riverEnabled && !this.rig?.reducedMotion))
    const reduced = !!this.rig?.reducedMotion
    return html`<article class="grip">
      <header>
        <h1><svg viewBox="0 0 50 36" aria-hidden="true">
          <path d="M2 3h14v5H7v8H2zm32 0h14v13h-5V8h-9zM2 20h5v8h9v5H2zm41 0h5v13H34v-5h9z"/>
          <path d="M14 23 31 7l5 5-17 16zM27 20l4-4 8 8-5 5z"/>
        </svg>GR<span>1</span>PH<span>4</span>ND</h1>
        <preset-picker instant compact subject="Shot" .base=${shotBase} .recipes=${moves} .settings=${this.settings}
          @recipe-applied=${(e: CustomEvent<string>) => {
            if (e.detail === 'Waterline') {
              this.page = 'Dive'
              emit(this, 'replay', 'dive')
            } else if (page === 'Dive') this.page = 'Travel'
          }}></preset-picker>
        <button class="reset" type="button" aria-description="Restore this scene’s camera position, path, timing and composition. Keep Lens settings and mappings."
          @click=${() => emit(this, 'reset-shot', null)}>Reset shot</button>
      </header>
      <div class="body">
        <div class="monitor">
          ${page === 'Dive' ? this.dive(s, reduced) : html`<shot-scope .settings=${this.settings} .live=${s} .rig=${this.rig}></shot-scope>
          <div class="transport">
            ${this.control('path')}
            <div ?data-idle=${!moving}>${this.slider('drift')}</div>
            ${this.slider('smoothing')}
            <output>${this.status(s)}</output>
            <button class="take" type="button" ?disabled=${reduced || !s.intro || this.rig?.auto}
              aria-description="Restart the entrance without restarting the simulation or the camera path."
              @click=${() => emit(this, 'replay', null)}>Replay entrance</button>
          </div>`}
        </div>
        <studio-tabs .tabs=${tabs} .selected=${page} label="Camera controls"
          @change-view=${(e: CustomEvent<Page>) => { this.page = e.detail }}>
          ${this.panel(page, s)}
        </studio-tabs>
      </div>
    </article>`
  }
}
customElements.define('grip-hand', GripHand)
