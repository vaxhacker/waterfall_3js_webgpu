import { avenueSeconds } from '@waterfallsim/studio/scene/avenue'
import { avenueInsert } from '@waterfallsim/studio/scene/avenue-insert'
import { eqProbe, hostEnabled } from '@waterfallsim/studio/scene/processor-routing'
import { analogKeys } from '@waterfallsim/studio/scene/analog-design'
import { glideLead } from '@waterfallsim/sdk/audio/nodes'
import { alignmentFade, alignmentFill, atAudioTime, eqSeconds, lightSeconds, lightWaits, rackSeconds, workletSeconds } from '@waterfallsim/studio/scene/audio-timing'
import type { KeyReader } from '@waterfallsim/studio/scene/bus-glue'
import { channelEffects, effectOrder, hostedOrder, insertOrder, type HostedInsert, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import type { EQScope, EQSolo } from '@waterfallsim/sdk/audio/eq/bands'
import { still } from '@waterfallsim/sdk/audio/eq/graph'
import { deviceKeys, isReturn, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { insertPath, stepped, type InsertFrame, type InsertStage } from '@waterfallsim/studio/scene/insert-path'
import type { SpaceLibrary } from '@waterfallsim/studio/scene/reverb-insert'

type Order = readonly RackEffect[]
export const sameOrder = (a: Order, b: Order) =>
  a === b || (a.length === b.length && a.every((name, i) => name === b[i]))

// Rebind open analysers on a move, even if the editor skips frames while
// the replacement starts. A hidden EQ owns no live analysis nodes.
export function followEQ(
  ctx: BaseAudioContext, select: () => EQScope | undefined, monitor: EQScope['monitor'],
): EQScope & { refresh(): void } {
  const readers = new Set<() => void>()
  return {
    sampleRate: ctx.sampleRate, monitor,
    get moves() { return select()?.moves ?? still },
    refresh() {
      if (readers.size) for (const attach of readers) attach()
    },
    // Retain one analysis endpoint while the selected rack or deck changes.
    // The old subscription owns and releases only its own input edge.
    tap(pre) {
      const node = ctx.createGain()
      let owner: EQScope | undefined
      let source: ReturnType<EQScope['tap']> | undefined
      function attach() {
        const next = select()
        if (owner === next) return
        source?.close()
        owner = next
        source = next?.tap(pre)
        source?.node.connect(node)
      }
      readers.add(attach)
      attach()
      return { node, close() {
        readers.delete(attach)
        source?.close()
        source = undefined
        node.disconnect()
      } }
    },
    open(pre) {
      let owner: EQScope | undefined
      let reader: ReturnType<EQScope['open']> | undefined
      function attach() {
        const next = select()
        // The display keeps one reader across rack changes. Its analyser belongs
        // to the path. Refreshing a stable rack leaves the analyser connected,
        // while a replacement path takes over even if the display never closed.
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
// Sharing processors in opposite orders would create a Web Audio cycle.
// Keep the common delays that stay in order with each other and the tanks.
function retainedDelays(path: Path, order: Order, restartRoom: boolean, restartEcho: boolean) {
  const kept: RackEffect[] = restartRoom ? ['BLKH0LE'] : ['Reverb', 'BLKH0LE']
  return path.colors.filter(({ name, delay, unit }) => {
    if (restartEcho && name === 'Dotted') return false
    if (!delay || !order.includes(name)) return false
    // A short bypass leaves both delay lines running. Keep queued hits
    // aboard when an unrelated edit rebuilds the rack before they land.
    const holdsHistory = name === 'Dotted' || name === 'MISTBANK'
    if (!(holdsHistory ? unit.running : unit.processing)) return false
    // If the old path contains A → B and the new one B → A, sharing both feeds A
    // back into itself. With three active adjacent delays reversed in place, this
    // scan keeps the first one's history and starts the other two fresh.
    for (const other of kept) {
      const from = path.order.indexOf(other), to = order.indexOf(other)
      if (from >= 0 && to >= 0 && (from < path.order.indexOf(name)) !== (to < order.indexOf(name))) return false
    }
    kept.push(name)
    return true
  })
}

// A Master changing sides of the fader either follows the outgoing
// rack or holds a cut until its replacement has a full delay line.
type Handoff = boolean | { hold: number }
type Fade = {
  path: Path
  warming: boolean
  retime: ((wait: number) => void) | undefined
  afterUpdate?: () => void
  blocked?: boolean
  afterFade?: (seconds: number) => void
  start: number
  end: number
  cancel(): void
}

// The mixer already supplies explicit stereo. Only untouched source
// strips can start on a single unity wire. Keep the real rack once used
// so live automation, detector state and filter tails never reopen it.
function flatSource(id: TrackId) {
  const tone = analogKeys(id)
  const needsEQ = eqProbe(deviceKeys(id))
  const glue = hostEnabled(id, 'Glue'), tape = hostEnabled(id, 'Tape')
  return (s: InsertFrame, open: boolean) => {
    if (open && (glue(s) || tape(s))) return false
    if (s.vintageFX?.[id] || s.vintageEQ?.[id]?.on) return false
    if ((s[tone.Bypass] ?? 0) < 0.5 && (s[tone.Model] || s[tone.Low] || s[tone.Mid] || s[tone.High])) return false
    return !needsEQ(s)
  }
}

// At halfway, averaging a sine with a copy delayed by d seconds gives amplitude
// |cos(π f d)|. At 500 Hz a 1 ms mismatch nulled the midpoint of this 16 ms fade
// in a 48 kHz render. With 0 or 2 ms delay the amplitude stayed at unity. Even a
// perfect gain ramp depends on the path delays.
function crossfade(from: AudioParam, to: AudioParam, start: number, end: number) {
  from.setValueAtTime(1, start)
  from.linearRampToValueAtTime(0, end)
  to.setValueAtTime(0, start)
  to.linearRampToValueAtTime(1, end)
}

// Allow a 10 ms Glue tap, ~9 ms Converter filter and the moving tape
// head to fill. Warmup exceeds the fade duration, so a previous ramp can
// finish before the next transfer starts. The two gains always sum to one.
const warmup = 0.038
const transfer = 0.016

// An export must distinguish a live dry fallback from a successful load.
// Track the actual open inserts, including copies and parallel send racks.
type AvenueUnits = Map<ReturnType<typeof avenueInsert>, TrackId>
const printing = new WeakMap<BaseAudioContext, AvenueUnits>()
export function watchAvenue(ctx: OfflineAudioContext): ReadonlyMap<ReturnType<typeof avenueInsert>, TrackId> {
  const units: AvenueUnits = new Map()
  printing.set(ctx, units)
  return units
}

export function createInsert(
  id: TrackId, source: AudioNode, sink: AudioNode, key?: KeyReader, parallelInput?: AudioNode,
  library?: SpaceLibrary, sharedMaster = false, mountAvenue = avenueInsert,
  // The name in the song of a nested effect, a further copy of one. It already passed
  // through the strip tone, has no parallel peers and holds a sound of its own.
  copy = '',
) {
  let avenue: ReturnType<typeof avenueInsert> | undefined
  let printed: AvenueUnits | undefined
  let destination = sink
  const ctx = source.context
  const lead = glideLead(ctx)
  // Only the shared Master sees the host's processors. A per-deck Master
  // may use the same frame on the way to the crossfader.
  const hosts = (s: InsertFrame) => hostedOrder(id === 'Master' && !sharedMaster ? {} : s, id)
  const frames = (entry: HostedInsert) => entry.frames(ctx.sampleRate, !!ctx.audioWorklet)
  const hostedSeconds = (s: InsertFrame) => hosts(s).reduce((n, entry) => n + frames(entry), 0) / ctx.sampleRate
  // A light effect keeps its processor when its few frames come or go.
  const sameFrames = (a: HostedInsert, b: HostedInsert) => lightWaits.has(a.model ?? '') || frames(a) === frames(b)
  function sameHosts(path: Path, s: InsertFrame) {
    const next = hosts(s)
    return next === path.hosted || (next.length === path.hosted.length && next.every((entry, i) => {
      const was = path.hosted[i]!
      return was.index === entry.index && was.key === entry.key && was.model === entry.model && sameFrames(was, entry)
    }))
  }
  // Preserve tails across edits unless two retained processors would form
  // a feedback loop during the handoff. The native tanks take precedence.
  function retainHosts(path: Path, order: Order, next: readonly HostedInsert[], kept: RackEffect[]) {
    const before = insertOrder(path.order, path.hosted).map(item => typeof item === 'string' ? item : item.key)
    const after = insertOrder(order, next).map(item => typeof item === 'string' ? item : item.key)
    const shared: string[] = kept.filter(name => before.includes(name) && after.includes(name))
    return path.extensions.filter(({ entry }) => {
      const { key } = entry
      const match = next.find(item => item.key === key)
      if (!match || entry.model !== match.model || !sameFrames(entry, match)) return false
      if (shared.some(other => (before.indexOf(key) < before.indexOf(other)) !==
        (after.indexOf(key) < after.indexOf(other)))) return false
      shared.push(key)
      return true
    })
  }
  const keys = deviceKeys(id)
  const fading = new Set<Fade>()
  let active: Path | undefined
  let pending: Fade | undefined
  let solo: EQSolo | undefined
  let closed = false
  let retimed: (() => void) | undefined
  const isFlat = id !== 'Master' && !isReturn(id) && !parallelInput ? flatSource(id) : undefined
  let wire: GainNode | undefined
  let latestFlat: InsertFrame | undefined
  let cancelUnplug: (() => void) | undefined
  function unplug() {
    if (!wire) return
    cancelUnplug?.()
    cancelUnplug = undefined
    source.disconnect(wire)
    wire.disconnect()
    wire = undefined
  }
  function expand(inspect = false) {
    if (latestFlat && wire) {
      const next = insertPath(id, channelEffects, source, destination, key, undefined, library,
        undefined, undefined, undefined, undefined, undefined, undefined, undefined, () => retimed?.())
      // Start flat so the first live edit gets its usual gain smoothing
      // and sibling lookahead still waits for its delay line to fill.
      next.update({}, 0, true, false)
      if (inspect) next.update(latestFlat, 0, false, false)
      latestFlat = undefined
      active = next
      const now = ctx.currentTime
      if (!now) {
        unplug()
        next.level.value = 1
      } else {
        // Both paths carry unity. Finish before the 12 ms delay change.
        crossfade(wire.gain, next.level, now, now + 0.004)
        cancelUnplug = atAudioTime(ctx, now + 0.004, unplug)
      }
    }
    return active
  }
  // Avenue sits behind the rack and spends some of the strip's wait itself.
  let late = 0
  const before = (wait: number) => Math.max(0, wait - late)
  function updateAvenue(s: InsertFrame, open = true, loudness?: number) {
    // The shared master sees the sum once. Per-deck master paths stay upstream.
    if (closed || (id === 'Master' && !sharedMaster)) return
    const patch = s.avenue?.[id]?.patch
    late = ctx.audioWorklet ? avenueSeconds(patch, ctx.sampleRate) : 0
    if (!avenue && open && patch?.power) {
      // Until its first use a strip has no nodes for it. Then every path that
      // plays or fades moves behind it, and so do the later ones.
      avenue = mountAvenue(sink)
      printed = printing.get(ctx)
      destination = avenue.input
      wire?.disconnect(sink)
      wire?.connect(destination)
      active?.redirect(sink, destination)
      for (const { path } of fading) path.redirect(sink, destination)
    }
    // On Master the volume sits in front. The console reacts to the mix, not to the slider.
    if (patch) avenue?.update(loudness === undefined ? patch : { ...patch, loudness: stepped(loudness) }, open)
    else avenue?.silence()
    if (printed && avenue) {
      if (open && patch?.power) printed.set(avenue, id)
      else printed.delete(avenue)
    }
  }
  const scope = followEQ(ctx, () => {
    const path = expand(true)
    return path?.eq?.scope ?? path?.plain
  }, (next) => {
    if (next === solo) return
    solo = next
    expand(true)?.eq?.scope.monitor(next)
  })
  function finish(fade: Fade, keep = false) {
    if (pending === fade) pending = undefined
    fading.delete(fade)
    fade.cancel()
    if (!keep) fade.path.close()
  }
  // The filters and the compensating tap must change together.
  // A separate path keeps the old pair playing while the new pair fills.
  function changesDelay(path: Path, order: Order, s: InsertFrame, clock: number) {
    let was = path.requestedClock
    // In the same rack a light effect went on or off at most. For its few frames the strip
    // only moves its own tap. A new path would cut the echo of a SPACEDUB beside it, or the
    // ring of a Comb, as both start empty there.
    const same = sameOrder(path.order, order) && sameHosts(path, s)
    if (same) {
      was -= path.lightClock
      if (clock) clock -= lightSeconds(s, keys, order, ctx.sampleRate)
    }
    // Both add up the same waits, in another order. That can differ in the last digit.
    return Math.abs(was - clock) > 1e-9 ||
      (!same && path.extra !== hostedSeconds(s)) ||
      (path.eq?.seconds ?? 0) !== (order.includes('EQ') ? eqSeconds(s, keys, ctx.sampleRate) : 0)
  }
  function change(order: Order, handoff: Handoff, s: InsertFrame, clock: number, wait?: number) {
    // Coalesce edits to a path that has not played a single sample yet.
    // At most one pair can be audible, plus a single warming replacement.
    if (pending && ctx.currentTime < pending.start) {
      const replacement = active
      active = pending.path
      finish(pending, true)
      replacement?.close()
      if (sameOrder(active.order, order) && sameHosts(active, s) && !active.missingBoard(s) && !changesDelay(active, order, s, clock)) {
        active.eq?.scope.monitor(solo)
        scope.refresh()
        return active
      }
    }
    // Sharing both sides of a reversal would close a Web Audio cycle.
    const crossesRoom = (name: RackEffect) => active?.reverb && order.includes('Reverb') &&
      order.includes(name) && active.order.includes(name) &&
      (order.indexOf(name) < order.indexOf('Reverb')) !==
      (active.order.indexOf(name) < active.order.indexOf('Reverb'))
    const moveEcho = ctx.currentTime > 0 && crossesRoom('Dotted') &&
      active?.colors.some(stage => stage.name === 'Dotted' && stage.unit.running)
    const restartRoom = !!(crossesRoom('BLKH0LE') || moveEcho)
    // A dry room needs no history. Once wet, the echo may already contain
    // room output. Feeding that back into the room on each move amplifies
    // repeats. Warm an independent pair while the old route still plays.
    const fill = moveEcho && active ? active.echoWarmup(s) : 0
    const keep = active && ctx.currentTime > 0 ? retainedDelays(active, order, restartRoom, fill > 0) : undefined
    const hosted = hosts(s)
    const retained = active && hosted.length && keep ? retainHosts(active, order, hosted,
      ['BLKH0LE', ...(restartRoom ? [] : ['Reverb'] as const), ...keep.map(stage => stage.name)]) : undefined
    const next = insertPath(id, order, source, destination, key, parallelInput, library,
      restartRoom ? undefined : active?.reverb, active?.hole, keep, s.vintageFX?.[id], hosted, retained, copy, () => retimed?.())
    next.eq?.scope.monitor(solo)
    const now = ctx.currentTime
    if (!active || now === 0) {
      active?.close()
      next.level.value = 1
      if (next.reverb) next.reverb.feed.value = 1
      if (next.hole) next.hole.feed.value = 1
    } else {
      const retiming = wait !== undefined && changesDelay(active, order, s, clock)
      // A cold converter may take longer to load than the entire stage
      // handoff. The audible path must track its siblings in the meantime.
      // Synchronous EQ swaps own the handoff themselves, so revoke any
      // obsolete tap on their outgoing path instead.
      const loadingClock = retiming && (clock > 0 || next.extra > 0)
      function prepareOutgoing(path: Path, seconds: number) {
        if (loadingClock) path.align(seconds)
        else if (path.stageWait !== seconds) path.holdAlignment()
      }
      if (retiming && wait !== undefined) prepareOutgoing(active, wait)
      const latency = next.extra + rackSeconds(s, keys, order, ctx.sampleRate, !!ctx.audioWorklet)
      const gains: [AudioParam, AudioParam][] = [[active.level, next.level]]
      if (active.reverb && next.reverb && !restartRoom) gains.push([active.reverb.feed, next.reverb.feed])
      if (active.hole && next.hole) gains.push([active.hole.feed, next.hole.feed])
      for (const { unit, delay } of next.colors) {
        if (!delay) continue
        const prior = active.colors.find(stage => stage.unit === unit)?.delay
        if (prior) gains.push([prior.input.gain, delay.input.gain])
      }
      for (const { unit, delay } of next.extensions) {
        const prior = retained?.find(stage => stage.unit === unit)
        if (prior) gains.push([prior.delay.input.gain, delay.input.gain])
      }
      let cancelMarker: (() => void) | undefined
      const fade: Fade = {
        path: active, warming: fill > 0, start: Infinity, end: Infinity,
        cancel() {
          cancelMarker?.()
          if (ctx.currentTime >= fade.start || !cancelMarker) return
          for (const [from, to] of gains) {
            from.cancelScheduledValues(fade.start)
            to.cancelScheduledValues(fade.start)
          }
        },
        retime: retiming ? (seconds) => {
          if (seconds === wait || ctx.currentTime >= fade.start) return
          prepareOutgoing(fade.path, seconds)
          wait = seconds
          next.align(seconds, true)
          if (cancelMarker) {
            fade.cancel()
            schedule()
          }
        } : undefined,
      }
      function schedule() {
        const hold = typeof handoff === 'object' ? handoff.hold : 0
        // Finish any outgoing tap ramp before fading in the new clock.
        const prime = retiming && wait !== undefined
          ? alignmentFill(wait) + (loadingClock ? alignmentFade : 0)
          : Math.max(warmup, Math.max(wait ?? 0, latency, hold) + .012)
        fade.start = ctx.currentTime + lead + prime + fill + (handoff === true ? transfer : 0)
        // Cancelling automation at the previous endpoint can erase the
        // entire ramp. Leave that endpoint intact even for a shorter prime.
        for (const earlier of fading) {
          if (earlier !== fade && Number.isFinite(earlier.end)) {
            fade.start = Math.max(fade.start, earlier.end + 1 / ctx.sampleRate)
          }
        }
        fade.end = fade.start + (retiming ? alignmentFade : transfer)
        for (const [from, to] of gains) crossfade(from, to, fade.start, fade.end)
        cancelMarker = atAudioTime(ctx, fade.end, () => {
          const resume = pending === fade ? fade.afterFade : undefined
          finish(fade)
          resume?.(next.stageWait)
        })
      }
      pending = fade
      fading.add(fade)
      // Tape, BLKH0LE, EQ+ and a moving EQ band are silent until they run. An export
      // has them running before it renders on, and keeps its timing.
      const silent = !('startRendering' in ctx) && (next.deck || next.hole || next.eq || next.boards.length || s.vintageEQ?.[id]?.on)
      if (loadingClock || silent || next.extensions.length || next.dub || order.includes('MISTBANK')) {
        // update() below starts the worklet. Start the history clock only
        // after it connects, even on the first asynchronous module load.
        const prepare = () => {
          const ready = next.clockReady
          if (!ready) return schedule()
          void ready.then(() => {
            if (pending === fade) schedule()
          }, () => {
            // Keep the previous path audible. A subsequent rack change can
            // retire this muted candidate. Do not restart its failed engine.
            if (pending !== fade) return
            fade.retime = undefined
            fade.warming = false
            delete fade.afterFade
            fade.blocked = true
            fade.afterUpdate = prepare
          })
        }
        fade.afterUpdate = prepare
      } else schedule()
    }
    active = next
    scope.refresh()
    return next
  }
  function render(
    s: InsertFrame, order: Order, wait: number | undefined, open: boolean, parallel: boolean, handoff: Handoff,
    area?: AreaResponse, loudness?: number,
  ) {
    if (closed) return
    if (!active && isFlat && !hosts(s).length && !wait && !solo && !parallel && sameOrder(order, channelEffects) && isFlat(s, open)) {
      latestFlat = s
      if (!wire) {
        wire = ctx.createGain()
        wire.channelCountMode = 'explicit'
        wire.channelCount = 2
        source.connect(wire).connect(destination)
        scope.refresh()
      }
      return
    }
    if (latestFlat) expand()
    const clock = open && ctx.audioWorklet ? workletSeconds(s, keys, order, ctx.sampleRate) : 0
    let path = active
    const retiming = path && wait !== undefined && ctx.currentTime > 0 && changesDelay(path, order, s, clock)
    if (pending?.afterFade) delete pending.afterFade
    // A replacement on a new stage clock is the only warmed copy that
    // can switch with its siblings. Finish that handoff before a second
    // local change. Keep just the latest edit, even if drawing stops.
    if (path && pending?.retime && ctx.currentTime < pending.start &&
        path.stageWait === wait && pending.path.stageWait !== wait &&
        (retiming || !sameOrder(path.order, order))) {
      pending.afterFade = seconds => render(s, order, seconds, open, parallel, handoff, area, loudness)
      return
    }
    if (!path || !sameHosts(path, s) || path.missingBoard(s) || retiming) {
      path = change(order, handoff, s, clock, wait)
    } else if (!sameOrder(path.order, order)) {
      if (path.moveEQ(order, s, solo)) scope.refresh()
      else path = change(order, handoff, s, clock, wait)
    }
    const last = parallel && s.feedAvenue ? avenue : undefined
    if (fading.size) {
      if (wait !== undefined) pending?.retime?.(wait)
      for (const fade of fading) {
        if (ctx.currentTime >= fade.end) finish(fade)
        else if (fade.retime) continue
        else if (fade.warming && ctx.currentTime < fade.start) {
          // Keep faders and bypass live during a beat-synced pre-delay.
          fade.path.update(s, wait, open, parallel, area, loudness, last)
        } else if (wait !== undefined) fade.path.align(wait)
      }
    }
    if (path.hosted.length) path.extra = hostedSeconds(s)
    path.update(s, wait, open, parallel, area, loudness, last)
    if (pending?.afterUpdate && !(pending.blocked && path.blocked)) {
      const prepare = pending.afterUpdate
      delete pending.afterUpdate
      prepare()
    }
  }
  function silence() {
    solo = undefined
    clear()
  }
  // A change of gain staging invalidates the old delay lines, but
  // an EQ band held by the listener stays selected on the new path.
  function clear() {
    latestFlat = undefined
    unplug()
    for (const fade of fading) finish(fade)
    active?.close()
    active = undefined
    scope.refresh()
  }
  return {
    scope, silence, clear,
    /** Act when an effect has loaded or could not, which can change `seconds`. */
    whenRetimed(act: () => void) { retimed = act },
    // Resolve on every read so an edit follows the replacement graph.
    tap(stage: InsertStage, release: (node: AudioNode) => void) {
      // An untouched source is already stereo and its tone stage is unity.
      // Observing either end must not instantiate a permanent effects rack.
      if (latestFlat && (stage === 'Source' || stage === 'Channel')) return source
      return expand(true)?.tap(stage, release)
    },
    align(wait: number) {
      wait = before(wait)
      if (wait && latestFlat) expand(true)
      pending?.retime?.(wait)
      active?.align(wait)
      for (const fade of fading) if (!fade.retime) fade.path.align(wait)
    },
    update(s: InsertFrame, wait?: number, open = true, parallel = false, area?: AreaResponse) {
      updateAvenue(s, open)
      render(s, effectOrder(s, id), wait === undefined ? wait : before(wait), open, parallel, false, area)
    },
    updateMaster(s: InsertFrame, order: Order, handoff: Handoff = false, area?: AreaResponse, loudness?: number) {
      updateAvenue(s, true, loudness)
      render(s, order, undefined, true, false, handoff, area, loudness)
    },
    get hasEQ() { return !!latestFlat || !!active?.eq },
    get pendingGlue() { return active?.compressor?.ready },
    // A strip lent to a return can have just the fixed console, even on a
    // flat wire. Its dry fallback during loading or bypass is not an effect.
    get processing() { return !!avenue?.processing || !!active?.processing() },
    get glue() { return active?.compressor?.meter },
    get tape() { return active?.deck?.meter },
    get tapeStage() { return expand(true)?.deck },
    get hole() { return active?.hole },
    get resonator() { return active?.resonator },
    get dub() { return active?.dub },
    get vent() { return active?.vent },
    studioEffect(name: 'RIPTIDE' | 'MISTBANK' | 'UNDERTOW') { return active?.colors.find(stage => stage.name === name)?.unit },
    get rotor() { return active?.colors.find(stage => stage.name === 'ROT0R')?.unit },
    get flight() { return active?.colors.find(stage => stage.name === 'TURBULENCE')?.unit },
    get warmth() { return active?.warmth },
    get avenue() { return avenue },
    get gate() { return active?.gate },
    get converter() { return active?.sampler?.readMeter() },
    /** An effect in use here that has no processor, by name. */
    get lost() { return active?.lost },
    /** The same, but only if it is switched on now. A path that was replaced and fades out
     * does not count. */
    get missing() { return avenue?.lost ? 'Waterfall Avenue' : active?.missing },
    get roomValves() { return active?.reverb?.valves },
    get seconds() { return (active?.seconds ?? 0) + late },
    get ready() {
      return Promise.all([avenue?.ready, ...(active?.extensions.map(e => e.unit.ready) ?? []), ...(active?.boards.map(b => b.unit.ready) ?? []), active?.tone?.ready, active?.eq?.ready, active?.compressor?.ready, active?.deck?.ready, active?.sampler?.ready, active?.reverb?.ready, active?.hole?.ready, active?.resonator?.ready, active?.dub?.ready, active?.vent?.ready, active?.warmth?.ready, active?.gate?.ready, ...(active?.colors.map(stage => stage.unit.ready) ?? [])])
    },
    pause() {
      active?.sampler?.unwatch()
      active?.reverb?.silence()
      active?.hole?.silence()
      active?.resonator?.silence()
      active?.dub?.silence()
      active?.vent?.silence()
      active?.warmth?.silence()
      active?.gate?.silence()
      avenue?.silence()
      if (avenue) printed?.delete(avenue)
      for (const stage of active?.extensions ?? []) stage.unit.silence()
      for (const b of active?.boards ?? []) b.pause()
      for (const stage of active?.colors ?? []) stage.unit.silence()
      for (const fade of fading) {
        fade.path.reverb?.silence()
        fade.path.hole?.silence()
        fade.path.resonator?.silence()
        fade.path.dub?.silence()
        fade.path.vent?.silence()
        fade.path.warmth?.silence()
        fade.path.gate?.silence()
        for (const stage of fade.path.extensions) stage.unit.silence()
        for (const b of fade.path.boards) b.pause()
        for (const stage of fade.path.colors) stage.unit.silence()
      }
    },
    close() {
      closed = true
      silence()
      avenue?.close()
      if (avenue) printed?.delete(avenue)
    },
  }
}
