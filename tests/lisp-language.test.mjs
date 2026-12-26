import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import * as lit from 'lit'

const bundle = async (stdin, options) => {
  const { outputFiles: [{ text }] } = await build({
    stdin: { resolveDir: process.cwd(), ...stdin }, loader: { '.webp': 'dataurl', '.css': 'empty' },
    platform: 'node', packages: 'external', bundle: true, write: false, target: 'es2022', ...options,
  })
  return text
}
const m = await import(`data:text/javascript;base64,${Buffer.from(await bundle({ contents: `
  export * from './src/simulation/lisp/lisp'
  export { SceneLisp } from './src/interface/lisp/scene-lisp'
  export { controls, defaults } from './src/simulation/settings/settings'
  export { allFields } from './src/interface/lisp/lisp-names'
  export { eventLog } from './src/simulation/events/event-log'
  export { emit } from './src/interface/controls/events'
  export { closers, pairAt } from './src/simulation/lisp/lisp-parens'
` }, { format: 'esm', packages: 'bundle' })).toString('base64')}`)
/** Runs the real prompt as a page does, so each one has a memory of its own. What
 * it imports is the same for all of them, so that hundreds open in no time. */
const open = new Function('require', 'module', 'localStorage', 'customElements', await bundle({ contents: await readFile('src/interface/lisp/lisp-listener.ts', 'utf8'), loader: 'ts' }, {
  format: 'cjs', plugins: [{ name: 'outside', setup: ({ onResolve }) => onResolve({ filter: /^\./ }, ({ path }) => ({ path, external: true })) }],
}))
const outside = { ...m, KeepInView: class { show() {} follow() {} }, AnswerFeed: class {} }
/** A tab that shares its disk with others. It saves by itself, and answers a line. */
function tab(disk, access = {}) {
  let prompt
  open((path) => path === 'lit' ? lit : outside, {}, {
    getItem() {
      if (access.noRead) throw Error('Unavailable')
      return JSON.stringify(Object.fromEntries(disk))
    },
    setItem(_, text) {
      if (access.full) throw Error('Quota exceeded')
      disk.clear()
      for (const [name, source] of Object.entries(JSON.parse(text))) disk.set(name, source)
    },
  }, { define: (_, Listener) => { prompt = new Listener() } })
  prompt.settings = m.defaults
  prompt.renderRoot = { querySelector: () => null }
  // Once it is on the screen, it knows what is on the disk.
  prompt.render()
  return (line) => {
    void prompt.enter(line)
    return first(prompt.render().values.find(Array.isArray).at(-1))
  }
}
const first = (answer) => answer.lines[0]?.text ?? ''
const say = (lisp, line, at = m.defaults) => first(lisp.run(line, at))
/** Each step is a line and its answer. The page loads again before every one. */
function reloading(...steps) {
  const disk = new Map()
  for (const [line, answer] of steps) {
    const said = tab(disk)(line)
    if (answer !== undefined) assert.equal(said, answer, `${line} with ${[...disk.values()].join(' ')}`)
  }
  return disk
}

