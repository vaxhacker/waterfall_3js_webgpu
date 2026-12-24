import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { Lisp, read, show, words } from './src/sim/lisp'
      export { SceneLisp } from './src/ui/scene-lisp'
      export { defaults } from './src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.webp': 'dataurl', '.css': 'empty' },
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
  target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const first = (answer) => answer.lines[0]?.text ?? ''
const say = (lisp, line, at = m.defaults) => first(lisp.run(line, at))
const tab = (disk) => {
  const lisp = new m.SceneLisp()
  lisp.restore(disk.values())
  return lisp
}
/** One line in one tab, and what it changed on the disk, as store() in lisp-listener.ts does it. */
function enter(lisp, disk, line) {
  const before = lisp.sources
  const said = say(lisp, line)
  const after = lisp.sources
  for (const name of before.keys()) if (!after.has(name)) disk.delete(name)
  for (const [name, source] of after) if (before.get(name) !== source) disk.set(name, source)
  return said
}
/** Each step is a line and its answer. The page loads again before every one. */
function reloading(...steps) {
  const disk = new Map()
  for (const [line, answer] of steps) {
    const said = enter(tab(disk), disk, line)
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
  const lisp = tab(new Map([['defun incf', '(defun incf (n) (* n 100))'], ['setq decf', '(defvar decf (lambda (n) (* n 10)))']]))
  assert.equal(say(lisp, '(list (incf 2) (decf 2))'), '(200 20)')
  assert.equal(say(lisp, '(defun incf (n) (* n 1000))'), 'INCF')
  assert.equal(say(lisp, "(forget 'incf) (setq n 2) (incf n)"), 'Forgot incf.')
  assert.equal(say(lisp, 'n'), '3')
  assert.match(say(lisp, '(defun incf (n) n)'), /already means something/)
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
  const old = tab(new Map([['defun two', '(defun two (&rest b) (list &rest b))']]))
  assert.equal(say(old, '(two 1 2)'), '(1 2)')
  assert.equal(say(tab(old.sources), '(two 1 2)'), '(1 2)')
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
test('saves of older versions still load, and each function gets a text of its own', () => {
  const text = '(let ((n 2) (by 1)) (defun inc () (setq n (+ n by))) (defun get () n) (defun by-now () by))'
  const disk = new Map(['inc', 'get', 'by-now'].map((name) => [`defun ${name}`, text]))
  disk.set('setq calm', '(setq calm 4)').set('defun storm', '(defun storm () calm)')
  // Every text above makes all three, so the others are written anew without the one that goes.
  assert.equal(enter(tab(disk), disk, "(forget 'get)"), 'Forgot get.')
  assert.deepEqual([...disk.keys()], ['defun inc', 'defun by-now', 'setq calm', 'defun storm'])
  assert.ok(![...disk.values()].some((source) => source.includes('defun get')))
  assert.equal(disk.get('defun storm'), '(defun storm () calm)')
  for (const [line, answer] of [['(inc)', '3'], ['(inc)', '4'], ['(by-now)', '1'], ['(storm)', '4']]) assert.equal(enter(tab(disk), disk, line), answer)
  // A mistake in reading the line writes nothing.
  const same = new Map([['defun inc', text]])
  enter(tab(same), same, ')')
  assert.deepEqual([...same.values()], [text])
})
test('two tabs save side by side', () => {
  const start = '(let ((n 0)) (defun inc () (setq n (1+ n))) (defun get () n) (defun more () (defvar extra (lambda () (setq n (+ n 10))))))'
  const disk = reloading([start])
  let [one, two] = [tab(disk), tab(disk)]
  // Each makes something of its own. Marks from two tabs never meet by chance.
  enter(one, disk, '(let ((m 1)) (defun a () (setq m (1+ m))) (defun b () m))')
  enter(two, disk, '(let ((m 100)) (defun c () (setq m (1+ m))) (defun d () m))')
  one = tab(disk)
  assert.equal(say(one, '(list (a) (b) (c) (d))'), '(2 2 101 101)')
  // One forgets a function, the other replaces another. Both hold.
  one = tab(disk)
  two = tab(disk)
  enter(one, disk, "(forget 'get)")
  enter(two, disk, '(defun inc () "two")')
  assert.deepEqual([say(tab(disk), '(inc)'), tab(disk).sources.has('defun get')], ['"two"', false])
  // What one tab made of it still shares with the rest.
  const again = reloading([start], ['(inc)', '1'])
  one = tab(again)
  two = tab(again)
  enter(one, again, '(more)')
  enter(two, again, "(forget 'more)")
  assert.deepEqual(['(extra)', '(get)', '(inc)'].map((line) => enter(tab(again), again, line)), ['11', '11', '12'])
  // Whichever tab counted last is right, also when the other made something new before or after.
  for (const [line, other] of [['(inc)', '(more)'], ['(more)', '(inc)']]) {
    const both = reloading([start])
    one = tab(both)
    two = tab(both)
    enter(one, both, line)
    enter(two, both, other)
    assert.deepEqual(['(get)', '(extra)', '(get)'].map((ask) => enter(tab(both), both, ask)), ['1', '11', '11'], line)
  }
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

/** Runs whatever it is given, also inside a list, and says what came of it. */
const poke = "(defun poke (x) (cond ((or (null x) (numberp x)) x) ((atom x) (funcall x)) (t (cons (poke (car x)) (poke (cdr x))))))"
const start = `(defvar va 1) (defvar vb 2) (defvar vc 3) ${poke} (let ((va 10)) (let ((vb 20) (vc (lambda () (incf va))))
  (defun fn0 () (incf va)) (defun fn1 () (list va vb)) (defun fn2 () (incf vb))
  (defvar gl0 (lambda () (incf va 5))) (defvar gl1 (list vc (lambda () vb))) (defvar gl2 (cons gl0 vc))))`
/** Random programs with functions that share variables in every way there is. */
function randomLines(seed) {
  let state = seed
  const random = (n) => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) % n
  }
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
test('random programs behave the same with a reload before every line', () => {
  for (let seed = 0; seed < Number(process.env.LISP_SEEDS ?? 15); seed++) {
    const stays = new m.SceneLisp()
    const disk = new Map()
    const lines = randomLines(seed + Number(process.env.LISP_FROM ?? 0))
    for (const [i, line] of lines.entries()) {
      const told = [say(stays, line), enter(tab(disk), disk, line)]
      assert.equal(told[1], told[0], `seed ${seed}: ${lines.slice(0, i + 1).join('\n')}\n${[...disk.values()].join('\n')}`)
    }
    // Each text makes its own name and nothing else.
    for (const [name, source] of disk) {
      const alone = new m.Lisp(() => undefined)
      alone.restore(m.read(source))
      assert.deepEqual([...alone.sources.keys()], [name], source)
    }
    assert.deepEqual([...disk.keys()].sort(), [...stays.sources.keys()].sort())
  }
})
