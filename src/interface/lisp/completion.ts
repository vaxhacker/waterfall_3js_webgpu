/** Something that can stand at a place in a line. */
export interface Candidate {
  readonly text: string
  readonly note?: () => string
  /** More words to find it by, when nothing starts with what was typed. */
  readonly words?: string
}
export interface Option {
  readonly text: string
  readonly note: string
  /** What it puts in the line. */
  readonly insert: string
}
/** What can come next at one place in a line. */
export interface Completion {
  /** The part of the line that an option replaces. */
  readonly from: number
  readonly to: number
  readonly typed: string
  readonly options: readonly Option[]
  /** What every option begins with, where that is more than what was typed. */
  readonly agreed: string
  /** Nothing starts with what was typed. These only have it in them. */
  readonly loose: boolean
}
export const nothingNext: Completion = { from: 0, to: 0, typed: '', options: [], agreed: '', loose: false }

const bare = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
/** Part of the name first, then the words that tell what it is. */
function near(candidates: readonly Candidate[], typed: string) {
  const part = bare(typed)
  if (!part) return []
  const wanted = wordsOf(typed)
  const within = candidates.filter(({ text }) => bare(text).includes(part))
  const told = candidates.filter(({ text, words = '' }) => {
    const all = wordsOf(`${text} ${words}`)
    return wanted.every((word) => all.some((other) => other.startsWith(word)))
  })
  return [...new Set([...within, ...told])]
}
/** The beginning that all of them share, whatever their capitals. */
function shared(texts: readonly string[]) {
  const [first = '', ...others] = texts
  const same = (length: number) => others.every((text) => text.slice(0, length).toLowerCase() === first.slice(0, length).toLowerCase())
  let { length } = first
  while (!same(length)) length--
  return first.slice(0, length)
}

/** Which candidates fit what was typed. `open` and `close` go around the one
 * that is taken, such as the quotes it still needs. */
export function completion(place: Pick<Completion, 'from' | 'to' | 'typed'>, candidates: readonly Candidate[], open = '', close = ''): Completion {
  const { from, to, typed } = place
  const start = typed.toLowerCase()
  const starts = candidates.filter(({ text }) => text.toLowerCase().startsWith(start))
  const loose = !starts.length
  const options = (loose ? near(candidates, typed) : starts).map(({ text, note }): Option => ({ text, note: note?.() ?? '', insert: open + text + close }))
  // A whole word needs no completing.
  if (options.length === 1 && options[0]?.insert === typed) return nothingNext
  const agreed = loose ? '' : shared(options.map(({ insert }) => insert))
  return { from, to, typed, options, loose, agreed: agreed.length > open.length + typed.length ? agreed : '' }
}
