import { sceneFlashes } from './flashes'
import { presets, presetView } from './settings'

/** Scenes picked at random, none of them twice within twenty. Nobody sees the
 * name first, so nothing could warn of flashes: scenes with any stay out. */
export class RandomScenes {
  private recent: readonly number[] = []
  private next: number | undefined
  constructor(private readonly random = Math.random) {}

  /** The one after a scene that came from here, which can load early. */
  after(onScreen: number) {
    return this.recent[0] === onScreen ? this.next : undefined
  }
  take(onScreen: number) {
    this.recent = [onScreen, ...this.recent]
    const index = this.next === undefined || this.recent.includes(this.next) ? this.pick() : this.next
    this.recent = [index, ...this.recent].slice(0, 20)
    this.next = this.pick()
    return index
  }
  private pick(): number {
    const index = Math.floor(this.random() * presets.length)
    return this.recent.includes(index) || sceneFlashes(presetView(index)) ? this.pick() : index
  }
}
