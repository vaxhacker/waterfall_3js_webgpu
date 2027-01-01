import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from '../styles/play-strip.css'
import type { Tick } from '@waterfallsim/studio/ui/reference/track-bar'
import '@waterfallsim/studio/ui/reference/tool-key'
import '@waterfallsim/studio/ui/reference/track-bar'

/** The strip under a moving picture: play, single steps and a slider. */
export class PlayStrip extends LitElement {
  static override styles = styles
  static override properties = {
    label: {}, text: {}, hint: {}, playing: { type: Boolean }, value: { type: Number }, min: { type: Number }, max: { type: Number },
    step: { type: Number }, jump: { type: Number }, ticks: { attribute: false }, runHint: { attribute: 'run-hint' },
  }
  declare label: string
  declare text: string
  declare hint: string
  declare runHint: string
  declare playing: boolean
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  /** How far one press of a step key goes. */
  declare jump: number
  declare ticks: readonly Tick[]

  constructor() {
    super()
    this.label = this.text = this.hint = this.runHint = ''
    this.playing = false
    this.value = this.min = 0
    this.max = 1
    this.step = this.jump = 0.01
    this.ticks = []
  }
  private move(by: number) {
    emit(this, 'adjust', Math.min(this.max, Math.max(this.min, this.value + by)))
  }
  protected override render() {
    return html`<tool-key compact icon=${this.playing ? 'pause' : 'play'} label=${this.playing ? 'Pause' : 'Play'} hint=${this.runHint} @click=${() => emit(this, 'play', !this.playing)}></tool-key>
      <tool-key compact icon="stepback" label="Step back" hint="Goes back one step" ?disabled=${this.value <= this.min} @click=${() => this.move(-this.jump)}></tool-key>
      <tool-key compact icon="step" label="Step forward" hint="Goes forward one step" ?disabled=${this.value >= this.max} @click=${() => this.move(this.jump)}></tool-key>
      <track-bar slim .label=${this.label} .text=${this.text} .hint=${this.hint} .min=${this.min} .max=${this.max} .step=${this.step} .value=${this.value} .ticks=${this.ticks}></track-bar>
      <span class="text" aria-hidden="true">${this.text}</span>`
  }
}
customElements.define('play-strip', PlayStrip)
