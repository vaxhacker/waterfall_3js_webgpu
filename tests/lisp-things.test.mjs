import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { read } from './src/sim/lisp'
      export { SceneLisp, fieldNamed, lispName } from './src/ui/scene-lisp'
      export { things } from './src/ui/lisp-things'
      export { legacyColorKey } from './src/sim/material-edits'
      export { controls, defaults, preset, presets } from './src/sim/settings'
      export { applyPatch } from './src/sim/recipe'
      export { editMapping, liveSettings } from './src/sim/modulation'
      export { presetPatch, readTourPatch } from './src/sim/config'
      export { EditHistory } from './src/sim/edit-history'
      export { stepWords } from './src/ui/step-words'
      export { mixerBuses } from './src/sim/strip-catalog'
      export { analogKeys } from './src/sim/analog-design'
      export { tours, cueSettings } from './src/sim/tours'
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
const texts = (line, at) => run(line, at).lines.map(({ text }) => text)
const says = (line, at) => texts(line, at).join('\n')
/** The scene after a line, as the app makes it. */
const after = (line, at = still) => {
  const { lines, patch } = run(line, at)
  assert.ok(!lines.some(({ wrong }) => wrong), `${line}: ${lines[0]?.text}`)
  return m.applyPatch(at, patch)
}
const refuses = (line, why, at) => {
  const { lines, patch, glides } = run(line, at)
  assert.deepEqual([patch, glides.size, lines[0].wrong], [{}, 0, true], line)
  assert.match(lines[0].text, why, line)
}

