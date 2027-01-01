import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { html, LitElement, nothing } from 'lit'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { waveControls, waveStyles } from '@waterfallmusic/sdk/devices/one-controls'
import type { WavePosition } from '@waterfallmusic/sdk/devices/one-engine'
import { faceStyles } from '@waterfallmusic/sdk/devices/one-face'
import { mapTime } from '@waterfallmusic/sdk/devices/one-time'
import { waveEdit } from '@waterfallmusic/sdk/devices/sample-edits'
import { normalizeWave } from '@waterfallmusic/sdk/devices/one-model'
import { toneAudio, waveTones } from '@waterfallmusic/sdk/devices/one-tones'
import type { Patch } from '@waterfallmusic/sdk/devices/types'

const titles = waveTones.map(tone => tone.title)

/** Supply a patch and merge each change into the next snapshot. Only view
 * preferences and the current gesture belong to a mounted panel. */
export class OneWavePanel extends LitElement {
  static override styles = [waveStyles, faceStyles]
  static override properties = {
    patch: { attribute: false },
    tempo: { attribute: false },
    playhead: { attribute: false },
    // The host may replace its callback every tick. Read it at gesture time.
    change: { attribute: false, hasChanged: () => false },
    readPatch: { attribute: false, hasChanged: () => false },
  }
  declare patch: Patch
  /** Optional host clock for displaying the duration of beat-synced playback. */
  declare tempo?: number
  declare playhead?: WavePosition
  declare change: (values: Patch) => void
  declare readPatch?: () => Patch

  private scope = { zoom: 1, height: 1, channel: 0 }
  private routing = false
  private readonly rotary = new RotaryDrag()

  override disconnectedCallback() {
    this.rotary.end()
    super.disconnectedCallback()
  }

  protected override render() {
    const input = this.patch
    if (!input) return nothing
    let patch: Patch
    try {
      patch = normalizeWave(input)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      return html`<p class="error" role="alert">Unsupported One Wave patch</p>`
    }
    const tone = patch.tone!
    const edit = (values: Patch) => {
      if (this.isConnected && this.patch === input) this.change?.(values)
    }
    const current = () => (this.readPatch ? normalizeWave(this.readPatch()) : patch)
    const choose = (index: number) => {
      const now = current()
      if (waveTones[index] && index !== now.tone) edit(waveEdit(now, 'tone', index))
    }
    const head = this.playhead
    const cursor = head
      ? `--ow-head:${head.waveform}%;--wt-source:${head.source}%;--wt-output:${mapTime(head.source, patch.warpAnchor!, patch.warpTarget!)}%`
      : nothing
    return html`<section class="instrument" aria-label="One Wave" ?data-playing=${!!head} style=${cursor}>
      <div class="body">
        <header class="head">
          <div class="mark"><i></i>ONE<span>WAVE</span><small>WAVETABLE</small></div>
          <label>Tone ${choiceMenu(html, { label: 'Tone', choices: titles }, tone, choose)}</label>
        </header>
        ${waveControls(
          patch,
          toneAudio(tone),
          edit,
          this.scope,
          scope => {
            this.scope = scope
            this.requestUpdate()
          },
          this.routing,
          active => {
            this.routing = active
            this.requestUpdate()
          },
          this.rotary,
          this.tempo,
          current,
        )}
      </div>
    </section>`
  }
}

/** Importing the panel never changes a custom element registry. */
export function registerOneWave() {
  if (!customElements.get('music-one-wave')) customElements.define('music-one-wave', OneWavePanel)
}
