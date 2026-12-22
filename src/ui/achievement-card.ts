import { html, LitElement, nothing } from 'lit'
import { categoryHue, sizes, type Achievement } from '../achievements/catalog'
import { foundation } from './foundation'
import { appGlyph } from './app-directory'
import './clip-art-foreman'
import './pixel-icon'
import './water-beaker'
import styles from './styles/achievement-card.css'

const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium' })

/** One achievement: what to do for it, how far along it is and, once it is
 * unlocked, its lore. A locked secret gives nothing away. */
export class AchievementCard extends LitElement {
  static override properties = {
    item: { attribute: false },
    unlocked: { type: Number },
    done: { type: Number },
    goal: { type: Number },
  }
  static override styles = [...foundation, styles]
  declare item: Achievement
  /** When it was unlocked, in milliseconds. */
  declare unlocked: number | undefined
  declare done: number
  declare goal: number

  constructor() {
    super()
    this.done = 0
    this.goal = 1
  }
  protected override render() {
    const { item, unlocked, done, goal } = this
    if (!item) return nothing
    const hidden = !!item.secret && !unlocked
    const title = hidden ? 'Secret' : item.title
    return html`<article aria-label=${title} ?data-locked=${!unlocked}>
      <pixel-icon .art=${appGlyph(item.art)} .hue=${categoryHue(item.category)} .locked=${!unlocked} .secret=${hidden}></pixel-icon>
      <div class="text">
        <header><h3>${title}</h3>
          <small>${hidden ? '' : `${item.category} · `}${item.size} · ${sizes[item.size]} L</small>
          ${unlocked ? html`<small>Unlocked ${date.format(unlocked)}</small>` : nothing}</header>
        <p>${hidden ? 'Nobody will say what this one is for.' : item.task}</p>
        ${unlocked ? html`<blockquote>${item.lore}</blockquote>` : nothing}
        <div class="scene">
          <water-beaker .label=${`Progress on ${title}`} .max=${hidden ? 1 : goal} .value=${hidden ? 0 : done} .marks=${hidden ? 1 : goal}
            .description=${hidden ? 'Secret' : unlocked ? 'Full' : `${done} of ${goal}`}></water-beaker>
          <clip-art-foreman .pleased=${!!unlocked}></clip-art-foreman>
          <strong>${hidden ? 'Fill it to here' : unlocked ? 'Full!' : goal > 1 ? `${done.toLocaleString('en')} of ${goal.toLocaleString('en')}` : 'Fill it to here'}</strong>
        </div>
      </div>
    </article>`
  }
}
customElements.define('achievement-card', AchievementCard)
