import { html, type PropertyDeclarations } from 'lit'
import { concealed, onceShown } from './concealed'
import { emit } from './events'
import type { MixBlend } from './mix-blend'
import './mix-blend'
import './mix-fader'
import './mix-loop'
import { MixPart, refreshMix } from './mix-part'
import './mix-scene'
import './mix-transport'
import './mix-tools'
import styles from './styles/mix-controls.css'
import layout from './styles/mix-layout.css'

const names = /^(a ?b( mix)?|mix|crossfader|sweep|loop|morpheus|toaster|video toaster)$/
/** Whether a search asks for the A/B mix. */
export const namesMix = (query: string) => names.test(query.toLowerCase().replace(/[^a-z]+/g, ' ').trim())

/** The controls of the open A/B mix together, or a way to start one.
 *
 * @fires start-mix
 */
export class MixControls extends MixPart {
  static override properties: PropertyDeclarations = { ready: { type: Boolean } }
  static override styles = [...super.styles, layout, styles]
  /** The scene is on screen, so a mix can start. */
  declare ready: boolean
  private near = true
  private wake: MutationObserver | undefined
  private readonly watch = new IntersectionObserver((entries) => {
    const near = !!entries.at(-1)?.isIntersecting
    if (near === this.near) return
    this.near = near
    if (near) refreshMix()
  })

  override connectedCallback() {
    this.near = true
    super.connectedCallback()
    this.watch.observe(this)
  }
  override disconnectedCallback() {
    this.watch.disconnect()
    this.wake?.disconnect()
    this.wake = undefined
    super.disconnectedCallback()
  }
  /** The window that holds this, however deep. */
  private get frame() {
    let at: Element | null = this
    while (at) {
      const frame: HTMLElement | null = at.closest<HTMLElement>('studio-window')
      if (frame) return frame
      const root: Node = at.getRootNode()
      at = root instanceof ShadowRoot ? root.host : null
    }
    return undefined
  }
  /** Scrolled away, or in a window that is folded or covered. */
  override get resting() {
    if (!this.near) return true
    const { frame } = this
    if (!frame || !concealed(frame)) return false
    this.wake ??= onceShown(frame, () => {
      this.wake = undefined
      refreshMix()
    })
    return true
  }
  /** The parts look after themselves. */
  protected reads() {
    return []
  }

  protected override render() {
    const { mix } = this
    if (!mix)
      return html`<p>No A/B mix is open.</p>
        <button class="start" ?disabled=${!this.ready} @click=${() => emit(this, 'start-mix', null)}>Start A/B mix</button>`
    return html`<section aria-label="A/B mix controls">
        <mix-scene side="A" .mix=${mix}></mix-scene>
        <mix-fader .mix=${mix}></mix-fader>
        <mix-scene side="B" .mix=${mix}></mix-scene>
        <footer><mix-transport .mix=${mix}></mix-transport>
          <mix-tools settings .mix=${mix}
            @choose-morph=${() => this.renderRoot.querySelector<MixBlend>('mix-blend')?.focusEditor()}
            @choose-video=${() => emit(this, 'show-toaster', false)}></mix-tools>
        </footer>
        <mix-loop .mix=${mix}></mix-loop>
      </section>
      <div><mix-blend .mix=${mix}></mix-blend></div>`
  }
}
customElements.define('mix-controls', MixControls)
