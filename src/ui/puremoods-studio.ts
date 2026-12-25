/**
 * PUREMOODS: the moods dial, and the switch for the answering bell.
 */
import { html, type PropertyValues } from 'lit'
import { backingOnly, mood, moodOf, moods } from '../sim/mood-design'
import { moodSuggestion } from '../sim/mood-fit'
import { bellRoute, toggleBell } from '../sim/mood-route'
import type { Settings } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'
import { emit } from './events'
import { percent, signalName } from './input-routing'
import { InstrumentPanel } from './instrument-panel'
import './maker-mark'
import './mood-dial'
import { sleeve } from './mood-art'
import styles from './styles/puremoods.css'

const stops = ['As written', ...moods.map(({ name }) => name)]

export class PuremoodsStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false } }
  /** The mood right now. An LFO, a macro or a tour may have turned the dial. */
  declare live?: Settings

  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return moodOf(previous) !== moodOf(live) || backingOnly(previous) !== backingOnly(live)
  }

  private chain: Sidechain | undefined
  private readonly refresh = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (chain: Sidechain) => {
      this.chain = chain
      chain.addEventListener('status', this.refresh)
    })
  }
  override disconnectedCallback() {
    this.chain?.removeEventListener('status', this.refresh)
    this.chain = undefined
    super.disconnectedCallback()
  }

  private readonly choose = ({ detail }: CustomEvent<number>) => this.tune({ audioMood: detail })
  private readonly suggest = moodSuggestion()
  private readonly scope = () => this.tune({ audioMoodBacking: backingOnly(this.own) ? 0 : 1 })
  private readonly original = () => this.editOwn({ audioMood: 0, audioMoodBacking: 0 })
  private readonly splash = () => this.tune(toggleBell(this.own))

  protected override render() {
    const { own } = this, live = this.live ?? own
    const chosen = moodOf(live), usable = !!chosen || !!moodOf(own)
    const saved = backingOnly(own), limited = backingOnly(live)
    const fit = !usable && !saved && !limited ? this.suggest(own) : undefined
    let detail = 'The music as each scene was made.'
    if (chosen) detail = limited ? `${chosen.name} on Drone and Bells. Original key.` : chosen.description
    else if (fit) {
      if (fit.seventh && fit.third) detail = 'The synth plays a lower third and seventh than the backing.'
      else if (fit.seventh) detail = 'The synth plays a lower seventh than the drone.'
      else detail = 'The synth plays a lower third than the bells.'
    }
    const { on, lane, amount, range } = bellRoute(own)
    const source = signalName(lane, this.chain?.mode)
    const mapping = range ? `, range ${range.min}–${range.max}%` : ''
    const hint = `${source} · ${percent(amount ?? 1)}${mapping}. ${chosen
      ? 'A rising signal plays a bell on the next eighth note.'
      : 'The bell waits for a mood.'} Other inputs stay connected.`
    return html`<article aria-label="PUREMOODS" data-mood=${chosen?.name ?? 'None'}>
      <header><maker-mark></maker-mark>${this.routing('audioMood')}</header>
      <div class="cover">
        ${sleeve}
        <mood-dial .stops=${stops} .value=${Math.round(own.audioMood)} .live=${Math.round(live.audioMood)} label="Mood" setting="audioMood"
          .tip=${mood.advice.audioMood} @choose=${this.choose}></mood-dial>
      </div>
      <p class="about" aria-live="polite">${detail}</p>
      ${fit ? html`<button type="button" class="compare" @click=${() => this.tune({ audioMood: fit.audioMood, audioMoodBacking: 1 })}
        data-tip="Keep the original synth and key. Reset to compare.">Try ${fit.name} on ${fit.seventh && fit.third ? 'both' : fit.seventh ? 'Drone' : 'Bells'}</button>`
        : moodOf(own) || saved ? html`<button type="button" class="compare" @click=${this.original}>Reset to As written</button>` : undefined}
      <div class="splash" data-setting="audioMoodBacking">
        <button type="button" role="switch" aria-checked=${saved} @click=${this.scope}
          data-tip=${mood.advice.audioMoodBacking} aria-description=${mood.advice.audioMoodBacking}><i></i>Backing only</button>
        ${this.routing('audioMoodBacking')}
      </div>
      <div class="splash" data-setting="audioMoodStrike">
        <button type="button" role="switch" aria-checked=${on} ?disabled=${!usable && !on}
          data-tip=${hint} aria-description=${hint} @click=${this.splash}><i></i>Bell · ${source}</button>
        ${this.routing('audioMoodStrike')}
      </div>
    </article>`
  }
}
customElements.define('puremoods-studio', PuremoodsStudio)
