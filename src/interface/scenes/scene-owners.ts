/**
 * Whose scenes are on screen: who made them, whether the person changed them,
 * and how they were when they loaded. The volume limit for what someone else
 * made is set and lifted here, and nowhere else.
 */
import type { Lab } from '../../lab'
import { forgetArrivals } from '../../simulation/sound/mixer/arrival'
import type { Settings } from '../../simulation/settings/settings'
import { LoadedScenes, type SceneOwner } from './loaded-scenes'

export class SceneOwners {
  /** Stands for the scene while there is no A/B mix. The next scene gets another object. */
  single: SceneOwner = {}
  /** Stands for what was opened last: one scene, or a tour with all its stops.
   * It stays through edits, an A/B mix and the end of a tour, until something
   * else is opened. Then a new one takes its place, and an old one never returns. */
  opened: object = {}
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

  /** The scene, or both sides of a mix, as edited now. */
  get edited(): [owner: SceneOwner, now: Settings][] {
    const { crossfader: mix, settings } = this.lab
    if (!mix) return [[this.single, settings]]
    return [mix.slot('A'), mix.slot('B')].map((slot) => [slot, slot.settings])
  }

  /** What Reset all compares with, for the scene and both sides of a mix. */
  get all(): SceneOwner[] {
    return this.lab.crossfader ? [this.single, ...this.onScreen] : [this.single]
  }

  /** Whether anything someone else made is on screen or on its way there. */
  get fromOthers() {
    return this.incoming() || this.onScreen.some(({ shared }) => shared)
  }

  /** Something else is opened now. */
  open() {
    this.opened = {}
  }

  /** Another scene takes the screen. Someone else made it if it is `shared`. */
  next(shared?: boolean) {
    this.single = { shared }
    this.newRock = false
    forgetArrivals()
    this.limitVolume()
  }

  /** Call it when a tour starts or ends and when another scene takes the screen. */
  limitVolume() {
    const { lab } = this
    if (this.fromOthers) lab.audio.ceiling = lab.ownLevel
    else lab.freeVolume()
  }
}
