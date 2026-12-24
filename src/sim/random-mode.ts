import { sceneFlashes } from './flashes'
import { randomTour } from './next-tour'
import { presets, presetView } from './settings'
import { cue, withEnding, type Tour } from './tours'

export const randomKinds = ['Scenes', 'Tours', 'Both'] as const
export type RandomKind = (typeof randomKinds)[number]
/** How long to stay with a scene, in seconds. */
export const randomHolds = [15, 30, 60, 120, 300, 600] as const
export interface RandomChoices {
  readonly kind: RandomKind
  readonly hold: number
}

/** The choices from a stored text. Anything unknown gives way to the usual ones. */
export function readRandomChoices(text: string | null): RandomChoices {
  let saved: Partial<RandomChoices> | null = null
  try {
    saved = JSON.parse(text ?? 'null')
  } catch {
    /* Not ours. */
  }
  return {
    kind: randomKinds.find((kind) => kind === saved?.kind) ?? 'Both',
    hold: randomHolds.find((hold) => hold === saved?.hold) ?? 60,
  }
}

/** What comes on next. A scene is a tour of one stop here, so it can wait for
 * the tour on screen to end just as another tour does. */
export interface RandomStop {
  readonly tour: Tour
  readonly scene?: number
}

/** This many of the last scenes and tours stay out. */
export const memory = 20
/** Scenes from the end of one tour to the next, when both play. */
export const between = 3

/** A scene from the library picked at random. Nobody sees its name first, so
 * nothing could warn of flashes: scenes with any stay out. */
export function randomPreset(except: readonly number[], random = Math.random): number {
  const choices = presets.flatMap((_, index) => (except.includes(index) ? [] : [index]))
  const index = choices[Math.floor(random() * choices.length)]!
  return sceneFlashes(presetView(index)) ? randomPreset([...except, index], random) : index
}

/** Picks scenes and tours, and remembers what was on. */
export class RandomPicks {
  /** The last ones, newest first. */
  scenes: readonly number[] = []
  tours: readonly string[] = []
  /** What the Random button opens next, once someone reaches for it. */
  ready: RandomStop | undefined
  constructor(private readonly random = Math.random) {}

  saw({ tour, scene }: RandomStop) {
    if (scene === undefined) this.tours = [tour.name, ...this.tours].slice(0, memory)
    else this.sawScene(scene)
  }
  sawScene(index: number) {
    this.scenes = [index, ...this.scenes.filter((other) => other !== index)].slice(0, memory)
  }
  scene(): RandomStop {
    const scene = randomPreset(this.scenes, this.random), { name } = presets[scene]!
    return { scene, tour: { name, loop: false, cues: [cue(name)] } }
  }
  /** What comes after it is random too. */
  tour(): RandomStop {
    return { tour: withEnding(randomTour(this.tours, this.random), 'Random') }
  }
  /** What the Random button opens now, from the scene on screen. */
  take(current: number) {
    this.sawScene(current)
    const { ready } = this
    const stop = ready && ready.scene !== current ? ready : this.scene()
    this.saw(stop)
    this.ready = this.scene()
    return stop
  }
}

/** Shows one scene or tour after another. It knows what comes next and how
 * long the scene on screen has left. A tour has its own clock. */
export class RandomMode {
  next: RandomStop
  private held = 0
  /** The first tour comes after one scene. */
  private scenes = between - 1

  /** After a tour that someone chose, or from the scene on screen. */
  constructor(private readonly picks: RandomPicks, private choices: RandomChoices, after?: Tour) {
    if (after) {
      picks.saw({ tour: after })
      this.scenes = 0
    }
    this.next = this.pick()
  }
  get remaining() {
    return Math.max(0, this.choices.hold - this.held)
  }
  /** Stay with the scene on screen. True once its time is up. */
  stay(seconds: number) {
    this.held += seconds
    return this.held >= this.choices.hold
  }
  /** What was next goes on screen, and something else comes after it. */
  advance() {
    const { next } = this
    this.picks.saw(next)
    this.scenes = next.scene === undefined ? 0 : this.scenes + 1
    this.held = 0
    this.next = this.pick()
    return next
  }
  choose(choices: RandomChoices) {
    const { kind } = this.choices
    this.choices = choices
    if (kind !== choices.kind) this.next = this.pick()
  }
  private pick() {
    const { kind } = this.choices
    return kind === 'Tours' || (kind === 'Both' && this.scenes >= between) ? this.picks.tour() : this.picks.scene()
  }
}
