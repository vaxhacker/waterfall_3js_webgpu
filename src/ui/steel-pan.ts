import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { channelStatus } from '@waterfallsim/studio/ui/channel-status'
import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { inMood, moodOf, moodStep } from '@waterfallsim/studio/scene/mood-design'
import { steelDegree, steelName, steelPitch, steelStroke } from '@waterfallsim/studio/scene/steel-pan-design'
import { StrikePanel } from '@waterfallsim/studio/ui/strike-panel'
import { bowl, fieldAt, noteField, notes, playingTip } from '@waterfallsim/studio/ui/steel-bowl'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/steel-pan.css'

type Hand = { x: number; y: number; note: number }

export class SteelPan extends StrikePanel {
  static override styles = [...super.styles, styles]
  static override properties = { musicInput: { attribute: false } }
  declare musicInput?: 'notes' | 'free' | 'gate'
  private get keyed() { return this.musicInput === 'notes' }
  private readonly hands = new Map<number, Hand>()
  private readonly glow = new Float32Array(25)
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private cursor = 0
  private lastNote = -1
  private step = -1
  private bar = -1
  private reach = -1
  private hits = -1
  private scaleMood = -1
  private root = 0
  private mood = 0
  private segments = 0
  private fields: SVGGElement[] = []
  private ticks: HTMLElement[] = []

  private readonly monitor = new VisibleMeter(
    this, 42, () => this.running && this.settings.audioSteel > 0, () => this.paint(),
  )

  override disconnectedCallback() {
    this.hands.clear()
    for (const field of this.fields) {
      field.removeAttribute('data-held')
      field.removeAttribute('data-key')
      field.removeAttribute('data-pointer')
    }
    super.disconnectedCallback()
  }

  private remember(note: number) {
    const field = this.fields[note]
    if (!field) return
    if (this.cursor !== note) {
      this.fields[this.cursor]?.setAttribute('tabindex', '-1')
      this.cursor = note
      field.setAttribute('tabindex', '0')
    }
    field.toggleAttribute('data-pointer', !!this.hands.size)
    field.focus({ preventScroll: true })
    this.pitch(note)
  }

  // The tip responds immediately, including with the transport off.
  // The longer gold afterglow is reserved for the sounding voice.
  private play(note: number, velocity: number, select = true) {
    this.remember(note)
    if (select && this.settings.routes.audioSteelStrike && (this.base ?? this.settings).audioSteelNote !== note)
      this.tune({ audioSteelNote: note })
    if (!this.motion.matches && !this.fields[note]?.matches('[data-held], [data-key]')) {
      this.fields[note]?.querySelector('.touch')?.animate(
        [{ opacity: velocity }, { opacity: 0 }], { duration: 210, easing: 'ease-out' },
      )
    }
    if (this.settings.audioSteel > 0) this.playNote(note, velocity)
  }

  private key(event: KeyboardEvent) {
    const field = event.target as SVGGElement
    const note = Number(field.dataset.note)
    if (!Number.isInteger(note)) return
    field.removeAttribute('data-pointer')
    const base = note < 12 ? 0 : 12
    const start = note % 12
    let target = note
    switch (event.key) {
      case 'ArrowLeft': target = base + (start + 5) % 12; break
      case 'ArrowRight': target = base + (start + 7) % 12; break
      case 'ArrowUp': target = note <= 12 ? note + 12 : note; break
      case 'ArrowDown': target = note >= 12 ? note - 12 : note; break
      case 'Home': target = 0; break
      case 'End': target = 24; break
      case ' ':
      case 'Enter':
        field.setAttribute('data-key', '')
        this.play(note, event.shiftKey ? 0.43 : 0.92)
        break
      default: return
    }
    if (target !== note) this.remember(target)
    event.preventDefault()
    event.stopPropagation()
  }

  private releaseKey(event: KeyboardEvent | FocusEvent) {
    const field = event.target as SVGGElement
    if ('key' in event) {
      if (event.key !== ' ' && event.key !== 'Enter') return
    } else field.removeAttribute('data-pointer')
    field.removeAttribute('data-key')
  }

  private release(event: PointerEvent) {
    const hand = this.hands.get(event.pointerId)
    if (!hand) return
    this.hands.delete(event.pointerId)
    this.lift(hand.note)
  }

  private lift(note: number) {
    for (const other of this.hands.values()) if (other.note === note) return
    this.fields[note]?.removeAttribute('data-held')
  }

