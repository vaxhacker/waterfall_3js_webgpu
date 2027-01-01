import { belowFullScale, midiPan, mixChannel } from '@waterfallmusic/sdk/devices/stereo-pan'
import { guitarBypassed } from '@waterfallmusic/sdk/guitar/devices'
import { recording } from '@waterfallmusic/sdk/devices/tape'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import { defaultsFor, deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { chainCycles, type MidiChain } from '@waterfallmusic/sdk/midi-effects'
import {
  inputNotes,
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
  /** Live balance of pre-rendered detector endpoints. */
  envelope?: 'quiet' | 'peak'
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
type Render = { key: string; passes: Stereo[]; bytes: number; used: boolean; pads?: number }
// Only the transport supplies its previous voices. A key does not keep a
// buffer alive, and public renders and exports never borrow a player's PCM.
const playbackKeys = new WeakMap<AudioBuffer, string>()
const padBanks = new WeakMap<readonly Source[], number>()
let nextBank = 0
/** Only loaded pads override the bundled recordings. Keep all 16 stable IDs.
 * The immutable bank changes when a pad is replaced, trimmed or cleared. */
function linkedPads(song: MusicProject, fallback: readonly Source[]) {
  const bank = song.rackPadSources
  if (!bank?.length) return
  let version = padBanks.get(bank)
  if (version === undefined) {
    version = ++nextBank
    padBanks.set(bank, version)
  }
  const sources = fallback.map(original => bank.find(x => x.id === original.id) ?? original)
  return { sources, version }
}
let rackSounds: readonly Source[] | undefined
const renders = new WeakMap<MusicProject, Map<string, Render>>()

/** Cache dry instrument signals only. A mix edit reuses them, but every
 * effect still sees the current audio. One render too big to
 * keep is made again, rather than pushing all the others out. */
function remember(slots: Map<string, Render>, slot: string, render: Render) {
  slots.delete(slot)
  // The next pass visits channels in the same order. Evicting its first
  // entry to admit the last can turn every subsequent lookup into a miss.
  let bytes = render.bytes
  for (const entry of slots.values()) bytes += entry.bytes
  if (bytes > roomForRenders) return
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

/** An instrument starts each pass from rest, but a WF-33 or Sampler part can be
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
/** Settle the sound of WF-33 or the Sampler. An attack that follows silence is
 * no fault of the loop, so it loses no more than the level heard just before. */
function settleReceiver(pass: Float32Array) {
  if (runsOn(pass)) return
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
  const { bars = 1, part } = frame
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
  // At the latest that sound comes in after `first`.
  const from = Math.min(again.length + 1, (since * frame.rate) / size)
  const passes = Math.max(1, settling(d, patch, frame, size, seam, from) - again.length)
  // The unheard passes sound like the ones that repeat, on whole frames.
  const unheard = { left: frame.left.subarray(0, size), right: frame.right.subarray(0, size) }
  const plan = [
    ...earlier.map(lap => ({ score: lap as Score, sound: lap as Stereo })),
    ...again.map(sound => ({ score: frame as Score, sound })),
    ...Array.from({ length: passes }, (_, n) => ({ score: frame as Score, sound: n ? unheard : first })),
    { score: frame as Score, sound: frame as Stereo },
  ]
  const starts = [0]
  for (const { sound } of plan) starts.push(starts.at(-1)! + sound.left.length)
  const start = starts.at(-2)!
  const run = { left: new Float32Array(starts.at(-1)!), right: new Float32Array(starts.at(-1)!) }
  const perFrame = frame.tempo / (15 * frame.rate)
  const each = <T extends { at: number }>(read: (score: Score) => readonly T[]) =>
    plan.flatMap(({ score }, n) =>
      n ? read(score).map(e => ({ ...e, at: e.at + starts[n]! * perFrame })) : read(score),
    )
  plan.forEach(({ sound }, n) => {
    for (const side of ['left', 'right'] as const) run[side].set(sound[side], starts[n]!)
  })
  d.render!(patch, {
    ...frame,
    ...run,
    open: true,
    starts: starts.slice(0, -1),
    heard: earlier.length + again.length + 1,
    length: start * perFrame + frame.length,
    bars: bars * plan.length,
    notes: each(score => score.notes),
    controls: each(score => score.controls),
  })
  const span = (n: number) => ({
    left: run.left.subarray(starts[n]!, starts[n + 1]!),
    right: run.right.subarray(starts[n]!, starts[n + 1]!),
  })
  plan.forEach(({ sound }, n) => {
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
function settling(d: Device, patch: Patch, frame: AudioFrame, size: number, seam: number, from = 0) {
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
function tile(buffer: AudioBuffer, starts: readonly number[], own: number, rounds: number, loop: boolean) {
  const once = starts.length - 1
  const cycles = loop ? Math.ceil(once / rounds) : 0
  const frame = (pass: number) => Math.round(pass * own * rate)
  const last = frame(cycles * rounds)
  const length = last + Math.ceil(rounds * own * rate)
  const long = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: rate })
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
function processorsOf(chain: MidiChain, channel: number, targets?: ReadonlySet<string>) {
  // A completely dry insert must not force a new loop join or sum the dry buses.
  return chain.order.filter(id => {
    const patch = chain.patches?.[id]
    if (chain.bypassed.includes(id) || !deviceBank.get(id)?.render) return false
    // A routed mix can leave the dry endpoint later in the same phrase.
    if (targets?.has(channel + ':chain:' + id)) return true
    if (id === 'bufferbend' && patch?.mode === 0 && patch.amount === 0) return false
    return !guitarBypassed(id, patch)
  })
}
const patchOf = (chain: MidiChain, id: string) => chain.patches?.[id] ?? defaultsFor(deviceBank.get(id)!)
const cacheOf = (song: MusicProject) => {
  const cache = renders.get(song) ?? new Map<string, Render>()
  renders.set(song, cache)
  return cache
}

/** Keep one signal per receiver through the effect chain: WF-33, the sampler and
 * the instruments of the chain. Each has an effect chain to itself. */
export function renderDevices(
  song: MusicProject,
  _sources: MusicProject,
  parts: RenderedPart[],
  loop = false,
  lap?: Lap,
  previous?: readonly RenderedPart[],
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
    const processors = processorsOf(chain, channel, sequence.modTargets)
    const effects = processors.some(id => deviceBank.get(id)!.kind === 'effect')
    // Without an effect the sampler's own buffer is what repeats. WF-33 already
    // brings its release along in a part of its own.
    if (loop && !effects)
      for (const item of parts)
        if (item.channel === channel && item.source === 'Grains')
          for (const side of [0, 1]) settleReceiver(item.buffer.getChannelData(side))
    if (!processors.length) continue
    const { first: _, ...score } = sequence.score(channel)
    const inputs: RenderedPart[] = []
    // An effect on a recording or a receiver hears the whole cycle.
    const fed = parts.some(item => item.channel === channel)
    if (effects)
      for (let index = parts.length - 1; index >= 0; index--)
        if (parts[index]!.channel === channel) inputs.push(...parts.splice(index, 1))
    const take = { score, inputs, fed }
    if (
      lap &&
      processors.some(id => {
        const d = deviceBank.get(id)!
        return (!score.part && d.followsLaps) || d.carries?.(patchOf(chain, id))
      })
    )
      lap.takes.set(channel, take)
    else parts.push(...renderChannel(song, channel, processors, [take], loop, fed, lap, previous))
  }
  return parts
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
export function renderLaps(song: MusicProject, laps: readonly Lap['takes'][]): RenderedPart[] {
  return [...laps[0]!.keys()].flatMap(channel => {
    const takes = laps.map(lap => lap.get(channel)!)
    while (takes.length > 1 && sameTake(takes.at(-2)!, takes.at(-1)!)) takes.pop()
    return renderChannel(
      song,
      channel,
      processorsOf(song.sequence.chain(channel), channel, song.sequence.modTargets),
      takes,
      true,
      takes[0]!.fed,
    )
  })
}

/** These instruments render a whole phrase with one patch. Keep their
 * filter and note history intact by rendering a few complete passes and
 * blending between them, instead of restarting a voice at each LFO tick.
 * A steady source still needs only one pass. */
function voiceMotion(song: MusicProject, channel: number, d: Device, patch: Patch, seconds: number) {
  const uid = channel + ':chain:' + d.id
  const sample = song.sequence.modulation(uid)
  if (!sample) return
  const keys = [...new Set(song.modRoutes.filter(row => row.uid === uid).map(row => row.key))].filter(key =>
    Object.hasOwn(patch, key),
  )
  if (!keys.length) return
  const count = Math.min(2400, Math.ceil(seconds * 60))
  const input = Object.fromEntries(keys.map(key => [key, patch[key]!]))
  const values = Array.from({ length: count }, (_, i) => {
    const position = sample(uid, input, (i * seconds) / count)
    return keys.map(key => position[key]!)
  })
  // Normalize each dial by its travel so a frequency cannot drown out gain.
  const ranges = keys.map((_, i) => {
    const column = values.map(row => row[i]!)
    return Math.max(...column) - Math.min(...column) || 1
  })
  const distance = (a: number[], b: number[]) =>
    a.reduce((sum, v, i) => sum + ((v - b[i]!) / ranges[i]!) ** 2, 0)
  const anchors = [values[0]!]
  const nearest = values.map(row => distance(row, anchors[0]!))
  // Up to four distinct renders regardless of the duration or LFO rate.
  while (anchors.length < 4) {
    const far = Math.max(...nearest)
    if (!far) break
    const point = values[nearest.indexOf(far)]!
    anchors.push(point)
    values.forEach((row, i) => {
      nearest[i] = Math.min(nearest[i]!, distance(row, point))
    })
  }
  const patches = anchors.map(row => ({
    ...patch,
    ...Object.fromEntries(keys.map((key, i) => [key, row[i]!])),
  }))
  const weights = values.map(row => {
    const sorted = anchors
      .map((point, i) => ({ i, gap: Math.sqrt(distance(row, point)) }))
      .sort((a, b) => a.gap - b.gap)
    const a = sorted[0]!,
      b = sorted[1]
    const result = anchors.map(() => 0)
    result[a.i] = b ? b.gap / (a.gap + b.gap) : 1
    if (b) result[b.i] = 1 - result[a.i]!
    return result
  })
  const render = (_: Patch, f: AudioFrame) => {
    if (patches.length === 1) return d.render!(patches[0]!, f)
    const size = f.left.length
    const blank = () => ({ left: new Float32Array(size), right: new Float32Array(size) })
    const input = d.kind === 'effect' ? { left: f.left.slice(), right: f.right.slice() } : undefined
    const pass = blank()
    const opening = f.opening && blank()
    const result = { ...f, ...pass, ...(opening && { opening }) }
    f.left.fill(0)
    f.right.fill(0)
    const period = seconds * f.rate
    f.opening?.left.fill(0)
    f.opening?.right.fill(0)
    const offset = f.part
      ? ((((f.part.first % f.part.cycle) + f.part.cycle) % f.part.cycle) * period) / f.part.cycle
      : 0
    patches.forEach((p, n) => {
      for (const side of ['left', 'right'] as const) {
        if (input) pass[side].set(input[side])
        else pass[side].fill(0)
        opening?.[side].fill(0)
      }
      d.render!(p, result)
      for (let i = 0; i < size; i++) {
        const step = ((i + offset) * count) / period
        const start = Math.floor(step)
        const a = weights[start % count]![n]!
        const b = weights[(start + 1) % count]![n]!
        const gain = a + (b - a) * (step - start)
        f.left[i] = f.left[i]! + pass.left[i]! * gain
        f.right[i] = f.right[i]! + pass.right[i]! * gain
        if (f.opening && opening) {
          f.opening.left[i] = f.opening.left[i]! + opening.left[i]! * gain
          f.opening.right[i] = f.opening.right[i]! + opening.right[i]! * gain
        }
      }
    })
  }
  return { device: { ...d, render }, key: [keys, values] }
}

function renderChannel(
  song: MusicProject,
  channel: number,
  processors: readonly string[],
  takes: readonly Take[],
  loop: boolean,
  fed: boolean,
  lap?: Lap,
  previous?: readonly RenderedPart[],
): RenderedPart[] {
  const { sequence } = song
  const cache = cacheOf(song)
  const part = sequence.channel(channel, true, sequence.songTime(0))
  const chain = sequence.chain(channel)
  const mix = sequence.modulation(channel + ':mixer')
  const moving = processors.some(id => sequence.modulation(channel + ':chain:' + id))
  // The last lap repeats. It alone can be shorter than the cycle of the song.
  const several = takes.length > 1
  const whole = takes.at(-1)!.score
  // Identical bars can advance to different drum slices.
  const complete = moving || !!mix || fed || several || processors.some(id => deviceBank.get(id)!.followsLaps)
  const own = complete ? whole : ownScore(whole, sequence.stepBars, chain)
  // Play repeats a channel at its own length, so the chosen bars have their place in that.
  const { part: cut } = whole
  // One that runs on plays laps with notes of their own in one go with the whole song.
  const late = cut?.laps && processors.some(id => deviceBank.get(id)!.carries?.(patchOf(chain, id)))
  const all = cut && sequence.songScore(channel)
  const cycle = (all && !complete && !late && ownScore(all, sequence.stepBars, chain).bars) || cut?.cycle
  // Two of them can have the same notes and still sound unlike each other in Play.
  const score = cut && cycle && (own.bars ?? 1) % cycle ? whole : own
  const scores = takes.map((take, i) => (i < takes.length - 1 ? take.score : score))
  const place = cut && cycle && { part: { ...cut, first: cut.first % cycle, cycle } }
  const rounds = (whole.bars ?? 1) / (score.bars ?? 1)
  const seconds = sequence.seconds / rounds
  const gain = (part.expression * part.volume) / (127 * 127)
  const placed = midiPan(part.pan)
  const moved = part.pan !== 64
  rackSounds ??= Object.freeze(Array.from({ length: 16 }, (_, i) => recording(i + 1)))
  const linked = chain.samplerPads?.length ? linkedPads(song, rackSounds) : undefined
  const bankOf = (id: string) => (linked && chain.samplerPads?.includes(id) ? linked : undefined)
  const length = Math.ceil(rate * seconds)
  // A channel that repeats within the cycle runs on there in an export too.
  const cyclic = loop || rounds > 1
  const frames = scores.map(notes => ({
    ...notes,
    ...place,
    scheduled: true,
    loop: cyclic,
    rate,
    root: song.receiver.tuning,
    // The panel has this same identity. An export uses a separate project.
    player: song.clips?.events,
    sources: rackSounds!,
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
    cyclic ? (deviceBank.get(id)!.carries?.(patchOf(chain, id), several ? undefined : frame) ?? 0) : 0
  // Only Synth has instruments that can carry tails into the next lap.
  // Other buses need a first pass of their own when an effect runs on.
  const flows = processors.some(id => deviceBank.get(id)!.kind === 'effect' && seamOf(id))
  const ringsOn = (id: string) => cyclic && !!deviceBank.get(id)!.rings
  const rings = flows || processors.some(id => ringsOn(id) || seamOf(id))
  // Chosen bars have as many passes as the song has in Play, however short they are.
  const cycleFrame = songOf(frame)
  const cycleSeconds = (seconds * cycleFrame.length) / frame.length
  /** Seconds until all delays of one device have returned once. */
  const due = (id: string) => {
    const d = deviceBank.get(id)!
    return seamOf(id) ? ((d.due ?? d.settles)?.(patchOf(chain, id), cycleFrame) ?? 0) : 0
  }
  /** The passes with the last notes that are heard before one can repeat. */
  const heardIn = (wait: number, seam: number) => passesFor(wait / cycleSeconds, seam / cycleSeconds)
  // Every effect waits for what the devices before it still hold back.
  // Instruments do not hear each other.
  const wait = processors.reduce(
    (sum, id) => (deviceBank.get(id)!.kind === 'effect' ? sum + due(id) : Math.max(sum, due(id))),
    0,
  )
  // The laps with notes of their own, and then the first passes of the last one.
  const once = takes.length - 1 + heardIn(wait, Math.max(...processors.map(seamOf)))
  // Every lap starts on a whole frame, the same one as in playback.
  const starts = Array.from({ length: once + 1 }, (_, i) => Math.round(i * seconds * rate))
  const signals = new Map<Bus, { buffer: AudioBuffer; passes: Stereo[]; lead: number }>()
  // One pass for each lap that is heard once, and then the one that repeats.
  const signal = (source: Bus) => {
    let output = signals.get(source)
    if (!output) {
      const lead = several || (rings && (flows || source === 'Synth')) ? starts.at(-1)! : 0
      const buffer = new AudioBuffer({ length: lead + length, numberOfChannels: 2, sampleRate: rate })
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
  takes.forEach(({ inputs }, n) => {
    for (const { source, buffer } of inputs) {
      const { passes } = signal(source)
      // The repeating pass hears the same as the last lap.
      const heard = n < takes.length - 1 ? passes.slice(n, n + 1) : passes.slice(n)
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
  const runOn = (d: Device, params: Patch, passes: readonly Stereo[], seam: number, since = 0) => {
    const own = takes.length - 1
    const first = passes.length - 2
    const sources = bankOf(d.id)?.sources ?? frame.sources
    const earlier = pressed.slice(0, own).map((lap, i) => ({ ...lap, sources, ...passes[i]! }))
    const again = passes.slice(own, first)
    const repeats = { ...frame, sources, ...passes[first + 1]! }
    renderOn(d, params, repeats, passes[first]!, seam, earlier, again, since)
  }
  // The buses whose sound now runs on from the first pass into the next.
  const ringing = new Set<Bus>()
  // Seconds until all delays on the way to a bus have returned, as far as it has come.
  const settled = new Map<Bus, number>()
  // A sound fades once, after its last effect, so every effect hears all of it.
  // Where instruments ring, each needs to end cleanly before they are summed.
  const last = processors.findLastIndex(id => deviceBank.get(id)!.kind === 'effect')
  for (const [index, id] of processors.entries()) {
    const params = patchOf(chain, id)
    const model = deviceBank.get(id)!
    const motion = moving && voiceMotion(song, channel, model, params, cycleSeconds)
    const d = (motion && motion.device) || model
    const ends = cyclic && (rings || index >= last)
    const seam = seamOf(id)
    if (d.kind === 'effect') {
      for (const [source, { passes }] of signals) {
        if (seam) {
          ringing.add(source)
          const since = settled.get(source) ?? 0
          runOn(d, params, passes, seam, since)
          settled.set(source, since + (d.settles?.(params, cycleFrame) ?? 0))
          continue
        }
        if (frame.part)
          renderBars(d, params, { ...frame, ...passes.at(-1)! }, frame.part, passes.slice(0, -1))
        else
          for (const [n, pass] of passes.entries()) d.render!(params, { ...(pressed[n] ?? frame), ...pass })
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
    const slot = channel + '/' + id + (lap && !lap.last ? '/' + lap.index : '')
    const prior = d.followsLaps && cut?.first ? all : undefined
    const key = JSON.stringify([
      heard(d, params),
      scores,
      frame.root,
      cyclic,
      ends,
      prior,
      motion && motion.key,
    ])
    let dry = cache.get(slot)
    const bank = bankOf(id)
    if (dry) dry.used = true
    // One independent instrument, with no effects, extra laps, tails or
    // external sources. Its final signal depends only on the dry render,
    // the exact duration and the channel's gain and stereo placement.
    if (
      previous &&
      !mix &&
      processors.length === 1 &&
      d.kind === 'instrument' &&
      !fed &&
      !linked &&
      !lap &&
      !several &&
      !cut &&
      !rings &&
      rounds === 1
    ) {
      const signature = JSON.stringify([id, length, gain, part.pan, key])
      const old = previous.find(p => p.channel === channel && p.source === 'Synth')
      if (old && playbackKeys.get(old.buffer) === signature) return [old]
      playbackKeys.set(signal('Synth').buffer, signature)
    }
    if (dry?.key !== key || dry.pads !== bank?.version) {
      const blank = (size: number): Stereo => ({
        left: new Float32Array(size),
        right: new Float32Array(size),
      })
      let passes: Stereo[]
      if (seam) {
        // Only its own delays count here, or an edit to an effect would render it again.
        const own = starts.slice(0, takes.length - 1 + heardIn(due(id), seam))
        passes = [...own.map((start, i) => blank(starts[i + 1]! - start)), blank(length)]
        runOn(d, params, passes, seam)
      } else {
        const follow = both && !frame.part && d.followsLaps
        const played = frames.map((lap, i) => {
          const next = follow && scores[i + 1]
          if (i && scores[i] === scores[i - 1] && (!next || next === scores[i])) return undefined
          const pass = blank(length)
          const opening = both ? blank(length) : undefined
          renderPass(d, params, prior, {
            ...lap,
            sources: bank?.sources ?? lap.sources,
            ...pass,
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
      dry = { key, passes, bytes, used: true, ...(bank && { pads: bank.version }) }
      remember(cache, slot, dry)
    }
    for (const [n, { left, right }] of signal('Synth').passes.entries()) {
      const input = dry.passes[Math.min(n, dry.passes.length - 1)]!
      if (mix) {
        mixChannel(sequence, channel, rate, { left, right }, input)
        continue
      }
      for (let i = 0; i < left.length; i++) {
        const l = input.left[i]! * gain
        const r = input.right[i]! * gain
        const toLeft = l * placed.left[0] + r * placed.right[0]
        const toRight = l * placed.left[1] + r * placed.right[1]
        left[i] = left[i]! + (moved ? belowFullScale(toLeft) : toLeft)
        right[i] = right[i]! + (moved ? belowFullScale(toRight) : toRight)
      }
    }
  }
  return Array.from(signals, ([source, signal]) => {
    const own = signal.lead ? starts : [0]
    const { buffer, starts: laps } =
      rounds > 1 ? tile(signal.buffer, own, seconds, rounds, loop) : { buffer: signal.buffer, starts: own }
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
