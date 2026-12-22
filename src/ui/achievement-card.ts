import { html, LitElement, nothing } from 'lit'
import { sizes, type Achievement } from '../achievements/catalog'
import { foundation } from './foundation'
import './achievement-medal'
import { appGlyph } from './app-directory'
import './progress'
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
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector('article')?.focus(options)
  }
  protected override render() {
    const { item, unlocked, done, goal } = this
    if (!item) return nothing
    const hidden = !!item.secret && !unlocked
    const title = hidden ? 'Secret' : item.title
    return html`<article tabindex="-1" aria-label=${title} ?data-locked=${!unlocked}>
      <achievement-medal .art=${appGlyph(item.art)} .size=${item.size} ?locked=${!unlocked} .secret=${hidden}></achievement-medal>
      <div class="text">
        <header><h3>${title}</h3>
          <small>${hidden ? '' : `${item.category} · `}${item.size} · ${sizes[item.size]} L</small>
          ${unlocked ? html`<small>Unlocked ${date.format(unlocked)}</small>` : nothing}</header>
        <p>${hidden ? 'Nobody will say what this one is for.' : item.task}</p>
        ${unlocked ? html`<blockquote>${item.lore}</blockquote>` : nothing}
        ${!unlocked && !hidden && goal > 1 ? html`<div class="steps">
          <flow-progress .label=${`Progress on ${title}`} .max=${goal} .value=${done} .description=${`${done} of ${goal}`}></flow-progress>
          <small>${done.toLocaleString('en')} / ${goal.toLocaleString('en')}</small></div>` : nothing}
      </div>
    </article>`
  }
}
customElements.define('achievement-card', AchievementCard)
