import { html } from 'lit'
import { dyePatch, dyeRamp, dyeRecipes, loadPigments, pigments, type Pigment } from '../sim/dye'
import { riverVelocity } from '../sim/discharge'
import { fallTime } from '../sim/nappe'
import type { Settings } from '../sim/settings'
import { zoneLabels, zones, type Zone } from '../sim/zones'
import { emit, SettingsPanel } from './fields'
import './recipes'
import './settings-details'
import controlStack from './styles/control-stack.css'
import dyeStyles from './styles/dye.css'

export type DyeAction = 'fill' | 'pick' | 'dose' | 'clear' | 'undo' | 'photo' | { pigment: Pigment }
const recipes = [
  { name: 'Kingfisher', patch: dyeRecipes.Kingfisher, description: 'Continuous turquoise, amber and green over the lip. Enables the river.' },
  { name: 'Madder', patch: dyeRecipes.Madder, description: 'Release warm pulses into the river and watch each arrival. Enables the river.' },
  { name: 'Porcelain', patch: dyeRecipes.Porcelain, description: 'Spread cobalt and gold across a pale ground. Enables the river. Try Print view after a few seconds.' },
]
function reading(s: Settings) {
  if (!s.riverEnabled) return 'Choose a recipe or River view to open the river.'
  if (!s.dyeEnabled) return 'Dye is off. Your last trace is saved.'
  if (s.dyeHold) return 'Print held. Change pigments, frame the pool or open Photo.'
  if (s.freeze === 100) return 'Frozen solid. Lower Frozen fraction to move the dye.'
  if (s.fallDirection < 0) return s.riverLinked ? 'Reverse flow carries dye upstream.' : 'The jet is travelling back up to the lip.'
  const v = riverVelocity(s)
  if (!s.flow || !s.fallDirection || !v) return 'Still water. Check the channel speed, flow and fall direction.'
  const trip = s.dyeStation * s.riverLength / (100 * v) + fallTime(s) / s.fallDirection
  return `First arrival ≈ ${trip.toFixed(1)} s · bends and bank drag add time`
}

class DyeControls extends SettingsPanel {
  static override styles = [...super.styles, controlStack, dyeStyles]
  private zone: Zone | '' = ''

