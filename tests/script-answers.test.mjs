import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { SceneScript } from './packages/waterfall-core/src/ui/scene-script'
      export { reading, settingCall } from './packages/waterfall-core/src/ui/script-names'
      export { things, wordingOf } from './packages/waterfall-core/src/ui/script-things'
      export { colorOf } from './packages/waterfall-core/src/sim/scene-colors'
      export { colorTargets } from './packages/waterfall-core/src/sim/color'
      export { stops, zones } from './packages/waterfall-core/src/sim/zones'
      export { defaults, presets } from './packages/waterfall-core/src/sim/settings'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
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
const shown = (line, at, session) => run(line, at, session).lines.map((line) => line.shown)
const setting = (field) => ({ kind: 'setting', field })

test('reading a setting shows its control and keeps the reading with its unit', () => {
  for (const [line, field] of [
    ['flow()', 'flow'], ['get("flow")', 'flow'], ['rockHeight()', 'rockHeight'],
    ['get("rock-height")', 'rockHeight'], ['sky()', 'sky'], ['rateA()', 'rateA'],
  ]) {
    const { lines } = run(line)
    assert.deepEqual(lines, [{ text: m.reading(field, still[field]), shown: setting(field) }], line)
  }
  assert.equal(run('flow()', { ...still, flow: 18 }).lines[0].text, 'flow 18 m³/s')
})

test('calculations, writes, help and diagnostic messages stay text', () => {
  for (const line of [
    'flow(18)', 'flow(18, 3)', '2 * flow()', 'flow() + 0', '[1, 2]', 'flow', '"flow"', 'sky("Night")',
    'help()', 'describe("flow")', 'lfo()', 'channel()', 'connect()', 'lfo("a", ":rate")', 'foo()',
    'flow("x")', 'events()', '["flow", 18]', '["flow", 18, "mist"]', '[flow(), mist()]', 'null',
  ]) assert.ok(shown(line).every(about => !about), line)
  assert.deepEqual(run('lfo("a", ":moves")', { ...still, routes: { flow: 1, mist: 1 } }).lines,
    [{ text: '["flow", "mist"]' }])
  assert.deepEqual(run('((flow) => flow())(() => 3)').lines, [{ text: '3' }])
})

test('the text beside an LFO or mixer strip can set it up again', () => {
  assert.deepEqual(shown('lfo("b")'), [{ kind: 'lfo', id: 'B' }])
  assert.deepEqual(shown('channel("drone")'), [{ kind: 'channel', id: 'Drone' }])
  const edit = run('lfo("b", { shape: "Saw", rate: 2, depth: 40, moves: ["flow"] })')
  assert.equal(edit.errorOffset, undefined, edit.lines[0].text)
  const at = m.applyPatch(still, edit.patch)
  for (const kind of ['lfo', 'channel']) for (const one of m.things[kind].all()) {
    const { name, call } = m.wordingOf(one.shown)
    assert.equal(name, `${kind} ${one.name}`)
    assert.equal(call(at), run(`${kind}(${JSON.stringify(one.name)})`, at).lines[0].fill)
    const copy = run(call(at), still)
    assert.equal(copy.errorOffset, undefined, `${call(at)} → ${copy.lines[0].text}`)
    assert.equal(call(m.applyPatch(still, copy.patch)), call(at), name)
  }
  const { call } = m.wordingOf({ kind: 'lfo', id: 'B' })
  assert.deepEqual([call(at, ':rate'), call(at, ':depth')], ['lfo("b", ":rate", 2)', 'lfo("b", ":depth", 40)'])
})

test('scene suggestions select a single scene only after the user runs their choice', () => {
  const { lines } = run('scenes("rain")')
  assert.ok(lines.length > 2)
  for (const { text, shown, fill } of lines.filter(line => line.shown).slice(0, 5)) {
    assert.equal(m.presets[shown.index].name, text)
    assert.equal(run(fill).visit, shown.index)
  }
  const session = new m.SceneScript()
  const asked = run('let pendingVisit = 1; flow(17); scene("night")', still, session)
  assert.ok(asked.lines.length > 2 && asked.visit === undefined)
  assert.deepEqual(asked.patch, {})
  assert.equal(run('pendingVisit', still, session).lines[0].wrong, true)
  assert.deepEqual(asked.lines.map(({ shown }) => !!shown), asked.lines.map(({ fill }) => !!fill))
  assert.equal(run('scene(scenes("rain")[0])').visit, lines[0].shown.index)
})

