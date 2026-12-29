import { LitElement, html, svg, type PropertyValues } from 'lit'
import {
  tapKeys,
  tapKey,
  tapNumbers,
  tapTiming,
  tapGrids,
  gridBeats,
  gridSeconds,
  echoRoll,
  type TapFrame,
  type MultitapDesign,
} from '@waterfallsim/studio/scene/multitap-design'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { emit } from '@waterfallsim/studio/ui/events'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { pingLine, showPing, tapWarning } from '@waterfallsim/studio/ui/tap-meter'
import { choicePath } from '@waterfallsim/studio/ui/picture-choice'
import styles from './styles/tap-play.css'

// Like Tail and Bounce, this is a shortcut. Explorer opens Edit taps,
// where the grid control owns the setting even while the pads stay mounted.
const grids = gridBeats.map((beat, i) => ({
  id: String(i),
  label: tapGrids[i] ?? '',
  picture: choicePath(Array.from({ length: 1 / beat }, (_, n) =>
    `M${(n + 0.5) * beat * 64} 16V${n ? 6 : 2}`).join(''), '0 0 64 18'),
}))

/** A pad is a level switch. Never overwrite a hand-drawn pan, spacing
 * or feedback pattern on mute. Snapshots exclude sends and scene tempo. */
class TapPlay extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false },
    live: { attribute: false },
    scene: { attribute: false },
    read: { attribute: false },
    stored: { state: true },
  }
  declare settings: TapFrame
  declare live: TapFrame
  declare scene?: object
  declare read?: FallsAudio['tapMeter']
  declare stored: Partial<MultitapDesign> | undefined
  private beforeTape = 0
  private line: Element | null = null
  private warning: Element | null = null
  private pads: HTMLElement[] = []
  private readonly muted = new Map<number, number>()
  constructor() {
    super()
    new VisibleMeter(
      this,
      50,
      () => !!this.read,
      () => {
        const levels = this.read?.()
        const age = levels?.pingAge
        showPing(this.line, age === undefined ? -1 : 20 + (age * this.live.audioTempo * 140) / 60, 580)
        const warning = tapWarning(levels)
        // A steady meter should neither repaint the pads nor repeat a live
        // announcement every 50 ms. The readout still uses the live samples.
        if (this.warning && this.warning.textContent !== warning) this.warning.textContent = warning
        this.pads.forEach((pad, i) => {
          const glow = Math.min(1, Math.sqrt(levels?.peaks[i] ?? 0) * 2).toFixed(3)
          if (pad.style.getPropertyValue('--peak') !== glow) pad.style.setProperty('--peak', glow)
        })
      },
    )
  }
  protected override firstUpdated() {
    this.line = this.renderRoot.querySelector('.ping-line')
    this.warning = this.renderRoot.querySelector('.warning')
    this.pads = Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.pad'))
  }
  protected override willUpdate(c: PropertyValues<this>) {
    if (c.has('scene')) {
      this.beforeTape = 0
      this.stored = undefined
      this.muted.clear()
    }
    if (c.has('read') && !this.read) {
      for (const pad of this.pads) pad.style.removeProperty('--peak')
      showPing(this.line, -1, 580)
      if (this.warning) this.warning.textContent = ''
    }
  }
  protected override shouldUpdate(c: PropertyValues<this>) {
    // Avoid rebuilding the SVG on unrelated animation frames.
    if (c.has('scene') || c.has('stored') || c.has('read')) return true
    for (const name of ['settings', 'live'] as const) {
      if (!c.has(name)) continue
      const old = c.get(name),
        next = this[name]
      if (!old || old.audioTempo !== next.audioTempo || tapKeys.some((k) => old[k] !== next[k])) return true
    }
    return !this.hasUpdated
  }
  private snapshot() {
    return Object.fromEntries(tapKeys.map((k) => [k, this.settings[k]]))
  }
  private change(p: Partial<MultitapDesign>) {
    emit(this, 'tune', p)
  }
  protected override render() {
    const s = this.live,
      base = this.settings
    const rows = echoRoll(s, 4)
    const first = rows[0]
    const grid = Math.round(s.audioReturnEchoGrid), written = Math.round(base.audioReturnEchoGrid)
    const single = first && !rows.some((row) => s[tapKey(row.n, 'Feedback')] > 0)
    const loop = () => {
      if (first)
        this.change({ [tapKey(first.n, 'Feedback')]: 85, audioReturnEchoRegen: base.audioReturnEchoRegen || 50 })
    }
    return html`<div class="plate">
      <div class="name"><strong>RIPPLE　/　16</strong><span>${first ? Math.round(tapTiming(s, first.n).first * 1000) + ' ms to first echo' : 'Tap a pad to start'}</span><span>${Math.round(s.audioTempo)} BPM</span></div>
      <svg viewBox="0 0 600 84" role="img" aria-label="Four beats of stereo repeats">
        ${Array.from({ length: 17 }, (_, i) => svg`<path d=${`M${20 + i * 35} 4v76`} stroke=${i % 4 ? '#26414a' : '#527179'}/>`)}
        <path d="M20 42H580" stroke="#598589"/>
        <text x="2" y="24">L</text><text x="2" y="69">R</text>
        ${rows.map(({ marks }) =>
          marks.map(({ at, level, pan }, i) => {
            const x = 20 + 140 * at,
              h = 36 * Math.sqrt(level)
            return svg`<path d=${`M${x} ${42 - h * Math.sqrt(1 - Math.max(0, pan))} V${42 + h * Math.sqrt(1 + Math.min(0, pan))}`}
            stroke=${i ? '#7aeada' : '#ffbd70'} stroke-width=${i ? 3 : 5} stroke-linecap="round"/>`
          }),
        )}
        ${pingLine}
      </svg>
      <div class="pads">${tapNumbers.map((n) => {
        const key = tapKey(n, 'Level'),
          level = base[key]
        return html`<button class="pad" aria-label=${'Echo ' + n} aria-pressed=${level > 0}
          title=${Math.round(tapTiming(s, n).first * 1000) + ' ms · ' + level + '%'}
          style=${'--height:' + s[key] + '%'} @click=${() => {
            if (level) this.muted.set(n, level)
            this.change({ [key]: level ? 0 : (this.muted.get(n) ?? Math.round(65 * Math.exp(-n / 17))) })
          }}>${n}</button>`
      })}</div>
      <div class="tools">
        <div class="grid">
          Grid · ${Math.round(1000 * gridSeconds(s))} ms${grid === written ? '' : ` · Live ${tapGrids[grid]}`}
          <picture-choice label="Echo grid" .options=${grids} .value=${String(written)}
            hint="Choose the number of equal spaces in each beat. Each pad can span several spaces."
            @choose=${(e: CustomEvent<string>) => {
              e.stopPropagation()
              this.change({ audioReturnEchoGrid: Number(e.detail) })
            }}></picture-choice>
        </div>
        ${
          single
            ? html`<button @click=${loop}>Repeat first hit</button>`
            : html`<label>Tail <input aria-label="Echo tail" type="range" min="0" max="85" step=".1" .value=${String(base.audioReturnEchoRegen)}
          @input=${(e: Event) => this.change({ audioReturnEchoRegen: +(e.target as HTMLInputElement).value })}>${Math.round(s.audioReturnEchoRegen)}%</label>`
        }
        <button aria-pressed=${s.audioReturnEchoPingPong >= 0.5} @click=${() => this.change({ audioReturnEchoPingPong: +(base.audioReturnEchoPingPong < 0.5) })}>Bounce</button>
        <button aria-pressed=${s.audioReturnEchoLoopTone >= 1.5} title="Moving heads, record saturation and darker repeats" @click=${() => {
          if (base.audioReturnEchoLoopTone < 1.5) this.beforeTape = base.audioReturnEchoLoopTone
          this.change({ audioReturnEchoLoopTone: base.audioReturnEchoLoopTone >= 1.5 ? this.beforeTape : 2 })
        }}>Tape</button>
        <button @click=${() => {
          this.stored = this.snapshot()
        }}>Keep</button>
        <button ?disabled=${!this.stored} @click=${() => {
          const old = this.stored
          this.stored = this.snapshot()
          if (old) this.change(old)
        }}>Swap</button>
      </div>
      <span>Tap pads to add or mute echoes. Keep a pattern, then Swap to compare.</span>
      <strong class="warning" role="status"></strong>
    </div>`
  }
}
customElements.define('tap-play', TapPlay)
