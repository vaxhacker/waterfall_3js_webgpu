import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, svg, type PropertyValues } from 'lit'
import type { DropProfile } from '@waterfallsim/studio/scene/drop-profile'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { type dropletKeys } from '@waterfallsim/studio/scene/drop-programs'
import { blendNames, hasMixture, mixtureProperties } from '@waterfallsim/studio/scene/liquid-mix'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/preset-picker'
import { opticalFields } from '@waterfallsim/studio/ui/drop-loupe'
import styles from './styles/droplets.css'

const emblem = html`<svg width="42" height="48" viewBox="-22 -26 44 52" fill="none" aria-hidden="true">
  ${Array.from({ length: 6 }, (_, i) => svg`<path
    transform=${`translate(${i * 1.13} ${i * 1.44}) scale(${1 - i * 0.144})`}
    d="M0-23C-4-13-18-6-18 5a18 18 0 0 0 36 0C18-6 4-13 0-23Z"
    stroke="currentColor" vector-effect="non-scaling-stroke"/>`)}
</svg>`

export class DropletStudio extends SettingsPanel {
  declare scene?: object | undefined
  static override properties = {
    scene: { attribute: false },
    live: { attribute: false },
    readTime: { attribute: false },
    running: { type: Boolean },
    activeDial: { state: true },
    activeGrip: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare live?: Settings
  declare readTime?: () => number
  declare running?: boolean

  declare private activeDial: typeof dropletKeys[number] | undefined
  declare private activeGrip: keyof DropProfile | null

  protected override get sliderVisit() { return this.scene ?? this.editVisit }

  protected override shouldUpdate(changes: PropertyValues<this>) {
    if (!super.shouldUpdate(changes)) return false
    const previous = changes.get('live'), live = this.live
    // The material label and the magnifier share the same liquid and shape inputs.
    return !previous || !live || changes.size !== 1 || opticalFields.some(key => previous[key] !== live[key])
  }

  private knob(key: typeof dropletKeys[number], label: string, idle?: string) {
    const show = () => { this.activeDial = idle ? undefined : key }
    const clear = () => { if (this.activeDial === key) this.activeDial = undefined }
    return html`<div class="control" data-control=${key} ?data-idle=${!!idle} ?data-grip=${this.activeGrip === key}
      @pointerenter=${show} @pointerleave=${clear} @focusin=${show} @focusout=${clear}>
      <div ?inert=${!!idle}>${this.dial(key, label)}</div>
      ${idle ? html`<span class="inactive" data-tip=${controls[key][0] + ' · ' + idle}>${label}<i>${idle}</i></span>` : ''}
    </div>`
  }

  protected override render() {
    const s = this.settings
    const fluid = this.live ?? s
    const material = blendNames(fluid).join(' + ')
    const index = (hasMixture(fluid) ? mixtureProperties(fluid) : fluid).ior.toFixed(3)
    const uniform = s.dropMin === s.dropMax && !s.routes.dropMin && !s.routes.dropMax
    const fixed = !s.dropPulse && !s.routes.dropPulse
    const rigid = !s.variance && !s.routes.variance
    return html`
      <div class="instrument">
        <header>
          <div class="identity">${emblem}<strong>${appTitles.droplets}</strong></div>
          <div class="material" data-tip=${`${material} · Refractive index ${index}. Follows the scene liquid.`}>
            <b>${material}</b> <span>n ${index}</span>
          </div>
          <div class="program">
            <preset-picker .scene=${this.scene} instant compact subject="Droplet" .bank=${appBanks.droplets} .settings=${s}></preset-picker>
          </div>
        </header>
        <div class="bench">
          <drop-loupe .scene=${this.scene} .settings=${s} .live=${this.live} .activeDial=${this.activeDial} .readTime=${this.readTime} .running=${this.running}
            @profile-focus=${(e: CustomEvent<keyof DropProfile | null>) => { this.activeGrip = e.detail }}
            @profile-edit=${(e: CustomEvent<Partial<DropProfile>>) => this.tune(e.detail)}></drop-loupe>
          <section class="shape" aria-label="Profile">
            <h3>Profile</h3>
            ${this.knob('dropAspect', 'Length')}${this.knob('dropTaper', 'Taper')}
            ${this.knob('dropWaist', 'Waist')}${this.knob('dropBend', 'Bend')}
          </section>
          <section class="sizes" aria-label="Size distribution">
            <h3>Distribution</h3>
            ${this.knob('dropMin', 'Fine radius')}${this.knob('dropMax', 'Coarse radius')}
            ${this.knob('dropBias', 'Size bias', uniform ? 'Equal radii' : undefined)}${this.knob('beads', 'Scale')}
          </section>
          <section class="motion" aria-label="Oscillation">
            <h3>Oscillation</h3>
            ${this.knob('dropPulse', 'Pulse')}${this.knob('dropHertz', 'Rate', fixed ? 'Pulse off' : undefined)}
          </section>
          <section class="flight" aria-label="In flight">
            <h3>In flight</h3>
            ${this.knob('variance', 'Variation')}${this.knob('stretch', 'Stretch', rigid ? 'Variation off' : undefined)}
          </section>
        </div>
      </div>
    `
  }
}
customElements.define('droplet-studio', DropletStudio)
