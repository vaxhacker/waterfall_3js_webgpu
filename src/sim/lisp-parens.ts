/** The parentheses of a line of Lisp: which belong together, which are still
 * missing and which are too many. The reader in lisp.ts and the prompt both
 * go by this, so what the prompt shows is what gets read. */

/** The next piece of a text: space, a comment, "text", a mark or a word. */
export const token = /\s+|;[^\n]*|"((?:\\[\s\S]|[^"\\]|\\$)*)"?|([()]|#?')|([^\s()'";]+)/g

interface Parens {
  readonly closers: string
  /** Where the partner of each one is. Missing ones count on after the text. */
  readonly partners: ReadonlyMap<number, number>
  /** Every ) that closes nothing. */
  readonly extra: readonly number[]
}
function match(text: string): Parens {
  const partners = new Map<number, number>()
  const open: number[] = []
  const extra: number[] = []
  let ending = '', waiting = false, missing = false
  for (const { 0: all, 1: string, 2: mark, 3: word, index } of text.matchAll(token)) {
    // A closer cannot supply the operand of a quote. Whitespace and
    // comments leave it waiting for the next value.
    if (waiting && mark === ')') missing = true
    if (mark || word !== undefined || string !== undefined) waiting = mark === "'" || mark === "#'"
    ending = all.startsWith(';') ? '\n' : string !== undefined && all.length < string.length + 2 ? '"' : ''
    if (mark === '(') open.push(index)
    else if (mark === ')') {
      const start = open.pop()
      if (start === undefined) extra.push(index)
      else partners.set(start, index).set(index, start)
    }
  }
  if (extra.length || waiting || missing || (!open.length && ending !== '"')) return { closers: '', partners, extra }
  let at = text.length + ending.length
  for (const start of open.toReversed()) {
    partners.set(start, at).set(at, start)
    at++
  }
  return { closers: ending + ')'.repeat(open.length), partners, extra }
}
let last = { text: '', parens: match('') }
/** Moving the caret asks about the same text again and again. */
function parens(text: string) {
  if (text !== last.text) last = { text, parens: match(text) }
  return last.parens
}

/** What closes everything still open at the end of a text. After a comment it
 * needs a line of its own. A text with one ) too many can't be read at all. */
export const closers = (text: string) => parens(text).closers

/** The places of the parenthesis beside the caret and of its partner, which
 * can be one of the closers after the text. Between two parentheses it is the
 * one that has the caret outside, and before that the one on the left. */
export function pairAt(text: string, caret: number): readonly number[] {
  const { partners } = parens(text)
  const beside = [caret - 1, caret].flatMap((at) => {
    const partner = at < text.length ? partners.get(at) : undefined
    return partner === undefined ? [] : [{ at, partner }]
  })
  const pair = beside.find(({ at, partner }) => (at < caret) === (partner < at)) ?? beside[0]
  return pair ? [pair.at, pair.partner] : []
}

/** A long form by its first and last words, in one line. */
function brief(form: string) {
  const words = form.split(/\s+/)
  const line = words.join(' ')
  return line.length <= 40 ? line : `${words.slice(0, 2).join(' ').slice(0, 20)} … ${words.slice(-2).join(' ').slice(-20)}`
}
/** What to say about a text with a ) that closes nothing: how many there are,
 * and what stands before the first. */
export function tooMany(text: string) {
  const { extra } = parens(text)
  let before = ''
  let depth = 0
  let whole = true
  for (const [all, , mark] of text.slice(0, extra[0]).matchAll(token)) {
    const space = !all.trim()
    if (all.startsWith(';') || (space && whole)) continue
    before = whole ? all : before + all
    if (space) continue
    if (mark === '(') depth++
    else if (mark === ')') depth--
    whole = !depth && !mark?.endsWith("'")
  }
  const where = before ? `after ${brief(before)}` : 'at the start'
  return extra.length === 1 ? `There is one ) too many, ${where}.` : `There are ${extra.length} ) too many, the first ${where}.`
}
