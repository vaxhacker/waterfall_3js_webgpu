/**
 * PUREMOODS: the moods dial, and the switch that lets splashes play along.
 */
import { html } from 'lit'
import { mood, moodOf, moods } from '../sim/mood-design'
import { addChainRoutes, type Suggestions } from '../sim/sidechain-presets'
import { InstrumentPanel } from './instrument-panel'
import './maker-mark'
import './mood-dial'
import styles from './styles/puremoods.css'

const stops = ['As written', ...moods.map(({ name }) => name)]
/** The splash switch is an ordinary sidechain connection: Impact trigger, at full strength. */
const splashes: Suggestions = { suggestions: { audioMoodStrike: 1 }, lanes: { audioMoodStrike: 12 } }
const sidechain = 16

export class PuremoodsStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]

  private get answers() { return !!((this.own.routes.audioMoodStrike ?? 0) & sidechain) }
  private readonly choose = ({ detail }: CustomEvent<number>) => this.editOwn({ audioMood: detail })
  private readonly splash = () => {
    const { own } = this
    if (!this.answers) return this.tune(addChainRoutes(own, splashes))
    const routes = { ...own.routes }
    const left = (routes.audioMoodStrike ?? 0) & ~sidechain
    if (left) routes.audioMoodStrike = left
    else delete routes.audioMoodStrike
    this.tune({ routes })
  }

  protected override render() {
    const { own, answers } = this
    const chosen = moodOf(own)
    const hint = chosen
      ? 'A bell in this mood answers each splash on the next eighth note.'
      : 'Choose a mood first. A bell then answers each splash.'
    return html`<article aria-label="PUREMOODS" data-mood=${chosen?.name ?? 'None'}>
      <maker-mark></maker-mark>
      <mood-dial .stops=${stops} .value=${Math.round(own.audioMood)} label="Mood" setting="audioMood"
        .tip=${mood.advice.audioMood} @choose=${this.choose}></mood-dial>
      <p class="about" aria-live="polite">${chosen?.description ?? 'The music as each scene was made.'}</p>
      <div class="splash" data-setting="audioMoodStrike">
        <button type="button" role="switch" aria-checked=${answers} ?disabled=${!chosen && !answers}
          data-tip=${hint} aria-description=${hint} @click=${this.splash}><i></i>Splashes play along</button>
        ${this.routing('audioMoodStrike')}
      </div>
    </article>`
  }
}
customElements.define('puremoods-studio', PuremoodsStudio)