test('search gives editable calls and reports omitted results', () => {
  const found = run('find("fog")').lines.filter(line => line.shown)
  assert.ok(found.length > 1)
  for (const { text, shown, fill } of found) {
    assert.deepEqual(shown, setting(text))
    assert.equal(fill, m.settingCall(text, still[text]))
  }
  const many = run('find("xmas")').lines
  assert.match(many.at(-1).text, /^12 of \d+ settings/)
  assert.equal(many.at(-1).shown, undefined)
  assert.equal(many.length, 13)
  assert.equal(run('find("xmas").length').lines[0].text, many.at(-1).text.split(' ')[2])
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

test('a named layout can return controls, and a button waits for an explicit press', () => {
  const session = new m.SceneScript()
  const ask = code => run(code, still, session)
  const definition = ask(`function makeDesk(amount: number) {
    return column(slider("flow"), slider("mist"), button("Surge", () => flow(amount)))
  }`)
  assert.equal(definition.errorOffset, undefined)
  const built = ask('makeDesk(17)')
  assert.deepEqual(built.patch, {})
  const panel = built.lines[0].shown.panel
  assert.equal(panel.layout, 'column')
  assert.deepEqual(panel.children.slice(0, 2).map(item => item.shown), [setting('flow'), setting('mist')])
  const { action, title } = panel.children[2]
  assert.equal(title, 'Surge')
  const press = () => session.run(action.source, still, {}, action)
  assert.deepEqual(press().patch, { flow: 17 })
  const failed = ask('column(slider("mist"), button("Oops", flow(8)))')
  assert.equal(failed.lines[0].wrong, true)
  assert.deepEqual(failed.patch, {})
  assert.deepEqual(press().patch, { flow: 17 })
  session.leave()
  assert.deepEqual(press().patch, {})
  assert.equal(press().lines[0].wrong, true)
  assert.equal(ask('makeDesk(10)').lines[0].shown.kind, 'panel')
})

test('a top-level call can use a stored reader while nested reads stay plain values', () => {
  const session = new m.SceneScript()
  const ask = code => run(code, still, session).lines
  ask('const readStrip = channel')
  assert.deepEqual(ask('readStrip("wf-2080")'), ask('channel("wf-2080")'))
  ask('const readRate = flow')
  assert.deepEqual(ask('readRate()'), ask('flow()'))
  assert.deepEqual(ask('2 + readRate()'), [{ text: String(2 + still.flow) }])
  assert.deepEqual(ask('[readRate(), mist()]'), [{ text: `[${still.flow}, ${still.mist}]` }])
  assert.deepEqual(ask('["flow", "mist"].map(get)'), [{ text: `[${still.flow}, ${still.mist}]` }])
  assert.ok(Number(ask('channel("wf-2080").length')[0].text) > 1)
  assert.equal(ask('true ? flow() : mist()')[0].text, String(still.flow))
  assert.deepEqual(ask('false && flow(3)'), [{ text: 'false' }])
  assert.deepEqual(ask('[["flow", !true]]'), [{ text: '[["flow", false]]' }])
  assert.deepEqual(run('[weather(), sky()]', { ...still, weather: 'Rain', sky: 'Moonlight' }).lines, [{ text: '["Rain", "Moonlight"]' }])
})

test('only explicit layouts mount panels and a rejected layout cancels its edits', () => {
  for (const form of ['[["flow", null]]', '[["channel", "drone", ":dry"]]', '[["lfo", ["a", "b"]]]', '[["flow", 1]]']) {
    const answer = run(form)
    assert.deepEqual(answer.lines, [{ text: form }])
  }
  for (const form of ['column(slider("flow"), "mist")', 'slider("sky")', 'toggle("flow")', 'column(1)', 'button("Go", 3)']) {
    const answer = run(`flow(18); ${form}`)
    assert.equal(answer.lines[0].wrong, true, form)
    assert.deepEqual(answer.patch, {}, form)
  }
  const answer = run('flow(18); column(slider("flow"), slider("mist"))')
  assert.deepEqual(answer.patch, { flow: 18 })
  assert.equal(answer.lines.at(-1).shown.kind, 'panel')
})
