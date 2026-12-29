import { html, nothing } from 'lit'
import type { Crossfader } from '@waterfallsim/studio/scene/crossfader'
import { sweepPatterns, type SweepPattern } from '@waterfallsim/studio/scene/sweep'
import { MixPiece, refreshMix } from '@waterfallsim/studio/ui/mix-part'
import { videoTime } from '@waterfallsim/studio/ui/video-transport'
import { optionDiagram } from '@waterfallsim/studio/ui/option-diagram'
import { rangeField } from '@waterfallsim/sdk/controls'
import field from './styles/mix-field.css'
import styles from './styles/mix-loop.css'
import diagramStyles from './styles/option-diagram.css'

const loopNames: Record<SweepPattern, string> = {
  'Ping-pong': 'Ping-pong · even speed',
  Pendulum: 'Pendulum · ease at ends',
  Restart: 'Restart · A → B',
  Reverse: 'Restart · B → A',
  'Double back': 'Double back · middle echo',
}

/** How the fader repeats, how long a pass takes and how long it waits. */
export class MixLoop extends MixPiece {
  static override styles = [...super.styles, diagramStyles, field, styles]

  protected reads(mix: Crossfader) {
    return [mix.loop, mix.seconds, mix.sweep.pattern, mix.sweep.delay, mix.switcher, mix.waiting, mix.switcher?.beats && mix.moveTempo]
  }
  protected override render() {
    const { mix } = this
    if (!mix) return nothing
    return html`<div class="loop-strip" ?data-loop=${mix.loop}>
      <label class="pattern">Loop
        <span class="field">
          ${optionDiagram(mix.loop ? mix.sweep.pattern : 'Once')}
          <select class="illustrated" aria-label="Loop pattern" title="Repeat the range marked above the fader."
            @change=${(e: Event) => {
              const value = (e.currentTarget as HTMLSelectElement).value
              const pattern = sweepPatterns.find((v) => v === value)
              if (pattern) mix.sweep = { ...mix.sweep, pattern }
              mix.loop = pattern !== undefined
              this.changed()
            }}>
            <option value="" .selected=${!mix.loop}>${optionDiagram('Once',true)}Off · one pass</option>
            ${sweepPatterns.map((pattern) => html`<option value=${pattern} .selected=${mix.loop && mix.sweep.pattern === pattern}>${optionDiagram(pattern,true)}${loopNames[pattern]}</option>`)}
          </select>
        </span>
      </label>
      <div class="timing">
        ${mix.switcher?.beats ? videoTime(mix) : rangeField({
          label: 'Time per pass',
          value: mix.seconds,
          min: 0.25,
          max: 30,
          step: 0.25,
          unit: 's',
          tip: 'Seconds for one pass, excluding delay. Shorter is faster. Ping-pong takes two passes to return.',
          change: (seconds) => {
            mix.seconds = seconds
            refreshMix()
          },
        })}
      </div>
      <fieldset class="delay timing" ?disabled=${!mix.loop}>
        ${rangeField({
          label: 'Delay',
          name: 'Loop delay',
          value: mix.sweep.delay,
          min: 0,
          max: 30,
          step: 0.1,
          unit: 's',
          tip: 'Hold the last frame of each pass before restarting or reversing. Water and sound keep moving.',
          change: (delay) => {
            mix.sweep = { ...mix.sweep, delay }
            this.changed()
          },
        })}
      </fieldset>
    </div>`
  }
}
customElements.define('mix-loop', MixLoop)
