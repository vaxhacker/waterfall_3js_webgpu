import { belowFullScale, midiPan } from '@waterfallmusic/sdk/devices/stereo-pan'
import { guitarBypassed } from '@waterfallmusic/sdk/guitar/devices'
import { turnstileDry } from '@waterfallmusic/sdk/devices/turnstile'
import { recording } from '@waterfallmusic/sdk/devices/tape'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { defaultsFor, chainDevice, copyOf } from '@waterfallmusic/sdk/devices/bank'
import { chainCycles, type MidiChain } from '@waterfallmusic/sdk/midi-effects'
import {
  channelNumbers,
  inputNotes,
  leavesNotes,
  notebookOf,
  slotKey,
  type AudioFrame,
  type Control,
  type Device,
  type Hit,
  type Patch,
  type Score,
  type Source,
  type Stereo,
} from '@waterfallmusic/sdk/devices/types'

export interface RenderedPart {
  channel: number
  source: Bus
  buffer: AudioBuffer
  /** Laps that play once before the opening: with notes of their own, or while
   * the first return of a long delay is still to come. */
  prefix?: number
  /** Seconds of the last lap that plays once before its sound repeats too. */
  opening?: number
}
const rate = 48000
/** Room for the dry sound of a few long cycles, in bytes for each project. */
const roomForRenders = 64 * 1024 * 1024
type Render = { key: string; passes: Stereo[]; bytes: number; used: boolean; trace?: Trace }
// Only the transport supplies its previous voices. A key does not keep a
// buffer alive, and public renders and exports never borrow a player's PCM.
const playbackKeys = new WeakMap<AudioBuffer, string>()
let rackSounds: readonly Source[] | undefined
class RenderCache extends Map<string, Render> {
  constructor(readonly budget = roomForRenders) {
    super()
  }
}
const renders = new WeakMap<MusicProject, RenderCache>()

/** Cache dry instrument signals only. A mix edit reuses them, but every
 * effect still sees the current audio. One render too big to
 * keep is made again, rather than pushing all the others out. */
function remember(slots: RenderCache, slot: string, render: Render) {
  slots.delete(slot)
  // The next pass visits channels in the same order. Evicting its first
  // entry to admit the last can turn every subsequent lookup into a miss.
  let bytes = render.bytes
  for (const entry of slots.values()) bytes += entry.bytes
  if (bytes > slots.budget) return
  slots.set(slot, render)
}

/** An effect starts every pass from rest, which would cut into a note still
 * ringing through it. Bring the start of each pass to the level where the one
 * before it stops, over 8 ms, and the end of the last one too, as that repeats. */
function join(passes: readonly Stereo[]) {
  for (const [n, next] of passes.entries())
    for (const side of ['left', 'right'] as const) {
      const level = passes[n - 1]?.[side].at(-1)
      if (level === undefined) continue
      const pass = next[side]
      const end = pass.length - 1
      const head = level - pass[0]!
      const tail = n < passes.length - 1 ? 0 : level - pass[end]!
      for (let i = 0; i < fade; i++) {
        pass[i] = pass[i]! + head * ease(i)
        pass[end - i] = pass[end - i]! + tail * ease(i)
      }
    }
}
/** A sound that nothing follows fades over 8 ms, given here in samples. */
const fade = Math.round(rate * 0.008)
/** Runs from 1 at the loop to 0 where the fade ends. */
const ease = (i: number, count = fade) => (1 - i / count) ** 2 * (1 + (2 * i) / count)

/** Nothing rings past the end of this pass, so its end and the start of the
 * next one meet. Bring the louder of the two down to the quieter one, or both
 * to zero when they lie on different sides of it. Neither gets louder. `cut`
 * is the most that the start may lose. */
function settle(pass: Float32Array, cut = Infinity) {
  const end = pass.length - 1
  const first = pass[0]!
  if (pass[end]) {
    const kept = Math.max(0, Math.min(1, first / pass[end]))
    for (let i = 0; i < fade; i++) pass[end - i] = pass[end - i]! * (1 - (1 - kept) * ease(i))
  }
  if (!first) return
  const level = Math.abs(first)
  const drop = Math.min(cut, level - Math.abs(pass[end]!))
  let steepest = 0
  for (let i = 0; i < fade; i++) steepest = Math.max(steepest, Math.abs(pass[i + 1]! - pass[i]!))
  if (drop <= steepest) return
  // The fade is steepest in its middle, by 1.5 times its average. Let it change
  // no faster than the sound itself, but give a hard attack at least six
  // samples, an eighth of a millisecond, to reach its full level.
  const count = Math.max(6, Math.min(fade, Math.ceil((1.5 * drop) / steepest)))
  for (let i = 0; i < count; i++) pass[i] = pass[i]! * (1 - (drop / level) * ease(i, count))
}

/** An instrument starts each pass from rest, but a WF-33 part can be
 * cut to the length of the loop. That sound bends no more at the loop than it
 * does on both sides, and a fade would only put a hole in it. */
function runsOn(pass: Float32Array) {
  const { length } = pass
  const bend = (i: number) => pass[(i + 1) % length]! - 2 * pass[i]! + pass[(i || length) - 1]!
  const usual = (from: number) => {
    let sum = 0
    for (let i = from; i < from + fade; i++) sum += bend(i) ** 2
    return Math.sqrt(sum / fade)
  }
  const most = 3 * Math.min(usual(1), usual(length - 1 - fade))
  return Math.abs(bend(length - 1)) <= most && Math.abs(bend(0)) <= most
}

/** Half a wave at 20 Hz in samples. Even a bass note reaches a peak in it. */
const halfWave = Math.round(rate * 0.025)
/** Settle the sound of WF-33. An attack that follows silence is
 * no fault of the loop, so it loses no more than the level heard just before. */
export function settleReceiver(pass: Float32Array) {
  if (pass.length <= 2 * fade || runsOn(pass)) return
  let cut = 0
  for (const x of pass.subarray(-halfWave)) cut = Math.max(cut, Math.abs(x))
  settle(pass, cut)
}

/** The loudest sample of either side. */
function peakOf({ left, right }: Stereo) {
  let peak = 0
  for (const side of [left, right])
    for (let i = 0; i < side.length; i++) peak = Math.max(peak, Math.abs(side[i]!))
  return peak
}
/** Ease the end of the repeating pass into the end of the first one, because
 * both lead to the same downbeat. The gain follows how alike the two are, so
 * neither a steady tone nor a drifting drone swells or dips on the way. It
 * never makes the blend louder than the loudest moment of the two passes, so a
 * device that limits its own output stays within that limit. */
export function blendSeam(first: Stereo, next: Stereo, count: number) {
  const size = next.left.length
  // Leave most of a short pass alone. Both passes line up at their ends, as
  // one can be a frame longer than the other.
  const from = size - Math.min(count, size >> 2, first.left.length)
  const other = first.left.length - size
  let ab = 0
  let aa = 0
  let bb = 0
  for (const side of ['left', 'right'] as const)
    for (let i = from; i < size; i++) {
      const a = next[side][i]!
      const b = first[side][i + other]!
      ab += a * b
      aa += a * a
      bb += b * b
    }
  // 1 is the same signal, 0 an unrelated one, -1 its opposite. Two exact
  // opposites cannot cross without a dip, so the gain stops at about 4.
  const alike = aa && bb ? Math.max(-0.9, ab / Math.sqrt(aa * bb)) : 1
  const ceiling = Math.max(peakOf(first), peakOf(next))
  const gains = new Float64Array(size - from)
  // How much of the gain fits under the ceiling. Without any gain the blend
  // lies between the two passes, so it always fits.
  let share = 1
  for (let i = from; i < size; i++) {
    const u = (i + 1 - from) / (size - from)
    const b = u * u * (3 - 2 * u)
    const a = 1 - b
    const more = 1 / Math.sqrt(a * a + b * b + 2 * a * b * alike) - 1
    gains[i - from] = more
    for (const side of ['left', 'right'] as const) {
      // As it is stored, so that the limit below holds to the last bit.
      const mix = Math.fround(a * next[side][i]! + b * first[side][i + other]!)
      next[side][i] = mix
      const size = Math.abs(mix)
      if (size * (1 + more * share) > ceiling) share = Math.max(0, (ceiling / size - 1) / more)
    }
  }
  for (let i = from; i < size; i++)
    for (const side of ['left', 'right'] as const)
      next[side][i] = next[side][i]! * (1 + gains[i - from]! * share)
}

// One timeline for synthesis and for a panel whose sound was made in a worker.
// The repeated pass may start half a sample away from the nominal beat.
function runScore(frame: Score & { rate: number }, starts: number[], earlier: readonly Score[]) {
  const perFrame = frame.tempo / (15 * frame.rate)
  const each = <T extends { at: number }>(read: (score: Score) => readonly T[]) =>
    starts.flatMap((start, n) => {
      const events = read(earlier[n] ?? frame)
      return n ? events.map(e => ({ ...e, at: e.at + start * perFrame })) : events
    })
  return {
    open: true,
    starts,
    length: starts.at(-1)! * perFrame + frame.length,
    bars: (frame.bars ?? 1) * starts.length,
    notes: each(score => score.notes),
    controls: each(score => score.controls),
  }
}