  private touch(event: PointerEvent) {
    const down = event.type === 'pointerdown'
    let hand = this.hands.get(event.pointerId)
    if (down ? event.button !== 0 : !hand) return
    const pan = event.currentTarget as SVGSVGElement
    const bounds = pan.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const x = (event.clientX - bounds.left) * 480 / bounds.width - 240
    const y = (event.clientY - bounds.top) * 480 / bounds.height - 240
    if (down) {
      if (fieldAt(x, y) < 0) return
      this.gestures.capture(event, () => this.release(event))
      hand = { x, y, note: -1 }
      this.hands.set(event.pointerId, hand)
    }
    if (!hand) return
    event.preventDefault()
    const velocity = event.pointerType === 'pen' ? 0.24 + event.pressure * 0.76 : down ? 0.94 : 0.71
    // A fast drag can cross an entire bank between two browser events.
    // Sample closer than the narrowest field, with bounded work off the rim.
    const dx = x - hand.x, dy = y - hand.y
    const count = Math.max(1, Math.min(24, Math.ceil(Math.hypot(dx, dy) / 20)))
    for (let i = 1; i <= count; i++) {
      const note = fieldAt(hand.x + dx * i / count, hand.y + dy * i / count)
      if (note === hand.note) continue
      const previous = hand.note
      hand.note = note
      this.lift(previous)
      if (note < 0) continue
      this.fields[note]?.setAttribute('data-held', '')
      this.play(note, event.shiftKey ? 0.43 : velocity, down)
    }
    hand.x = x
    hand.y = y
  }

  private pitch(note: number) {
    const s = this.settings
    if (note === this.lastNote && this.root === this.tunedHz(s.audioRoot) && this.mood === s.audioMood) return
    this.root = this.tunedHz(s.audioRoot)
    this.mood = s.audioMood
    this.lastNote = note
    const hz = steelPitch(inMood(s).audioRoot, moodStep(s, note))
    const pitch = this.renderRoot.querySelector('.pitch')
    const frequency = this.renderRoot.querySelector('.hz')
    if (pitch) pitch.textContent = steelName(hz)
    if (frequency) frequency.textContent = `${this.tunedHz(hz).toFixed(1)} Hz`
  }

  // The read head and the plate highlights come from the sounding clock.
  // Keep them independent of the authored controls and keyboard focus.
  private paint() {
    const s = this.settings
    const live = this.monitor.shown && this.running && s.audioSteel > 0
    const voice = live ? this.readVoice?.() : undefined
    const hits = this.keyed ? 0 : Math.round(s.audioSteelHits)
    const reach = Math.round(s.audioSteelReach)
    const step = live && hits ? this.beatClock?.() ?? -1 : -1
    const bar = Math.max(0, Math.floor(step / 16))
    const strength = !hits && !this.motion.matches ? Math.round((voice?.level ?? 0) * 16) : 0
    if (this.segments !== strength) {
      this.segments = strength
      this.ticks.forEach((tick, i) => { tick.toggleAttribute('data-ring', i < strength) })
    }
    const scaleChanged = this.scaleMood !== s.audioMood
    if (this.reach !== reach || this.hits !== hits || scaleChanged) {
      this.scaleMood = s.audioMood
      for (const field of this.fields) field.removeAttribute('data-scale')
      if (hits) {
        for (let i = 0; i <= reach; i++) this.fields[Math.min(24, moodStep(s, steelDegree(i)))]?.setAttribute('data-scale', '')
      }
    }
    if (scaleChanged || this.bar !== bar || this.hits !== hits || this.reach !== reach) {
      this.bar = bar
      this.hits = hits
      this.reach = reach
      this.ticks.forEach((tick, i) => {
        const hit = hits ? steelStroke(s, bar * 16 + i) : undefined
        tick.style.setProperty('--height', hit ? `${28 + Math.min(24, moodStep(s, hit.note)) * 3}%` : '3px')
        tick.toggleAttribute('data-hit', !!hit)
      })
    }
    if (step !== this.step) {
      this.ticks[this.step % 16]?.removeAttribute('data-now')
      this.step = step
      this.ticks[step % 16]?.setAttribute('data-now', '')
    }
    const latest = voice?.note
    const previous = latest === undefined ? 0 : this.glow[latest] ?? 0
    this.glow.fill(0)
    for (const [note, level] of voice?.points ?? []) {
      this.glow[note] = Math.max(this.glow[note] ?? 0, level)
    }
    for (const [note, field] of this.fields.entries()) {
      const level = this.motion.matches ? 0 : Math.round((this.glow[note] ?? 0) * 15) / 15
      if (field.style.getPropertyValue('--strike') !== String(level)) field.style.setProperty('--strike', String(level))
    }
    // A low note can outlast a later, shorter one. Its fading tail
    // should stay lit without displacing the more recent pitch.
    if (latest !== undefined && (this.glow[latest] ?? 0) >= previous &&
        !this.hands.size && !this.fields[this.cursor]?.matches(':focus-visible:not([data-pointer])')) this.pitch(voice?.midiKey === undefined ? latest : voice.midiKey - 57)
  }

  protected override firstUpdated() {
    this.fields = Array.from(this.renderRoot.querySelectorAll<SVGGElement>('[data-note]'))
    this.ticks = Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.pattern i'))
  }

  protected override updated() {
    if (!this.running || !this.settings.audioSteel || this.root !== this.tunedHz(this.settings.audioRoot) || this.mood !== this.settings.audioMood) this.pitch(this.cursor)
    this.paint()
  }

