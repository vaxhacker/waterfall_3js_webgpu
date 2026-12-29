import type { Settings } from '@waterfallsim/studio/scene/settings'

/** The look someone applied last. A window goes on naming it while they change
 * it by hand, until nothing of it is left or another scene opens. */
export class LastLook {
  name: string | undefined
  /** The values it brought to the scene. */
  private brought: Partial<Settings> = {}

  /** `loaded` is the scene as it opened. Looks share many plain values with
   * it, and those say nothing about where a setting came from. */
  apply(name: string, look: Partial<Settings>, now: Settings, loaded = now) {
    const differs = (from: Settings) => ([key, value]: [string, unknown]) => from[key as keyof Settings] !== value
    const own = Object.entries(look).filter(differs(loaded))
    // In a scene that opened with this very look it brings what had been moved since.
    const fresh = (own.length ? own : Object.entries(look)).filter(differs(now))
    // The same look once more still has what it brought the first time.
    this.brought = { ...(name === this.name && this.brought), ...Object.fromEntries(fresh.length ? fresh : own) }
    this.name = name
  }
  /** The settings are new, or belong to another scene. */
  follow(now: Settings, otherScene: boolean) {
    const brought = Object.entries(this.brought)
    const gone = brought.length > 0 && brought.every(([key, value]) => now[key as keyof Settings] !== value)
    if (!otherScene && !gone) return
    this.name = undefined
    this.brought = {}
  }
}