test('setf, incf and decf change names, settings and what your own functions stand for', () => {
  const lisp = new m.SceneLisp()
  const at = { ...m.defaults, flow: 8, mist: 15 }
  const patch = (line) => lisp.run(line, at).patch
  assert.deepEqual(patch('(setf (flow) 18)'), { flow: 18 })
  assert.deepEqual(patch('setf (flow) 18 (mist) (flow)'), { flow: 18, mist: 18 })
  assert.deepEqual(patch('(incf (flow))'), { flow: 9 })
  assert.deepEqual(patch('(incf (flow) 2) (decf (flow)) (decf (mist) 5)'), { flow: 9, mist: 10 })
  assert.deepEqual(patch('(setf (rock-height) 1.5 (sky) "sunset")'), { rockHeight: 1.5, sky: 'Sunset' })
  for (const [line, answer] of [
    ['(setf x 3)', '3'], ['(incf x)', '4'], ['(incf x 6)', '10'], ['(decf x 0.5)', '9.5'], ['(setf x 1 y (+ x 1))', '2'], ['(list x y)', '(1 2)'],
    ['(let ((n 5)) (incf n) (setf n (* n 2)) n)', '12'],
    // Their own function reads without the last value, and writes with it.
    ['(defvar held 1)', 'HELD'], ['(defun held-at (k &optional (v nil)) (if v (setq held (list k v)) 7))', 'HELD-AT'],
    ["(incf (held-at 'a) 3)", '10'], ['held', '(a 10)'], ["(setf (held-at 'b) 5)", '5'], ['held', '(b 5)'],
    ['(let ((spot (lambda (&optional v) (if v (setq x v) x)))) (incf (spot) 41) x)', '42'],
    // What stands in the place is worked out once, before the new value.
    ['(setq log nil) (defun note (n) (setq log (cons n log)) n)', 'NOTE'],
    ['(incf (held-at (note 1)) (note 2)) log', '(2 1)'], ['(setq log nil) (setf (held-at (note 1)) (note 2)) log', '(2 1)'],
  ]) assert.equal(say(lisp, line), answer, line)
})
test('what is no place is refused, and nothing changes', () => {
  const lisp = new m.SceneLisp()
  say(lisp, "(setq l '(1 2)) (setq log 0) (defun storm () (rain 90))")
  for (const [line, message] of [
    ['(setf (car l) 3)', /^\(setf\) can’t change \(car\)\. It takes a name or a setting, as in \(setf \(flow\) 18\)\.$/], ['(incf (car l))', /^\(incf\) can’t change \(car\)/],
    ['(setf (find) "fog")', /can’t change \(find\)/], ['(setf (scene) "lamp street")', /can’t change \(scene\)/], ['(setf 3 4)', /can’t change 3/], ['(setf t 4)', /can’t change t/],
    ["(setf 'x 4)", /can’t change \(quote\)/], ['(setf ((lambda (n) n)) 4)', /can’t change that/], ['(setf (flow) 18 :over 4)', /can’t change :over/],
    ['(setf)', /looks like/], ['(setf (flow))', /looks like/], ['(setf l 1 (flow))', /looks like/], ['(incf)', /looks like/], ['(incf (flow) 1 2)', /looks like/],
    ['(setf (nope) 3)', /There is no nope/], ['(incf never)', /never has no value/], ['(incf l)', /\(incf\) works on numbers, not \(1 2\)/], ['(incf (flow) "a")', /works on numbers/], ['(decf (sky))', /\(decf\) works on numbers/],
    ['(setf (storm) 3)', /\(storm\) takes no values, not 1/], ['(setf (flow) 99)', /flow takes 0 to 24/], ['(incf (flow 3))', /After the value/], ['(setf log 5 (flow) 99)', /flow takes/], ["(funcall 'setf 1 2)", /passed along/],
  ]) {
    const { lines, patch } = lisp.run(line, m.defaults)
    assert.match(lines[0].text, message, line)
    assert.deepEqual([lines[0].wrong, patch], [true, {}], line)
  }
  assert.equal(say(lisp, '(list l log)'), '((1 2) 0)')
})
test('a function people called incf before there was one stays theirs', () => {
  const enter = tab(new Map([['defun incf', '(defun incf (n) (* n 100))'], ['setq decf', '(defvar decf (lambda (n) (* n 10)))']]))
  assert.equal(enter('(list (incf 2) (decf 2))'), '(200 20)')
  assert.equal(enter('(defun incf (n) (* n 1000))'), 'INCF')
  assert.equal(enter("(forget 'incf) (setq n 2) (incf n)"), 'Forgot incf.')
  assert.equal(enter('n'), '3')
  assert.match(enter('(defun incf (n) n)'), /already means something/)
})
test('&optional names can be left out', () => {
  const lisp = new m.SceneLisp()
  for (const [line, answer] of [
    ['(defun f (a &optional b (c (+ a 1)) (d c)) (list a b c d))', 'F'], ['(f 1)', '(1 nil 2 2)'], ['(f 1 2)', '(1 2 2 2)'], ['(f 1 2 nil)', '(1 2 nil nil)'], ['(f 1 2 3 4)', '(1 2 3 4)'],
    ['(f)', '(f) takes 1 to 4 values, not 0.'], ['(f 1 2 3 4 5)', '(f) takes 1 to 4 values, not 5.'],
    ['(defun g (&optional (n 2)) n)', 'G'], ['(list (g) (g 5) (g nil))', '(2 5 nil)'], ['(g 1 2)', '(g) takes up to 1 value, not 2.'],
    ['((lambda (&optional (a 1) (b (* a 2))) (+ a b)) 4)', '12'], ["(mapcar (lambda (a &optional (b 10)) (+ a b)) '(1 2))", '(11 12)'],
    ['(lambda (a &optional b (c 3)) a)', '(lambda (a &optional b (c 3)) a)'],
    ['(defun h (n) n)', 'H'], ['(h)', '(h) takes 1 value, not 0.'],
  ]) assert.equal(say(lisp, line), answer, line)
  for (const [line, message] of [
    ['(defun k (&rest all) all)', /^&rest can’t go there\. A function can have one &optional/], ['(lambda (&key a) a)', /^&key can’t/], ['(defun k (&optional a &optional b) a)', /^&optional can’t go there/],
    ['(defun k (&optional (a 1 2)) a)', /After &optional goes/], ['(defun k (&optional 3) 3)', /After &optional goes/], ['(defun k ((a 1)) a)', /go in parentheses/],
  ]) assert.match(say(lisp, line), message, line)
  // A default belongs to what a function remembers, also under the name of a later value.
  reloading(['(let ((n 4) (b 7)) (defun f (&optional (a b) (b n)) (list a b)))', 'F'], ['(f)', '(7 4)'], ['(f 1)', '(1 4)'], ['(f nil nil)', '(nil nil)'])
  // Before, any word was a name.
  const old = new Map([['defun two', '(defun two (&rest b) (list &rest b))']])
  for (let i = 0; i < 2; i++) assert.equal(tab(old)('(two 1 2)'), '(1 2)')
})
test('what shares a variable still shares it after a reload', () => {
  // Through a (let) in between.
  reloading(['(let ((n 0)) (let ((a 1)) (defun inc () (setq n (+ n a)))) (defun get () n))'], ['(inc)', '1'], ['(inc)', '2'], ['(get)', '2'])
  // Through two globals.
  reloading(['(let ((n 0)) (defvar up (lambda () (setq n (+ n 1)))) (defvar see (lambda () n)))'], ['(up)', '1'], ['(up)', '2'], ['(see)', '2'])
  // One function under two names is still one.
  reloading(['(defvar c (let ((n 0)) (lambda () (setq n (+ n 1)))))'], ['(defvar d c)'], ['(c)', '1'], ['(d)', '2'], ['(eq c d)', 't'],
    ['(defvar e (let ((n 2)) (lambda () (setq n (+ n 1)))))'], ['(eq c e)', 'nil'], ["(length (member c (list e d)))", '1'])
  // In lists, pairs and other functions.
  reloading(['(let ((n 0)) (defvar tools (list (lambda () (setq n (1+ n))) 5 (cons 1 (lambda () n)))) (defun get () n))'],
    ['(funcall (car tools))', '1'], ['(funcall (cdr (nth 2 tools)))', '1'], ['(get)', '1'], ['(defvar more (cons (car tools) 2))'], ['(funcall (car more))', '2'], ['(get)', '2'])
  reloading(['(let ((n 0)) (let ((step (lambda () (setq n (1+ n))))) (defun twice () (step) (step))) (defun get () n))'], ['(twice)', '2'], ['(get)', '2'], ['(twice)', '4'], ['(get)', '4'])
  // Made later, by a function that was saved before.
  reloading(['(let ((n 0)) (defun more () (defun inc () (setq n (1+ n))) (inc)))'], ['(more)', '1'], ['(inc)', '2'], ['(more)', '3'], ['(inc)', '4'])
  // What each let holds is its own, also under one name.
  reloading(['(defvar k 1)'], ['(defun make () (lambda () k))'], ['(let ((k 5)) (let ((f (make))) (defun g () (list k (f)))) (defun set (v) (setq k v)))'], ['(g)', '(5 1)'], ['(set 6)'], ['(g)', '(6 1)'], ['(setq k 2)'], ['(g)', '(6 2)'])
  // A function can remember itself.
  reloading(['(let ((n 3) (down nil)) (setq down (lambda (l) (if (< n 1) l (progn (decf n) (down (cons n l)))))) (defun go-down () (down nil)) (defun fill (v) (setq n v)))'], ['(go-down)', '(0 1 2)'], ['(fill 2)', '2'], ['(go-down)', '(0 1)'])
  // Each turn of a loop has its own.
  reloading(['(defvar fs nil)'], ["(dolist (i '(10 20)) (setq fs (cons (lambda () (incf i)) fs)))"], ['(defvar one (car fs))'], ['(one)', '21'], ['(funcall (car fs))', '22'], ['(funcall (cadr fs))', '11'], ['(eq one (car fs))', 't'])
  // The language puts it together again, whatever people call (list).
  reloading(['(defvar fs (list (lambda () 1) (lambda () 2)))'], ['(defvar list (lambda (a) a))'], ['(defvar cons 3)'], ['(funcall (cadr fs))', '2'])
})
test('one that shares nothing is saved without a mark', () => {
  const disk = reloading(['(let ((a 1) (b 2)) (defun fa () a) (defun fb () b))'], ['(fa)', '1'])
  assert.deepEqual([...disk.values()], ['(let ((a 1)) (defun fa () a))', '(let ((b 2)) (defun fb () b))'])
})
test('one of several can be forgotten or replaced, and the others go on', () => {
  const three = '(let ((n 0)) (defun inc () (setq n (1+ n))) (defun get () n) (defvar see (lambda () (list n))))'
  const disk = reloading([three], ['(inc)', '1'], ["(forget 'get)"], ['(inc)', '2'], ['(see)', '(2)'], ["(forget 'see)"], ['(inc)', '3'])
  assert.deepEqual([...disk.keys()], ['defun inc'])
  reloading([three], ['(inc)', '1'], ['(defun get () "new")'], ['(inc)', '2'], ['(get)', '"new"'], ['(see)', '(2)'], ['(defun inc () 0)'], ['(get)', '"new"'], ['(see)', '(2)'])
  // A second go of the same line has an n of its own.
  reloading([three], ['(inc)', '1'], ['(defvar old see)'], [three], ['(inc)', '1'], ['(inc)', '2'], ['(list (old) (see))', '((1) (2))'])
})
const grouped = '(let ((n 2) (by 1)) (defun inc () (setq n (+ n by))) (defun get () n) (defun by-now () by))'
const olden = () => new Map([...['inc', 'get', 'by-now'].map((name) => [`defun ${name}`, grouped]), ['setq calm', '(setq calm 4)'], ['defun storm', '(defun storm () calm)']])
test('saves of older versions still load, and each function gets a text of its own', () => {
  const disk = olden()
  assert.equal(tab(disk)("(forget 'get)"), 'Forgot get.')
  assert.deepEqual([...disk.keys()], ['defun inc', 'defun by-now', 'setq calm', 'defun storm'])
  assert.ok(![...disk.values()].some((source) => source.includes('defun get')))
  for (const [line, answer] of [['(inc)', '3'], ['(inc)', '4'], ['(by-now)', '1'], ['(storm)', '4']]) assert.equal(tab(disk)(line), answer)
  // What this version can't read stays for one that can.
  const strange = new Map([['defun inc', '(defun inc () 1)'], ['defun car', '(defun car () 1)'], ['defmacro x', '(defmacro x)'], ['setq y', ')']]), was = [...strange]
  assert.equal(tab(strange)('(inc)'), '1')
  assert.deepEqual([...strange], was)
})
test('a broken saved entry rolls back its own definitions and writes before the next one loads', () => {
  const lisp = new m.SceneLisp()
  lisp.restore([
    '(defvar old 1)', '(let ((n 4)) (defun bump () (incf n)) (defun view () n))',
    '(defvar old 8) (missing)', '(let ((n 1)) (defun partial () n) (bump) (missing))',
    '(defun later () (list old (view)))',
  ])
  assert.equal(say(lisp, '(later)'), '(1 4)')
  assert.equal(lisp.sources.has('defun partial'), false)
  assert.equal(say(lisp, '(bump)'), '5')
})
test('an old save that is open in two tabs doesn’t bring back what one of them changed', () => {
  const disk = olden(), [one, two] = [tab(disk), tab(disk)]
  one('(defun inc () "new")')
  one("(forget 'get)")
  assert.equal(two('(+ 1 2)'), '3')
  assert.deepEqual([tab(disk)('(inc)'), disk.has('defun get')], ['"new"', false])
})
test('a failed migration retries with the next change and respects edits in another tab', () => {
  const disk = olden(), access = { full: true }, enter = tab(disk, access)
  assert.equal(enter('(get)'), '2')
  assert.match(enter("(forget 'get)"), /couldn’t save/)
  access.full = false
  assert.equal(enter("(forget 'get)"), 'Forgot get.')
  assert.match(tab(disk)('(get)'), /There is no get/)
  assert.equal(tab(disk)('(inc)'), '3')

  const shared = olden(), blocked = { full: true }, first = tab(shared, blocked)
  const other = tab(shared)
  other('(defun inc () 90)')
  other("(forget 'get)")
  blocked.full = false
  first('(defvar extra 5)')
  assert.equal(tab(shared)('(inc)'), '90')
  assert.equal(shared.has('defun get'), false)
})
test('two tabs save side by side', () => {
  const start = '(let ((n 0)) (defun inc () (setq n (1+ n))) (defun get () n) (defun more () (defvar extra (lambda () (setq n (+ n 10))))))'
  const disk = reloading([start])
  let [one, two] = [tab(disk), tab(disk)]
  // Each makes something of its own. Marks from two tabs never meet by chance.
  one('(let ((m 1)) (defun a () (setq m (1+ m))) (defun b () m))')
  two('(let ((m 100)) (defun c () (setq m (1+ m))) (defun d () m))')
  assert.equal(tab(disk)('(list (a) (b) (c) (d))'), '(2 2 101 101)')
  // One forgets a function, the other replaces another. Both hold.
  ;[one, two] = [tab(disk), tab(disk)]
  one("(forget 'get)")
  two('(defun inc () "two")')
  assert.deepEqual([tab(disk)('(inc)'), disk.has('defun get')], ['"two"', false])
  // What one tab made of it still shares with the rest.
  const again = reloading([start], ['(inc)', '1'])
  ;[one, two] = [tab(again), tab(again)]
  one('(more)')
  two("(forget 'more)")
  assert.deepEqual(['(extra)', '(get)', '(inc)'].map((line) => tab(again)(line)), ['11', '11', '12'])
  // Whichever tab counted last is right, also when the other made something new before or after.
  for (const [line, other] of [['(inc)', '(more)'], ['(more)', '(inc)']]) {
    const both = reloading([start])
    ;[one, two] = [tab(both), tab(both)]
    one(line)
    two(other)
    assert.deepEqual(['(get)', '(extra)', '(get)'].map((ask) => tab(both)(ask)), ['1', '11', '11'], line)
  }
})
test('a tab leaves alone what another one forgot or replaced, unless it makes that itself', () => {
  const three = '(let ((n 0)) (defun inc () (setq n (1+ n))) (defun get () n) (defvar see (list (lambda () n) 5)))'
  for (const [line, name, ask, answer] of [
    ["(forget 'get)", 'defun get', '(get)', /^There is no get/], ["(forget 'see)", 'setq see', '(length see)', /^see has no value/],
    ['(defun get () "new")', 'defun get', '(get)', /^"new"$/], ['(defvar see (list (lambda () "new") 5))', 'setq see', '(funcall (car see))', /^"new"$/], ['(setq see 8)', 'setq see', 'see', /^8$/],
    // The same words, but another n.
    ['(let ((n 50)) (defun get () n))', 'defun get', '(get)', /^50$/],
  ]) {
    const disk = reloading([three]), [one, two] = [tab(disk), tab(disk)]
    one(line)
    const was = disk.get(name)
    assert.deepEqual([two('(inc)'), two('(inc)')], ['1', '2'])
    assert.equal(disk.get(name), was, line)
    assert.match(tab(disk)(ask), answer, line)
    assert.equal(tab(disk)('(inc)'), '3', line)
    // The other tab still has its own, and can put that back.
    assert.equal(two('(get)'), '2', line)
    two('(defun get () n)')
    two(three)
    assert.deepEqual(['(inc)', '(get)', '(funcall (car see))'].map((again) => tab(disk)(again)), ['1', '1', '1'], line)
  }
  // Also when it types just what it still has.
  const disk = reloading(['(defun storm () 90)']), [one, two] = [tab(disk), tab(disk)]
  one("(forget 'storm)")
  two('(defun storm () 90)')
  assert.equal(tab(disk)('(storm)'), '90')
})
test('what can’t be saved fails the line, and nothing changes', () => {
  for (const [make, line, message, ask, answer] of [
    ["(defvar log '(1 2 3)) (dotimes (i 11) (setq log (append log log)))", '(progn (setq log (list log log)) 1)', /too long to write out/, '(length log)', '6144'],
    // The language can write these, but not make them again from that.
    ['(defvar deep (list 1 (lambda () 1)))', '(dotimes (i 1500) (setq deep (list deep)))', /^deep got too big to save/, '(length deep)', '2'],
    // Overflow is rejected as soon as the number is computed, also inside quoted saved data.
    ['(defvar big 1e200)', '(setq big (* big big))', /^That number is too big\.$/, 'big', /^1e\+200$/],
    ['(defvar nums (list 1))', '(setq nums (list (* 1e200 1e200)))', /^That number is too big\.$/, 'nums', /^\(1\)$/],
    ["(defvar pair '(1 . 2))", '(setq pair (cons 1 (* 1e200 1e200)))', /^That number is too big\.$/, 'pair', /^\(1 \. 2\)$/],
    // Every function has a long list of its own.
    ["(defvar log '(1 2 3)) (dotimes (i 11) (setq log (append log log)))", '(defvar fs nil) (dotimes (i 5000) (let ((l log)) (setq fs (cons (lambda () l) fs))))', /too long to write out/, '(length log)', '6144'],
  ]) {
    const disk = reloading([make]), enter = tab(disk), was = [...disk]
    assert.match(enter(line), message, line)
    assert.deepEqual([...disk], was, line)
    for (const again of [enter, tab(disk)]) assert.match(again(ask), answer instanceof RegExp ? answer : RegExp(`^${answer}$`), line)
  }
})
test('steps of a tenth land on the limit', () => {
  for (const [line, text] of [
    ['(flow 23.7) (dotimes (i 3) (incf (flow) 0.1))', 'flow 24 m³/s'], ['(rain 0.3) (dotimes (i 3) (decf (rain) 0.1))', 'rain 0%'], ['(rain 0.3) (dotimes (i 3) (rain (- (rain) 0.1)))', 'rain 0%'],
    ['(rain 1) (dotimes (i 6) (decf (rain) (/ 1 6)))', 'rain 0%'], ['(flow 23.9) (incf (flow) 0.101)', /^flow takes 0 to 24/], ['(flow 0) (decf (flow) 0.001)', /^flow takes/],
  ]) {
    const { lines, patch } = new m.SceneLisp().run(line, m.defaults)
    if (typeof text === 'string') assert.equal(lines[0].text, text, line)
    else assert.match(lines[0].text, text, line)
    for (const value of Object.values(patch)) assert.ok(value === 0 || value === 24, line)
  }
})
test('marks are for saves only', () => {
  const lisp = new m.SceneLisp()
  // Typed, a mark is a name like any other.
  say(lisp, '(let (:abc (n 3)) (defun inc () (setq n (1+ n)))) (let (:abc (n 5)) (defun get () n))')
  assert.equal(say(lisp, '(list (inc) (inc) (get))'), '(4 5 5)')
  assert.equal(say(lisp, '(let ((n 9)) (let (:abc) (defun nine () n))) (list (inc) (nine))'), '(6 9)')
  // And nobody gets to see one.
  say(lisp, '(setq f (let ((n 0)) (lambda () (setq n (1+ n))))) (setq two (list f f)) (defvar saved f) (defvar twice f)')
  lisp.leave()
  assert.equal(say(lisp, 'f'), 'f belonged to the last scene. (defvar f (let ((n 0)) (lambda () (setq n (1+ n))))) keeps it.')
  assert.equal(say(lisp, 'two'), 'two belonged to the last scene. (defvar two …) keeps it.')
  assert.ok(lisp.sources.get('setq saved').includes('(:'))
})
test('marks go with the last function that needs them', () => {
  const lisp = new m.Lisp(() => undefined)
  const marks = () => {
    void lisp.sources
    return lisp.state.flatMap((names) => [...names.keys()]).filter((name) => name.startsWith(':')).length
  }
  const run = (line) => lisp.run(m.read(line))
  run('(let ((n 0)) (defun inc () (setq n (1+ n))) (defun get () n))')
  assert.equal(marks(), 1)
  for (let i = 0; i < 5; i++) {
    run('(let ((n 0)) (defun inc () (setq n (1+ n))) (defun get () n))')
    assert.equal(marks(), 1)
  }
  run('(defun inc () 1)')
  run('(defun get () 1)')
  assert.equal(marks(), 0)
})
test('functions in a loop don’t hold the page up', () => {
  const lisp = new m.SceneLisp()
  say(lisp, "(defvar log '(1 2 3)) (dotimes (i 11) (setq log (append log log)))")
  const start = process.cpuUsage()
  assert.equal(say(lisp, '(let ((l log)) (dotimes (i 20000) (defun f () l)))'), 'nil')
  const { user } = process.cpuUsage(start)
  assert.ok(user < 1e6, `${user / 1000} ms`)
  assert.equal(say(lisp, '(length (f))'), '6144')
})
test('a line that fails leaves marks and what they share alone', () => {
  const lisp = new m.SceneLisp()
  say(lisp, '(let ((n 0)) (defun inc () (setq n (1+ n))) (defun more () (defvar see (lambda () n))))')
  say(lisp, '(defvar alone (let ((k 1)) (lambda () k)))')
  const { sources } = lisp
  for (const line of ['(inc) (flow 99)', '(more) (inc) (flow 99)', '(defvar second alone) (flow 99)']) {
    assert.match(say(lisp, line), /flow takes/)
    assert.deepEqual(lisp.sources, sources, line)
  }
})

