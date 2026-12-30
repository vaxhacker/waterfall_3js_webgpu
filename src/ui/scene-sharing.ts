import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import { readGistHash } from '@waterfallsim/studio/scene/gist'
import type { Tour } from '@waterfallsim/studio/scene/tours'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import '@waterfallsim/studio/ui/go-back'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/open-panel'
import type { OpenPanel, OpenRequest } from '@waterfallsim/studio/ui/open-panel'
import '@waterfallsim/studio/ui/share-panel'
import type { SharePanel } from '@waterfallsim/studio/ui/share-panel'
import { action } from '@waterfallsim/studio/ui/shared'
import '@waterfallsim/studio/ui/studio-tabs'
import type { StudioTab } from '@waterfallsim/studio/ui/studio-tabs'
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
  /** Whether the person changed or made what is on screen, and it is saved nowhere. */
  worked: () => boolean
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
  }
  declare host: SharingHost
  declare private view: View
  declare private scene: string
  declare private tour: Tour | undefined
  declare private opened: string | undefined
  /** Counts openings, so the window reads the saved tours afresh. */
  declare private visit: number
  /** What the person had before they opened something. */
  private mine: { restore: () => boolean; linked: boolean } | undefined

  constructor() {
    super()
    this.view = 'share'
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
  /** Opens something shared and keeps one step back to the person's own work. */
  open(request: OpenRequest, linked = location.hash.startsWith('#gist=')) {
    // Something opened earlier and left as it was is not their work.
    const { mine } = this, restore = mine && !this.host.worked() ? mine.restore : this.host.session()
    if ('scene' in request) this.host.openScene(request.scene)
    else this.host.openTour(request.tour)
    this.mine = { restore, linked: linked || !!mine?.linked }
    this.opened = request.title || 'the shared scene'
  }
  private settle = () => {
    this.mine = this.opened = undefined
  }
  private goBack = () => {
    const { mine } = this
    if (!mine?.restore()) return
    // The address would still name what was left, for a reload to reopen.
    if (mine.linked) history.replaceState(null, '', location.pathname + location.search)
    this.settle()
  }

  protected override render() {
    return html`<dialog class="glass" aria-labelledby="sharing-title"
        @keydown=${inputDispatcher.focused((event: KeyboardEvent) => event.stopPropagation())}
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
          <open-panel ?hidden=${this.view !== 'open'} @open-shared=${this.apply} @keep-mine=${this.keepMine}
            @library-saved=${() => this.renderRoot.querySelector<SharePanel>('share-panel')?.refreshLibrary()}></open-panel>
        </studio-tabs>
      </dialog>
      <go-back .opened=${this.opened} @go-back=${this.goBack} @stay-here=${this.settle}></go-back>`
  }
}
customElements.define('scene-sharing', SceneSharing)
