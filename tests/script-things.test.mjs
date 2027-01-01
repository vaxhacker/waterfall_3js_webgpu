import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { SceneScript } from './packages/waterfall-core/src/ui/scene-script'
      export { fieldNamed } from './packages/waterfall-core/src/ui/script-names'
      export { things } from './packages/waterfall-core/src/ui/script-things'
      export { controls, defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { editMapping } from './packages/waterfall-core/src/sim/modulation'
      export { presetPatch, readTourPatch } from './packages/waterfall-core/src/sim/config'
      export { EditHistory } from './packages/waterfall-core/src/sim/edit-history'
      export { stepWords } from './packages/waterfall-core/src/ui/step-words'
      export { mixerBuses } from './packages/waterfall-core/src/sim/strip-catalog'
      export { analogKeys } from './packages/waterfall-core/src/sim/analog-design'
      export { tours, cueSettings } from './packages/waterfall-core/src/sim/tours'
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
const run = (line, at = still, script = new m.SceneScript()) => script.run(line, at)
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
  for (const name of Object.keys(m.things)) {
    refuses(`function ${name}() { return 1 }`, /built in/)
  }
})
test('a thing lists all of its kind, and a click goes on with one', () => {
  assert.equal(says('channel().length'), String(m.mixerBuses.length + 3))
  assert.equal(says('lfo()[0]'), '"a"')
  for (const kind of ['lfo', 'channel']) {
    const { lines } = run(`${kind}()`)
    assert.equal(lines.length, m.things[kind].all().length)
    for (const { fill, note } of lines) {
      assert.ok(note)
      after(fill)
    }
  }
  const { note } = run('lfo()', after('lfo("b", { shape: "Saw", rate: 2, depth: 40, moves: ["flow", "mist"] })')).lines[1]
  assert.equal(note, 'Saw, 2 Hz, depth 40%, moves flow, mist')
  const all = run('channel()', { ...still, audioPad: 0, audioMixDroneMute: 1, audioTapeALevel: -12, audioTapeASolo: 1, audioLevel: 30 }).lines
  const about = (name) => all.find(({ text }) => text === `channel("${name}")`).note
  assert.deepEqual(['drone', 'return-a', 'master'].map(about), ['Drone, 0 dB, muted, source off', 'Echo, -12 dB, solo', 'Master, 30%'])
})
test('one part is read, and one or several are changed', () => {
  const at = { ...still, rateA: 0.5, depthA: 30, audioMixDroneDry: -6 }
  assert.deepEqual(texts('lfo("a", ":rate")', at), ['0.5'])
  assert.deepEqual(texts('channel("drone", ":dry")', at), ['-6'])
  assert.deepEqual(run('lfo("a", { rate: 2 })', at).patch, { rateA: 2 })
  assert.deepEqual(run('lfo("a", { rate: 2, depth: 40, shape: "saw", sync: true })', at).patch, { rateA: 2, depthA: 40, shapeA: 'Saw', syncA: true })
  assert.deepEqual(texts('lfo("a", { rate: 2, depth: 40 })', at), ['rateA 2 Hz', 'depthA 40%'])
  assert.deepEqual(run('channel("drone", { dry: -12, pan: 30, echo: -20, reverb: 0, mid: 3, hz: 700 })', at).patch,
    { audioMixDroneDry: -12, audioMixDronePan: 30, audioMixDroneTapeA: -20, audioMixDroneTapeB: 0, audioToneDroneMid: 3, audioToneDroneHz: 700 })
  // The value of a change is what was set last, as with a setting.
  assert.deepEqual(run('flow(lfo("a", { depth: 40, rate: 2 }))', at).patch, { depthA: 40, rateA: 2, flow: 2 })
  assert.deepEqual(run('lfo("a", ":rate", 2)', at).patch, { rateA: 2 })
  assert.deepEqual(run('lfo("A", { rate: 2 })', at).patch, { rateA: 2 })
  assert.deepEqual(run('for (const id of ["a", "b"]) lfo(id, { rate: lfo(id, ":rate") + 1 })', { ...at, rateB: 3 }).patch, { rateA: 1.5, rateB: 4 })
})
test('switches of the mixer take true and false, and read back so', () => {
  for (const [word, key, on, off] of [['mute', 'audioMixDroneMute', 1, 0], ['solo', 'audioMixDroneSolo', 1, 0], ['tone', 'audioToneDroneBypass', 0, 1]]) {
    const lit = { ...still, [key]: on }, dark = { ...still, [key]: off }
    assert.deepEqual([run(`channel("drone", ":${word}", true)`, dark).patch, run(`channel("drone", ":${word}", false)`, lit).patch], [{ [key]: on }, { [key]: off }])
    assert.deepEqual([says(`channel("drone", ":${word}")`, dark), says(`channel("drone", ":${word}")`, lit)], ['false', 'true'])
    assert.deepEqual([says(`channel("drone", ":${word}", true)`, dark), says(`channel("drone", ":${word}", false)`, lit)], [`drone :${word} true`, `drone :${word} false`])
    assert.deepEqual([run(`channel("drone", ":${word}", 1)`, dark).patch, run(`channel("drone", ":${word}", 0)`, lit).patch], [{ [key]: on }, { [key]: off }])
    refuses(`channel("drone", ":${word}", 2)`, new RegExp(`drone :${word} takes true or false\\. Nothing changed\\.$`))
    // The long name says it as the app does, and still takes 1.
    const long = run(`${key}(1)`)
    assert.deepEqual([long.patch, long.lines[0].text], [{ [key]: 1 }, `${key} on`])
  }
  assert.equal(says('lfo("a", ":sync")'), 'false')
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
      const [value, stored] = [':mute', ':solo'].includes(word) ? ['true', 1] : word === ':tone' ? ['false', 1] : word === ':model' ? ['"class a"', 2] : [String(low + (high - low) / 4), low + (high - low) / 4]
      const { patch, lines } = run(`channel("${name}", "${word}", ${value})`)
      assert.deepEqual(patch, { [key]: stored })
      assert.ok(lines[0].text.startsWith(`${name} ${word} `), lines[0].text)
    }
  }
  assert.deepEqual([says('channel("drone", { model: "class a" })'), says('channel("drone", ":model")', { ...still, audioToneDroneModel: 2 })], ['drone :model "Class A"', '"Class A"'])
  refuses('channel("drone", { model: "Tube" })', /drone :model takes "Clean", "Passive", "Class A", "Discrete", "Program", "Broadcast", "Cinema", "Air Coil"\. Nothing changed\.$/)
  for (const [index, model] of ['Program', 'Broadcast', 'Cinema', 'Air Coil'].entries()) {
    for (const [name, words] of Object.entries(fader)) {
      const key = words[':model']
      assert.deepEqual(run(`channel("${name}", { model: "${model.toLowerCase()}" })`).patch, { [key]: index + 4 })
      assert.equal(says(`channel("${name}", ":model")`, { ...still, [key]: index + 4 }), JSON.stringify(model))
    }
  }
  // What was typed last says what it is called.
  assert.deepEqual(texts('channel("drone", { dry: -9 }); audioMixDroneDry(-12)'), ['audioMixDroneDry -12 dB'])
  assert.deepEqual(texts('audioMixDroneDry(-12); channel("drone", { dry: -9, over: 3 })'), ['drone :dry -9 dB'])
  assert.equal(says('channel("master", { volume: 40 })'), 'master :volume 40%')
})
test('every channel answers to a plain name, and to the one people see', () => {
  for (const [name, id] of [['drone', 'Drone'], ['pan-ford', 'PanFord'], ['recording', 'Field'], ['field', 'Field'], ['bad-math', 'Tekher'], ['steel-pan', 'Steel'], ['brin', 'Brin'], ['wf-2080', 'Wf2080']])
    assert.deepEqual(run(`channel("${name}", { dry: -9 })`).patch, { [`audioMix${id}Dry`]: -9 }, name)
  assert.deepEqual(run('channel(2815, { dry: -9 })').patch, { audioMixCityDry: -9 })
  assert.deepEqual([run('channel("echo", { level: -20 })').patch, run('channel("Return B", { level: -20 })').patch], [{ audioTapeALevel: -20 }, { audioTapeBLevel: -20 }])
  const all = m.things.channel.all().flatMap(({ name, also }) => [...new Set([name, also].map((own) => own.normalize('NFD').toLowerCase().replace(/[^a-z\d]/g, '')))]).filter(Boolean)
  assert.equal(new Set(all).size, all.length)
})
test('what does not fit is explained, and nothing changes', () => {
  const at = after('lfo("a", { moves: ["flow"] })')
  for (const [line, why] of [
    ['lfo("a", { rate: 2, depth: 900 })', /depthA takes 0 to 100%\. Nothing changed\.$/], ['channel("drone", { dry: 20 })', /drone :dry takes -60 to 6 dB\. Nothing changed\.$/], ['channel("drone", { level: 2 })', /There is no :level here\. drone has :dry, :pan/],
    ['lfo("a", { shape: "Plaid" })', /shapeA takes "Sine"/], ['lfo("a", { sync: 3 })', /syncA takes true or false/],
    ['lfo("x")', /There is no LFO x\. There are .*d\./], ['channel("bass", { dry: 2 })', /There is no channel bass\. channel\(\) lists them/],
    ['lfo(":rate", 2)', /Say which LFO first/], ['lfo("a", 2)', /options object/], ['lfo("a", false)', /options object/], ['lfo("a", { speed: 2 })', /There is no :speed here.*:rate/],
    ['lfo("a", ":rate", 2, ":depth")', /:depth needs a value/], ['lfo("a", ":rate", ":over", 4)', /:rate needs a value/], ['lfo("a", { over: 4 })', /Say what should move/],
    ['lfo("a", { rate: 2, over: 900 })', /up to 600/], ['lfo("a", { rate: 2, over: "x" })', /up to 600/], ['lfo("a", { shape: "Saw", over: 3 })', /:shape can’t move gradually\. Leave out :over/], ['channel("drone", { mute: true, over: 3 })', /:mute can’t move gradually/],
    ['lfo("a", { moves: ["rockHeight"] })', /can’t move rockHeight\. Nothing changed/], ['lfo("a", { moves: ["mist", "sky"] })', /can’t move sky/], ['lfo("a", { moves: ["mist", "flwo"] })', /Unknown setting flwo/], ['lfo("a", { moves: 3 })', /3 is none/], ['lfo("a", { moves: [3] })', /3 is none/],
    ['lfo("a", { moves: [["flow", ":amount", 140]] })', /The amount goes from -100 to 100 for flow/], ['lfo("a", { moves: ["mist", ":amount", -40] })', /:amount goes in a list with its setting/],
    ['lfo("a", { moves: [["flow", 40]] })', /After flow come :amount, :min, :max, :curve, and :scale/], ['lfo("a", { moves: [[3, ":amount", 4]] })', /3 is none/],
    ['lfo("a", { moves: [["flow", ":min", 90]] })', /:min goes from 0 to 24 for flow/], ['lfo("a", { moves: [["flow", ":min", 9, ":max", 2]] })', /:min can’t be above :max/], ['lfo("a", { moves: [["flow", ":low", 9]] })', /After flow come/], ['lfo("a", { moves: [["flow", ":min"]] })', /:min goes from/],
    ['lfo("a", { amounts: [["flow", ":amount", 4]] })', /There is no :amounts here/],
    ['mist(40); lfo("a", { rate: 4, moves: ["mist"] }); flow(99)', /flow takes/],
  ]) refuses(line, why, at)
  assert.deepEqual(at.routes, { flow: 1 })
})
test(':over moves the numbers, and says which parts it can’t', () => {
  const { glides, patch, lines } = run('lfo("a", { rate: 4, depth: 40, over: 3 })')
  assert.deepEqual([[...glides], patch], [[['rateA', { to: 4, seconds: 3 }], ['depthA', { to: 40, seconds: 3 }]], {}])
  assert.deepEqual(lines.map(({ text, note }) => [text, note]), [['rateA 4 Hz', 'in 3 s'], ['depthA 40%', 'in 3 s']])
  const mixed = run('lfo("a", { rate: 4, shape: "Saw", moves: ["mist"], over: 3 })')
  assert.deepEqual([mixed.glides.size, mixed.patch], [1, { shapeA: 'Saw', routes: { mist: 1 } }])
  assert.ok(mixed.lines.some(({ text }) => text === ':shape and :moves can’t move gradually, so they change at once'))
  // Parts that are so already are not worth a word.
  assert.ok(!/gradually/.test(says('lfo("a", { rate: 4, shape: "Sine", over: 3 })')))
  // Reading a part on its way gives where it goes, also by its long name.
  assert.equal(run('lfo("a", { rate: 4, over: 3 }); flow(lfo("a", ":rate")); mist(rateA())').patch.mist, 4)
  assert.equal(run('rateA(4, 3); lfo("a", { rate: 2 })').glides.size, 0)
  assert.equal(run('channel("drone", { dry: -30, mute: true, over: 2 })').glides.get('audioMixDroneDry').to, -30)
})
test('the list of connections says everything, and leaves everyone else alone', () => {
  const kept = { min: 5, max: 9, curve: 2, scale: 1.5 }
  const at = {
    ...still, routes: { flow: 1 | 2 | 16, mist: 1, wind: 2, bloom: 16 }, chainLanes: { flow: 2, bloom: 1 },
    routeAmounts: { flow: { 1: -0.4, 2: 0.5, 16: 0.2 }, mist: { 1: 0.3 }, ripple: { 1: 0.7, 2: 0.6 } }, routeRanges: { mist: { 1: kept }, ripple: { 1: kept, 4: kept }, flow: { 2: { ...kept, min: 1 }, 16: kept } },
  }
  assert.equal(says('lfo("a", ":moves")', at), '[["flow", ":amount", -40], ["mist", ":amount", 30, ":min", 5, ":max", 9, ":curve", 2, ":scale", 1.5]]')
  assert.equal(says('lfo("b", ":moves")', at), '[["flow", ":amount", 50, ":min", 1, ":max", 9, ":curve", 2, ":scale", 1.5], "wind"]')
  // A plain name is 100% without a range, whatever was kept for it.
  const next = after('lfo("a", { moves: ["flow", "ripple"] })', at)
  assert.deepEqual(next.routes, { flow: 1 | 2 | 16, wind: 2, bloom: 16, ripple: 1 })
  assert.equal(says('lfo("a", ":moves")', next), '["flow", "ripple"]')
  assert.deepEqual([next.routeAmounts.flow, next.routeAmounts.ripple], [{ 1: 1, 2: 0.5, 16: 0.2 }, { 1: 1, 2: 0.6 }])
  assert.deepEqual([next.routeRanges.flow, next.routeRanges.ripple], [at.routeRanges.flow, { 4: kept }])
  assert.deepEqual(next.chainLanes, at.chainLanes)
  assert.deepEqual(after('lfo("a", { moves: [] })', at).routes, { flow: 2 | 16, wind: 2, bloom: 16 })
  assert.equal(says('lfo("a", { moves: [] })', at), 'LFO A moves nothing')
  // Text, one name, and names twice. The history gets no step for what is so already.
  assert.deepEqual(run('lfo("d", { moves: ["Flow", "flow", "rateA"] })').patch, { routes: { flow: 8, rateA: 8 } })
  assert.deepEqual(run('lfo("c", { moves: "flow" })').patch, { routes: { flow: 4 } })
  for (const id of 'abcd') assert.deepEqual(run(`lfo("${id}", { moves: lfo("${id}", ":moves") })`, at).patch, {})
  assert.deepEqual(run('lfo("a", { moves: [] }); lfo("a", { moves: ["flow", "mist"] })', { ...still, routes: { flow: 1, mist: 1 } }).patch, {})
})
test('a connection has an amount and a range, as the app’s own edit makes them', () => {
  const at = after('lfo("a", { depth: 50, moves: ["flow", "mist"] })')
  const { chainLanes: _, routes, ...edited } = m.editMapping(at, { key: 'mist', bit: 1, amount: -0.4 })
  assert.deepEqual(run('lfo("a", { moves: ["flow", ["mist", ":amount", -40]] })', at).patch, { routeAmounts: edited.routeAmounts })
  const all = '["flow", ["mist", ":amount", -40], ["wind", ":amount", 60, ":min", -2, ":max", 2, ":curve", 1, ":scale", 1]]'
  assert.equal(says('lfo("a", ":moves")', after(`lfo("a", { moves: ${all} })`, at)), all)
  assert.equal(says(`lfo("a", { moves: ${all} })`, at), 'LFO A moves flow, mist (-40%), wind (60%, -2 to 2)')
  // A range begins as it does in the app: from end to end, with the scale that fits the depth.
  const ranged = after('lfo("a", { moves: [["flow", ":min", 2]] })', at)
  assert.deepEqual(ranged.routeRanges, { flow: { 1: { min: 2, max: 24, curve: 1, scale: 2 } } })
  assert.equal(says('lfo("a", ":moves")', ranged), '[["flow", ":amount", 100, ":min", 2, ":max", 24, ":curve", 1, ":scale", 2]]')
  // It says everything, so what is left out does not stay from before.
  assert.deepEqual(after('lfo("a", { moves: [["flow", ":max", 12]] })', ranged).routeRanges, { flow: { 1: { min: 0, max: 12, curve: 1, scale: 2 } } })
  assert.deepEqual(after('lfo("a", { moves: [["flow", ":amount", 30]] })', ranged).routeRanges, {})
  assert.deepEqual(after('lfo("a", { moves: ["flow", "mist"].map(x => [x, ":amount", 25]) })', at).routeAmounts, { flow: { 1: 0.25 }, mist: { 1: 0.25 } })
})
test('what rests on a rock slide connects like the rest, and the answer says that it rests', () => {
  const rock = after('slideRun(3)')
  const { lines, patch } = run('lfo("a", { moves: ["lip", "mist"] })', rock)
  assert.deepEqual([patch, lines.map(({ text, note }) => [text, note])], [{ routes: { lip: 1, mist: 1 } }, [['LFO A moves lip, mist', 'lip rests while the water runs down rock']]])
  assert.equal(run('lfo("a", { moves: ["lip", "reach"] })', rock).lines[0].note, 'lip and reach rest while the water runs down rock')
  assert.equal(run('lfo("a", { moves: ["lip"] })').lines[0].note, undefined)
  assert.deepEqual(after('lfo("a", { moves: ["lip"] }); slideRun(3); lfo("b", lfo("a"))').routes, { lip: 3 })
  // Also when the source gives it away before the copy arrives.
  const swap = 'const prevA = lfo("a"), prevB = lfo("b"); lfo("a", prevB); lfo("b", prevA)'
  assert.deepEqual(after(swap, { ...rock, routes: { lip: 1, mist: 2 } }).routes, { mist: 1, lip: 2 })
})

