/** Studio adds its native strip effects to the standalone Web Audio rack. */
import type { Rack } from '@waterfallmusic/sdk/constellation/bank'
import { StripProcessors as RackProcessors } from '@waterfallmusic/sdk/constellation/strips'
import type { HostedInsert } from '@waterfallsim/studio/scene/effect-chains'
import { deviceKeys } from '@waterfallsim/studio/scene/insert-design'
import { createInsert } from '@waterfallsim/studio/scene/insert'
import type { InsertFrame } from '@waterfallsim/studio/scene/insert-path'
import { rackSeconds, roomWait } from '@waterfallsim/studio/scene/audio-timing'
import { avenueSeconds } from '@waterfallsim/studio/scene/avenue'
import { emptyCopies, musicProcessing, type Copies, type NativeCopy } from '@waterfallmusic/sdk/effect-copies'

export { InsertClock } from '@waterfallmusic/sdk/constellation/strips'

export class StripProcessors extends RackProcessors {
  private readonly paths = new WeakMap<BaseAudioContext, Map<string, ReturnType<typeof createInsert>>>()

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
    return ctx && this.paths.get(ctx)?.get(key)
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
      ...(effect === 'Reverb' || effect === 'MISTBANK' || effect === 'BLKH0LE'
        ? {
            roomWait: (audioTempo: number) =>
              roomWait(Object.assign(frameFor(copy), { audioTempo }), strip, keys),
          }
        : {}),
      create: (output, readKey, library) => {
        const ctx = output.context
        const input = ctx.createGain()
        const path = createInsert(strip, input, output, readKey, undefined, library, true, undefined, true)
        const paths = this.paths.get(ctx) ?? new Map()
        this.paths.set(ctx, paths)
        paths.set(key, path)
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
            if (paths.get(key) === path) paths.delete(key)
            path.close()
            input.disconnect()
          },
        }
      },
    }
  }
}
