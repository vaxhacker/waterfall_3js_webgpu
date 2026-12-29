import { sceneFlashes } from '@waterfallsim/studio/scene/flashes'
import { presets, presetView } from '@waterfallsim/studio/scene/settings'

/** Scenes picked at random, none of them twice within twenty. Nobody sees the
 * name first, so nothing could warn of flashes: scenes with any stay out. */
export class RandomScenes {
  private recent: readonly number[] = []
  private next: number | undefined

  /** The one after a scene that came from here, which can load early. */
  after(onScreen: number) {
    return this.recent[0] === onScreen ? this.next : undefined
  }
  take(onScreen: number) {
    // The one on screen is mostly the last one from here.
    const before = [...new Set([onScreen, ...this.recent])]
    this.recent = before
    const index = this.next === undefined || before.includes(this.next) ? this.pick() : this.next
    this.recent = [index, ...before].slice(0, 20)
    this.next = this.pick()
    return index
  }
  private pick(): number {
    const index = Math.floor(Math.random() * presets.length)
    return this.recent.includes(index) || sceneFlashes(presetView(index)) ? this.pick() : index
  }
}
