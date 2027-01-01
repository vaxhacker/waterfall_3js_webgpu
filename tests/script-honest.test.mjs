import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { SceneScript } from './packages/waterfall-core/src/ui/scene-script'
      export { allFields, fieldNamed, hasTwoStops, isToggle, accepts, valueWords, settingCall } from './packages/waterfall-core/src/ui/script-names'
      export { idleIn } from './packages/waterfall-core/src/ui/why-idle'
      export { isSwitch } from './packages/waterfall-core/src/ui/catalog'
      export { controls, defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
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
const run = (line, at = still, session = new m.SceneScript()) => session.run(line, at)
const notes = (line, at) => {
  const answer = run(line, at)
  assert.equal(answer.errorOffset, undefined, `${line} → ${answer.lines[0].text}`)
  return answer.lines.map(({ text, note }) => note ? `${text} | ${note}` : text)
}
const last = (line, at, session) => run(line, at, session).lines.at(-1)?.text

test('a change that does nothing yet says why, in the words of its window', () => {
  const synced = { ...still, syncA: true, rateA: 1 }
  const why = 'No effect yet. Switch off Sync to edit the free rate.'
  assert.deepEqual(notes('rateA(2)', synced), [`rateA 2 Hz | ${why}`])
  assert.deepEqual(notes("lfo('a', { rate: 2 })", synced), [`rateA 2 Hz | ${why}`])
  assert.deepEqual(notes('set({ rateA: 2 })', synced), [`rateA 2 Hz | ${why}`])
  // The inactive setting still records the edit.
  assert.deepEqual(run('rateA(2)', synced).patch, { rateA: 2 })
  assert.deepEqual(notes('rateA(2)', { ...synced, syncA: false }), ['rateA 2 Hz'])
  assert.match(notes('riverRiffles(1)')[0], /\| No effect yet\. Turn on Upstream river to set /)
  for (const [line, reason] of [
    ['foamLife(2)', /Foam is at 0%/], ['palmLean(.3)', /Plant palms first/], ['xmasGlow(1.2)', /Raise Lights first/],
    ['sputterHz(5)', /Sputter 0%/], ['poppyFringe(.4)', /Choose Scarlet fringe/], ['mossHang(.4)', /Pick a moss/], ['audioPanFordTime(1)', /Echo /],
  ]) {
    const at = { ...still, foam: 0, palms: 0, xmasLights: 0, sputter: 0, poppyKind: 'Lilac', poppyShare: 0, mossCover: 0, lichen: 0, audioPanFordTail: 0 }
    assert.ok(m.fieldNamed(line.split('(')[0]), line)
    assert.match(notes(line, at)[0], reason, line)
  }
})

test('the scene after the whole line decides', () => {
  const synced = { ...still, syncA: true, moonLight: 0, moon: 1 }
  for (const line of ["lfo('a', { sync: false, rate: 2 })", "lfo('a', { rate: 2, sync: false })", 'rateA(2); syncA(false)', 'syncA(0); rateA(2)'])
    assert.ok(!notes(line, synced).some((text) => text.includes('No effect')), line)
  assert.match(notes('syncA(true); rateA(2)', { ...synced, syncA: false }).at(-1), /No effect yet/)
  // What a gradual change gets to counts, and both notes fit on one line.
  assert.deepEqual(notes('moonLight(2, 4); moonGlint(1)', synced).filter((text) => text.includes('No effect')), [])
  assert.match(notes('rateA(2, 4)', synced)[0], /^rateA 2 Hz \| in 4 s\. No effect yet\. Switch off Sync/)
})

test('what an LFO moves counts as raised, and reading says nothing', () => {
  const at = { ...still, sputter: 0 }
  assert.match(notes('sputterHz(5)', at)[0], /Sputter 0%/)
  assert.deepEqual(notes('sputterHz(5)', { ...at, routes: { sputter: 1 } }).map((text) => text.includes('No effect')), [false])
  assert.deepEqual(notes('sputterHz()', at).map((text) => text.includes('|')), [false])
})

test('every setting can explain its state across scenes and long edits have a short summary', () => {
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
  // The report stays short even when a batch edits dozens of settings.
  const { controls } = m, keys = all.filter((key) => controls[key] && !m.isToggle(key)).slice(0, 60)
  const line = keys.map((key) => `set("${key}", ${controls[key][1]})`).join('; ')
  const { lines } = run(line)
  assert.equal(lines.at(-1).text.replace(/\d+/, 'n'), 'and n more')
  assert.ok(lines.length <= 13)
})

test('a global cannot replace a setting, even in a submission that already made edits', () => {
  const session = new m.SceneScript()
  for (const code of ['flow = 4', 'const flow = 3', 'function flow() { return 9 }', 'let flow = () => 12']) {
    const answer = run(`let unsaved = 1; mist(10); ${code}`, still, session)
    assert.equal(answer.lines[0].wrong, true, code)
    assert.match(answer.lines[0].text, /flow/)
    assert.deepEqual(answer.patch, {})
    assert.equal(run('unsaved', still, session).lines[0].wrong, true)
    assert.deepEqual(run('flow(18)', still, session).patch, { flow: 18 })
  }
})

test('local names can shadow a setting without replacing its control', () => {
  for (const code of [
    'function plus(flow: number) { flow += 1; return flow } plus(2)',
    '(() => { let flow = 1; flow = 3; return flow })()',
    '((flow: number) => () => flow)(3)()',
  ]) {
    const session = new m.SceneScript()
    const answer = run(code, still, session)
    assert.deepEqual(answer.patch, {})
    assert.equal(answer.lines[0].text, '3', code)
    assert.deepEqual(run('flow(5)', still, session).patch, { flow: 5 })
  }
})

test('typed settings use the current scene and a bad value cancels all staged edits', () => {
  const session = new m.SceneScript()
  run('const increment = (by: number) => flow(flow() + by)', still, session)
  assert.deepEqual(run('increment(1)', { ...still, flow: 6 }, session).patch, { flow: 7 })
  for (const code of ['increment("2")', 'increment(25)', 'set({ rain: 20, flow: -1 })', 'flow(false)']) {
    const answer = run(`mist(30); flow(5, 4); ${code}`, still, session)
    assert.equal(answer.lines[0].wrong, true, code)
    assert.deepEqual(answer.patch, {})
    assert.equal(answer.glides.size, 0)
  }
  assert.deepEqual(run('increment(2)', { ...still, flow: 11 }, session).patch, { flow: 13 })
})

test('every switch takes booleans and 1 or 0, and reads as a boolean', () => {
  const toggles = m.allFields().filter(m.isToggle)
  assert.ok(toggles.length > 100)
  const session = new m.SceneScript(), kept = (key, on) => m.isSwitch(key) ? !!on : on
  for (let i = 0; i < toggles.length; i += 10) {
    const keys = toggles.slice(i, i + 10)
    const all = (on) => ({ ...still, ...Object.fromEntries(keys.map((key) => [key, kept(key, on)])) })
    for (const [value, on] of [['true', 1], ['1', 1], ['false', 0], ['0', 0]]) {
      const { lines, patch } = run(keys.map(key => `set("${key}", ${value})`).join('; '), all(1 - on), session)
      for (const key of keys) {
        assert.equal(patch[key], kept(key, on), `${key} ${value}: ${lines[0].text}`)
        assert.ok(lines.some(({ text }) => text === `${key} ${on ? 'on' : 'off'}`), key)
      }
    }
    for (const on of [0, 1]) {
      const reads = keys.map(key => `get("${key}")`).join(', ')
      assert.deepEqual(JSON.parse(last(`[${reads}]`, all(on), session)), keys.map(() => !!on))
    }
    for (const key of keys) for (const value of ['2', '0.5', '"yes"', '-1']) {
      const refused = run(`set("${key}", ${value})`, still, session)
      assert.equal(refused.lines[0].wrong, true, key)
      assert.ok(refused.lines[0].text.includes(`${key} takes true or false`), refused.lines[0].text)
      assert.deepEqual(refused.patch, {})
    }
  }
  assert.equal(session.hint('audioTapeAMute(', still), 'off now, takes true or false')
  assert.deepEqual(run('describe("audioTapeAMute")').lines.map(({ text, fill }) => [text, fill]),
    [['audioTapeAMute', 'audioTapeAMute(false)'], ['Takes true or false', undefined]])
  assert.equal(run('lfo("a", { sync: 1 })', { ...still, syncA: false }).patch.syncA, true)
})

test('a named dropdown or step pattern still reads as a usable number at the prompt', () => {
  const session = new m.SceneScript()
  for (const [key, value] of [['vrMillForm', 0], ['audioSongType', 6], ['audioBreakKit', 2], ['audioFxMasterFlightPattern', 3]]) {
    const [, low, high] = m.controls[key]
    assert.equal(m.valueWords(key, value), String(value))
    assert.equal(m.accepts(key), `${low} to ${high}`)
    assert.equal(m.settingCall(key, value), `${key}(${value})`)
    assert.equal(session.hint(`${key}(`, { ...still, [key]: value }), `${value} now, takes ${low} to ${high}`)
  }
})

/** What a slider with two stops says when it is on, or off. */
const onOff = /\b(mute|solo|expansion|bypass|enabled|adaptive|freeze|infinite|hold|loop|ping-pong|input cut|natural banks|spillway wall|stereo link|mid\/side|link trim|soft clip|lift tape|reverse phase|throw|beat sync|reverse|directed mistfall|stereo trails|spectral|firm knee|studio response)\b/i
test('a new slider with two stops has to say whether it is a switch', () => {
  const two = m.allFields().filter(m.hasTwoStops)
  assert.deepEqual(two.filter((key) => m.isToggle(key) !== onOff.test(m.controls[key][0])), [],
    'Is it on or off, or does it choose between two things? Give two named choices an indexed editor in number-editors.ts')
  for (const key of ['audioReturnEchoPingPong', 'audioInfinityLoop', 'audioFxFallsEqAFirm', 'audioFxFallsEqSideAFirm', 'audioFieldRigResponse']) {
    assert.equal(m.accepts(key), 'true or false')
    assert.equal(last(`${key}(true)`), `${key} on`)
    assert.equal(last(`${key}(false)`), `${key} off`)
  }
  for (const key of two.filter((each) => !m.isToggle(each))) {
    assert.equal(m.accepts(key), '0 to 1', key)
    for (const value of [0, 1]) {
      assert.equal(last(`${key}(${value})`), `${key} ${value}`)
      assert.equal(last(`[get("${key}")]`, { ...still, [key]: value }), `[${value}]`)
    }
  }
})

test('a switch reads as a boolean even when its mixer field is numeric', () => {
  const session = new m.SceneScript()
  run('function flip() { audioTapeAMute(!audioTapeAMute()) }', still, session)
  const [off, on] = [0, 1].map(audioTapeAMute => ({ ...still, audioTapeAMute }))
  assert.deepEqual([run('flip()', on, session).patch, run('flip()', off, session).patch], [{ audioTapeAMute: 0 }, { audioTapeAMute: 1 }])
  assert.equal(last('audioTapeAMute() === false', off), 'true')
  assert.equal(last('audioTapeAMute() === 0', off), 'false')
  assert.equal(last('audioTapeAMute() ? 20 : 0', on), '20')
  assert.equal(last('rain() === false', { ...still, rain: 0 }), 'false')
})