function extraPasses(
  d: Device,
  patch: Patch,
  frame: Score & { rate: number },
  size: number,
  seam: number,
  again: number,
  since: number,
) {
  const from = Math.min(again + 1, (since * frame.rate) / size)
  return Math.max(1, settling(d, patch, frame, size, seam, from) - again)
}

/** Render the first pass and the one that repeats as one long run. An effect
 * finds its input in both, an instrument finds them silent. A device that needs
 * longer than a pass to settle plays some more between the two. Nobody hears
 * those. The first pass then leads into the settled sound. `earlier` are laps
 * with other notes that play before all of these, and are heard. So are the
 * passes in `again`, which have the same notes and come right before `first`.
 * A device before this one can have delays too. After `since` seconds they have
 * all returned, and what comes in is the sound that repeats. */
export function renderOn(
  d: Device,
  patch: Patch,
  frame: AudioFrame,
  first: Stereo,
  seam: number,
  earlier: readonly AudioFrame[] = [],
  again: readonly Stereo[] = [],
  since = 0,
) {
  return renderRun(d, patch, frame, first, seam, earlier, again, since)
}

function renderRun(
  d: Device,
  patch: Patch,
  frame: AudioFrame,
  first: Stereo,
  seam: number,
  earlier: readonly AudioFrame[],
  again: readonly Stereo[],
  since: number,
  contiguous?: Channels,
) {
  const { part } = frame
  if (part) {
    const song = songOf(frame)
    const wait = settling(d, patch, song, (first.left.length * song.length) / frame.length, seam)
    // Play has as many passes, however short the chosen bars are.
    const rounds = (part.laps ?? 0) + Math.max(again.length + 1, wait)
    return renderBars(d, patch, frame, part, [...earlier, ...again, first], rounds, seam)
  }
  // Playback moves on after the frames of the first pass, a whole number that
  // may lie half a frame beside the beat. The second pass starts right there.
  const size = first.left.length
  const passes = extraPasses(d, patch, frame, size, seam, again.length, since)
  const unheard = { left: frame.left.subarray(0, size), right: frame.right.subarray(0, size) }
  const plan: Stereo[] = [...earlier, ...again, first, ...Array<Stereo>(passes - 1).fill(unheard), frame]
  const starts = [0]
  for (const sound of plan) starts.push(starts.at(-1)! + sound.left.length)
  // Only the private worker mix offers its own complete output. The
  // passes already partition that buffer unless settling adds a gap.
  // Never reuse the dry cache, public input, or a live AudioBuffer here.
  const direct = contiguous && passes === 1
  const run = direct
    ? { left: contiguous.getChannelData(0), right: contiguous.getChannelData(1) }
    : { left: new Float32Array(starts.at(-1)!), right: new Float32Array(starts.at(-1)!) }
  if (!direct)
    plan.forEach((sound, n) => {
      for (const side of ['left', 'right'] as const) run[side].set(sound[side], starts[n]!)
    })
  d.render!(patch, {
    ...frame,
    ...run,
    ...runScore(frame, starts.slice(0, -1), earlier),
    heard: earlier.length + again.length + 1,
  })
  const span = (n: number) => ({
    left: run.left.subarray(starts[n]!, starts[n + 1]!),
    right: run.right.subarray(starts[n]!, starts[n + 1]!),
  })
  if (!direct)
    plan.forEach((sound, n) => {
      if (sound === unheard) return
      const part = span(n)
      for (const side of ['left', 'right'] as const) sound[side].set(part[side])
    })
  const count = Math.round(seam * frame.rate)
  // Both passes end like the one before the repeating pass, and so lead into it.
  const before = passes > 1 ? span(plan.length - 2) : first
  blendSeam(before, frame, count)
  if (before !== first) blendSeam(before, first, count)
}
/** The wait for a delay has a limit, as unheard sound costs as much as the rest:
 * eight passes, or eight seconds if the passes are shorter than one. A bar of one
 * sixteenth at 300 BPM lasts 50 ms, and the longest delay of Phase Well 2.2 s. */
const mostPasses = 8
const longestWait = 8
/** The passes of so many frames that a device plays before its sound repeats, when
 * what comes in does so `from` a certain pass on. */
function settling(
  d: Device,
  patch: Patch,
  frame: Score & { rate: number },
  size: number,
  seam: number,
  from = 0,
) {
  const wait = d.settles?.(patch, frame) ?? 0
  const most = Math.max(mostPasses, Math.ceil((longestWait * frame.rate) / size))
  return passesFor(wait && from + Math.min(most, (wait * frame.rate) / size), (seam * frame.rate) / size)
}
/** The passes that are over once a sound has come back, after `wait` of them. The
 * sound must be there where the last of them begins to lead into the pass that
 * repeats, or that one would fade into the silence before it. That blend lasts for
 * `seam` of a pass, and a quarter of one at the most, see blendSeam. */
const passesFor = (wait: number, seam: number) =>
  Math.max(1, Math.ceil(wait && wait + Math.min(seam, 0.25) - 1e-6))

/** The song that bars chosen for a file come from, by its length alone. */
function songOf<T extends Score>(score: T): T {
  const { part, bars = 1, length } = score
  return part ? { ...score, bars: part.cycle, length: (length / bars) * part.cycle } : score
}
/** Render bars that a file repeats at their place in the song, so that all that moves in
 * a device is where Play has it. The device plays the whole song and the bars are cut out
 * of that. The file repeats nothing but the chosen bars, so before and after their own place
 * they follow one another too, without a gap. A long delay then returns what the file has at
 * that time. Only what a device `keeps` from the start of the song has them where Play does.
 * A device that runs on has played the song `rounds` times by then, and has a `seam` in
 * seconds. An effect without one starts from rest.
 * A file begins with the pass that repeats, so nobody hears the `heard` ones. They are
 * there for the devices that come after this one. */
function renderBars(
  d: Device,
  patch: Patch,
  frame: AudioFrame,
  part: NonNullable<Score['part']>,
  heard: readonly Stereo[],
  rounds = 0,
  seam?: number,
) {
  const { held: _, bars = 1, rate, tempo, ...rest } = frame
  const { first, cycle } = part
  const bar = frame.length / bars
  const frameAt = (bars: number) => Math.round((bars * bar * 15 * rate) / tempo)
  // Bars that are more than a song take several in a row.
  const turn = Math.ceil(bars / cycle) * cycle
  const place = rounds * cycle + first
  const total = rounds * cycle + turn
  const size = frameAt(total)
  const starts = Array.from({ length: total / cycle }, (_, i) => frameAt(i * cycle))
  // Frost Mill counts a part of its pass. That is one song, or the whole run from rest.
  const pass = { ...frame, length: (seam === undefined ? total : cycle) * bar }
  const recorded = Math.ceil((d.keeps?.(patch, pass) ?? 0) / bar - 1e-9)
  /** Play all songs with the chosen bars one after another, so that one round of them begins
   * at the bar `from`. The file takes the sound from the bar `used` on. */
  const play = (from: number, used: number): Stereo => {
    const run = { left: new Float32Array(size), right: new Float32Array(size) }
    const notes: Hit[] = []
    const controls: Control[] = []
    /** Lay the chosen bars down at a bar of the run, as far as they lie between two others. */
    const lay = (at: number, after: number, before: number) => {
      const start = Math.max(0, at, after)
      if (start >= before) return
      for (const side of ['left', 'right'] as const) {
        const sound = frame[side].subarray(frameAt(start) - frameAt(at), frameAt(before) - frameAt(at))
        run[side].set(sound, frameAt(start))
      }
      const moved = <T extends { at: number }>(events: readonly T[]) =>
        events
          .map(e => ({ ...e, at: e.at + at * bar }))
          .filter(e => e.at >= start * bar - 1e-9 && e.at < before * bar - 1e-9)
      notes.push(...moved(frame.notes))
      controls.push(...moved(frame.controls))
    }
    // A recording that is still going on hears the bars right before.
    const kept = recorded > used ? 0 : recorded
    for (let own = first - cycle; own < kept; own += cycle) {
      const next = own + cycle
      const gap = Math.min(own + bars, next)
      lay(own, 0, Math.min(gap, kept))
      // The file has no other bars, so its own lead up to its place in the next song.
      for (let at = next - Math.ceil((next - gap) / bars) * bars; at < next; at += bars)
        lay(at, gap, Math.min(next, kept))
    }
    for (let at = from - Math.ceil(from / bars) * bars; at < total; at += bars) lay(at, kept, total)
    d.render!(patch, {
      ...rest,
      ...{ rate, tempo, ...run, notes, controls, length: total * bar, bars: total },
      part: { first: 0, cycle },
      ...(seam !== undefined && { open: true, starts, heard: heard.length }),
    })
    return run
  }
  const cut = ({ left, right }: Stereo, from: number, to = size): Stereo => ({
    left: left.subarray(from, to),
    right: right.subarray(from, to),
  })
  const count = Math.round((seam ?? 0) * rate)
  const back = frameAt(rounds * cycle)
  const start = frameAt(place)
  const run = play(place, place)
  // A copy, as another start can take the place of its own.
  const song = { left: run.left.slice(back), right: run.right.slice(back) }
  // Bars that go on past the end of the song need the way back to its start.
  if (first + bars > turn) {
    // There the file has the bars that follow the ones at the end. When its length does not
    // divide the song, the run has others at that place, so play it once more.
    const next = turn % bars ? play(place - turn, rounds * cycle) : run
    for (const side of ['left', 'right'] as const) song[side].set(next[side].subarray(back, start))
    if (seam === undefined) for (const side of [song.left, song.right]) settle(side)
    else blendSeam(cut(next, 0, back), song, count)
  }
  for (const side of ['left', 'right'] as const)
    for (let i = 0; i < frame[side].length; i++)
      frame[side][i] = song[side][(start - back + i) % song[side].length]!
  // What came right before the chosen bars leads into them.
  if (seam !== undefined) blendSeam(cut(run, 0, start), frame, count)
  for (const sound of heard)
    for (const side of ['left', 'right'] as const)
      sound[side].set(frame[side].subarray(0, sound[side].length))
}

