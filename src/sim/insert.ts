import { atAudioTime } from './audio-timing'
import type { KeyReader } from './bus-glue'
import { effectOrder, type RackEffect } from './effect-chains'
import type { AreaResponse } from './environmental-acoustics'
import type { EQScope, EQSolo } from './equalizer'
import type { TrackId } from './insert-design'
import { insertPath, type InsertFrame, type InsertStage } from './insert-path'
import type { SpaceLibrary } from './reverb-insert'

type Order = readonly RackEffect[]
export const sameOrder = (a: Order, b: Order) =>
  a === b || (a.length === b.length && a.every((name, i) => name === b[i]))

// Rebind open analysers on a move, even if the editor skips frames while
// the replacement starts. A hidden EQ owns no live analysis nodes.
export function followEQ(
  sampleRate: number, select: () => EQScope | undefined, monitor: EQScope['monitor'],
): EQScope & { refresh(): void } {
  const readers = new Set<() => void>()
  return {
    sampleRate, monitor,
    refresh() {
      if (readers.size) for (const attach of readers) attach()
    },
    open(pre) {
      let owner: EQScope | undefined
      let reader: ReturnType<EQScope['open']> | undefined
      function attach() {
        const next = select()
        if (owner === next) return
        reader?.close()
        owner = next
        reader = next?.open(pre)
      }
      readers.add(attach)
      attach()
      return {
        read(bins, left, right) {
          return reader?.read(bins, left, right) ?? false
        },
        close() {
          readers.delete(attach)
          reader?.close()
          owner = undefined
          reader = undefined
        },
      }
    },
  }
}

type Path = ReturnType<typeof insertPath>
type Fade = { path: Path; start: number; end: number; cancel(): void }

// Allow a 10 ms Glue tap, ~9 ms Converter filter and the moving tape
// head to fill. Warmup exceeds the fade duration, so a previous ramp can
// finish before the next transfer starts. The two gains always sum to one.
const warmup = 0.038
const transfer = 0.016
export function createInsert(
  id: TrackId, source: AudioNode, destination: AudioNode, key?: KeyReader, parallelInput?: AudioNode,
  library?: SpaceLibrary,
) {
  const ctx = source.context
  const fading = new Set<Fade>()
  let active: Path | undefined
  let pending: Fade | undefined
  let solo: EQSolo | undefined
  let closed = false
  const scope = followEQ(ctx.sampleRate, () => active?.eq?.scope, (next) => {
    solo = next
    active?.eq?.scope.monitor(next)
  })
  function finish(fade: Fade, keep = false) {
    if (pending === fade) pending = undefined
    fading.delete(fade)
    fade.cancel()
    if (!keep) fade.path.close()
  }
  function change(order: Order, stagger: boolean) {
    // Coalesce edits to a path that has not played a single sample yet.
    // At most one pair can be audible, plus a single warming replacement.
    if (pending && ctx.currentTime < pending.start) {
      active?.close()
      active = pending.path
      active.level.cancelScheduledValues(pending.start)
      active.reverb?.feed.cancelScheduledValues(pending.start)
      active.hole?.feed.cancelScheduledValues(pending.start)
      finish(pending, true)
      if (sameOrder(active.order, order)) {
        active.eq?.scope.monitor(solo)
        scope.refresh()
        return active
      }
    }
    // Sharing both wet processors across reversed routes would close a
    // cycle during the crossfade. Keep the long tank, restart the short room.
    const reversed = active?.hole && active.reverb && order.includes('BLKH0LE') && order.includes('Reverb') &&
      (order.indexOf('BLKH0LE') < order.indexOf('Reverb')) !==
      (active.order.indexOf('BLKH0LE') < active.order.indexOf('Reverb'))
    const next = insertPath(id, order, source, destination, key, parallelInput, library,
      reversed ? undefined : active?.reverb, active?.hole)
    next.eq?.scope.monitor(solo)
    const now = ctx.currentTime
    if (!active || now === 0) {
      active?.close()
      next.level.value = 1
      if (next.reverb) next.reverb.feed.value = 1
      if (next.hole) next.hole.feed.value = 1
    } else {
      const start = now + warmup + (stagger ? transfer : 0)
      const end = start + transfer
      const crossfade = (from: AudioParam, to: AudioParam) => {
        from.setValueAtTime(1, start)
        from.linearRampToValueAtTime(0, end)
        to.setValueAtTime(0, start)
        to.linearRampToValueAtTime(1, end)
      }
      crossfade(active.level, next.level)
      if (active.reverb && next.reverb && !reversed) crossfade(active.reverb.feed, next.reverb.feed)
      if (active.hole && next.hole) crossfade(active.hole.feed, next.hole.feed)
      const fade: Fade = { path: active, start, end, cancel: atAudioTime(ctx, end, () => finish(fade)) }
      pending = fade
      fading.add(fade)
    }
    active = next
    scope.refresh()
    return next
  }
  function render(
    s: InsertFrame, order: Order, wait: number | undefined, open: boolean, parallel: boolean, stagger: boolean,
    area?: AreaResponse,
  ) {
    if (closed) return
    const path = active && sameOrder(active.order, order) ? active : change(order, stagger)
    if (fading.size) {
      for (const fade of fading) {
        if (ctx.currentTime >= fade.end) finish(fade)
        else if (wait !== undefined) fade.path.align(wait)
      }
    }
    path.update(s, wait, open, parallel, area)
  }
  function silence() {
    solo = undefined
    for (const fade of fading) finish(fade)
    active?.close()
    active = undefined
    scope.refresh()
  }
  return {
    scope, silence,
    // Resolve on every read so an edit follows the replacement graph.
    tap(stage: InsertStage, release: (node: AudioNode) => void) {
      return active?.tap(stage, release)
    },
    align(wait: number) {
      active?.align(wait)
      for (const fade of fading) fade.path.align(wait)
    },
    update(s: InsertFrame, wait?: number, open = true, parallel = false, area?: AreaResponse) {
      render(s, effectOrder(s, id), wait, open, parallel, false, area)
    },
    updateMaster(s: InsertFrame, order: Order, stagger = false, area?: AreaResponse) {
      render(s, order, undefined, true, false, stagger, area)
    },
    get hasEQ() { return !!active?.eq },
    get pendingGlue() { return active?.compressor?.ready },
    get processing() { return active?.processing() ?? false },
    get glue() { return active?.compressor?.meter },
    get tape() { return active?.deck?.meter },
    get tapeStage() { return active?.deck },
    get hole() { return active?.hole },
    get converter() { return active?.sampler?.meter },
    get seconds() { return (active?.compressor?.seconds ?? 0) + (active?.sampler?.seconds ?? 0) },
    get ready() {
      return Promise.all([active?.compressor?.ready, active?.deck?.ready, active?.sampler?.ready, active?.reverb?.ready, active?.hole?.ready])
    },
    pause() {
      active?.sampler?.unwatch()
      active?.reverb?.silence()
      active?.hole?.silence()
      for (const fade of fading) {
        fade.path.reverb?.silence()
        fade.path.hole?.silence()
      }
    },
    close() {
      closed = true
      silence()
    },
  }
}
