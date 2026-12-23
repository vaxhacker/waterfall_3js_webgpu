import takes from './pan-ford-takes.json'
import { readRecording } from './recording-shelf'

// Finger-played low strings of a hollowbody bass, from Karoryfer's Black And
// Blue Basses (CC0). build/pan-ford-takes.mjs prepares them.

export type Stroke = 'full' | 'stopped'
/** Seconds from the start of a take to its end, with the string already
 * moving under the finger for the first 28 ms. */
export const takeSeconds = { full: 2.12, stopped: 0.56 } as const satisfies Record<Stroke, number>

/** The lowest string. Every note stays in the twelve semitones from here. */
export const lowestHz = 440 * 2 ** (-46 / 12)
/** Which recording plays each of them. None is retuned by more than one. */
const strings = ['b', 'b', 'd', 'd', 'd', 'e', 'e', 'g', 'g', 'a', 'a', 'a'] as const
const recorded = { b: 0, d: 3, e: 5, g: 8, a: 10 } as const
type Pitch = keyof typeof recorded

const names = takes.map(({ file }) => file)
const variants = (pitch: Pitch, stroke: Stroke) => names.filter(name => name.startsWith(`${pitch}-${stroke}-`))

/** The recordings of one deck. A pitch is fetched when a phrase first needs
 * it, all takes together, and then stays for as long as the audio runs. */
const libraries = new WeakMap<BaseAudioContext, Map<string, Promise<AudioBuffer>>>()
export function bassTakes(ctx: BaseAudioContext) {
  const shared = libraries.get(ctx) ?? new Map<string, Promise<AudioBuffer>>()
  libraries.set(ctx, shared)
  let closed = false
  const loaded = new Map<string, AudioBuffer>()
  const waiting = new Set<Promise<unknown>>()
  function read(name: string) {
    let buffer = shared.get(name)
    if (!buffer) {
      // Other decks may want the same take, so a closing deck leaves it be.
      buffer = readRecording('pan-ford', name, new AbortController().signal, ctx, 'flac')
      buffer.catch(() => shared.delete(name))
      shared.set(name, buffer)
    }
    return buffer
  }
  async function prepare(pitch: Pitch) {
    await Promise.all(names.filter(name => name.startsWith(`${pitch}-`)).map(async name => {
      if (loaded.has(name)) return
      try {
        const buffer = await read(name)
        if (!closed) loaded.set(name, buffer)
      } catch (error) {
        console.warn(error)
      }
    }))
  }
  const asked = new Set<Pitch>()
  return {
    get ready() { return Promise.all(waiting) },
    /** Fetch what these notes need. */
    want(semitones: Iterable<number>) {
      for (const semitone of semitones) {
        const pitch = strings[semitone]!
        if (asked.has(pitch)) continue
        asked.add(pitch)
        const job = prepare(pitch).finally(() => waiting.delete(job))
        waiting.add(job)
      }
    },
    /** `turn` goes round the takes, so a repeated note is another pluck. */
    find(semitone: number, stroke: Stroke, turn: number) {
      const pitch = strings[semitone]!, choice = variants(pitch, stroke)
      const buffer = loaded.get(choice[turn % choice.length]!)
      return buffer && { buffer, rate: 2 ** ((semitone - recorded[pitch]) / 12) }
    },
    close() { closed = true },
  }
}
