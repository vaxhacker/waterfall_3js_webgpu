import phrases from '../sim/scripture-phrases.json'
import { scriptureCuts } from '../sim/scripture-design'

export const columns = 31
export const rows = 9
export const skip = columns + 1
const size = columns * rows
const letters = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, '')
const corpus = Object.values(phrases).map(p => letters(p.text)).join('')

export type TypeSlug = { char: string; row: number; column: number }
export type PhrasePlate = {
  chapter: number
  verse: number
  text: string
  words: string[]
  starts: number[]
  lines: string[]
  paths: TypeSlug[][]
  subject: number[]
}

const plates = new Map<number, PhrasePlate>()

/** Set the selected passage in a reproducible skip-letter cylinder.
 * 32 and 31 × 9 are coprime, so each letter occupies a distinct cell.
 * The remaining type also comes from the recordings. */
export function phrasePlate(index: number): PhrasePlate {
  const known = plates.get(index)
  if (known) return known
  const cut = scriptureCuts[index]
  if (!cut) throw new RangeError('Missing reading')
  const { text, starts } = phrases[cut.file as keyof typeof phrases]
  const [chapter, verse] = cut.verse.split(':').map(Number) as [number, number]
  const words = text.split(/\s+/)
  const source = words.map(letters)
  const name = new Set(cut.title.split(/\s+/).map(letters))
  const subject = source.flatMap((w, i) => name.has(w) && w.length > 2 ? [i] : [])
  if (!subject.length) subject.push(source.reduce((best, w, i) => w.length > source[best]!.length ? i : best, 0))

  // Centre the title word even when the opening of the sentence wraps.
  const focus = subject[0]!
  const offset = source.slice(0, focus).join('').length
  const span = source.slice(focus, subject.at(-1)! + 1).join('').length
  const inset = Math.max(0, Math.floor((rows - span) / 2))
  let cell = (inset * columns + Math.floor((columns - span) / 2) - offset * skip) % size
  if (cell < 0) cell += size
  const type = Array.from({ length: size }, (_, i) => corpus[(i + index * 37) % corpus.length]!)
  const paths = source.map(word => Array.from(word, char => {
    const location = { row: Math.floor(cell / columns), column: cell % columns, char }
    type[cell] = char
    cell = (cell + skip) % size
    return location
  }))
  const lines = Array.from({ length: rows }, (_, i) => type.slice(i * columns, (i + 1) * columns).join(''))
  const plate = { text, chapter, verse, words, starts, paths, lines, subject }
  plates.set(index, plate)
  return plate
}

/** The voice cursor is already in seconds of source audio, including
 * pitch changes. Do not apply playbackRate a second time. */
export function spokenWord(plate: PhrasePlate, position?: number) {
  if (position === undefined) return -1
  for (let i = plate.starts.length - 1; i >= 0; i--)
    if (position >= plate.starts[i]!) return i
  return -1
}
