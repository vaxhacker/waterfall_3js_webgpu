import { draw } from '@waterfallsim/studio/scene/note'
import { scriptureCuts, type ScriptureScene } from '@waterfallsim/studio/scene/scripture-design'
import { landingIndex, scriptureLine, wordMarks } from '@waterfallsim/studio/scene/scripture-words'

/** Settings that decide where the words of a line fall. */
export type CadenceScene = Pick<ScriptureScene, 'audioTempo' | 'audioSwing' | 'scriptureWords' | 'audioScripturePitch' |
  'audioScriptureLand' | 'audioScriptureCadence' | 'audioScripturePull' | 'audioScriptureTurns'>

/** One slice of the recording, played in one go. */
export interface Part {
  kind: 'word' | 'again' | 'stutter' | 'closing' | 'rest'
  /** Its first and last word. */
  word: number
  last: number
  /** Seconds of the recording: the cut, the moment to put on the beat, the end
   * of the voice, and the end with what the room adds. */
  from: number
  beat: number
  end: number
  to: number
  /** Sixteenth notes from the landing word to this one. */
  at: number
  level: number
  /** −1 replies from the other side. */
  side: 1 | -1
}
/** One line laid over the scene's bars. All times are in sixteenth notes from
 * the first beat of the bar that the landing word falls on. */
export interface Score {
  parts: readonly Part[]
  start: number
  /** The end of the line itself, before any closing words are repeated. */
  close: number
  end: number
}

const bar = 16
const eighths = [0, 2, 4, 6, 8, 10, 12, 14]
const patterns = [
  eighths,
  [0, 3, 6, 8, 11, 14],
  Array.from({ length: 12 }, (_, i) => i * 4 / 3),
  [0, 4, 8, 12],
  eighths,
]
const callAndAnswer = 4
// The room rings for a moment after a word that a pause follows.
const ring = .12

/** The place in the pattern nearest to a time, in one direction from a limit. */
function slot(pattern: readonly number[], swing: number, near: number, limit: number, direction: 1 | -1) {
  const allowed = (x: number) => (x - limit) * direction > -1e-6
  const first = Math.floor((allowed(near) ? near : limit) / bar)
  let best = limit, cost = Infinity
  for (let n = first - 1; n <= first + 1; n++) {
    for (const step of pattern) {
      const x = n * bar + step + (step % 2 === 1 ? swing : 0)
      // A word midway between two places goes to the stronger one.
      // Between unswung steps 0 and 2 the costs cross at t − .6 = 2 − t. The beat
      // still wins at 1.29 sixteenths, but 1.31 goes to step 2. The .6 bonus moves
      // the boundary by half that much.
      const pull = Math.abs(x - near) - (step % 4 === 0 ? .6 : 0)
      if (allowed(x) && pull < cost) {
        best = x
        cost = pull
      }
    }
  }
  return best
}

type Item = Omit<Part, 'at'> & {
  /** Rests asked for before it, in sixteenth notes. */
  wait: number
  /** Copies of the start of the word before it, and how far apart. */
  stutters: number
  every: number
}

/** Lay one line over the bars. The same reading, seed and settings always give
 * the same score, on every deck, in every replay and in a file. */
