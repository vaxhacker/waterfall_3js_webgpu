import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { Lisp, read, show, words } from './src/simulation/lisp/lisp'
      export { SceneLisp, fieldNamed, lispName } from './src/interface/lisp/scene-lisp'
      export { LoadedScenes, sceneToken } from './src/interface/scenes/loaded-scenes'
      export { known } from './src/interface/settings/explorer/setting-finder'
      export { isText } from './src/interface/settings/catalog'
      export { defaults, preset, presets } from './src/simulation/settings/settings'
      export { applyPatch } from './src/simulation/settings/recipe'
      export { EditHistory } from './src/simulation/history/edit-history'
      export { EventLog } from './src/simulation/events/event-log'
      export { appDirectory } from './src/interface/apps/app-directory'
      export { waterfall } from './src/interface/lisp/falls-text'
      export { inked } from './src/interface/lisp/ascii-picture'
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
const alone = () => new m.Lisp(() => undefined)
const value = (text, lisp = alone()) => m.show(lisp.run(m.read(text)))
const first = (answer) => answer.lines[0].text

test('the language reads, computes and prints', () => {
  for (const [text, result] of [
    ['(+ 1 2 (* 3 4))', '15'], ['(- 5)', '-5'], ['(/ 1 4)', '0.25'], ['(+ .1 .2)', '0.3'], ["'(a \"b \\\"c\\\"\" 3)", '(a "b \\"c\\"" 3)'],
    ['(if nil 1 2)', '2'], ["(if '() 1 2)", '2'], ['(if (< 1 2 3) "yes")', '"yes"'], ['(let ((a 2) (b 3)) (* a b))', '6'],
    ['(setq n 0) (dotimes (i 5) (setq n (+ n i))) n', '10'], ['((lambda (x) (* x x)) 7)', '49'],
    ['(defun fact (n) (if (< n 2) 1 (* n (fact (- n 1))))) (fact 10)', '3628800'],
    ["(cons 1 (cdr '(2 3)))", '(1 3)'], ["(car '(a b))", 'a'], ["(cdr '(a))", 'nil'], ['(car nil)', 'nil'], ['(cons 1 nil)', '(1)'],
    ['(cons 1 2)', '(1 . 2)'], ['(cons 0 (cons 1 2))', '(0 1 . 2)'], ['(cdr (cons 1 2))', '2'], ["'(1 . (2 3))", '(1 2 3)'], ["(cdr '(a b . c))", '(b . c)'],
    ["(cadr '(a b c))", 'b'], ["(cddr '(a b c))", '(c)'], ["(caddr '(a b c))", 'c'], ["(caar '((a) b))", 'a'], ["(cdar '((a z) b))", '(z)'],
    ["(append '(1) nil '(2 3))", '(1 2 3)'], ["(reverse '(1 2 3))", '(3 2 1)'], ["(last '(1 2 3))", '(3)'], ["(member 2 '(1 2 3))", '(2 3)'],
    ["(cdr (assoc 'b '((a . 1) (b . 2))))", '2'], ["(mapcar #'+ '(1 2 3) '(10 20))", '(11 22)'], ["(mapcar 'car '((a b) (c d)))", '(a c)'],
    ["(reduce #'max '(3 9 4))", '9'], ["(apply '+ 1 '(2 3))", '6'], ["(funcall (lambda (x) (* x 2)) 4)", '8'], ["(remove-if-not 'numberp '(1 a 2))", '(1 2)'], ["(remove-if 'numberp '(1 a 2))", '(a)'],
    ["(list (atom 'a) (atom '(a)) (consp nil) (listp nil) (null '()) (eq 'a 'a))", '(t nil nil t t t)'], ['(mod -1 5)', '4'], ['(max 3 9 4)', '9'], ['(min 3 9 2)', '2'],
    ['(cond ((< 2 1) "a") ((< 1 2) "b") (t "c"))', '"b"'], ['(and 1 2)', '2'], ['(and 1 nil 2)', 'nil'], ['(or nil 3 (nope))', '3'], ['(when nil 1)', 'nil'], ['(unless nil 1 2)', '2'],
    ['(let* ((a 2) (b (* a 3))) b)', '6'], ["(setq s 0) (dolist (x '(1 2 3)) (setq s (+ s x))) s", '6'],
    ["(defun len (l) (if l (1+ (len (cdr l))) 0)) (setq l nil) (dotimes (i 150) (setq l (cons i l))) (len l)", '150'], ["(nth 1 '(a b))", 'b'], ['(+ 1 (* 2 3', '7'], ['; nothing', 'nil'], ['(equal (list 1 2) (list 1 2))', 't'],
    ['(let ((n 5)) (setq f (lambda () n))) (let ((n 9)) (f))', '5'], ['(setq a 1 b (+ a 1)) (list a b)', '(1 2)'],
  ]) assert.equal(value(text), result, text)
})
test('mistakes end with an explanation', () => {
  for (const [text, message] of [
    ['(+ 1 "a")', /works on numbers/], ['(/ 1 0)', /divides by zero/], [')', /too many/], ['x', /no value/], ['(nope)', /There is no nope/],
    ['(defun deep () (1+ (deep))) (deep)', /too many times/], ['(defun loop () (loop)) (loop)', /300,000 steps/], ['(dotimes (i 1000000) i)', /300,000 steps/], ['(defun if () 1)', /already means/],
    ['(defun f (a) a) (f)', /takes 1 value, not 0/], ['(car 3)', /needs a list/], ['(1 2)', /not a function/],
    ["(cadr '(1 . 2))", /needs a list/], ["(length '(1 . 2))", /needs a list/], ["'(1 . )", /dot goes before/], ["(funcall 'if 1)", /passed along/], ["(mapcar 'nope '(1))", /There is no nope/],
    ['(floor 7 2)', /\(floor\) takes 1 value, not 2/], ['(mod 7 4 2)', /takes 2 values, not 3/], ["(cadr '(1 2) 3)", /takes 1 value/], ['(if t 1 2 3)', /looks like/], ['(setq a 1 2 3)', /looks like/], ['(setq a 1 b)', /looks like/],
    ["(setq l '(1)) (dotimes (i 60) (setq l (append l l)))", /too long/], ["(setq l '(1)) (dotimes (i 60) (setq l (list l l))) l", /too long/], ['(dotimes (i 1000000))', /300,000 steps/], ['(lambda)', /looks like/],
  ]) assert.throws(() => value(text), message, text)
})
test('a call at the end of a function goes on for as long as it likes', () => {
  for (const [text, result] of [
    ['(defun down (n) (if (= n 0) 0 (down (- n 1)))) (down 30000)', '0'],
    ['(defun even (n) (if (= n 0) t (odd (- n 1)))) (defun odd (n) (if (= n 0) nil (even (- n 1)))) (list (even 9001) (odd 9001))', '(nil t)'],
    ['(defun sum (n all) (let ((m (- n 1)) (more (+ all n))) (cond ((= m 0) more) (t (sum m more))))) (sum 9000 0)', '40504500'],
    ['(defun f (n) (let* ((m (- n 1))) (when t (unless nil (progn (and t (or nil (if (< m 1) (list n m) (f m))))))))) (f 9000)', '(1 0)'],
    ["(defun f (n) (if (= n 0) 0 (funcall 'f (- n 1)))) (f 9000)", '0'], ["(defun f (n) (if (= n 0) 0 (apply (lambda (m) (f m)) (list (- n 1))))) (f 9000)", '0'],
    // Each call keeps its own n, also in a function made on the way.
    ['(defun f (n made) (if (= n 0) (mapcar (lambda (each) (funcall each)) made) (f (- n 1) (cons (lambda () n) made)))) (f 3 nil)', '(1 2 3)'],
    ['(list (and) (or) (and 1 nil) (or nil nil) (progn))', '(t nil nil nil nil)'],
  ]) assert.equal(value(text), result, text)
  assert.throws(() => value('(defun sum (n) (if (= n 0) 0 (+ n (sum (- n 1))))) (sum 5000)'), /too many times/)
})
test('every setting has a name of its own', () => {
  const commands = ['scene', 'scenes', 'find', 'describe', 'forget', 'open', 'close', 'events', 'history', 'undo', 'redo', 'help', 'bye']
  assert.ok(!commands.some((name) => m.words.includes(name)))
  const keys = Object.keys(m.defaults).filter((key) => m.known(key) && !m.isText(key))
  assert.equal(new Set(keys.map(m.lispName)).size, keys.length)
  for (const key of keys) {
    assert.equal(m.fieldNamed(m.lispName(key)), key)
    assert.ok(!m.words.includes(m.lispName(key)) && !commands.includes(m.lispName(key)), key)
  }
})
test('a line changes settings, or nothing at all', () => {
  const lisp = new m.SceneLisp()
  const at = { ...m.defaults, flow: 8, mist: 15 }
  assert.equal(first(lisp.run('(flow)', at)), 'flow 8 m³/s')
  assert.deepEqual(lisp.run('flow 18', at).patch, { flow: 18 })
  assert.deepEqual(lisp.run('(flow (+ (flow) 2)) (flow (* 2 (flow)))', at).patch, { flow: 20 })
  assert.deepEqual(lisp.run('(sky "sunset") (rock-height 1.5)', at).patch, { sky: 'Sunset', rockHeight: 1.5 })
  assert.deepEqual(lisp.run('(fire t)', at).patch, { fire: true })
  for (const wrong of ['(mist 50) (flow 99)', '(flow "wet")', '(flow nil)', '(sky "Plaid")', '(fire 3)', '(flow 18 :over)', '(flow 18 4)', '(sky "Sunset" :over 4)', '(flow (/ 1 0))']) {
    const answer = lisp.run(wrong, at)
    assert.deepEqual([answer.patch, answer.glides.size, answer.lines[0].wrong], [{}, 0, true], wrong)
  }
  assert.match(first(lisp.run('(flow 99)', at)), /flow takes 0 to 24 m³\/s\. Nothing changed/)
  const { glides, patch } = lisp.run('(flow 18 :over 4)', at)
  assert.deepEqual([[...glides], patch], [[['flow', { to: 18, seconds: 4 }]], {}])
})
test('a change can bring others, in the order they were asked for', () => {
  const lisp = new m.SceneLisp()
  const at = { ...m.preset(0), liquid: 'Water', viscosity: 1 }
  const honey = m.applyPatch(at, { liquid: 'Honey' }).viscosity
  assert.ok(honey > 1000)
  const after = (line) => m.applyPatch(at, lisp.run(line, at).patch)
  assert.equal(after('(liquid "Honey") (viscosity (* 2 (viscosity)))').viscosity, honey * 2)
  assert.equal(after('(viscosity 5) (liquid "Honey")').viscosity, honey)
  assert.equal(after('(liquid "Honey") (viscosity 5)').viscosity, 5)
  assert.equal(first(lisp.run('(liquid "Honey") (list (viscosity))', at)), `liquid Honey`)
  // An ordinary line sends only what it names.
  assert.deepEqual(lisp.run('(flow 3) (mist 4) (flow 5)', at).patch, { mist: 4, flow: 5 })
  assert.deepEqual(lisp.run('(liquid "Honey")', at).patch, { liquid: 'Honey' })
  // A later liquid replaces a move that has not started.
  assert.equal(lisp.run('(viscosity 9 :over 2) (liquid "Honey")', at).glides.size, 0)
  assert.equal(lisp.run('(liquid "Honey") (viscosity 9 :over 2)', at).glides.get('viscosity').to, 9)
})
test('an unclear scene stops the line', () => {
  const answer = new m.SceneLisp().run('(scene "rain") (flow 2)', m.defaults)
  assert.deepEqual([answer.patch, answer.visit], [{}, undefined])
  assert.match(first(answer), /Which one/)
})
test('answers show the value of the whole line', () => {
  const lisp = new m.SceneLisp()
  const texts = (line) => lisp.run(line, m.defaults).lines.map(({ text }) => text)
  const [count] = texts('(length (scenes "rain"))')
  assert.ok(Number(count) > 3)
  assert.equal(texts('(length (scenes "rain"))').length, 1)
  assert.equal(texts('(car (scenes "rain"))').length, 1)
  assert.deepEqual(texts('(flow 18) (+ 1 2)'), ['flow 18 m³/s', '3'])
  assert.deepEqual(texts('(flow 18)'), ['flow 18 m³/s'])
  assert.deepEqual(texts('; only a comment'), [])
})
test('what a setting refuses is said, and nothing changes', () => {
  const lisp = new m.SceneLisp()
  const sdr = lisp.run('(hdr t) (flow 18)', { ...m.defaults, hdr: false }, { noHdr: 'SDR output.' })
  assert.deepEqual([sdr.patch, first(sdr)], [{}, 'SDR output. Nothing changed.'])
  assert.deepEqual(lisp.run('(hdr t)', { ...m.defaults, hdr: false }).patch, { hdr: true })
  assert.match(first(lisp.run('(rocks t)', m.defaults)), /There is no rocks/)
})
test('a variable with a setting\u2019s name leaves the setting alone', () => {
  const lisp = new m.SceneLisp()
  lisp.run('(defvar flow 3)', m.defaults)
  assert.deepEqual(lisp.run('flow 18', m.defaults).patch, { flow: 18 })
  assert.equal(first(lisp.run('flow', m.defaults)), '3')
})
test('saved functions and variables work after a reload', () => {
  const lisp = new m.SceneLisp()
  for (const line of ['(defun five () (funcall (lambda () 5)))', '(defvar calm 4)', '(defvar words (list "a" (quote b) nil 1.5))', '(defvar twice (lambda (n) (* 2 n)))', '(defvar kept (let ((n 1)) (lambda () n)))', '(defun easy () (flow calm))']) lisp.run(line, m.defaults)
  const again = new m.SceneLisp()
  again.restore(lisp.sources.values())
  assert.equal(first(again.run('(five)', m.defaults)), '5')
  assert.deepEqual(again.run('(easy)', m.defaults).patch, { flow: 4 })
  assert.equal(first(again.run('words', m.defaults)), '("a" b nil 1.5)')
  assert.equal(first(again.run('(twice 4)', m.defaults)), '8')
  assert.equal(first(again.run('(funcall kept)', m.defaults)), '1')
  again.run('(setq calm 9) (flow 99)', m.defaults)
  assert.equal(first(again.run('calm', m.defaults)), '4')
  again.run("(forget 'calm)", m.defaults)
  assert.ok(!again.sources.has('setq calm'))
})
test('a list of functions works after a reload', () => {
  const lisp = new m.SceneLisp()
  const run = (line, on = lisp) => first(on.run(line, m.defaults))
  run('(defvar fs (list (lambda (n) (* 2 n)) (quote calm) 7 (list (lambda () "deep"))))')
  run('(defvar two (cons 1 (lambda (n) (+ n 1))))')
  run('(defvar kept (list 1 (let ((n 5)) (lambda () n))))')
  const again = new m.SceneLisp()
  again.restore(lisp.sources.values())
  for (const [line, answer] of [['(funcall (car fs) 3)', '6'], ['(funcall (car (car (cdr (cdr (cdr fs))))))', '"deep"'],
    ['(funcall (cdr two) 4)', '5'], ['(funcall (car (cdr kept)))', '5']]) {
    assert.equal(run(line), answer)
    assert.equal(run(line, again), answer, line)
  }
  assert.equal(run('(cdr (cdr fs))', again), run('(cdr (cdr fs))'))
  assert.equal(run('(car (cdr fs))', again), run('(car (cdr fs))'))
  // Sixty doublings of one list still end quickly.
  run('(defvar big (list (lambda () 1)))')
  assert.match(run('(dotimes (i 60) (setq big (list big big)))'), /too long to write out/)
  assert.equal(run('(length big)'), '1')
})
test('globals stay, and locals go with their scene', () => {
  const lisp = new m.SceneLisp()
  const run = (line, on = lisp) => first(on.run(line, m.defaults))
  assert.equal(run('(defvar calm 4)'), 'CALM')
  run('(setq x 2) (setq names (quote (a b))) (defun rush (n) (flow (* n calm)))')
  // (setq) on a global changes the global, also from inside a function.
  run('(defun calmer () (setq calm (1+ calm)))')
  assert.equal(run('(calmer)'), '5')
  assert.equal(run('(list calm x)'), '(5 2)')
  assert.deepEqual(lisp.run('(help)', m.defaults).lines.slice(-2).map(({ text, picks }) => [text, ...picks.map((pick) => pick.text)].join(' ')), ['Yours in every scene: (rush) (calmer) calm', 'In this scene or tour: x names'])
  lisp.leave()
  assert.equal(run('calm'), '5')
  assert.deepEqual(lisp.run('(rush 3)', m.defaults).patch, { flow: 15 })
  assert.equal(run('x'), 'x belonged to the last scene. (defvar x 2) keeps it.')
  assert.equal(run('(length names)'), "names belonged to the last scene. (defvar names '(a b)) keeps it.")
  assert.match(run('never'), /never has no value/)
  // On one line they go where the scene loads, and come back if the line fails.
  run('(setq x 7)')
  assert.match(run('(scene "lamp street") (+ x 1)'), /^x belonged/)
  assert.equal(run('x'), '7')
  assert.equal(lisp.run('(scene "lamp street") (setq x 8) x', m.defaults).lines.at(-1).text, '8')
  assert.equal(run('x'), '8')
  // A local becomes the global of that name.
  run('(defvar x 9)')
  lisp.leave()
  assert.equal(run('x'), '9')
  assert.match(run('(defvar x)'), /looks like/)
  // Only globals are saved, and what (setq) saved in an older version is one.
  run('(setq y 1)')
  const again = new m.SceneLisp()
  again.restore([...lisp.sources.values(), '(setq old 3)'])
  assert.deepEqual([run('(list calm x old)', again), run('y', again)], ['(5 9 3)', 'y has no value.'])
  run("(forget 'old)", again)
  assert.ok(!again.sources.has('setq old'))
})
test('a function remembers the (let) around it, also after a reload', () => {
  const lisp = new m.SceneLisp()
  const run = (line, on = lisp) => first(on.run(line, m.defaults))
  run('(let ((k 5) (unused 6)) (defun five () k))')
  run('(let ((n 0) (add (lambda (a) (1+ a)))) (defun next () (setq n (add n))))')
  assert.deepEqual([run('(five)'), run('(next)'), run('(next)')], ['5', '1', '2'])
  // A line that fails leaves what it remembers alone too.
  assert.match(run('(next) (flow 99)'), /flow takes/)
  assert.equal(lisp.sources.get('defun five'), '(let ((k 5)) (defun five () k))')
  const again = new m.SceneLisp()
  again.restore(lisp.sources.values())
  assert.deepEqual([run('(five)', again), run('(next)', again)], ['5', '3'])
  // It can even remember itself.
  assert.equal(run('(let ((me nil)) (setq me (lambda (n) (if (= n 0) "done" (me (- n 1))))) (defun around () (me 3)))'), 'AROUND')
  again.restore([lisp.sources.get('defun around')])
  assert.equal(run('(around)', again), '"done"')
})
test('a line that fails puts back what functions in a list or in another function remember', () => {
  const lisp = new m.SceneLisp()
  const run = (line) => first(lisp.run(line, m.defaults))
  run('(defvar tools (let ((n 0)) (list (lambda () (setq n (1+ n))) (lambda () n))))')
  run('(defvar both (cons 1 (let ((n 5)) (lambda () (setq n (1+ n))))))')
  assert.match(run('(progn (funcall (car tools)) (funcall (cdr both)) (flow 99))'), /flow takes/)
  assert.deepEqual([run('(funcall (cadr tools))'), run('(funcall (cdr both))')], ['0', '6'])
  // One that has grown too long to save must not stop the lines after it.
  run("(let ((grow (let ((l '(1))) (lambda () (setq l (list l l)))))) (defun g () (funcall grow) 1))")
  assert.match(run('(dotimes (i 20) (g))'), /too long to write out/)
  assert.ok(lisp.sources.has('defun g'))
  assert.equal(run('(g)'), '1')
  // However deep the lists go, the next line is heard.
  run('(setq deep nil) (dotimes (i 60000) (setq deep (list deep)))')
  assert.equal(run('(+ 1 2)'), '3')
})
test('functions from one (let) share it, also after a reload', () => {
  const run = (line, on) => first(on.run(line, m.defaults))
  let lisp = new m.SceneLisp()
  run('(let ((n 0) (by 1)) (defun inc () (setq n (+ n by))) (defun get () n) (defun set-by (by) by))', lisp)
  assert.deepEqual([run('(inc)', lisp), run('(get)', lisp)], ['1', '1'])
  for (const n of ['2', '3']) {
    const again = new m.SceneLisp()
    again.restore(lisp.sources.values())
    assert.deepEqual([run('(inc)', again), run('(get)', again), run('(set-by 8)', again)], [n, n, '8'])
    lisp = again
  }
  run("(forget 'get)", lisp)
  assert.deepEqual([...lisp.sources.keys()], ['defun inc', 'defun set-by'])
  assert.ok(![...lisp.sources.values()].join().includes('defun get'))
})
test('what can’t be saved fails its line, and the prompt goes on', () => {
  const lisp = new m.SceneLisp()
  const events = Array.from({ length: 324 }, (_, id) => ({ id, level: 'Information', source: 'Scene', message: 'Opened', detail: '', at: 0, since: 0, count: 1 }))
  const run = (line) => lisp.run(line, m.defaults, { events }).lines.at(-1)
  run('(let ((all nil)) (defun keep () (setq all (append all (events))) (length all)))')
  let said
  for (let i = 0; i < 20 && !said?.wrong; i++) said = run('(keep)')
  assert.match(said.text, /too long to write out/)
  assert.ok(lisp.sources.has('defun keep'))
  assert.equal(run('(+ 1 2)').text, '3')
})
test('an owner that takes over a scene has its token', () => {
  const scenes = new m.LoadedScenes(() => true)
  const [scene, side] = [{}, {}]
  const token = m.sceneToken(scene)
  scenes.carry(scene, side)
  assert.equal(m.sceneToken(side), token)
  assert.notEqual(m.sceneToken({}), token)
})
test('no short line holds the page for long', () => {
  const lisp = new m.SceneLisp()
  lisp.run('(setq l nil) (dotimes (i 1000) (setq l (cons i l)))', m.defaults)
  lisp.run('(setq long l) (dotimes (i 3) (setq long (append long long)))', m.defaults)
  for (const line of ['(dolist (a l) (dolist (b l) (dolist (c l))))', '(dotimes (i 300) (equal long (append long nil)))', '(dotimes (i 9999) (member -1 long))', '(dotimes (i 99999) (find "fog"))', '(dotimes (i 99999) (flow 3))', '(dotimes (i 99999) (reverse long))']) {
    // The processor's time: on a busy computer the clock also counts waiting for others.
    const start = process.cpuUsage()
    assert.match(first(lisp.run(line, m.defaults)), /300,000 steps/, line)
    const { user, system } = process.cpuUsage(start)
    assert.ok(user + system < 10e6, `${line} took ${Math.round((user + system) / 1000)} ms`)
  }
})
test('each event and step of the history counts', () => {
  const lisp = new m.SceneLisp()
  const events = Array.from({ length: 1000 }, (_, id) => ({ id, level: 'Information', source: 'Scene', message: 'Opened', detail: '', at: 0, since: 0, count: 1 }))
  const history = new m.EditHistory(0, m.defaults)
  for (let i = 0; i < 1000; i++) history.edit(history.line, { ...m.defaults, flow: 1 + i % 9 })
  for (const name of ['events', 'history']) for (const line of [`(${name})`, `(${name} "zzqq")`]) {
    assert.ok(!lisp.run(line, m.defaults, { events, history }).lines[0].wrong, line)
    assert.match(first(lisp.run(`(dotimes (i 60) ${line})`, m.defaults, { events, history })), /300,000 steps/, line)
  }
})
test('a line that fails keeps functions as they were', () => {
  const lisp = new m.SceneLisp()
  lisp.run('(defun storm () (rain 90))', m.defaults)
  const { sources } = lisp
  for (const line of ["(forget 'storm) (flow 99)", '(defun calm () (rain 0)) (flow 99)', '(defun storm () 1) (flow 99)']) {
    assert.ok(lisp.run(line, m.defaults).lines[0].wrong, line)
    assert.deepEqual(lisp.sources, sources, line)
  }
})
test('lists hold settings and scenes too', () => {
  const lisp = new m.SceneLisp()
  const at = { ...m.defaults, flow: 8 }
  assert.deepEqual(lisp.run("(mapcar (lambda (p) (funcall (car p) (cdr p))) '((flow . 12) (mist . 40)))", at).patch, { flow: 12, mist: 40 })
  assert.deepEqual(lisp.run("(flow (cadr '(3 9)))", at).patch, { flow: 9 })
  const rain = lisp.run('(scene (car (scenes "rain")))', at)
  assert.notEqual(rain.visit, undefined)
  lisp.run("(defun both (f) (mapcar #'1+ (cons 1 '(2 . (3)))))", at)
  const again = new m.SceneLisp()
  again.restore(lisp.sources.values())
  assert.equal(first(again.run('(both 0)', at)), '(2 3 4)')
})
test('people can add functions, keep them and forget them', () => {
  const lisp = new m.SceneLisp()
  assert.equal(first(lisp.run('(defun storm (n) (rain n) (sky "Sunset"))', m.defaults)), 'STORM')
  assert.match(first(lisp.run('(defun flow () 1)', m.defaults)), /already means something/)
  const again = new m.SceneLisp()
  again.restore([...lisp.sources.values(), '(defun if () 1)', '(((('])
  assert.deepEqual(again.sources, lisp.sources)
  assert.deepEqual(again.run('storm 90', m.defaults).patch, { rain: 90, sky: 'Sunset' })
  again.run("(forget 'storm)", m.defaults)
  assert.equal(again.sources.size, 0)
})
test('a name that has come to mean something stays yours', () => {
  const lisp = new m.SceneLisp()
  lisp.restore(['(defun open (n) (flow n))', '(defun undo () 5)'])
  assert.deepEqual(lisp.run('(open 3)', m.defaults).patch, { flow: 3 })
  assert.equal(first(lisp.run('(undo)', m.defaults)), '5')
  assert.equal(first(lisp.run('(defun undo () 6)', m.defaults)), 'UNDO')
  assert.ok(lisp.sources.has('defun open'))
  lisp.run("(forget 'open)", m.defaults)
  assert.deepEqual([...lisp.run('(open "history")', m.defaults).windows], [['history', true]])
  assert.match(first(lisp.run('(defun open () 1)', m.defaults)), /already means something/)
})
test('apps open and close by name, together with the rest of the line', () => {
  const lisp = new m.SceneLisp()
  const windows = (line, openApps = new Set()) => [...lisp.run(line, m.defaults, { openApps }).windows]
  for (const [line, id] of [['(open "event viewer")', 'events'], ['open "Event"', 'events'], ['(open "lisp")', 'lisp'], ['(open "infinity")', 'infinity'], ['(open "∞")', 'infinity'], ['(open "undo redo")', 'history']])
    assert.deepEqual(windows(line), [[id, true]], line)
  for (const [id, { title }] of Object.entries(m.appDirectory)) assert.deepEqual(windows(`(open ${m.show(title)})`), [[id, true]], title)
  const some = lisp.run('(flow 3) (open "ice")', m.defaults)
  assert.ok(some.lines.length > 2 && some.lines[1].fill.startsWith('(open "'))
  assert.deepEqual([some.patch, some.windows.size], [{}, 0])
  assert.match(first(lisp.run('(open "zzqq")', m.defaults)), /No app is called/)
  // Only an open one can close.
  const open = new Set(['events', 'lisp'])
  assert.deepEqual(windows('(close "event")', open), [['events', false]])
  assert.match(first(lisp.run('(close "history")', m.defaults, { openApps: open })), /No open window/)
  assert.deepEqual(lisp.run('(close)', m.defaults, { openApps: open }).lines.map(({ text }) => text), ['Event Viewer', 'WaterfallLISP'])
  assert.deepEqual(windows('(open "history") (flow 99)'), [])
  const gone = lisp.run('(close "lisp")', m.defaults, { openApps: open })
  assert.deepEqual([gone.bye, gone.windows.size], [true, 0])
  const both = lisp.run('(flow 4) (open "history") (close "event viewer")', m.defaults, { openApps: open })
  assert.deepEqual([both.patch, [...both.windows]], [{ flow: 4 }, [['history', true], ['events', false]]])
})
test('one line sees the windows it has already opened and closed', () => {
  const lisp = new m.SceneLisp()
  const run = (line) => lisp.run(line, m.defaults, { openApps: new Set(['lisp', 'events']) })
  const both = run('(flow 4) (open "mixer") (close "mixer")')
  assert.deepEqual([both.patch, [...both.windows]], [{ flow: 4 }, []])
  assert.deepEqual([...run('(close "events") (open "events")').windows], [['events', true]])
  assert.equal(run('(bye) (open "lisp")').bye, false)
  const gone = run('(flow 4) (close "events") (close "events")')
  assert.deepEqual([gone.lines[0].wrong, gone.patch, gone.windows.size], [true, {}, 0])
  assert.equal(run('(open "mixer") (length (close))').lines.at(-1).text, '3')
})
test('extra arguments cannot silently change a setting, close a window or forget a name', () => {
  const lisp = new m.SceneLisp()
  lisp.run('(defun rise () 1) (defun fall () 0)', m.defaults)
  for (const form of ['(open "mixer" (mist 60))', '(close "lisp" 1)', "(forget 'rise 'fall)", '(help (flow 4))', '(bye 1)', '(scenes "rain" 2)']) {
    const a = lisp.run(`(flow 12) ${form}`, m.defaults)
    assert.deepEqual([a.lines[0].wrong, a.patch, a.windows.size, a.bye], [true, {}, 0, false], form)
  }
  assert.equal(first(lisp.run('(list (rise) (fall))', m.defaults)), '(1 0)')
})
test('events are lists, newest first', () => {
  const log = new m.EventLog()
  log.add({ level: 'Information', source: 'Scene', message: 'Opened Lamp Street' })
  log.add({ level: 'Error', source: 'Sound', message: 'The scene went silent' })
  for (let i = 0; i < 20; i++) log.add({ level: 'Information', source: 'App', message: `Note ${i}` })
  const { events } = log, lisp = new m.SceneLisp()
  const run = (line) => lisp.run(line, m.defaults, { events })
  const all = run('(events)').lines
  assert.match(all[0].text, /Note 19$/)
  assert.deepEqual([all.length, all.at(-1).fill], [14, '(open "Event Viewer")'])
  // A source by its name, and otherwise words from the event.
  assert.deepEqual(run('(events "scene")').lines.slice(0, -1).map(({ note }) => note), ['Scene'])
  assert.deepEqual(run('(events "went silent")').lines.slice(0, -1).map(({ note }) => note), ['Sound, Error'])
  assert.equal(first(run('(cdr (car (events "sound")))')), '("Error" "Sound" "The scene went silent")')
  assert.equal(first(run('(length (events))')), '22')
  assert.equal(first(run('(events "zzqq")')), 'No events match.')
})
test('the history is a list to go back and forth in', () => {
  const lisp = new m.SceneLisp()
  const start = { ...m.preset(0), flow: 8 }
  const history = new m.EditHistory(0, start)
  const run = (line) => lisp.run(line, start, { history })
  assert.equal(first(run('(undo)')), 'Nothing to undo.')
  history.edit(history.line, { ...start, flow: 12 })
  history.edit(history.line, { ...start, flow: 12, mist: 40 })
  const { lines } = run('(history)')
  assert.deepEqual(lines.map(({ fill }) => fill), ['(history 2)', '(history 1)', '(history 0)'])
  assert.match(lines[0].note, /Mist.*40.*Now/)
  assert.deepEqual(run('(history "flow")').lines.map(({ fill }) => fill), ['(history 1)'])
  assert.equal(first(run('(car (car (history)))')), '2')
  assert.deepEqual(run('(history 1)').travel, { event: 'history-go', detail: 1 })
  assert.deepEqual(run('(history 0)').travel, { event: 'history-go', detail: 0 })
  assert.match(first(run('(history 9)')), /There is no step 9/)
  assert.deepEqual(run('(undo)').travel, { event: 'history-move', detail: -1 })
  assert.match(first(run('(redo)')), /Nothing to redo/)
  history.go(history.line, 1, { ...start, flow: 12 })
  assert.deepEqual(run('(redo)').travel, { event: 'history-move', detail: 1 })
  // What would come of both at once is anyone's guess.
  for (const line of ['(undo) (undo)', '(undo) (flow 3)', '(scene "lamp street") (undo)', '(flow 3 :over 2) (history 0)']) {
    const answer = run(line)
    assert.deepEqual([answer.travel, answer.patch, answer.visit, answer.lines[0].wrong], [undefined, {}, undefined, true], line)
  }
  assert.match(first(lisp.run('(history)', start)), /starts with the scene/)
})
test('undo during a tour or a morph goes back to the scene before it, and redo refuses', () => {
  const lisp = new m.SceneLisp()
  const start = { ...m.preset(0), flow: 8 }
  const history = new m.EditHistory(0, start)
  const run = (line, moving) => lisp.run(line, start, { history, moving })
  const back = { event: 'history-move', detail: -1 }
  for (const moving of ['tour', 'morph']) {
    const answer = run('(undo)', moving)
    assert.deepEqual([answer.travel, answer.lines], [back, [{ text: `Undo the ${moving}`, note: `back to ${m.presets[0].name}` }]])
  }
  history.edit(history.line, { ...start, flow: 12 })
  assert.equal(first(run('(undo)')), 'Undo Flow rate')
  assert.deepEqual([run('(undo)', 'tour').travel, first(run('(undo)', 'tour'))], [back, 'Undo the tour'], 'the change before it stays')
  history.go(history.line, 0, start)
  assert.equal(first(run('(redo)')), 'Redo Flow rate')
  for (const [line, moving, what] of [['(redo)', 'tour', 'tour'], ['(redo)', 'morph', 'morph'], ['(undo)', 'score', 'scored test']]) {
    const { travel, lines: [said] } = run(line, moving)
    assert.deepEqual([travel, said.wrong], [undefined, true])
    assert.match(said.text, new RegExp(`while a ${what} is running`))
  }
})
test('scenes are found and loaded by name', () => {
  const lisp = new m.SceneLisp()
  const index = m.presets.findIndex(({ name }) => name === 'The Pier Keeps Time')
  const answer = lisp.run('(scene "the pier keeps time") (flow (/ (flow) 2))', m.defaults)
  assert.equal(answer.visit, index)
  assert.equal(answer.patch.flow, m.preset(index).flow / 2)
  const many = lisp.run('(scene "rain")', m.defaults)
  assert.equal(many.visit, undefined)
  assert.ok(many.lines.length > 2 && many.lines[1].fill.startsWith('(scene "'))
  assert.equal(lisp.run(many.lines[1].fill, m.defaults).visit, m.presets.findIndex(({ name }) => name === many.lines[1].text))
  assert.match(first(lisp.run('(scene "zzz")', m.defaults)), /No scene is called/)
  assert.ok(lisp.run('(find "fog")', m.defaults).lines.length > 3)
})
test('every example in the help works', () => {
  const lisp = new m.SceneLisp()
  const examples = lisp.run('(help)', m.defaults).lines.filter(({ fill }) => fill)
  assert.ok(examples.length > 6)
  for (const { fill } of examples) assert.ok(!lisp.run(fill, m.defaults).lines.some(({ wrong }) => wrong), fill)
  assert.notEqual(lisp.run('(scene "lamp street")', m.defaults).visit, undefined)
})
test('the prompt says what fits', () => {
  const lisp = new m.SceneLisp()
  assert.equal(lisp.hint('(flow ', m.defaults), `${m.defaults.flow} m³/s now, takes 0 to 24 m³/s`)
  for (const text of ['', '(scene "vis', '(flow 1', '(flow 18 :ov', '(flow 18 ', '(+ ']) assert.equal(lisp.hint(text, m.defaults), '', text)
})
test('what can come next, at the caret', () => {
  const lisp = new m.SceneLisp()
  lisp.run('(defun storm () (rain 90)) (defun stone () 1) (defvar calm 4) (setq calmer 5)', m.defaults)
  /** The caret is at the bar. */
  const at = (text, app) => {
    const caret = text.indexOf('|')
    const line = text.replace('|', '')
    const { from, to, typed, agreed, options, loose } = lisp.complete(line, caret, m.defaults, app)
    const put = (insert, end = to) => line.slice(0, from) + insert + line.slice(end)
    return { tab: agreed ? put(agreed, options.length > 1 ? from + typed.length : to) : line, names: options.map(({ text }) => text), take: (n) => put(options[n].insert), loose, options }
  }
  for (const [line, after] of [
    ['(visc|', '(viscosity '], ['visc|', 'viscosity '], ['(VISC|)', '(viscosity)'], ['(visc| 4)', '(viscosity 4)'], ['(list 1 (visc|) 2)', '(list 1 (viscosity) 2)'],
    ['(visc|xx 3)', '(viscosity 3)'],
    // As far as they agree, and no further.
    ['(sto|', '(sto'], ["(forget 'stor|", "(forget 'storm "], ["(mapcar #'visc|", "(mapcar #'viscosity "],
    ['(sky "suns|', '(sky "Sunset"'], ['(sky "suns|")', '(sky "Sunset")'], ['(sky suns|)', '(sky "Sunset")'], ['sky "suns|', 'sky "Sunset"'],
    ['(scene "high water on l|', '(scene "High Water on Lamp Street"'], ['(flow 18 |', '(flow 18 :over '], ['flow 18 :o|', 'flow 18 :over '],
    ['(+ 1 calm|', '(+ 1 calm'], ['(flow calme|)', '(flow calmer)'], ['calme|', 'calmer '],
  ]) assert.equal(at(line).tab, after, line)
  // Nothing to complete, so Tab leaves the prompt.
  for (const line of ['(flow |', '(flow 1|', '(+ |', '(flow 18 :over |', '(sky "Sunset"| ', '; (visc|', '(viscosity |', '(zzqq|', '(fire |']) assert.deepEqual(at(line).names, [], line)
  assert.deepEqual(at('(sto|').names.slice(0, 3), ['storm', 'stone', 'stock'], 'your own come first')
  assert.deepEqual(at('(calm|').names, [], 'a variable is no function')
  assert.deepEqual(at('calm|').names, ['calmer', 'calm'])
  assert.ok(at('(|').names.length > 500)
  assert.ok(at('(sky "|').names.includes('Sunset'))
  assert.equal(at('(flow|').options.find(({ text }) => text === 'flow').note, `${m.defaults.flow} m³/s`)
  // Nothing starts with it, so it is only offered.
  const near = at('(scene "lamp|')
  assert.deepEqual([near.loose, near.tab], [true, '(scene "lamp'])
  assert.equal(near.take(near.names.indexOf('High Water on Lamp Street')), '(scene "High Water on Lamp Street"')
  assert.ok(at('(height|').names.some((name) => name === 'rock-height') && at('(height|').loose)
  assert.equal(at('(open "eve|').tab, '(open "Event Viewer"')
  assert.equal(at('(events "ach|').tab, '(events "Achievements"')
  // In quotes a name can begin with a digit.
  for (const [line, after] of [['(open "28|', '(open "2815"'], ['(scene "300|', '(scene "300% Electronica"'], ['(size "4k|', '(size "4K"']]) assert.equal(at(line).tab, after, line)
  assert.deepEqual(at('(close "|', { openApps: new Set(['history']) }).names, ['History'])
  // Every setting is listed with its value, and every scene can be taken.
  assert.ok(at('(scene |').options.every(({ insert }) => !lisp.run(`(scene ${insert})`, m.defaults).lines[0].wrong))
})
test('the picture and its ink line up, and the water stays whole', () => {
  const { rows, ink } = m.waterfall
  assert.equal(rows.length, ink.length)
  for (const [y, row] of rows.entries()) {
    assert.ok(row.length <= 78 && ink[y].length <= 78)
    for (const [x, char] of [...row].entries()) assert.ok(char === ' ' || (ink[y][x] ?? ' ') !== ' ', `${x}, ${y}`)
  }
  const drawn = (step) => m.inked(m.waterfall, step).map((runs) => runs.map(({ text }) => text).join(''))
  assert.deepEqual(drawn(0), [...rows])
  assert.notDeepEqual(drawn(1), [...rows])
  assert.deepEqual([...drawn(5).join('')].sort(), [...rows.join('')].sort())
})

