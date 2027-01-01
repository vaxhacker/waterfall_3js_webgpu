import { Fast } from '@waterfallmusic/sdk/fast-draw'
import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { html, LitElement, nothing } from 'lit'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { waveControls, waveStyles } from '@waterfallmusic/sdk/devices/one-controls'
import type { WavePosition } from '@waterfallmusic/sdk/devices/one-engine'
import { faceStyles } from '@waterfallmusic/sdk/devices/one-face'
import { mapTime, WarpGesture } from '@waterfallmusic/sdk/devices/one-time'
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
    patch: { attribute: false, noAccessor: true },
    tempo: { attribute: false },
    // The host may replace its callback every tick. Read it at gesture time.
    change: { attribute: false, hasChanged: () => false },
    readPatch: { attribute: false, hasChanged: () => false },
  }
  private input!: Patch
  get patch() {
    return this.input
  }
  set patch(value: Patch) {
    const previous = this.input
    if (previous === value) return
    // The rack validates a fresh, flat patch on every face refresh. Keep
    // the original reference for equal snapshots. The gesture handlers
    // below use that identity to reject edits from a superseded view.
    if (previous && value) {
      const keys = Object.keys(previous)
      if (
        keys.length === Object.keys(value).length &&
        keys.every(key => Object.is(previous[key], value[key]))
      )
        return
    }
    this.input = value
    this.requestUpdate('patch', previous)
  }

  /** Optional host clock for displaying the duration of beat-synced playback. */
  declare tempo?: number
  declare change: (values: Patch, expected?: Patch) => void
  declare readPatch?: () => Patch

  private scope = { zoom: 1, height: 1, channel: 0 }
  private routing = false
  private readonly rotary = new RotaryDrag()
  private readAfterWarp?: Patch
  private readonly warp = new WarpGesture(
    () => this.requestUpdate(),
    (values, expected) => {
      this.readAfterWarp = this.patch
      this.change?.(values, expected)
    },
  )

  // A position update changes three CSS coordinates. Keep the dials,
  // waveform paths and event handlers intact while the transport runs.
  // Fast also redraws the current position after a patch or view change.
  private readonly cursor = Fast.parts(
    this,
    () => this.renderRoot.querySelector<HTMLElement>('.instrument'),
    panel => this.drawCursor(panel),
  )
  private position: WavePosition | undefined
  private anchor = 0
  private target = 0

  get playhead() {
    return this.position
  }
  set playhead(value: WavePosition | undefined) {
    this.position = value
    this.cursor.mark()
  }
  private drawCursor(panel: HTMLElement | null) {
    if (!panel) return
    const head = this.position
    panel.toggleAttribute('data-playing', !!head)
    if (!head) {
      panel.style.removeProperty('--ow-head')
      panel.style.removeProperty('--wt-source')
      panel.style.removeProperty('--wt-output')
      return
    }
    panel.style.setProperty('--ow-head', head.waveform + '%')
    panel.style.setProperty('--wt-source', head.source + '%')
    panel.style.setProperty('--wt-output', mapTime(head.source, this.anchor, this.target) + '%')
  }

  /** A view selection only. Never change a sample mode or an envelope. */
  openControl(key: string) {
    this.routing = /^(lfo|route)/.test(key)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.warp.cancel()
    this.rotary.end()
    super.disconnectedCallback()
  }

  protected override render() {
    const input = this.patch
    if (!input) return nothing
    let patch: Patch
    try {
      if (input !== this.readAfterWarp) delete this.readAfterWarp
      patch = normalizeWave(this.readAfterWarp && this.readPatch ? this.readPatch() : input)
    } catch (error) {
      this.warp.cancel()
      if (!(error instanceof RangeError)) throw error
      return html`<p class="error" role="alert">Unsupported One Wave patch</p>`
    }
    this.warp.preview(patch)
    const tone = patch.tone!
    const edit = (values: Patch) => {
      if (this.isConnected && this.patch === input) this.change?.(values)
    }
    const current = () => (this.readPatch ? normalizeWave(this.readPatch()) : patch)
    const choose = (index: number) => {
      const now = current()
      if (waveTones[index] && index !== now.tone) edit(waveEdit(now, 'tone', index))
    }
    this.anchor = patch.warpAnchor!
    this.target = patch.warpTarget!
    return html`<section class="instrument" aria-label="One Wave">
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
          this.warp,
        )}
      </div>
    </section>`
  }
}

/** Importing the panel never changes a custom element registry. */
export function registerOneWave() {
  if (!customElements.get('music-one-wave')) customElements.define('music-one-wave', OneWavePanel)
}
