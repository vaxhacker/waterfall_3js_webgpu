import { html } from 'lit'
import { color } from '@waterfallsim/studio/scene/color-catalog'
import { deviceKeys, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { flightSteps } from '@waterfallsim/studio/scene/flight-design'
import { LevelBank } from '@waterfallsim/studio/ui/level-bank'
import style from './styles/flight-levels.css'

/** Sixteen gate switches with an independently editable amount behind each.
 * A narrow editor wraps at eight. Strokes stay in the row where they began. */
export class FlightLevels extends LevelBank {
  static override properties = { ...super.properties, track: {} }
  static override styles = [...super.styles, style]
  declare track: TrackId
  protected readonly maximum = 100
  protected get lanes() { return flightSteps.map(key => deviceKeys(this.track)[key]) }
  protected nameAt(i: number) { return 'Step ' + (i + 1) + ' level' }
  protected tipAt(i: number) { return color.advice[flightSteps[i]!] }
  protected override row(input: HTMLInputElement, index: number) {
    const board = input.closest('.steps')!
    const span = board.getBoundingClientRect(), track = input.getBoundingClientRect()
    const count = getComputedStyle(board).gridTemplateColumns.split(' ').length
    return { bank: new DOMRect(span.left, track.top, span.width, track.height), start: index - index % count, count }
  }
  private last = -1
  light(step: number) {
    if (step === this.last) return
    const buttons = this.renderRoot.querySelectorAll('.steps button')
    buttons[this.last]?.removeAttribute('data-playing')
    buttons[step]?.setAttribute('data-playing', '')
    this.last = step
  }
  protected override render() {
    const s = this.authored, pattern = deviceKeys(this.track).audioFlightPattern
    const lanes = this.lanes, key = lanes[this.selected]!, mask = Math.round(s[pattern])
    return html`<div class="sequencer">
      <div class="steps" role="group" aria-label="Gate pattern in sixteenth notes" data-setting=${pattern}>
        ${lanes.map((k, i) => {
          const on = !!(mask & (1 << i))
          return html`<div class="pulse" ?data-off=${!on}>
            ${this.thumb(k, i)}
            <button type="button" aria-label=${'Gate step ' + (i + 1)} aria-pressed=${on}
              @click=${() => {
                this.selected = i
                this.tune({ [pattern]: mask ^ (1 << i) })
              }}>${i + 1}</button>
          </div>`
        })}
      </div>
      <div class="legend">
        <div class="selected"><b>Step ${this.selected + 1}</b>${this.exact(this.selected)}
          ${this.routing(key, this.nameAt(this.selected))}</div>
        <div class="pattern"><b>Gate · 4 per beat</b>${this.routing(pattern, 'Gate pattern')}</div>
        <div class="edit">
          <button type="button" aria-label="Undo step levels" data-tip="Restore the previous step levels."
            ?disabled=${!this.undoable} @click=${this.restore}>Undo</button>
          <button type="button" data-tip="Set all levels to 100%. Keep the gate switches."
            ?disabled=${lanes.every(k => s[k] === 100)}
            @click=${() => this.commit(Object.fromEntries(lanes.map(k => [k, 100])))}>Reset levels</button>
        </div>
      </div>
    </div>`
  }
}
customElements.define('flight-levels', FlightLevels)
