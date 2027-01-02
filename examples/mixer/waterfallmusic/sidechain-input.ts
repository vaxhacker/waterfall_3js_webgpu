/**
 * The line from one audio strip to an effect on another one that listens to it, such as a
 * bass that ducks under the kick.
 *
 * It leaves the strip where its instruments and the strips of its group come in, before the
 * effects, the fader and the mute. So a muted or quiet kick still works the compressor. The
 * line only listens. Nothing of it is ever heard, and the strip plays on as before.
 */
import { delayBank } from '@waterfallsim/studio/scene/audio-timing'
import type { ChannelId, TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { Bus } from '@waterfallsim/studio/scene/strip-catalog'
import type { SidechainPatch } from '@waterfallmusic/sdk/constellation/strips'

/** What the line asks of a song. It hears of its edits as 'change' events. */
interface Routes extends EventTarget {
  reaches(from: ChannelId, to: ChannelId): boolean
}

/** Whether a strip already plays into the one it would listen to. Web Audio keeps such a
 * circle silent, and the effect would work itself. */
export const keyLoops = (routes: Routes, listener: TrackId | undefined, from: Bus) =>
  !!listener && listener !== 'Master' && listener !== from && routes.reaches(listener, from)

/** Seconds between two looks at the delay while the song is edited. A drag on a fader sends
 * an edit with every move, and working out the delay reads the whole mixer. */
const pause = 0.25

/** `input` finds where the instruments of a strip come in, in the mixer that plays now. */
export function sidechainInput(routes: Routes, input: (bus: Bus) => AudioNode | undefined): SidechainPatch {
  return (from, to, listener, late) => {
    const { context } = to
    let source: AudioNode | undefined
    let line: ReturnType<typeof delayBank> | undefined
    let looped = keyLoops(routes, listener(), from)
    let edited = false
    let measured = 0
    function unplug() {
      line?.close()
      line = source = undefined
    }
    function follow() {
      const next = looped ? undefined : input(from)
      // The mixer builds new strips when a scene fades into another one.
      if (next !== source || (next && next.context !== context)) {
        unplug()
        if (next?.context !== context) return
        source = next
        line = delayBank(next)
        line.output.connect(to)
        line.move(late(), undefined, true)
      } else if (line && edited && context.currentTime >= measured + pause) line.move(late())
      else return
      edited = false
      measured = context.currentTime
    }
    function changed() {
      edited = true
      const loops = keyLoops(routes, listener(), from)
      if (loops === looped) return
      looped = loops
      // A circle must be open before the next block of sound.
      follow()
    }
    routes.addEventListener('change', changed)
    return {
      follow,
      close() {
        routes.removeEventListener('change', changed)
        unplug()
      },
    }
  }
}
