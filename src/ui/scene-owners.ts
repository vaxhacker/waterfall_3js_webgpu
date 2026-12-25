/**
 * Whose scenes are on screen: who made them, whether the person changed them,
 * and how they were when they loaded. The volume limit for what someone else
 * made is set and lifted here, and nowhere else.
 */
import type { Lab } from '../lab'
import { LoadedScenes, type SceneOwner } from './loaded-scenes'

export class SceneOwners {
  /** Stands for the scene while there is no A/B mix. The next scene gets another object. */
  single: SceneOwner = {}
  /** Rock was changed in it that a blend may still have to wait for. */
  newRock = false
  /** The scenes as they were when they loaded, for Reset. */
  readonly loaded: LoadedScenes

  /** `incoming` says whether something that someone else made plays, or is on its way. */
  constructor(
    private readonly lab: Lab,
    private readonly incoming: () => boolean,
  ) {
    this.loaded = new LoadedScenes(() => lab.hdrAvailable)
  }

  /** Stands for the scene being edited until another one loads. */
  get current(): SceneOwner {
    return this.lab.crossfader?.active ?? this.single
  }

  get onScreen(): SceneOwner[] {
    const mix = this.lab.crossfader
    return mix ? [mix.slot('A'), mix.slot('B')] : [this.single]
  }

  /** What Reset all compares with, for the scene and both sides of a mix. */
  get all(): SceneOwner[] {
    return this.lab.crossfader ? [this.single, ...this.onScreen] : [this.single]
  }

  /** Whether anything someone else made is on screen or on its way there. */
  get fromOthers() {
    return this.incoming() || this.onScreen.some(({ shared }) => shared)
  }

  /** Another scene takes the screen. Someone else made it if it is `shared`. */
  next(shared?: boolean) {
    this.single = { shared }
    this.newRock = false
    this.limitVolume()
  }

  /** Call it when a tour starts or ends and when another scene takes the screen. */
  limitVolume() {
    const { lab } = this
    if (this.fromOthers) lab.audio.ceiling = lab.ownLevel
    else lab.freeVolume()
  }
}