/** The bars after which a channel itself repeats. A device on another track can
 * make the song's cycle longer. This channel then keeps its own, so it neither
 * sounds different nor costs more. */
function ownScore(score: Score, steps: number, chain: MidiChain): Score {
  const { bars = 1, notes, controls } = score
  // A note from before the chosen bars sounds in the first of them only.
  if (score.held?.length) return score
  let own = steps
  for (const want of chainCycles(chain, score.length / bars).sort((a, b) => a - b))
    while (own % want && own < bars) own += steps
  if (own >= bars || bars % own) return score
  const length = (score.length / bars) * own
  const repeats = <T extends { at: number }>(events: readonly T[]) => {
    const first = events.filter(e => e.at < length - 1e-9)
    if (first.length * (bars / own) !== events.length) return
    const alike = events.every((e, i) => {
      const model = first[i % first.length]!
      const lap = Math.floor(i / first.length)
      return (
        Math.abs(e.at - lap * length - model.at) < 1e-6 &&
        (Object.keys({ ...e, ...model }) as (keyof T)[]).every(
          key => key === 'at' || near(e[key], model[key]),
        )
      )
    })
    return alike ? first : undefined
  }
  const once = repeats(notes)
  const moves = repeats(controls)
  // A note held into the next round would lose its end in a shorter score.
  if (!once || !moves || once.some(hit => hit.at + hit.length > length + 1e-6)) return score
  return { ...score, length, bars: own, notes: once, controls: moves }
}
const near = (a: unknown, b: unknown) =>
  typeof a === 'number' && typeof b === 'number'
    ? Math.abs(a - b) < 1e-6
    : a === b || JSON.stringify(a) === JSON.stringify(b)

/** Lay out a channel that repeats sooner over the whole cycle. `starts` are the
 * first frames of its passes. All but the last are heard once, and that one
 * fills the rest of the cycle and repeats. Returns the first frames of the
 * cycles in the same way. Without a loop there is just one, up to a short fade. */
function tile<B extends Channels>(
  buffer: B,
  starts: readonly number[],
  own: number,
  rounds: number,
  loop: boolean,
  allocate: (length: number) => B,
) {
  const once = starts.length - 1
  const cycles = loop ? Math.ceil(once / rounds) : 0
  const frame = (pass: number) => Math.round(pass * own * rate)
  const last = frame(cycles * rounds)
  const length = last + Math.ceil(rounds * own * rate)
  const long = allocate(length)
  for (const side of [0, 1]) {
    const from = buffer.getChannelData(side)
    const to = long.getChannelData(side)
    for (let i = 0; i < (cycles + 1) * rounds; i++) {
      // The cycle that repeats counts its frames from its own start.
      const place = (pass: number) =>
        i < cycles * rounds ? frame(pass) : last + frame(pass - cycles * rounds)
      const start = place(i)
      const end = i + 1 < (cycles + 1) * rounds ? place(i + 1) : length
      const source = from.subarray(starts[Math.min(i, once)], i < once ? starts[i + 1] : undefined)
      to.set(source.subarray(0, end - start), start)
      // Rounding can leave one frame open. The pass that repeats begins there.
      for (let k = start + source.length; k < end; k++) to[k] = from[starts[once]!]!
    }
  }
  if (!loop) fadeOut({ left: long.getChannelData(0), right: long.getChannelData(1) })
  return { buffer: long, starts: Array.from({ length: cycles + 1 }, (_, i) => frame(i * rounds)) }
}
/** End a sound that nothing follows, over 8 ms. Turned down and never bent to
 * zero, so it gets no louder on the way. */
function fadeOut(sound: Stereo) {
  const count = Math.round(rate * 0.008)
  for (const side of [sound.left, sound.right])
    for (let i = 0; i < Math.min(count, side.length); i++) {
      const u = i / count
      const end = side.length - 1 - i
      side[end] = side[end]! * u * u * (3 - 2 * u)
    }
}

/** What a channel gets in one lap: its notes and the sound that feeds its effects. */
type Take = { score: Score; inputs: RenderedPart[]; fed: boolean }
/** The laps of a song before it repeats. A note can be delayed into a later lap,
 * and a pattern can move one there, so the first laps have scores of their own.
 * A device that carries its sound on must play them all in one go, so its
 * channel only leaves its takes here, for renderLaps. */
export interface Lap {
  takes: Map<number, Take>
  /** The place among the laps. The last one repeats. */
  index: number
  last: boolean
}

/** The devices of a channel that make or change sound. */
function processorsOf(chain: MidiChain) {
  // A completely dry insert must not force a new loop join or sum the dry buses.
  return chain.order.filter(id => {
    const patch = chain.patches?.[id]
    if (chain.bypassed.includes(id) || !chainDevice(id)?.render) return false
    const model = chainDevice(id)!.id
    if (model === 'bufferbend' && patch?.mode === 0 && patch.amount === 0) return false
    // Even a transparent effect would add an 8 ms join to ringing drums.
    // Check the actual slot. A second copy can still be processing audio.
    if (model === 'slipgate' && patch?.mix === 0) return false
    if (model === 'riffle' && patch?.wet === 0 && patch.gain === 0) return false
    if (model === 'turnstile' && patch && turnstileDry(patch)) return false
    return !guitarBypassed(model, patch)
  })
}
const patchOf = (chain: MidiChain, id: string) => chain.patches?.[id] ?? defaultsFor(chainDevice(id)!)
function collectsLaps(chain: MidiChain, processors: readonly string[], partial: boolean) {
  return processors.some(id => {
    const d = chainDevice(id)!
    return (!partial && d.followsLaps) || d.carries?.(patchOf(chain, id))
  })
}
const cacheOf = (song: MusicProject) => {
  const cache = renders.get(song) ?? new RenderCache()
  renders.set(song, cache)
  return cache
}

/** Keep one signal per receiver through the effect chain: WF-33 and
 * the instruments of the chain. Each has an effect chain to itself. */
export function renderDevices(
  song: MusicProject,
  _sources: MusicProject,
  parts: RenderedPart[],
  loop = false,
  lap?: Lap,
  previous?: readonly RenderedPart[],
  background?: Background,
) {
  const { sequence } = song
  // A removed or bypassed slot can give up its space after one full pass.
  if (!lap?.index) {
    const slots = renders.get(song)
    if (slots)
      for (const [slot, dry] of slots) {
        if (!dry.used) slots.delete(slot)
        else dry.used = false
      }
  }
  for (const channel of channelNumbers) {
    if (!sequence.channelAudible(channel)) continue
    const chain = sequence.chain(channel)
    const processors = processorsOf(chain)
    const effects = processors.some(id => chainDevice(id)!.kind === 'effect')
    if (!processors.length) continue
    const { first: _, ...score } = sequence.score(channel)
    const inputs: RenderedPart[] = []
    // An effect on a recording or a receiver hears the whole cycle.
    const fed = parts.some(item => item.channel === channel)
    if (effects)
      for (let index = parts.length - 1; index >= 0; index--)
        if (parts[index]!.channel === channel) inputs.push(...parts.splice(index, 1))
    const take = { score, inputs, fed }
    if (lap && collectsLaps(chain, processors, !!score.part)) lap.takes.set(channel, take)
    else
      parts.push(
        ...renderChannel(song, channel, chain, processors, [take], loop, fed, lap, previous, background),
      )
  }
  return parts
}

