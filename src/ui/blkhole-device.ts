import { html } from 'lit'
import { blkhole, holePresets, type HoleKey } from '../sim/blkhole-design'
import { deviceKeys, localPatch, trackName, type TrackId } from '../sim/insert-design'
import type { Settings } from '../sim/settings'
import { drawHole } from './hole-sky'
import { OutputDevice } from './output-device'
import { VisibleMeter } from './visible-meter'
import style from './styles/blkhole-device.css'

const recipes = new Map<TrackId, Record<string, Partial<Settings>>>()
function programs(track: TrackId) {
  let bank = recipes.get(track)
  if (!bank) {
    bank = Object.fromEntries(Object.entries(holePresets).map(([name, patch]) => [name, localPatch(track, patch)]))
    recipes.set(track, bank)
  }
  return bank
}
const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const nameOf = (note: number) => notes[note % 12] + String(Math.floor(note / 12) - 1)
const chord = [0, 3, 7, 12, 15] as const

/** Only a running, unmuted insert can receive a note. The passive Add
 * effect preview has no access to an idle transport or a new context. */
export class BlkholeDevice extends OutputDevice {
  static override styles = [...super.styles, style]
  static override properties = { ...super.properties, track: {} }
  declare track: TrackId
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly meter = new VisibleMeter(this, 42, () => !!this.running && !this.bypassed, () => this.poll())
  private display: HTMLCanvasElement | null = null
  private reduction: HTMLElement | null = null
  private status = ''
  private energy = 0
  private readonly motion = () => this.paint()
  private get keys() {
    return deviceKeys(this.track)
  }
  private get bypassed() {
    return this.settings[this.keys.audioHoleBypass] >= .5
  }
  private get held() {
    return this.settings[this.keys.audioHoleHold] >= .5
  }
  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.motion)
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.motion)
    super.disconnectedCallback()
  }
  private paint(angle = 0) {
    if (this.display) drawHole(this.display, this.reduced.matches ? 0 : performance.now(), this.energy,
      this.settings[this.keys.audioHoleLight] / 100, angle)
  }
  private poll() {
    const reading = this.audio?.hole?.(this.track)?.read()
    const next = reading?.state ?? ''
    if (this.status !== next) {
      this.status = next
      this.requestUpdate()
    }
    const values = reading?.values
    this.energy = Math.min(1, Math.max(this.energy * .86, (values?.[0] ?? 0) * 7, (values?.[1] ?? 0) * 7))
    if (!this.reduced.matches) this.paint(values?.[3])
    if (this.reduction) {
      const value = Math.round((values?.[2] ?? 0) * 100) + '%'
      if (this.reduction.textContent !== value) this.reduction.textContent = value
    }
  }
  protected override updated() {
    this.display = this.renderRoot.querySelector('canvas')
    this.reduction = this.renderRoot.querySelector('.reduction')
    if (!this.running || this.bypassed) {
      this.energy = 0
      this.status = ''
      if (this.reduction) this.reduction.textContent = '0%'
    }
    if (!this.meter.shown || !this.running || this.bypassed || this.reduced.matches || !this.status) this.paint()
  }
  private get message() {
    if (this.bypassed) return 'Bypassed'
    if (!this.settings[this.keys.audioHoleMix]) return 'Dry only'
    if (!this.settings.audioLevel) return 'Master level 0'
    if (!this.running) return 'Playback stopped'
    if (this.status === 'unavailable') return 'Worklet unavailable'
    if (this.status === 'loading') return 'Loading'
    if (this.status !== 'active') return 'Input closed'
    return this.held ? 'Holding tail' : 'Play a note'
  }
  private knobs(...fields: HoleKey[]) {
    return fields.map(key => this.dial(this.keys[key], blkhole.controls[key][0]))
  }
  protected override render() {
    const s = this.settings, k = this.keys, root = Math.round(s[k.audioHoleRoot])
    const message = this.message
    return html`<section class="chassis" aria-label="BLKH0LE stereo reverb">
      <device-strip label="BLKH0LE" .field=${k.audioHoleBypass} .enabled=${!this.bypassed}
        .hint=${blkhole.advice.audioHoleBypass} .settings=${this.base ?? s} .recipes=${programs(this.track)}
        @power-change=${(e: CustomEvent<boolean>) => this.tune({ [k.audioHoleBypass]: +!e.detail })}>
        <div slot="modulation">${this.routing(k.audioHoleBypass, 'BLKH0LE bypass')}</div>
        <div class="hold"><button type="button" aria-label="Hold tail" aria-pressed=${this.held}
          aria-description=${blkhole.advice.audioHoleHold} data-setting=${k.audioHoleHold}
          @click=${() => this.tune({ [k.audioHoleHold]: +!this.held })}>
          <i></i>${this.held ? 'Release' : 'Hold'}</button>
          ${this.routing(k.audioHoleHold, 'Hold tail')}
        </div>
      </device-strip>
      <div class="void">
        <canvas width="1000" height="320" aria-hidden="true"></canvas>
        <div class="brand">BLKH<span>0</span>LE</div>
        <div class="caption">${trackName(this.track)} · Stereo reverb</div>
        <div class="read"><span>Delay <b>${(s[k.audioHolePre] / 1000).toFixed(3)} s</b></span>
          <span>Tail <b>${this.held ? 'HOLD' : s[k.audioHoleDecay].toFixed(1) + ' s'}</b></span>
          <span>Duck <b class="reduction"></b></span></div>
      </div>
      <div class="notes" role="group" aria-label="Excite the tail">
        <span>${message}</span>
        ${chord.map(n => html`<button type="button" ?disabled=${message !== 'Play a note'}
          aria-label=${'Excite ' + nameOf(root + n)}
          aria-description="Play one brief tone directly into the tail, skipping predelay. No change to the source or transport."
          @click=${() => this.audio?.hole?.(this.track)?.excite(n)}>${nameOf(root + n)}</button>`)}
      </div>
      <div class="bank">
        ${this.knobs('audioHolePre', 'audioHoleDecay', 'audioHoleLight', 'audioHoleSpin', 'audioHoleWidth')}
        ${this.knobs('audioHoleRoot', 'audioHoleSing', 'audioHoleDuck', 'audioHoleRelease', 'audioHoleMix')}
      </div>
    </section>`
  }
}
customElements.define('blkhole-device', BlkholeDevice)
