/** FUMAR0LE in the mixer: the mountain with its two vents, and below it what
 * shapes them and what moves them. */
import { html, nothing, svg } from 'lit'
import { fumarole, sweepLengths, sweepWaves, ventPresets, ventRoutes, type VentKey } from '@waterfallsim/studio/scene/fumarole-design'
import { MeteredInsert } from '@waterfallsim/studio/ui/insert-status'
import '@waterfallsim/studio/ui/maker-mark'
import { choicePath, type PictureOption } from '@waterfallsim/studio/ui/picture-choice'
import style from './styles/fumarole-device.css'
import '@waterfallsim/studio/ui/vent-lens'

/** The kinds of filter, each with its place in the list of shapes, soft and steep. */
const kinds = [
  { id: 'off', label: 'Off', codes: [0], picture: choicePath('M2 9H32') },
  { id: 'low', label: 'Low', name: 'Low pass', codes: [1, 2], picture: choicePath('M2 9H14C19 9 19 3 22 3S26 10 30 17') },
  { id: 'band', label: 'Band', name: 'Band pass', codes: [3, 4], picture: choicePath('M3 17C12 14 13 3 17 3S22 14 31 17') },
  { id: 'high', label: 'High', name: 'High pass', codes: [5, 6], picture: choicePath('M4 17C8 10 9 3 12 3S15 9 20 9H32') },
  { id: 'notch', label: 'Notch', codes: [7], picture: choicePath('M2 6H10C15 6 15 16 17 16S19 6 24 6H32') },
  { id: 'bell', label: 'Bell', codes: [8], picture: choicePath('M2 14H8C14 14 13 3 17 3S20 14 26 14H32') },
] as const satisfies readonly (PictureOption & { codes: readonly number[] })[]

const waves: readonly PictureOption[] = [
  'M2 16C10 16 11 2 17 2S24 16 32 16',
  'M2 16L30 3V16',
  'M4 16V3L32 16',
  'M2 15H8V9H14V12H20V3H26V7H32',
  'M2 10C6 1 9 5 12 10S17 17 21 9S27 4 32 12',
].map((line, i) => ({ id: String(i), label: sweepWaves[i]!, picture: choicePath(line) }))

// Long turns span bars. Below one bar, show each pulse in a single bar,
// including all twelve triplet marks. Keep the clock order from the DSP.
const turns = sweepLengths.map(([label, steps], i) => {
  const bars = steps >= 16
  const count = bars ? steps / 16 : 16 / steps
  return { id: String(i), label, picture: html`<svg viewBox="0 0 72 32" fill="none" aria-hidden="true">
    <path stroke="currentColor" opacity=".35" d="M4 22H68M4 25v3M20 25v3M36 25v3M52 25v3M68 25v3"/>
    ${Array.from({ length: count }, (_, n) => {
      const width = 64 / count
      return bars ? svg`<rect x=${4 + n * width} y="8" width=${width - 2} height="12" rx="1.5" fill="currentColor"/>`
        : svg`<path stroke="currentColor" stroke-width="2.3" d=${'M' + (4 + n * width) + ' 22V' + (n % (count / 4) ? 12 : 5)}/>`
    })}
  </svg>` }
})

const orders: readonly PictureOption[] = [
  { id: '0', label: 'In a row', name: ventRoutes[0], picture: choicePath('M2 9H9M25 9H32M17 9H17.1M9 5H14V13H9ZM20 5H25V13H20ZM14 9H20') },
  { id: '1', label: 'Side by side', name: ventRoutes[1], picture: choicePath('M2 9H7V4H13M7 9V14H13M21 4H27V14H21M27 9H32M13 1H21V7H13ZM13 11H21V17H13Z') },
]

export class FumaroleDevice extends MeteredInsert<VentKey> {
  static override styles = [...super.styles, style]
  protected readonly design = fumarole
  protected get powerKey() { return 'audioVentBypass' as const }
  protected get unit() { return this.audio?.vent?.(this.track) }
  protected override get mix() { return this.settings[this.keys.audioVentMix] }