/** A ringing instrument needs space for an opening even when the last
 * strike finishes before the turn. Compare both ears before an effect
 * that starts from rest, including the sign of zero. */
function samePass(a: Stereo, b: Stereo) {
  if (a.left.length !== b.left.length) return false
  for (let i = 0; i < a.left.length; i++)
    if (!Object.is(a.left[i], b.left[i]) || !Object.is(a.right[i], b.right[i])) return false
  return true
}

/** An edit can invalidate the score for all receivers while leaving one
 * receiver's sound exactly as it was, including its release. */
export function sameAudio(a: AudioBuffer, b: AudioBuffer) {
  if (a === b) return true
  if (a.length !== b.length || a.numberOfChannels !== b.numberOfChannels || a.sampleRate !== b.sampleRate)
    return false
  for (let side = 0; side < a.numberOfChannels; side++) {
    const x = a.getChannelData(side)
    const y = b.getChannelData(side)
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false
  }
  return true
}

function sameTake(a: Take, b: Take) {
  return (
    a === b ||
    (a.fed === b.fed &&
      a.inputs.length === b.inputs.length &&
      near(a.score, b.score) &&
      a.inputs.every(
        ({ source, buffer }, i) => source === b.inputs[i]!.source && sameAudio(buffer, b.inputs[i]!.buffer),
      ))
  )
}

/** Play each channel up to its own repeating take. Extra laps belonging
 * to another channel must neither stretch this one's cycle nor delay its seam. */
export function renderLaps(
  song: MusicProject,
  laps: readonly Lap['takes'][],
  previous?: readonly RenderedPart[],
  background?: Background,
): RenderedPart[] {
  return [...laps[0]!.keys()].flatMap(channel => {
    const takes = laps.map(lap => lap.get(channel)!)
    while (takes.length > 1 && sameTake(takes.at(-2)!, takes.at(-1)!)) takes.pop()
    const chain = song.sequence.chain(channel)
    return renderChannel(
      song,
      channel,
      chain,
      processorsOf(chain),
      takes,
      true,
      takes[0]!.fed,
      undefined,
      previous,
      background,
    )
  })
}

// The project owns the clock, routing, and score. Only their resolved
// values cross the worker boundary. Recordings stay local to each renderer.
function planChannel(
  song: MusicProject,
  channel: number,
  chain: MidiChain,
  processors: readonly string[],
  laps: readonly Score[],
  loop: boolean,
  fed: boolean,
) {
  const { sequence } = song
  const part = sequence.channel(channel)
  // The last lap repeats. It alone can be shorter than the cycle of the song.
  const several = laps.length > 1
  const whole = laps.at(-1)!
  // Identical MIDI bars can advance to different slices. An instrument that
  // reads the whole song must see those bars even when there are no notes.
  const complete =
    fed ||
    several ||
    processors.some(id => {
      const d = chainDevice(id)!
      return d.followsLaps || (d.kind === 'instrument' && d.whole?.(patchOf(chain, id)))
    })
  const own = complete ? whole : ownScore(whole, sequence.stepBars, chain)
  // Play repeats a channel at its own length, so the chosen bars have their place in that.
  const { part: cut } = whole
  // One that runs on plays laps with notes of their own in one go with the whole song.
  const late = cut?.laps && processors.some(id => chainDevice(id)!.carries?.(patchOf(chain, id)))
  const all = cut && sequence.songScore(channel)
  const cycle = (all && !complete && !late && ownScore(all, sequence.stepBars, chain).bars) || cut?.cycle
  // Two of them can have the same notes and still sound unlike each other in Play.
  const score = cut && cycle && (own.bars ?? 1) % cycle ? whole : own
  const scores = laps.map((notes, i) => (i < laps.length - 1 ? notes : score))
  const place = cut && cycle && { part: { ...cut, first: cut.first % cycle, cycle } }
  const rounds = (whole.bars ?? 1) / (score.bars ?? 1)
  const seconds = sequence.seconds / rounds
  const gain = (part.expression * part.volume) / (127 * 127)
  // Compare the whole chain before allocating or processing any PCM. Keep
  // tails and effects together with the opening that feeds them. A cut may
  // have earlier strikes, and a receiver supplies other PCM.
  // Bypassed devices and MIDI transforms can have large patches of their
  // own. Their unused controls never need to travel with the audio job.
  const patches: Record<string, Patch> = {}
  const settings = processors.map(id => {
    const d = chainDevice(id)!
    const patch = patchOf(chain, id)
    patches[id] = patch
    return [id, !cut && d.audiblePatch ? d.audiblePatch(patch, scores) : heard(d, patch)] as const
  })
  // What stays the same while a hand turns the dials of this strip. Level and pan may move too.
  // Only the sounds of workers need it.
  const switches = processors.map(id => chainDevice(id)!.switches?.map(key => patches[id]![key]))
  const fixed = [sequence.epoch, processors, switches, scores, song.receiver.tuning, loop, seconds, rounds]
  return {
    channel,
    processors,
    patches,
    scores,
    loop,
    seconds,
    rounds,
    gain,
    pan: part.pan,
    root: song.receiver.tuning,
    settings,
    all,
    place,
    strip: onlyInWorker(processors) ? JSON.stringify(fixed) : undefined,
  }
}
type ChannelPlan = ReturnType<typeof planChannel>
function identity({ settings, scores, root, loop, seconds, rounds, gain, pan }: ChannelPlan) {
  return JSON.stringify([settings, scores, root, loop, seconds, rounds, gain, pan])
}

/** What exactly a part plays, see `identity`. */
const keyOf = (p: RenderedPart) => pendingChannels.get(p)?.signature ?? playbackKeys.get(p.buffer)
function reuse(previous: readonly RenderedPart[], channel: number, signature: string) {
  return previous.find(p => p.channel === channel && p.source === 'Synth' && keyOf(p) === signature)
}

export type ChannelJob = ChannelPlan & {
  signature: string
  dry?: [string, Render][]
  activeSlots?: Set<string>
}
/** The channels that the page must not render itself, see `Device.background`. A render
 * leaves here the sounds it could reuse and the plans of those it has to go without.
 * The host sends the plans to a worker and renders again once the sounds are there. */
export interface Background {
  /** What the workers have sent since the last hand-over. */
  replies: readonly RenderedPart[]
  kept: RenderedPart[]
  jobs: ChannelJob[]
  /** The plans of those that play one of `replies`, although a dial has moved since. */
  newer: ChannelJob[]
  /** For each channel, tell its panels what they show. The host does that when the sound of
   * this render takes over, as until then the panels belong to the one before. With the same
   * `key` as that one they show the right pass already. */
  shows: Map<number, { key: string | undefined; tell: () => void }>
}
export type ChannelResult = Pick<RenderedPart, 'channel' | 'opening' | 'prefix'> &
  Stereo & { signature: string; strip?: string; traces?: Trace[] }
/** What a render left for the panel of its device, see playerNotes. It stays with the dry
 * sound, in the cache and on the way to a worker and back. The score is not enough to work
 * it out again. For all that follows from the score there is `Device.panelClock`.
 * Each render has a name of its own, because a worker only ever sends copies. */
interface Trace {
  device: string
  slot: string
  note: object
  name: number
}
const leavesTrace = (d: Device) => !d.panelClock && leavesNotes(d.id)
const traceNames = new WeakMap<object, number>()
/** Take down what a render has just left. */
function traceOf(d: Device, slot: string, player?: EventTarget): Trace | undefined {
  const note = player && leavesTrace(d) && notebookOf(d.id, player)?.get(slot)
  if (!note) return
  const name = Math.random()
  traceNames.set(note, name)
  return { device: d.id, slot, note, name }
}
/** Give a panel the trace of the sound it plays. The same one stays as it is, since a panel
 * counts its passes from a new one on, and a fader move starts no new pass. */
function showTrace({ device, slot, note, name }: Trace, player: EventTarget) {
  const notes = notebookOf(device, player)
  const shown = notes?.get(slot)
  if (shown && traceNames.get(shown) === name) return
  traceNames.set(note, name)
  notes?.set(slot, note)
}
/** The traces that came with a part from a worker. */
const partTraces = new WeakMap<RenderedPart, readonly Trace[]>()
/** The `strip` of its plan. */
const partStrips = new WeakMap<RenderedPart, string>()

/** The longest sound of one channel, in bytes. The longest song, 192 seconds, takes 141 MiB
 * for an opening and the pass that repeats. This leaves room for most echoes before it. */
const longestRender = 256 * 1024 * 1024
/** The jobs to send next. The page holds each result twice for a moment, so beyond 64 MiB
 * they go one after another. The host asks for the rest once these are there. */