export function composeLine(cut: number, seed: number, s: CadenceScene): Score {
  const line = scriptureLine(cut)
  const { words, starts, beats, ends, joins } = line
  const marks = wordMarks(s.scriptureWords, cut)
  const count = words.length
  const seconds = scriptureCuts[cut]!.seconds
  const tick = 15 / s.audioTempo
  // Seconds of the recording in one sixteenth note at this pitch.
  // A sixteenth lasts 60 / (4 × BPM) seconds. Raising pitch an octave doubles
  // playback speed, so at 120 BPM a 125 ms slot fits 250 ms of recorded speech.
  const span = tick * 2 ** (s.audioScripturePitch / 12)
  const land = landingIndex(line, marks, s.audioScriptureLand)
  const state = (word: number) => marks.states[word] ?? 0

  // Words that run together move together. A marked word has to stand alone.
  const items: Item[] = []
  for (let i = 0; i < count;) {
    let j = i + 1
    while (j < count && joins.has(j) && !state(j) && !state(j - 1)) j++
    const last = j - 1
    // The heaviest word of a group sets its beat, and the landing word always does.
    let lead = i
    for (let k = i; k < j; k++)
      if (k === land || (lead !== land && weight(words[k]!) > weight(words[lead]!))) lead = k
    items.push({
      kind: state(i) === 2 ? 'rest' : 'word', word: i, last,
      from: starts[i]!, beat: beats[lead]!, end: ends[last]!,
      to: Math.min(ends[last]! + ring, starts[j] ?? seconds),
      level: 1, side: 1, wait: 0, stutters: 0, every: 1,
    })
    i = j
  }
  const home = items.findIndex(item => item.word <= land && item.last >= land)
  const length = (item: Item) => (item.end - item.from) / span
  const repeated = new Set(items.filter(item => state(item.word) === 1))

  // Changes. Each has its own draw, so moving one dial never reshuffles the rest.
  const amount = s.audioScriptureTurns / 100
  const chance = (channel: number) => draw(seed, cut, channel)
  const open = items.filter((item, i) => i > 0 && item.kind === 'word' && !repeated.has(item) && letterCount(item) > 3)
  const choose = (channel: number, from: Item[]) => from[Math.floor(chance(channel) * from.length)]
  if (chance(1) < amount * .6) {
    const again = choose(2, open.filter(item => length(item) < 7))
    if (again) repeated.add(again)
  }
  if (chance(3) < amount * .5) {
    const stutter = choose(4, open.filter(item => !repeated.has(item) && startsClean(item)))
    if (stutter) {
      // The copy runs into the vowel, so the consonant is whole.
      stutter.every = (stutter.beat - stutter.from + .09) / span <= 1 ? 1 : 2
      stutter.stutters = chance(5) < .5 ? 2 : 3
    }
  }
  if (chance(6) < amount * .5) {
    const pause = items[home > 0 ? home : items.length - 1]!
    pause.wait += chance(7) < .7 ? 4 : 8
  }
  const cadence = Math.round(s.audioScriptureCadence)
  const pattern = patterns[cadence] ?? eighths
  if (cadence === callAndAnswer && items.length > 1) {
    // Split at the longest pause. An even split wins over a slightly longer one.
    let split = 1, best = -Infinity
    for (let i = 1; i < items.length; i++) {
      const middle = Math.abs(i / items.length - .5)
      // The penalty has units of seconds. A split after a quarter of the groups
      // needs 1.2 × .25 = .30 s more silence to tie a split at halfway.
      const score = items[i]!.from - items[i - 1]!.end - 1.2 * middle
      if (score > best) { best = score; split = i }
    }
    items[split]!.wait += 8
    for (const item of items.slice(split)) item.side = -1
  }

  // Say a repeated group again straight after itself.
  const sequence = items.flatMap(item => repeated.has(item)
    ? [item, { ...item, kind: 'again' as const, wait: 0, stutters: 0, level: .9 }] : [item])
  const anchor = sequence.indexOf(items[home]!)
  const placed = place(sequence, anchor, pattern, s.audioSwing / 100, span, s.audioScripturePull / 100)

  const parts: Part[] = []
  for (const [i, { wait: _wait, stutters, every, ...item }] of sequence.entries()) {
    const at = placed[i]!
    for (let n = stutters; n > 0; n--) parts.push({
      ...item, kind: 'stutter', at: at - n * every, last: item.word, level: .62 + .08 * (stutters - n),
      end: item.beat + .075, to: item.beat + .1,
    })
    parts.push({ ...item, at })
  }
  const tail = (part: Part) => part.at + (part.end - part.beat) / span
  const close = tail(parts.at(-1)!)
  // The closing words come round again, half a bar or a bar later, and lie
  // over the opening echoes. An answer is quieter and comes from the other side.
  const answer = chance(9) < .5
  if (chance(8) < amount * .9) {
    const closing = parts.slice(-1)
    const before = parts.at(-2)
    if (before?.kind === 'word' && closing[0]!.kind === 'word' && letterCount(closing[0]!) < 5) closing.unshift(before)
    const first = closing[0]!
    const begin = first.at - (first.beat - first.from) / span
    const every = 8 * Math.ceil((close - begin + 1) / 8)
    const times = chance(10) < amount * .6 ? 2 : 1
    if (closing.every(part => part.kind !== 'rest')) for (let n = 1; n <= times; n++)
      for (const part of closing) parts.push({
        ...part, kind: 'closing', at: part.at + n * every, level: (answer ? .5 : .7) ** n,
        side: answer ? -part.side as 1 | -1 : part.side,
      })
  }
  const first = parts[0]!
  return { parts, start: first.at - (first.beat - first.from) / span, close, end: tail(parts.at(-1)!) }

  function letterCount(item: { word: number; last: number }) {
    return Math.max(...words.slice(item.word, item.last + 1).map(weight))
  }
  function startsClean(item: Item) {
    return !joins.has(item.word) && item.beat === beats[item.word] && item.beat - item.from + .09 < 2 * span
  }
}

