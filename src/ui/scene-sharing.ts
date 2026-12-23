import { html, LitElement, nothing } from 'lit'
import { readGistHash } from '../sim/gist'
import type { Tour } from '../sim/tours'
import { foundation } from './foundation'
import './go-back'
import { icon } from './icons'
import './open-panel'
import type { OpenPanel, OpenRequest } from './open-panel'
import './share-panel'
import { action } from './shared'
import './studio-tabs'
import type { StudioTab } from './studio-tabs'
import dialogStyles from './styles/dialog.css'
import styles from './styles/scene-sharing.css'

type View = 'share' | 'open'
const views: readonly StudioTab<View>[] = [
  { id: 'share', label: 'Share', help: 'Send this scene or your tours to someone' },
  { id: 'open', label: 'Open', help: 'Look at something you were sent' },
]

/** The few things sharing needs from the app. */
export interface SharingHost {
  /** The scene on screen as JSON. */
  scene: () => string
  openScene: (json: string) => void
  openTour: (tour: Tour) => void
  /** Remembers the scene, mix and tour playing. The function it returns brings
   * them back, or returns false and leaves everything as it is. */
  session: () => () => boolean
}

/** The Share window. It owns the way back; the app only applies scenes. */
export class SceneSharing extends LitElement {
  static override styles = [...foundation, dialogStyles, styles]
  static override properties = {
    host: { attribute: false },
    view: { state: true },
    scene: { state: true },
    tour: { state: true },
    visit: { state: true },
    opened: { state: true },
    trail: { state: true },
  }
  declare host: SharingHost
  declare private view: View
  declare private scene: string
  declare private tour: Tour | undefined
  declare private opened: string | undefined
  /** Counts openings, so the window reads the saved tours afresh. */
  declare private visit: number
  /** The way back, own scene first. Each step keeps the edits made on it. */
  declare private trail: readonly { restore: () => boolean; opened: string | undefined; linked: boolean }[]

  constructor() {
    super()
    this.view = 'share'
    this.trail = []
    this.scene = ''
    this.visit = 0
  }
  private get dialog() {
    return this.renderRoot.querySelector('dialog')!
  }
  private get panel() {
    return this.renderRoot.querySelector<OpenPanel>('open-panel')!
  }
  get showing() {
    return !!this.renderRoot?.querySelector('dialog')?.open
  }
  /** Whether there is a way back, which a reload would lose. */
  get holding() {
    return this.opened !== undefined
  }
  private async show(view: View, tour?: Tour) {
    this.scene = this.host.scene()
    this.tour = tour
    this.visit++
    this.view = view
    await this.updateComplete
    if (!this.showing) this.dialog.showModal()
  }
  /** Offers the tour that is playing first, if there is one. */
  share = (tour?: Tour) => void this.show('share', tour)
  /** Handles #gist= addresses. False leaves the address to the app. */
  follow(hash: string) {
    if (!hash.startsWith('#gist=')) return false
    const gist = readGistHash(hash)
    void this.show('open').then(() => (gist ? this.panel.openGist(gist) : this.panel.reset(location.href)))
    return true
  }
  private keepMine = () => {
    this.panel.reset()
    this.dialog.close()
    // Let the same link work again, and a reload start without asking.
    if (location.hash.startsWith('#gist=')) history.replaceState(null, '', location.pathname + location.search)
  }
  private apply = ({ detail }: CustomEvent<OpenRequest>) => {
    this.open(detail)
    this.panel.reset()
    this.dialog.close()
  }
  /** Opens something shared and keeps the way back. */
  open(request: OpenRequest, linked = location.hash.startsWith('#gist=')) {
    const restore = this.host.session()
    if ('scene' in request) this.host.openScene(request.scene)
    else this.host.openTour(request.tour)
    // Without a notice there is no way back yet, so this one is their own.
    this.trail = [...(this.opened === undefined ? [] : this.trail), { restore, opened: this.opened, linked }]
    this.opened = request.title || 'the shared scene'
  }
  private goBack = () => {
    // A step that cannot come back must not block the ones before it.
    const place = this.trail.findLastIndex(step => step.restore())
    if (place < 0) return
    // The address would still name what was left, for a reload to reopen.
    if (this.trail.slice(place).some(step => step.linked)) history.replaceState(null, '', location.pathname + location.search)
    this.opened = this.trail[place]!.opened
    this.trail = this.trail.slice(0, place)
  }

  protected override render() {
    return html`<dialog class="glass" aria-labelledby="sharing-title"
        @keydown=${(event: KeyboardEvent) => event.stopPropagation()}
        @close=${(event: Event) => {
          // The event can arrive after a link has opened the window again.
          if (event.target === this.dialog && !this.showing) this.panel.reset()
        }}>
        <header>
          <h2 id="sharing-title">${icon('share', 19)}${this.view === 'share' ? 'Share' : 'Open something shared'}</h2>
          ${action('close', 'Close sharing', () => this.dialog.close())}
        </header>
        <studio-tabs label="Sharing" .tabs=${views} .selected=${this.view}
          @change-view=${(event: CustomEvent<View>) => {
            this.view = event.detail
          }}>
          ${this.scene ? html`<share-panel ?hidden=${this.view !== 'share'} .visit=${this.visit} .scene=${this.scene} .tour=${this.tour}></share-panel>` : nothing}
          <open-panel ?hidden=${this.view !== 'open'} @open-shared=${this.apply} @keep-mine=${this.keepMine}></open-panel>
        </studio-tabs>
      </dialog>
      <go-back .opened=${this.opened} .further=${this.trail.length > 1} @go-back=${this.goBack}
        @stay-here=${() => {
          this.opened = undefined
          this.trail = []
        }}></go-back>`
  }
}
customElements.define('scene-sharing', SceneSharing)