  private readonly hear = (bins: Float32Array) => !!this.unit?.spectrum(bins)

  private vent(letter: 'A' | 'B') {
    const number = letter === 'A' ? 1 : 2
    const shape = `audioVentShape${letter}` as const, hz = `audioVentHz${letter}` as const, peak = `audioVentPeak${letter}` as const
    const field = this.keys[shape], code = Math.round(this.writtenDials[field])
    const kind = kinds.find(({ codes }) => (codes as readonly number[]).includes(code)) ?? kinds[0]
    const slopes = kind.codes.length > 1, steep = slopes && code === kind.codes[1]
    const slopeTip = Math.round(this.settings[this.keys.audioVentMachine]) === 1
      ? 'Use all six poles. Low pass then falls by 36 dB per octave.'
      : 'Fall by 24 dB per octave in place of 12.'
    const choose = (id: string) => {
      const { codes } = kinds.find(one => one.id === id) ?? kinds[0]
      // A new kind keeps the slope that was chosen.
      this.pick(shape, codes[steep || !slopes ? 1 : 0] ?? codes[0])
    }
    return html`<section class=${'vent v' + number} aria-label=${'Vent ' + number}>
      <h3><i>${number}</i> Vent</h3>
      <button type="button" class="steep" aria-pressed=${steep} ?disabled=${!slopes} aria-label=${`Vent ${number} steep`}
        data-tip=${slopeTip} aria-description=${slopeTip}
        @click=${() => this.pick(shape, kind.codes[steep ? 0 : 1] ?? code)}>Steep</button>
      ${this.pictureMenu(shape, kinds, 'Vent ' + number + ' shape', kind.id, choose)}
      ${this.knob(hz, 'Frequency')}
      ${this.knob(peak, 'Peak')}
    </section>`
  }
  protected override render() {
    const s = this.settings
    // The lens draws the original linear response. For nonlinear circuits
    // the live spectrum shows the sound while the curve guides the dials.
    const reference = s[this.keys.audioVentMachine] >= .5 ? 'Original reference curve' : ''
    const status = this.status || reference
    const length = this.keys.audioVentLength
    const live = Math.round(s[length])
    const [turn, steps] = sweepLengths[live]!
    const ms = steps * 15000 / s.audioTempo
    return html`<section class="chassis" aria-label="FUMAR0LE moving filter">
      ${this.strip('FUMAR0LE', ventPresets)}
      <div class="night">
        <vent-lens aria-label=${reference || 'FUMAR0LE curve'}
          .scene=${this.editVisit} .track=${this.track} .settings=${this.base ?? s} .live=${s} .rate=${this.audio?.sampleRate ?? 48000}
          .sample=${this.sample} .hear=${this.hear} .active=${this.active}></vent-lens>
        <strong>FUMAR<b>0</b>LE</strong>
        ${status ? html`<em role="status">${status}</em>` : nothing}
      </div>
      ${this.choice('audioVentMachine', 'Circuit')}
      <div class="vents">${this.vent('A')}${this.vent('B')}</div>
      <section class="motion" aria-label="Movement">
        <h3>Movement</h3>
        <div class="group big">${this.knob('audioVentSweep')}</div>
        <div class="sweep">
          ${this.pictureMenu('audioVentWave', waves)}
          <div class="timing">One turn <span>${live !== Math.round(this.writtenDials[length]) ? 'Live ' + turn + ' · ' : ''}
            ${ms >= 10000 ? +(ms / 1000).toFixed(2) + ' s' : Math.round(ms) + ' ms'}</span></div>
          ${this.pictureMenu('audioVentLength', turns, 'One turn')}
        </div>
        <div class="group big">${this.knob('audioVentFollow')}</div>
        <div class="group">${this.knobs('audioVentFall', 'audioVentSecond')}</div>
      </section>
      <section class="out" aria-label="Way through">
        ${this.pictures('audioVentRoute', orders)}
        ${this.knobs('audioVentDrive', 'audioVentSpread', 'audioVentMix')}
        <maker-mark></maker-mark>
      </section>
    </section>`
  }
}
customElements.define('fumarole-device', FumaroleDevice)
