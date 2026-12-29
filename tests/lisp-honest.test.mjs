import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { SceneLisp, fieldNamed, lispName } from './src/ui/scene-lisp'
      export { allFields, hasTwoStops, isToggle, accepts, valueWords, settingCall } from './src/ui/lisp-names'
      export { idleIn } from './src/ui/why-idle'
      export { isSwitch, settingLabel } from './src/ui/catalog'
      export { controls, defaults, preset, presets } from './src/sim/settings'
      export { applyPatch } from './src/sim/recipe'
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
const notes = (line, at) => run(line, at).lines.map(({ text, note }) => note ? `${text} | ${note}` : text)
const last = (line, at, lisp) => run(line, at, lisp).lines.at(-1)?.text
const restored = (...sources) => {
  const lisp = new m.SceneLisp()
  lisp.restore(sources)
  return lisp
}

test('a change that does nothing yet says why, in the words of its window', () => {
  const synced = { ...still, syncA: true, rateA: 1 }
  const why = 'No effect yet. Switch off Sync to edit the free rate.'
  assert.deepEqual(notes('(rate-a 2)', synced), [`rate-a 2 Hz | ${why}`])
  assert.deepEqual(notes("(lfo 'a :rate 2)", synced), [`rate-a 2 Hz | ${why}`])
  assert.deepEqual(notes("(setf (rate-a) 2)", synced), [`rate-a 2 Hz | ${why}`])
  // It is made all the same.
  assert.deepEqual(run('(rate-a 2)', synced).patch, { rateA: 2 })
  assert.deepEqual(notes('(rate-a 2)', { ...synced, syncA: false }), ['rate-a 2 Hz'])
  assert.match(notes('(river-riffles 1)')[0], /\| No effect yet\. Turn on Upstream river to set /)
  for (const [line, reason] of [
    ['(foam-life 2)', /Foam is at 0%/], ['(palm-lean .3)', /Plant palms first/], ['(xmas-glow 1.2)', /Raise Lights first/],
    ['(sputter-hz 5)', /Sputter 0%/], ['(poppy-fringe .4)', /Choose Scarlet fringe/], ['(moss-hang .4)', /Pick a moss/], ['(audio-pan-ford-time 1)', /Echo /],
  ]) {
    const at = { ...still, foam: 0, palms: 0, xmasLights: 0, sputter: 0, poppyKind: 'Lilac', poppyShare: 0, mossCover: 0, lichen: 0, audioPanFordTail: 0 }
    if (m.fieldNamed(line.slice(1).split(' ')[0])) assert.match(notes(line, at)[0], reason, line)
    else assert.fail(`${line} is no setting any more`)
  }
})

test('the scene after the whole line decides', () => {
  const synced = { ...still, syncA: true, moonLight: 0, moon: 1 }
  for (const line of ["(lfo 'a :sync nil :rate 2)", "(lfo 'a :rate 2 :sync nil)", '(rate-a 2) (sync-a nil)', '(sync-a 0) (rate-a 2)'])
    assert.ok(!notes(line, synced).some((text) => text.includes('No effect')), line)
  assert.match(notes('(sync-a t) (rate-a 2)', { ...synced, syncA: false }).at(-1), /No effect yet/)
  // What a gradual change gets to counts, and both notes fit on one line.
  assert.deepEqual(notes('(moon-light 2 :over 4) (moon-glint 1)', synced).filter((text) => text.includes('No effect')), [])
  assert.match(notes('(rate-a 2 :over 4)', synced)[0], /^rate-a 2 Hz \| in 4 s\. No effect yet\. Switch off Sync/)
})

test('what an LFO moves counts as raised, and reading says nothing', () => {
  const at = { ...still, sputter: 0 }
  assert.match(notes('(sputter-hz 5)', at)[0], /Sputter 0%/)
  assert.deepEqual(notes('(sputter-hz 5)', { ...at, routes: { sputter: 1 } }).map((text) => text.includes('No effect')), [false])
  assert.deepEqual(notes('(sputter-hz)', at).map((text) => text.includes('|')), [false])
})