test('a missing operand is never read as an intentional disconnect of every route', () => {
  const lisp = new m.SceneLisp()
  const routed = { ...m.defaults, routes: { flow: 1, mist: 1, rain: 1 } }
  for (const input of ["(disconnect 'a '", "(disconnect 'a ')", "(disconnect 'a ' ; target", "(flow 18) #'", "(flow 18) (fire ')", '(flow 18) (quote 1 2)', '(flow 18) (if t)']) {
    const { patch, lines } = lisp.run(input, routed)
    assert.deepEqual([patch, lines[0].wrong], [{}, true], input)
  }
  assert.deepEqual(lisp.run("(disconnect 'a 'flow", routed).patch.routes, { mist: 1, rain: 1 })
  assert.deepEqual(lisp.run("(disconnect 'a)", routed).patch.routes, {})
  assert.equal(value("' ; a list\n(1 2"), '(1 2)')
})

test('an ignored or missing argument cannot let a partial edit through', () => {
  const lisp = new m.SceneLisp()
  for (const form of ['(not)', '(eq)', '(cons 1)', "(mapcar #'1+)", "(reduce #'+ '(1 2) (list (rain 12)))",
    "(remove-if #'null '(1 nil) '(2 3))", '(dotimes (i 1 2) (mist 3))', "(dolist (x) (mist 3))", '(* 1e200 1e200)',
    '(let ((x 1e308)) (incf x 1e308))', '(mapcar 8 nil)', "(remove-if nil nil)", "(function (mist 22))", '(when)', '(unless)']) {
    const { lines, patch } = lisp.run(`(flow 18) ${form}`, m.defaults)
    assert.deepEqual([lines[0].wrong, patch], [true, {}], form)
  }
  assert.equal(value("(mapcar #'1+ nil)"), 'nil')
  assert.equal(value("(mapcar #'+ '(1 2) '(3 4))"), '(4 6)')
})