const small = new Set('and the a an of to in at for as that thy my their it he i was were is be shall will upon unto'.split(' '))
/** Roughly how much stress a word takes. */
function weight(word: string) {
  const plain = word.toLowerCase().replace(/[^a-z]/g, '')
  return small.has(plain) ? 0 : plain.length
}

/** Walk out from the landing word in both directions. Neighbours keep the
 * reader's distance as nearly as the pattern allows, and never overlap. */
function place(items: readonly Item[], anchor: number, pattern: readonly number[], swing: number, span: number, pull: number) {
  const lead = (item: Item) => (item.beat - item.from) / span
  const tail = (item: Item) => (item.end - item.beat) / span
  const spoken: number[] = [], aligned: number[] = []
  spoken[anchor] = aligned[anchor] = 0
  const gap = (a: Item, b: Item) => {
    const room = b.wait + b.stutters * b.every
    const least = tail(a) + lead(b) + room
    // A repeat has no distance of its own in the recording.
    return { least, natural: Math.max(least, (b.word > a.word ? (b.beat - a.beat) / span : 0) + room) }
  }
  for (let i = anchor + 1; i < items.length; i++) {
    const { least, natural } = gap(items[i - 1]!, items[i]!)
    spoken[i] = spoken[i - 1]! + natural
    aligned[i] = slot(pattern, swing, aligned[i - 1]! + natural, aligned[i - 1]! + least, 1)
  }
  for (let i = anchor - 1; i >= 0; i--) {
    const { least, natural } = gap(items[i]!, items[i + 1]!)
    spoken[i] = spoken[i + 1]! - natural
    aligned[i] = slot(pattern, swing, aligned[i + 1]! - natural, aligned[i + 1]! - least, -1)
  }
  // Subtract two successive positions and the gap itself becomes (1 − pull) ×
  // spoken gap + pull × aligned gap. Both leave room for the same tail, lead and
  // repeats, so every intermediate pull does too, within slot's tolerance.
  return spoken.map((x, i) => x + (aligned[i]! - x) * pull)
}

/** The bar that a line starts in and the one it ends before. */
export function scoreBars({ start, end }: Pick<Score, 'start' | 'end'>) {
  // The tolerance is in bars. A lead of .00001 sixteenths fits in the rounding
  // margin (16 × 10⁻⁶), while .00002 already buys a whole pickup bar.
  return [Math.floor(start / bar + 1e-6), Math.max(1, Math.ceil(end / bar - 1e-6))] as const
}
