import { html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { busAudible } from '../../../simulation/sound/mixer/mixer'
import { mushikagoPresets } from '../../../simulation/instruments/mushikago/mushikago'
import { cricketPhrase, wildlife } from '../../../simulation/instruments/aviary/wildlife'
import { HeldSettings } from '../../settings/held-value'
import { InstrumentPanel } from '../instrument-panel'
import { moonGarden } from './mushikago-garden'
import styles from './mushikago.css'

const seal = html`<svg width="34" height="36" viewBox="0 0 34 36" aria-hidden="true">
  <path fill="#b23724" d="M1 2L32 1L33 34L2 35Z"/>
  <path stroke="#ffd5a1" stroke-width="1.3" fill="none" d="M3 4L30 3L31 32L4 33Z"/>
  <path stroke="#fff3cc" stroke-width="2.3" fill="none" d="M8 10L9 21M8 11L26 10L25 19L9 20M16 6L17 27M6 28L25 25M22 22L28 29"/>
</svg>`
const tassel = html`<svg viewBox="0 0 36 56" aria-hidden="true">
  <path d="M18 1C4 6 28 25 30 13Q30 2 18 11C-1 25 4 5 11 9Q16 10 18 16Q24 10 18 1Z"
    fill="none" stroke="#fd472d" stroke-width="3" stroke-linecap="round"/>
  <path fill="#ac1e1b" d="M12 23Q12 15 18 13Q24 15 24 23L29 50Q19 55 7 51Z"/>
  <path d="M14 24L11 49M17 24L16 52M19 24L20 48M22 24L25 51" fill="none" stroke="#ff6134" stroke-width="1.7"/>
  <path fill="#ffdf7c" d="M11 20H25V25H11Z"/>
  <path fill="#ba5b26" d="M11 23H25V24H11Z"/>
</svg>`

const stereoTip = 'Each dot marks a cricket before mixer pan. Spread moves them toward the edges. Aviary sets Distance and Seed for songbirds and crickets together.'
const time = (seconds: number) => seconds < 1 ? `${Math.round(seconds * 1000)} ms` : `${seconds.toFixed(2)} s`
type Pull = 'audioCricketCount' | 'audioCricketPulses'

export class MushikagoStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private readonly held = new HeldSettings(this)

  private blocker() {
    const s = this.settings
    if (!this.running) return s.audioCrickets ? 'Audio off or paused' : 'Audio off or paused · Level 0%'
    if (!s.audioLevel) return 'Master level at zero'
    if (s.audioMixCricketsMute >= .5) return 'Crickets strip muted'
    if (!busAudible(s, 'Crickets')) return 'Another strip soloed'
    if (!s.audioCrickets) return 'Raise Level to hear crickets'
    if (Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= .5) return 'Return soloed · check sends'
    if (s.audioMixCricketsDry <= -60) return 'Dry off · check sends'
    return ''
  }

  // Keep pointer, touch and key handling on a native vertical range.
  // The silk knot rides on the same scale as the transparent thumb.
  private cord(key: Pull, label: string) {
    const [, min, max, step] = wildlife.controls[key]
    const n = Math.round(this.held.value(key, this.settings[key]))
    const tip = `Drag the tassel up to add ${label.toLowerCase()} or down to remove them. ${wildlife.advice[key]}`
    const name = n === 1 ? label.slice(0, -1) : label
    return html`<div class="cord" data-tip=${tip}>
      <div class="pull" style=${`--position:${(max - n) / (max - min)};--steps:${max - min}`}>
        <div class="silk">${tassel}</div>
        <input type="range" min=${min} max=${max} step=${step} .value=${String(n)}
          aria-label=${`${label} cord`} aria-description=${tip} aria-orientation="vertical"
          aria-valuetext=${`${n} ${name.toLowerCase()}`} data-tip=${tip}
          @pointerdown=${(e: PointerEvent) => this.held.press(e, key, n)} @keydown=${(e: KeyboardEvent) => this.held.key(e, key, n)}
          @input=${(e: Event) => {
            const next = (e.currentTarget as HTMLInputElement).valueAsNumber
            this.held.move(key, next)
            this.tune({ [key]: next })
          }}/>
      </div>
      <span class="counter" aria-hidden="true">
        <svg width="11" height="16" viewBox="0 0 11 16">
          <path d="M2 5L5.5 1L9 5M5.5 1V15M2 11L5.5 15L9 11" stroke="currentColor" stroke-width="1.5" fill="none"/>
        </svg>
        <b>${n}</b> ${name.toLowerCase()}
      </span>
    </div>`
  }

  private stereo() {
    const s = this.settings
    // Stagger close voices vertically without moving their stereo position.
    const positions = Array.from({ length: Math.round(s.audioCricketCount) },
      (_, i) => 50 + 50 * cricketPhrase(s, i, 0).pan).sort((a, b) => a - b)
    const stacks: number[][] = []
    for (const x of positions) {
      const last = stacks.at(-1)
      if (last && x - (last.at(-1) ?? x) < 6) last.push(x)
      else stacks.push([x])
    }
    const marks = stacks.flatMap(stack => stack.map((x, i) => {
      const y = 50 + (i - (stack.length - 1) / 2) * Math.min(26, 90 / stack.length)
      return html`<i style=${`left:${x}%; top:${y}%; height:${Math.min(19, 62 / stack.length)}%`}></i>`
    }))
    return html`<div class="preview" data-tip=${stereoTip}>
      <h3>Stereo field <span>Aviary · Distance ${Math.round(s.audioNatureDistance)}% · Seed ${Math.round(s.audioNatureSeed)}</span></h3>
      <div class="stage" role="img" aria-description=${stereoTip}
        aria-label=${`${marks.length} cricket positions before mixer pan, spread ${s.audioCricketWidth}%`}>
        L<div class="lineup">${marks}</div>R
      </div>
    </div>`
  }

  // Show a seeded example, independent of transport and mute. Timing
  // comes from the scheduler so its minimum rest is visible while editing.
  private chirp() {
    const p = cricketPhrase(this.settings, 0, 0)
    const rest = p.interval - p.length
    const limited = rest <= .033001
    const info = `${Math.round(p.pitch)} Hz · ${time(p.length)} · ${limited ? 'min. ' : ''}${time(rest)} rest`
    const tip = `First cricket at this Seed. Each peak is a wing stroke. ${limited
      ? 'Rate limited by the 33 ms minimum rest. Shorten Spacing or reduce Pulses for faster chirps.'
      : 'Variation shifts pitch, spacing and rest. Shape edits apply to future chirps.'}`
    const scale = 348 / Math.max(.21, p.length)
    const w = p.step * .76 * scale
    return html`<div class="preview" data-tip=${tip}>
      <h3>First chirp <span ?data-limited=${limited}>${info}</span></h3>
      <svg class="strokes" viewBox="0 0 352 28" preserveAspectRatio="none" role="img" aria-description=${tip}
        aria-label=${`First chirp, ${p.pulses} pulses, ${info}`}>
        <path d="M2 25H350" stroke="currentColor" opacity=".32"/>
        ${Array.from({length: p.pulses}, (_, i) => {
          const x = 2 + i * p.step * scale
          const h = 22 * (1 - .32 * i / p.pulses)
          return svg`<path d=${`M${x} 25c${.18 * w} 0 ${.24 * w} ${-h} ${.5 * w} ${-h}s${.32 * w} ${h} ${.5 * w} ${h}`}
            stroke="currentColor" stroke-width="1.6" fill="currentColor" fill-opacity=".38"/>`
        })}
      </svg>
    </div>`
  }

  protected override render() {
    const s = this.settings
    const block = this.blocker()
    return html`<div class="case">
      <header>
        <h2>${seal}Mushikago</h2>
        <span class="status" role="status" ?data-ready=${!block}>${block || 'Edits shape upcoming chirps'}</span>
        <preset-picker compact instant subject="Crickets" level="audioCrickets" .recipes=${mushikagoPresets} .settings=${s}
          hint="Recalls Voices, Spread, Variation, Wing tone, Chirp rate, Pulses and Spacing. Keeps a level you set, Distance, Seed and mixer settings."></preset-picker>
      </header>
      <div class="garden">
        ${guard([], moonGarden)}
        ${this.cord('audioCricketCount', 'Voices')}
        ${this.cord('audioCricketPulses', 'Pulses')}
      </div>
      <div class="banks">
        <section aria-label="Cricket colony">
          ${guard([s.audioCricketCount, s.audioCricketWidth, s.audioNatureSeed, s.audioNatureDistance], () => this.stereo())}
          <div class="knobs">
            ${this.dial('audioCrickets', 'Level')}
            ${this.dial('audioCricketCount', 'Voices')}
            ${this.dial('audioCricketWidth', 'Spread')}
            ${this.dial('audioCricketSwing', 'Variation')}
          </div>
        </section>
        <section aria-label="Cricket chirp">
          ${guard([s.audioCricketHz, s.audioCricketSpan, s.audioCricketPulses, s.audioCricketRate,
            s.audioCricketSwing, s.audioNatureSeed], () => this.chirp())}
          <div class="knobs">
            ${this.dial('audioCricketHz', 'Wing tone')}
            ${this.dial('audioCricketRate', 'Chirp rate')}
            ${this.dial('audioCricketPulses', 'Pulses')}
            ${this.dial('audioCricketSpan', 'Spacing')}
          </div>
        </section>
      </div>
    </div>`
  }
}
customElements.define('mushikago-studio', MushikagoStudio)
