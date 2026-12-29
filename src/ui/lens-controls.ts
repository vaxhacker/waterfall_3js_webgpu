import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { keysOf, motion } from '@waterfallsim/studio/scene/picture-devices'
import { videoPreview } from '@waterfallsim/studio/ui/video-preview'
import { appBanks, extraBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { extensionLoss, focusPatch, reproduction, workingDistance } from '@waterfallsim/studio/scene/close-focus'
import { focusDistance } from '@waterfallsim/studio/scene/environment'
import {
  activeProfile, angleOfView, focalLength, lensCharacter, lensExposure, objectives,
  zoomProfile, type lensKeys,
} from '@waterfallsim/studio/scene/lens'
import { filterMenu, lensMenu } from '@waterfallsim/studio/ui/lens-pictures'
import '@waterfallsim/studio/ui/device-power'
import '@waterfallsim/studio/ui/face-picker'
import { controls, textureIds, type Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { emit } from '@waterfallsim/studio/ui/events'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { distanceText } from '@waterfallsim/studio/ui/lens-optics'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import { LensRing, type Ring } from '@waterfallsim/studio/ui/lens-ring'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/lens.css'
import { gorgeLand } from '@waterfallsim/studio/scene/basalt-gorge'
import { multnomahViews } from '@waterfallsim/studio/scene/multnomah-views'
import { matchesRecipe } from '@waterfallsim/studio/ui/recipes'
import overlookPhoto from './samples/multnomah-overlook.webp'
import tiersPhoto from './samples/multnomah-tiers.webp'
import basinPhoto from './samples/multnomah-basin.webp'
import outletPhoto from './samples/multnomah-outlet.webp'
import upperPhoto from './samples/multnomah-upper.webp'
import archPhoto from './samples/multnomah-arch.webp'
import deckPhoto from './samples/multnomah-deck.webp'
import railPhoto from './samples/multnomah-rail.webp'
import mossPhoto from './samples/multnomah-moss.webp'
import poolPhoto from './samples/multnomah-pool.webp'

const multnomahImages = {
  overlook: overlookPhoto, tiers: tiersPhoto, upper: upperPhoto, basin: basinPhoto, outlet: outletPhoto,
  arch: archPhoto, deck: deckPhoto, rail: railPhoto, moss: mossPhoto, pool: poolPhoto,
} satisfies Record<keyof typeof multnomahViews, string>

type Dial = Extract<typeof lensKeys[number], keyof typeof controls>
const manualHint = 'Use the saved focus distance and sweep. A focus ring adjustment also selects Manual.'
const pickHint = 'Pick a surface in the scene to set manual focus once and stop focus travel. Escape cancels.'
const macroHint = 'Pick a new camera target for a 100 mm macro shot at 1∶8, ƒ/8 with 55% lens blur. Escape cancels.'
const adjustFocus = ['focus', 'focusPull', 'macroFocus', 'macroSweep'] as const

function valueText(key: Dial, x: number) {
  if (key === 'lensMm' && !x) return 'Auto'
  if (key === 'exposureTime') return `1/${Math.round(x)} s`
  const value = Number(x.toFixed(key === 'macroRatio' ? 3 : 2))
  return key === 'fStop' ? `ƒ/${value}` : displayValue(key, value)
}

export class LensControls extends InstrumentPanel {
  static override properties = {
    live: { attribute: false },
    watchVideo: { attribute: false },
    readTime: { attribute: false },
    readTargetDistance: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare live?: Settings
  declare watchVideo?: VideoFeed
  declare readTime?: () => number
  declare readTargetDistance?: () => number
  private readonly focusGestures = new SceneGesture(this)
  private readonly ring = new LensRing(key => this.gesturesFor(key), this.manual, () => this.settings)
  private gesturesFor(key: Dial) {
    return key === 'focus' || key === 'macroFocus' ? this.focusGestures : this.gestures
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    // Macro swaps a ring and a trim in place. Retire only that pair so the
    // macro control itself can continue to move across zero.
    const old = changed.get('settings')
    if (!old || !!old.macroRatio === !!this.settings.macroRatio) return
    this.focusGestures.retire()
    this.manual.end('focus')
    this.manual.end('macroFocus')
  }

  private get actual() { return this.live ?? this.settings }

  constructor() {
    super()
    videoPreview(this)
    // Camera movement continues on paused frames. Refresh only while a
    // sweep or a follow operation can change the measured plane.
    new VisibleMeter(this, 48, () => {
      const s = this.actual
      return !!s && (s.followFocus || !!(this.running && (s.macroRatio ? s.macroSweep : s.focusPull)))
    }, () => {
      const s = this.actual
      const next = this.distance(s)
      if (distanceText(next) !== distanceText(this.lastDistance)) this.requestUpdate()
    })
  }

  private lastDistance = 0
  private distance(s: Settings) {
    return focusDistance(s, this.readTime?.() ?? 0, s.followFocus ? this.readTargetDistance?.() : undefined)
  }

  /** A manual edit selects its physical control. Presets retain the fields
   * outside their own bank, including focus tracking. */
  private edit(event: CustomEvent<Partial<Settings>>) {
    const patch = event.detail
    if (Object.keys(patch).length !== 1) return
    const profile = activeProfile(this.settings) !== 'Original'
    if (patch.fov !== undefined && (this.settings.lensMm || profile)) {
      event.stopPropagation()
      this.tune({ ...patch, lensMm: 0, ...(profile ? { profileBypass: true } : {}) })
    } else if (patch.lensMm !== undefined && profile) {
      event.stopPropagation()
      this.tune({ ...patch, profileBypass: true })
    } else if (this.settings.followFocus && adjustFocus.some(key => key in patch)) {
      event.stopPropagation()
      this.tune({ ...patch, followFocus: false })
    }
  }

  private focusMode(followFocus: boolean) {
    if (this.settings.followFocus !== followFocus) this.tune({ followFocus })
  }

  private finder(s: Settings) {
    const follow = this.settings.followFocus
    const description = 'Final scene with the current lens. The centre mark shows the optical axis.'
    return html`<section class="finder" aria-label="Viewfinder">
      <div class="screen" data-tip=${description}>
        <canvas width="640" height="360" role="img" aria-label="Scene output" ?hidden=${!this.watchVideo}></canvas>
        ${this.watchVideo ? html`<svg viewBox="0 0 320 180" aria-hidden="true">
          <g fill="none" stroke="#f8f8e5" opacity=".84">
            <path d="M12 24V11H27 M293 11H308V24 M12 156V169H27M293 169H308V156"/>
            <path d="M138 83V76H148M172 76H182V83M138 97V104H148M172 104H182V97"/>
            <path d="M153 90h14M160 83v14" stroke=${s.followFocus ? '#7cffa7' : '#ffce98'} stroke-width="1.4"/>
          </g>
        </svg>` : html`<span>Scene preview unavailable</span>`}
      </div>
      <output class="meter" aria-live="off">
        <b>${s.followFocus ? 'AF' : 'MF'} ${distanceText(this.lastDistance)}</b>
        <span>${valueText('exposureTime', s.exposureTime)}</span>
        <span data-tip="Lens exposure including neutral density, extension and polarizer losses before ISO gain.">${lensExposure(s).toFixed(2)} EV</span>
      </output>
      <div class="modes" role="group" aria-label="Focus">
        <button type="button" aria-pressed=${!follow} aria-description=${manualHint}
          @click=${() => this.focusMode(false)}>Manual</button>
        <button type="button" data-setting="followFocus" aria-label="Follow waterfall"
          aria-pressed=${follow} aria-description=${advice.followFocus}
          @click=${() => this.focusMode(true)}>Follow waterfall</button>
        <button class="pick" type="button" aria-description=${pickHint}
          @click=${() => emit(this, 'pick-lens', 'focus')}>Pick once</button>
        ${this.pin('followFocus', 'Follow waterfall')}
      </div>
    </section>`
  }

  private exact(key: Dial, base = this.settings[key]) {
    const label = controls[key][0]
    return html`<precise-value .scene=${this.scene} .param=${key} .value=${base}
      .text=${valueText(key, base)} .label=${label}></precise-value>`
  }

  private barrel(key: Ring, title: string) {
    const s = this.actual
    const prime = key === 'lensMm' && activeProfile(this.settings) !== 'Original'
    const base = prime ? focalLength(this.settings) : this.settings[key]
    const follows = (key === 'focus' || key === 'macroFocus') && s.followFocus
    // A manual takeover starts at the visible plane, even if the saved
    // manual distance predates a zoom. Cancelling restores the stored value.
    const tracked = follows ? focusPatch(s, this.lastDistance)[key] : undefined
    const value = tracked ?? (key === 'lensMm' ? focalLength(s) : s[key])
    const note = follows ? 'Adjusting this ring selects Manual. '
      : prime ? 'Adjusting the focal length switches the profile off. ' : ''
    const undo = prime ? { lensMm: this.settings.lensMm, profileBypass: false } : undefined
    const label = controls[key][0]
    const zoom = activeProfile(this.settings) === zoomProfile
    return html`<div class="barrel" data-ring=${key} ?hidden=${(zoom && key === 'lensMm') || (!zoom && key === 'lensZoom')}>
      <div class="plate">
        <label for=${key} data-tip=${note + advice[key]}>${title}</label>
        ${this.exact(key, tracked ?? base)}
        ${this.routing(key, label)}
      </div>
      ${this.ring.render(key, base, value, valueText(key, tracked ?? base), note, follows, undo)}
    </div>`
  }

  private trim(key: Dial, title: string, inactive = '', hidden = false) {
    const [label, min, max, step] = controls[key]
    const live = this.actual[key]
    const value = this.settings[key]
    const hint = inactive ? `${inactive} ${advice[key]}` : advice[key]
    const text = valueText(key, value)
    const changed = live !== value
    const readout = changed ? `${text} · Live ${valueText(key, live)}` : text
    return html`<div class="trim" ?hidden=${hidden} ?data-inactive=${!!inactive}>
      <div class="legend"><label for=${key} data-tip=${hint}>${title}</label>${this.exact(key)}</div>
      <div class="rail" style="--level:${100 * (live - min) / (max - min)}%">
        <input type="range" data-setting=${key} aria-label=${label} id=${key}
          aria-valuetext=${readout} aria-description=${hint} data-tip=${hint}
          min=${min} max=${max} step=${step} .value=${String(value)}
          @pointerdown=${(e: PointerEvent) => {
            if (e.button || !e.isPrimary || !this.manual.begin(e, key, value)) {
              e.preventDefault()
              return
            }
            this.gesturesFor(key).watch(e, () => this.manual.end(key))
          }}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.manual.begin(e, key, value))}
          @input=${(e: Event) => {
            const next = (e.currentTarget as HTMLInputElement).valueAsNumber
            this.manual.move(key, next)
            emit(e.currentTarget as Element, 'tune', { [key]: next })
          }}>
        ${changed ? html`<i aria-hidden="true"></i>` : nothing}
      </div>
      ${this.routing(key, label)}
    </div>`
  }

  private power(key: 'opticsBypass' | 'profileBypass' | 'filterBypass', label: string, name: string) {
    return html`<div class="power"><device-power small console field=${key} label=${label} accessible=${name}
      .enabled=${!this.settings[key]} .hint=${advice[key]}
      @power-change=${(e: CustomEvent<boolean>) => this.tune({ [key]: !e.detail })}></device-power>
      ${this.pin(key, 'Bypass ' + name.toLowerCase())}</div>`
  }

  private fit(key: 'lensProfile' | 'opticalFilter', id: string) {
    const bypass = key === 'lensProfile' ? 'profileBypass' : 'filterBypass'
    const enable = id !== 'Original' && id !== 'None' && this.settings[bypass]
    if (this.settings[key] === id && !enable) return
    this.tune({ [key]: id, ...(enable ? { [bypass]: false } : {}) })
  }

  private accessories(s: Settings) {
    const { lensProfile, opticalFilter, opticsBypass, profileBypass, filterBypass } = this.settings
    const prime = lensProfile === 'Original' ? undefined : objectives[lensProfile]
    const filter = opticalFilter !== 'None'
    const grad = opticalFilter === 'Graduated ND'
    const polar = opticalFilter === 'Circular polarizer'
    const profileOff = opticsBypass ? 'Added optics off' : profileBypass ? 'Profile off' : ''
    const filterOff = opticsBypass ? 'Added optics off' : filterBypass ? 'Filter off' : ''
    const { bend, falloff } = lensCharacter(s)
    const shape = bend > 0 ? 'Barrel' : bend < 0 ? 'Pincushion' : 'Straight'
    const loss = (ev: number) => `${ev > 0 ? '−' : ''}${ev.toFixed(2)} EV`
    return html`<section class="lens-rack" aria-label="Added optics">
      <div class="mounts">
        ${this.power('opticsBypass', 'Optics', 'Added optics')}
        <div class="mount" ?data-off=${!!profileOff}>
          ${this.power('profileBypass', 'Profile', 'Lens profile')}
          <face-picker setting="lensProfile" label="Lens profile" .hint=${advice.lensProfile}
            .value=${lensProfile} .options=${lensMenu}
            @choose=${(e: CustomEvent<string>) => this.fit('lensProfile', e.detail)}></face-picker>
          ${this.pin('lensProfile', 'Lens profile')}
        </div>
        <div class="mount" ?data-off=${!!filterOff}>
          ${this.power('filterBypass', 'Filter', 'Optical filter')}
          <face-picker setting="opticalFilter" label="Optical filter" .hint=${advice.opticalFilter}
            .value=${opticalFilter} .options=${filterMenu}
            @choose=${(e: CustomEvent<string>) => this.fit('opticalFilter', e.detail)}></face-picker>
          ${this.pin('opticalFilter', 'Optical filter')}
        </div>
      </div>
      <div class="glass-dials" ?hidden=${!prime && !filter}>
        ${this.trim('lensCharacter', 'Character', profileOff, !prime)}
        ${prime ? html`<div class="signature">
          <output aria-live="off" data-tip="Radial shape and maximum loss at the corners. Stopping down reduces the shading.">
            ${profileOff || `${shape} · ${loss(falloff)}`}
          </output>
          <button type="button" aria-description="Set the reference aperture and iris blade count."
            @click=${() => this.tune({ fStop: prime.stop, blades: prime.blades })}>
            Set ƒ/${prime.stop} · ${prime.blades} blades
          </button>
        </div>` : nothing}
        ${this.trim('filterStrength', 'Filter strength', filterOff, !filter)}
        ${this.trim('filterAngle', 'Rotation', filterOff, !grad && !polar)}
        ${this.trim('gradStops', 'Density', filterOff, !grad)}
        ${this.trim('gradPosition', 'Position', filterOff, !grad)}
        ${this.trim('gradSoftness', 'Softness', filterOff, !grad)}
        ${polar ? html`<output class="loss" aria-live="off">${filterOff || loss(1.5 * s.filterStrength / 100)}</output>` : nothing}
      </div>
    </section>`
  }

  private gorgeCameras() {
    if (!gorgeLand(this.settings)) return nothing
    const crossing = this.settings.bridgeModel !== 'None'
    const cameras = Object.entries(multnomahViews).filter(([id]) => crossing || !['arch', 'deck', 'rail'].includes(id))
    return html`<section class="multnomah-strip" aria-label="Basalt gorge cameras">
      <strong>Basalt gorge</strong>
      <span>Choose a camera · keeps the water and weather</span>
      <div class=${crossing ? 'crossing' : 'ravine'}>
        ${cameras.map(([id, { label, hint, patch }]) => html`
          <button type="button" data-tip=${hint} aria-description=${hint}
            aria-pressed=${matchesRecipe(this.settings, patch)}
            @click=${() => this.tune({ ...patch })}>
            <img alt="" src=${multnomahImages[id as keyof typeof multnomahViews]} />
            ${label}
          </button>`)}
      </div>
    </section>`
  }

  protected override render() {
    if (!this.settings) return nothing
    const s = this.actual
    const mm = focalLength(s)
    const m = reproduction(s, mm)
    this.lastDistance = this.distance(s)
    const close = !!this.settings.macroRatio
    const blur = textureIds.indexOf(s.look) < 2 ? `${s.look} bypasses blur.` : !s.aperture ? 'Lens blur is at zero.' : ''
    const macro = m ? '' : 'Macro is off.'
    const manual = s.followFocus ? 'Adjusting this control selects Manual.' : ''
    const fitted = activeProfile(this.settings) !== 'Original'
    const locked = fitted ? 'Adjusting the field of view switches off the profile and selects Auto.'
      : this.settings.lensMm ? 'Adjusting the field of view selects Auto.' : ''
    const compensation = extensionLoss(s, mm)
    return html`<article aria-label=${appTitles.lens} @tune=${this.edit}>
      <header>
        <div class="camera-home">
          <h2><i></i>${appTitles.lens}</h2>
          <button type="button" aria-keyshortcuts="R Shift+R"
            aria-description="Restore this scene’s camera and lens. Shift-click for a wide shot of the waterfall. Other edits stay in place."
            @click=${(e:MouseEvent) => emit(this,'reset-view',e.shiftKey)}>Reset view <kbd>R</kbd></button>
        </div>
        <preset-picker .scene=${this.scene} instant compact .bank=${extraBanks.lens[0]} .settings=${fitted ? { lensMm: focalLength(this.settings) } : this.settings} subject="Focal length"></preset-picker>
        <preset-picker .scene=${this.scene} instant compact .bank=${appBanks.lens} .settings=${this.settings} subject="Aperture"></preset-picker>
        <preset-picker .scene=${this.scene} instant compact .bank=${extraBanks.lens[1]} .settings=${this.settings} subject="Macro lens"></preset-picker>
      </header>
      ${this.gorgeCameras()}
      ${this.accessories(s)}
      <div class="bench">
        <lens-optics .mm=${mm} .sensor=${s.sensor} .focusPlane=${this.lastDistance} .view=${angleOfView(s)}
          .stop=${s.fStop} .count=${s.blades} .round=${s.roundIris} .angle=${s.irisAngle}></lens-optics>
        ${this.finder(s)}
      </div>
      <div class="rings">
        ${this.barrel('fStop', 'Aperture')}
        ${this.barrel('lensMm', 'Focal length')}
        ${this.barrel('lensZoom', 'Tele zoom')}
        ${this.barrel(close ? 'macroFocus' : 'focus', close ? 'Fine focus' : 'Focus')}
      </div>
      <div class="banks">
        <section class="iris">
          <h3>Iris &amp; bokeh <small>${blur || valueText('fStop', s.fStop)}</small></h3>
          ${this.trim('aperture', 'Lens blur')}
          ${this.trim('bokeh', 'Highlights', blur)}
          ${this.trim('blades', 'Blades', blur)}
          ${this.trim('roundIris', 'Rounding', blur)}
          ${this.trim('irisAngle', 'Rotation', blur)}
          ${this.trim('stretchLens', 'Squeeze', blur)}
          ${this.trim('macroVignette', 'Cat-eye', macro || blur)}
          ${this.trim('macroStack', 'Sharp depth', macro || blur)}
        </section>
        <section class="exposure">
          <h3>View &amp; exposure <small>${s.lensMm || fitted ? valueText('lensMm', mm) : 'Auto'}</small></h3>
          ${this.trim('sensor', 'Sensor')}
          ${this.trim('fov', 'View angle', locked)}
          ${this.trim('exposureLink', 'Link iris')}
          ${this.trim('exposureTime', 'Shutter', s.exposureLink ? '' : 'Link iris is at zero.')}
          ${this.trim('neutralDensity', 'ND filter')}
          ${this.trim('macroComp', 'Compensate', macro)}
          <output class="report" aria-live="off">
            ${m ? html`<span>${(1000 * workingDistance(s, mm)).toFixed(1)} mm working distance · ${(mm * m).toFixed(1)} mm extension</span>
              <span>ƒ/${(s.fStop * (1 + m)).toFixed(1)} effective · ${(s.sensor / m).toFixed(1)} mm field · ${compensation.toFixed(2)} EV loss</span>`
              : html`<span>${s.exposureLink ? `Iris & shutter linked ${Math.round(s.exposureLink)}%` : 'Iris & shutter unlinked'}</span>
                <span>${s.lensMm || fitted ? 'View angle selects Auto' : `Auto · ${mm.toFixed(1)} mm focal length`}</span>`}
          </output>
        </section>
        <section class="focus">
          <h3>Focus &amp; macro <small>${m ? `${m.toFixed(3)}×` : 'Macro off'}</small></h3>
          ${this.trim('tiltFocus', 'Tilt', blur)}
          ${this.trim('pullRate', 'Rack rate', !s.focusPull && !s.macroSweep ? 'Focus sweep and travel are both at zero.' : '')}
          ${this.trim('focusPull', 'Sweep', m ? 'Macro uses Travel.' : manual)}
          ${this.trim('macroRatio', 'Macro')}
          ${this.trim('macroRail', 'Rail', macro)}
          ${close ? this.trim('focus', 'Wide focus', 'Macro uses Fine focus.') : this.trim('macroFocus', 'Fine focus', macro)}
          ${this.trim('macroSweep', 'Travel', macro || manual)}
          <button type="button" class="pick macro" aria-description=${macroHint}
            @click=${() => emit(this, 'pick-lens', 'macro')}>Pick macro · 1∶8</button>
        </section>
      </div>
      <section class="motion-optics">
        <h3>Motion &amp; streaks</h3>
        ${keysOf(motion).map(key => this.liveLevel(key, { live: this.live, inPlace: true }))}
      </section>
    </article>`
  }
}
customElements.define('lens-controls', LensControls)
