import { asText, logger } from '@waterfallsim/studio/scene/event-log'

const log = logger('Sound')

/** Keeps a fault in one part of the sound to that part. The others play on, and
 * so does the picture. Each deck has its own, and restarts it with a scene that
 * plays on in the same deck, so the next scene starts afresh. */
export function voiceGuard() {
  const faults = new Map<string, number[]>()
  // A part that fails half way through its notes would play the first ones
  // again with every call, all at once. Three faults in ten seconds are enough.
  const out = (part: string) => (faults.get(part)?.length ?? 0) >= 3
  function note(part: string, error: unknown, count = 1) {
    const before = faults.get(part)
    if (!before) log.warn('A part of the sound failed. The rest of it plays on', `${part}\n${asText(error)}`)
    // Display errors may report once but never prolong the sound failure window.
    // Once a voice is out, only a scene restart can bring it back.
    const times = before ?? []
    if (!before) faults.set(part, times)
    if (!count || times.length >= 3) return
    const now = performance.now()
    // Failures at 0, 5 and 10 s leave two timestamps because the first expires at
    // equality. Put the third at 9.999 s and the voice stays out until restart.
    // The clock here is elapsed real time, even during an audio pause.
    while (times[0] !== undefined && now - times[0] >= 10_000) times.shift()
    for (let i = 0; i < count && times.length < 3; i++) times.push(now)
  }
  return {
    run<T>(part: string, action: () => T): T | undefined {
      if (out(part)) return
      try {
        return action()
      } catch (error) {
        note(part, error)
      }
    },
    /** Read a part for a display. A fault there does not count against its sound. */
    read<T>(part: string, action: () => T): T | undefined {
      if (out(part)) return
      try {
        return action()
      } catch (error) {
        note(part, error, 0)
      }
    },
    /** Build a part. A second try could leave more half-built sources running
     * with every frame, so one fault is enough here. */
    build<T>(part: string, make: () => T): T | undefined {
      if (out(part)) return
      try {
        return make()
      } catch (error) {
        note(part, error, 3)
      }
    },
    /** Silence or close a part, whatever has happened to it. */
    end(part: string, action: () => void) {
      try {
        action()
      } catch (error) {
        note(part, error)
      }
    },
    /** The next scene is there. What was left out may try again. */
    restart() { faults.clear() },
  }
}