test('connect() adds to what is there, and changes only what it says', () => {
  const range = { min: 2, max: 9, curve: 2, scale: 1.5 }
  const at = { ...still, depthA: 50, routes: { flow: 1 | 2, mist: 1, wind: 16 }, routeAmounts: { flow: { 1: 0.3 }, rain: { 1: 0.7, 2: 0.6 } }, routeRanges: { flow: { 1: range, 2: range }, rain: { 1: range } } }
  assert.deepEqual(run('connect("a", "flow")', at).patch, {})
  assert.equal(says('connect("a", "flow")', at), 'LFO A moves flow (30%, 2 to 9), mist')
  // What an old connection left behind is not part of a new one.
  const rain = after('connect("a", "rain")', at)
  assert.deepEqual([rain.routes, rain.routeAmounts.rain, rain.routeRanges], [{ ...at.routes, rain: 1 }, { 1: 1, 2: 0.6 }, { flow: at.routeRanges.flow }])
  const less = after('connect("a", "flow", -40)', at)
  assert.deepEqual([less.routes, less.routeAmounts.flow, less.routeRanges], [at.routes, { 1: -0.4 }, at.routeRanges])
  assert.deepEqual(after('connect("a", "flow", ":min", 3)', at).routeRanges.flow, { 1: { ...range, min: 3 }, 2: range })
  assert.deepEqual(after('connect("a", ["mist", "ripple"], 40, ":max", 8)', at).routeRanges, { ...at.routeRanges, mist: { 1: { min: 0, max: 8, curve: 1, scale: 2 } }, ripple: { 1: { min: 0, max: 8, curve: 1, scale: 2 } } })
  assert.equal(says('connect("a", ["mist", "ripple"], 40)', at), 'LFO A moves flow (30%, 2 to 9), mist (40%), ripple (40%)')
  // Both ways of saying it make the same connection.
  assert.deepEqual(run('connect("c", ["flow", "mist"]); connect("c", "mist", -40, ":min", 1)').patch, run('lfo("c", { moves: ["flow", ["mist", ":amount", -40, ":min", 1]] })').patch)
  assert.deepEqual(run('connect("d", ["mist"])').patch, { routes: { mist: 8 } })
})
test('copying sidechain connections keeps narrow source ranges', () => {
  const line = 'connect("sidechain", "flow", 100, ":min", 2, ":max", 20, ":curve", 1, ":scale", 1, ":source-min", 40, ":source-max", 40.03)'
  const at = after(line)
  assert.deepEqual(texts('connect("sidechain")', at), [line])
  assert.equal(after('connect("sidechain", "flow", ":source-min", 39)', at).routeRanges.flow[16].sourceMin, 39)
  refuses('connect("sidechain", "flow", ":source-max", 40)', /:source-min must be below/, at)
  refuses('connect("a", "flow", ":source-min", 40)', /After the setting/, at)
})