test('every setting can be asked in many scenes, and a long line stays quick', () => {
  const all = m.allFields()
  let found = 0
  for (let i = 0; i < m.presets.length; i += 97) {
    const why = m.idleIn(m.preset(i))
    for (const key of all) {
      const said = why(key)
      if (!said) continue
      found++
      assert.ok(typeof said === 'string' && said.length < 200 && !/undefined|\[object/.test(said), `${key}: ${said}`)
    }
  }
  assert.ok(found > 1000)
  // Only the lines that show are asked about, so hundreds more cost nothing.
  const { controls } = m, keys = all.filter((key) => controls[key] && !m.isToggle(key)).slice(0, 800)
  const line = keys.map((key) => `(${m.lispName(key)} ${controls[key][1]})`).join(' ')
  const { lines } = run(line)
  assert.equal(lines.at(-1).text.replace(/\d+/, 'n'), 'and n more')
  assert.ok(lines.length <= 13)
})

test('a setting makes no variable, and the answer says what to type', () => {
  for (const [line, instead] of [
    ['(setq flow 18)', '(flow 18)'], ['(setf flow 18)', '(flow 18)'], ['setq flow 18', '(flow 18)'], ['(setq a 1 flow (+ 1 2))', '(flow 3)'], ['(setf sky "Sunset")', '(sky "Sunset")'],
    ['(setq river-riffles 1)', '(river-riffles 1)'], ['(defun f () (setq flow 3)) (f)', '(flow 3)'], ['(let ((n 2)) (setq flow n))', '(flow 2)'],
  ]) {
    const { lines, patch } = run(line), [name] = instead.slice(1).split(' ')
    assert.deepEqual([lines, patch], [[{ wrong: true, text: `${name} is a setting. Type ${instead}.`, fill: instead }], {}], line)
  }
  // A line that fails leaves no variable either.
  const lisp = new m.SceneLisp()
  run('(setq a 1 flow 3)', still, lisp)
  assert.match(last('a', still, lisp), /no value/)
  const [long] = run("(setq l '(1 2 3 4 5 6 7 8 9)) (setq flow (append l l l l))").lines
  assert.deepEqual([long.text, long.fill], ['flow is a setting. Type (flow …).', undefined])
})

test('a function that would make a variable of a setting is refused when it is made, not only when it runs', () => {
  for (const [line, instead] of [
    ['(defun f () (setq flow 18) (rain 5))', '(flow 18)'], ['(defun f (n) (when n (setf wind (+ n 1))))', '(wind (+ n 1))'], ['(setq go (lambda () (setq flow 2)))', '(flow 2)'],
  ]) assert.equal(last(line), `${instead.slice(1).split(' ')[0]} is a setting. Type ${instead}.`, line)
  // So a reload can't change what one does.
  for (const line of [
    '(defun f (&optional flow) (setq flow 2) flow)', '(defun f () (let ((flow 1)) (setq flow 2) flow))', '(defun f () (dolist (flow (list 1)) (setq flow 2)) 2)',
    "(defun f () '(setq flow 2) 2)", '(defvar flow 1) (defun f () (setq flow 2) flow)',
  ]) {
    const lisp = new m.SceneLisp()
    assert.equal(last(`${line} (f)`, still, lisp), '2', line)
    assert.equal(last('(f)', still, restored(...lisp.sources.values())), '2', line)
  }
  assert.deepEqual(run('(defun f () (setf (flow) 2)) (f)').patch, { flow: 2 })
})

test('a parameter, a (let) and what people saved keep such a name', () => {
  for (const [line, want] of [
    ['(defun f (flow) (setq flow (+ flow 1)) flow) (f 2)', '3'], ['(let ((flow 2)) (setf flow 5) flow)', '5'], ['(defvar flow 3) (setq flow 4) flow', '4'],
    ['(dolist (flow (list 1 2)) (setq flow 3)) 7', '7'], ['(setq calm 4 x 5) (list calm x)', '(4 5)'], ['(setq lfo 3) lfo', '3'],
  ]) assert.equal(last(line), want, line)
  assert.equal(last('(setq flow 6) flow', still, restored('(setq flow 3)')), '6')
  assert.equal(last('(flow 2)', still, restored('(defun flow (n) (* n 100))')), '200')
  // A function from before may use one inside, and so may what it makes.
  const lisp = restored('(defun calm () (setq flow 3) (* flow 2))', '(defun later () (lambda () (setq rain 4) rain))')
  assert.equal(last('(calm)', still, lisp), '6')
  assert.equal(last('(funcall (later))', still, lisp), '4')
  assert.match(last('(setq wind 3)', still, lisp), /wind is a setting/)
})

test('every switch takes t, nil, 1 and 0', () => {
  const toggles = m.allFields().filter(m.isToggle)
  assert.ok(toggles.length > 100)
  const lisp = new m.SceneLisp(), kept = (key, on) => m.isSwitch(key) ? !!on : on
  // Ten in a line, because a line costs about 10 ms and there are over 900.
  for (let i = 0; i < toggles.length; i += 10) {
    const keys = toggles.slice(i, i + 10), names = keys.map(m.lispName)
    const all = (on) => ({ ...still, ...Object.fromEntries(keys.map((key) => [key, kept(key, on)])) })
    for (const [value, on] of [['t', 1], ['1', 1], ['nil', 0], ['0', 0]]) {
      const { lines, patch } = run(names.map((name) => `(${name} ${value})`).join(' '), all(1 - on), lisp)
      for (const [j, key] of keys.entries()) {
        assert.equal(patch[key], kept(key, on), `${names[j]} ${value}: ${lines[0].text}`)
        assert.ok(lines.some(({ text }) => text === `${names[j]} ${on ? 'on' : 'off'}`), names[j])
      }
    }
    for (const on of [0, 1]) assert.equal(last(`(list ${names.map((name) => `(if (${name}) 1 0)`).join(' ')})`, all(on), lisp), `(${names.map(() => on).join(' ')})`)
    for (const name of names) for (const value of ['2', '0.5', '"yes"', '-1']) assert.equal(last(`(${name} ${value})`, still, lisp), `${name} takes t or nil. Nothing changed.`)
  }
  assert.equal(lisp.hint('(audio-tape-a-mute ', still), 'off now, takes t or nil')
  assert.deepEqual(run("(describe 'audio-tape-a-mute)").lines.map(({ text, fill }) => [text, fill]), [['audio-tape-amute off', '(audio-tape-amute nil)'], ['Takes t or nil', undefined]])
  // The words of an LFO are the same switches.
  assert.equal(run("(lfo 'a :sync 1)", { ...still, syncA: false }).patch.syncA, true)
})

test('a named dropdown or step pattern still reads as a usable number at the prompt', () => {
  const lisp = new m.SceneLisp()
  for (const [key, value] of [['vrMillForm', 0], ['audioSongType', 6], ['audioBreakKit', 2], ['audioFxMasterFlightPattern', 3]]) {
    const [, low, high] = m.controls[key]
    const name = m.lispName(key)
    assert.equal(m.valueWords(key, value), String(value))
    assert.equal(m.accepts(key), `${low} to ${high}`)
    assert.equal(m.settingCall(key, value), `(${name} ${value})`)
    assert.equal(lisp.hint(`(${name} `, { ...still, [key]: value }), `${value} now, takes ${low} to ${high}`)
  }
})

/** What a slider with two stops says when it is on, or off. */
const onOff = /\b(mute|solo|bypass|enabled|adaptive|freeze|infinite|hold|loop|ping-pong|input cut|natural banks|spillway wall|stereo link|mid\/side)\b/i
// Tape has the same five buttons on Master, returns and inserts. The delay's
// Sync and Reverse buttons also turn on and off.
const serviceSwitch = /(?:^| · )(Link trim|Soft clip|Lift tape|Reverse phase|Throw|Beat sync|Reverse)$/
test('a new slider with two stops has to say whether it is a switch', () => {
  const two = m.allFields().filter(m.hasTwoStops)
  const switchLabel = (key) => onOff.test(m.controls[key][0]) || serviceSwitch.test(m.controls[key][0])
  assert.deepEqual(two.filter((key) => m.isToggle(key) !== switchLabel(key)), [],
    'Is it on or off, or does it choose between two things? Give two named choices an indexed editor in number-editors.ts')
  for (const key of [
    'audioReturnEchoPingPong', 'audioInfinityLoop', 'dubSync', 'dubReverse', 'audioTapeMakeup',
    'audioTapeAClip', 'audioTapeBMediumOff', 'audioFxFallsTapeInvert', 'audioTapeThrow',
  ]) {
    assert.equal(m.accepts(key), 't or nil')
    const name = m.lispName(key)
    assert.equal(last(`(${name} t)`), `${name} on`)
    assert.equal(last(`(${name} nil)`), `${name} off`)
  }
  for (const key of two.filter((each) => !m.isToggle(each))) {
    assert.equal(m.accepts(key), '0 to 1', key)
    const name = m.lispName(key)
    for (const value of [0, 1]) {
      assert.equal(last(`(${name} ${value})`), `${name} ${value}`)
      assert.equal(last(`(list (${name}))`, { ...still, [key]: value }), `(${value})`)
    }
  }
})

test('a switch still counts as 1 or 0 in what people saved', () => {
  const lisp = restored('(defun muted () (= (audio-tape-a-mute) 1))', '(defun flip () (audio-tape-a-mute (- 1 (audio-tape-a-mute))))',
    '(defun many () (+ (audio-tape-a-mute) (audio-tape-b-mute) 1))')
  const [off, on] = [0, 1].map((audioTapeAMute) => ({ ...still, audioTapeAMute, audioTapeBMute: 1 }))
  assert.deepEqual([last('(muted)', on, lisp), last('(muted)', off, lisp)], ['t', 'nil'])
  assert.deepEqual([run('(flip)', on, lisp).patch, run('(flip)', off, lisp).patch], [{ audioTapeAMute: 0 }, { audioTapeAMute: 1 }])
  assert.deepEqual([last('(many)', on, lisp), last('(many)', off, lisp)], ['3', '2'])
  // Before, such a slider read as a number, and (eq) could ask for it.
  const eq = restored('(defun quiet () (if (eq (audio-tape-a-mute) 1) "yes" "no"))', '(defun loud () (equal 0 (audio-tape-a-mute)))')
  assert.deepEqual([last('(quiet)', on, eq), last('(quiet)', off, eq), last('(loud)', on, eq), last('(loud)', off, eq)], ['"yes"', '"no"', 'nil', 't'])
  assert.deepEqual([last('(eq (rain) nil)', { ...still, rain: 0 }), last('(eq 0 nil)'), last('(eq (audio-tape-a-mute) nil)', off)], ['nil', 'nil', 't'])
  assert.equal(last('(* 20 (fire))', { ...still, fire: true }), '20')
  assert.match(last("(+ 1 '(2))"), /works on numbers/)
})
