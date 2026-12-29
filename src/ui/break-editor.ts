import { channelStatus } from '@waterfallsim/studio/ui/channel-status'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing } from 'lit'
import { drumVelocityKeys } from '@waterfallsim/studio/scene/break-score'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import '@waterfallsim/studio/ui/break-roll'
import '@waterfallsim/studio/ui/break-velocity'
import styles from './styles/break-editor.css'

const emblem = html`<svg class="mark" viewBox="0 0 42 40" fill="currentColor" aria-hidden="true">
  <path fill-rule="evenodd" d="M0 11L21 0l21 11v18L21 40 0 29zm8 5v8h6v-8zm10-7v22h6V9zm10 4v14h6V13z"/>
</svg>`

export class BreakEditor extends InstrumentPanel {
  static override properties = { base: { attribute: false }, readTick: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare base?: Settings
  declare readTick?: () => number | undefined

  // A new kit pattern ends an edit even if the two kits have identical
  // levels. Pass the new owner to the same eight sliders to preserve focus.
  private kit?: { scene: object | undefined; pattern: number }
  private get velocityVisit() {
    const scene = this.sliderVisit
    const pattern = this.own.audioBreakPattern
    if (!this.kit || this.kit.scene !== scene || this.kit.pattern !== pattern) this.kit = { scene, pattern }
    return this.kit
  }

  private status() {
    const s = this.settings
    const status = channelStatus(s, this.running, 'Drums', '', 'Drums', this.outputs)
    if (status) return status
    if (!s.audioBeat) return s.audioPulse ? 'Wood only · kit off' : 'Raise Drum level'
    if (!s.audioBreakHats && !s.audioBreakKick && !s.audioBreakSnare) return 'Kit trims at zero'
    if (drumVelocityKeys.every(k => !s[k])) return 'Kit velocities at zero'
    return ''
  }

  protected override render() {
    const s = this.settings
    if (!s) return nothing
    const block = this.status()
    return html`<div class="case">
      <header>
        <div class="brand">
          ${emblem}<div><h2>RIVET</h2><span>Drum patterns</span></div>
        </div>
        <div class="clock" data-tip="Uses the shared audio tempo and swing. The display follows the sounding step.">
          <strong>${s.audioTempo} BPM · ${s.audioSwing}% swing</strong>
          <span class="status" role="status" ?data-ready=${!block}>${block || 'Clock running'}</span>
        </div>
        <preset-picker .scene=${this.scene} instant compact subject="Drum kit" .settings=${this.base ?? s}
          .bank=${appBanks.drums}></preset-picker>
        ${this.indexed('audioBreakPattern', 'Pattern')}
        <div class="sounds">
          ${this.indexed('audioBreakKit', 'Drum sound')}
          <span>${['Follows Night glass in Field recorder', 'Punchtron kick · sampled snare · tight hats', 'Laser kick · alien snare · scratched hats'][Math.round(s.audioBreakKit)]}</span>
        </div>
      </header>
      <break-roll .settings=${s} .clock=${this.running ? this.beatClock : undefined}
        .readTick=${this.readTick}></break-roll>
      <break-velocity .scene=${this.velocityVisit} .settings=${s}
        .base=${this.base} .pins=${this.pins}></break-velocity>
      <section aria-label="Drum kit">
        <div class="bank kit">
          ${this.dial('audioBeat', 'Drum level')}
          ${this.dial('audioBreakKick', 'Kick trim')}
          ${this.dial('audioBreakSnare', 'Snare trim')}
          ${this.dial('audioBreakHats', 'Hat trim')}
          ${this.dial('audioBreakRate', 'Drum tuning')}
          ${this.dial('audioBreakDecay', 'Drum decay')}
        </div>
        <div class="bank generator">
          ${this.dial('audioBreakShift', 'Rotate rhythm')}
          ${this.dial('audioBreaks', 'Glitch fills')}
          ${this.dial('audioBreakSeed', 'Fill seed')}
          ${this.dial('audioBreakGhost', 'Ghost notes')}
          ${this.dial('audioBreakFall', 'Accent release')}
          ${this.dial('audioPulse', 'Wood pulses')}
        </div>
      </section>
      <footer>
        <span>${!s.audioBreaks ? 'Fills off · raise Glitch fills to hear the seed.'
          : !s.audioBreakPattern ? 'Classic has no ghosts. Try Side street.'
            : 'Outlines mark possible fills. Clusters are rolls.'}</span>
        <span>Wood repeats every 17 steps. Release shapes modulation.</span>
      </footer>
    </div>`
  }
}
customElements.define('break-editor', BreakEditor)
