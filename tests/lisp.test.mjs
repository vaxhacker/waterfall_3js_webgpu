import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { Lisp, read, show, words } from './src/sim/lisp'
      export { SceneLisp, fieldNamed, lispName } from './src/ui/scene-lisp'
      export { known } from './src/ui/setting-finder'
      export { defaults, preset, presets } from './src/sim/settings'
      export { applyPatch } from './src/sim/recipe'
      export { waterfall } from './src/ui/falls-text'
      export { inked } from './src/ui/ascii-picture'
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
    ['(let ((n 5)) (setq f (lambda () n))) (let ((n 9)) (f))', '5'],
  ]) assert.equal(value(text), result, text)
})
test('mistakes end with an explanation', () => {
  for (const [text, message] of [
    ['(+ 1 "a")', /works on numbers/], ['(/ 1 0)', /divides by zero/], [')', /too many/], ['x', /no value/], ['(nope)', /There is no nope/],
    ['(defun deep () (1+ (deep))) (deep)', /too many times/], ['(defun loop () (loop)) (loop)', /300,000 steps/], ['(dotimes (i 1000000) i)', /300,000 steps/], ['(defun if () 1)', /already means/],
    ['(defun f (a) a) (f)', /takes 1 value, not 0/], ['(car 3)', /needs a list/], ['(1 2)', /not a function/],
    ["(cadr '(1 . 2))", /needs a list/], ["(length '(1 . 2))", /needs a list/], ["'(1 . )", /dot goes before/], ["(funcall 'if 1)", /passed along/], ["(mapcar 'nope '(1))", /There is no nope/],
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
  const keys = Object.keys(m.defaults).filter((key) => m.known(key) && key !== 'rocks')
  assert.equal(new Set(keys.map(m.lispName)).size, keys.length)
  for (const key of keys) {
    assert.equal(m.fieldNamed(m.lispName(key)), key)
    assert.ok(!m.words.includes(m.lispName(key)) && !['scene', 'scenes', 'find', 'forget', 'help', 'bye'].includes(m.lispName(key)), key)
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
  const sdr = lisp.run('(hdr t) (flow 18)', { ...m.defaults, hdr: false }, 'SDR output.')
  assert.deepEqual([sdr.patch, first(sdr)], [{}, 'SDR output. Nothing changed.'])
  assert.deepEqual(lisp.run('(hdr t)', { ...m.defaults, hdr: false }).patch, { hdr: true })
  assert.match(first(lisp.run('(rocks t)', m.defaults)), /There is no rocks/)
})
test('a variable with a setting\u2019s name leaves the setting alone', () => {
  const lisp = new m.SceneLisp()
  lisp.run('(setq flow 3)', m.defaults)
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
test('globals stay, and locals go with their scene', () => {
  const lisp = new m.SceneLisp()
  const run = (line, on = lisp) => first(on.run(line, m.defaults))
  assert.equal(run('(defvar calm 4)'), 'CALM')
  run('(setq x 2) (setq names (quote (a b))) (defun rush (n) (flow (* n calm)))')
  // (setq) on a global changes the global, also from inside a function.
  run('(defun calmer () (setq calm (1+ calm)))')
  assert.equal(run('(calmer)'), '5')
  assert.equal(run('(list calm x)'), '(5 2)')
  assert.deepEqual(lisp.run('(help)', m.defaults).lines.slice(-2).map(({ text }) => text), ['Yours in every scene: (rush) (calmer) calm', 'Only in this scene: x names'])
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
  assert.match(run('(let ((me nil)) (setq me (lambda (n) (me n))) (defun around () (me 1)))'), /can’t be saved/)
  assert.ok(!lisp.sources.has('defun around'))
})
test('no short line holds the page for long', () => {
  const lisp = new m.SceneLisp()
  lisp.run('(setq l nil) (dotimes (i 1000) (setq l (cons i l)))', m.defaults)
  lisp.run('(setq long l) (dotimes (i 3) (setq long (append long long)))', m.defaults)
  for (const line of ['(dolist (a l) (dolist (b l) (dolist (c l))))', '(dotimes (i 300) (equal long (append long nil)))', '(dotimes (i 9999) (member -1 long))', '(dotimes (i 99999) (find "fog"))', '(dotimes (i 99999) (flow 3))', '(dotimes (i 99999) (reverse long))']) {
    const start = performance.now()
    assert.match(first(lisp.run(line, m.defaults)), /300,000 steps/, line)
    assert.ok(performance.now() - start < 6000, `${line} took ${performance.now() - start} ms`)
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
  again.restore([...lisp.sources.values(), '(defun flow () 1)', '(((('])
  assert.deepEqual(again.sources, lisp.sources)
  assert.deepEqual(again.run('storm 90', m.defaults).patch, { rain: 90, sky: 'Sunset' })
  again.run("(forget 'storm)", m.defaults)
  assert.equal(again.sources.size, 0)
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
  const at = (text) => {
    const caret = text.indexOf('|')
    const line = text.replace('|', '')
    const { from, to, typed, agreed, options, loose } = lisp.complete(line, caret, m.defaults)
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