test('the sidechain connects the same way, and keeps what it listens to', () => {
  const at = { ...still, routes: { flow: 16, mist: 1 }, chainLanes: { flow: 2, rain: 3 }, routeAmounts: { rain: { 16: -0.2 } }, chainDepth: 40, sceneDepth: 25 }
  const next = after('connect("sidechain", "rain", 60)', at)
  assert.deepEqual([next.routes, next.routeAmounts.rain, next.chainLanes], [{ flow: 16, mist: 1, rain: 16 }, { 16: 0.6 }, at.chainLanes])
  assert.equal(says('connect("sidechain", "rain", 60)', at), 'The sidechain moves flow, rain (60%)')
  assert.deepEqual(after('connect("sidechain", "rain")', at).routeAmounts.rain, { 16: 1 })
  // The scale of a new range fits the depth of what it listens to.
  const scale = (lane) => after('connect("sidechain", "mist", 50, ":min", 1)', { ...at, chainLanes: lane ? { mist: lane } : {} }).routeRanges.mist[16].scale
  assert.deepEqual([scale(0), scale(2), scale(4)], [2.5, 2.5, 4])
  // The app keeps the lane, amount and range of a socket that is switched off. So does this.
  const { patch } = run('disconnect("sidechain", "flow")', at)
  assert.deepEqual(patch, { routes: { mist: 1 } })
  assert.deepEqual(after('disconnect("sidechain", "flow"); connect("sidechain", "flow")', at).chainLanes, at.chainLanes)
  refuses('connect("sidechain", "sky")', /The sidechain can’t move sky\. Nothing changed\.$/)
  // An LFO never touches it.
  assert.equal(after('lfo("a", { moves: [] }); disconnect("a", "flow")', at).routes.flow, 16)
})
test('one line can edit and disconnect without writing into the original scene', () => {
  const at = Object.freeze({ ...still, flow: 8, routes: Object.freeze({ mist: 1 }) })
  const line = 'flow(3); connect("a", "wind"); disconnect("a")'
  const answer = run(line, at)
  assert.deepEqual(answer.patch, { flow: 3, routes: {} })
  assert.ok(answer.lines.some(({ text }) => text === 'LFO A no longer moves mist, wind'))
  refuses(line + '; flow(99)', /flow takes/, at)
  assert.deepEqual([at.flow, at.routes], [8, { mist: 1 }])
})

