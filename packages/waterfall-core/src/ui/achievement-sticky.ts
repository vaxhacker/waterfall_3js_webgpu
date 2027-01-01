import { html, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { achievementById, categoryHue } from '@waterfallsim/studio/achievements/catalog'
import { ProgressController } from '@waterfallsim/studio/achievements/progress'
import { StarredGoals } from '@waterfallsim/studio/achievements/starred-goals'
import { appGlyph } from '@waterfallsim/studio/ui/app-directory'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/pixel-icon'
import '@waterfallsim/studio/ui/clip-art-checkbox'
import paper from './styles/desk-note.css'
import sticky from './styles/achievement-sticky.css'

export class AchievementSticky extends LitElement {
  static override styles = [paper, sticky]
  static override properties = { folded: { type: Boolean, reflect: true }, tint: { type: Number, reflect: true } }
  declare private folded: boolean
  declare private tint: number
  private readonly starred = new StarredGoals(this)
  private readonly watched = new ProgressController(this)
  private drag?: { x: number; y: number; pointer: number } | undefined
  private moved = false
  private readonly size = new ResizeObserver(() => this.fit())

  constructor() {
    super()
    this.folded = false
    this.tint = 0
  }
  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
    window.addEventListener('resize', this.fit)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.size.disconnect()
    window.removeEventListener('resize', this.fit)
    this.drag = undefined
  }
  protected override updated() {
    this.toggleAttribute('showing', this.starred.show && this.starred.ids.length > 0)
  }
  private readonly fit = () => {
    if (this.moved && this.offsetHeight) this.place(this.offsetLeft, this.offsetTop)
  }
  private place(x: number, y: number) {
    this.moved = true
    this.style.left = Math.max(5, Math.min(x, innerWidth - this.offsetWidth - 5)) + 'px'
    this.style.top = Math.max(5, Math.min(y, innerHeight - this.offsetHeight - 5)) + 'px'
    this.style.right = 'auto'
  }
  private grab(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest('button')) return
    this.drag = { x: e.clientX - this.offsetLeft, y: e.clientY - this.offsetTop, pointer: e.pointerId }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  private move(e: PointerEvent) {
    if (this.drag?.pointer === e.pointerId) this.place(e.clientX - this.drag.x, e.clientY - this.drag.y)
  }
  private fold() { this.folded = !this.folded }
  private row(id: string) {
    const item = achievementById.get(id)
    if (!item) return nothing
    const { progress } = this.watched
    const complete = !!progress.unlockedAt(item)
    const hidden = item.secret && !complete
    const { done, goal } = progress.steps(item)
    const measured = goal > 1 && !hidden
    const name = hidden ? 'Secret' : item.title
    const task = hidden ? 'Hidden until unlocked.' : item.task
    return html`<button class="goal" title=${task} aria-label=${name + (complete ? ', completed' : measured ? ', ' + done + ' of ' + goal : '') + '. Open in Achievements'}
      @click=${() => emit(this, 'read-achievement', id)}>
      <clip-art-checkbox .checked=${complete}></clip-art-checkbox>
      <pixel-icon .art=${appGlyph(item.art)} .hue=${categoryHue(item.category)} .locked=${!complete} .secret=${!!hidden}></pixel-icon>
      <span class="copy"><span class="name"><b>${name}</b>${measured ? html`<strong>${done} / ${goal}</strong>` : nothing}</span>
        <span class="task">${task}</span>
        ${measured ? html`<span class="track" aria-hidden="true"><i style=${'width:' + (100 * done / goal) + '%'}></i></span>` : nothing}
      </span>
    </button>`
  }
  protected override render() {
    const { ids, show } = this.starred
    if (!show || !ids.length) return nothing
    const { progress } = this.watched
    const completed = ids.filter(id => progress.unlockedAt(achievementById.get(id)!)).length
    const status = completed + ' of ' + ids.length + ' done'
    return html`<div class="next"></div><section class="sheet" aria-label="Starred achievements">
      <div class="strip" @pointerdown=${this.grab} @pointermove=${this.move}
        @lostpointercapture=${() => { this.drag = undefined }}
        @dblclick=${(e: MouseEvent) => { if (!(e.target as Element).closest('button')) this.fold() }}>
        <button aria-label="Hide sticky notes" title="Hide sticky notes. Show them again in Achievements." @click=${() => { this.starred.show = false }}></button>
        <i></i><span>${this.folded ? 'Checklist · ' + status : 'Achievement Checklist'}</span><i></i>
        <button class="fold" aria-label=${this.folded ? 'Expand checklist' : 'Roll up checklist'} aria-expanded=${!this.folded} @click=${this.fold}></button>
      </div>
      ${this.folded ? nothing : html`<div class="page">${repeat(ids, id => id, id => this.row(id))}</div>
        <footer>${icon('star', 15)} ${ids.length} starred <span role="status">${status}</span></footer>
        <button class="corner" aria-label="Change note color" title="Change note color" @click=${() => { this.tint = (this.tint + 1) % 5 }}></button>`}
    </section>`
  }
}
customElements.define('achievement-sticky', AchievementSticky)
