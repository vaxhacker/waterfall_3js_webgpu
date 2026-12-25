/**
 * PUREMOODS: the moods dial, and the switch that lets splashes play along.
 */
import { html, type PropertyValues } from 'lit'
import { mood, moodOf, moods } from '../sim/mood-design'
import { addChainRoutes, type Suggestions } from '../sim/sidechain-presets'
import type { Settings } from '../sim/settings'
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
  static override properties = { live: { attribute: false } }
  /** The mood right now. An LFO, a macro or a tour may have turned the dial. */
  declare live?: Settings

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return moodOf(previous) !== moodOf(live)
  }

  private get answers() { return !!((this.own.routes.audioMoodStrike ?? 0) & sidechain) }
  private readonly choose = ({ detail }: CustomEvent<number>) => this.editOwn({ audioMood: detail })
  private readonly splash = () => {
    const { own } = this
    const routes = { ...own.routes }
    if (!this.answers) {
      // Switched on again, it comes back with the source and amount it had.
      const kept = own.routeAmounts?.audioMoodStrike?.[sidechain] !== undefined && own.chainLanes?.audioMoodStrike !== undefined
      routes.audioMoodStrike = (routes.audioMoodStrike ?? 0) | sidechain
      return this.tune(kept ? { routes } : addChainRoutes(own, splashes))
    }
    const left = (routes.audioMoodStrike ?? 0) & ~sidechain
    if (left) routes.audioMoodStrike = left
    else delete routes.audioMoodStrike
    this.tune({ routes })
  }

  protected override render() {
    const { own, answers } = this, live = this.live ?? own
    const chosen = moodOf(live), usable = !!chosen || !!moodOf(own)
    const hint = usable
      ? 'A bell in this mood answers splashes in time with the music.'
      : 'Choose a mood first. A bell then answers splashes.'
    return html`<article aria-label="PUREMOODS" data-mood=${chosen?.name ?? 'None'}>
      <header><maker-mark></maker-mark>${this.routing('audioMood')}</header>
      <mood-dial .stops=${stops} .value=${Math.round(own.audioMood)} .live=${Math.round(live.audioMood)} label="Mood" setting="audioMood"
        .tip=${mood.advice.audioMood} @choose=${this.choose}></mood-dial>
      <p class="about" aria-live="polite">${chosen?.description ?? 'The music as each scene was made.'}</p>
      <div class="splash" data-setting="audioMoodStrike">
        <button type="button" role="switch" aria-checked=${answers} ?disabled=${!usable && !answers}
          data-tip=${hint} aria-description=${hint} @click=${this.splash}><i></i>Splashes play along</button>
        ${this.routing('audioMoodStrike')}
      </div>
    </article>`
  }
}
customElements.define('puremoods-studio', PuremoodsStudio)
