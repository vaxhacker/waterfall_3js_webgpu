import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement } from 'lit'
import { controls, defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { ControlScene } from '@waterfallsim/studio/ui/control-scene'
import { DialGesture } from '@waterfallsim/studio/ui/dial-gesture'
import { PadControl } from '@waterfallsim/studio/ui/pad-control'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import joystickStyles from './styles/bash-joystick.css'
import tbarStyles from './styles/bash-tbar.css'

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
class VideoJoystick extends PadControl {
  static override styles = [...foundation, joystickStyles]
  static override properties = { settings: { attribute: false } }
  declare settings: Settings

  protected get padSettings() { return this.settings }
  protected override get fineStep() { return 10 }
  protected project(e: PointerEvent) {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const cap = (e.target as Element).closest('.cap')
    const { tear, split } = this.settings
    // Measure travel relative to the saved point when grabbing the cap.
    // A purely vertical drag preserves even a fractional horizontal edit.
    return (next: PointerEvent) => {
      if (!box.width || !box.height) return
      const x = cap ? normalize('tear', tear) + (next.clientX - e.clientX) / (box.width * travel)
        : ((next.clientX - box.left) / box.width - radius) / travel
      const y = cap ? normalize('split', split) + (e.clientY - next.clientY) / (box.height * travel)
        : ((box.bottom - next.clientY) / box.height - radius) / travel
      return {
        tear: cap && next.clientX === e.clientX ? tear : valueAt('tear', x),
        split: cap && next.clientY === e.clientY ? split : valueAt('split', y),
      }
    }
  }
  protected nudge(dx: number, dy: number) {
    return {
      ...(dx ? { tear: snap('tear', this.settings.tear + dx * controls.tear[3]) } : {}),
      ...(dy ? { split: snap('split', this.settings.split + dy * controls.split[3]) } : {}),
    }
  }
  private keys(e: KeyboardEvent) {
    this.key(e, e.key === 'Home' ? { tear: defaults.tear, split: defaults.split } : undefined)
  }

  protected override render() {
    const { tear, split } = this.settings
    const x = (normalize('tear', tear) - .5) * travel * 100
    const y = (.5 - normalize('split', split)) * travel * 100
    const tilt = Math.atan2(y, x)
    const length = Math.hypot(x, y)
    const values = `Horizontal tear ${tear.toFixed(2)}, channel split ${split} px.`
    return html`<div class="gate" role="group" tabindex="0" aria-label="Distortion joystick"
        aria-description=${`${values} ${joystickHint}`} data-tip=${joystickHint}
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home"
        @keydown=${inputDispatcher.focused(this.keys)} @pointerdown=${this.start} @pointermove=${this.move}
        @pointerup=${this.stop} @lostpointercapture=${this.stop} @pointercancel=${this.stop}>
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
  static override properties = { mix: { type: Number }, scene: { attribute: false } }
  declare mix: number
  declare scene?: object
  private readonly gestures = new SceneGesture(this)
  private readonly hand = new DialGesture(this, this.gestures, () => 'glitch')

  constructor() {
    super()
    ControlScene.connect(this)
  }
  private change(glitch: number) {
    this.hand.move(glitch)
    if (glitch !== this.mix) emit(this, 'tune', { glitch })
  }

  protected override render() {
    const mix = this.hand.value ?? this.mix
    const value = Math.round(mix * 100)
    return html`<b>Glitch</b>
      <div class="travel" style=${`--mix:${mix}`}>
        <div class="sleeve" aria-hidden="true"></div>
        <div class="lever" aria-hidden="true"></div>
        <input type="range" min=${min} max=${max} step=${step} .value=${String(mix)}
          aria-label="T-bar mix" aria-orientation="vertical" aria-valuetext=${`${value}% glitched`}
          data-tip=${tbarHint} aria-description=${tbarHint}
          @pointerdown=${(e: PointerEvent) => this.hand.press(e, mix)}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.hand.key(e, mix))}
          @input=${(e: Event) => this.change((e.currentTarget as HTMLInputElement).valueAsNumber)}
          @dblclick=${() => this.change(defaults.glitch)} />
      </div>
      <b>Clean</b>`
  }
}
customElements.define('video-tbar', VideoTBar)
