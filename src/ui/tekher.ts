import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { accentTitle } from '@waterfallsim/studio/ui/accent-title'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing, svg } from 'lit'
import { brand } from '@waterfallsim/studio/app/brand'
import { accentTargets, returnLimit, tekher } from '@waterfallsim/studio/scene/tekher-design'
import { freezeTekher, tekherAccent } from '@waterfallsim/studio/scene/tekher-pattern'
import { channelStatus, outputPath } from '@waterfallsim/studio/ui/channel-status'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import styles from './styles/tekher.css'
import '@waterfallsim/studio/ui/tekher-monitor'
import '@waterfallsim/studio/ui/tekher-pad'

const panelTitle = accentTitle(appTitles.tekher, /(\S+)$/, part => html`<span>${part}</span>`)

const slots = Array.from({ length: 16 }, (_, i) => i)
const emblem = html`<svg aria-hidden="true" class="mark" viewBox="0 0 50 42">
  ${Array.from({ length: 6 }, (_, i) => svg`<path d=${`M${3 + i * 4} 37l11 -31 8 24 7 -22`} />`)}
</svg>`
const patchCord = html`<svg class="cord" viewBox="0 0 26 200" preserveAspectRatio="none" aria-hidden="true">
  <path class="bass" d="M0 54h9v37h17"/><path class="metal" d="M0 116h9V101h17"/>
  <circle class="bass" cx="1" cy="54" r="3"/><circle class="metal" cx="1" cy="116" r="3"/>
</svg>`

