import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { Intro } from '@waterfallsim/studio/scene/tour-intro'
import { TitleFrames, type TourTitles } from '@waterfallsim/studio/ui/titles/tour-titles'

/** Keep the click of a press that has done its work from what lies there now. */
function swallowClick() {
  const done = new AbortController(), { signal } = done
  window.addEventListener('click', event => {
    event.preventDefault()
    event.stopPropagation()
    done.abort()
  }, { capture: true, signal })
  // A press that turned into a drag has no click, so do not wait past the next one.
  window.addEventListener('pointerdown', () => done.abort(), { capture: true, signal })
  inputDispatcher.register('observe', () => done.abort(), signal)
}

/** Plays a title while the windows stand aside, so that it is seen over the
 * scene. They come back when it has gone or another one takes its place, and
 * at once on a press or Escape. The app hides its windows while this is `on`. */
export class TitlePreview implements ReactiveController {
  private shown: { readonly intro: Intro; readonly back: () => void } | undefined
  private presses = new AbortController()
  private readonly frames = new TitleFrames(() => {
    if (this.shown && this.titles.picture?.intro !== this.shown.intro) this.end()
    return true
  })

  constructor(private readonly host: ReactiveControllerHost, private readonly titles: TourTitles, private readonly scene: () => HTMLElement) {
    host.addController(this)
  }
  get on() {
    return !!this.shown
  }
  /** `back` should focus the control that asked for this. */
  show(intro: Intro, back: () => void) {
    this.end()
    this.titles.show(intro)
    this.shown = { intro, back }
    this.presses = new AbortController()
    const quiet = { capture: true, signal: this.presses.signal }
    window.addEventListener('pointerdown', this.press, quiet)
    inputDispatcher.register('preview', this.key, quiet.signal)
    this.frames.follow(this.titles)
    this.host.requestUpdate()
  }
  hostDisconnected() {
    this.end()
  }
  private end() {
    const { shown } = this
    if (!shown) return
    this.shown = undefined
    this.presses.abort()
    this.frames.follow(undefined)
    this.host.requestUpdate()
    void this.host.updateComplete.then(() => {
      // The hidden window lost the focus. Leave it where someone moved it since.
      if (!document.activeElement || document.activeElement === document.body) shown.back()
    })
  }
  private readonly press = (event: PointerEvent) => {
    this.end()
    this.titles.dismiss()
    if (event.composedPath()[0] !== this.scene()) return
    // On the scene that is all it does. It pours no water, and takes no focus.
    event.preventDefault()
    event.stopPropagation()
    swallowClick()
  }
  private readonly key = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    this.end()
    this.titles.dismiss()
  }
}
