import { preset, type Settings } from '@waterfallsim/studio/scene/settings'

/** Stands for a scene on screen: an A/B side, or the token launch.ts replaces
 * when it loads another one. */
export interface SceneOwner {
  /** Someone else made it. */
  shared?: boolean | undefined
  /** The person has changed it since it was opened, or blended it from two. */
  edited?: boolean | undefined
  /** The person chose how the camera moves here. */
  steered?: boolean | undefined
  /** The same for every owner this scene has had since it loaded. */
  token?: object | undefined
}
export const sceneToken = (owner: SceneOwner) => owner.token ??= {}

/** Remembers each open scene as it was when it loaded, so an editor can say
 * what changed since. */
export class LoadedScenes {
  private readonly scenes = new WeakMap<object, Settings>()

  /** The loaded values. The first look at a new owner records them. */
  of(owner: object, now: Settings) {
    let loaded = this.scenes.get(owner)
    // A display that cannot show HDR switches it off by itself. That is not
    // an edit, and there would be no way back to it here.
    if (!loaded || (loaded.hdr && !now.hdr && !this.hdr())) {
      loaded = loaded ? { ...loaded, hdr: false } : { ...now }
      this.scenes.set(owner, loaded)
    }
    return loaded
  }
  /** The loaded values if they are known. Asking does not record them, so a
   * load that takes several steps can finish first. */
  known(owner: object) {
    return this.scenes.get(owner)
  }
  set(owner: object, settings: Settings) {
    this.scenes.set(owner, { ...settings })
  }
  /** Whoever goes on from here says how the scene was. */
  forget(owner: object) {
    this.scenes.delete(owner)
  }
  /** A session snapshot stores the edited scene. Fall back to its own
   * preset only when its original comparison point is gone. */
  usePresetIfMissing(owner: object, index: number, settings: Settings) {
    if (!this.scenes.has(owner)) this.scenes.set(owner, preset(index, settings))
  }
  /** The loaded values of several owners, for owners that take their place. */
  saved(owners: readonly object[]) {
    return owners.map(owner => this.scenes.get(owner))
  }
  restore(owners: readonly object[], saved: readonly (Settings | undefined)[] = []) {
    owners.forEach((owner, i) => {
      const loaded = saved[i]
      if (loaded) this.scenes.set(owner, loaded)
    })
  }
  /** The same scene goes on under another owner. */
  carry(from: SceneOwner, to: SceneOwner) {
    to.shared = from.shared
    to.edited = from.edited
    to.steered = from.steered
    to.token = sceneToken(from)
    const loaded = this.scenes.get(from)
    if (loaded) this.scenes.set(to, loaded)
  }
  constructor(private readonly hdr: () => boolean) {}
}
