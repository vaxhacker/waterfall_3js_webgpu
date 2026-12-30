import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, svg } from 'lit'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { framing } from '@waterfallsim/studio/ui/shot-scope'
import { ToolControls } from '@waterfallsim/studio/ui/tool-face'
import transport from './styles/transport-controls.css'

class OrbitControls extends ToolControls {
  static override properties = { rig: { attribute: false } }
  static override styles = [...super.styles, transport]
  declare rig?: CameraRig

  // An orbit may have moved since the last camera edit. The first gesture
  // starts at the current camera, including its pan and zoom.
  protected override get dialValues() {
    return Object.assign(draftFrame(this.settings), framing(this.settings, this.rig))
  }
  private position(e: CustomEvent<Partial<Settings>>) {
    e.stopPropagation()
    this.tune({ ...framing(this.settings, this.rig), ...e.detail })
  }
  protected override render() {
    return html`<tool-face instrument="Orbit" heading=${appTitles.orbit}>
      <shot-scope slot="scope" .scene=${this.editVisit} .settings=${this.settings} .rig=${this.rig}></shot-scope>
      <div @tune=${this.position}>
        <small>Starting view</small>
        ${this.toolDials('frameYaw', 'framePitch', 'frameRadius')}
      </div>
      ${this.slider('smoothing')}
      <button class="replay" @click=${() => emit(this, 'reset-orbit', null)}>Recenter camera</button>
    </tool-face>`
  }
}
customElements.define('orbit-controls', OrbitControls)

const speeds = [0.05, 0.1, 0.25, 0.5, 1, 2]
class SpeedControls extends ToolControls {
  static override styles = [...super.styles, transport]
  private choose(timeScale: number) {
    this.tune({ timeScale })
  }
  protected override render() {
    const rate = this.settings.timeScale
    return html`<tool-face instrument="step" heading=${appTitles.speed}>
      <div slot="scope" class="exposure" aria-hidden="true">
        <svg viewBox="0 0 300 62">
          <defs>
            <pattern id="perfs" width="15" height="62" patternUnits="userSpaceOnUse">
              <rect x="3" y="2" width="8" height="4" rx="1" fill="#e5c599"/>
              <rect x="3" y="56" width="8" height="4" rx="1" fill="#e5c599"/>
            </pattern>
          </defs>
          <rect width="300" height="62" fill="url(#perfs)"/>
          ${Array.from({ length: 6 }, (_, i) => {
            const d = 7 * Math.cos(i * rate * 1.2)
            return svg`<g transform=${'translate(' + (i * 50 + 1.5) + ' 9)'}>
              <rect width="47" height="44" rx="1" fill="#283852"/>
              <path d="M0 22L12 7L25 22L38 4L47 13V44H0Z" fill="#7b7891"/>
              <path d="M0 19H17L10 38H0ZM47 15H29L36 36H47Z" fill="#0c1c2f"/>
              <path d="M17 18Q24 16 29 17L31 39H13Z" fill="#7bdff0"/>
              <path d=${'M19 ' + (27 + d) + 'l-1 5m7 ' + (-6 - 2 * d) + 'v5M0 39Q24 ' + (34 + d / 2) + ' 47 39'}
                stroke="#e1fff4" stroke-width="2" fill="none"/>
            </g>`
          })}
        </svg>
      </div>
      ${this.slider('timeScale')}
      <div class="steps">
        ${speeds.map(
          (speed) => html`<button type="button" aria-pressed=${this.settings.timeScale === speed}
          @click=${() => this.choose(speed)}>${speed}×</button>`,
        )}
      </div>
    </tool-face>`
  }
}
customElements.define('speed-controls', SpeedControls)
