import { html } from 'lit'
import { concealed, onceShown } from './concealed'
import { emit } from './events'
import './mix-blend'
import './mix-fader'
import './mix-loop'
import { MixPart, refreshMix } from './mix-part'
import './mix-scene'
import './mix-transport'
import styles from './styles/mix-controls.css'
import layout from './styles/mix-layout.css'

/** What people call the controls here, for a search. */
const names = ['A/B fader', 'Scene crossfader', 'Scene A', 'Scene B', 'Sweep', 'Loop pattern', 'Loop range', 'Time per pass',
  'Loop delay', 'Fader glide', 'Morph style', 'Blend', 'Soft morph', 'Cascade morph', 'Match', 'Through water', 'Material zones',
  'Morph shape', 'Match controls', 'Swap scenes', 'Capture to A', 'Capture to B']
const words = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
/** The controls of an A/B mix that a search names, or all of them for “A/B”. */
export function findMixControls(query: string): readonly string[] {
  const asked = words(query)
  const joined = asked.join(' ')
  if (joined.length < 2) return []
  if (['ab', 'a b', 'a b mix', 'ab mix', 'mix'].includes(joined)) return names
  return names.filter((name) => {
    const own = words(name)
    return asked.every((word) => own.some((part) => part.startsWith(word)))
  })
}

/** The controls of the open A/B mix together, or a way to start one.
 *
 * @fires start-mix
 */
export class MixControls extends MixPart {
  static override styles = [...super.styles, layout, styles]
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
        <button class="start" @click=${() => emit(this, 'start-mix', null)}>Start A/B mix</button>
        <small>Once it is open, this folder has the two scenes, the A/B fader with Sweep, Loop and Swap, the loop pattern, range,
          time per pass and delay, and the blend with its glide, shape and Capture.</small>`
    return html`<section aria-label="A/B mix controls">
        <mix-scene side="A" .mix=${mix}></mix-scene>
        <mix-fader .mix=${mix}></mix-fader>
        <mix-scene side="B" .mix=${mix}></mix-scene>
        <footer><mix-transport .mix=${mix}></mix-transport></footer>
        <mix-loop .mix=${mix}></mix-loop>
      </section>
      <div><mix-blend .mix=${mix}></mix-blend></div>`
  }
}
customElements.define('mix-controls', MixControls)
