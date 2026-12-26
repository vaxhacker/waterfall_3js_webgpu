import { html, type PropertyValues } from 'lit'
import { blkhole, holeModels, holePresets, type HoleKey } from '../sim/blkhole-design'
import { deviceKeys, isReturn, localPatch, trackName, type TrackId } from '../sim/insert-design'
import type { Settings } from '../sim/settings'
import { busAudible, mixKey } from '../sim/mixer'
import './hole-lens'
import { OutputDevice } from './output-device'
import { returnStatus } from './return-status'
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
  private reduction: HTMLElement | null = null
  private wet: HTMLElement | null = null
  private status = ''
  private lift?: () => void
  private readonly release = () => {
    if (!this.lift) return
    this.lift()
    this.lift = undefined
    window.removeEventListener('blur', this.release)
    this.requestUpdate()
  }
  private press(event: KeyboardEvent | PointerEvent) {
    if (event instanceof KeyboardEvent) {
      if (event.key !== ' ' && event.key !== 'Enter') return
      event.preventDefault()
      if (event.repeat) return
    } else {
      if (event.button || !event.isPrimary) return
      ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    }
    const tank = this.audio?.hole(this.track)
    if (this.lift || !tank?.hold(true)) return
    this.lift = () => tank.hold(false)
    window.addEventListener('blur', this.release)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.release()
    super.disconnectedCallback()
  }
  private get keys() {
    return deviceKeys(this.track)
  }
  private get bypassed() {
    return this.settings[this.keys.audioHoleBypass] >= .5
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
    const values = reading?.values
    this.report(values)
    return values
  }
  private report(values?: Float32Array) {
    const reduction = Math.round((values?.[2] ?? 0) * 100) + '%'
    const peak = Math.max(values?.[0] ?? 0, values?.[1] ?? 0) * this.settings[this.keys.audioHoleMix] / 100
    const wet = (peak > .00001 ? Math.round(20 * Math.log10(peak)) : '−∞') + ' dB'
    if (this.reduction && this.reduction.textContent !== reduction) this.reduction.textContent = reduction
    if (this.wet && this.wet.textContent !== wet) this.wet.textContent = wet
  }
  private get active() {
    return !!this.running && !this.bypassed && !!this.settings[this.keys.audioHoleMix] && !!this.settings.audioLevel
  }
  protected override updated(changed: PropertyValues<this>) {
    if (!this.active || changed.has('track')) this.release()
    this.reduction = this.renderRoot.querySelector('.reduction')
    this.wet = this.renderRoot.querySelector('.wet')
    if (!this.active) {
      this.status = ''
      this.report()
    }
  }
  private get message() {
    if (this.bypassed) return 'Bypassed'
    if (!this.settings[this.keys.audioHoleMix]) return 'Dry only'
    if (!this.settings.audioLevel) return 'Master level 0'
    if (!this.running) return 'Playback stopped'
    const id = this.track, s = this.settings
    if (isReturn(id)) {
      const blocked = returnStatus(s, id)
      if (blocked && blocked !== 'Sources off' && blocked !== 'No open sends') return blocked
    } else if (id !== 'Master') {
      if (!busAudible(s, id)) return s[mixKey(id, 'Mute')] >= .5 ? 'Strip muted' : 'Other strip soloed'
      if (Math.max(s[mixKey(id, 'Dry')], s[mixKey(id, 'TapeA')], s[mixKey(id, 'TapeB')]) <= -60)
        return 'Dry and sends off'
    }
    if (this.status === 'unavailable') return 'Worklet unavailable'
    if (this.status === 'loading') return 'Loading'
    if (this.status !== 'active') return 'Input closed'
    return this.held || this.lift ? 'Input closed' : 'Play a note'
  }
  private knobs(...fields: HoleKey[]) {
    return fields.map(key => this.dial(this.keys[key], blkhole.controls[key][0]))
  }
  private sustain(key: 'audioHoleHold' | 'audioHoleInfinite', active: boolean) {
    const field = this.keys[key], name = blkhole.controls[key][0]
    return html`<div class="hold"><button type="button" aria-label=${name} aria-pressed=${active}
      aria-description=${blkhole.advice[key]} data-tip=${blkhole.advice[key]} data-setting=${field}
      @click=${() => this.tune({ [field]: +!active })}>
      <i></i>${name}</button>
      ${this.routing(field, name + ' tail')}
    </div>`
  }
  protected override render() {
    const s = this.settings, k = this.keys, root = Math.round(s[k.audioHoleRoot])
    const message = this.message
    const gravity = s[k.audioHoleGravity] < 0 ? 'Inverse swell' : 'Forward'
    const sustain = this.lift ? 'Hold · input closed' : this.held ? 'Freeze · input closed' : this.infinite ?
      (message === 'Play a note' ? 'Infinite · input open' : 'Infinite selected') : ''
    const pre = s[k.audioHolePre]
    const predelay = pre >= 1000 ? `${+(pre / 1000).toFixed(3)} s` : `${Math.round(pre)} ms`
    return html`<section class="chassis" aria-label="BLKH0LE stereo reverb">
      <device-strip label="BLKH0LE" .field=${k.audioHoleBypass} .enabled=${!this.bypassed}
        .hint=${blkhole.advice.audioHoleBypass} .settings=${this.base ?? s} .recipes=${programs(this.track)}
        @power-change=${(e: CustomEvent<boolean>) => this.tune({ [k.audioHoleBypass]: +!e.detail })}>
        <div slot="modulation">${this.routing(k.audioHoleBypass, 'BLKH0LE bypass')}</div>
        <div class="sustain">
          ${this.sustain('audioHoleInfinite', this.infinite)}
          ${this.sustain('audioHoleHold', this.held)}
        </div>
      </device-strip>
      <div class="vintage">
        <label>Vintage emulation
          <select aria-label="BLKH0LE vintage emulation" data-setting=${k.audioHoleModel}
            data-tip=${blkhole.advice.audioHoleModel}
            @change=${(e: Event) => this.tune({ [k.audioHoleModel]: +(e.target as HTMLSelectElement).value })}>
            ${holeModels.map((model, i) => html`<option value=${i} .selected=${i === Math.round(s[k.audioHoleModel])}>${model}</option>`)}
          </select>
        </label>
        <div class="hold"><button type="button" aria-label="Hold" aria-pressed=${!!this.lift}
          ?disabled=${!this.active || this.status !== 'active'}
          data-tip="Freeze while pressed. Release to return to the latched Freeze and Infinite settings."
          @pointerdown=${this.press} @pointerup=${this.release} @pointercancel=${this.release}
          @lostpointercapture=${this.release} @blur=${this.release} @keydown=${this.press}
          @keyup=${(e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') this.release() }}>
          <i></i>Hold</button></div>
      </div>
      <div class="void">
        <hole-lens .track=${this.track} .settings=${this.base ?? s} .live=${s}
          .sample=${this.sample} .active=${this.active}></hole-lens>
        <div class="brand">BLKH<span>0</span>LE</div>
        <div class="caption">${trackName(this.track)} · Stereo reverb</div>
        <div class="read"><span>Wet <b class="wet">−∞ dB</b></span>
          <span>Duck <b class="reduction">0%</b></span></div>
        <div class="wait" ?data-long=${pre >= 1000}>
          ${sustain ? html`<b>${sustain}</b>` : ''}
          ${this.held || this.lift ? 'Release to layer new sound' : gravity + ' · ' + (pre ? predelay + ' predelay' : 'No predelay')}
        </div>
      </div>
      <div class="notes" role="group" aria-label="Excite the tail">
        <span>${message}</span>
        ${chord.map(n => html`<button type="button" ?disabled=${message !== 'Play a note'}
          aria-label=${'Excite ' + nameOf(root + n)}
          aria-description="Play one brief tone directly into the tail, skipping predelay. No change to the source or transport."
          @click=${() => this.audio?.hole?.(this.track)?.excite(n)}>${nameOf(root + n)}</button>`)}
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
