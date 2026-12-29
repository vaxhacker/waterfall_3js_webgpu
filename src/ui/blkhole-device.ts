import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { html, type PropertyValues } from 'lit'
import { blkhole, holePresets, type HoleKey } from '@waterfallsim/studio/scene/blkhole-design'
import { trackName } from '@waterfallsim/studio/scene/insert-design'
import '@waterfallsim/studio/ui/hole-lens'
import { holeMenu } from '@waterfallsim/studio/ui/hole-menu'
import { InsertDevice } from '@waterfallsim/studio/ui/insert-device'
import '@waterfallsim/studio/ui/performance-pad'
import type { PerformancePad } from '@waterfallsim/studio/ui/performance-pad'
import style from './styles/blkhole-device.css'

const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const nameOf = (note: number) => notes[note % 12] + String(Math.floor(note / 12) - 1)
const chord = [0, 3, 7, 12, 15] as const

/** Only a running, unmuted insert can receive a note. The passive Add
 * effect preview has no access to an idle transport or a new context. */
export class BlkholeDevice extends InsertDevice<HoleKey> {
  static override styles = [...super.styles, style]
  static override properties = { ...super.properties, holding: { state: true } }
  declare private holding?: boolean
  protected readonly design = blkhole
  protected get powerKey() { return 'audioHoleBypass' as const }
  protected override get mix() { return this.settings[this.keys.audioHoleMix] }

  private reduction: HTMLElement | null = null
  private wet: HTMLElement | null = null
  private status = ''
  private readonly hold = () => {
    const tank = this.audio?.hole(this.track)
    if (!tank?.hold(true)) return
    this.holding = true
    // Release the original tank even if the mixer has changed tracks.
    return () => {
      tank.hold(false)
      this.holding = false
    }
  }
  private get held() {
    return this.settings[this.keys.audioHoleHold] >= .5
  }
  private get infinite() {
    return this.settings[this.keys.audioHoleInfinite] >= .5
  }
  private readonly sample = () => {
    const reading = this.audio?.hole?.(this.track)?.read()
    const next = reading?.state ?? ''
    if (this.status !== next) {
      this.status = next
      this.requestUpdate()
    }
    this.report(reading?.values)
    return reading
  }
  private report(values?: Float32Array) {
    const reduction = Math.round((values?.[2] ?? 0) * 100) + '%'
    const peak = Math.max(values?.[0] ?? 0, values?.[1] ?? 0) * this.mix / 100
    const wet = (peak > .00001 ? Math.round(amplitudeDb(peak)) : '−∞') + ' dBFS'
    if (this.reduction && this.reduction.textContent !== reduction) this.reduction.textContent = reduction
    if (this.wet && this.wet.textContent !== wet) this.wet.textContent = wet
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('track')) this.renderRoot.querySelector<PerformancePad>('performance-pad')?.cancel()
    this.reduction = this.renderRoot.querySelector('.reduction')
    this.wet = this.renderRoot.querySelector('.wet')
    if (!this.active) {
      this.status = ''
      this.report()
    }
  }
  private get message() {
    const reason = this.blocked
    if (reason) return reason
    if (this.status === 'unavailable') return 'Worklet unavailable'
    if (this.status === 'loading') return 'Loading'
    if (this.status !== 'active') return 'Input closed'
    return this.held || this.holding ? 'Input closed' : 'Play a note'
  }
  protected override render() {
    const s = this.settings, k = this.keys, root = Math.round(s[k.audioHoleRoot])
    const message = this.message, streamOnly = message === 'Play a note' && this.outputs.destination === 'stream'
    const gravity = s[k.audioHoleGravity] < 0 ? 'Inverse swell' : 'Forward'
    const sustain = this.holding ? 'Hold · input closed' : this.held ? 'Freeze · input closed' : this.infinite ?
      (message === 'Play a note' ? 'Infinite · input open' : 'Infinite selected') : ''
    const pre = s[k.audioHolePre]
    const predelay = pre >= 1000 ? `${+(pre / 1000).toFixed(3)} s` : `${Math.round(pre)} ms`
    return html`<section class="chassis" aria-label="BLKH0LE stereo reverb">
      ${this.strip('BLKH0LE', holePresets, html`<div class="sustain">
        ${this.latch('audioHoleInfinite', { route: 'Infinite tail' })}
        ${this.latch('audioHoleHold', { route: 'Freeze tail' })}
      </div>`)}
      <div class="vintage">
        ${this.model('audioHoleModel', holeMenu)}
        <performance-pad momentary label="Hold" .preview=${this.hold} ?data-engaged=${this.holding}
          .disabled=${!this.active || this.status !== 'active'}
          hint="Freeze while pressed. Release to return to the latched Freeze and Infinite settings."></performance-pad>
      </div>
      <div class="void">
        <hole-lens .scene=${this.editVisit} .track=${this.track} .settings=${this.base ?? s} .live=${s}
          .sample=${this.sample} .active=${this.active}></hole-lens>
        <div class="brand">BLKH<span>0</span>LE</div>
        <div class="caption">${trackName(this.track)} · Stereo reverb</div>
        <div class="read"><span>Wet <b class="wet">−∞ dBFS</b></span>
          <span>Duck <b class="reduction">0%</b></span></div>
        <div class="wait" ?data-long=${pre >= 1000}>
          ${sustain ? html`<b>${sustain}</b>` : ''}
          ${this.held || this.holding ? 'Release to layer new sound' : gravity + ' · ' + (pre ? predelay + ' predelay' : 'No predelay')}
        </div>
      </div>
      <div class="notes" role="group" aria-label="Excite the tail">
        <span>${streamOnly ? 'Stream only' : message}</span>
        ${chord.map(n => html`<button type="button" ?disabled=${message !== 'Play a note'}
          aria-label=${'Excite ' + nameOf(root + n)}
          aria-description=${streamOnly ? 'Play one brief tone on the stream only.' :
            'Play one brief tone directly into the tail, skipping predelay. No change to the source or transport.'}
          @click=${() => this.message === 'Play a note' && this.audio?.hole?.(this.track)?.excite(n)}>${nameOf(root + n)}</button>`)}
      </div>
      <div class="bank">
        ${this.knobs('audioHolePre', 'audioHoleSize', 'audioHoleGravity', 'audioHoleDecay', 'audioHoleMix')}
        ${this.knobs('audioHoleDepth', 'audioHoleRate', 'audioHoleSpin', 'audioHoleWidth', 'audioHoleLight')}
        ${this.knobs('audioHoleRoot', 'audioHoleSing', 'audioHoleCut', 'audioHoleDuck', 'audioHoleRelease')}
      </div>
    </section>`
  }
}
customElements.define('blkhole-device', BlkholeDevice)
