import phrases from './scripture-phrases.json'
import { scriptureCuts } from '@waterfallsim/studio/scene/scripture-design'

/** The words of one reading, with times in seconds of the recording. */
export interface ScriptureLine {
  text: string
  words: string[]
  /** The quietest place to cut before each word. */
  starts: number[]
  /** The moment each word is felt, which is the vowel it stresses. */
  beats: number[]
  /** Where its voice stops. The room can ring a little longer. */
  ends: number[]
  /** Words that run on from the one before, or lean on it like "the". */
  joins: ReadonlySet<number>
  /** The words of the title, or the longest word. */
  subject: number[]
}

export const letters = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, '')
const lines = new Map<number, ScriptureLine>()

export function scriptureLine(index: number): ScriptureLine {
  const known = lines.get(index)
  if (known) return known
  const cut = scriptureCuts[index]
  if (!cut) throw new RangeError('Missing reading')
  const { text, starts, beats, ends, joins } = phrases[cut.file as keyof typeof phrases]
  const words = text.split(/\s+/)
  const plain = words.map(letters)
  const name = new Set(cut.title.split(/\s+/).map(letters))
  const subject = plain.flatMap((w, i) => name.has(w) && w.length > 2 ? [i] : [])
  if (!subject.length) subject.push(plain.reduce((best, w, i) => w.length > plain[best]!.length ? i : best, 0))
  const line = { text, words, starts, beats, ends, joins: new Set<number>(joins), subject }
  lines.set(index, line)
  return line
}

export const wordStates = ['Play', 'Repeat', 'Rest'] as const
/** What one reading's words were set to. */
export interface WordMarks {
  /** The picked landing word. Without one it is the title word. */
  land?: number | undefined
  /** An index of wordStates for each word. Missing words play. */
  states: readonly number[]
}

/** The word number on the bar, counted from zero. Until a word is picked,
 * the last word of the title lands there. */
export function landingIndex(line: ScriptureLine, marks: WordMarks, choice: number) {
  const landing = Math.round(choice), last = line.words.length - 1
  return Math.min(last, landing === 0 ? 0 : landing === 1 ? last : marks.land ?? line.subject.at(-1)!)
}

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
/** One group of letters for each reading that was changed, split by dots: the
 * reading, the picked word or A for none, then three words to a letter. */
export function writeWords(marks: ReadonlyMap<number, WordMarks>) {
  return [...marks].sort(([a], [b]) => a - b).flatMap(([cut, { land, states }]) => {
    let text = ''
    for (let i = 0; i < states.length; i += 3)
      text += alphabet[(states[i] ?? 0) << 4 | (states[i + 1] ?? 0) << 2 | (states[i + 2] ?? 0)]
    text = text.replace(/A+$/, '')
    return text || land !== undefined ? [alphabet[cut]! + alphabet[land === undefined ? 0 : land + 1]! + text] : []
  }).join('.')
}

/** Refuses anything this app would not have written. */
export function readWords(text: unknown): Map<number, WordMarks> {
  if (typeof text !== 'string') throw Error('Invalid SCRIPTURE words')
  const marks = new Map<number, WordMarks>()
  if (!text) return marks
  for (const part of text.split('.')) {
    const [cut, land, ...rest] = Array.from(part, char => alphabet.indexOf(char)) as [number, number, ...number[]]
    const count = scriptureCuts[cut] ? scriptureLine(cut).words.length : 0
    const states = rest.flatMap(n => [n >> 4, n >> 2 & 3, n & 3])
    if (!(land >= 0 && land <= count) || states.some((state, i) => state < 0 || state > (i < count ? 2 : 0)))
      throw Error('Invalid SCRIPTURE words')
    marks.set(cut, { land: land ? land - 1 : undefined, states })
  }
  if (writeWords(marks) !== text) throw Error('Invalid SCRIPTURE words')
  return marks
}

let held: { text: string; marks: ReturnType<typeof readWords> } = { text: '', marks: new Map() }
const plain: WordMarks = { states: [] }
export function wordMarks(text: string | undefined, cut: number): WordMarks {
  if (!text) return plain
  if (held.text !== text) held = { text, marks: readWords(text) }
  return held.marks.get(cut) ?? plain
}

/** The same saved text with one reading's words changed. */
export function markWords(text: string, cut: number, marks: WordMarks) {
  return writeWords(new Map(readWords(text)).set(cut, marks))
}

export const scriptureWordsDefaults = { scriptureWords: '' }
export const scriptureWordsAdvice = {
  scriptureWords: 'Words of a SCRIPTURE reading set to repeat or rest, and the word picked to land on the beat. Each reading keeps its own.',
}
