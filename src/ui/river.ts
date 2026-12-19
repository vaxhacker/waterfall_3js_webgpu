import { html } from 'lit'
import { riverFlow, riverProfiles, riverVelocity } from '../sim/environment'
import { emit, SettingsPanel } from './fields'
import './recipes'
import controlStack from './styles/control-stack.css'
import riverStyles from './styles/river.css'

const profiles = Object.entries(riverProfiles).map(([name, profile]) => ({
  name,
  patch: { ...profile, riverEnabled: true, riverLinked: true },
  description: `${profile.riverWidth} m across · ${profile.riverLength} m long`,
}))

export class RiverControls extends SettingsPanel {
  static override styles = [...super.styles, controlStack, riverStyles]

  private upstream() {
    emit(this, 'upstream', null)
  }

  protected override render() {
    const s = this.settings
    return html`
      ${this.toggle('Upstream river', 'riverEnabled')}
      <small>Choose a channel and move to the brink. The rest of your scene stays in place.</small>
      <recipe-buttons
        subject="River profiles"
        .recipes=${profiles}
        .settings=${s}
        @recipe-applied=${this.upstream}
      ></recipe-buttons>
      <small class="reading"
        >${
          s.riverEnabled
            ? `${riverFlow(s).toFixed(2)} m³/s at lip · ${riverVelocity(s).toFixed(2)} m/s upstream`
            : 'Direct feed · no upstream channel'
        }</small
      >
      <button class="replay" ?disabled=${!s.riverEnabled} @click=${this.upstream}>River view</button>
      ${this.toggle('Link to waterfall', 'riverLinked')}
      ${
        s.riverLinked
          ? html`<small
                >Flow, turbulence, chop and foam are shared. Feed velocity scales the flow over the
                lip.</small
              >
              ${this.sliders('riverSpeed', 'turbulence', 'chop', 'foam')}`
          : html`<small>Shape the current independently. Flow rate still controls the waterfall.</small>
              ${this.sliders('riverVelocity', 'riverTurbulence', 'riverChop', 'riverFoam')}`
      }
      ${this.sliders(
        'riverWidth',
        'riverDepth',
        'riverLength',
        'meander',
        'riverGrade',
        'rapids',
        'riverRiffles',
        'riverShear',
        'riverSilt',
      )}
    `
  }
}
customElements.define('river-controls', RiverControls)