test('disconnect() takes away what is there, and says what was not', () => {
  const at = { ...still, routes: { flow: 1 | 16, mist: 1 } }
  assert.deepEqual(run('disconnect("a", "flow")', at).patch, { routes: { flow: 16, mist: 1 } })
  assert.equal(says('disconnect("a", "flow")', at), 'LFO A moves mist')
  assert.equal(says('disconnect("a", ["flow", "mist"])', at), 'LFO A moves nothing')
  const none = run('disconnect("b", ["flow", "mist"])', at)
  assert.deepEqual([none.patch, none.lines], [{}, [{ text: 'LFO B wasn’t connected to flow and mist' }]])
  assert.deepEqual(texts('disconnect("a", ["flow", "rain"])', at), ['LFO A moves mist', 'LFO A wasn’t connected to rain'])
  // Without a setting, everything goes, and the answer says what that was.
  const all = { ...at, routes: { flow: 1 | 2 | 16, mist: 1, rain: 16 }, routeAmounts: { mist: { 1: -0.4 } }, chainLanes: { rain: 3 } }
  const { patch, lines } = run('disconnect("a")', all)
  assert.deepEqual([patch, lines], [{ routes: { flow: 2 | 16, rain: 16 } }, [{ text: 'LFO A no longer moves flow, mist (-40%)' }]])
  assert.deepEqual([run('disconnect("sidechain")', all).patch, says('disconnect("sidechain")', all)], [{ routes: { flow: 1 | 2, mist: 1 } }, 'The sidechain no longer moves flow, rain'])
  assert.deepEqual(run('disconnect("c")', all).lines, [{ text: 'LFO C wasn’t connected to anything' }])
  assert.deepEqual(run('for (const id of ["a","b","c","d","sidechain"]) disconnect(id)', all).patch, { routes: {} })
  assert.deepEqual(texts('disconnect("a"); connect("a", "wind")', all), ['LFO A moves wind'])
  assert.deepEqual(run('disconnect("a", [])', all).patch, {})
  // From every source, in one line.
  assert.deepEqual(run('for (const id of ["a","b","c","d","sidechain"]) disconnect(id,"flow")', at).patch, { routes: { mist: 1 } })
})
test('connect() lists the connections, and each can be edited or made again', () => {
  const at = after('connect("a", "flow", -40, ":min", 2, ":max", 9, ":curve", 1, ":scale", 2); connect("c", "mist"); connect("sidechain", ["flow", "rain"], 60)')
  const { lines } = run('connect()', at)
  assert.deepEqual(lines.map(({ text }) => text), ['connect("a", "flow", -40, ":min", 2, ":max", 9, ":curve", 1, ":scale", 2)', 'connect("c", "mist", 100)', 'connect("sidechain", "flow", 60)', 'connect("sidechain", "rain", 60)'])
  for (const { fill, note } of lines) {
    assert.ok(note)
    assert.deepEqual(run(fill, at).patch, {})
  }
  assert.deepEqual(texts('connect("sidechain")', at), lines.slice(2).map(({ text }) => text))
  const replay = ['for (const id of ["a", "c", "sidechain"]) disconnect(id)', ...lines.map(({ fill }) => fill)].join('; ')
  assert.deepEqual(m.applyPatch(at, run(replay, at).patch).routes, at.routes)
  assert.equal(says('connect()'), 'Nothing is connected')
  assert.equal(says('connect("b")', at), 'LFO B moves nothing')
  assert.deepEqual(run(run('connect()').lines[0].fill).patch, { routes: { mist: 1 }, routeAmounts: { mist: { 1: -0.4 } } })
})
test('a wrong connection says what to type, and takes the whole line back', () => {
  for (const [line, why] of [
    ['connect("e", "flow")', /There is no source e\. There are .*sidechain\./], ['connect("flow", "a")', /There is no source flow/], ['connect(3)', /There is no source 3/], ['connect("lfo-a", "flow")', /no source/],
    ['connect("a", "flow", 140)', /The amount goes from -100 to 100 for flow/], ['connect("a", "flow", "mist")', /an amount and a range/], ['connect("a", "flow", 40, 30)', /an amount and a range/], ['connect("a", "flow", ":amount", 40)', /an amount and a range/],
    ['connect("a", "flow", 40, ":min", 90)', /:min goes from 0 to 24/], ['connect("a", "flow", 40, ":min")', /:min goes from/], ['connect("a", "flow", 40, ":over", 3)', /can’t move gradually\. Leave out :over/], ['connect("a", ["flow", "rockHeight"])', /LFO A can’t move rockHeight/], ['connect("a", "flwo")', /Unknown setting flwo/],
    ['disconnect()', /Say which source first.*disconnect/], ['disconnect("a", "flow", "mist")', /in a list/], ['mist(4); connect("a", "flow"); disconnect("z", "flow")', /no source z/],
    ['connect("a", "flow"); channel("drone", { dry: 80 })', /dry takes/],
  ]) refuses(line, why)
  const { glides, patch } = run('rateA(4, 3); connect("a", "flow"); mist(9)')
  assert.deepEqual([glides.size, patch], [1, { routes: { flow: 1 }, mist: 9 }])
  // Connections made before a scene is loaded are gone with the old scene.
  assert.equal(run('connect("a", "wind"); scene("lamp street"); connect("b", "flow")').patch.routes.wind, m.preset(run('scene("lamp street")').visit).routes.wind)
})
test('a typed routing helper can be reused and a failed batch preserves its state', () => {
  const script = new m.SceneScript()
  const say = source => script.run(source, still)
  const setup = `
    function makeSend(name: string, amount: number) {
      return (target: string) => {
        amount += 10
        connect(name, target, amount)
      }
    }
    const sendFromA = makeSend("a", 20)
  `
  assert.equal(say(setup).errorOffset, undefined)
  assert.deepEqual(say('sendFromA("mist")').patch.routeAmounts, { mist: { 1: 0.3 } })
  const failed = say('sendFromA("flow"); channel("drone", { dry: 42 })')
  assert.ok(failed.lines[0].wrong)
  assert.deepEqual(failed.patch, {})
  assert.deepEqual(say('sendFromA("flow")').patch.routeAmounts, { flow: { 1: 0.4 } })
})
/** Everything that makes one LFO of a scene, without its letter. */
const oscillator = (s, id) => {
  const bit = 1 << 'ABCD'.indexOf(id)
  const parts = ['rate', 'depth', 'phase', 'division', 'shape', 'sync', 'envelope', 'attack', 'decay', 'sustain', 'hold', 'release', 'loop'].map((part) => s[part + id])
  const wires = Object.keys(s.routes).filter((key) => s.routes[key] & bit).sort()
    .map((key) => [key, s.routeAmounts[key]?.[bit] ?? 1, s.routeRanges[key]?.[bit] ?? null])
  return JSON.stringify([parts, wires.map(([key, amount, range]) => [key, amount, range && [range.min, range.max, range.scale, range.curve]])])
}