test('keywords remain self-evaluating and cannot silently swallow a binding', () => {
  const lisp = new m.SceneLisp()
  for (const form of ['(setq :key 4)', '(defvar :key 4)', '(let ((:key 4)) :key)', '(let* ((:key 4)) :key)',
    '(lambda (:key) :key)', '(defun :key () 3)', '(dolist (:key nil) 7)', '(dotimes (:key 2) 7)']) {
    const { lines, patch } = lisp.run(`(flow 3) ${form}`, m.defaults)
    assert.match(lines[0].text, /:key is a keyword/, form)
    assert.deepEqual(patch, {})
    assert.equal(lisp.sources.size, 0)
  }
  assert.equal(value("(list :key ':key)"), '(:key :key)')
})

test('completion and setting hints follow callable bindings', () => {
  const lisp = new m.SceneLisp()
  const complete = (line) => lisp.complete(line, line.length, m.defaults).options.map(({ text }) => text)
  lisp.run("(defvar my-reader #'flow) (setq my-local (lambda () 2)) (defvar flow (lambda () 3))", m.defaults)
  assert.deepEqual(complete('(my-'), ['my-local', 'my-reader'])
  assert.deepEqual(complete("(mapcar #'my-"), ['my-local', 'my-reader'])
  assert.equal(complete('(flo').filter(name => name === 'flow').length, 1)
  assert.equal(lisp.hint('(flow ', m.defaults), '')
  assert.deepEqual(complete('(flow 2 :ov'), [])
  assert.match(first(lisp.run('(describe flow)', m.defaults)), /defvar flow/)
  lisp.run("(forget 'flow)", m.defaults)
  assert.match(lisp.hint('(flow ', m.defaults), /takes 0 to 24/)
})
