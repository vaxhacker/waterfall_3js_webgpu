import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { read, show, words } from './src/simulation/lisp/lisp'
      export { layout, narrow } from './src/simulation/lisp/lisp-layout'
      export { foreignWords } from './src/interface/lisp/lisp-hints'
      export { SceneLisp, fieldNamed } from './src/interface/lisp/scene-lisp'
      export { defaults } from './src/simulation/settings/settings'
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
  for (const word of m.foreignWords) assert.ok(!m.fieldNamed(word) && !m.words.includes(word), word)
})
/** Each word as people use it, with the answer and what a click brings. */
const counter = '(let ((n 0)) (defun next () (setq n (+ n 1))))'
const prints = 'An answer prints itself, and (list a b) shows several.'
const repeats = 'To repeat something there is (dotimes (i 5) …), or (dolist (x l) …) for a list.'
const defines = 'Here that is (defvar calm 4), or (defun rush (n) (flow n)).'
const uses = {
  quit: [['quit', '(bye) closes the window.', '(bye)']],
  exit: [['(exit 0)', '(bye) closes the window.', '(bye)']],
  print: [['(print x)', prints], ['(list 1 (print x))', `There is no print. ${prints}`]],
  format: [['(format t "~a" x)', prints]],
  display: [['(display x)', prints]],
  eql: [['(eql x "b c")', 'Here that is (eq x "b c").', '(eq x "b c")'], ['(if (eql x 1) 2 3)', 'There is no eql. Here that is eq.', '(if (eq x 1) 2 3)'],
    ["(mapcar 'eql '(1 2) '(1 3))", 'There is no eql. Here that is eq.', "(mapcar 'eq '(1 2) '(1 3))"]],
  begin: [['(begin (flow 3) (mist 4))', 'Here that is (progn (flow 3) (mist 4)).', '(progn (flow 3) (mist 4))']],
  '#t': [['(fire #t)', 'There is no #t. Here that is t.', '(fire t)']],
  '#f': [['(if #f 1 2)', 'There is no #f. Here that is nil.', '(if nil 1 2)']],
  defparameter: [['(defparameter *x* 4)', 'Here that is (defvar *x* 4).', '(defvar *x* 4)'], ['defparameter y 4', 'Here that is (defvar y 4).', '(defvar y 4)'],
    ['(defparameter *x* 4 "doc")', 'Here that is (defvar *x* 4).', '(defvar *x* 4)'], ['(defparameter y 4) (flow y)', 'Here that is (defvar y 4).', '(defvar y 4)\n(flow y)'],
    ['(defparameter y)', 'Here that is (defvar calm 4).']],
  define: [['(define y 4)', 'Here that is (defvar y 4).', '(defvar y 4)'], ['(define (rush n) (flow n))', 'Here that is (defun rush (n) (flow n)).', '(defun rush (n) (flow n))'],
    ['(define (f) 1 2)', 'Here that is (defun f () 1 2).', '(defun f () 1 2)'], ['(define rush (lambda (n) (flow n)))', 'Here that is (defvar rush (lambda (n) (flow n))).', '(defvar rush (lambda (n) (flow n)))'],
    ...['(define (f . args) 1)', '(define (f a . more) a)', '(define ((f a) b) a)', '(define (f))', '(define y)', '(define y 1 2)', '(define "y" 1)', '(define)'].map((line) => [line, defines])],
  'set!': [['(set! y 5)', 'Here that is (setf y 5).', '(setf y 5)'], ['(set! flow 18)', 'Here that is (setf (flow) 18).', '(setf (flow) 18)'],
    ['(set! (flow) 18)', 'Here that is (setf (flow) 18).', '(setf (flow) 18)'], ['(set! y)', 'Here that is (setf x 5).']],
  track: [["(track 'drone :pan 3)", "Here that is (channel 'drone :pan 3).", "(channel 'drone :pan 3)"]],
  loop: [['(loop (flow 3))', repeats]],
  'let loop': [['(let loop ((i 0)) (loop (+ i 1)))', repeats]],
  'let over': [['(let over lambda)', `Here is one: ${counter}. Then (next) counts.`, counter]],
  defmacro: [['(defmacro twice (x) x)', '(defun) makes a function of your own, and macros don’t exist here.']],
}
test('every word gets one plain answer, and the line a click brings works', () => {
  assert.deepEqual(Object.keys(uses).sort(), [...m.foreignWords].sort())
  for (const [line, text, fill] of Object.values(uses).flat()) {
    const { lisp, ask } = talk('(defvar x 1)')
    const { lines, patch, bye } = lisp.run(line, at)
    assert.deepEqual([lines.map((each) => [each.text, each.fill, each.wrong]), patch, bye], [[[text, fill, true]], {}, false], line)
    if (fill) assert.ok(!ask(fill).some((each) => each.wrong), fill)
  }
  assert.equal(talk().say('(let x 5)'), '(let) looks like (let ((n 5)) (flow n)).')
  const inside = talk('(defun f () (begin 3))')
  assert.deepEqual(inside.ask('(f)'), [{ wrong: true, text: 'There is no begin. Here that is progn.' }])
  // A long line is broken up.
  const [{ fill }] = inside.ask('(define (storm n) (rain (min 100 (* n 10))) (wind (min 10 n)) (mist (* n 20)))')
  assert.equal(fill, '(defun storm (n)\n  (rain (min 100 (* n 10)))\n  (wind (min 10 n))\n  (mist (* n 20)))')
})
test('what people made and what a setting is called goes before a hint', () => {
  const { say, lisp } = talk('(defun print (n) (* n 2))', '(setq exit 3)', '(defvar quit (lambda () 7))')
  assert.deepEqual([say('(print 4)'), say('exit'), say('(quit)')], ['8', '3', '7'])
  lisp.leave()
  assert.equal(say('exit'), 'exit belonged to the last scene. (defvar exit 3) keeps it.')
  for (const name of ['filter', 'trace', 'push', 'pi']) assert.match(say(`(${name})`), new RegExp(`^${name} `))
  // Other unknown names still offer settings.
  assert.match(say('(height 3)'), /There is no height\. Is it one of these/)
  assert.equal(say('zzqq'), 'zzqq has no value.')
})
test('a form in short lines reads back as the same form', () => {
  const same = (text) => {
    const forms = m.read(text)
    const lines = forms.map(m.layout).join('\n')
    // () and nil are the same thing.
    assert.equal(m.show(m.read(lines)), m.show(forms), text)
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
    "'(a . 'b)", "(list 3.14159265359 1e-9 1e21 -0.5 'nil t () '())", '(let (a (b 2) (c (+ 1 2 3 4 5 6 7 8 9 10 11 12 13 14))) (let* () a))',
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
  assert.equal(say("(describe 'eql)"), 'There is no eql. Here that is eq.')
  assert.match(say('(describe)'), /\(describe 'flow\)/)
  // A variable and a setting can have one name. A function takes it whole.
  assert.deepEqual(talk('(defvar flow 3)').ask("(describe 'flow)").map(({ text }) => text), ['(defvar flow 3)', 'flow 8 m³/s', 'Takes 0 to 24 m³/s'])
})
/** Said of everything that remembers something. */
const own = { text: 'Typed again, it starts from these values in a (let) of its own.' }
test('a function that remembers comes back with all of it', () => {
  const { ask, say, reload } = talk('(let ((n 0) (unused 6)) (defun next () (setq n (+ n 1))))', '(next)', '(next)')
  const code = '(let ((n 2))\n  (defun next () (setq n (+ n 1))))'
  assert.deepEqual(ask('(describe next)'), [{ text: code, fill: code }, own])
  assert.equal(reload().say('(describe next)'), code)
  ask(code)
  assert.equal(say('(next)'), '3')
  // A value a function was given is remembered the same way.
  const given = talk('(defun keep (n) (defun kept () n))', '(keep (+ .1 .2))')
  // Display may round a number. Clicking the code must recreate it exactly.
  assert.equal(given.say('(kept)'), '0.3')
  const [{ fill: kept }] = given.ask('(describe kept)')
  given.ask(kept)
  assert.equal(given.say('(= (kept) (+ .1 .2))'), 't')
  // What shares a (let) comes along, so it still shares it after a click.
  const both = talk('(let ((n 0) (by 1)) (defun inc () (setq n (+ n by))) (defun other () 1) (defvar get (lambda () n)) (defun set-by (v) (setq by v)))', '(inc)', '(inc)')
  const [{ fill }, about] = both.ask("(describe 'inc)")
  assert.equal(fill, '(let ((n 2) (by 1))\n  (defun inc () (setq n (+ n by)))\n  (defun set-by (v) (setq by v))\n  (defvar get (lambda () n)))')
  assert.deepEqual([about, both.reload().ask('(describe inc)')[0].fill], [own, fill])
  both.ask(fill)
  both.ask('(set-by 5) (inc)')
  assert.equal(both.say('(funcall get)'), '7')
  assert.equal(both.say('(describe other)'), '(defun other () 1)')
  // So do functions in one list.
  const tools = talk('(defvar tools (let ((n 0)) (list (lambda () (setq n (+ n 1))) (lambda () n))))', '(funcall (car tools))')
  tools.ask(tools.ask('(describe tools)')[0].fill)
  assert.deepEqual([tools.say('(funcall (car tools))'), tools.say('(funcall (cadr tools))')], ['2', '2'])
  // A value for when nothing is given can be remembered too.
  const rush = talk('(let ((m 2)) (defun rush (n &optional (m m)) (* n m)))')
  rush.ask(rush.ask('(describe rush)')[0].fill)
  assert.equal(rush.say('(rush 3)'), '6')
})
test('editing a channel reader keeps the channel selector connected', () => {
  const make = "(let* ((id 'wf-2080) (strip (lambda () (channel id)))) (defun select! (v) (setq id v)) (defun show-me () (strip)))"
  for (const name of ['show-me', 'select!']) for (const reload of [false, true]) {
    const original = talk(make)
    const current = reload ? original.reload() : original
    const [{ fill }] = current.ask(`(describe ${name})`)
    const copy = talk(fill)
    current.ask(fill)
    for (const scene of [copy, current, current.reload()]) {
      assert.equal(scene.ask('(show-me)')[0].shown?.id, scene.ask("(channel 'wf-2080)")[0].shown.id)
      scene.ask("(select! 'master)")
      assert.deepEqual(scene.ask('(show-me)'), scene.ask("(channel 'master)"), fill)
      assert.equal(scene.say('(length (show-me))'), scene.say("(length (channel 'master))"))
    }
  }
})
test('editing a scene-local reader or selector preserves sharing for the rest of the scene', () => {
  const local = '(setq selected (lambda () (channel id)))'
  for (const source of [
    `(let ((id 'wf-2080)) (setq choose! (lambda (next) (setq id next))) ${local})`,
    `(let ((id 'wf-2080)) (defun choose! (next) (setq id next)) ${local})`,
    `(let ((id 'wf-2080)) (defvar choose! (lambda (next) (setq id next))) ${local})`,
  ]) for (const name of ['selected', 'choose!']) {
    const original = talk(source)
    const [{ fill }] = original.ask(`(describe ${name})`)
    for (const scene of [original, talk()]) {
      scene.ask(fill)
      assert.equal(scene.say("(choose! 'drone)"), 'DRONE', fill)
      assert.deepEqual(scene.ask('(selected)'), scene.ask("(channel 'drone)"), fill)
      assert.equal(scene.reload().ask('(selected)')[0].wrong, true)
      scene.lisp.leave()
      assert.match(scene.say('(describe selected)'), /belonged to the last scene/)
    }
  }
})
test('a scene-local name can match the variable shared by its functions', () => {
  const original = talk('(setq n (let ((n 1)) (defun peek () n) (lambda () (incf n))))')
  for (const name of ['peek', 'n']) {
    const [{ fill }] = original.ask(`(describe ${name})`)
    const copy = talk(fill)
    assert.equal(copy.say('(list (n) (peek))'), '(2 2)', fill)
    copy.lisp.leave()
    assert.equal(copy.say('(peek)'), '2')
    assert.equal(copy.reload().say('(peek)'), '2')
    assert.match(copy.say('(describe n)'), /belonged to the last scene/)
  }
})
test('editing one closure keeps the variables it shares through let*, defaults, lists and pairs', () => {
  const cases = [
    ['(let* ((n 1) (by 2)) (defun inc () (incf n by)) (defun get () n))', 'inc', '(list (inc) (get))', '(3 3)'],
    ['(defun install (&optional (n 3) (by 2)) (defun inc () (incf n by)) (defun get () n)) (install)', 'get', '(list (inc) (get))', '(5 5)'],
    ['(defvar fs (let* ((n 2) (by 4)) (cons (lambda () (incf n by)) (lambda () n))))', 'fs', '(list (funcall (car fs)) (funcall (cdr fs)))', '(6 6)'],
    ['(defvar fs (let ((n 1)) (list (lambda () (incf n)) (lambda () n) (lambda () 9))))', 'fs', '(list (funcall (car fs)) (funcall (cadr fs)))', '(2 2)'],
    ['(let* ((n 2) (peek (lambda () n))) (defun both () (incf n) (peek)))', 'both', '(both)', '3'],
    ['(let* ((n 1) (read (lambda () n))) (defun inc () (incf n) (read)) (defun get () (read)))', 'get', '(list (inc) (get))', '(2 2)'],
  ]
  for (const [source, name, call, expected] of cases) {
    const original = talk(source)
    for (const session of [original, original.reload()]) {
      const [{ fill }] = session.ask(`(describe ${name})`)
      const copy = talk(fill)
      assert.equal(copy.say(call), expected, fill)
      assert.equal(talk(fill).reload().say(call), expected, fill)
      session.ask(fill)
      assert.equal(session.say(call), expected, fill)
    }
  }
})
test('replaying shared functions keeps distinct bindings, quoted names and shadowing intact', () => {
  const original = talk('(defvar n 100)', `(let ((x 0))
    (let ((n 1)) (defun a () (incf x) (incf n)) (defun get-a () n))
    (let ((n 10)) (defun b (&optional (n-2 2)) (incf x) (incf n n-2) (list n 'n (let ((n 8)) n))) (defun get-b () n))
    (defun total () (list x n)))`, '(let ((x 300)) (defun unrelated () x))')
  for (const session of [original, original.reload()]) {
    const [{ fill }] = session.ask('(describe a)')
    assert.doesNotMatch(fill, /unrelated/)
    const copy = talk('(defvar n 100)', fill)
    for (const again of [copy, copy.reload()]) {
      const call = '(list (a) (b) (total) (get-a) (get-b))'
      assert.equal(again.say(call), '(2 (12 n 8) (2 100) 2 12)', fill)
      assert.equal(again.say(call), '(3 (14 n 8) (4 100) 3 14)', fill)
    }
  }
})
test('renaming a variable leaves calls to a same-named function alone', () => {
  const examples = [
    ['(let ((list 2)) (defun a () (list list)) (defun b () (+ list list)))', '((2) 4)'],
    ["(let ((cons 3)) (defun a () (funcall #'cons cons 1)) (defun b () (+ cons cons)))", '((3 . 1) 6)'],
    ['(let ((list (lambda (x) (+ x 10)))) (defun a () (list 1)) (defun b () (list 2)))', '(11 12)'],
    ['(let ((shared 1)) (let ((+ 3)) (defun a () (+ + shared)) (defun first-n () +)) (let ((+ 4)) (defun b () (+ + shared)) (defun second-n () +)))', '(4 5)'],
    ['(let ((f nil)) (defun a () (setq f (lambda (x) (+ x 1))) 3) (defun b () (f 4)))', '(3 5)'],
    ['(let ((list nil)) (defun a () (setq list (lambda (x) (+ x 1))) 3) (defun b () (list 4)))', '(3 5)'],
  ]
  for (const [source, expected] of examples) {
    const original = talk(source)
    const [{ fill }] = original.ask('(describe a)')
    const copy = talk(fill)
    for (const session of [original, copy.reload(), copy]) assert.equal(session.say('(list (a) (b))'), expected, fill)
  }
})
test('a function held under the name setf still takes calls after saving or editing', () => {
  const original = talk('(let ((setf (lambda (x) (+ x 3)))) (defun custom () (setf 4)))')
  const [{ fill }] = original.ask('(describe custom)')
  for (const session of [original, original.reload(), talk(fill)]) assert.equal(session.say('(custom)'), '7')
})
test('a name that tests a cond clause is a reference, even when it also names a special form', () => {
  for (const word of ['quote', 'let', 'lambda']) {
    const original = talk(`(let ((${word} t) (n 7)) (defun choose () (cond (${word} n) (t 10))))`)
    const [{ fill }] = original.ask('(describe choose)')
    for (const session of [original, original.reload(), talk(fill)]) assert.equal(session.say('(choose)'), '7', fill)
  }
})
test('each function keeps the values it has', () => {
  // Two counters each have an n.
  const two = talk('(defun counter () (let ((n 0)) (lambda () (setq n (+ n 1)))))', '(defvar all (list (counter) (counter)))', '(funcall (car all))')
  two.ask(two.ask('(describe all)')[0].fill)
  assert.deepEqual([two.say('(funcall (car all))'), two.say('(funcall (cadr all))')], ['2', '1'])
  // A function in what is remembered keeps its own (let).
  const nested = talk('(let ((add (let ((by 2)) (lambda (n) (+ n by))))) (defun more (n) (add n)))')
  nested.ask(nested.ask('(describe more)')[0].fill)
  assert.equal(nested.say('(more 4)'), '6')
  // One that remembers itself has no end.
  assert.equal(talk('(let ((me nil)) (setq me (lambda (n) (me n))) (setq go me))').say('(describe go)'), 'What it remembers can’t be written out.')
  // Whatever stands inside what, and whichever a and b a function finds.
  let seed = 11
  const pick = (all) => {
    seed = (seed * 48271) % 2147483647
    return all[seed % all.length]
  }
  const value = () => pick(['a', 'b', '3', '(+ a b)', '(setq a (+ a 1))', '(let ((b a)) (+ b 1))', '(list a b)', "(funcall (lambda (a) (* a 2)) 4)"])
  const group = (depth) => `(let ((a ${pick([1, 2, 3])}) ${pick(['b', '(b 5)', '(c 6)', '(b (let ((a 4)) (lambda () a)))'])}) ${pick([
    (inner) => `(defun f (x &optional (y ${value()}) (a a)) (list x y ${value()})) ${inner}`, (inner) => `(defun g () ${value()}) ${inner} (defvar h (list 'a (lambda () ${value()})))`,
    (inner) => `${inner} (setq i (lambda () ${value()}))`])(depth ? group(depth - 1) : '(defun e () (list a b))')})`
  const start = ['(defvar a 10)', '(setq b 20)']
  let clicks = 0
  for (let round = 0; round < 60; round++) {
    const line = group(3)
    for (const [name, call] of [['e', '(e)'], ['f', '(f 1)'], ['g', '(g)'], ['h', '(funcall (cadr h))'], ['i', '(i)']]) {
      const [before, after] = [talk(...start, line), talk(...start, line)]
      const [{ fill, wrong }] = after.ask(`(describe ${name})`)
      if (wrong) continue
      clicks++
      after.ask(fill)
      for (let i = 0; i < 2; i++) assert.equal(after.say(call), before.say(call), `${line}: ${call}`)
    }
  }
  assert.ok(clicks > 150, `${clicks} clicks`)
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
  assert.deepEqual([plain.length, lines.length], [12, 14])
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
  // Each remembers the one before it twice, or holds it twice.
  for (const twice of ['(let ((a f) (b f)) (lambda () (a) (b)))', '(list f f)'])
    assert.equal(say(`(setq f (lambda () 1)) (dotimes (i 40) (setq f ${twice})) (describe f)`), 'What it remembers can’t be written out.')
})
test('(describe) knows LFOs and channels', () => {
  for (const name of ['lfo', 'channel']) {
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

test('a correction edits only the name that failed, even if the same word is also data', () => {
  const { ask } = talk()
  for (const [input, wanted] of [
    ["(track 'drone) '(track flow)", "(channel 'drone)\n'(track flow)"],
    ["(let ((track 9)) (track 'drone) track)", "(let ((track 9))\n  (channel 'drone)\n  track)"],
    ["(mapcar 'eql '(1 2) '(1 3)) 'eql", "(mapcar 'eq '(1 2) '(1 3))\n'eql"],
    ["(if #f 1 '#f)", "(if nil 1 '#f)"],
  ]) assert.equal(ask(input)[0].fill, wanted, input)
})
