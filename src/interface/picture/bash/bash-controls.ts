import { html, LitElement } from 'lit'
import { controls, defaults } from '../../../simulation/settings/settings'
import { emit } from '../../controls/events'
import { foundation } from '../../controls/foundation'
import joystickStyles from './bash-joystick.css'
import tbarStyles from './bash-tbar.css'

const joystickHint = 'Drag right to tear scan lines and up to separate the color channels. Use arrows to nudge, Shift and arrows for larger steps, or Home to reset both axes. Raise the T-bar to see the effect.'
const tbarHint = 'Drag up to mix in digital damage. Drag down for the clean signal. Use the arrow keys to adjust or Home to reset. The video filter stays as set.'
const [, min, max, step] = controls.glitch
const radius = .16
const travel = 1 - 2 * radius

function normalize(key: 'tear' | 'split', value: number) {
  const [, low, high] = controls[key]
  return (value - low) / (high - low)
}

function valueAt(key: 'tear' | 'split', fraction: number) {
  const [, low, high] = controls[key]
  return snap(key, low + (high - low) * fraction)
}

function snap(key: 'tear' | 'split', value: number) {
  const [, low, high, increment] = controls[key]
  const snapped = low + Math.round((value - low) / increment) * increment
  return Math.min(high, Math.max(low, Number(snapped.toFixed(2))))
}

/** Grab the cap without jumping or touch anywhere in the gate to set
 * both axes. Pointer capture keeps the edit local outside the gate. */
class VideoJoystick extends LitElement {
  static override styles = [...foundation, joystickStyles]
  static override properties = { tear: { type: Number }, split: { type: Number } }
  declare tear: number
  declare split: number
  private grab?: { id: number; dx: number; dy: number }

  private change(tear: number, split: number) {
    if (tear !== this.tear || split !== this.split) emit(this, 'tune', { tear, split })
  }

  private down(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return
    const gate = e.currentTarget as HTMLElement
    gate.focus({ preventScroll: true })
    gate.setPointerCapture(e.pointerId)
    const cap = (e.target as Element).closest('.cap')?.getBoundingClientRect()
    this.grab = {
      id: e.pointerId,
      dx: cap ? e.clientX - cap.left - cap.width / 2 : 0,
      dy: cap ? e.clientY - cap.top - cap.height / 2 : 0,
    }
    if (!cap) this.move(e)
  }

  private move(e: PointerEvent) {
    const gate = e.currentTarget as HTMLElement
    if (!gate.hasPointerCapture(e.pointerId) || this.grab?.id !== e.pointerId) return
    const box = gate.getBoundingClientRect()
    const x = ((e.clientX - this.grab.dx - box.left) / box.width - radius) / travel
    const y = ((box.bottom - e.clientY + this.grab.dy) / box.height - radius) / travel
    this.change(valueAt('tear', x), valueAt('split', y))
  }

  private end(e: PointerEvent) {
    if (this.grab?.id === e.pointerId) delete this.grab
  }

  private keys(e: KeyboardEvent) {
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
    if (!dx && !dy && e.key !== 'Home') return
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'Home') return this.change(defaults.tear, defaults.split)
    const n = e.shiftKey ? 10 : 1
    this.change(
      dx ? snap('tear', this.tear + dx * n * controls.tear[3]) : this.tear,
      dy ? snap('split', this.split + dy * n * controls.split[3]) : this.split,
    )
  }

  protected override render() {
    const x = (normalize('tear', this.tear) - .5) * travel * 100
    const y = (.5 - normalize('split', this.split)) * travel * 100
    const tilt = Math.atan2(y, x)
    const length = Math.hypot(x, y)
    const values = `Horizontal tear ${this.tear.toFixed(2)}, channel split ${this.split} px.`
    return html`<div class="gate" role="group" tabindex="0" aria-label="Distortion joystick"
        aria-description=${`${values} ${joystickHint}`} data-tip=${joystickHint}
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home"
        @keydown=${this.keys} @pointerdown=${this.down} @pointermove=${this.move}
        @lostpointercapture=${this.end} @pointercancel=${this.end}>
        <span class="socket" aria-hidden="true"></span>
        <span class="shaft" aria-hidden="true" style=${`width:${length}%;transform:translateY(-50%) rotate(${tilt}rad)`}></span>
        <span class="cap" aria-hidden="true" style=${`width:${200 * radius}%;left:${50 + x}%;top:${50 + y}%`}></span>
      </div>`
  }
}
customElements.define('video-joystick', VideoJoystick)

/** A vertical native range supplies keyboard, touch and assistive technology
 * behavior. The sleeve and machined handle follow its thumb. */
class VideoTBar extends LitElement {
  static override styles = [...foundation, tbarStyles]
  static override properties = { mix: { type: Number } }
  declare mix: number

  private change(glitch: number) {
    if (glitch !== this.mix) emit(this, 'tune', { glitch })
  }

  protected override render() {
    const value = Math.round(this.mix * 100)
    return html`<b>Glitch</b>
      <div class="travel" style=${`--mix:${this.mix}`}>
        <div class="sleeve" aria-hidden="true"></div>
        <div class="lever" aria-hidden="true"></div>
        <input type="range" min=${min} max=${max} step=${step} .value=${String(this.mix)}
          aria-label="T-bar mix" aria-orientation="vertical" aria-valuetext=${`${value}% glitched`}
          data-tip=${tbarHint} aria-description=${tbarHint}
          @input=${(e: Event) => this.change((e.currentTarget as HTMLInputElement).valueAsNumber)}
          @dblclick=${() => this.change(defaults.glitch)} />
      </div>
      <b>Clean</b>`
  }
}
customElements.define('video-tbar', VideoTBar)
