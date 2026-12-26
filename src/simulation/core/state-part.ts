/**
 * What every piece of a running scene can do: start anew, go on as a copy for
 * a photo, and go into a file and back. `Simulation` in dynamics.ts lists the
 * pieces and loops over them. "Simulation state" in docs/architecture says how
 * to add one.
 */
import type { Settings } from '../settings/settings'

/** A piece of a scene that changes while the scene runs. */
export interface StatePart {
  /** Back to how a new scene starts. */
  clear(): void
  /** Go on exactly like another one, and share nothing with it that changes. */
  copy(from: this): void
}

/** A piece that a file keeps as well. */
export interface SavedPart<Saved = unknown> extends StatePart {
  /** Whether these settings use it. Otherwise a file does not keep it, and
   * what a file holds of it is dropped. Leave this out if they always do. */
  inUse?(s: Settings): boolean
  /** What goes into the JSON of a file, at this time of the scene. Whatever
   * the scene can reach has to pass `read` again. Undefined writes nothing. */
  snapshot(s: Settings, time: number): unknown
  /** Check what a file holds, and change nothing yet. Throws if it is wrong.
   * An old file may not know this part at all. */
  read(value: unknown, s: Settings): Saved | undefined
  /** Go on from what `read` let through, in a scene with these settings. Without
   * anything saved, start anew. */
  restore(saved?: Saved, s?: Settings): void
}

/** Parts under the names that callers know them by. The two only name the
 * types: the list keeps its names, and nobody needs to know which part is which. */
export const stateParts = <Name extends string>(parts: Record<Name, StatePart>) => parts
export const savedParts = <Name extends string>(parts: Record<Name, SavedPart>) => parts
