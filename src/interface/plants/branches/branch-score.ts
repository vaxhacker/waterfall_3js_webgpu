import { html, nothing } from 'lit'
import { branchMusic } from '../../../simulation/plants/branches/branch-music'
import type { Settings } from '../../../simulation/settings/settings'
import { emit, SettingsPanel } from '../../settings/fields'
import { matchesRecipe } from '../../settings/preset-picker'
import styles from '../../controls/control-stack.css'

function guidance(s: Settings, routed: boolean, occupied: boolean) {
  if (occupied) return 'Synth level follows another source. In Mixer › Synth, hold its pink dot or press ↓ on it to change sources.'
  if (!s.foliage || !s.branchCover)
    return 'Choose Rain bells to grow flowering vines, or turn on Vegetation and raise Branching density.'
  if (!s.branchForks) return 'Raise Side shoots to open forks and hear their accents.'
  if (!s.vineReach) return 'Raise Vine reach in Climbing & hanging vines to let the stems grow.'
  if (!s.vineWall && !s.vineRock) return 'Raise Vine wall coverage or Vine cliff coverage to choose a surface.'
  if (routed) {
    if (!s.sceneDepth) return 'Raise Scene depth in Sens0R to hear the accents.'
    if ((s.routeAmounts.audioSynth?.[16] ?? 1) <= 0)
      return 'Set a positive amount on the pink dot for Synth level to play a note on each trigger.'
    if (!s.audioLevel) return 'Master is at zero. Raise it in Mixer to hear the accents.'
    return 'Enable audio in Mixer, then restart the scene or splash beside the bank. Hold the pink dot on Synth level to edit the link.'
  }
  return s.growSeconds
    ? 'Restart to see the first shoots. Link growth accents to play a note as each larger fork opens.'
    : 'Wet stone attracts side shoots. Use Growth progress to scrub, or try Rain bells for a repeating cycle.'
}

/** Keep the voice and its routes in one edit. Undo is only available while
 * this panel still owns the mappings and synth settings it would restore. */
export class BranchScore extends SettingsPanel {
  static override styles = [...super.styles, styles]
  private applied?: Partial<Settings>
  private previous?: Partial<Settings>

  private link() {
    const patch = branchMusic(this.settings)
    const keys = Object.keys(patch) as (keyof Settings)[]
    if (!keys.length) return
    this.previous = Object.fromEntries(keys.map((key) => [key, this.settings[key]]))
    this.applied = patch
    this.tune(patch)
  }

  protected override render() {
    const s = this.settings
    const routed = !!((s.routes.audioSynth ?? 0) & 16)
    const ours = this.applied && matchesRecipe(s, this.applied)
    const occupied = routed && s.chainLanes.audioSynth !== 27
    const timed = s.foliage && s.branchCover && s.growSeconds
    const hint = ours
      ? 'Restore the previous synth and routes.'
      : 'Set a soft synth voice for new forks. Spare pink dots link growth to Filter peak and Flower glow.'
    return html`
      ${timed ? html`<button type="button" class="toggle"
        aria-description="Start growth from the beginning. This also restarts the camera, physics and modulation clocks."
        @click=${() => emit(this, 'restart-recipe', null)}>Restart scene & growth</button>` : nothing}
      <button type="button" class="toggle" data-tip=${hint} aria-description=${hint}
        ?disabled=${!ours && (routed || !s.branchCover || !s.foliage)}
        @click=${() => ours && this.previous ? this.tune(this.previous) : this.link()}>
        ${ours ? 'Undo growth accents' : routed && !occupied ? 'Growth accents linked' : 'Link growth accents'}
      </button>
      <small role="status">${guidance(s, routed, occupied)}</small>
    `
  }
}
customElements.define('branch-score', BranchScore)
