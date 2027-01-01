import { html, LitElement, svg } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { type PatternName, patterns } from '@waterfallsim/studio/ui/push-pattern'
import styles from './styles/pattern-tools.css'
import '@waterfallsim/studio/ui/surge-bar'

/** One push for every bar, later ones higher, as on the board. */
const pictures = Object.entries(patterns).map(([name, pushes]) => ({
  name: name as PatternName, hint: `Lay a new pattern: ${{ Zigzag: 'left, right, left, right', Across: 'one after the other along the lip', Together: 'the whole lip at once' }[name as PatternName]}.`,
  picture: pushes.map(({ across, moment }) => svg`<rect x=${16.5 + .155 * across} y=${19.5 - .2 * moment} width="7" height="3"/>`),
}))

/** What goes with the board: how long a round takes, three patterns to start
 * from and an empty one.
 * @fires tune with the new round
 * @fires choose with the name of a pattern, or nothing for an empty board
 * @csspart round
 * @csspart ready the four buttons
 * @csspart pick one of them */
export class PatternTools extends LitElement {
  static override styles = styles
  static override properties = { round: { type: Number } }
  declare round: number

  protected override render() {
    const button = (name: string, hint: string, picture: unknown, choice?: PatternName) => html`<button part="pick" type="button" aria-label=${name} aria-description=${hint}
      @click=${() => emit(this, 'choose', choice)}><span>${name}</span><svg viewBox="0 0 40 24" aria-hidden="true">${picture}</svg></button>`
    return html`<surge-bar part="round" .param=${'surgeRound'} .value=${this.round}></surge-bar>
      <div part="ready" role="group" aria-label="Patterns">${pictures.map(({ name, hint, picture }) => button(name, hint, picture, name))}
        ${button('Clear', 'Take every push away.', svg`<path d="M0 11h40v2H0z"/>`)}</div>`
  }
}
customElements.define('pattern-tools', PatternTools)
