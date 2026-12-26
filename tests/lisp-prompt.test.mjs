import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { contents: `export { placeAt } from './src/ui/lisp-place'; export { read, show } from './src/sim/lisp'; export { closers, pairAt } from './src/sim/lisp-parens'`, resolveDir: process.cwd() },
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
  target: 'es2022',
})
const { read, show, placeAt, closers, pairAt } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const forms = (text) => read(text).map(show).join(' ')

test('the closers a line still needs', () => {
  for (const [text, needed] of [
    ['', ''], ['flow 18', ''], ['(flow 18)', ''], ['(', ')'], ['(defun storm () (rain 90', '))'], ["(car '(a b) '(", '))'], ["#'(lambda (x", '))'],
    // Text in quotes and comments has no parentheses of its own.
    ['(find "', '")'], ['(find "a (b', '")'], ['(find "a (b"', ')'], ['"', '"'], ['(find "say \\"(', '")'], ['(find "say \\', '")'], ['(find "back\\\\"', ')'],
    ['(flow ; not (this', '\n)'], ['(flow ; not (this\n', ')'], ['(flow 18) ; done (', ''], ['; (', ''], ['(find "a ; (b', '")'], ["(a 'b;c", '\n)'],
    // A quote with no operand can't be mended with a closer.
    ["(disconnect 'a '", ''], ["(foo #' ; missing", ''], ["(foo (bar ') (baz", ''], ["(foo ' ; here\n(1", '))'],
    // One too many can't be mended at the end.
    ['(rain 90))', ''], [') (rain', ''], [') "', ''],
  ]) assert.equal(closers(text), needed, text)
})
test('a line and its closers read the same as the line', () => {
  const pieces = ['(', '(', '(', ')', ')', '"', "'", "#'", ';', '\n', ' ', '\\"', '\\\\', 'flow', '18', '\t']
  let seed = 7
  const next = (below) => {
    seed = seed * 48271 % 2147483647
    return seed % below
  }
  let mended = 0
  for (let i = 0; i < 20_000; i++) {
    const text = Array.from({ length: 1 + next(14) }, () => pieces[next(pieces.length)]).join('')
    const more = closers(text)
    let was
    try { was = forms(text) } catch (error) {
      assert.match(error.message, /too many|Put a (name or a value|function) after/, text)
      assert.equal(more, '', text)
      continue
    }
    assert.equal(forms(text + more), was, JSON.stringify([text, more]))
    assert.equal(closers(text + more), '', JSON.stringify([text, more]))
    if (more) mended++
  }
  assert.ok(mended > 5000, `${mended} lines had something to close`)
})
test('the parenthesis beside the caret and its partner', () => {
  // The caret is the |. The places count without it.
  for (const [line, pair] of [
    ['|(a (b) c)', [0, 8]], ['(|a (b) c)', [0, 8]], ['(a| (b) c)', []], ['(a (b)| c)', [3, 5]], ['(a (b|) c)', [3, 5]], ['(a (b) c)|', [0, 8]],
    // Between two, the one that has the caret outside, the left one first.
    ['(a)|(b)', [0, 2]], ['((a)|)', [1, 3]], ['(|(a))', [1, 3]], ['(|)', [0, 1]],
    // In quotes and comments they are only letters. One too many has no partner.
    ['(find "(|a)")', []], ['(a) ; (|b)', []], ['(a))|', []], ['(a)|)', [0, 2]], ['|', []],
    // The partner of an open one is a closer that is not there yet.
    ['(rain (|wind', [6, 11]], ['|(rain (wind', [0, 12]], ['(|', [0, 1]], ['(find (|"a b', [6, 12]], ['(rain (wind|', []],
  ]) assert.deepEqual([...pairAt(line.replace('|', ''), line.indexOf('|'))].sort((a, b) => a - b), pair, line)
  assert.deepEqual(pairAt('(flow 18)', -1), [], 'while something is selected')
})
test('one ) too many says where', () => {
  for (const [text, message] of [
    ['(rain 90))', 'There is one ) too many, after (rain 90).'],
    ['(defun storm () (rain 90)) (wind 3))', 'There is one ) too many, after (wind 3).'],
    ['(defun storm (n)\n  (rain (* n 30)) ; a lot\n  (wind 3)))', 'There is one ) too many, after (defun storm … (wind 3)).'],
    ['flow 18)', 'There is one ) too many, after 18.'], ["(car ' (a b)))", "There is one ) too many, after (car ' (a b))."], ["' (a b))", "There is one ) too many, after ' (a b)."],
    ['(find "a) b"))', 'There is one ) too many, after (find "a) b").'], ['(rain 90) ; here\n)', 'There is one ) too many, after (rain 90).'],
    [')', 'There is one ) too many, at the start.'], ['; hm\n ) (rain 90', 'There is one ) too many, at the start.'],
    ['(rain 90))) (wind 3))', 'There are 3 ) too many, the first after (rain 90).'],
    [`(find "${'x'.repeat(500)}"))`, `There is one ) too many, after (find "${'x'.repeat(13)} … ${'x'.repeat(18)}").`],
  ]) assert.throws(() => read(text), { message }, text)
})
test('a backslash at the end belongs to the open text', () => {
  assert.equal(forms('(find "a\\'), '(find "a\\\\")')
  assert.deepEqual([placeAt('(find "a\\', 9).text, placeAt('(find "a\\', 9).typed], ['open', 'a\\'])
})
test('a very long function is quick', () => {
  const text = `(defun long () ${'(rain (* 2 45) :over 4) ; "heavy" (first)\n'.repeat(5000)}`
  const from = performance.now()
  assert.equal(closers(text), ')')
  assert.equal(pairAt(text, 1)[1], text.length)
  const first = performance.now() - from
  assert.ok(first < 500, `${text.length} letters took ${first} ms`)
  const again = performance.now()
  for (let caret = 0; caret < 10_000; caret++) pairAt(text, caret)
  assert.ok(performance.now() - again < 500, 'moving the caret does not read it again')
})
