import { html, LitElement } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/face-glass'
import { oneWay, PressDrag, snap } from '@waterfallsim/studio/ui/press-drag'
import styles from './styles/bone-film.css'

const ahead = { turn: 0, top: 5 }
/** Pixels of a drag for one more pair of ribs. */
const perPair = 26

/** The bones of the face on film, clipped to a light box. A drag to the side
 * spreads the ribs, and a drag down adds pairs.
 *
 * It takes the pointer only. Give each setting its own slider for the keyboard.
 * @fires tune the settings that change */
export class BoneFilm extends LitElement {
  static override styles = styles
  static override properties = { settings: { attribute: false }, watchVideo: { attribute: false }, resting: { type: Boolean, reflect: true } }
  declare settings: Settings
  declare watchVideo?: VideoFeed | undefined
  /** Nothing can be pulled. */
  declare resting: boolean
  private readonly pull = new PressDrag()

  constructor() {
    super()
    this.resting = false
  }
  /** Lets go of a drag and puts nothing back. For a scene that is no longer the same. */
  drop() { this.pull.drop() }
  private set(key: 'maskRibs' | 'maskRibSpan', value: number) {
    const [, min, max, step] = controls[key], next = snap(value, min, max, step)
    if (next !== this.settings[key]) emit(this, 'tune', { [key]: next })
  }
  private readonly grab = (event: PointerEvent) => {
    if (this.resting) return
    const { maskRibs, maskRibSpan } = this.settings, box = this.getBoundingClientRect(), way = oneWay()
    const side = event.clientX < box.x + box.width / 2 ? -1 : 1
    let flat: boolean | undefined
    this.pull.start(event, {
      move: (across, down) => {
        const far = way(across, down)
        if (across || down) flat ??= Math.abs(across) >= Math.abs(down)
        if (!flat) this.set('maskRibs', maskRibs - far / perPair)
        else if (maskRibs) this.set('maskRibSpan', maskRibSpan + side * far * 1.6 / (box.width / 2))
      },
      undo: () => {
        this.set('maskRibs', maskRibs)
        this.set('maskRibSpan', maskRibSpan)
      },
    })
  }
  protected override render() {
    const { pull } = this
    return html`<div data-tip="Drag down for more ribs and to the side to spread them."
        @pointerdown=${this.grab} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}>
        <face-glass film .watchVideo=${this.watchVideo} .settings=${this.settings} .facing=${ahead} label="The bones on film"></face-glass>
        <b aria-hidden="true">R</b></div>`
  }
}
customElements.define('bone-film', BoneFilm)