// Every scene and tour stop takes over a minute, so that is for SCRIPT_ALL=1,
// after changes to connections or scenes. Otherwise one in twelve.
const everything = !!process.env.SCRIPT_ALL
test('a copy is the same LFO, with its waveform and its connections', () => {
  const script = new m.SceneScript()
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
    const ways = [`lfo("${b}", lfo("${a}"))`]
    if (!(seen.size % (everything ? 20 : 5))) {
      const fill = script.run(`lfo("${a}")`, s).lines[0].fill
      ways.push(fill.replace(`"${a}"`, `"${b}"`))
    }
    for (const line of ways) {
      const { patch, lines } = script.run(line, s)
      assert.ok(!lines[0]?.wrong, `${line}: ${lines[0]?.text}`)
      const next = m.applyPatch(s, patch)
      assert.equal(oscillator(next, to), oscillator(s, from), line)
      for (const id of 'ABCD') if (id !== to) assert.equal(oscillator(next, id), oscillator(s, id), `${line} leaves ${id}`)
      // Set back as they read, nothing changes.
      const same = script.run('for (const id of ["a","b","c","d"]) lfo(id, { moves: lfo(id, ":moves") })', next)
      assert.ok(!same.lines[0]?.wrong, same.lines[0]?.text)
      assert.deepEqual(same.patch, {})
      // It can be saved, and is in a link.
      m.readTourPatch(JSON.parse(JSON.stringify({ $mix: 1, routes: next.routes, routeAmounts: next.routeAmounts, routeRanges: next.routeRanges })))
    }
    if (ways.length > 1) {
      const swapped = after(`const prevA = lfo("${a}"), prevB = lfo("${b}"); lfo("${a}", prevB); lfo("${b}", prevA)`, s)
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
  const next = after('lfo("b", lfo("a"))', at)
  assert.equal(oscillator(next, 'B'), oscillator(at, 'A'))
  assert.equal(oscillator(next, 'A'), oscillator(at, 'A'))
  assert.equal(oscillator(after('lfo("b", lfo("a"), ":phase", 180)', at), 'B'), oscillator({ ...at, phaseA: 180 }, 'A'))
  // Only what became different is named. The two begin with another depth, phase and division.
  assert.deepEqual(texts('lfo("b", lfo("a"))', at), ['LFO B moves flow (7%), mist', 'rateB 3 Hz', 'depthB 12%', 'phaseB 0°', 'divisionB 4', 'shapeB Hold', 'envelopeB on'])
  const glide = run('lfo("b", lfo("a"), ":over", 4)', at)
  assert.deepEqual([glide.glides.get('rateB'), glide.patch.shapeB], [{ to: 3, seconds: 4 }, 'Hold'])
})
test('a copy of a channel is the same strip', () => {
  const at = { ...still, audioMixDroneDry: -12, audioMixDronePan: 30, audioMixDroneMute: 1, audioToneDroneHz: 700, audioToneDroneBypass: 1, audioToneDroneModel: 3, audioMixDroneMid: 4 }
  const next = after('channel("bells", channel("drone"))', at)
  for (const key of Object.keys(at).filter((name) => /^audio(Mix|Tone)Drone(Dry|Pan|Tape|Mute|Solo)|^audioToneDrone/.test(name))) assert.equal(next[key.replace('Drone', 'Bells')], at[key], key)
  // The Equalizer and the source are not on the strip.
  assert.deepEqual([next.audioPad, next.audioMixBellsMid], [at.audioPad, still.audioMixBellsMid])
  assert.deepEqual(after('channel("return-b", channel("return-a"))', { ...at, audioTapeALevel: -30 }).audioTapeBLevel, -30)
  refuses('channel("return-a", channel("drone"))', /There is no :dry here\. return-a has :level/)
  // Equal ones still get an answer, whatever the number of settings.
  const same = Object.keys(still).filter(key => /^(rate|depth|phase|attack)[A-D]$/.test(key)).map(key => `${key}(${still[key]})`).join('; ')
  for (const line of ['channel("bells", channel("drone"))', 'channel("bells", channel("drone"), { over: 3 })', 'lfo("a", lfo("a"))', same]) {
    assert.deepEqual(m.applyPatch(next, run(line, next).patch), next, line)
    assert.ok(says(line, next), line)
  }
})
test('a line can load a scene, change it both ways and read it back', () => {
  const scene = m.presets.findIndex((_, i) => Object.values(m.preset(i).routes).some((mask) => mask & 1))
  const { name } = m.presets[scene]
  const line = `rateA(9); lfo("a", { moves: ["wind"] }); scene(${JSON.stringify(name)}); rateA(3); lfo("a", { rate: rateA() + 1 }); lfo("a", { moves: ["rateB"].concat(lfo("a", ":moves")) })`
  const { visit, patch, lines } = run(line)
  assert.equal(visit, scene, lines[0].text)
  const loaded = m.preset(scene), next = m.applyPatch(loaded, patch)
  assert.equal(next.rateA, 4)
  assert.deepEqual(next.routes, { ...loaded.routes, rateB: (loaded.routes.rateB ?? 0) | 1 })
  assert.equal(lines.filter(({ text }) => text.startsWith('LFO A moves')).length, 1)
  // Only the scene's own connections count, not the ones made before it came.
  assert.ok(!('wind' in patch.routes) || 'wind' in loaded.routes)
  // A liquid that brings other settings, in the middle.
  const mixed = 'lfo("a", { moves: ["flow"] }); liquid("Honey"); viscosity(2 * viscosity()); lfo("a", { rate: 2 })'
  const honey = after(mixed)
  assert.deepEqual([honey.routes, honey.rateA, honey.viscosity], [{ flow: 1 }, 2, 2 * m.applyPatch(still, { liquid: 'Honey' }).viscosity])
  assert.match(says('undo(); lfo("a", { moves: ["flow"] })', still), /history/i)
})
test('the history takes connections back, and says so', () => {
  const at = m.preset(0)
  const history = new m.EditHistory(0, at)
  const next = m.applyPatch(at, run('lfo("a", { moves: ["flow", ["mist", ":amount", 40, ":min", 9]] })', at).patch)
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
  const [one, first, row] = says('connect("a", "flow", 40)', still)
  assert.equal(first, 'Flow rate: Not connected → LFO A 40%')
  assert.deepEqual(row, { was: 'Not connected', now: 'LFO A 40%', rewired: false })
  assert.equal(says('connect("sidechain", "flow")', one)[1], 'Flow rate: LFO A → LFO A, Sidechain')
  assert.equal(says('connect("a", "flow", 60)', one)[1], 'Flow rate: automation changed')
  assert.equal(says('disconnect("a", "flow")', one)[1], 'Flow rate: LFO A → Not connected')
  assert.equal(says('flow(18)', one)[1].endsWith('→ 18 m³/s'), true)
  const before = history.state(0, at), again = history.state(step.id, at)
  assert.deepEqual([before.routes, again.routes, again.routeAmounts, again.routeRanges], [at.routes, next.routes, next.routeAmounts, next.routeRanges])
  // And a scene saved with them opens with them.
  const opened = { ...m.preset(0), ...m.readTourPatch(JSON.parse(JSON.stringify(m.presetPatch(0, next)))) }
  assert.deepEqual([opened.routes, opened.routeAmounts], [next.routes, next.routeAmounts])
})
test('prompt completions include sources, mixer choices and current LFO values', () => {
  const script = new m.SceneScript()
  const match = source => script.complete(source, source.length, still).options
  const names = source => match(source).map(item => item.text)
  for (const command of ['connect', 'disconnect']) {
    assert.deepEqual(names(`${command}("`), ['a', 'b', 'c', 'd', 'sidechain'])
    assert.deepEqual(names(`${command}("si`), ['sidechain'])
  }
  assert.deepEqual(names('lfo("'), ['a', 'b', 'c', 'd'])
  assert.deepEqual(names('lfo("a", ":').slice(0, 5), [':rate', ':depth', ':phase', ':division', ':shape'])
  assert.equal(match('lfo("a", ":rat')[0].note, `${still.rateA} Hz`)
  assert.ok(['Sine', 'Saw', 'Hold'].every(shape => names('lfo("a", ":shape", "').includes(shape)))
  assert.deepEqual(names('channel("drone", ":model", "'), ['Clean', 'Passive', 'Class A', 'Discrete', 'Program', 'Broadcast', 'Cinema', 'Air Coil'])
  assert.deepEqual(names('channel("dro'), ['drone'])
  assert.equal(names('channel("').length, m.mixerBuses.length + 3)
  assert.ok(names('connect("a", "flo').includes('flow'))
})

test('repeated reads, routing and copies stop at the work limit and leave the REPL usable', () => {
  const script = new m.SceneScript()
  for (const code of [
    'lfo("a")', 'connect()', 'connect("a", ["flow", "mist"]); disconnect("a", "flow")',
    'channel()', 'lfo("b", lfo("a"))', 'lfo("a", { moves: ["flow", "mist"] })',
  ]) {
    const source = `flow(8); while (true) { ${code} }`
    const answer = script.run(source, still)
    assert.match(answer.lines[0].text, /Work limit/, source)
    assert.deepEqual(answer.patch, {})
    assert.equal(script.run('2 + 2', still).lines[0].text, '4')
  }
})

test('read, change and reuse a part of an LFO without a callback', () => {
  const at = after('lfo("a", { rate: 2, depth: 40 })')
  const next = after('lfo("a", { depth: lfo("a", ":depth") + 10 }); channel("drone", { mute: true })', at)
  assert.equal(next.audioMixDroneMute, 1)
  assert.equal(next.depthA, 50)
  const both = after('for (const id of ["a", "b"]) lfo(id, { rate: lfo(id, ":rate") + 0.5 })', at)
  assert.equal(both.rateA, 2.5)
  assert.equal(both.rateB, at.rateB + 0.5)
  assert.deepEqual(after('lfo("a", { moves: ["flow"] })').routes, { flow: 1 })
  assert.equal(after('lfo("b", lfo("a"))', at).depthB, 40)
  refuses('lfo("a", { depth: 900 })', /depthA takes 0 to 100/)
  refuses('lfo("e", { depth: 9 })', /no LFO e/)
})
