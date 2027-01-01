import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { channelIndicator } from '@waterfallsim/studio/ui/channel-indicator'
import { inMood, moodPitch } from '@waterfallsim/studio/scene/mood-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { monitorStatus } from '@waterfallsim/studio/ui/monitor-status'
import { html } from 'lit'
import { partKey, players, playerName, sankyoku, type Player, type Sankyoku } from '@waterfallsim/studio/scene/sankyoku-design'
import { kotoPitch, kotoSemitones, pitchName, sankyokuPattern, sounds } from '@waterfallsim/studio/scene/sankyoku-rhythm'
import type { SankyokuFrame } from '@waterfallsim/studio/scene/sankyoku'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { StrikePanel } from '@waterfallsim/studio/ui/strike-panel'
import { fitCanvas, lacquerScene, woodPlate } from '@waterfallsim/studio/ui/sankyoku-lacquer'
import { drawWaves, pathAt, pathWidth, tint } from '@waterfallsim/studio/ui/sankyoku-waves'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/sankyoku.css'
import stringsStyle from './styles/sankyoku-strings.css'

const strings = Array.from({ length: 13 }, (_, i) => i)
const touchHint = 'Tap or sweep across the strings. Use arrows, Home or End to move, then Enter or Space to pluck. Hold Shift to soften.'
const colorControls = {
  Koto: [['audioSankyokuPress', 'Pressure'], ['audioSankyokuRing', 'Ring']],
  Shamisen: [['audioSankyokuSawari', 'Sawari'], ['audioSankyokuBachi', 'Bachi']],
  Flute: [['audioSankyokuAir', 'Air'], ['audioSankyokuYuri', 'Vibrato']],
  Drum: [['audioSankyokuTension', 'Tension'], ['audioSankyokuRim', 'Rim']],
} as const

export class SankyokuStudio extends StrikePanel {
  static override styles = [...super.styles, styles, stringsStyle]
  static override properties = { musicInput: { attribute: false } }
  declare musicInput?: 'notes' | 'free' | 'gate'
  private get keyed() { return this.musicInput === 'notes' }
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly grips = new Map<number, number>()
  private readonly held = new HeldSettings(this, this.gestures)
  private shift: { pointer: number; id: Player; start: number; value: number; scale: number } | undefined
  private focusIndex = 0
  private playingCycle = 0
  private keys: HTMLButtonElement[] = []
  private waves: HTMLCanvasElement | undefined
  private readonly resize = new ResizeObserver(entries => {
    for (const { target } of entries) {
      if (!(target instanceof HTMLCanvasElement) || !target.clientWidth) continue
      if (target.classList.contains('lacquer')) {
        lacquerScene(target)
        if (this.waves) fitCanvas(this.waves)
      } else woodPlate(target)
    }
    this.paint()
  })

  constructor() {
    super()
    new VisibleMeter(this, 34, () => this.motion, () => this.paint())
  }

