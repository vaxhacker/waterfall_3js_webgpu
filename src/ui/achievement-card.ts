import { html, LitElement, nothing } from 'lit'
import { sizes, type Achievement } from '../achievements/catalog'
import { emit } from './events'
import { foundation } from './foundation'
import './achievement-medal'
import { appGlyph } from './app-directory'
import './progress'
import './tag-chips'
import styles from './styles/achievement-card.css'

const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium' })

/** One achievement: what to do for it, how far along it is and, once it is
 * unlocked, its lore. A locked secret gives nothing away.
 *
 * @fires pick-tag a tag to show others with
 * @fires edit-tags the achievement's id
 */
export class AchievementCard extends LitElement {
  static override properties = {
    item: { attribute: false },
    unlocked: { type: Number },
    done: { type: Number },
    goal: { type: Number },
    tags: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare item: Achievement
  /** When it was unlocked, in milliseconds. */
  declare unlocked: number | undefined
  declare done: number
  declare goal: number
  /** The person's own tags. The achievement brings its others. */
  declare tags: readonly string[]

  constructor() {
    super()
    this.done = 0
    this.goal = 1
    this.tags = []
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector('article')?.focus(options)
  }
  focusTags() {
    this.renderRoot.querySelector<HTMLElement>('.edit')?.focus()
  }
  protected override render() {
    const { item, unlocked, done, goal } = this
    if (!item) return nothing
    const hidden = !!item.secret && !unlocked
    const title = hidden ? 'Secret' : item.title
    return html`<article tabindex="-1" aria-label=${title} ?data-locked=${!unlocked}>
      <achievement-medal .art=${appGlyph(item.art)} .size=${item.size} ?locked=${!unlocked} .secret=${hidden}></achievement-medal>
      <div class="text">
        <header><h3>${title}</h3>${hidden ? nothing : html`<button type="button" class="edit" aria-label=${`Edit your tags for ${title}`}
          @click=${() => emit(this, 'edit-tags', item.id)}>Tags…</button>`}</header>
        <p>${hidden ? 'Nobody will say what this one is for.' : item.task}</p>
        ${unlocked ? html`<blockquote>${item.lore}</blockquote>` : nothing}
        ${!unlocked && !hidden && goal > 1 ? html`<div class="steps">
          <flow-progress .label=${`Progress on ${title}`} .max=${goal} .value=${done} .description=${`${done} of ${goal}`}></flow-progress>
          <small>${done.toLocaleString('en')} / ${goal.toLocaleString('en')}</small></div>` : nothing}
        ${hidden ? nothing : html`<tag-chips .tags=${[...new Set([...item.tags, ...this.tags])]} .label=${`Tags on ${title}`}
          verb="Show achievements tagged"></tag-chips>`}
        <small class="facts">${hidden ? '' : `${item.category} · `}${item.size} · ${sizes[item.size]} L${unlocked ? ` · Unlocked ${date.format(unlocked)}` : nothing}</small>
      </div>
    </article>`
  }
}
customElements.define('achievement-card', AchievementCard)
