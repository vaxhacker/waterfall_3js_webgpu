/** Studio adds its native strip effects to the standalone Web Audio rack. */
import type { Rack } from '@waterfallmusic/sdk/constellation/bank'
import { StripProcessors as RackProcessors } from '@waterfallmusic/sdk/constellation/strips'
import { effectOrder, type HostedChains, type HostedInsert } from '@waterfallsim/studio/scene/effect-chains'
import {
  bindingDefault,
  channelIds,
  deviceKeys,
  type LocalKey,
  type TrackId,
} from '@waterfallsim/studio/scene/insert-design'
import { createInsert } from '@waterfallsim/studio/scene/insert'
import type { InsertFrame } from '@waterfallsim/studio/scene/insert-path'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { rackSeconds, roomWait, type TimingState } from '@waterfallsim/studio/scene/audio-timing'
import { avenueSeconds } from '@waterfallsim/studio/scene/avenue'
import { emptyCopies, musicProcessing, type Copies, type NativeCopy } from '@waterfallmusic/sdk/effect-copies'

export { InsertClock } from '@waterfallmusic/sdk/constellation/strips'

/** Seconds between the heads of a SPACEDUB, beyond the longest echo of other effects. The
 * ME-201 can add a third head three beats away at 40 BPM (4.5 s). Bound all head
 * selections, including independent physical heads (up to 4.4 s). */
function tapeWait(s: TimingState, id: TrackId) {
  const key = deviceKeys(id)
  const read = (field: LocalKey) => s[key[field]] ?? bindingDefault(key[field])
  const tape =
    effectOrder(s, id).includes('SPACEDUB') &&
    Math.round(read('audioDubModel')) === 2 &&
    Math.round(read('audioEchoMachine')) !== 7 &&
    read('audioDubBypass') < 0.5 &&
    read('audioDubMix') > 0
  return tape ? 4.5 : 0
}

/** The longest delay on the desk, in seconds, next to the pre-delay of its rooms. */
export const longestEcho = 6
/** How long a tail can be silent and still go on. A sound can pass a strip, a
 * group and a return before Master. Their rooms and tape heads add in series.
 * Include the rack and copies via roomWait, exactly once per stage. */
export function longestGap(
  settings: Settings & { hostedChains?: HostedChains },
  hosted = settings.hostedChains,
) {
  const frame = hosted && hosted !== settings.hostedChains ? { ...settings, hostedChains: hosted } : settings
  const wait = (id: TrackId) => roomWait(frame, id) + tapeWait(frame, id)
  const waits = channelIds.map(wait).sort((a, b) => b - a)
  return waits.slice(0, 3).reduce((sum, seconds) => sum + seconds, longestEcho + wait('Master'))
}

type InsertPath = ReturnType<typeof createInsert>

export class StripProcessors extends RackProcessors {
  private readonly paths = new WeakMap<BaseAudioContext, Map<string, InsertPath[]>>()

  constructor(
    read: () => Rack,
    monitor?: () => { root: number; tempo: number },
    song?: () => object,
    private readonly copies: () => Copies = () => emptyCopies,
  ) {
    super(read, monitor, song)
    this.extra = { read: copies, native: (key, copy) => this.native(key, copy) }
  }

  path(ctx: BaseAudioContext | undefined, key: string) {
    return ctx && this.paths.get(ctx)?.get(key)?.at(-1)
  }

  /** Reuse the Studio processor without applying the channel's analog tone or
   * its alignment delay twice. Only the outer chain owns compensation. */
  private native(key: string, copy: NativeCopy): HostedInsert {
    const { strip, effect, index } = copy
    const order = effect === 'Avenue' ? [] : [effect]
    const keys = deviceKeys(strip)
    const frameFor = (slot: NativeCopy): InsertFrame => {
      const frame: InsertFrame = { ...musicProcessing, effectChains: { [strip]: order } }
      Object.assign(frame, slot.patch)
      return frame
    }
    const initial = frameFor(copy)
    const frames = (rate: number, worklets: boolean) =>
      Math.round(
        rate *
          (effect === 'Avenue' && worklets
            ? avenueSeconds(initial.avenue?.[strip]?.patch, rate)
            : rackSeconds(initial, keys, order, rate, worklets)),
      )
    return {
      key,
      model: effect,
      index,
      frames,
      ...(effect === 'EQ' ? { equalizer: initial } : {}),
      roomWait: audioTempo => {
        const frame = Object.assign(frameFor(copy), { audioTempo })
        return roomWait(frame, strip, keys) + tapeWait(frame, strip)
      },
      create: (output, readKey, library) => {
        const ctx = output.context
        const input = ctx.createGain()
        const path = createInsert(strip, input, output, readKey, undefined, library, true, undefined, key)
        const paths = this.paths.get(ctx) ?? new Map<string, InsertPath[]>()
        this.paths.set(ctx, paths)
        // A warming rack and a separate solo send can each mount the same copy.
        // If the newer rack closes first, its predecessor still owns live meters.
        const mounted = paths.get(key) ?? []
        mounted.push(path)
        paths.set(key, mounted)
        const wait = frames(ctx.sampleRate, !!ctx.audioWorklet) / ctx.sampleRate
        let ready: Promise<void> | undefined
        let state = frameFor(copy)
        let wasOpen = false
        let last = copy
        return {
          input,
          get processing() {
            return path.processing
          },
          get ready() {
            return ready
          },
          get lost() {
            return path.lost
          },
          get missing() {
            return path.missing
          },
          update: (open, frame, area, loudness) => {
            const now = this.copies()[key]
            const changed = !ready || now !== last || open !== wasOpen
            wasOpen = open
            if (now && 'effect' in now && now !== last && now.effect === effect) {
              last = now
              state = frameFor(now)
            }
            state.audioTempo = frame?.audioTempo ?? this.monitor?.().tempo ?? 96
            state.audioLevel = frame?.audioLevel ?? 55
            if (strip === 'Master' && open) path.updateMaster(state, order, false, area, loudness)
            else path.update(state, wait, open, false, area)
            if (changed) ready = path.ready.then(() => {})
          },
          silence: () => path.pause(),
          close() {
            const at = mounted.indexOf(path)
            if (at < 0) return
            mounted.splice(at, 1)
            if (!mounted.length) paths.delete(key)
            path.close()
            input.disconnect()
          },
        }
      },
    }
  }
}
