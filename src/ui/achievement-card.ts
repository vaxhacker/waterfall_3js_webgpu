import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { categoryHue, type Achievement } from '@waterfallsim/studio/achievements/catalog'
import { lineFor, moodOf, type Mood } from '@waterfallsim/studio/achievements/foreman'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { appGlyph } from '@waterfallsim/studio/ui/app-directory'
import '@waterfallsim/studio/ui/brush-lettering'
import { markHeight } from '@waterfallsim/studio/ui/clip-art-checkbox'
import '@waterfallsim/studio/ui/clip-art-foreman'
import '@waterfallsim/studio/ui/desk-note'
import type { Pose } from '@waterfallsim/studio/ui/foreman-art'
import '@waterfallsim/studio/ui/pixel-icon'
import '@waterfallsim/studio/ui/playtest-star'
import '@waterfallsim/studio/ui/water-beaker'
import styles from './styles/achievement-card.css'

const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium' })
const poses: Record<Mood, Pose> = {
  ready: 'grinning', going: 'talking', close: 'timing', full: 'laughing',
  empty: 'waiting', checked: 'laughing', grand: 'cheering', secret: 'guarding',
}

/** One achievement: what to do for it, how far along it is and, once it is
 * unlocked, its lore. A locked secret gives nothing away. */
export class AchievementCard extends LitElement {
  static override properties = {
    item: { attribute: false },
    unlocked: { type: Number },
    done: { type: Number },
    goal: { type: Number },
    turn: { state: true },
    water: { state: true },
  }
  static override styles = [...foundation, styles]
  declare item: Achievement
  /** When it was unlocked, in milliseconds. */
  declare unlocked: number | undefined
  declare done: number
  declare goal: number
  /** How often the foreman was asked for another line. */
  declare private turn: number
  /** How high the beaker has painted its water. */
  declare private water: number | undefined

  constructor() {
    super()
    this.done = this.turn = 0
    this.goal = 1
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('item') || changed.has('unlocked')) this.turn = 0
  }
  /** What he stands beside. Something to count is water in a beaker. Anything
   * else is a box to check, and so is every locked secret, whatever it takes. */
  private prop(title: string, checkbox: boolean) {
    const { unlocked, done, goal } = this
    if (checkbox) return html`<clip-art-checkbox .checked=${!!unlocked}></clip-art-checkbox>`
    const so = done.toLocaleString('en'), far = `of ${goal.toLocaleString('en')}`
    return html`<water-beaker .label=${`Progress on ${title}`} .max=${goal} .value=${done} .marks=${goal} .description=${`${so} ${far}`}
        @water-level=${({ detail }: CustomEvent<number>) => { this.water = detail }}></water-beaker>
      <strong aria-hidden="true">${so} <span>${far}</span></strong>`
  }
  private scene(title: string, hidden: boolean) {
    const { item, unlocked, done, goal } = this
    const mood = moodOf(item, !!unlocked, done, goal), line = lineFor(item.id, mood, this.turn)
    const checkbox = hidden || goal === 1, mark = unlocked ? markHeight : undefined
    return html`<div class="scene">
      ${this.prop(title, checkbox)}
      <button type="button" aria-label=${`“${line}” says the foreman`} title="Ask him again" @click=${() => this.turn++}>
        <brush-lettering .text=${line}></brush-lettering>
        <clip-art-foreman .pose=${poses[mood]} .line=${line} .thing=${checkbox ? 'box' : 'beaker'} .aim=${checkbox ? mark : this.water}></clip-art-foreman>
      </button>
    </div>`
  }
  protected override render() {
    const { item, unlocked } = this
    if (!item) return nothing
    const hidden = !!item.secret && !unlocked
    const title = hidden ? 'Secret' : item.title
    // Each one has a note of its own, so a long text never begins halfway.
    return html`<article aria-label=${title}>
      <header>
        <pixel-icon .art=${appGlyph(item.art)} .hue=${categoryHue(item.category)} .locked=${!unlocked} .secret=${hidden}></pixel-icon>
        <div><h3>${title}</h3>
          <small>${hidden ? '' : `${item.category} · `}${item.level}${!hidden && item.tags.includes('playtest') ? html` · <playtest-star ?complete=${!!unlocked} aria-hidden="true"></playtest-star>Playtest` : nothing}</small></div>
      </header>
      ${keyed(item.id, html`<desk-note .heading=${unlocked ? `Unlocked ${date.format(unlocked)}` : hidden ? 'Not for circulation' : 'To do'}>
        <p>${hidden ? 'Nobody will say what this one is for.' : item.task}</p>
        ${unlocked ? html`<blockquote>${item.lore}</blockquote>` : nothing}
      </desk-note>`)}
      ${this.scene(title, hidden)}
    </article>`
  }
}
customElements.define('achievement-card', AchievementCard)