/** Whole numbers below n, the same ones for the same seed. */
function dice(seed) {
  let state = seed
  return (n) => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) % n
  }
}
/** Runs whatever it is given, also inside a list, and says what came of it. */
const poke = "(defun poke (x) (cond ((or (null x) (numberp x)) x) ((atom x) (funcall x)) (t (cons (poke (car x)) (poke (cdr x))))))"
const start = `(defvar va 1) (defvar vb 2) (defvar vc 3) ${poke} (let ((va 10)) (let ((vb 20) (vc (lambda () (incf va))))
  (defun fn0 () (incf va)) (defun fn1 () (list va vb)) (defun fn2 () (incf vb))
  (defvar gl0 (lambda () (incf va 5))) (defvar gl1 (list vc (lambda () vb))) (defvar gl2 (cons gl0 vc))))`
/** Random programs with functions that share variables in every way there is. */
function randomLines(seed) {
  const random = dice(seed)
  const pick = (list) => list[random(list.length)]
  const some = (least, more, make) => Array.from({ length: least + random(more) }, make).join(' ')
  const variable = () => pick(['va', 'vb', 'vc'])
  const global = () => pick(['gl0', 'gl1', 'gl2'])
  const named = () => pick(['fn0', 'fn1', 'fn2'])
  const digit = () => String(random(9))
  /** Something for a function to do. */
  const act = (deep) => {
    const v = variable()
    const plain = [() => v, () => `(poke ${v})`, () => `(if (numberp ${v}) (incf ${v}) (setq ${v} 7))`, () => `(if (numberp ${v}) (incf ${v}) (poke ${v}))`]
    return pick(deep > 3 ? plain : [...plain, ...plain, () => `(${named()})`, () => `(setq ${v} ${thing(deep + 1)})`, () => `(let ((${variable()} ${thing(deep + 1)})) ${act(deep + 1)})`,
      () => `(progn (defun ${named()} () ${act(deep + 1)}) ${v})`, () => `(progn (defvar ${global()} ${thing(deep + 1)}) ${v})`])()
  }
  const lambda = (deep) => pick([() => `(lambda () ${some(1, 2, () => act(deep + 1))})`, () => `(lambda (&optional (${variable()} ${variable()}) (${variable()} 1)) ${act(deep + 1)})`])()
  /** Something for a variable to hold. */
  const thing = (deep) => deep > 3 ? digit() : pick([digit, variable, global, () => lambda(deep), () => lambda(deep), () => lambda(deep), () => `(list ${some(1, 2, () => thing(deep + 1))})`, () => `(cons ${thing(deep + 1)} ${thing(deep + 1)})`, () => `'${named()}`])()
  const block = (deep) => `(${pick(['let', 'let', 'let*'])} (${some(1, 2, () => `(${variable()} ${thing(1)})`)}) ${some(1, 3, () => deep < 3 && !random(3) ? block(deep + 1)
    : pick([() => `(defun ${named()} () ${act(1)})`, () => `(defun ${named()} () ${act(1)})`, () => `(defvar ${global()} ${thing(1)})`, () => `(setq ${variable()} ${thing(1)})`])())})`
  const ask = () => pick([() => `(poke ${global()})`, () => `(poke (${named()}))`, () => `(list (${named()}) (${named()}))`, () => `(eq ${global()} ${global()})`, () => `(list (eq (car gl1) ${global()}) ${global()} ${variable()})`])()
  return [start, ...Array.from({ length: 30 }, () => pick([ask, ask, ask, ask, ask, ask, () => block(1), () => block(1), () => `(defvar ${global()} ${thing(1)})`, () => `(defun ${named()} () ${act(1)})`,
    () => `${ask()} (flow 99)`, () => random(3) ? ask() : `(forget '${pick([named, global])()})`])())]
}
const seeds = Array.from({ length: Number(process.env.LISP_SEEDS ?? 6) }, (_, i) => i + Number(process.env.LISP_FROM ?? 0))
/** What the text of a save makes when it is alone. */
function makes(source) {
  const alone = new m.Lisp(() => undefined)
  alone.restore(m.read(source))
  return [...alone.sources.keys()]
}
test('random programs behave the same with a reload before every line', () => {
  for (const seed of seeds) {
    const stays = new m.SceneLisp(), disk = new Map(), lines = randomLines(seed)
    for (const [i, line] of lines.entries()) {
      const told = [say(stays, line), tab(disk)(line)]
      assert.equal(told[1], told[0], `seed ${seed}: ${lines.slice(0, i + 1).join('\n')}\n${[...disk.values()].join('\n')}`)
    }
    for (const [name, source] of disk) assert.deepEqual(makes(source), [name], source)
    assert.deepEqual([...disk.keys()].sort(), [...stays.sources.keys()].sort())
  }
})
test('in two tabs, the last one to make or forget something is right', () => {
  for (const seed of seeds) {
    const random = dice(seed), names = ['inc', 'get', 'see'], disk = new Map(), log = []
    /** Who made each name last, by tab and on the disk. */
    const made = new Map(), known = [new Map(), new Map()], tabs = [tab(disk), tab(disk)]
    const key = (name) => name === 'see' ? 'setq see' : `defun ${name}`
    for (let i = 0; i < 40; i++) {
      const at = random(2), name = names[random(3)], id = `"by ${i}"`
      if (!random(6)) [tabs[at], known[at]] = [tab(disk), new Map(made)]
      const make = (all, line) => {
        for (const each of all) for (const where of [made, known[at]]) where.set(each, id)
        return line
      }
      const line = [
        () => make(names, `(let ((n ${i})) (defun inc () ${id} (setq n (1+ n))) (defun get () ${id} n) (defvar see (list (lambda () ${id} (incf n)) 1)))`),
        () => make([name], name === 'see' ? `(defvar see (lambda () ${id}))` : `(defun ${name} () ${id} 7)`),
        () => {
          for (const where of known[at].has(name) ? [made, known[at]] : []) where.delete(name)
          return `(forget '${name})`
        },
        ...Array(4).fill(() => '(inc)'), () => '(funcall (car see))', () => '(get)',
      ][random(9)]()
      log.push(`${at}> ${line}`)
      tabs[at](line)
      const said = `seed ${seed}: ${log.join('\n')}\n${[...disk.values()].join('\n')}`
      assert.deepEqual([...disk.keys()].sort(), [...made.keys()].map(key).sort(), said)
      for (const [each, by] of made) {
        const source = disk.get(key(each))
        assert.ok(source.includes(by), said)
        assert.deepEqual(makes(source), [key(each)], said)
      }
    }
  }
})

