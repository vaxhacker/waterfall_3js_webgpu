import { css, html } from 'lit'
import { riverFlow, riverProfiles, riverVelocity } from '../sim/environment'
import { emit, SettingsPanel } from './fields'

export class RiverControls extends SettingsPanel {
  static override styles = [
    ...super.styles,
    css`
      :host {
        display: grid;
        gap: 15px;
        color: inherit;
      }
      .recipes {
        display: flex;
        gap: 5px;
      }
      .recipes button {
        padding: 7px 4px;
        border: 1px solid #ffffff26;
        color: var(--aqua);
        font-size: 12px;
        flex: 1;
      }
      .reading {
        font-variant-numeric: tabular-nums;
        color: var(--aqua);
      }
      @media (max-height: 780px) {
        :host {
          gap: 11px;
        }
      }
    `,
  ]

  private upstream() {
    emit(this, 'upstream', null)
  }

  protected override render() {
    const s = this.settings
    return html`
      ${this.toggle('Upstream river', 'riverEnabled')}
      <small>Choose a channel and move to the brink. The rest of your scene stays in place.</small>
      <div class="recipes">
        ${Object.entries(riverProfiles).map(([name, profile]) => {
          const dimensions = `${profile.riverWidth} m across · ${profile.riverLength} m long`
          return html`<button
            title=${dimensions}
            aria-description=${dimensions}
            @click=${() => {
              this.tune({ ...profile, riverEnabled: true, riverLinked: true })
              this.upstream()
            }}
          >
            ${name}
          </button>`
        })}
      </div>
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
