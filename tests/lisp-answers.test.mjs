import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { SceneLisp } from './src/interface/lisp/scene-lisp'
      export { reading } from './src/interface/lisp/lisp-names'
      export { shownThing, things, wordingOf } from './src/interface/lisp/lisp-things'
      export { colorOf } from './src/simulation/scenes/scene-colors'
      export { colorTargets } from './src/simulation/picture/color/color'
      export { stops, zones } from './src/simulation/picture/zones'
      export { defaults, presets } from './src/simulation/settings/settings'
      export { applyPatch } from './src/simulation/settings/recipe'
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
const still = { ...m.defaults, routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {} }
const run = (line, at = still, lisp = new m.SceneLisp()) => lisp.run(line, at)
const shown = (line, at, lisp) => run(line, at, lisp).lines.map((line) => line.shown)
const setting = (field) => ({ kind: 'setting', field })

test('reading a setting shows its control, and the text stays', () => {
  for (const [line, field] of [['(flow)', 'flow'], ['flow', 'flow'], ['(rock-height)', 'rockHeight'], ['(sky)', 'sky'], ['(rate-a)', 'rateA']]) {
    const { lines } = run(line)
    assert.deepEqual(lines, [{ text: m.reading(field, still[field]), shown: setting(field) }], line)
  }
  assert.equal(run('(flow)', { ...still, flow: 18 }).lines[0].text, 'flow 18 m³/s')
})
test('everything else stays text', () => {
  for (const line of ['(flow 18)', '(flow 18 :over 3)', '(* 2 (flow))', '(+ (flow) 0)', '(list 1 2)', "'flow", '"flow"', '(sky "Night")', '(help)', "(describe 'flow)", '(lfo)', '(channel)', '(connect)', "(lfo 'a :rate)", '(foo)', '(flow "x")', '(events)', "'(flow 18)", "'(flow 18 mist)", '(list (flow) (mist))', 'nil'])
    assert.ok(shown(line).every((about) => !about), line)
  assert.deepEqual(run("(lfo 'a :moves)", { ...still, routes: { flow: 1, mist: 1 } }).lines, [{ text: '(flow mist)' }])
  // Someone's own function of that name says what it returns.
  const lisp = new m.SceneLisp()
  lisp.restore(['(defun flow () 3)'])
  assert.deepEqual(shown('(flow)', still, lisp), [undefined])
})
test('an LFO and a strip of the mixer', () => {
  assert.deepEqual(shown("(lfo 'b)"), [{ kind: 'lfo', id: 'B' }])
  assert.deepEqual(shown("(channel 'drone)"), [{ kind: 'channel', id: 'Drone' }])
  // The text beside them is the call that makes them again.
  const at = m.applyPatch(still, run("(lfo 'b :shape \"Saw\" :rate 2 :depth 40 :moves '(flow))").patch)
  for (const kind of ['lfo', 'channel']) for (const one of m.things[kind].all()) {
    const { name, call } = m.wordingOf(one.shown)
    assert.equal(name, `${kind} ${one.name}`)
    assert.equal(call(at), run(`(${kind} '${one.name})`, at).lines[0].fill)
    assert.deepEqual(run(call(at), still).lines.filter(({ wrong }) => wrong), [])
  }
  const { call } = m.wordingOf({ kind: 'lfo', id: 'B' })
  assert.deepEqual([call(at, ':rate'), call(at, ':depth')], ["(lfo 'b :rate 2)", "(lfo 'b :depth 40)"])
})
test('scenes by search, by question and by name', () => {
  const { lines } = run('(scenes "rain")')
  assert.ok(lines.length > 2)
  for (const { text, shown, fill } of lines.slice(0, 5)) {
    assert.equal(m.presets[shown.index].name, text)
    assert.equal(run(fill).visit, shown.index)
  }
  const asked = run('(scene "night")')
  assert.ok(asked.lines.length > 2 && asked.visit === undefined)
  assert.deepEqual(asked.lines.map(({ shown }) => !!shown), asked.lines.map(({ fill }) => !!fill), 'the question is text, its scenes are not')
  assert.deepEqual(shown('(car (scenes "rain"))'), [lines[0].shown])
  assert.deepEqual(shown('(list (car (scenes "rain")) (car (scenes "rain")))'), [lines[0].shown, lines[0].shown])
})
test('a list of names is a group, also from someone’s own function', () => {
  const lisp = new m.SceneLisp()
  run("(defun desk () '(flow mist (lfo a) (channel drone)))", still, lisp)
  assert.deepEqual(shown('(desk)', still, lisp), [setting('flow'), setting('mist'), { kind: 'lfo', id: 'A' }, { kind: 'channel', id: 'Drone' }])
  assert.deepEqual(shown("'((lfo 'a) \"rock-height\")"), [{ kind: 'lfo', id: 'A' }, setting('rockHeight')])
  assert.deepEqual(run("'(flow mist)").lines.map(({ text }) => text), [m.reading('flow', still.flow), m.reading('mist', still.mist)])
  // Only settings: (find) says the names, so each can be used in a line.
  const found = run('(find "fog")').lines
  assert.ok(found.length > 1 && found.filter(({ fill }) => fill).every(({ text, shown, fill }) => shown.kind === 'setting' && fill === `(${text} `))
  // A long one ends like every other list.
  const many = run('(find "e")').lines
  assert.match(many.at(-1).text, /^12 of \d+ settings/)
  assert.equal(many.at(-1).shown, undefined)
  const long = run("'(flow mist flow mist flow mist flow mist flow mist flow mist flow)").lines
  assert.deepEqual([long.length, long.at(-1)], [13, { text: 'and 1 more' }])
  // Words that a program made its data of are no names, also when a setting is called so.
  for (const [line, text] of [['(list (weather))', '("Rain")'], ['(let ((all nil)) (setq all (cons (sky) all)) all)', '("Moonlight")']])
    assert.deepEqual(run(line, { ...still, weather: 'Rain', sky: 'Moonlight' }).lines, [{ text }], line)
  assert.deepEqual(shown("(flow 18) '(flow mist)"), [undefined, setting('flow'), setting('mist')], 'all of the panel, also after a change of one')
  assert.deepEqual(shown('(flow 18) (flow)'), [undefined])
  assert.deepEqual(shown("(progn (flow 18) '(flow))"), [undefined, setting('flow')], 'a deliberate one-control panel')
  for (const line of ["'(flow nothing)", "'((lfo e))", "'((lfo a b))", "'(1 flow)", "'(nil)", "'(())"]) assert.deepEqual(shown(line), [undefined], line)
})
test('the parts of a color know the others, and a new color can be seen', () => {
  const count = m.colorTargets.length + m.stops.length + m.zones.length, found = new Set()
  for (const key of Object.keys(m.defaults)) {
    const color = m.colorOf(key)
    if (color) found.add(color)
  }
  assert.equal(found.size, count)
  for (const color of found) {
    assert.ok(color.name)
    const patch = color.edit(still, { hue: 200, saturation: 70, lightness: 40 })
    assert.deepEqual([patch[color.hue], patch[color.saturation], patch[color.lightness]], [200, 70, 40], color.name)
    // It also turns the color on, once.
    assert.ok(Object.keys(patch).length > 3, `${color.name} shows`)
    const next = m.applyPatch(still, patch)
    assert.deepEqual(Object.keys(color.edit(next, { hue: 10, saturation: 70, lightness: 40 })).filter((key) => /Amount$/.test(key) && !next[key]), [], color.name)
  }
  assert.equal(m.colorOf('flow'), undefined)
})

