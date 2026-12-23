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
      export { falls, ink } from './src/ui/falls-text'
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
    ["(cons 1 (cdr '(2 3)))", '(1 3)'], ["(nth 1 '(a b))", 'b'], ['(+ 1 (* 2 3', '7'], ['; nothing', 'nil'], ['(equal (list 1 2) (list 1 2))', 't'],
    ['(let ((n 5)) (setq f (lambda () n))) (let ((n 9)) (f))', '5'],
  ]) assert.equal(value(text), result, text)
})
test('mistakes end with an explanation', () => {
  for (const [text, message] of [
    ['(+ 1 "a")', /works on numbers/], ['(/ 1 0)', /divides by zero/], [')', /too many/], ['x', /no value/], ['(nope)', /There is no nope/],
    ['(defun loop () (loop)) (loop)', /too many times/], ['(dotimes (i 1000000) i)', /100,000 steps/], ['(defun if () 1)', /already means/],
    ['(defun f (a) a) (f)', /takes 1 value, not 0/], ['(car 3)', /needs a list/], ['(1 2)', /not a function/],
  ]) assert.throws(() => value(text), message, text)
})
test('every setting has a name of its own', () => {
  const keys = Object.keys(m.defaults).filter(m.known)
  assert.equal(new Set(keys.map(m.lispName)).size, keys.length)
  for (const key of keys) {
    assert.equal(m.fieldNamed(m.lispName(key)), key)
    assert.ok(!m.words.includes(m.lispName(key)) && !['scene', 'scenes', 'find', 'undo', 'forget', 'help', 'bye'].includes(m.lispName(key)), key)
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
test('undo takes back one line at a time', () => {
  const lisp = new m.SceneLisp()
  const at = { ...m.defaults, flow: 8, mist: 15 }
  lisp.run('(flow 18) (mist 80)', at)
  lisp.run('(flow 20 :over 2)', { ...at, flow: 18, mist: 80 })
  assert.deepEqual(lisp.run('(undo)', { ...at, flow: 20, mist: 80 }).patch, { flow: 18 })
  assert.deepEqual(lisp.run('(undo)', { ...at, flow: 18, mist: 80 }).patch, { flow: 8, mist: 15 })
  assert.match(first(lisp.run('(undo)', at)), /nothing to undo/)
})
test('a line that fails keeps functions and undo as they were', () => {
  const lisp = new m.SceneLisp()
  const at = { ...m.defaults, flow: 8, mist: 15 }
  lisp.run('(defun storm () (rain 90))', at)
  const { sources } = lisp
  lisp.run('(flow 18)', at)
  for (const line of ['(undo) (flow 99)', "(forget 'storm) (flow 99)", '(defun calm () (rain 0)) (flow 99)', '(defun storm () 1) (flow 99)', '(scene "lamp street") (undo)']) {
    assert.ok(lisp.run(line, { ...at, flow: 18 }).lines[0].wrong, line)
    assert.deepEqual(lisp.sources, sources, line)
  }
  assert.deepEqual(lisp.run('(undo) (mist 50)', { ...at, flow: 18 }).patch, { flow: 8, mist: 50 })
  assert.deepEqual(lisp.run('(undo)', { ...at, mist: 50 }).patch, { mist: 15 })
  lisp.run('(flow 18)', at)
  const back = lisp.run('(flow 20 :over 3) (undo)', { ...at, flow: 18 })
  assert.deepEqual([back.patch, back.glides.size], [{ flow: 8 }, 0])
})
test('people can add functions, keep them and forget them', () => {
  const lisp = new m.SceneLisp()
  assert.equal(first(lisp.run('(defun storm (n) (rain n) (sky "Sunset"))', m.defaults)), 'STORM')
  assert.match(first(lisp.run('(defun flow () 1)', m.defaults)), /already means something/)
  const again = new m.SceneLisp()
  again.restore([...lisp.sources, '(defun flow () 1)', '(((('])
  assert.deepEqual(again.sources, lisp.sources)
  assert.deepEqual(again.run('storm 90', m.defaults).patch, { rain: 90, sky: 'Sunset' })
  again.run("(forget 'storm)", m.defaults)
  assert.deepEqual(again.sources, [])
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
  for (const { fill } of examples) {
    lisp.run('(flow 9)', m.defaults)
    assert.ok(!lisp.run(fill, m.defaults).lines.some(({ wrong }) => wrong), fill)
  }
  assert.notEqual(lisp.run('(scene "lamp street")', m.defaults).visit, undefined)
})
test('the prompt finishes names and says what fits', () => {
  const lisp = new m.SceneLisp()
  assert.equal(lisp.suggest('(visc', m.defaults).rest, 'osity')
  assert.equal(lisp.suggest('(flow ', m.defaults).hint, `${m.defaults.flow} m³/s now, takes 0 to 24 m³/s`)
  for (const text of ['', '(scene "vis', '(flow 1', '(flow 18 :ov']) assert.deepEqual(lisp.suggest(text, m.defaults), { rest: '', hint: '' }, text)
})
test('the picture and its ink line up', () => {
  assert.equal(m.falls.length, m.ink.length)
  for (const [y, row] of m.falls.entries()) {
    assert.ok(row.length <= 78 && m.ink[y].length <= 78)
    for (const [x, char] of [...row].entries()) assert.ok(char === ' ' || (m.ink[y][x] ?? ' ') !== ' ', `${x}, ${y}`)
  }
})