export function nextJobs(jobs: readonly ChannelJob[]) {
  let bytes = 0
  return jobs.filter(({ rounds, seconds }, i) => {
    bytes += Math.ceil(rounds * seconds * rate) * 4 * Float32Array.BYTES_PER_ELEMENT
    return !i || bytes <= roomForRenders
  })
}

/** Independent live changes only. Chosen bars, multiple scores and
 * receiver effects keep their existing render with its complete history. */
export function channelJobs(
  song: MusicProject,
  loop: boolean,
  previous: readonly RenderedPart[],
  retained?: RenderedPart[],
) {
  return planChannelEdits(song, loop, previous, undefined, undefined, retained).jobs
}

type EditInputs = [
  song: MusicProject,
  loop: boolean,
  previous: readonly RenderedPart[],
  liveMix?: readonly RenderedPart[],
  repeating?: readonly RenderedPart[],
  retained?: RenderedPart[],
]
type PlannedChannel = { plan: ChannelPlan; signature: string; monitored: boolean }

export function planChannelEdits(...inputs: EditInputs) {
  return collectEdits(inputs)
}

/** One running request owns its private score and chain snapshots. Reuse
 * them only across mix edits. A handover always starts a fresh planner. */
export function channelEditPlanner(...inputs: EditInputs) {
  const [song, , , liveMix, , retained] = inputs
  const { sequence, receiver } = song
  const notes = sequence.noteVersion
  const tuning = receiver.tuning
  const plans = liveMix && new Map<number, PlannedChannel>()
  // Only a fresh validation can supply the parts for a handover. A
  // refresh inside a running batch may use earlier score snapshots.
  let first = true
  return () => {
    const valid =
      sequence === song.sequence &&
      sequence.noteVersion === notes &&
      song.receiver.tuning === tuning &&
      !song.receiver.channel
    const matched: RenderedPart[] | undefined = first && valid && plans && !retained ? [] : undefined
    first = false
    const result = collectEdits(inputs, valid ? plans : undefined, matched)
    return { ...result, matched: result.cached ? matched : undefined }
  }
}

// A completed worker reply can still leave other channels to synthesize.
// Only report a cache hit when every live processor has its matching PCM.
function collectEdits(
  [song, loop, previous, liveMix, repeating, retained]: EditInputs,
  plans?: Map<number, PlannedChannel>,
  matched?: RenderedPart[],
) {
  const { sequence, receiver } = song
  // Only Play supplies a retention list. It can install the panel clock
  // after its ticket is checked. Ordinary live edits keep their current one.
  const starting = !!retained
  let cached = !receiver.channel
  const jobs: ChannelJob[] = []
  // Allow space for an opening and the repeating stereo pass. Avoid
  // cloning a long arrangement in both realms while it is already playing.
  const bytes = Math.ceil(sequence.seconds * rate) * 4 * Float32Array.BYTES_PER_ELEMENT
  if (bytes > roomForRenders) return { jobs, cached: false }
  const multiple = sequence.laps(() => null, 0, 1).length > 1
  // Only a running loop can reuse the last pass. The transport must
  // still book ahead and prepare the distinct opening and any tails.
  if (multiple && !repeating) return { jobs, cached: false }
  if (multiple) cached = false
  const candidates = multiple && repeating ? [...previous, ...repeating] : previous
  for (const channel of channelNumbers) {
    if (channel === receiver.channel || !sequence.channelAudible(channel)) continue
    if (!sequence.chainLayout(channel).order.length) continue
    let entry = multiple ? undefined : plans?.get(channel)
    if (entry) {
      const part = sequence.channel(channel)
      const gain = (part.expression * part.volume) / (127 * 127)
      if (entry.plan.gain !== gain || entry.plan.pan !== part.pan) {
        // The old plan can still belong to a worker. Never mutate it.
        const plan = { ...entry.plan, gain, pan: part.pan }
        entry = { plan, signature: identity(plan), monitored: entry.monitored }
        plans!.set(channel, entry)
      }
    } else {
      const chain = sequence.chain(channel)
      const processors = processorsOf(chain)
      // A generator that renders its own notes also owns a Synth signal.
      if (!processors.length) continue
      if (!processors.some(id => chainDevice(id)!.kind !== 'effect')) {
        cached = false
        continue
      }
      // A gesture trace still needs a local render. Devices with a panelClock can instead
      // recover their view from the score on the first Play. In a chain that the page must
      // not render, the trace comes with the sound, and nothing has to wait for the page.
      const local = processors.some(id => leavesTrace(chainDevice(id)!))
      const monitored =
        !onlyInWorker(processors) && (local || processors.some(id => chainDevice(id)!.panelClock))
      // A single steady score cannot reproduce a panel history or a carried tail.
      if (multiple && (monitored || collectsLaps(chain, processors, false))) continue
      // A pending result is not proof that a panel has ever seen this score.
      if (monitored && !liveMix?.some(p => p.channel === channel && p.source === 'Synth')) {
        cached = false
        // A device may supply its display from the accepted score alone.
        // A trace of actual samples or a player's gestures still stays local.
        if (!starting || local || !song.clips?.events) continue
      }
      const { first: _, ...score } = sequence.score(channel)
      if (score.part || (starting && monitored && score.held?.length)) {
        cached = false
        continue
      }
      const plan = planChannel(song, channel, chain, processors, [score], loop, false)
      const signature = identity(plan)
      entry = { plan, signature, monitored }
      if (!multiple) plans?.set(channel, entry)
    }
    const { plan, signature, monitored } = entry
    const match = reuse(candidates, channel, signature)
    if (match && !retained) {
      matched?.push(match)
      continue
    }
    // During a Play replan, count still-valid channels against the same
    // transfer budget. Never retain removed voices or superseded versions.
    const output = (jobs.length + (retained?.length ?? 0) + 1) * bytes
    if (output > roomForRenders) {
      cached = false
      break
    }
    if (match) {
      retained?.push(match)
      continue
    }
    cached = false
    const job: ChannelJob = { ...plan, signature }
    // The original local render owns the instrument PCM. Seed only the
    // selected worker, by copy. Never detach a live desk's sample buffers.
    if (monitored) {
      // The work queue holds references only. One live job per worker
      // crosses the boundary at a time. Bound its seed separately from
      // the total returned PCM so a cold channel cannot block the batch.
      let copies = 0
      const cache = renders.get(song)
      for (const id of plan.processors) {
        const slot = channel + '/' + id
        const dry = cache?.get(slot)
        if (!dry || bytes + copies + dry.bytes > roomForRenders) continue
        copies += dry.bytes
        job.dry ??= []
        job.dry.push([slot, dry])
      }
    }
    jobs.push(job)
  }
  if (jobs.length) {
    const activeSlots = slotsOf(song)
    for (const job of jobs) job.activeSlots = activeSlots
  }
  return { jobs, cached }
}

/** The pool can send any job to a worker on its own. Include the slots
 * that still exist, even when their live voices need no new work. */
function slotsOf({ sequence }: MusicProject) {
  const slots = new Set<string>()
  for (const channel of channelNumbers) {
    const { order, bypassed } = sequence.chainLayout(channel)
    for (const id of order) if (!bypassed.includes(id)) slots.add(channel + '/' + id)
  }
  return slots
}

type Channels = { getChannelData(side: number): Float32Array }
const liveBuffer = (length: number) => new AudioBuffer({ length, numberOfChannels: 2, sampleRate: rate })

/** A worker owns its dry cache. Only the final stereo pair is transferred. */
export function channelRenderer(width = 1) {
  if (!Number.isSafeInteger(width) || width < 1) throw RangeError('Invalid channel pool width')
  // Divide the original three caches across the pool. Extra parallelism
  // must not raise the 192 MiB dry PCM ceiling or the per-job clone limit.
  const cache = new RenderCache(Math.min(roomForRenders, Math.floor((3 * roomForRenders) / width)))
  // The panels are on the page. Collect here what they would get.
  const player = new EventTarget()
  const allocate = (length: number) => {
    const left = new Float32Array(length)
    const right = new Float32Array(length)
    return { getChannelData: (side: number) => (side ? right : left) }
  }
  return (plan: ChannelJob): ChannelResult => {
    if (plan.activeSlots) for (const slot of cache.keys()) if (!plan.activeSlots.has(slot)) cache.delete(slot)
    const traces: Trace[] = []
    const [part] = mixChannel(plan, cache, allocate, undefined, player, undefined, longestRender, traces)
    if (!part || part.source !== 'Synth') throw Error('No independent instrument')
    const { channel, opening, prefix, buffer } = part
    return {
      channel,
      // For any other chain the page has rendered them itself, see collectEdits.
      ...(onlyInWorker(plan.processors) && { traces }),
      signature: plan.signature,
      ...(plan.strip && { strip: plan.strip }),
      left: buffer.getChannelData(0),
      right: buffer.getChannelData(1),
      ...(opening && { opening }),
      ...(prefix && { prefix }),
    }
  }
}

