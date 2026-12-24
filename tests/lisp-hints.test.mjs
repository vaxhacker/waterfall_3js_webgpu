import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { read, show, words } from './src/sim/lisp'
      export { layout, narrow } from './src/sim/lisp-layout'
      export { foreignWords } from './src/ui/lisp-hints'
      export { SceneLisp, fieldNamed } from './src/ui/scene-lisp'
      export { defaults } from './src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.webp': 'dataurl' },
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
  target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const at = { ...m.defaults, flow: 8, sky: 'Sunset', fire: true }
/** A conversation, with what has been typed so far. */
function talk(...lines) {
  const lisp = new m.SceneLisp()
  const ask = (line) => lisp.run(line, at).lines
  const say = (line) => ask(line)[0]?.text
  for (const line of lines) {
    const wrong = lisp.run(line, at).lines.find((each) => each.wrong)
    assert.equal(wrong, undefined, `${line}: ${wrong?.text}`)
  }
  const reload = () => {
    const again = talk()
    again.lisp.restore(lisp.sources.values())
    return again
  }
  return { lisp, ask, say, reload }
}

test('no word with a hint means anything here', () => {
  assert.ok(m.foreignWords.length > 40)
  for (const word of m.foreignWords) assert.ok(!m.fieldNamed(word) && !m.words.includes(word), word)
  // These will exist.
  for (const word of ['setf', 'incf', 'decf', 'lfo', 'track']) assert.ok(!m.foreignWords.includes(word), word)
})
test('every word gets one plain answer, wherever it stands, and nothing changes', () => {
  for (const word of m.foreignWords) for (const line of [word, `(${word})`, `(${word} x)`, `${word} x`, `(flow 12) (${word} 1 2 3)`, `(flow ${word})`]) {
    const { lines, patch, bye } = new m.SceneLisp().run(line, at)
    assert.deepEqual([lines.length, lines[0].wrong, patch, bye], [1, true, {}, false], line)
    assert.ok(lines[0].text.length < 130 && !lines[0].text.includes('undefined'), `${line}: ${lines[0].text}`)
  }
})
test('the answer is the same line as it is typed here, and a click has all of it', () => {
  const { ask } = talk()
  for (const [line, text, fill] of [
    ['quit', '(bye) closes the window.', '(bye)'],
    ['(exit 0)', '(bye) closes the window.', '(bye)'],
    ['(defparameter x 4)', 'Here that is (defvar x 4).', '(defvar x 4)'],
    ['defparameter x 4', 'Here that is (defvar x 4).', '(defvar x 4)'],
    ['(defparameter x 4) (flow x)', 'Here that is (defvar x 4).', '(defvar x 4)\n(flow x)'],
    ['(define x 4)', 'Here that is (defvar x 4).', '(defvar x 4)'],
    ['(define (rush n) (flow n))', 'Here that is (defun rush (n) (flow n)).', '(defun rush (n) (flow n))'],
    ['(define rush (lambda (n) (flow n)))', 'Here that is (defun rush (n) (flow n)).', '(defun rush (n) (flow n))'],
    ['(define)', 'Here that is (defvar calm 4), or (defun rush (n) (flow n)).', undefined],
    ['(set! x 5)', 'Here that is (setq x 5).', '(setq x 5)'],
    ['(set! flow 18)', 'Here that is (flow 18).', '(flow 18)'],
    ['(begin (flow 3) (mist 4))', 'Here that is (progn (flow 3) (mist 4)).', '(progn (flow 3) (mist 4))'],
    ['(eql a "b c")', 'Here that is (eq a "b c").', '(eq a "b c")'],
    ["(if (null? '()) 1 2)", 'Here that is (null \'()).', "(if (null '()) 1 2)"],
    ["(mapcar 'null? '(1))", 'null? is null here.', "(mapcar 'null '(1))"],
    ['(fire true)', 'true is t here.', '(fire t)'],
    ['(fire off)', 'off is nil here.', '(fire nil)'],
    ['(cond (nil 1) (else 2))', 'Here that is (t 2).', '(cond (nil 1) (t 2))'],
    ['(zerop (flow))', 'Here that is (= (flow) 0).', '(= (flow) 0)'],
    ['(print x)', 'An answer prints itself, and (list a b) shows several.', undefined],
    ['(format t "~a" x)', 'An answer prints itself, and (list a b) shows several.', undefined],
    ['(let over lambda)', 'Here is one: (let ((n 0)) (defun next () (setq n (+ n 1)))). Then (next) counts.', '(let ((n 0)) (defun next () (setq n (+ n 1))))'],
    ['(let loop ((i 0)) (loop (+ i 1)))', 'A loop with a name is a function here: (defun down (n) (when (> n 0) (down (- n 1)))).', undefined],
    ['(let x 5)', '(let) looks like (let ((n 5)) (flow n)).', undefined],
  ]) assert.deepEqual(ask(line).map((each) => [each.text, each.fill]), [[text, fill]], line)
  // A long line is broken up, and a word deep in a function is named.
  const [{ fill }] = ask('(define (storm n) (rain (min 100 (* n 10))) (wind (min 10 n)) (mist (* n 20)))')
  assert.equal(fill, '(defun storm (n)\n  (rain (min 100 (* n 10)))\n  (wind (min 10 n))\n  (mist (* n 20)))')
  const inside = talk('(defun f () (print 3))', '(defun g () (begin 3))')
  assert.equal(inside.say('(f)'), 'There is no print. An answer prints itself, and (list a b) shows several.')
  assert.equal(inside.say('(g)'), 'begin is progn here.')
})
test('every answer with a click works when it is entered', () => {
  for (const word of m.foreignWords) {
    const { ask } = talk('(defvar x 1)')
    const [{ fill }] = ask(`(${word} x 2)`)
    if (fill && !/lambda|find|mapcar|\(null|consp|listp|numberp|stringp|\(t |\(nil /.test(fill)) assert.ok(!ask(fill).some((line) => line.wrong), `${word}: ${fill}`)
  }
  const { say } = talk()
  assert.equal(say('(defun down (n) (when (> n 0) (down (- n 1)))) (down 3)'), 'nil')
  assert.equal(say('(setq x 1) (cond ((eq x 1) "one") (t "more"))'), '"one"')
})
test('what people made and what a setting is called goes before a hint', () => {
  const { say, lisp } = talk('(defun print (n) (* n 2))', '(setq on 3)', '(defvar quit (lambda () 7))')
  assert.deepEqual([say('(print 4)'), say('on'), say('(quit)')], ['8', '3', '7'])
  lisp.leave()
  assert.equal(say('on'), 'on belonged to the last scene. (defvar on 3) keeps it.')
  for (const name of ['filter', 'trace', 'push', 'pi']) assert.match(say(`(${name})`), new RegExp(`^${name} `))
  // Other unknown names still offer settings.
  assert.match(say('(height 3)'), /There is no height\. Is it one of these/)
  assert.equal(say('zzqq'), 'zzqq has no value.')
})
test('a form in short lines reads back as the same form', () => {
  const same = (text) => {
    const forms = m.read(text)
    const lines = forms.map(m.layout).join('\n')
    assert.deepEqual(m.read(lines), forms, text)
    return lines
  }
  assert.equal(same('(defun rush (n) (flow (min 24 (* n (flow)))))'), '(defun rush (n)\n  (flow (min 24 (* n (flow)))))')
  assert.equal(same('(defun pick (n) (if (< n 10) (scene (nth n all)) (flow (* 3 n))))'),
    '(defun pick (n)\n  (if (< n 10)\n      (scene (nth n all))\n      (flow (* 3 n))))')
  assert.equal(same("(lfo 'a :rate 2 :depth 40 :shape \"Triangle\" :phase 90)"), "(lfo 'a\n     :rate 2\n     :depth 40\n     :shape \"Triangle\"\n     :phase 90)")
  assert.equal(same("(defvar all '((flow . 12) (mist . 40) (rain . 90) (wind . 3)))"), "(defvar all\n  '((flow . 12) (mist . 40)\n    (rain . 90) (wind . 3)))")
  for (const text of [
    '(defun f () "two\n   lines ; and \\"quotes\\" (in one text that is long enough to break)" (flow 3) (list 1 2 3 4 5 6 7 8))',
    "(mapcar #'(lambda (p) (funcall (car p) (cdr p))) '((flow . 12) (mist . (40 50 . 60)) (quote) (quote a b) ''deep))",
    "'(a . 'b)", "(list 3.14159265358979 1e-9 1e21 -0.5 'nil t () '())", '(let (a (b 2) (c (+ 1 2 3 4 5 6 7 8 9 10 11 12 13 14))) (let* () a))',
    `${'(list 1 '.repeat(60)}2${')'.repeat(60)}`, `'(${'word '.repeat(200)})`,
  ]) same(text)
  // Anything at all.
  let seed = 7
  const pick = (n) => {
    seed = (seed * 48271) % 2147483647
    return seed % n
  }
  const words = ['a', 'flow', 'if', 'let', 'cond', 'defun', 'lambda', 'quote', 'function', ':over', '"a b"', '"x\ny"', '12', '-0.25', 't', 'nil', 'progn', 'a-long-name-of-something']
  const form = (depth) => ["'", "#'", '', '', '', ''][pick(6)] + (depth && pick(3) ? `(${Array.from({ length: pick(6) }, () => form(depth - 1)).join(' ')}${pick(8) ? '' : ' x . y'})` : words[pick(words.length)])
  for (let i = 0; i < 2000; i++) same(form(6))
  for (const line of m.layout(m.read('(defun storm (n) (rain (min 100 (* n 10))) (cond ((< n 2) (sky "Sunset") (wind 3)) (t (dolist (p (list 1 2 3)) (wind (* p (flow)))))))')[0]).split('\n')) assert.ok(line.length <= m.narrow, line)
})
test('(describe) shows a function people made, and a click brings it back', () => {
  const source = '(defun rush (n) (flow (min 24 (* n (flow)))))'
  const { ask, say, lisp, reload } = talk(source, '(defvar calm 4)', '(setq x (quote (a b)))', '(defvar twice (lambda (n) (* 2 n)))')
  const code = '(defun rush (n)\n  (flow (min 24 (* n (flow)))))'
  for (const line of ["(describe 'rush)", '(describe "rush")', '(describe rush)', 'describe rush', "describe 'rush", '(describe "RUSH")']) assert.deepEqual(ask(line), [{ text: code, fill: code }], line)
  assert.deepEqual(reload().ask("(describe 'rush)"), [{ text: code, fill: code }])
  assert.deepEqual(ask('(describe calm)'), [{ text: '(defvar calm 4)', fill: '(defvar calm 4)', note: 'in every scene' }])
  assert.deepEqual(ask("(describe 'x)"), [{ text: "(setq x '(a b))", fill: "(setq x '(a b))", note: 'only in this scene or tour' }])
  assert.equal(say('(describe twice)'), '(defvar twice (lambda (n) (* 2 n)))')
  assert.equal(talk('(defun f (a &optional b) (list a b))').say('(describe f)'), '(defun f (a &optional b) (list a b))')
  const before = [...lisp.sources]
  ask(code)
  assert.deepEqual([...lisp.sources], before)
  // Inside another form a name is worked out, as anywhere.
  assert.equal(say("(dolist (each '(rush)) (describe each))"), code)
  lisp.leave()
  assert.match(say("(describe 'x)"), /^x belonged to the last scene/)
})
test('(describe) tells what a setting is', () => {
  const { ask, say } = talk()
  assert.deepEqual(ask("(describe 'flow)").map(({ text, fill }) => [text, fill]), [['flow 8 m³/s', '(flow 8)'], ['Takes 0 to 24 m³/s', undefined]])
  assert.match(ask("(describe 'flow)")[0].note, /^Flow/)
  assert.ok(ask("(describe 'flow)")[1].note.includes(' › '))
  assert.equal(ask('(describe rockheight)')[0].text.split(' ')[0], 'rock-height')
  assert.deepEqual(ask("(describe 'sky)")[0].fill, '(sky "Sunset")')
  assert.match(ask("(describe 'sky)")[1].text, /^Takes "/)
  assert.deepEqual(ask("(describe 'fire)").map(({ text, fill }) => [text, fill]), [['fire on', '(fire t)'], ['Takes t or nil', undefined]])
  assert.equal(say("(flow 12) (describe 'flow)"), 'flow 12 m³/s')
  assert.deepEqual(ask("(describe 'scenes)"), [{ text: '(scenes "rain")', note: 'A command', fill: '(scenes "rain")' }])
  assert.deepEqual(ask("(describe 'car)"), [{ text: 'car', note: 'Part of the language' }])
  assert.match(say("(describe 'height)"), /There is no height\. Is it one of these/)
  assert.equal(say("(describe 'eql)"), 'eql is eq here.')
  assert.match(say('(describe)'), /\(describe 'flow\)/)
  // A variable and a setting can have one name. A function takes it whole.
  assert.deepEqual(talk('(setq flow 3)').ask("(describe 'flow)").map(({ text }) => text), ['(setq flow 3)', 'flow 8 m³/s', 'Takes 0 to 24 m³/s'])
})
test('a function that remembers comes back with all of it', () => {
  const { ask, say, reload } = talk('(let ((n 0) (unused 6)) (defun next () (setq n (+ n 1))))', '(next)', '(next)')
  const code = '(let ((n 2))\n  (defun next () (setq n (+ n 1))))'
  assert.deepEqual(ask('(describe next)'), [{ text: code, fill: code }, { text: 'It remembers n, shown as it is now.' }])
  assert.equal(reload().say('(describe next)'), code)
  ask(code)
  assert.equal(say('(next)'), '3')
  // A value a function was given is remembered the same way.
  const given = talk('(defun keep (n) (defun kept () n))', '(keep (+ .1 .2))')
  assert.equal(given.say('(describe kept)'), '(let ((n 0.3)) (defun kept () n))')
  // What shares a (let) comes along, so it still shares it after a click.
  const both = talk('(let ((n 0) (by 1)) (defun inc () (setq n (+ n by))) (defun other () 1) (defvar get (lambda () n)) (defun set-by (v) (setq by v)))', '(inc)', '(inc)')
  const [{ fill }, { text }] = both.ask("(describe 'inc)")
  assert.equal(fill, '(let ((n 2) (by 1))\n  (defun inc () (setq n (+ n by)))\n  (defun set-by (v) (setq by v))\n  (defvar get (lambda () n)))')
  assert.equal(text, 'They share n and by, shown as they are now.')
  both.ask(fill)
  both.ask('(set-by 5) (inc)')
  assert.equal(both.say('(funcall get)'), '7')
  assert.equal(both.say('(describe other)'), '(defun other () 1)')
  // Also from (let)s inside each other.
  const deep = talk('(let ((a 1)) (defun top () (setq a (+ a 1))) (let ((b 2)) (defun low () (setq b (+ a b)))))', '(top)', '(low)')
  deep.ask(deep.ask('(describe low)')[0].fill)
  assert.deepEqual([deep.say('(top)'), deep.say('(low)')], ['3', '7'])
})
test('what a click can’t keep is said', () => {
  // Two counters each have an n, so each gets its own (let) back.
  const two = talk('(defun counter () (let ((n 0)) (lambda () (setq n (+ n 1)))))', '(defvar all (list (counter) (counter)))', '(funcall (car all))')
  const [{ fill }, ...more] = two.ask('(describe all)')
  assert.deepEqual(more, [])
  two.ask(fill)
  assert.deepEqual([two.say('(funcall (car all))'), two.say('(funcall (cadr all))')], ['2', '1'])
  // This n is shared, but another function has an n of its own.
  const lost = talk('(let ((n 0)) (defun up () (setq n (+ n 1))) (let ((m 1)) (defun low () (list m n))) (let ((n 5)) (defun own () (list n))) (defvar kept (list (lambda () n) (let ((n 8)) (lambda () n)))))')
  const [code, about] = lost.ask('(describe up)')
  assert.equal(code.fill, '(let ((n 0))\n  (defun up () (setq n (+ n 1))))')
  assert.equal(about.text, 'Typed again, it no longer shares n with low and kept.')
  assert.equal(lost.say('(describe own)'), '(let ((n 5))\n  (defun own () (list n)))')
  // One that remembers itself has no end.
  const round = talk('(let ((me nil)) (setq me (lambda (n) (me n))) (setq go me))')
  assert.deepEqual(round.ask('(describe go)').map(({ text, fill: put }) => [text, put]),
    [['(setq go (lambda (n) (me n)))', undefined], ['What it remembers can’t be written out, so this is only to read.', undefined]])
  // A function in what is remembered keeps its own (let).
  const nested = talk('(let ((add (let ((by 2)) (lambda (n) (+ n by))))) (defun more (n) (add n)))')
  nested.ask(nested.ask('(describe more)')[0].fill)
  assert.equal(nested.say('(more 4)'), '6')
})
test('one that people already call describe keeps working', () => {
  for (const source of ['(defun describe (n) (* n 2))', '(defvar describe (lambda (n) (* n 2)))']) {
    const { lisp, say } = talk()
    lisp.restore([source])
    assert.deepEqual([say('(describe 4)'), say('(setq x 5) (describe x)')], ['8', '10'], source)
    say("(forget 'describe)")
    assert.equal(say("(describe 'flow)"), 'flow 8 m³/s')
  }
  assert.match(talk().say('(defun describe () 1)'), /already means something/)
})
test('(help) stays short, and a click on a name describes it', () => {
  const plain = talk().ask('(help)')
  const { ask, say } = talk(...Array.from({ length: 30 }, (_, i) => `(defun mine-${i} () ${i})`), '(defvar calm 4)', '(setq x 2)')
  const lines = ask('(help)')
  assert.deepEqual([plain.length, lines.length], [11, 13])
  const picks = lines.flatMap((line) => line.picks ?? [])
  assert.deepEqual([picks.length, picks.at(0), picks.at(-1)], [32, { text: '(mine-0)', fill: "(describe 'mine-0)" }, { text: 'x', fill: "(describe 'x)" }])
  assert.equal(say(picks[0].fill), '(defun mine-0 () 0)')
})
test('Tab finishes a name to describe', () => {
  const { lisp } = talk('(defun storm () 1)', '(defvar stormy 4)')
  const names = (line) => lisp.complete(line, line.length, at).options.map(({ text }) => text)
  for (const line of ["(describe 'storm", '(describe storm', 'describe storm']) assert.deepEqual(names(line).slice(0, 2), ['storm', 'stormy'], line)
  assert.deepEqual(names('(describe visc'), ['viscosity'])
  assert.deepEqual(names('(desc'), ['describe'])
  assert.deepEqual(names("(describe 'storm vis"), [])
})
test('long values and long loops end', () => {
  const { ask, say } = talk('(defvar l nil) (dotimes (i 2000) (setq l (cons i l)))')
  const [{ text, fill }] = ask('(describe l)')
  assert.equal(text.split('\n').length, 12)
  assert.ok(text.endsWith('…') && fill.split('\n').length > 100)
  assert.match(say("(dotimes (i 99999) (describe 'l))"), /300,000 steps/)
  assert.match(say("(setq big '(1)) (dotimes (i 40) (setq big (list big big))) (describe big)"), /too long to write out/)
  // Each remembers the one before it twice.
  assert.match(ask('(setq f (lambda () 1)) (dotimes (i 40) (setq f (let ((a f) (b f)) (lambda () (a) (b))))) (describe f)')[1].text, /only to read/)
})
test('(describe) knows LFOs and tracks', () => {
  for (const name of ['lfo', 'track']) {
    const [line, ...more] = talk().ask(`(describe '${name})`)
    assert.ok(line.text.startsWith(`(${name} '`) && line.fill === line.text && line.note, name)
    assert.equal(more.length, 0)
  }
})
test('(describe) shows what a function takes when nothing is given', () => {
  const made = '(defun rush (n &optional (m 2) k) (flow (* n m)))'
  const { ask, say } = talk(made)
  const [{ fill }] = ask("(describe 'rush)")
  assert.equal(fill.replace(/\s+/g, ' '), made)
  assert.equal(talk(fill).say('(rush 3)'), 'flow 6 m³/s')
  assert.equal(say('(rush 3)'), 'flow 6 m³/s')
})