  private get motion() {
    return !!(this.running && !this.reduced.matches && (this.settings.audioSankyoku || this.settings.routes.audioSankyoku))
  }
  private get blocked() {
    const s = this.settings
    return monitorStatus(s, this.running, 'Sankyoku', 'Strip', this.outputs)
      || (s.audioSankyoku || s.routes.audioSankyoku ? '' : 'Raise Level to play')
  }
  private readonly motionChanged = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.motionChanged)
    void this.updateComplete.then(() => {
      if (!this.isConnected) return
      this.keys = Array.from(this.renderRoot.querySelectorAll<HTMLButtonElement>('button[data-string]'))
      this.waves = this.renderRoot.querySelector<HTMLCanvasElement>('.waves') ?? undefined
      for (const canvas of this.renderRoot.querySelectorAll('canvas.lacquer, canvas.wood')) this.resize.observe(canvas)
    })
  }
  override disconnectedCallback() {
    this.grips.clear()
    this.shift = undefined
    this.resize.disconnect()
    this.reduced.removeEventListener('change', this.motionChanged)
    super.disconnectedCallback()
  }
  protected override updated() {
    this.paint()
  }
  private paint() {
    if (!this.waves || (!this.keyed && !this.waves.clientWidth)) return
    const frame: SankyokuFrame | undefined = this.motion ? this.readVoice?.() : undefined
    const cycle = frame?.cycle ?? 0
    if (this.playingCycle !== cycle) {
      this.playingCycle = cycle
      // A moving lane can enter or leave the final silence. The labels
      // only need a new count when we enter the next cycle.
      if (this.settings.audioSankyokuTurn && this.settings.audioSankyokuMa) this.requestUpdate()
    }
    if (!this.keyed) drawWaves(this.waves, this.settings, frame)
    for (const [i, key] of this.keys.entries()) {
      let strength = 0
      for (const [note, level] of frame?.points ?? []) if (note === i) strength = Math.max(strength, level)
      const lit = strength.toFixed(2)
      if (key.style.getPropertyValue('--lit') !== lit) key.style.setProperty('--lit', lit)
    }
  }

  // A direct drag shifts a whole path in its own pulse units. The regular
  // Offset fader remains the keyboard, exact-entry and mapping target.
  private startShift(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary || this.shift) return
    const target = event.currentTarget as HTMLElement
    const rect = target.getBoundingClientRect()
    if (!rect.height || pathWidth(rect.width) <= 0) return
    const id = pathAt(0.38 + 0.62 * (event.clientY - rect.top) / rect.height)
    if (!id) return
    const pulses = Math.round(this.settings[partKey(id, 'Pulses')])
    if (!pulses) return
    const value = this.own[partKey(id, 'Offset')]
    this.held.press(event, partKey(id, 'Offset'), value)
    this.shift = { pointer: event.pointerId, id, start: event.clientX, value, scale: pulses / pathWidth(rect.width) }
    this.gestures.capture(event, () => { this.shift = undefined })
  }
  private moveShift(event: PointerEvent) {
    const grip = this.shift
    if (grip?.pointer !== event.pointerId) return
    const key = partKey(grip.id, 'Offset')
    const [, lo, hi] = sankyoku.controls[key]
    const value = Math.round(100 * (grip.value + (event.clientX - grip.start) * grip.scale)) / 100
    const next = Math.max(lo, Math.min(hi, value))
    this.held.move(key, next)
    if (this.own[key] !== next) this.tune({ [key]: next })
  }
  private endShift(event: PointerEvent) {
    if (this.shift?.pointer === event.pointerId) this.shift = undefined
  }

  private pluck(note: number, soft: boolean, pressure = 0, select = true) {
    if (select && this.settings.routes.audioSankyokuStrike && (this.base ?? this.settings).audioSankyokuString !== note + 1)
      this.tune({ audioSankyokuString: note + 1 })
    if (this.blocked || !this.settings.audioSankyokuKotoMix) return
    this.playNote(note, soft ? 0.39 : pressure > 0 ? 0.53 + pressure * 0.47 : 0.86)
  }
  private focusString(note: number) {
    this.focusIndex = Math.min(12, Math.max(0, note))
    for (const [i, key] of this.keys.entries()) key.tabIndex = i === this.focusIndex ? 0 : -1
    this.keys[this.focusIndex]?.focus({ preventScroll: true })
  }
  private fingerDown(event: PointerEvent) {
    if (event.button !== 0) return
    const key = event.currentTarget as HTMLButtonElement
    const index = Number(key.dataset.string)
    event.preventDefault()
    this.focusString(index)
    this.grips.set(event.pointerId, index)
    this.gestures.capture(event, () => { this.grips.delete(event.pointerId) })
    this.pluck(index, event.shiftKey, event.pointerType === 'pen' ? event.pressure : 0)
  }
  private sweep(event: PointerEvent) {
    const from = this.grips.get(event.pointerId)
    const board = (event.currentTarget as Element).parentElement?.getBoundingClientRect()
    if (from === undefined || !board || !board.width || !board.height) return
    const position = board.width < board.height
      ? (event.clientY - board.top) / board.height : (event.clientX - board.left) / board.width
    const to = Math.min(12, Math.max(0, Math.floor(position * 13)))
    if (to === from) return
    const stride = Math.sign(to - from)
    for (let i = from + stride; i !== to + stride; i += stride) {
      this.pluck(i, event.shiftKey, event.pointerType === 'pen' ? event.pressure : 0, false)
    }
    this.grips.set(event.pointerId, to)
    this.focusString(to)
  }
  private fingerUp(event: PointerEvent) {
    this.grips.delete(event.pointerId)
  }
  private navigate(event: KeyboardEvent) {
    const i = Number((event.currentTarget as HTMLButtonElement).dataset.string)
    const horizontal = (event.currentTarget as Element).clientWidth > (event.currentTarget as Element).clientHeight
    switch (event.key) {
      case 'ArrowRight': this.focusString(i + 1); break
      case 'ArrowLeft': this.focusString(i - 1); break
      case 'ArrowDown': this.focusString(i + (horizontal ? 1 : -1)); break
      case 'ArrowUp': this.focusString(i + (horizontal ? -1 : 1)); break
      case 'Home': this.focusString(0); break
      case 'End': this.focusString(12); break
      case 'Escape':
        if (!this.grips.size) return
        this.grips.clear()
        break
      default: return
    }
    event.preventDefault()
    event.stopPropagation()
  }

  private key(index: number, heard: Settings) {
    const s = this.settings
    const hz = moodPitch(heard, kotoPitch(heard.audioRoot, s.audioSankyokuTuning, index))
    const pitch = pitchName(hz)
    const label = `Koto string ${index + 1} · ${pitch} · ${this.tunedHz(hz).toFixed(1)} Hz`
    const status = this.blocked || (!s.audioSankyokuKotoMix ? 'Koto mix at zero' : this.outputs.notice)
    const hint = status ? `${status}. ${touchHint}` : touchHint
    const position = 0.17 + 0.49 * (1 - 2 ** (-kotoSemitones(s.audioSankyokuTuning, index) / 13))
    const selected = !!s.routes.audioSankyokuStrike && index + 1 === Math.round(s.audioSankyokuString)
    return html`<button type="button" data-string=${index} aria-label=${label} aria-current=${selected}
      aria-description=${hint} data-tip=${`${label}. ${hint}`}
      tabindex=${this.focusIndex === index ? 0 : -1} style=${`--bridge:${position * 100}%`}
      @pointerdown=${this.fingerDown} @pointermove=${this.sweep}
      @lostpointercapture=${this.fingerUp} @pointercancel=${this.fingerUp}
      @keydown=${inputDispatcher.focused(this.navigate)}
      @click=${(event: MouseEvent) => { if (!event.detail) this.pluck(index, event.shiftKey) }}>
      <i class="bridge"></i><span>${pitch}</span>
    </button>`
  }

  // Each compact horizontal fader still uses its catalogue domain, the
  // shared exact-value editor, search target, pin and modulation routes.
  private fader(key: keyof Sankyoku, title: string) {
    const [label, lo, hi, step, unit] = sankyoku.controls[key]
    const value = this.held.value(key, this.own[key])
    const format = (n: number) => n.toFixed(step === 1 ? 0 : 2) + unit
    const help = `${sankyoku.advice[key]} Double-click to reset.`
    return html`<div class="fader" ?data-mapped=${!!this.settings.routes[key]}>
      <div><label for=${key} data-tip=${help}>${title}</label>
        ${this.rangeReading(key, label, value, format)}
      </div>
      <input id=${key} data-setting=${key} type="range" min=${lo} max=${hi} step=${step}
        aria-label=${label} aria-valuetext=${format(value)} aria-description=${help} data-tip=${help}
        .value=${String(value)} style=${`--amount:${100 * (value - lo) / (hi - lo)}%`}
        @pointerdown=${(e: PointerEvent) => this.held.press(e, key, value)} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.held.key(e, key, value))}
        @input=${(e: Event) => {
          const next = (e.currentTarget as HTMLInputElement).valueAsNumber
          this.held.move(key, next)
          this.tune({ [key]: next })
        }}
        @dblclick=${() => this.tune({ [key]: sankyoku.defaults[key] })}>
      ${this.routing(key, label)}
    </div>`
  }

  private partRow(id: Player) {
    const pattern = sankyokuPattern(this.settings, id, this.playingCycle)
    const count = pattern.filter(sounds).length
    const advice = !pattern.length ? 'No pulses' : !this.settings[partKey(id, 'Mix')] ? 'Mix at zero'
      : count ? `${count} of ${pattern.length}` : 'All rests'
    return html`<section style=${`--voice:${tint[id]}`} aria-label=${playerName[id]}>
      <div class="part"><strong>${playerName[id]}</strong><span>${advice}</span></div>
      ${(['Pulses', 'Rests', 'Accents', 'Offset', 'Mix'] as const).map(field => this.fader(partKey(id, field), field))}
      ${colorControls[id].map(([key, title]) => this.fader(key, title))}
    </section>`
  }

  protected override render() {
    const s = this.settings
    const counts = players.map(id => Math.round(s[partKey(id, 'Pulses')]))
    const pattern = counts.filter(n => n > 0).join(' ∶ ')
    const active = players.some(id => s[partKey(id, 'Mix')] && sankyokuPattern(s, id, this.playingCycle).some(sounds))
    const status = active ? 'Playing'
      : s.audioSankyokuKotoMix && s.routes.audioSankyokuStrike ? 'Strike mapped'
      : !pattern && s.audioSankyokuKotoMix ? 'By hand' : 'All parts resting'
    const string = Math.round(s.audioSankyokuString)
    const heard = inMood(s)
    const koto = pitchName(moodPitch(heard, kotoPitch(heard.audioRoot, s.audioSankyokuTuning, string - 1)))
    return html`<article ?data-keys=${this.keyed}>
      <header>
        <div class="signature">
          <svg viewBox="0 0 32 53" width="32" height="53" role="img" aria-label="三曲">
            <path fill="#ad3423" d="M2 1L29 2L30 51L1 52Z"/>
            <path stroke="#f8c8a1" opacity=".77" fill="none" d="M4 3L27 4L28 49L3 50Z"/>
            <path stroke="#fff1cf" stroke-width="1.7" fill="none"
              d="M7 10L24 9M9 15L22 14M6 21L25 20M7 30H24V45H7ZM13 26V45M19 26V45M7 37H24"/>
          </svg>
          <div><strong>${appTitles.sankyoku}</strong><span>${Math.round(s.audioTempo)} BPM · ${Math.round(this.tunedHz(heard.audioRoot))} Hz</span></div>
        </div>
        <div class="ratio"><span>${this.keyed ? 'Koto' : 'Polyrhythm'}</span><output aria-live="off">${this.keyed ? '13 strings' : pattern || 'By hand'}</output></div>
        <preset-picker .scene=${this.scene} instant compact subject=${appTitles.sankyoku} .bank=${appBanks.sankyoku} .settings=${this.own}></preset-picker>
        ${this.indexed('audioSankyokuTuning', 'Tuning')}
      </header>
      <div class="inlay">
        <div class="score" role="img" aria-label=${players.map((id, i) => `${playerName[id]} ${counts[i]} pulses`).join(', ')}>
          <canvas class="lacquer"></canvas><canvas class="waves"></canvas>
          <div class="shift" data-tip="Drag a path left or right to shift its Offset. One gap equals one pulse."
            @pointerdown=${this.startShift} @pointermove=${this.moveShift} @pointercancel=${this.endShift}
            @lostpointercapture=${this.endShift}></div>
        </div>
        <div class="strings" role="group" aria-label="Play the koto">
          <canvas aria-hidden="true" class="wood"></canvas>
          ${strings.map(i => this.key(i, heard))}
        </div>
        <div class="performance">
          <div class="guide">${this.keyed
            ? html`<span>${!this.running ? 'Playback stopped' : !s.audioSankyoku ? 'Raise Level to play' : 'MIDI notes'}</span>
              <span>${s.audioSankyokuKotoMix ? 'Tap or sweep the strings' : 'Koto mix at zero'}</span>`
            : html`${channelIndicator(s, 'Sankyoku', this.blocked, this.outputs.notice || status)}
              <span class="move">${s.audioSankyokuKotoMix ? 'Drag paths to offset' : 'Koto mix at zero'}</span>
              <span class="legend">✦ Accent   ● Note   ○ Rest</span>`}</div>
          <div class="hint">${this.strike('audioSankyokuStrike', ['audioSankyokuString', `${string} · ${koto}`])}</div>
        </div>
      </div>
      <div class="ensemble">
        ${this.dial('audioSankyoku', 'Level')}
        ${this.keyed ? html`
          ${this.dial('audioSankyokuKotoMix', 'Koto mix')}
          ${this.dial('audioSankyokuPress', 'Pressure')}
          ${this.dial('audioSankyokuRing', 'Ring')}` : html`
          ${this.dial('audioSankyokuCycle', 'Cycle')}
          ${this.dial('audioSankyokuMa', 'Ma')}
          ${this.dial('audioSankyokuTurn', 'Drift')}
          ${this.dial('audioSankyokuHuman', 'Humanize')}
          ${this.dial('audioSankyokuSeed', 'Seed')}
          ${this.dial('audioSankyokuRange', 'Range')}
          ${this.dial('audioSankyokuEvolve', 'Evolve')}`}
        ${this.dial('audioSankyokuWidth', 'Width')}
      </div>
      ${this.keyed ? null : players.map(id => this.partRow(id))}
    </article>`
  }
}
customElements.define('sankyoku-studio', SankyokuStudio)