export class TekherStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private readonly held = new HeldSettings(this, this.gestures)

  constructor() {
    super()
    this.compactSliders = true
  }

  // Phase markers follow the audible event, never a pulse scheduled ahead.
  // The cycle repeats under the fixed 16-step ruler independently on each row.
  private readonly position = (step: number) => {
    for (const id of ['A', 'B'] as const) {
      const roll = this.renderRoot.querySelector<HTMLElement>(`#audioTekher${id}`)?.parentElement
      if (!roll) continue
      const last = step % this.settings[`audioTekher${id}`]
      const x = step < 0 ? '-20%' : `${100 * last / slots.length}%`
      if (roll.style.getPropertyValue('--cursor') !== x) roll.style.setProperty('--cursor', x)
    }
  }

  private clock(id: 'A' | 'B') {
    const key = `audioTekher${id}` as const
    const [label, min, max] = tekher.controls[key]
    const value = this.held.value(key, this.own[key])
    const period = this.settings[key]
    const offset = id === 'A' ? 0 : this.settings.audioTekherShift
    const hint = tekher.advice[key]
    return html`<div class=${`counter ${id === 'A' ? 'bass' : 'metal'}`}>
      <div class="address">
        <label data-tip=${hint} for=${key}><b>${id}</b> ${id === 'A' ? 'Bass' : 'Metal'}</label>
        ${this.rangeReading(key, label, value, n => n === 1 ? '1 step' : `${n} steps`)}
        ${this.routing(key)}
      </div>
      <div class="roll">
        <div class="marks" aria-hidden="true">
          ${slots.map((i) => html`<span class=${(i - offset) % period === 0 ? 'on' : ''}></span>`)}
        </div>
        <div class="length" style=${`--end:${(value - 0.5) * 100 / max}%`}></div>
        <input type="range" data-setting=${key} id=${key} min=${min} max=${max} step="1" .value=${String(value)}
          aria-label=${label} aria-valuetext=${`${value} sixteenths`} aria-description=${hint} data-tip=${hint}
          @pointerdown=${(e: PointerEvent) => this.held.press(e, key, value)} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.held.key(e, key, value))}
          @input=${(e: Event) => {
            const n = (e.currentTarget as HTMLInputElement).valueAsNumber
            this.held.move(key, n)
            if (n !== value) this.tune({ [key]: n })
          }}/>
      </div>
    </div>`
  }

  private route() {
    const key = 'audioTekherRoute'
    const value = this.settings[key]
    const target = tekherAccent(this.settings)
    const text = value === 3 ? `${target.toFixed(1)} st`
      : value === 2 ? `${Math.round(target)} ms` : `${Math.round(target)}%`
    return html`<section class="route part">
      <h3><b>02</b> Route B
        <small data-tip="Target after Amount on B hits. Metal and burst hits shorten the body decay.">${text}</small>
      </h3>
      <select data-setting=${key} aria-label="Clock B destination" data-tip=${tekher.advice[key]} aria-description=${tekher.advice[key]}
        @change=${(e: Event) => this.tune({ [key]: Number((e.currentTarget as HTMLSelectElement).value) })}>
        ${accentTargets.map((name, i) => html`<option value=${i} .selected=${i === value}>${name}</option>`)}
      </select>
      ${this.routing(key)}
      ${this.slider('audioTekherDepth', 'Amount')}
      ${this.slider('audioTekherSeed', 'Seed')}
    </section>`
  }

  private status() {
    const s = this.settings
    if (!this.running) return 'Clock stopped'
    if (!s.audioTekher && !s.routes.audioTekher) return 'Raise Level'
    if (s.audioTekherLoop) return 'Loop frozen'
    if (!s.audioTekherGate && !s.routes.audioTekherGate && !s.audioTekherMemory && !s.routes.audioTekherMemory) return 'Gate closed'
    return channelStatus(s, this.running, 'Tekher') || outputPath(s, 'Tekher').path || 'Clock running'
  }

  protected override render() {
    const s = this.settings
    if (!s) return nothing
    const freezeHelp = 'Keep the last audible steps, or the opening pattern during preview. Length and Memory take effect again on release.'
    return html`<div class="unit">
      <div class="top">
        <div class="signature">${emblem}
          <div><h2>${panelTitle}</h2><div class="maker">${brand.wordmark}</div></div>
        </div>
        <div class="timing" data-tip="The clock follows simulation playback with audio enabled. Raising Level leaves the mixer and global audio settings alone.">
          <span role="status" class=${this.running ? 'running' : ''}>${this.status()}</span>
          <span data-tip="Shared audio tempo and root pitch. Adjust these in the mixer.">${s.audioTempo} BPM · ${+this.tunedHz(s.audioRoot).toFixed(1)} Hz</span>
        </div>
        <preset-picker .scene=${this.scene} instant compact subject=${appTitles.tekher} .settings=${this.own} .bank=${appBanks.tekher}></preset-picker>
      </div>
      <div class="patch">
        <section class="timers part">
          <h3><b>01</b> Clocks <small>Drag squares · 4 per beat</small></h3>
          ${this.clock('A')}
          ${this.clock('B')}
          <span class="destination">B → ${accentTargets[s.audioTekherRoute]}</span>
          <div class="routing">
            ${this.slider('audioTekherShift', 'B offset')}
            ${this.slider('audioTekherFills', 'Fills')}
          </div>
        </section>
        ${patchCord}
        ${this.route()}
        <svg class="cord output" viewBox="0 0 26 200" preserveAspectRatio="none" aria-hidden="true">
          <path class="bass" d="M0 91h24m-5 -4 5 4 -5 4"/><path class="metal" d="M0 101h24m-5 -4 5 4 -5 4"/>
        </svg>
        <section class="model part">
          <h3><b>03</b> Voice <small>Drag to shape</small></h3>
          <tekher-pad .scene=${this.scene} .own=${this.own} .fm=${s.audioTekherFM} .decay=${s.audioTekherDecay}
            .bend=${s.audioTekherBend} .snap=${s.audioTekherSnap}></tekher-pad>
        </section>
      </div>
      <section class="pattern" aria-label="Pattern memory">
        ${this.dial('audioTekherLength', 'Loop length')}
        <tekher-monitor .settings=${s} .reader=${this.readVoice} .position=${this.position}
          .running=${this.running && !!(s.audioTekher || s.routes.audioTekher)}>
          <button data-setting="audioTekherLoop" aria-label="Freeze pattern" aria-pressed=${!!s.audioTekherLoop}
            data-tip=${freezeHelp} aria-description=${freezeHelp}
            @click=${() => this.tune({ audioTekherLoop: s.audioTekherLoop ? '' : freezeTekher(s, this.readVoice?.()?.memory) })}>
            <svg aria-hidden="true" viewBox="0 0 20 16"><path d="M2 8V6q0-3 3-3h10m-3-3 3 3-3 3m6 2v2q0 3-3 3H5m3-3-3 3 3 3"/></svg>
            ${s.audioTekherLoop ? 'Release' : 'Freeze'}
          </button>
        </tekher-monitor>
        ${this.dial('audioTekherMemory', 'Memory')}
      </section>
      <div class="bank">
        <section class="gate controls">
          <h3>Gate <small>4 per beat</small></h3>
          ${this.dial('audioTekherGate', 'Chance')}${this.dial('audioTekherRoll', 'Burst')}
        </section>
        <section class="voice controls">
          <h3>FM percussion <small>Impact → body</small></h3>
          ${this.dial('audioTekherSnap', 'Snap')}${this.dial('audioTekherBend', 'Bend')}
          ${this.dial('audioTekherFM', 'FM depth')}${this.dial('audioTekherDecay', 'Decay')}
        </section>
        <section class="return controls">
          <h3>Output
            <button ?disabled=${s.audioTekherFeedback === 0} aria-label="Cut feedback"
              data-tip="Set delay feedback to zero. Existing modulation routes stay connected."
              @click=${() => this.tune({ audioTekherFeedback: 0 })}>Cut feedback</button>
          </h3>
          ${this.dial('audioTekherFeedback', 'Feedback')}${this.dial('audioTekher', 'Level')}
        </section>
      </div>
      <footer>
        <span>${s.audioTekher || s.routes.audioTekher ? 'Source peak before the mixer' : 'Level 0% · Raise Level to hear the patch'}</span>
        <span class="cap" data-tip="Feedback is capped after modulation and soft-limited on every pass.">
          Stereo echo · 3 ticks · ${returnLimit}% max
        </span>
      </footer>
    </div>`
  }
}
customElements.define('tekher-studio', TekherStudio)
