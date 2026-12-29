import { token } from '@waterfallsim/studio/scene/lisp-parens'

/** Where the caret is: the word or text it is in, and what stands before it in
 * the same parentheses. */
export interface Place {
  readonly from: number
  readonly to: number
  /** The part of it before the caret. */
  readonly typed: string
  /** Set inside quotes. Text at the end of a line may still be open. */
  readonly text: 'open' | 'closed' | undefined
  /** After ' or #', where a name is meant and not its value. */
  readonly marked: boolean
  readonly before: readonly string[]
  readonly nested: boolean
  /** In a list that has a ', or in one inside it. Nothing there is a call. */
  readonly quoted: boolean
  /** The parentheses around these, outermost first. */
  readonly outer: readonly Around[]
}
/** What stands before a list, in the parentheses around it. */
export interface Around {
  readonly before: readonly string[]
  /** The list has a '. */
  readonly quoted: boolean
}
/** Undefined inside a comment. */
export function placeAt(source: string, caret: number): Place | undefined {
  const outer: Around[] = []
  let before: string[] = []
  /** The ' or #' right before. A #'(lambda) is still code. */
  let quote = ''
  const here = (from: number, to: number, text?: Place['text']): Place =>
    ({ from, to, typed: source.slice(from, caret), text, marked: !!quote, before, nested: outer.length > 0, quoted: outer.some(({ quoted }) => quoted), outer })
  for (const { 0: all, 1: string, 2: mark, 3: word, index } of source.matchAll(token)) {
    if (index >= caret) break
    const end = index + all.length
    if (string !== undefined) {
      const closed = all.length === string.length + 2
      if (!closed || caret < end) return here(index + 1, closed ? end - 1 : caret, closed ? 'closed' : 'open')
      before.push(all)
    } else if (word !== undefined) {
      if (caret <= end) return here(index, end)
      before.push(word)
    } else if (mark === '(') {
      outer.push({ before, quoted: quote === "'" })
      before = []
    } else if (mark === ')') before = [...outer.pop()?.before ?? [], '()']
    else if (all.startsWith(';') && caret <= end) return undefined
    quote = mark?.endsWith("'") ? mark : ''
  }
  return here(caret, caret)
}