  private command(action: DyeAction) {
    emit(this, 'dye-action', action)
  }
  private send() {
    const zone = this.zone
    const ramp = dyeRamp(this.settings)
    emit(this, 'send-color', {
      hex: ramp[2], ramp, target: zone ? 'zone' : 'stop', ...(zone ? { zone } : {}),
    })
  }
  private view(pool: boolean) {
    this.tune({
      path: 'Manual', inverted: false, roll: 0,
      ...(pool ? {
        frameRadius: 2.8, frameX: -.3, frameY: .15, frameZ: 2.55, frameYaw: 1, framePitch: 88, focus: 2.8, aperture: 0,
      } : {
        riverEnabled: true, frameRadius: 10, frameX: -.72, frameY: 6.48,
        frameZ: -3.26 - .23 * this.settings.riverLength, frameYaw: 12, framePitch: 61,
      }),
    })
  }
  protected override render() {
    const s = this.settings
    const ramp = dyeRamp(s)
    const dose = s.dyeEnabled && s.riverEnabled && !s.dyeHold && s.freeze < 100 && !!s.dyeDose
    return html`
      ${this.control('dyeEnabled')}
      <recipe-buttons .recipes=${recipes} .settings=${s} subject="Dye recipes"></recipe-buttons>
      <small class="reading">${reading(s)}</small>
      <div class="row">
        <button type="button" aria-description="Enable the upstream river and aim the manual camera at the source."
          @click=${() => this.view(false)}>River view</button>
        <button type="button" aria-description="Use Probe on the upstream river to set the source and release a pulse."
          ?disabled=${!s.riverEnabled || s.dyeHold} @click=${() => this.command('pick')}>Pick source</button>
      </div>
      ${this.control('dyeFeed')}
      <div class="spools">
        <button type="button" aria-description="Send one pulse at the source, adding to any open feed up to 3×. When paused, the first drop stays in place."
          ?disabled=${!dose} @click=${() => this.command('dose')}>Dose now</button>
        <button type="button" aria-description="Wash out every pigment and reset the feed clock. Automatic feed starts again on the next step."
          @click=${() => this.command('clear')}>Clear dye</button>
        <button type="button" aria-description="Restore the pigment positions and feed clock from before the last clear."
          @click=${() => this.command('undo')}>Undo clear</button>
      </div>
      ${this.sliders('dyeDose', 'dyeWidth', 'dyeMix', 'dyeStir', 'dyeDecay')}
      <settings-details heading="Source & timing">
        ${this.slider('dyeLead')}
        <button type="button" aria-description="Replace the current trace with the selected dye lead-in. Undo clear brings back the previous trace."
          ?disabled=${!s.dyeLead || !s.riverEnabled || !s.dyeEnabled || s.dyeFeed==='Manual' || !s.dyeDose || s.freeze>=100}
          @click=${()=>this.command('fill')}>Fill now</button>
        ${this.sliders('dyeStation', 'dyeAcross', 'dyeSweep', 'dyePeriod', 'dyeSplit', 'dyeInterval', 'dyeDuration')}
      </settings-details>
      <div class="spools" role="group" aria-label="Three dye pigments">
        ${pigments.map((id, i) => html`<label>
          <input type="color" aria-description="Set this pigment in the source, the existing trace and the held print."
            aria-label=${`Pigment ${id}`} .value=${ramp[2 * i]}
            @input=${(e: Event) => this.tune(dyePatch(id, (e.currentTarget as HTMLInputElement).value))}>
          ${id} <output>${ramp[2 * i]}</output>
        </label>`)}
      </div>
      <settings-details heading="Pigment colors">
        <small>Click a color with Probe or drag a line to sample all three pigments.</small>
        <div class="spools">
          ${pigments.map(id => html`<button type="button"
            aria-description="Pick pigment ${id} from the scene. Drag to take all three colors from a line."
            @click=${() => this.command({ pigment: id })}>Probe ${id}</button>`)}
        </div>
        ${pigments.map(id => this.sliders(`dye${id}Hue`, `dye${id}Saturation`, `dye${id}Lightness`))}
      </settings-details>
      ${this.control('dyeHold')}
      <div class="row">
        <button type="button" aria-description="Look down at the pool from 2.8 metres with Lens blur at zero. Use the wheel to zoom."
          @click=${() => this.view(true)}>Print view</button>
        <button type="button" aria-description="Open Photo to export this view with the scene and dye positions embedded in the PNG."
          @click=${() => this.command('photo')}>Photo</button>
      </div>
      ${this.sliders('dyeVeins', 'dyeOpacity', 'dyePaper')}
      <settings-details heading="Color & zones">
        <small>Grade the dyed or clear water in Color. Both shortcuts turn Dye opacity and Paper finish down to zero.</small>
        <div class="row">
          <button type="button" aria-description="Set a positive dye mask and hide the pigments and paper. Color grades the dyed water."
            ?disabled=${!s.dyeEnabled || !s.riverEnabled}
            @click=${() => this.tune({ dyeMask: 100, dyeOpacity: 0, dyePaper: 0 })}>Mask dyed</button>
          <button type="button" aria-description="Set a negative dye mask and hide the pigments and paper. Color grades the clear water."
            ?disabled=${!s.dyeEnabled || !s.riverEnabled}
            @click=${() => this.tune({ dyeMask: -100, dyeOpacity: 0, dyePaper: 0 })}>Mask clear</button>
        </div>
        ${this.control('dyeMask')}
        <i class="ramp" style=${`background:linear-gradient(90deg in srgb-linear,${ramp.join(',')})`}></i>
        <div class="row">
          <select aria-label="Dye ramp destination" aria-description="Keep palette sends or replace them with one selected destination."
            @change=${(e: Event) => this.zone = (e.currentTarget as HTMLSelectElement).value as Zone | ''}>
            <option value="">Keep sends</option>
            ${zones.map(zone => html`<option value=${zone}>${zoneLabels[zone]} only</option>`)}
          </select>
          <button type="button" aria-description="Replace the five palette stops with this dye ramp. Undo in Color."
            @click=${this.send}>Send to Color</button>
        </div>
        <button type="button" class="replay" aria-description="Use the first, middle and last active palette colors for pigments A, B and C."
          @click=${() => this.tune(loadPigments(s))}>Use Color palette</button>
      </settings-details>
    `
  }
}
customElements.define('dye-controls', DyeControls)