test('a sequential binding owns one cell, even through a reload', () => {
  const lisp = new m.SceneLisp()
  for (const [form, want] of [
    ['(let* ((x 1) (y (incf x))) (list x y))', '(2 2)'],
    ['(let ((x 1)) (let* ((f (lambda () x)) (x 5)) (f)))', '1'],
    ['(let* ((x 1) (f (lambda () (incf x))) (x 10)) (list (f) x (f)))', '(2 10 3)'],
    ["(let ((twice (lambda (n) (* n 2)))) (mapcar #'twice '(1 2 3)))", '(2 4 6)'],
    ["(let ((f (lambda (x) (+ x 1)))) (let ((g #'f)) (let ((f (lambda (x) 0))) (g 6))))", '7'],
  ]) assert.equal(say(lisp, form), want, form)
  reloading(['(let* ((x 1) (f (lambda () (incf x))) (x 10)) (defun both () (list (f) x)))'], ['(both)', '(2 10)'], ['(both)', '(3 10)'])
  reloading(['(let ((x 1)) (defun peek (&optional (f (lambda () x)) (x 9)) (list (f) x)))'], ['(peek)', '(1 9)'])
  reloading(['(defun save-reader (x &optional (f (lambda () x)) (y (incf x))) (defvar reader f))'], ['(save-reader 5)'], ['(reader)', '6'])
})