// The repeat pass is rounded up. Each earlier pass starts on its nearest
// whole frame, including tiled channels. Preserve tile's multiplication order.
export function matchesChannel(job: ChannelJob, part: ChannelResult | undefined) {
  if (!part || part.channel !== job.channel || part.signature !== job.signature) return false
  const { opening, prefix, left } = part
  if (prefix !== undefined && (!Number.isSafeInteger(prefix) || prefix < 1 || opening === undefined))
    return false
  const cycles = opening === undefined ? 0 : 1 + (prefix ?? 0)
  const frame = (n: number) => Math.round(n * job.rounds * job.seconds * rate)
  const lead = frame(cycles)
  if (cycles && (!job.loop || opening !== (lead - frame(cycles - 1)) / rate)) return false
  const length = lead + Math.ceil(job.rounds * job.seconds * rate)
  return validSamples(part) && left.length === length
}

function validSamples({ left, right }: ChannelResult) {
  return (
    left instanceof Float32Array &&
    right instanceof Float32Array &&
    left.length > 0 &&
    left.length === right.length
  )
}

// A worker may finish after Undo or during another edit. Keep the transferred
// arrays until playback or a live dial preview actually selects this voice.
const pendingChannels = new WeakMap<RenderedPart, ChannelResult>()
export function pendingChannel(result: ChannelResult): RenderedPart {
  const { channel, opening, prefix, strip, traces } = result
  let audio: AudioBuffer | undefined
  const part: RenderedPart = {
    channel,
    source: 'Synth',
    ...(opening && { opening }),
    ...(prefix && { prefix }),
    get buffer() {
      if (!audio) {
        audio = acceptChannel(pendingChannels.get(part)!).buffer
        pendingChannels.delete(part)
      }
      return audio
    },
  }
  pendingChannels.set(part, result)
  if (strip) partStrips.set(part, strip)
  if (traces) partTraces.set(part, traces)
  return part
}

/** Submit the result to the same signature check as a previous live voice.
 * It can never displace an edit made while this sound was being rendered. */
export function acceptChannel(result: ChannelResult): RenderedPart {
  const { channel, signature, left, right, opening, prefix } = result
  if (!validSamples(result)) throw RangeError('Invalid channel samples')
  const buffer = liveBuffer(left.length)
  buffer.getChannelData(0).set(left)
  buffer.getChannelData(1).set(right)
  playbackKeys.set(buffer, signature)
  return { channel, source: 'Synth', buffer, ...(opening && { opening }), ...(prefix && { prefix }) }
}

function kit() {
  if (!rackSounds) {
    // A synth can render without reading any samples. Expose the same
    // numbered bank, but let recording() decode and cache only accessed pads.
    const sources = new Array<Source>(16)
    for (let i = 0; i < sources.length; i++)
      Object.defineProperty(sources, i, { enumerable: true, get: () => recording(i + 1) })
    rackSounds = Object.freeze(sources)
  }
  return rackSounds
}

/** One live attack, with no loop, preroll, transport cache or panel writes.
 * As in mixChannel, inserts hear a separate signal for the receiver and for
 * the sum of the instruments ahead of them. The host owns the strip faders. */
export function renderStrike(
  chain: MidiChain,
  score: Score,
  seconds: number,
  root: number,
  receive?: (frame: AudioFrame) => void,
) {
  const size = Math.ceil(seconds * rate)
  const processors = processorsOf(chain)
  const frame = {
    ...score,
    rate,
    root,
    scheduled: true,
    loop: false,
    sources: processors.length ? kit() : [],
  }
  const blank = (): Stereo => ({ left: new Float32Array(size), right: new Float32Array(size) })
  const receiver = receive && blank()
  if (receive && receiver) receive({ ...frame, ...receiver })
  let synth: Stereo | undefined
  for (const id of processors) {
    const device = chainDevice(id)!
    const patch = patchOf(chain, id)
    const render = (part: Stereo) => device.render!(patch, { ...frame, ...part, copy: copyOf(id) })
    if (device.kind === 'effect') {
      if (receiver) render(receiver)
      if (synth) render(synth)
    } else {
      const part = blank()
      render(part)
      if (synth) addVoice(synth, part, 1, midiPan(64), false)
      else synth = part
    }
  }
  if (receiver && synth) addVoice(synth, receiver, 1, midiPan(64), false)
  const sound = synth ?? receiver
  if (!sound) return
  fadeOut(sound)
  return { channel: score.channel, rate, ...sound }
}

function renderSlot(channel: number, id: string, lap?: Lap) {
  return channel + '/' + id + (lap && !lap.last ? '/' + lap.index : '')
}

function renderChannel(
  song: MusicProject,
  channel: number,
  chain: MidiChain,
  processors: readonly string[],
  takes: readonly Take[],
  loop: boolean,
  fed: boolean,
  lap?: Lap,
  previous?: readonly RenderedPart[],
  background?: Background,
): RenderedPart[] {
  const plan = planChannel(
    song,
    channel,
    chain,
    processors,
    takes.map(t => t.score),
    loop,
    fed,
  )
  const cache = cacheOf(song)
  const player = song.clips?.events
  // The panels follow the sound that plays, so the host tells them when this one takes
  // over. Without a host there is nothing to wait for.
  const show = (key: string | undefined, part?: RenderedPart) => {
    if (!player) return
    const tell = () => {
      for (const trace of (part && partTraces.get(part)) ?? []) showTrace(trace, player)
      showClocks(plan, player)
    }
    if (background) background.shows.set(channel, { key, tell })
    else tell()
  }
  if (background && onlyInWorker(processors)) {
    // The sound of the instruments never depends on the receiver, which has a signal
    // of its own. So they can come from a worker, and only the effects run here, on
    // what the receiver plays.
    const signature = identity(plan)
    const old = previous && reuse(previous, channel, signature)
    // A hand on a dial is always ahead of the workers. What they send is then heard on the way
    // to the newest, if it is for the same notes, devices, clock and tuning, see `strip`.
    const part =
      old ?? background.replies.find(p => p.channel === channel && partStrips.get(p) === plan.strip)
    const synth = part ? [part] : []
    background.kept.push(...synth)
    show(part ? keyOf(part) : signature, part)
    // A strip that has one lap of a sound and lacks another has to wait, so that one goes first.
    if (!old) background[part ? 'newer' : 'jobs'].push({ ...plan, signature, activeSlots: slotsOf(song) })
    return takes.some(t => t.inputs.length)
      ? [...synth, ...mixChannel(effectsOf(plan), cache, liveBuffer, takes, player, lap)]
      : synth
  }
  let signature: string | undefined
  // An individual pass is reusable until it is joined. The joined output has no key.
  // For a carried voice the signature includes every ordered take, from
  // its first attack through the repeating pass. External PCM isn't keyed.
  if (previous && takes.every(t => !t.fed && !t.inputs.length && !t.score.part)) {
    signature = identity(plan)
    const old = reuse(previous, channel, signature)
    if (old) {
      show(signature, old)
      // An effect edit on the next pass can still use the dry instruments.
      for (const id of processors) {
        const dry = cache.get(renderSlot(channel, id, lap))
        if (dry) dry.used = true
      }
      return [old]
    }
  }
  const parts = mixChannel(plan, cache, liveBuffer, takes, player, lap)
  if (signature) {
    for (const part of parts) if (part.source === 'Synth') playbackKeys.set(part.buffer, signature)
    show(signature)
  }
  return parts
}

/** See `Device.background`. */
const onlyInWorker = (processors: readonly string[]) => processors.some(id => chainDevice(id)!.background)
/** What can be read without a copy of all patches, see `MusicSequence.chainLayout`. */
type Layout = Pick<MidiChain, 'order' | 'bypassed'>
const instrumentsOf = ({ order, bypassed }: Layout) =>
  order.filter(id => {
    const device = chainDevice(id)
    return device?.render && device.kind !== 'effect' && !bypassed.includes(id)
  })
export const needsWorker = (layout: Layout) => onlyInWorker(instrumentsOf(layout))

/** See `Device.blend`. One instrument with attacks needs the quick change for its whole channel. */
export function blendOf(layout: Layout) {
  const blends = instrumentsOf(layout).map(id => chainDevice(id)!.blend ?? 0)
  return blends.length ? Math.min(...blends) : 0
}

/** A plan that renders some of its processors, in the passes that all of them need. */
type PartialPlan = ChannelPlan & { timed?: readonly string[] }
/** The same channel without its instruments. What is left starts to repeat where the whole
 * channel does, as it would in one render. */
function effectsOf(plan: ChannelPlan): PartialPlan {
  const isEffect = (id: string) => chainDevice(id)!.kind === 'effect'
  return {
    ...plan,
    timed: plan.processors,
    processors: plan.processors.filter(isEffect),
    settings: plan.settings.filter(([id]) => isEffect(id)),
  }
}

