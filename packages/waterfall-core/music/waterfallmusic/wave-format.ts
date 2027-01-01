import { LitElement, css, html } from 'lit'
import { choiceMenu } from '@waterfallmusic/sdk/choice'
import '@waterfallmusic/sdk/dropdown'
import '@waterfallmusic/sdk/key'
import {
  colors,
  curves,
  levels,
  methods,
  precisions,
  readDither,
  standard,
  type DitherSettings,
} from '@waterfallmusic/sdk/dither'
import type { WaveBits, WaveDither } from '@waterfallmusic/sdk/wave'

export const waveDepths: readonly WaveBits[] = [16, 24, 32]
export interface WaveFormat {
  bits: WaveBits
  dither?: WaveDither
  profiles?: Profiles
}

type Slot = 'A' | 'B'
type Profiles = { active: Slot; A: DitherSettings; B: DitherSettings }
const initial = (): Profiles => ({ active: 'A', A: standard, B: { ...standard, curve: 'Tilt A' } })

export function readProfiles(value: unknown) {
  const profiles = initial()
  if (value && typeof value === 'object') {
    const v = value as Partial<Profiles>
    if (v.active === 'B') profiles.active = 'B'
    for (const slot of ['A', 'B'] as const) {
      const custom = readDither(v[slot])
      if (typeof custom === 'object') profiles[slot] = custom
    }
  }
  return profiles
}

// Presets change the sound. Keep the user's clipping policy, silence handling
// and stream seed even when the preset is applied to the other profile.
const soundFields = ['method', 'curve', 'color', 'level', 'precision'] as const
type Sound = Pick<DitherSettings, (typeof soundFields)[number]>
const flat: Sound = { method: 'Triangular', curve: 'None', color: 'Flat', level: 'Optimum', precision: 0 }
const presets: Record<string, Sound> = {
  'Flat triangular': flat,
  'Gentle tilt': { ...flat, curve: 'Tilt A' },
  'Midrange focus': { ...flat, curve: 'Focus B' },
  '12-bit comparison': { ...flat, precision: 12 },
}

/** Controlled WAV fields for any stereo source. No project, job or storage access.
 * @fires format-change Only the setting the user changed.
 */