test('printing an answer rounds it, saving a value or code keeps all its digits', () => {
  const lisp = new m.SceneLisp()
  assert.equal(say(lisp, '(+ .1 .2)'), '0.3')
  reloading(['(defvar third (/ 1 3))'], ['(= (* third 3) 1)', 't'],
    ['(defun large (&optional (n 1234567890123)) (- n 1234567890123))'], ['(large)', '0'],
    ['(let ((n (/ 1 3))) (defun triple () (= (* n 3) 1)))'], ['(triple)', 't'])
  assert.match(say(lisp, '(defun too-big () 1e309)'), /too big/)
  assert.equal(lisp.sources.size, 0)
})

test('empty lists behave like nil for arithmetic, switches and mixer parts before and after reload', () => {
  for (const expr of ["'()", '(list)', "(cdr '(1))", "(mapcar #'1+ nil)", "(remove-if #'numberp '(1))", 'nil']) {
    const lisp = new m.SceneLisp(), again = new m.SceneLisp()
    say(lisp, `(defvar flag ${expr})`)
    again.restore(lisp.sources.values())
    for (const which of [lisp, again]) {
      assert.equal(say(which, '(list (null flag) (eq nil flag) (+ 3 flag))'), '(t t 3)', expr)
      assert.equal(which.run('(fire flag)', m.defaults).patch.fire, false, expr)
      assert.equal(which.run("(channel 'drone :mute flag)", m.defaults).patch.audioMixDroneMute, 0, expr)
    }
  }
})

