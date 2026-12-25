/**
 * A part's place on its deck. A fault stays in its seat, and the others play on.
 * A guest is built when its level first rises, and goes when it has been quiet
 * for long enough. The voice rack and the ensemble are made of seats.
 */
import type { AudioDesign } from './audio-design'
import type { SoundScene } from './soundscape'
import type { SceneSound, SoundPart } from './voice'
import type { voiceGuard } from './voice-guard'

/** A part that comes when it is heard. */
export interface Guest {
  /** It is heard while one of these is above zero. */
  readonly levels: readonly (keyof AudioDesign)[]
  build(settings: SoundScene): SoundPart
  /** Asked in every frame without a level. Both count in seconds: `faded` since
   * the first frame that told it so, `unheard` since the last frame with one.
   * Without this it stays until the deck closes. */
  leaves?(faded: number, unheard: number): boolean
  /** Comes after each update, also while there is no part. */
  follow?: ((settings: SoundScene, part: SoundPart | undefined) => void) | undefined
}

export type Seat = ReturnType<ReturnType<typeof seating>>

/** Makes seats that share a guard. `id` is the name that the event log gives a part. */
export function seating(ctx: BaseAudioContext, guard: ReturnType<typeof voiceGuard>) {
  return (id: string, owner: SoundPart | Guest) => {
    const fader = id + ' fader'
    const guest = 'build' in owner ? owner : undefined
    let part = 'build' in owner ? undefined : owner

    let heardAt = 0 // the last frame with a level
    let quietSince = Infinity // the first frame without one

    function close() {
      const last = part
      part = undefined
      if (last) guard.end(id, () => last.close?.())
    }

    function isHeard(s: SoundScene, { levels }: Guest) {
      for (const level of levels) if (s[level] > 0) return true
      return false
    }

    function comeOrGo(guest: Guest, s: SoundScene) {
      const heard = isHeard(s, guest)
      if (!heard && !part) return // most seats, in most frames
      const now = ctx.currentTime
      if (heard) {
        heardAt = now
        quietSince = Infinity
        part ??= guard.build(id, () => guest.build(s))
        return
      }
      if (!guest.leaves) return
      // A busy frame can itself take half a second. Count from the frame in
      // which the part gets its first fade.
      quietSince = Math.min(quietSince, now)
      if (guest.leaves(now - quietSince, now - heardAt)) close()
    }

    return {
      update(s: SoundScene, sceneTime: number, scene: SceneSound) {
        if (guest) comeOrGo(guest, s)
        if (!part && !guest?.follow) return
        // guard.run, written out: a function per part in every frame costs about 3 µs
        if (!guard.out(id)) {
          try {
            part?.update?.(s, sceneTime, scene)
            guest?.follow?.(s, part)
          } catch (error) {
            guard.note(id, error)
          }
        }
        if (part?.fader && !guard.out(fader)) {
          try {
            part.fader(s, scene)
          } catch (error) {
            guard.note(fader, error)
          }
        }
      },
      pulse(s: AudioDesign, step: number, when: number, duration: number) {
        if (part) guard.run(id, () => part?.pulse?.(s, step, when, duration))
      },
      schedule(s: AudioDesign, now: number, horizon: number) {
        if (part) guard.run(id, () => part?.schedule?.(s, now, horizon))
      },
      play(note: number, velocity: number) {
        guard.run(id, () => part?.play?.(note, velocity))
      },
      begin: () => !!guard.run(id, () => part?.begin?.()),
      read: () => guard.read(id, () => part?.read?.()),
      silence() {
        guard.end(id, () => part?.silence?.())
      },
      close,
      /** There now. A guest that is away has nothing to play or to close. */
      get taken() {
        return !!part
      },
      get ready() {
        return part?.ready
      },
      get echo() {
        return part?.echo
      },
    }
  }
}