export class MusicWaveFormat extends LitElement {
  static override properties = {
    bits: { type: Number },
    dither: {},
    profiles: { attribute: false },
  }
  declare bits: WaveBits
  declare dither: WaveDither
  declare profiles?: Profiles
  // A simple host may bind only bits and dither. Keep the inactive slot for it.
  private localProfiles = initial()
  private undo: Profiles[] = []
  private redo: Profiles[] = []
  static override styles = css`
    :host { display:grid; gap:6px 10px; grid-template-columns:repeat(auto-fit,minmax(min(100%,132px),1fr)) }
    label { display:grid; min-width:0; gap:3px; font-weight:bold }
    music-dropdown, select { box-sizing:border-box; min-height:36px; min-width:0; width:100%; padding:4px 8px;
      color:var(--field-ink,#1c2229); background:var(--field-face,white); border:1px solid #656872;
      border-radius:4px; font:13px Arial,sans-serif; cursor:pointer; --drop-focus:var(--field-focus,#24574e) }
    music-dropdown:focus { outline:2px solid var(--drop-focus,#24574e) }
    music-dropdown[disabled] { opacity:.7; cursor:default }
    small, .tools { grid-column:1/-1; font-size:12px; line-height:1.35 }
    .tools { display:flex; flex-wrap:wrap; gap:4px; border-top:1px solid #a6a9b2; padding-top:8px }
    music-key { flex:1; min-width:32px; min-height:32px; display:grid; place-items:center; background:#f8f9fa;
      border:1px solid #656872; border-radius:4px; padding:0 4px; font-weight:bold; cursor:pointer }
    music-key[aria-pressed=true] { color:white; background:#24574e }
    music-key[disabled] { opacity:.55; cursor:default }
    .switch { display:flex; align-items:center; gap:6px; min-height:32px }
    input { width:18px; height:18px; accent-color:#24574e; margin:0 }
    @media(pointer:coarse) { music-dropdown, select, music-key, .switch { min-height:44px } }
  `
  private choose(detail: Partial<WaveFormat>) {
    if (!this.profiles && detail.profiles) {
      this.localProfiles = detail.profiles
      this.requestUpdate()
    }
    this.dispatchEvent(new CustomEvent('format-change', { detail, bubbles: true, composed: true }))
  }
  private custom(bits: number, bank: Profiles) {
    const slot = bank.active
    const other = slot === 'A' ? 'B' : 'A'
    const current = bank[slot]
    const save = (next: Profiles) => this.choose({ profiles: next, dither: next[next.active] })
    const edit = (next: Profiles) => {
      this.undo = [...this.undo.slice(-19), bank]
      this.redo = []
      save(next)
    }
    const set = (change: Partial<DitherSettings>) => edit({ ...bank, [slot]: { ...current, ...change } })
    const changeSlot = (active: Slot) => {
      if (active !== slot) edit({ ...bank, active })
    }
    const step = (from: Profiles[], to: Profiles[]) => {
      const previous = from.pop()
      if (previous) {
        to.push(bank)
        save(previous)
      }
    }
    const field = (label: string, choices: readonly string[], value: number, pick: (index: number) => void) =>
      html`<label>${label}${choiceMenu(html, { label, choices, placeholder: 'Edited' }, value, pick)}</label>`
    const triangular = current.method === 'Triangular'
    const reduced = Math.min(bits, current.precision || bits)
    const names = Object.keys(presets)
    const index = names.findIndex(name => {
      const p = presets[name]!
      return soundFields.every(key => p[key] === current[key])
    })
    const options = precisions.filter(n => n <= bits)
    const warning =
      current.method === 'Rectangular'
        ? 'Less noise, but its level follows the signal.'
        : !triangular
          ? 'Undithered comparison. Quiet fades may distort.'
          : current.level === 'Low'
            ? 'Reduced dither may add distortion to fades.'
            : current.curve.endsWith('C') || current.color === 'High' || current.level === 'High'
              ? 'More high-frequency noise. Use for final delivery only.'
              : current.curve !== 'None'
                ? 'Shaped noise for final delivery.'
                : 'Triangular dither for quiet fades.'
    return html`
      <div class="tools">
        <music-key label="Profile A" .pressed=${slot === 'A'} @click=${() => changeSlot('A')}>A</music-key>
        <music-key label="Profile B" .pressed=${slot === 'B'} @click=${() => changeSlot('B')}>B</music-key>
        <music-key .label=${'Copy ' + slot + ' to ' + other} @click=${() => edit({ ...bank, [other]: { ...current } })}>${slot}→${other}</music-key>
        <music-key label="Undo dither change" ?disabled=${!this.undo.length} @click=${() => step(this.undo, this.redo)}>Undo</music-key>
        <music-key label="Redo dither change" ?disabled=${!this.redo.length} @click=${() => step(this.redo, this.undo)}>Redo</music-key>
      </div>
      ${field('Preset', names, index, i => {
        const preset = presets[names[i]!]
        if (preset) set(preset)
      })}
      ${field(
        'Precision',
        options.map(n => (n ? n + ' bit' : 'Match file')),
        options.indexOf(current.precision > bits ? 0 : current.precision),
        i => set({ precision: options[i]! }),
      )}
      ${field('Method', methods, methods.indexOf(current.method), i => set({ method: methods[i]! }))}
      ${
        triangular
          ? html`
        ${field('Noise shaping', curves, curves.indexOf(current.curve), i => set({ curve: curves[i]! }))}
        ${field('Dither shape', colors, colors.indexOf(current.color), i => set({ color: colors[i]! }))}
        ${field('Dither level', levels, levels.indexOf(current.level), i => set({ level: levels[i]! }))}`
          : null
      }
      ${
        triangular || current.method === 'Rectangular'
          ? html`
        <label class="switch"><input type="checkbox" .checked=${current.autoBlack}
          @change=${(e: Event) => set({ autoBlack: (e.target as HTMLInputElement).checked })}>Auto Black</label>`
          : null
      }
      <label class="switch"><input type="checkbox" .checked=${current.clip}
        @change=${(e: Event) => set({ clip: (e.target as HTMLInputElement).checked })}>Clip peaks</label>
      <small role="status">${reduced < bits ? reduced + '-bit precision in a ' + bits + '-bit WAV. ' : ''}${warning}
        ${current.clip ? '' : 'Stop if a sample exceeds the PCM range.'}</small>
    `
  }
  protected override render() {
    const bits = this.bits ?? 16
    const float = bits === 32
    const off = float || this.dither === 'off'
    const bank = { ...(this.profiles ?? this.localProfiles) }
    const custom = typeof this.dither === 'object'
    if (typeof this.dither === 'object') bank[bank.active] = this.dither
    return html`<label>Bit depth${choiceMenu(
      html,
      { label: 'Bit depth', choices: ['16 bit', '24 bit', '32 bit float'] },
      waveDepths.indexOf(bits),
      index => this.choose({ bits: waveDepths[index]! }),
    )}</label>
    <label>Dither${choiceMenu(
      html,
      { label: 'Dither', choices: ['Auto', 'Off', 'Custom'], disabled: float },
      off ? 1 : custom ? 2 : 0,
      index =>
        this.choose({ dither: index === 2 ? bank[bank.active] : index ? 'off' : 'auto', profiles: bank }),
    )}</label>
    ${
      custom && !float
        ? this.custom(bits, bank)
        : html`<small>${
            float
              ? '32-bit float keeps the mix undithered.'
              : off
                ? 'No dither. Use this if you already added it.'
                : 'Triangular dither for the final WAV. Keeps quiet fades smooth.'
          }</small>`
    }`
  }
}
customElements.define('music-wave-format', MusicWaveFormat)