  private status() {
    const s = this.settings
    if (this.keyed) return !this.running ? 'Playback stopped' : !s.audioSteel ? 'Raise Level to play' : 'MIDI notes'
    const block = channelStatus(s, this.running, 'Steel', s.audioSteel ? '' : 'Raise Level to play', 'Steel pan', this.outputs)
    return block || (Math.round(s.audioSteelHits) ? 'Rhythm on' : s.routes.audioSteelStrike ? 'Strike mapped' : 'Play by hand')
  }

  protected override render() {
    const s = this.settings
    const root = inMood(s).audioRoot
    const low = steelName(steelPitch(root, 0))
    const high = steelName(steelPitch(root, 24))
    const reach = steelName(steelPitch(root, moodStep(s, steelDegree(s.audioSteelReach))))
    const manual = this.keyed || !Math.round(s.audioSteelHits)
    const range = manual ? high : reach
    const note = Math.round(s.audioSteelNote)
    const selected = s.routes.audioSteelStrike ? note : -1
    return html`<section>
      <div class="stage">
        <div class="pan">
          <svg viewBox="-240 -240 480 480" role="group" aria-label="${appTitles.steel} notes"
            aria-description=${playingTip}
            @pointerdown=${this.touch} @pointermove=${this.touch} @pointerup=${this.release}
            @pointercancel=${this.release} @lostpointercapture=${this.release}
            @keydown=${inputDispatcher.focused(this.key)} @keyup=${inputDispatcher.focused(this.releaseKey)}
            @focusin=${() => this.pitch(this.cursor)} @focusout=${this.releaseKey}
            @click=${(event: MouseEvent) => {
              if (event.detail) return
              const el = (event.target as Element).closest<SVGGElement>('[data-note]')
              if (el) this.play(Number(el.dataset.note), 0.92)
            }}>
            ${bowl}
            ${guard([root, this.tunedHz(root), s.audioMood, selected], () => notes.map(note => noteField(root, note, this.cursor, selected, moodStep(s, note), this.tunedHz(root))))}
          </svg>
        </div>
      </div>
      <div class="desk">
        <div class="plate" data-tip=${playingTip}>
          <svg viewBox="0 0 56 38" aria-hidden="true">
            <circle cx="28" cy="20" r="15" fill="#ffb645"/>
            <path d="M7 19H49 M6 24H50 M7 29H49 M15 34H41" stroke="#164951" stroke-width="2"/>
            <g stroke-linecap="round">
              <path d="M13 7L43 34 M43 7L13 34" stroke="#132d30" stroke-width="6"/>
              <path d="M13 7L43 34 M43 7L13 34" stroke="#fdf1c0" stroke-width="3"/>
              <path d="M10 5l5 4 M46 5l-5 4" stroke="#122c32" stroke-width="10"/>
              <path d="M10 5l5 4 M46 5l-5 4" stroke="#fe7043" stroke-width="7"/>
            </g>
          </svg>
          <strong>Tenor</strong><i></i><span>${low} – ${high}</span>
        </div>
        <preset-picker .scene=${this.scene} instant compact .bank=${appBanks.steel} .settings=${this.own} subject=${appTitles.steel}></preset-picker>
        <div class="display">
          <div class="last" data-tip="Pitch and target frequency of the last strike or the selected note. Each inner ring sounds an octave higher.">
            <b class="pitch"></b><span class="hz"></span>
          </div>
          <div class="rhythm" ?data-manual=${manual} data-tip=${manual
            ? 'The meter follows the strongest ringing note. Play any note in both octaves.'
            : 'One bar at the shared tempo. Tall marks are higher notes. Set Hits per bar to zero to play by hand.'}>
            <div><strong>${this.status()}</strong><span>${Math.round(s.audioTempo)} BPM</span></div>
            <div class="pattern" aria-hidden="true">${Array.from({ length: 16 }, () => html`<i></i>`)}</div>
          </div>
        </div>
        ${this.strike('audioSteelStrike', ['audioSteelNote', steelName(steelPitch(root, moodStep(s, note)))])}
        <div class="bank" ?data-keys=${this.keyed}>
          ${this.dial('audioSteel', 'Level')}
          ${this.dial('audioSteelMallet', 'Mallet')}
          ${this.dial('audioSteelRing', 'Ring')}
          ${this.dial('audioSteelBloom', 'Bloom')}
          ${this.keyed ? null : html`
            ${this.dial('audioSteelHits', 'Hits per bar')}
            ${this.dial('audioSteelReach', 'Reach')}`}
        </div>
        <div class="caption" ?data-manual=${manual} data-tip=${this.keyed
          ? 'MIDI notes can play beyond the two octaves on the pan.'
          : 'Gold marks the notes available to the rhythm. Reach counts major pentatonic steps. With zero hits you play the whole pan by hand.'}>
          <span>${moodOf(s)?.name ?? (manual ? 'Chromatic' : 'Major pentatonic')}</span>
          <span>${low === range ? low : `${low} – ${range}`}</span>
        </div>
      </div>
    </section>`
  }
}
customElements.define('steel-pan', SteelPan)