test('checking an assignment respects defaults and the exact scope of each binding', () => {
  for (const body of [
    '(&optional (x (setq flow 2))) x', '(&optional (x (setf flow 2)) flow) x',
    '() (let ((flow 1)) flow) (setq flow 2)', '() (dolist (flow nil)) (setq flow 2)',
    '() (lambda (flow) flow) (setq flow 2)', '() (let ((flow 1) (x (setq flow 2))) x)',
    '() (let* ((x (setq flow 2)) (flow 3)) x)',
  ]) {
    const lisp = new m.SceneLisp()
    assert.match(say(lisp, `(defun wet ${body})`), /flow is a setting/, body)
    assert.equal(lisp.sources.size, 0)
  }
  for (const body of ['(&optional (flow 1) (x (setq flow 2))) x', '() (let* ((flow 1) (x (setq flow 2))) x)', "() '(setq flow 2) 2"])
    reloading([`(defun wet ${body})`, 'WET'], ['(wet)', '2'])
  const disk = reloading(["(let ((n 99)) (defun quoted-n () 'n) (defun inner-n () (let ((n 7)) n)))"], ['(inner-n)', '7'], ['(quoted-n)', 'N'])
  assert.ok([...disk.values()].every(text => !text.includes('99')))
})

test('a refused write rolls back globals, closures and locals, and a retry works', () => {
  const disk = new Map(), access = {}, enter = tab(disk, access)
  enter('(let ((x 3)) (defun step-up () (incf x)) (defun total () x)) (defvar count 2) (setq scratch 8)')
  const before = [...disk]
  access.full = true
  assert.match(enter('(step-up) (setq scratch 5 count 9) (defun fresh () 12) (flow 17)'), /couldn’t save.*Nothing changed/)
  assert.equal(enter('(list scratch count (total))'), '(8 2 3)')
  assert.match(enter('(fresh)'), /There is no fresh/)
  assert.match(enter("(forget 'step-up)"), /couldn’t save/)
  assert.deepEqual([...disk], before)
  access.full = false
  access.noRead = true
  assert.match(enter('(defvar other 1)'), /couldn’t read.*Nothing changed/)
  assert.deepEqual([...disk], before)
  access.noRead = false
  assert.equal(enter('(step-up)'), '4')
  assert.equal(tab(disk)('(total)'), '4')
})