test('things have names of their own', () => {
  for (const [name, { example, note }] of Object.entries(m.things)) {
    assert.equal(m.fieldNamed(name), undefined)
    assert.ok(note)
    after(example)
  }
  assert.match(says('(defun channel () 1)'), /channel already means something/)
  // What someone called so before stays theirs.
  const lisp = new m.SceneLisp()
  lisp.restore(['(defun channel (n) (flow n))', '(defun track (n) (mist n))'])
  assert.deepEqual([lisp.run('(channel 3)', still).patch, lisp.run('(track 3)', still).patch], [{ flow: 3 }, { mist: 3 }])
  assert.equal(lisp.hint('(channel ', still), '')
  assert.equal(run("(track 'drone :pan 3)").lines[0].fill, "(channel 'drone :pan 3)")
})
test('a thing lists all of its kind, and a click goes on with one', () => {
  assert.equal(says('(length (channel))'), String(m.mixerBuses.length + 3))
  assert.equal(says('(car (lfo))'), 'A')
  for (const kind of ['lfo', 'channel']) {
    const { lines } = run(`(${kind})`)
    assert.equal(lines.length, m.things[kind].all().length)
    for (const { fill, note } of lines) {
      assert.ok(note)
      after(`${fill})`)
    }
  }
  const { note } = run('(lfo)', after("(lfo 'b :shape \"Saw\" :rate 2 :depth 40 :moves '(flow mist))")).lines[1]
  assert.equal(note, 'Saw, 2 Hz, depth 40%, moves flow, mist')
  const all = run('(channel)', { ...still, audioPad: 0, audioMixDroneMute: 1, audioTapeALevel: -12, audioTapeASolo: 1, audioLevel: 30 }).lines
  const about = (name) => all.find(({ text }) => text === `(channel '${name})`).note
  assert.deepEqual(['drone', 'return-a', 'master'].map(about), ['Drone, 0 dB, muted, source off', 'Echo, -12 dB, solo', 'Master, 30%'])
})
test('one part is read, and one or several are changed', () => {
  const at = { ...still, rateA: 0.5, depthA: 30, audioMixDroneDry: -6 }
  assert.deepEqual(texts("(lfo 'a :rate)", at), ['0.5'])
  assert.deepEqual(texts("(channel 'drone :dry)", at), ['-6'])
  assert.deepEqual(run("(lfo 'a :rate 2)", at).patch, { rateA: 2 })
  assert.deepEqual(run("(lfo 'a :rate 2 :depth 40 :shape \"saw\" :sync t)", at).patch, { rateA: 2, depthA: 40, shapeA: 'Saw', syncA: true })
  assert.deepEqual(texts("(lfo 'a :rate 2 :depth 40)", at), ['rate-a 2 Hz', 'depth-a 40%'])
  assert.deepEqual(run("(channel 'drone :dry -12 :pan 30 :echo -20 :reverb 0 :mid 3 :hz 700)", at).patch,
    { audioMixDroneDry: -12, audioMixDronePan: 30, audioMixDroneTapeA: -20, audioMixDroneTapeB: 0, audioToneDroneMid: 3, audioToneDroneHz: 700 })
  // The value of a change is what was set last, as with a setting.
  assert.deepEqual(run("(flow (lfo 'a :depth 40 :rate 2))", at).patch, { depthA: 40, rateA: 2, flow: 2 })
  // Without the parentheses, by text, and for several in turn.
  assert.deepEqual(run("lfo 'a :rate 2", at).patch, { rateA: 2 })
  assert.deepEqual(run('(lfo "A" :rate 2)', at).patch, { rateA: 2 })
  assert.deepEqual(run("(dolist (x '(a b)) (lfo x :rate (+ (lfo x :rate) 1)))", { ...at, rateB: 3 }).patch, { rateA: 1.5, rateB: 4 })
})
test('switches of the mixer take t and nil, and read back so', () => {
  for (const [word, key, on, off] of [['mute', 'audioMixDroneMute', 1, 0], ['solo', 'audioMixDroneSolo', 1, 0], ['tone', 'audioToneDroneBypass', 0, 1]]) {
    const lit = { ...still, [key]: on }, dark = { ...still, [key]: off }
    assert.deepEqual([run(`(channel 'drone :${word} t)`, dark).patch, run(`(channel 'drone :${word} nil)`, lit).patch], [{ [key]: on }, { [key]: off }])
    assert.deepEqual([says(`(channel 'drone :${word})`, dark), says(`(channel 'drone :${word})`, lit)], ['nil', 't'])
    assert.deepEqual([says(`(channel 'drone :${word} t)`, dark), says(`(channel 'drone :${word} nil)`, lit)], [`drone :${word} t`, `drone :${word} nil`])
    assert.deepEqual([run(`(channel 'drone :${word} 1)`, dark).patch, run(`(channel 'drone :${word} 0)`, lit).patch], [{ [key]: on }, { [key]: off }])
    refuses(`(channel 'drone :${word} 2)`, new RegExp(`^drone :${word} takes t or nil\\. Nothing changed\\.$`))
    // The long name says it as the app does, and still takes 1.
    const long = run(`(${m.lispName(key)} 1)`)
    assert.deepEqual([long.patch, long.lines[0].text], [{ [key]: 1 }, `${m.lispName(key)} on`])
  }
  assert.equal(says("(lfo 'a :sync)"), 'nil')
})
test('every word of a channel moves the knob beside that word in the mixer', () => {
  const strip = { ':low': 'Low', ':mid': 'Mid', ':hz': 'Hz', ':high': 'High', ':model': 'Model', ':tone': 'Bypass' }
  const tone = (id) => Object.fromEntries(Object.entries(strip).map(([word, knob]) => [word, m.analogKeys(id)[knob]]))
  const fader = { drone: { ':dry': 'audioMixDroneDry', ':pan': 'audioMixDronePan', ':echo': 'audioMixDroneTapeA', ':reverb': 'audioMixDroneTapeB', ':mute': 'audioMixDroneMute', ':solo': 'audioMixDroneSolo', ...tone('Drone') }, master: { ':volume': 'audioLevel', ...tone('Master') } }
  for (const [name, id] of [['return-a', 'TapeA'], ['return-b', 'TapeB']]) fader[name] = { ':level': `audio${id}Level`, ':pan': `audio${id}Pan`, ':mute': `audio${id}Mute`, ':solo': `audio${id}Solo`, ...tone(id) }
  for (const [name, words] of Object.entries(fader)) {
    assert.deepEqual([...m.things.channel.all().find((one) => one.name === name).parts.keys()].sort(), Object.keys(words).sort())
    for (const [word, key] of Object.entries(words)) {
      const [, low, high] = m.controls[key]
      const [value, stored] = [':mute', ':solo'].includes(word) ? ['t', 1] : word === ':tone' ? ['nil', 1] : word === ':model' ? ['"class a"', 2] : [String(low + (high - low) / 4), low + (high - low) / 4]
      const { patch, lines } = run(`(channel '${name} ${word} ${value})`)
      assert.deepEqual(patch, { [key]: stored })
      assert.ok(lines[0].text.startsWith(`${name} ${word} `), lines[0].text)
    }
  }
  assert.deepEqual([says("(channel 'drone :model \"class a\")"), says("(channel 'drone :model)", { ...still, audioToneDroneModel: 2 })], ['drone :model "Class A"', '"Class A"'])
  refuses("(channel 'drone :model \"Tube\")", /^drone :model takes "Clean", "Passive", "Class A", "Discrete", "Program", "Broadcast", "Cinema", "Air Coil"\. Nothing changed\.$/)
  for (const [index, model] of ['Program', 'Broadcast', 'Cinema', 'Air Coil'].entries()) {
    for (const [name, words] of Object.entries(fader)) {
      const key = words[':model']
      assert.deepEqual(run(`(channel '${name} :model "${model.toLowerCase()}")`).patch, { [key]: index + 4 })
      assert.equal(says(`(channel '${name} :model)`, { ...still, [key]: index + 4 }), JSON.stringify(model))
    }
  }
  // What was typed last says what it is called.
  assert.deepEqual(texts("(channel 'drone :dry -9) (audio-mix-drone-dry -12)"), ['audio-mix-drone-dry -12 dB'])
  assert.deepEqual(texts("(audio-mix-drone-dry -12) (channel 'drone :dry -9 :over 3)"), ['drone :dry -9 dB'])
  assert.equal(says("(setf (channel 'master :volume) 40)"), 'master :volume 40%')
})
test('every channel answers to a plain name, and to the one people see', () => {
  for (const [name, id] of [['drone', 'Drone'], ['pan-ford', 'PanFord'], ['recording', 'Field'], ['field', 'Field'], ['bad-math', 'Tekher'], ['steel-pan', 'Steel'], ['brin', 'Brin'], ['wf-2080', 'Wf2080']])
    assert.deepEqual(run(`(channel '${name} :dry -9)`).patch, { [`audioMix${id}Dry`]: -9 }, name)
  assert.deepEqual(run('(channel 2815 :dry -9)').patch, { audioMixCityDry: -9 })
  assert.deepEqual([run("(channel 'echo :level -20)").patch, run('(channel "Return B" :level -20)').patch], [{ audioTapeALevel: -20 }, { audioTapeBLevel: -20 }])
  const all = m.things.channel.all().flatMap(({ name, also }) => [...new Set([name, also].map((own) => own.normalize('NFD').toLowerCase().replace(/[^a-z\d]/g, '')))]).filter(Boolean)
  assert.equal(new Set(all).size, all.length)
})
test('what does not fit is explained, and nothing changes', () => {
  const at = after("(lfo 'a :moves '(flow))")
  for (const [line, why] of [
    ["(lfo 'a :rate 2 :depth 900)", /^depth-a takes 0 to 100%\. Nothing changed\.$/], ["(channel 'drone :dry 20)", /^drone :dry takes -60 to 6 dB\. Nothing changed\.$/], ["(channel 'drone :level 2)", /There is no :level here\. 'drone has :dry, :pan/],
    ["(lfo 'a :shape \"Plaid\")", /^shape-a takes "Sine"/], ["(lfo 'a :sync 3)", /sync-a takes t or nil/],
    ["(lfo 'x)", /There is no LFO x\. There are 'a, 'b, 'c, and 'd\./], ["(channel 'bass :dry 2)", /There is no channel bass\. \(channel\) lists them/],
    ['(lfo :rate 2)', /Say which LFO first/], ["(lfo 'a 2)", /words with a colon/], ["(lfo 'a nil)", /words with a colon/], ["(lfo 'a :speed 2)", /There is no :speed here.*:rate/],
    ["(lfo 'a :rate 2 :depth)", /^:depth needs a value/], ["(lfo 'a :rate :over 4)", /^:rate needs a value/], ["(lfo 'a :over 4)", /Say what should move/],
    ["(lfo 'a :rate 2 :over 900)", /up to 600/], ["(lfo 'a :rate 2 :over 'x)", /up to 600/], ["(lfo 'a :shape \"Saw\" :over 3)", /:shape can’t move gradually\. Leave out :over/], ["(channel 'drone :mute t :over 3)", /:mute can’t move gradually/],
    ["(lfo 'a :moves '(rock-height))", /can’t move rock-height\. Nothing changed/], ["(lfo 'a :moves '(mist sky))", /can’t move sky/], ["(lfo 'a :moves '(mist flwo))", /There is no flwo/], ["(lfo 'a :moves 3)", /3 is none/], ["(lfo 'a :moves '(3))", /3 is none/],
    ["(lfo 'a :moves '((flow :amount 140)))", /The amount goes from -100 to 100 for flow/], ["(lfo 'a :moves '(mist :amount -40))", /:amount goes in a list with its setting, such as '\(\(mist :amount -40\)\)/],
    ["(lfo 'a :moves '((flow 40)))", /After flow come :amount, :min, :max, :curve, and :scale.*\(flow :amount -40\)/], ["(lfo 'a :moves '((flow . 40)))", /\(flow \. 40\) is none/], ["(lfo 'a :moves '((3 :amount 4)))", /3 is none/],
    ["(lfo 'a :moves '((flow :min 90)))", /:min goes from 0 to 24 for flow/], ["(lfo 'a :moves '((flow :min 9 :max 2)))", /:min can’t be above :max/], ["(lfo 'a :moves '((flow :low 9)))", /After flow come/], ["(lfo 'a :moves '((flow :min)))", /:min goes from/],
    ["(lfo 'a :amounts '((flow :amount 4)))", /There is no :amounts here/],
    ["(mist 40) (lfo 'a :rate 4 :moves '(mist)) (flow 99)", /flow takes/],
  ]) refuses(line, why, at)
  assert.deepEqual(at.routes, { flow: 1 })
})
test(':over moves the numbers, and says which parts it can’t', () => {
  const { glides, patch, lines } = run("(lfo 'a :rate 4 :depth 40 :over 3)")
  assert.deepEqual([[...glides], patch], [[['rateA', { to: 4, seconds: 3 }], ['depthA', { to: 40, seconds: 3 }]], {}])
  assert.deepEqual(lines.map(({ text, note }) => [text, note]), [['rate-a 4 Hz', 'in 3 s'], ['depth-a 40%', 'in 3 s']])
  const mixed = run("(lfo 'a :rate 4 :shape \"Saw\" :moves '(mist) :over 3)")
  assert.deepEqual([mixed.glides.size, mixed.patch], [1, { shapeA: 'Saw', routes: { mist: 1 } }])
  assert.ok(mixed.lines.some(({ text }) => text === ':shape and :moves can’t move gradually, so they change at once'))
  // Parts that are so already are not worth a word.
  assert.ok(!/gradually/.test(says("(lfo 'a :rate 4 :shape \"Sine\" :over 3)")))
  // Reading a part on its way gives where it goes, also by its long name.
  assert.equal(run("(lfo 'a :rate 4 :over 3) (flow (lfo 'a :rate)) (mist (rate-a))").patch.mist, 4)
  assert.equal(run("(rate-a 4 :over 3) (lfo 'a :rate 2)").glides.size, 0)
  assert.equal(run("(channel 'drone :dry -30 :mute t :over 2)").glides.get('audioMixDroneDry').to, -30)
})
test('the list of connections says everything, and leaves everyone else alone', () => {
  const kept = { min: 5, max: 9, curve: 2, scale: 1.5 }
  const at = {
    ...still, routes: { flow: 1 | 2 | 16, mist: 1, wind: 2, bloom: 16 }, chainLanes: { flow: 2, bloom: 1 },
    routeAmounts: { flow: { 1: -0.4, 2: 0.5, 16: 0.2 }, mist: { 1: 0.3 }, ripple: { 1: 0.7, 2: 0.6 } }, routeRanges: { mist: { 1: kept }, ripple: { 1: kept, 4: kept }, flow: { 2: { ...kept, min: 1 }, 16: kept } },
  }
  assert.equal(says("(lfo 'a :moves)", at), '((flow :amount -40) (mist :amount 30 :min 5 :max 9 :curve 2 :scale 1.5))')
  assert.equal(says("(lfo 'b :moves)", at), '((flow :amount 50 :min 1 :max 9 :curve 2 :scale 1.5) wind)')
  // A plain name is 100% without a range, whatever was kept for it.
  const next = after("(lfo 'a :moves '(flow ripple))", at)
  assert.deepEqual(next.routes, { flow: 1 | 2 | 16, wind: 2, bloom: 16, ripple: 1 })
  assert.equal(says("(lfo 'a :moves)", next), '(flow ripple)')
  assert.deepEqual([next.routeAmounts.flow, next.routeAmounts.ripple], [{ 1: 1, 2: 0.5, 16: 0.2 }, { 1: 1, 2: 0.6 }])
  assert.deepEqual([next.routeRanges.flow, next.routeRanges.ripple], [at.routeRanges.flow, { 4: kept }])
  assert.deepEqual(next.chainLanes, at.chainLanes)
  assert.deepEqual(after("(lfo 'a :moves nil)", at).routes, { flow: 2 | 16, wind: 2, bloom: 16 })
  assert.equal(says("(lfo 'a :moves nil)", at), 'LFO A moves nothing')
  // Text, one name, and names twice. The history gets no step for what is so already.
  assert.deepEqual(run('(lfo \'d :moves (list "Flow" \'flow \'rate-a))').patch, { routes: { flow: 8, rateA: 8 } })
  assert.deepEqual(run("(lfo 'c :moves 'flow)").patch, { routes: { flow: 4 } })
  for (const id of 'abcd') assert.deepEqual(run(`(lfo '${id} :moves (lfo '${id} :moves))`, at).patch, {})
  assert.deepEqual(run("(lfo 'a :moves nil) (lfo 'a :moves '(flow mist))", { ...still, routes: { flow: 1, mist: 1 } }).patch, {})
})
test('a connection has an amount and a range, as the app’s own edit makes them', () => {
  const at = after("(lfo 'a :depth 50 :moves '(flow mist))")
  const { chainLanes: _, routes, ...edited } = m.editMapping(at, { key: 'mist', bit: 1, amount: -0.4 })
  assert.deepEqual(run("(lfo 'a :moves '(flow (mist :amount -40)))", at).patch, { routeAmounts: edited.routeAmounts })
  const all = "'(flow (mist :amount -40) (wind :amount 60 :min -2 :max 2 :curve 1 :scale 1))"
  assert.equal(says(`(lfo 'a :moves ${all}) (lfo 'a :moves)`, at).split('\n').at(-1), all.slice(1))
  assert.equal(says(`(lfo 'a :moves ${all})`, at), 'LFO A moves flow, mist (-40%), wind (60%, -2 to 2)')
  // A range begins as it does in the app: from end to end, with the scale that fits the depth.
  const ranged = after("(lfo 'a :moves '((flow :min 2)))", at)
  assert.deepEqual(ranged.routeRanges, { flow: { 1: { min: 2, max: 24, curve: 1, scale: 2 } } })
  assert.equal(says("(lfo 'a :moves)", ranged), '((flow :amount 100 :min 2 :max 24 :curve 1 :scale 2))')
  // It says everything, so what is left out does not stay from before.
  assert.deepEqual(after("(lfo 'a :moves '((flow :max 12)))", ranged).routeRanges, { flow: { 1: { min: 0, max: 12, curve: 1, scale: 2 } } })
  assert.deepEqual(after("(lfo 'a :moves '((flow :amount 30)))", ranged).routeRanges, {})
  assert.deepEqual(after("(lfo 'a :moves (mapcar (lambda (x) (list x :amount 25)) '(flow mist)))", at).routeAmounts, { flow: { 1: 0.25 }, mist: { 1: 0.25 } })
})
test('what rests on a rock slide connects like the rest, and the answer says that it rests', () => {
  const rock = after('(slide-run 3)')
  const { lines, patch } = run("(lfo 'a :moves '(lip mist))", rock)
  assert.deepEqual([patch, lines.map(({ text, note }) => [text, note])], [{ routes: { lip: 1, mist: 1 } }, [['LFO A moves lip, mist', 'lip rests while the water runs down rock']]])
  assert.equal(run("(lfo 'a :moves '(lip reach))", rock).lines[0].note, 'lip and reach rest while the water runs down rock')
  assert.equal(run("(lfo 'a :moves '(lip))").lines[0].note, undefined)
  assert.deepEqual(after("(lfo 'a :moves '(lip)) (slide-run 3) (lfo 'b (lfo 'a))").routes, { lip: 3 })
  // Also when the source gives it away before the copy arrives.
  const swap = "(let ((a (lfo 'a)) (b (lfo 'b))) (lfo 'a b) (lfo 'b a))"
  assert.deepEqual(after(swap, { ...rock, routes: { lip: 1, mist: 2 } }).routes, { mist: 1, lip: 2 })
})

test('(connect) adds to what is there, and changes only what it says', () => {
  const range = { min: 2, max: 9, curve: 2, scale: 1.5 }
  const at = { ...still, depthA: 50, routes: { flow: 1 | 2, mist: 1, wind: 16 }, routeAmounts: { flow: { 1: 0.3 }, rain: { 1: 0.7, 2: 0.6 } }, routeRanges: { flow: { 1: range, 2: range }, rain: { 1: range } } }
  assert.deepEqual(run("(connect 'a 'flow)", at).patch, {})
  assert.equal(says("(connect 'a 'flow)", at), 'LFO A moves flow (30%, 2 to 9), mist')
  // What an old connection left behind is not part of a new one.
  const rain = after("(connect 'a 'rain)", at)
  assert.deepEqual([rain.routes, rain.routeAmounts.rain, rain.routeRanges], [{ ...at.routes, rain: 1 }, { 1: 1, 2: 0.6 }, { flow: at.routeRanges.flow }])
  const less = after("(connect 'a 'flow -40)", at)
  assert.deepEqual([less.routes, less.routeAmounts.flow, less.routeRanges], [at.routes, { 1: -0.4 }, at.routeRanges])
  assert.deepEqual(after("(connect 'a 'flow :min 3)", at).routeRanges.flow, { 1: { ...range, min: 3 }, 2: range })
  assert.deepEqual(after("(connect 'a '(mist ripple) 40 :max 8)", at).routeRanges, { ...at.routeRanges, mist: { 1: { min: 0, max: 8, curve: 1, scale: 2 } }, ripple: { 1: { min: 0, max: 8, curve: 1, scale: 2 } } })
  assert.equal(says("(connect 'a '(mist ripple) 40)", at), 'LFO A moves flow (30%, 2 to 9), mist (40%), ripple (40%)')
  // Both ways of saying it make the same connection.
  assert.deepEqual(run("(connect 'c '(flow mist)) (connect 'c 'mist -40 :min 1)").patch, run("(lfo 'c :moves '(flow (mist :amount -40 :min 1)))").patch)
  assert.deepEqual(run("connect 'd (list \"mist\")").patch, { routes: { mist: 8 } })
})
test('copying sidechain connections keeps narrow source ranges', () => {
  const line = "(connect 'sidechain 'flow 100 :min 2 :max 20 :curve 1 :scale 1 :source-min 40 :source-max 40.03)"
  const at = after(line)
  assert.deepEqual(texts("(connect 'sidechain)", at), [line])
  assert.equal(after("(connect 'sidechain 'flow :source-min 39)", at).routeRanges.flow[16].sourceMin, 39)
  refuses("(connect 'sidechain 'flow :source-max 40)", /:source-min must be below/, at)
  refuses("(connect 'a 'flow :source-min 40)", /After the setting/, at)
})

test('the sidechain connects the same way, and keeps what it listens to', () => {
  const at = { ...still, routes: { flow: 16, mist: 1 }, chainLanes: { flow: 2, rain: 3 }, routeAmounts: { rain: { 16: -0.2 } }, chainDepth: 40, sceneDepth: 25 }
  const next = after("(connect 'sidechain 'rain 60)", at)
  assert.deepEqual([next.routes, next.routeAmounts.rain, next.chainLanes], [{ flow: 16, mist: 1, rain: 16 }, { 16: 0.6 }, at.chainLanes])
  assert.equal(says("(connect 'sidechain 'rain 60)", at), 'The sidechain moves flow, rain (60%)')
  assert.deepEqual(after("(connect 'sidechain 'rain)", at).routeAmounts.rain, { 16: 1 })
  // The scale of a new range fits the depth of what it listens to.
  const scale = (lane) => after("(connect 'sidechain 'mist 50 :min 1)", { ...at, chainLanes: lane ? { mist: lane } : {} }).routeRanges.mist[16].scale
  assert.deepEqual([scale(0), scale(2), scale(4)], [2.5, 2.5, 4])
  // The app keeps the lane, amount and range of a socket that is switched off. So does this.
  const { patch } = run("(disconnect 'sidechain 'flow)", at)
  assert.deepEqual(patch, { routes: { mist: 1 } })
  assert.deepEqual(after("(disconnect 'sidechain 'flow) (connect 'sidechain 'flow)", at).chainLanes, at.chainLanes)
  refuses("(connect 'sidechain 'sky)", /^The sidechain can’t move sky\. Nothing changed\.$/)
  // An LFO never touches it.
  assert.equal(after("(lfo 'a :moves nil) (disconnect 'a 'flow)", at).routes.flow, 16)
})
test('one line can edit and disconnect without writing into the original scene', () => {
  const at = Object.freeze({ ...still, flow: 8, routes: Object.freeze({ mist: 1 }) })
  const line = "(flow 3) (connect 'a 'wind) (disconnect 'a)"
  const answer = run(line, at)
  assert.deepEqual(answer.patch, { flow: 3, routes: {} })
  assert.ok(answer.lines.some(({ text }) => text === 'LFO A no longer moves mist, wind'))
  refuses(line + ' (flow 99)', /flow takes/, at)
  assert.deepEqual([at.flow, at.routes], [8, { mist: 1 }])
})

test('(disconnect) takes away what is there, and says what was not', () => {
  const at = { ...still, routes: { flow: 1 | 16, mist: 1 } }
  assert.deepEqual(run("(disconnect 'a 'flow)", at).patch, { routes: { flow: 16, mist: 1 } })
  assert.equal(says("(disconnect 'a 'flow)", at), 'LFO A moves mist')
  assert.equal(says("(disconnect 'a '(flow mist))", at), 'LFO A moves nothing')
  const none = run("(disconnect 'b '(flow mist))", at)
  assert.deepEqual([none.patch, none.lines], [{}, [{ text: 'LFO B wasn’t connected to flow and mist' }]])
  assert.deepEqual(texts("(disconnect 'a '(flow rain))", at), ['LFO A moves mist', 'LFO A wasn’t connected to rain'])
  // Without a setting, everything goes, and the answer says what that was.
  const all = { ...at, routes: { flow: 1 | 2 | 16, mist: 1, rain: 16 }, routeAmounts: { mist: { 1: -0.4 } }, chainLanes: { rain: 3 } }
  const { patch, lines } = run("(disconnect 'a)", all)
  assert.deepEqual([patch, lines], [{ routes: { flow: 2 | 16, rain: 16 } }, [{ text: 'LFO A no longer moves flow, mist (-40%)' }]])
  assert.deepEqual([run("(disconnect 'sidechain)", all).patch, says("(disconnect 'sidechain)", all)], [{ routes: { flow: 1 | 2, mist: 1 } }, 'The sidechain no longer moves flow, rain'])
  assert.deepEqual(run("(disconnect 'c)", all).lines, [{ text: 'LFO C wasn’t connected to anything' }])
  assert.deepEqual(run("(dolist (x '(a b c d sidechain)) (disconnect x))", all).patch, { routes: {} })
  assert.deepEqual(texts("(disconnect 'a) (connect 'a 'wind)", all), ['LFO A moves wind'])
  assert.deepEqual(run("(disconnect 'a nil)", all).patch, {})
  // From every source, in one line.
  assert.deepEqual(run("(dolist (x '(a b c d sidechain)) (disconnect x 'flow))", at).patch, { routes: { mist: 1 } })
})
test('(connect) lists the connections, and each can be edited or made again', () => {
  const at = after("(connect 'a 'flow -40 :min 2 :max 9 :curve 1 :scale 2) (connect 'c 'mist) (connect 'sidechain '(flow rain) 60)")
  const { lines } = run('(connect)', at)
  assert.deepEqual(lines.map(({ text }) => text), ["(connect 'a 'flow -40 :min 2 :max 9 :curve 1 :scale 2)", "(connect 'c 'mist 100)", "(connect 'sidechain 'flow 60)", "(connect 'sidechain 'rain 60)"])
  for (const { fill, note } of lines) {
    assert.ok(note)
    assert.deepEqual(run(fill, at).patch, {})
  }
  assert.deepEqual(texts("(connect 'sidechain)", at), lines.slice(2).map(({ text }) => text))
  assert.deepEqual(m.applyPatch(at, run("(let ((all (connect))) (dolist (x '(a c sidechain)) (disconnect x '(flow mist rain))) (dolist (x all) (apply 'connect x)))", at).patch).routes, at.routes)
  assert.equal(says('(connect)'), 'Nothing is connected')
  assert.equal(says("(connect 'b)", at), 'LFO B moves nothing')
  assert.deepEqual(run(run('(connect)').lines[0].fill).patch, { routes: { mist: 1 }, routeAmounts: { mist: { 1: -0.4 } } })
})
test('a wrong connection says what to type, and takes the whole line back', () => {
  for (const [line, why] of [
    ["(connect 'e 'flow)", /There is no source e\. There are 'a, 'b, 'c, 'd, and 'sidechain\./], ["(connect 'flow 'a)", /There is no source flow/], ['(connect 3)', /There is no source 3/], ["(connect 'lfo-a 'flow)", /no source/],
    ["(connect 'a 'flow 140)", /The amount goes from -100 to 100 for flow/], ["(connect 'a 'flow 'mist)", /Several settings go in a list: '\(flow mist\)/], ["(connect 'a 'flow 40 30)", /an amount and a range/], ["(connect 'a 'flow :amount 40)", /an amount and a range, as in \(connect 'a 'flow 40/],
    ["(connect 'a 'flow 40 :min 90)", /:min goes from 0 to 24/], ["(connect 'a 'flow 40 :min)", /:min goes from/], ["(connect 'a 'flow 40 :over 3)", /can’t move gradually\. Leave out :over/], ["(connect 'a '(flow rock-height))", /LFO A can’t move rock-height/], ["(connect 'a 'flwo)", /There is no flwo/],
    ['(disconnect)', /Say which source first: \(disconnect 'a 'mist\)/], ["(disconnect 'a 'flow 'mist)", /in a list/], ["(mist 4) (connect 'a 'flow) (disconnect 'z 'flow)", /no source z/],
    ["(setf (connect 'a 'flow) 40)", /can’t change/],
  ]) refuses(line, why)
  const { glides, patch } = run("(rate-a 4 :over 3) (connect 'a 'flow) (mist 9)")
  assert.deepEqual([glides.size, patch], [1, { routes: { flow: 1 }, mist: 9 }])
  // Connections made before a scene is loaded are gone with the old scene.
  assert.equal(run('(connect \'a \'wind) (scene "lamp street") (connect \'b \'flow)').patch.routes.wind, m.preset(run('(scene "lamp street")').visit).routes.wind)
})
test('a function called connect from before stays its owner’s', () => {
  assert.match(says('(defun connect () 1)'), /connect already means something/)
  const lisp = new m.SceneLisp()
  lisp.restore(['(defun connect (n) (flow n))', '(defun disconnect () (flow 0))'])
  assert.deepEqual([lisp.run('(connect 3)', still).patch, lisp.run('(disconnect)', still).patch], [{ flow: 3 }, { flow: 0 }])
  assert.equal(lisp.hint('(connect ', still), '')
  assert.ok(lisp.complete("(connect '", 10, still).options.length > 1000)
})
test('the prompt helps with sources, then settings, then the amount', () => {
  const lisp = new m.SceneLisp(), at = { ...still, routes: { flow: 1 | 16, mist: 1 }, routeAmounts: { flow: { 1: -0.4 } } }
  const names = (line) => lisp.complete(line, line.length, at).options.map(({ text }) => text)
  for (const kind of ['connect', 'disconnect']) assert.deepEqual([names(`(${kind} `), names(`(${kind} 'si`)], [['a', 'b', 'c', 'd', 'sidechain'], ['sidechain']])
  assert.equal(lisp.complete('(connect ', 9, at).options[0].insert, "'a ")
  const all = names("(connect 'a ")
  assert.ok(all.length > 1000 && all.includes('flow') && !all.includes('rock-height') && !all.includes('sky') && !all.includes('find'))
  assert.deepEqual([names("(connect 'a '"), names("(connect 'a '(")], [all, all])
  assert.deepEqual(names("(connect 'a '(flow "), all.filter((name) => name !== 'flow'))
  assert.equal(lisp.complete("(connect 'a viscosi", 19, at).options[0].insert, "'viscosity ")
  assert.deepEqual([names("(connect 'a 'flow "), names("(connect 'a 'flow 4"), names("(connect 'a 'flow 40 :min ")], [[], [], []])
  assert.deepEqual([names("(connect 'a 'flow :"), names("(connect 'a 'flow 40 "), names("(connect 'a 'flow 40 :min 2 ")], [[':min', ':max', ':curve', ':scale'], [':min', ':max', ':curve', ':scale'], [':max', ':curve', ':scale']])
  assert.deepEqual([names("(disconnect 'a "), names("(disconnect 'sidechain '"), names("(disconnect 'a '(flow "), names("(disconnect 'b "), names("(disconnect x ")], [['flow', 'mist'], ['flow'], ['mist'], [], ['flow', 'mist']])
  for (const [line, hint] of [
    ['(connect ', "'a, 'b, 'c, 'd, 'sidechain"], ["(connect 'a ", "a setting, or several as '(flow mist)"], ["(connect 'a 'flow ", '-40% now, takes -100 to 100'], ["(connect 'sidechain 'flow ", '100% now, takes -100 to 100'], ["(connect 'b 'flow ", 'takes -100 to 100'], ["(connect 'b '(flow mist) ", 'takes -100 to 100'],
    ["(connect 'a 'flow 40 :max ", 'takes 0 to 24'], ["(connect 'a 'flow :max ", 'takes 0 to 24'], ["(connect 'a 'flow 40 ", ''], ["(connect 'a '(flow ", ''], ["(disconnect 'a ", "all, or 'flow, 'mist"], ["(disconnect 'b ", 'nothing is connected'], ["(disconnect 'a 'flow ", ''],
  ]) assert.equal(lisp.hint(line, at), hint, line)
  const help = texts('(help)')
  assert.deepEqual([help.filter((text) => text.includes('connect')), help.some((text) => text.includes(':moves'))], [["(connect 'a 'mist -40)"], false])
  for (const kind of ['connect', 'disconnect']) assert.deepEqual(run(`(describe '${kind})`).lines.map(({ text }) => text), [m.things[kind].example])
})

/** Everything that makes one LFO of a scene, without its letter. */
const oscillator = (s, id) => {
  const bit = 1 << 'ABCD'.indexOf(id)
  const parts = ['rate', 'depth', 'phase', 'division', 'shape', 'sync', 'envelope', 'attack', 'decay', 'sustain', 'hold', 'release', 'loop'].map((part) => s[part + id])
  const wires = Object.keys(s.routes).filter((key) => s.routes[key] & bit).sort()
    .map((key) => [key, s.routeAmounts[key]?.[bit] ?? 1, s.routeRanges[key]?.[bit] ?? null])
  return JSON.stringify([parts, wires.map(([key, amount, range]) => [key, amount, range && [range.min, range.max, range.scale, range.curve]])])
}
/** Written out, a number has twelve digits. */
const written = (text) => text.replace(/\d+\.\d{12,}/g, (n) => String(Number(Number(n).toPrecision(12))))
// Every scene and tour stop takes over a minute, so that is for LISP_ALL=1,
// after changes to connections or scenes. Otherwise one in twelve.
const everything = !!process.env.LISP_ALL
test('a copy is the same LFO, with its waveform and its connections', () => {
  const lisp = new m.SceneLisp()
  let copied = 0
  const scenes = [...m.presets.map((_, i) => () => m.preset(i)), ...m.tours.flatMap(({ cues }) => cues.map((cue) => () => m.cueSettings(cue, m.defaults)))]
  const seen = new Set()
  for (const [i, make] of scenes.entries()) {
    if (!everything && i % 12) continue
    const s = make()
    const from = ['A', 'B', 'C', 'D'].find((id) => Object.values(s.routes).some((mask) => mask & (1 << 'ABCD'.indexOf(id))))
    if (!from || seen.has(oscillator(s, from))) continue
    seen.add(oscillator(s, from))
    const to = 'ABCD'['ABCD'.indexOf(from) ^ 1]
    const [a, b] = [from, to].map((id) => id.toLowerCase())
    const ways = seen.size % (everything ? 20 : 5) ? [`(lfo '${b} (lfo '${a}))`] : [`(apply 'lfo '${b} (lfo '${a}))`, `(lfo '${b} (lfo '${a}))`, lisp.run(`(lfo '${a})`, s).lines[0].fill.replace(`'${a}`, `'${b}`)]
    for (const line of ways) {
      const { patch, lines } = lisp.run(line, s)
      assert.ok(!lines[0]?.wrong, `${line}: ${lines[0]?.text}`)
      const next = m.applyPatch(s, patch)
      const as = line.includes(' :') ? written : String
      assert.equal(as(oscillator(next, to)), as(oscillator(s, from)), line)
      for (const id of 'ABCD') if (id !== to) assert.equal(oscillator(next, id), oscillator(s, id), `${line} leaves ${id}`)
      // Set back as they read, nothing changes.
      assert.deepEqual(lisp.run("(dolist (x '(a b c d)) (setf (lfo x :moves) (lfo x :moves)))", next).patch, {})
      // It can be saved, and is in a link.
      m.readTourPatch(JSON.parse(JSON.stringify({ $mix: 1, routes: next.routes, routeAmounts: next.routeAmounts, routeRanges: next.routeRanges })))
    }
    if (ways.length > 1) {
      const swapped = after(`(let ((x (lfo '${a})) (y (lfo '${b}))) (lfo '${a} y) (lfo '${b} x))`, s)
      assert.deepEqual([oscillator(swapped, from), oscillator(swapped, to)], [oscillator(s, to), oscillator(s, from)])
    }
    copied++
  }
  assert.ok(copied > (everything ? 100 : 10), `${copied} different LFOs`)
})
test('a copy puts right what the other one had before', () => {
  const at = {
    ...still, rateA: 3, shapeA: 'Hold', envelopeA: true, routes: { flow: 1 | 2, mist: 1, wind: 2 },
    routeAmounts: { flow: { 1: 0.07, 2: 0.9 }, mist: { 2: -0.5 } }, routeRanges: { flow: { 2: { min: 1, max: 2, curve: 1, scale: 1 } }, mist: { 2: { min: 1, max: 2, curve: 1, scale: 1 } } },
  }
  const next = after("(lfo 'b (lfo 'a))", at)
  assert.equal(oscillator(next, 'B'), oscillator(at, 'A'))
  assert.equal(oscillator(next, 'A'), oscillator(at, 'A'))
  assert.equal(oscillator(after("(lfo 'b (lfo 'a) :phase 180)", at), 'B'), oscillator({ ...at, phaseA: 180 }, 'A'))
  // Only what became different is named. The two begin with another depth, phase and division.
  assert.deepEqual(texts("(lfo 'b (lfo 'a))", at), ['LFO B moves flow (7%), mist', 'rate-b 3 Hz', 'depth-b 12%', 'phase-b 0°', 'division-b 4', 'shape-b Hold', 'envelope-b on'])
  const glide = run("(lfo 'b (lfo 'a) :over 4)", at)
  assert.deepEqual([glide.glides.get('rateB'), glide.patch.shapeB], [{ to: 3, seconds: 4 }, 'Hold'])
})
test('a copy of a channel is the same strip', () => {
  const at = { ...still, audioMixDroneDry: -12, audioMixDronePan: 30, audioMixDroneMute: 1, audioToneDroneHz: 700, audioToneDroneBypass: 1, audioToneDroneModel: 3, audioMixDroneMid: 4 }
  const next = after("(apply 'channel 'bells (channel 'drone))", at)
  for (const key of Object.keys(at).filter((name) => /^audio(Mix|Tone)Drone(Dry|Pan|Tape|Mute|Solo)|^audioToneDrone/.test(name))) assert.equal(next[key.replace('Drone', 'Bells')], at[key], key)
  // The Equalizer and the source are not on the strip.
  assert.deepEqual([next.audioPad, next.audioMixBellsMid], [at.audioPad, still.audioMixBellsMid])
  assert.deepEqual(after("(channel 'return-b (channel 'return-a))", { ...at, audioTapeALevel: -30 }).audioTapeBLevel, -30)
  refuses("(channel 'return-a (channel 'drone))", /There is no :dry here\. 'return-a has :level/)
  // Equal ones still get an answer, whatever the number of settings.
  for (const line of ["(channel 'bells (channel 'drone))", "(channel 'bells (channel 'drone) :over 3)", "(lfo 'a (lfo 'a))", `(progn ${Object.keys(still).filter((key) => /^(rate|depth|phase|attack)[A-D]$/.test(key)).map((key) => `(${m.lispName(key)} ${still[key]})`).join(' ')})`]) {
    assert.deepEqual(m.applyPatch(next, run(line, next).patch), next, line)
    assert.ok(says(line, next), line)
  }
})
test('a line can load a scene, change it both ways and read it back', () => {
  const scene = m.presets.findIndex((_, i) => Object.values(m.preset(i).routes).some((mask) => mask & 1))
  const { name } = m.presets[scene]
  const line = `(rate-a 9) (lfo 'a :moves '(wind)) (scene "${name}") (rate-a 3) (lfo 'a :rate (+ (rate-a) 1)) (lfo 'a :moves (cons 'rate-b (lfo 'a :moves))) (list (lfo 'a :rate) (rate-a) (length (lfo 'a :moves)))`
  const { visit, patch, lines } = run(line)
  assert.equal(visit, scene, lines[0].text)
  const loaded = m.preset(scene), next = m.applyPatch(loaded, patch)
  assert.equal(next.rateA, 4)
  assert.deepEqual(next.routes, { ...loaded.routes, rateB: (loaded.routes.rateB ?? 0) | 1 })
  assert.equal(lines.filter(({ text }) => text.startsWith('LFO A moves')).length, 1)
  // Only the scene's own connections count, not the ones made before it came.
  assert.ok(!('wind' in patch.routes) || 'wind' in loaded.routes)
  // A liquid that brings other settings, in the middle.
  const mixed = "(lfo 'a :moves '(flow)) (liquid \"Honey\") (viscosity (* 2 (viscosity))) (lfo 'a :rate 2)"
  const honey = after(mixed)
  assert.deepEqual([honey.routes, honey.rateA, honey.viscosity], [{ flow: 1 }, 2, 2 * m.applyPatch(still, { liquid: 'Honey' }).viscosity])
  assert.match(says("(undo) (lfo 'a :moves '(flow))", still), /history/i)
})
test('the history takes connections back, and says so', () => {
  const at = { ...m.preset(0), routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {} }
  const history = new m.EditHistory(0, at)
  const next = m.applyPatch(at, run("(lfo 'a :moves '(flow (mist :amount 40 :min 9)))", at).patch)
  assert.ok(history.edit(history.line, next))
  const step = history.step(history.line.at)
  // Two connections at once, then one more, a new amount and none.
  assert.match(m.stepWords(step).effect, /^Not connected → LFO A 100%, and 1 other$/)
  const says = (line, scene) => {
    const past = new m.EditHistory(0, scene), changed = m.applyPatch(scene, run(line, scene).patch)
    past.edit(past.line, changed)
    const { name, effect, changes } = m.stepWords(past.step(past.line.at))
    return [changed, `${name}: ${effect}`, [...changes.values()][0]]
  }
  const [one, first, row] = says("(connect 'a 'flow 40)", still)
  assert.equal(first, 'Flow rate: Not connected → LFO A 40%')
  assert.deepEqual(row, { was: 'Not connected', now: 'LFO A 40%', rewired: false })
  assert.equal(says("(connect 'sidechain 'flow)", one)[1], 'Flow rate: LFO A → LFO A, Sidechain')
  assert.equal(says("(connect 'a 'flow 60)", one)[1], 'Flow rate: automation changed')
  assert.equal(says("(disconnect 'a 'flow)", one)[1], 'Flow rate: LFO A → Not connected')
  assert.equal(says('(flow 18)', one)[1].endsWith('→ 18 m³/s'), true)
  const before = history.state(0, at), again = history.state(step.id, at)
  assert.deepEqual([before.routes, again.routes, again.routeAmounts, again.routeRanges], [at.routes, next.routes, next.routeAmounts, next.routeRanges])
  // And a scene saved with them opens with them.
  const opened = { ...m.preset(0), ...m.readTourPatch(JSON.parse(JSON.stringify(m.presetPatch(0, next)))) }
  assert.deepEqual([opened.routes, opened.routeAmounts], [next.routes, next.routeAmounts])
})
test('the prompt completes the names, words and choices of a thing', () => {
  const lisp = new m.SceneLisp()
  const at = (text, scene = still) => {
    const caret = text.indexOf('|'), line = text.replace('|', '')
    const { from, to, typed, agreed, options } = lisp.complete(line, caret, scene)
    const put = (insert, end = to) => line.slice(0, from) + insert + line.slice(end)
    return { tab: agreed ? put(agreed, options.length > 1 ? from + typed.length : to) : line, names: options.map(({ text }) => text), notes: options.map(({ note }) => note) }
  }
  for (const [line, next] of [
    ['(lf|', '(lfo '], ["(channel 'dro|", "(channel 'drone "], ['(channel dro|', "(channel 'drone "], ["(lfo 'a :d|", "(lfo 'a :d"], ["(lfo 'a :ra|", "(lfo 'a :rate "], ["(lfo 'a :rat| 2)", "(lfo 'a :rate 2)"], ["lfo 'a :rat|", "lfo 'a :rate "],
    ["(lfo 'a :shape |", "(lfo 'a :shape "], ["(lfo 'a :shape sa|", "(lfo 'a :shape \"Saw\""], ["(lfo 'a :shape \"sa|\")", "(lfo 'a :shape \"Saw\")"],
    ["(lfo 'a :rate 2 :ov|", "(lfo 'a :rate 2 :over "], ["(lfo 'a :moves '(fire-vis|", "(lfo 'a :moves '(fire-vis"], ["(lfo 'a :moves '(flow viscosi|", "(lfo 'a :moves '(flow viscosity "],
    ["(lfo 'a :moves '(flow) :ra|", "(lfo 'a :moves '(flow) :rate "], ["(lfo 'a :moves '((viscosi|", "(lfo 'a :moves '((viscosity "], ["(lfo 'a :moves '((flow :am|", "(lfo 'a :moves '((flow :amount "], ["(lfo 'a :rate (visc|", "(lfo 'a :rate (viscosity "],
  ]) assert.equal(at(line).tab, next, line)
  assert.deepEqual(at("(lfo '|").names, ['a', 'b', 'c', 'd'])
  assert.equal(at("(channel '|").names.length, m.mixerBuses.length + 3)
  assert.deepEqual(at("(channel 'drone :mute |").names, ['t', 'nil'])
  assert.deepEqual(at("(channel 'drone :model |").names, ['Clean', 'Passive', 'Class A', 'Discrete', 'Program', 'Broadcast', 'Cinema', 'Air Coil'])
  assert.ok(['Sine', 'Saw', 'Hold'].every((shape) => at("(lfo 'a :shape |").names.includes(shape)))
  assert.deepEqual(at("(lfo 'a |").names.slice(0, 5), [':rate', ':depth', ':phase', ':division', ':shape'])
  assert.ok(!at("(lfo 'a :rate 2 |").names.includes(':rate') && at("(lfo 'a :rate 2 |").names.includes(':over') && !at("(lfo 'a :shape \"Saw\" |").names.includes(':over'))
  assert.equal(at("(lfo 'a :rat|").notes[0], `${still.rateA} Hz`)
  // Only what an LFO can move, and each once.
  const { names } = at("(lfo 'a :moves '(flow |")
  assert.ok(names.length > 1000 && names.includes('mist') && !names.includes('flow') && !names.includes('rock-height') && !names.includes('sky') && !names.includes('find'))
  assert.deepEqual(at("(lfo 'a :moves '(flow (|").names, names)
  assert.deepEqual(at("(lfo 'a :moves '(flow (mist |").names, [':amount', ':min', ':max', ':curve', ':scale'])
  assert.deepEqual(at("(lfo 'a :moves '((flow :min 2 |").names, [':amount', ':max', ':curve', ':scale'])
  assert.deepEqual(at("(lfo 'a :moves '((flow :m|").notes, ['0 to 24', '0 to 24'])
  // Any list with a ' is no call, and a #'(lambda) is one.
  assert.ok(at("(dolist (x '(flow |").names.includes('mist') && at("(mapcar 'list '(sky |").names.includes('find'))
  assert.equal(at("(mapcar #'(lambda (x) (lfo x :rat|").tab, "(mapcar #'(lambda (x) (lfo x :rate ")
  // A call in the same place takes anything.
  assert.ok(at("(lfo 'a :moves (|").names.includes('find'))
  // For a name that is only known when it runs, the words still fit.
  assert.deepEqual([at("(lfo x :rat|").tab, at("(channel (car l) :rev|").tab], ["(lfo x :rate ", "(channel (car l) :reverb "])
  assert.equal(at("(lfo 'b (lfo 'a) :pha|").tab, "(lfo 'b (lfo 'a) :phase ")
  for (const line of ["(lfo 'a :rate |", "(lfo 'a :rate 2 :over |", "(lfo 'a :speed |", "(lfo 'a :moves '((flow :min |", "(lfo 'a :moves '((sky |"]) assert.deepEqual(at(line).names, [], line)
})
test('the prompt says what a part is and what it takes', () => {
  const lisp = new m.SceneLisp()
  for (const [line, hint] of [
    ["(lfo 'a :rate ", `${still.rateA} Hz now, takes 0.01 to 12 Hz`], ["(lfo 'a :rate 2 :depth ", `${still.depthA}% now, takes 0 to 100%`], ["(channel 'drone :mute ", 'off now, takes t or nil'], ["(channel 'drone :tone ", 'on now, takes t or nil'], ["(channel 'drone :model ", 'Clean now, takes "Clean", "Passive", "Class A", "Discrete", "Program", "Broadcast", "Cinema", "Air Coil"'],
    ['(lfo ', "'a, 'b, 'c, 'd"], ["(lfo 'a ", ':rate, :depth, :phase, :division and 10 more'], ["(lfo 'a :rate 2 :over ", 'seconds, up to 600'], ["(lfo 'a :moves ", "nothing now, takes a list such as '(flow (mist :amount -40))"],
    ["(lfo 'a :moves '(flow ", ''], ["(lfo 'a :moves '((flow ", ':amount, :min, :max, :curve, :scale'], ["(lfo 'a :moves '((flow :min ", 'takes 0 to 24'], ["(lfo 'a :moves '((flow :min 2 ", ''], ["(lfo 'a :moves '((sky ", ''], ["(list '(flow ", ''],
    ["(lfo x :rate ", 'takes 0.01 to 12 Hz'], ["(lfo 'b (lfo 'a) :phase ", `${still.phaseB}° now, takes 0 to 360°`], ["(lfo '", ''], ["(lfo 'b (lfo 'a) ", ''], ["(lfo 'a :rate 2 ", ''], ["(lfo 'a :speed ", ''], ["(lfo 'a :rate 2", ''], ["(lfo 'a :shape \"", ''],
  ]) assert.equal(lisp.hint(line, still), hint, line)
  assert.match(lisp.hint('(channel ', still), /^'falls, 'field, 'birds, 'crickets, '[a-z\d-]+ and \d+ more$/)
})
test('no short line about things holds the page for long', () => {
  const lisp = new m.SceneLisp()
  for (const line of ["(dotimes (i 100000) (lfo 'a))", "(connect 'a '(flow mist wind) 40) (dotimes (i 100000) (connect))", "(dotimes (i 100000) (connect 'a '(flow mist)) (disconnect 'a 'flow))", "(dotimes (i 100000) (channel))", "(dotimes (i 100000) (lfo 'b (lfo 'a)))", "(dotimes (i 100000) (lfo 'a :moves '(flow mist)))", `(lfo 'a :moves '(${Object.keys(m.controls).filter((key) => !m.legacyColorKey(key)).map(m.lispName).join(' ')}))`,
    `(lfo 'a :moves (mapcar (lambda (x) (list x :amount 40)) '(${Array.from({ length: 4000 }, () => 'flow mist wind').join(' ')})))`]) {
    // The processor's time, because the clock also counts waiting for others.
    const start = process.cpuUsage()
    lisp.run(line, still)
    const { user, system } = process.cpuUsage(start)
    assert.ok(user + system < 10e6, `${line.slice(0, 60)} took ${Math.round((user + system) / 1000)} ms`)
  }
})
test('(setf) and (incf) change a part of a thing', () => {
  const at = after("(lfo 'a :rate 2 :depth 40)")
  assert.equal(after("(setf (lfo 'a :rate) 4 (channel 'drone :mute) t)", at).rateA, 4)
  assert.equal(after("(setf (channel 'drone :mute) t)").audioMixDroneMute, 1)
  assert.equal(after("(incf (lfo 'a :depth) 10)", at).depthA, 50)
  assert.equal(after("(dolist (x '(a b)) (incf (lfo x :rate) .5))", at).rateA, 2.5)
  assert.deepEqual(after("(setf (lfo 'a :moves) '(flow))").routes, { flow: 1 })
  // All of one at once is a copy.
  assert.equal(after("(setf (lfo 'b) (lfo 'a))", at).depthB, 40)
  refuses("(setf (lfo 'a :depth) 900)", /depth-a takes 0 to 100/)
  refuses("(setf (lfo 'e :depth) 9)", /no LFO e/)
})