test('the call returning to the listener supplies the live control through functions and branches', () => {
  const lisp = new m.SceneLisp()
  const ask = (form) => run(form, still, lisp).lines
  ask('(defun strip (id) (channel id))')
  ask('(defun choose-strip (n) (if (= n 0) (strip \'wf-2080) (choose-strip (1- n))))')
  const strip = ask("(channel 'wf-2080)")
  assert.equal(strip[0].shown.kind, 'channel')
  for (const form of ["(strip 'wf-2080)", "(apply #'strip '(wf-2080))", "(apply #'channel '(wf-2080))", '(choose-strip 2000)',
    "(let ((f (lambda (id) (channel id)))) (funcall f 'wf-2080))", "((lambda (f) (funcall f 'wf-2080)) #'channel)"])
    assert.deepEqual(ask(form), strip, form)
  assert.deepEqual(ask("(if t (lfo 'a) nil)"), ask("(lfo 'a)"))
  assert.deepEqual(ask("(or (strip 'wf-2080) (flow))"), strip)
  assert.deepEqual(ask("(cond ((strip 'wf-2080)) (t (flow)))"), strip)
  assert.deepEqual(ask("(and (strip 'wf-2080) 3)"), [{ text: '3' }])
  assert.deepEqual(ask("(cond ((strip 'wf-2080) 4))"), [{ text: '4' }])
  assert.deepEqual(ask("(or (progn (strip 'wf-2080) nil) (flow))"), ask('(flow)'))
  assert.deepEqual(ask("(let* ((reader #'flow)) (funcall reader))"), ask('(flow)'))
  assert.deepEqual(ask("((lambda (read) (read)) #'flow)"), ask('(flow)'))
  assert.deepEqual(ask("(let ((read #'channel)) (read 'wf-2080))"), strip)
  assert.deepEqual(ask("(list #'flow #'mist)"), [{ text: "(#'flow #'mist)" }])
  assert.deepEqual(ask('(progn (scenes "rain") (flow))'), ask('(flow)'))
  assert.deepEqual(ask('(when t (scenes "rain"))'), ask('(scenes "rain")'))
  assert.equal(ask('(scene (car (scenes "rain")))').length, 1)
  assert.deepEqual(ask("(mapcar (lambda (id) (list 'channel id)) '(drone wf-2080))").map(line => line.shown),
    [ask("(channel 'drone)")[0].shown, strip[0].shown])
  ask("(defun desk () (mist 30) '(flow mist (channel wf-2080)))")
  assert.deepEqual(ask('(desk)').map(line => line.shown), [undefined, setting('flow'), setting('mist'), strip[0].shown])
  const restored = new m.SceneLisp()
  restored.restore(lisp.sources.values())
  assert.deepEqual(run("(strip 'wf-2080)", still, restored).lines, strip)
})

test('programs get ordinary values and only complete panels turn into controls', () => {
  const lisp = new m.SceneLisp()
  const ask = (form) => run(form, still, lisp).lines
  ask('(defun read-flow () (flow))')
  assert.deepEqual(ask('(+ 2 (read-flow))'), [{ text: String(2 + still.flow) }])
  assert.deepEqual(ask('(list (read-flow) (mist))'), [{ text: `(${still.flow} ${still.mist})` }])
  assert.deepEqual(ask("(length (channel 'wf-2080))").map(line => line.shown), [undefined])
  assert.deepEqual(ask("(list (list 'flow (not t)))"), [{ text: '((flow nil))' }])
  for (const form of ["'((flow nil))", "'((channel drone :dry))", "'((lfo (quote a b)))", "'((flow 1))"])
    assert.equal(ask(form)[0].shown, undefined, form)
  const mixed = `(${'flow '.repeat(12)}42)`
  assert.deepEqual(ask(`'${mixed}`), [{ text: mixed }])
  ask('(defvar flow (lambda () 11))')
  assert.deepEqual(ask('(flow)'), [{ text: '11' }])
  assert.deepEqual(ask('(read-flow)'), [{ text: '11' }])
})