// Keep the hot sample loop independent of the renderer, which also manages
// the score, cache and effects. Pan and limit each voice before summing it.
function addVoice(
  output: Stereo,
  input: Stereo,
  gain: number,
  placed: ReturnType<typeof midiPan>,
  moved: boolean,
) {
  const { left, right } = output
  const { left: inL, right: inR } = input
  const [ll, lr] = placed.left
  const [rl, rr] = placed.right
  for (let i = 0; i < left.length; i++) {
    const l = inL[i]! * gain
    const r = inR[i]! * gain
    const toLeft = l * ll + r * rl
    const toRight = l * lr + r * rr
    left[i] = left[i]! + (moved ? belowFullScale(toLeft) : toLeft)
    right[i] = right[i]! + (moved ? belowFullScale(toRight) : toRight)
  }
}

function channelTiming(plan: PartialPlan, player?: EventTarget) {
  const { patches, processors, timed = processors, scores, loop, seconds, rounds, root, place } = plan
  const several = scores.length > 1
  const cut = scores.at(-1)!.part
  const sources = kit()
  const length = Math.ceil(rate * seconds)
  // A channel that repeats within the cycle runs on there in an export too.
  const cyclic = loop || rounds > 1
  const frames = scores.map(notes => ({
    ...notes,
    ...place,
    scheduled: true,
    loop: cyclic,
    rate,
    root,
    // The panel has this same identity. An export uses a separate project.
    ...(player && { player }),
    sources,
  }))
  // An effect, and an instrument that runs on over the loop point, cannot begin earlier.
  // For them a key from before the chosen bars goes down with the first one.
  const pressed = frames.map(lap =>
    lap.held?.length
      ? {
          ...lap,
          notes: [...lap.held.map(hit => ({ ...hit, at: 0, length: hit.at + hit.length })), ...lap.notes],
        }
      : lap,
  )
  const frame = pressed.at(-1)!
  const seamOf = (id: string) =>
    cyclic ? (chainDevice(id)!.carries?.(patches[id]!, several ? undefined : frame) ?? 0) : 0
  // Only Synth has instruments that can carry tails into the next lap.
  // Other buses need a first pass of their own when an effect runs on.
  const flows = processors.some(id => chainDevice(id)!.kind === 'effect' && seamOf(id))
  const ringsOn = (id: string) => cyclic && !!chainDevice(id)!.rings
  const rings = flows || timed.some(id => ringsOn(id) || seamOf(id))
  // Chosen bars have as many passes as the song has in Play, however short they are.
  const cycleFrame = songOf(frame)
  const cycleSeconds = (seconds * cycleFrame.length) / frame.length
  /** Seconds until all delays of one device have returned once. */
  const due = (id: string) => {
    const d = chainDevice(id)!
    return seamOf(id) ? ((d.due ?? d.settles)?.(patches[id]!, cycleFrame) ?? 0) : 0
  }
  /** The passes with the last notes that are heard before one can repeat. */
  const heardIn = (wait: number, seam: number) => passesFor(wait / cycleSeconds, seam / cycleSeconds)
  // Every effect waits for what the devices before it still hold back.
  // Instruments do not hear each other.
  const wait = timed.reduce(
    (sum, id) => (chainDevice(id)!.kind === 'effect' ? sum + due(id) : Math.max(sum, due(id))),
    0,
  )
  // The laps with notes of their own, and then the first passes of the last one.
  const once = scores.length - 1 + heardIn(wait, Math.max(...timed.map(seamOf)))
  // Every lap starts on a whole frame, the same one as in playback.
  const starts = Array.from({ length: once + 1 }, (_, i) => Math.round(i * seconds * rate))
  const ownPasses = (id: string, seam: number) => scores.length - 1 + heardIn(due(id), seam)
  return {
    several,
    cut,
    length,
    cyclic,
    frames,
    pressed,
    frame,
    seamOf,
    flows,
    ringsOn,
    rings,
    cycleFrame,
    starts,
    ownPasses,
  }
}

/** The worker keeps its dry audio. The desk can recover score-only panels
 * from the accepted plan without shipping audio or an expanded note list.
 * It holds wherever the sound is made, and also when an earlier one can stay. */
function showClocks(plan: ChannelPlan, player: EventTarget) {
  if (!plan.processors.some(id => chainDevice(id)!.panelClock)) return
  const { frame, pressed, length, seamOf, starts, ownPasses } = channelTiming(plan, player)
  // Laps with notes of their own come before the one that repeats.
  const laps = pressed.slice(0, -1)
  let since = 0
  let synth = false
  for (const id of plan.processors) {
    const d = chainDevice(id)!
    const effect = d.kind === 'effect'
    if (effect && !synth) continue
    synth = true
    const patch = plan.patches[id]!
    const seam = seamOf(id)
    if (d.panelClock) {
      const slot = { ...frame, copy: copyOf(id), player }
      if (!seam) d.panelClock(patch, slot, length)
      else {
        const heard = effect ? starts.length - 1 : ownPasses(id, seam)
        const times = starts.slice(0, heard + 1)
        const size = times[heard]! - times[heard - 1]!
        const passes = extraPasses(d, patch, frame, size, seam, heard - 1, effect ? since : 0)
        for (let n = 1; n < passes; n++) times.push(times.at(-1)! + size)
        d.panelClock(patch, { ...slot, ...runScore(frame, times, laps), heard }, times[1]!)
      }
    }
    if (seam) {
      const wait = d.settles?.(patch, frame) ?? 0
      since = effect ? since + wait : Math.max(since, wait)
    }
  }
}