test('explicitly setting the same primitive in another tab counts as a write', () => {
  for (const write of ['(defvar n 3)', '(setq n 3)', '(setf n 3)']) {
    const disk = reloading(['(defvar n 3)']), [a, b] = [tab(disk), tab(disk)]
    a("(forget 'n)")
    b('(defvar other 1)')
    assert.equal(disk.has('setq n'), false)
    b(write)
    assert.equal(tab(disk)('n'), '3', write)
  }
})

test("a function argument works in call position whether it came from a lambda, defun or #'", () => {
  reloading(
    ['(defun twice (f x) (f (f x)))'],
    ["(twice #'1+ 40)", '42'],
    ['(twice (lambda (n) (+ n 2)) 38)', '42'],
    ['(defun add-one (x) (1+ x))'], ["(twice #'add-one 40)", '42'],
    ["(defvar add #'+)"], ['(add 1 2 3)', '6'],
    ["(defvar fs (list #'1+ #'1- (lambda (x) (* x 2))))"],
    ["(mapcar (lambda (f) (f 5)) fs)", '(6 4 10)'],
    ["(let ((f (car fs))) (defun up (n) (f n)))"], ['(up 41)', '42'],
    ["(let ((f 'flow)) (list f (funcall f)))", `(flow ${m.defaults.flow})`],
    ["(list (eq #'+ #'+) (eq #'+ '+))", '(t nil)'],
  )
  const lisp = new m.SceneLisp()
  say(lisp, "(defvar f #'1+)")
  const { fill } = lisp.run('(describe f)', m.defaults).lines[0]
  assert.equal(fill, "(defvar f #'1+)")
  say(lisp, fill)
  assert.equal(say(lisp, '(f 41)'), '42')
})