function mixChannel<B extends Channels>(
  plan: PartialPlan & Pick<ChannelJob, 'dry'>,
  cache: RenderCache,
  allocate: (length: number) => B,
  takes?: readonly Take[],
  player?: EventTarget,
  lap?: Lap,
  /** The most that one signal may take, in bytes. */
  most = Infinity,
  /** Collects what the panels have to get with the sound. */
  traces: Trace[] = [],
) {
  const { channel, patches, processors, scores, loop, seconds, rounds, gain, pan, settings, all } = plan
  const seeds = plan.dry?.length ? new Map(plan.dry) : undefined
  const {
    several,
    cut,
    length,
    cyclic,
    frames,
    pressed,
    frame,
    seamOf,
    flows,
    ringsOn,
    rings,
    cycleFrame,
    starts,
    ownPasses,
  } = channelTiming(plan, player)
  if ((starts.at(-1)! + length) * 2 * Float32Array.BYTES_PER_ELEMENT > most)
    throw RangeError('the song is too long for one of its instruments, choose fewer bars')
  const placed = midiPan(pan)
  const moved = pan !== 64
  const signals = new Map<Bus, { buffer: B; passes: Stereo[]; lead: number }>()
  // One pass for each lap that is heard once, and then the one that repeats.
  const signal = (source: Bus) => {
    let output = signals.get(source)
    if (!output) {
      const lead = several || (rings && (flows || source === 'Synth')) ? starts.at(-1)! : 0
      const buffer = allocate(lead + length)
      const span = (from: number, to: number): Stereo => ({
        left: buffer.getChannelData(0).subarray(from, to),
        right: buffer.getChannelData(1).subarray(from, to),
      })
      const passes = lead ? starts.slice(1).map((end, i) => span(starts[i]!, end)) : []
      passes.push(span(lead, lead + length))
      output = { buffer, passes, lead }
      signals.set(source, output)
    }
    return output
  }
  takes?.forEach(({ inputs }, n) => {
    for (const { source, buffer } of inputs) {
      const { passes } = signal(source)
      // The repeating pass hears the same as the last lap.
      const heard = n < scores.length - 1 ? passes.slice(n, n + 1) : passes.slice(n)
      for (const { left, right } of heard) {
        const l = buffer.getChannelData(0)
        const r = buffer.getChannelData(1)
        for (let i = 0; i < Math.min(l.length, left.length); i++) {
          left[i] = left[i]! + l[i]!
          right[i] = right[i]! + r[i]!
        }
      }
    }
  })
  // An effect that runs on plays the end of one pass into the start of the next.
  if (flows)
    for (const { passes } of signals.values())
      for (const { left, right } of passes) for (const side of [left, right]) settleReceiver(side)
  /** Render one device on, through its passes and into the one that repeats. */
  const runOn = (id: string, passes: readonly Stereo[], seam: number, since = 0, whole?: B) => {
    const own = scores.length - 1
    const first = passes.length - 2
    const earlier = pressed.slice(0, own).map((lap, i) => ({ ...lap, ...passes[i]! }))
    const again = passes.slice(own, first)
    const repeats = { ...frame, ...passes[first + 1]!, copy: copyOf(id) }
    renderRun(chainDevice(id)!, patches[id]!, repeats, passes[first]!, seam, earlier, again, since, whole)
  }
  // The buses whose sound now runs on from the first pass into the next.
  const ringing = new Set<Bus>()
  // Seconds until all delays on the way to a bus have returned, as far as it has come.
  const settled = new Map<Bus, number>()
  // A sound fades once, after its last effect, so every effect hears all of it.
  // Where instruments ring, each needs to end cleanly before they are summed.
  const last = processors.findLastIndex(id => chainDevice(id)!.kind === 'effect')
  for (const [index, id] of processors.entries()) {
    const d = chainDevice(id)!
    const ends = cyclic && (rings || index >= last)
    const params = patches[id]!
    const seam = seamOf(id)
    const copy = copyOf(id)
    if (d.kind === 'effect') {
      for (const [source, { buffer, passes }] of signals) {
        if (seam) {
          ringing.add(source)
          const since = settled.get(source) ?? 0
          runOn(id, passes, seam, since, takes ? undefined : buffer)
          settled.set(source, since + (d.settles?.(params, cycleFrame) ?? 0))
          continue
        }
        if (frame.part)
          renderBars(d, params, { ...frame, ...passes.at(-1)!, copy }, frame.part, passes.slice(0, -1))
        else if (!several && passes.length === 2 && samePass(passes[0]!, passes[1]!)) {
          // Same score, same input and no carried effect state.
          const opening = passes[0]!
          const repeat = passes[1]!
          d.render!(params, { ...frame, ...opening, copy })
          repeat.left.set(opening.left)
          repeat.right.set(opening.right)
        } else
          for (const [n, pass] of passes.entries())
            d.render!(params, { ...(pressed[n] ?? frame), ...pass, copy })
        if (!cyclic) continue
        if (ringing.has(source) && passes[1]) join(passes)
        else if (source === 'Synth' ? ends : flows || index === last)
          for (const { left, right } of passes)
            for (const side of [left, right]) (source === 'Synth' ? settle : settleReceiver)(side)
      }
      continue
    }
    if (seam) settled.set('Synth', Math.max(settled.get('Synth') ?? 0, d.settles?.(params, cycleFrame) ?? 0))
    const both = seam > 0 || ringsOn(id)
    if (both) ringing.add('Synth')
    // A lap with notes of its own has its own place, so that a mix edit reuses them all.
    const slot = renderSlot(channel, id, lap)
    const prior = d.followsLaps && cut?.first ? all : undefined
    // Only this dry sound can ignore note edits. Keep the full channel
    // signature, every lap, and the original score for all other devices.
    const dryScores = d.ignoresNotes && !cut ? scores.map(({ notes: _, ...rest }) => rest) : scores
    const key = JSON.stringify([settings[index]![1], dryScores, frame.root, seconds, cyclic, ends, prior])
    let dry = cache.get(slot)
    if (dry?.key !== key) {
      // A stale seed must never evict a newer worker render. A matching
      // seed is usable now even when there is no room to keep it afterward.
      const seed = seeds?.get(slot)
      if (seed?.key === key) {
        dry = seed
        remember(cache, slot, dry)
      }
    }
    if (dry) dry.used = true
    if (dry?.key !== key) {
      const blank = (size: number): Stereo => ({
        left: new Float32Array(size),
        right: new Float32Array(size),
      })
      let passes: Stereo[]
      if (seam) {
        // Only its own delays count here, or an edit to an effect would render it again.
        const own = starts.slice(0, ownPasses(id, seam))
        passes = [...own.map((start, i) => blank(starts[i + 1]! - start)), blank(length)]
        runOn(id, passes, seam)
      } else {
        const follow = both && !frame.part && d.followsLaps
        const played = frames.map((lap, i) => {
          const next = follow && scores[i + 1]
          if (i && scores[i] === scores[i - 1] && (!next || next === scores[i])) return undefined
          const pass = blank(length)
          const opening = both ? blank(length) : undefined
          renderPass(d, params, prior, {
            ...lap,
            ...pass,
            copy,
            ...(next && next !== scores[i] && { following: next }),
            ...(opening && { opening }),
          })
          // Only a device that rings carries its tail past the seam. Others stop there.
          if (ends && !opening) for (const side of [pass.left, pass.right]) settle(side)
          return { pass, opening }
        })
        for (let i = 1; i < played.length; i++) played[i] ??= played[i - 1]
        passes = played.map((lap, i) => (follow && i ? played[i - 1]!.pass : tailed(lap!, played[i - 1])))
        if (several || both) passes.push(played.at(-1)!.pass)
      }
      const bytes = passes.reduce((sum, pass) => sum + pass.left.byteLength + pass.right.byteLength, 0)
      const trace = traceOf(d, slotKey({ channel, copy }), player)
      dry = { key, passes, bytes, used: true, ...(trace && { trace }) }
      remember(cache, slot, dry)
    }
    if (dry.trace && player) {
      showTrace(dry.trace, player)
      traces.push(dry.trace)
    }
    for (const [n, output] of signal('Synth').passes.entries()) {
      addVoice(output, dry.passes[Math.min(n, dry.passes.length - 1)]!, gain, placed, moved)
    }
  }
  return Array.from(signals, ([source, signal]) => {
    const own = signal.lead ? starts : [0]
    const { buffer, starts: laps } =
      rounds > 1
        ? tile(signal.buffer, own, seconds, rounds, loop, allocate)
        : { buffer: signal.buffer, starts: own }
    const left = buffer.getChannelData(0)
    const right = buffer.getChannelData(1)
    for (let i = 0; i < left.length; i++)
      if (!Number.isFinite(left[i]) || !Number.isFinite(right[i]))
        throw RangeError('Invalid samples on MIDI channel ' + channel)
    // The opening is the last lap before the one that repeats.
    const opening = laps.length > 1 ? laps.at(-1)! - laps.at(-2)! : 0
    return {
      channel,
      source,
      buffer,
      ...(laps.length > 2 && { prefix: laps.length - 2 }),
      ...(opening ? { opening: opening / rate } : {}),
    }
  })
}
/** Render one pass from rest. Chosen bars are where they are in Play, after the bars
 * before them, so every LFO has its place and a note from before keeps its age. Only
 * those notes play in the earlier bars, which are dropped again. */
function renderPass(d: Device, patch: Patch, prior: Score | undefined, lap: AudioFrame) {
  const { held = [], opening, part, ...frame } = lap
  const { bars = 1, tempo } = frame
  const size = frame.left.length
  const bar = frame.length / bars
  const needed = Math.max(0, ...held.map(hit => -hit.at)) / bar - 1e-9
  let lead = part?.first ?? 0
  while (part && lead < needed) lead += part.cycle
  if (!lead) return d.render!(patch, lap)
  const since = lead * bar
  const skip = Math.round((since * 15 * rate) / tempo)
  const blank = () => ({ left: new Float32Array(skip + size), right: new Float32Array(skip + size) })
  const long = blank()
  const once = opening && blank()
  const later = <T extends { at: number }>(events: readonly T[]) =>
    events.map(e => ({ ...e, at: e.at + since }))
  // Keep the order of strikes and controller values from Play. Held notes
  // already count as strikes when they play into the chosen bars.
  const preroll = prior && {
    frames: skip,
    notes: inputNotes(prior).filter(hit => hit.at < since - 1e-9 && hit.at + hit.length <= since + 1e-9),
  }
  d.render!(patch, {
    ...frame,
    ...long,
    ...(once && { opening: once }),
    ...(preroll && { preroll }),
    ...(part && { part: { ...part, first: part.first - lead } }),
    length: frame.length + since,
    bars: bars + lead,
    notes: later([...held, ...frame.notes]),
    controls: [...(prior?.controls.filter(c => c.at < since - 1e-9) ?? []), ...later(frame.controls)],
  })
  for (const side of ['left', 'right'] as const) {
    const all = long[side]
    const pass = frame[side]
    pass.set(all.subarray(skip))
    if (!once || !opening) continue
    opening[side].set(once[side].subarray(skip))
    if (preroll) continue // The player carried its own tails straight into the chosen bars.
    pass.set(opening[side])
    // What rings past the end lies at the start of the first bar rendered. It belongs
    // to the first bar chosen.
    for (let i = 0; i < all.length; i++) pass[i % size] = pass[i % size]! + all[i]! - once[side][i]!
  }
}
/** A lap of an instrument that rings: its own notes, and what still rings from
 * the lap before. An instrument that does not ring has no opening. */
function tailed(lap: { pass: Stereo; opening: Stereo | undefined }, before?: typeof lap): Stereo {
  const own = lap.opening ?? lap.pass
  if (!before?.opening) return own
  const add = (side: 'left' | 'right') =>
    own[side].map((x, i) => x + before.pass[side][i]! - before.opening![side][i]!)
  return { left: add('left'), right: add('right') }
}
/** The settings that a device renders with. */
function heard(d: Device, patch: Patch) {
  if (!d.silent?.length) return patch
  return Object.fromEntries(Object.entries(patch).filter(([key]) => !d.silent!.includes(key)))
}
