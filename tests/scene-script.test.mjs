import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { examples, topics, documentation } from './packages/waterfall-core/src/ui/script-help'
      export { ScriptTerminals } from './packages/waterfall-core/src/ui/script-terminals'
      export { TabGroup } from './packages/waterfall-core/src/ui/tab-group'
      export { SceneScript } from './packages/waterfall-core/src/ui/scene-script'
      export { fieldNamed } from './packages/waterfall-core/src/ui/script-names'
      export { LoadedScenes, sceneToken } from './packages/waterfall-core/src/ui/loaded-scenes'
      export { known } from './packages/waterfall-core/src/ui/setting-finder'
      export { isText } from './packages/waterfall-core/src/ui/catalog'
      export { defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { EditHistory } from './packages/waterfall-core/src/sim/edit-history'
      export { EventLog } from './packages/waterfall-core/src/sim/event-log'
      export { appDirectory } from './packages/waterfall-core/src/ui/app-directory'
      export { waterfall } from './packages/waterfall-core/src/ui/falls-text'
      export { inked } from './packages/waterfall-core/src/ui/ascii-picture'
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
const first = (answer) => answer.lines[0].text.replace(/^Line \d+, column \d+ · /, '')
test('every setting has a name of its own', () => {
  const commands = ['scene', 'scenes', 'find', 'describe', 'forget', 'open', 'close', 'events', 'history', 'undo', 'redo', 'help', 'bye']
  assert.ok(commands.every(name => Object.hasOwn(m.examples, name)))
  const keys = Object.keys(m.defaults).filter((key) => m.known(key) && !m.isText(key))
  assert.equal(new Set(keys.map(m.fieldNamed)).size, keys.length)
  for (const key of keys) {
    assert.equal(m.fieldNamed(key), key)
    assert.ok(!commands.includes(key), key)
  }
})
test('a line changes settings, or nothing at all', () => {
  const repl = new m.SceneScript()
  const at = { ...m.defaults, flow: 8, mist: 15 }
  assert.equal(first(repl.run('flow()', at)), 'flow 8 m³/s')
  assert.deepEqual(repl.run('flow(18)', at).patch, { flow: 18 })
  assert.deepEqual(repl.run('flow(flow() + 2); flow(2 * flow())', at).patch, { flow: 20 })
  assert.deepEqual(repl.run('sky("sunset"); rockHeight(1.5)', at).patch, { sky: 'Sunset', rockHeight: 1.5 })
  assert.deepEqual(repl.run('fire(true)', at).patch, { fire: true })
  for (const wrong of ['mist(50); flow(99)', 'flow("wet")', 'flow(null)', 'sky("Plaid")', 'fire(3)', 'flow(18, -1)', 'flow(18, 4, 2)', 'sky("Sunset", 4)', 'flow(1 / 0)']) {
    const answer = repl.run(wrong, at)
    assert.deepEqual([answer.patch, answer.glides.size, answer.lines[0].wrong], [{}, 0, true], wrong)
  }
  assert.match(first(repl.run('flow(99)', at)), /flow takes 0 to 24 m³\/s\. Nothing changed/)
  const { glides, patch } = repl.run('flow(18, 4)', at)
  assert.deepEqual([[...glides], patch], [[['flow', { to: 18, seconds: 4 }]], {}])
})
test('a change can bring others, in the order they were asked for', () => {
  const repl = new m.SceneScript()
  const at = { ...m.preset(0), liquid: 'Water', viscosity: 1 }
  const honey = m.applyPatch(at, { liquid: 'Honey' }).viscosity
  assert.ok(honey > 1000)
  const after = (line) => m.applyPatch(at, repl.run(line, at).patch)
  assert.equal(after('liquid("Honey"); viscosity(2 * viscosity())').viscosity, honey * 2)
  assert.equal(after('viscosity(5); liquid("Honey")').viscosity, honey)
  assert.equal(after('liquid("Honey"); viscosity(5)').viscosity, 5)
  assert.equal(first(repl.run('liquid("Honey"); [viscosity()]', at)), `liquid Honey`)
  // An ordinary line sends only what it names.
  assert.deepEqual(repl.run('flow(3); mist(4); flow(5)', at).patch, { mist: 4, flow: 5 })
  assert.deepEqual(repl.run('liquid("Honey")', at).patch, { liquid: 'Honey' })
  // A later liquid replaces a move that has not started.
  assert.equal(repl.run('viscosity(9, 2); liquid("Honey")', at).glides.size, 0)
  assert.equal(repl.run('liquid("Honey"); viscosity(9, 2)', at).glides.get('viscosity').to, 9)
})
test('an unclear scene stops the line', () => {
  const answer = new m.SceneScript().run('scene("rain"); flow(2)', m.defaults)
  assert.deepEqual([answer.patch, answer.visit], [{}, undefined])
  assert.match(first(answer), /Which one/)
})
test('an owner that takes over a scene has its token', () => {
  const scenes = new m.LoadedScenes(() => true)
  const [scene, side] = [{}, {}]
  const token = m.sceneToken(scene)
  scenes.carry(scene, side)
  assert.equal(m.sceneToken(side), token)
  assert.notEqual(m.sceneToken({}), token)
})
test('apps open and close by name, together with the rest of the line', () => {
  const repl = new m.SceneScript()
  const windows = (line, openApps = new Set()) => [...repl.run(line, m.defaults, { openApps }).windows]
  for (const [line, id] of [['open("event viewer")', 'events'], ['open("Event")', 'events'], ['open("waterfallscript")', 'waterfallscript'], ['open("infinity")', 'infinity'], ['open("∞")', 'infinity'], ['open("undo redo")', 'history']])
    assert.deepEqual(windows(line), [[id, true]], line)
  for (const [id, { title }] of Object.entries(m.appDirectory)) assert.deepEqual(windows(`open(${JSON.stringify(title)})`), [[id, true]], title)
  const some = repl.run('flow(3); open("ice")', m.defaults)
  assert.ok(some.lines.length > 2 && some.lines[1].fill.startsWith('open("'))
  assert.deepEqual([some.patch, some.windows.size], [{}, 0])
  assert.match(first(repl.run('open("zzqq")', m.defaults)), /No app is called/)
  // Only an open one can close.
  const open = new Set(['events', 'waterfallscript'])
  assert.deepEqual(windows('close("event")', open), [['events', false]])
  assert.match(first(repl.run('close("history")', m.defaults, { openApps: open })), /No open window/)
  assert.deepEqual(repl.run('close()', m.defaults, { openApps: open }).lines.map(({ text }) => text), ['Event Viewer', 'WaterfallScript'])
  assert.deepEqual(windows('open("history"); flow(99)'), [])
  const gone = repl.run('close("waterfallscript")', m.defaults, { openApps: open })
  assert.deepEqual([gone.bye, gone.windows.size], [true, 0])
  const both = repl.run('flow(4); open("history"); close("event viewer")', m.defaults, { openApps: open })
  assert.deepEqual([both.patch, [...both.windows]], [{ flow: 4 }, [['history', true], ['events', false]]])
})
test('one line sees the windows it has already opened and closed', () => {
  const repl = new m.SceneScript()
  const run = (line) => repl.run(line, m.defaults, { openApps: new Set(['waterfallscript', 'events']) })
  const both = run('flow(4); open("mixer"); close("mixer")')
  assert.deepEqual([both.patch, [...both.windows]], [{ flow: 4 }, []])
  assert.deepEqual([...run('close("events"); open("events")').windows], [['events', true]])
  assert.equal(run('bye(); open("waterfallscript")').bye, false)
  const gone = run('flow(4); close("events"); close("events")')
  assert.deepEqual([gone.lines[0].wrong, gone.patch, gone.windows.size], [true, {}, 0])
  assert.equal(run('open("mixer"); close().length').lines.at(-1).text, '3')
})
test('events are lists, newest first', () => {
  const log = new m.EventLog()
  log.add({ level: 'Information', source: 'Scene', message: 'Opened Lamp Street' })
  log.add({ level: 'Error', source: 'Sound', message: 'The scene went silent' })
  for (let i = 0; i < 20; i++) log.add({ level: 'Information', source: 'App', message: `Note ${i}` })
  const { events } = log, repl = new m.SceneScript()
  const run = (line) => repl.run(line, m.defaults, { events })
  const all = run('events()').lines
  assert.match(all[0].text, /Note 19$/)
  assert.deepEqual([all.length, all.at(-1).fill], [14, 'open("events")'])
  // A source by its name, and otherwise words from the event.
  assert.deepEqual(run('events("scene")').lines.slice(0, -1).map(({ note }) => note), ['Scene'])
  assert.deepEqual(run('events("went silent")').lines.slice(0, -1).map(({ note }) => note), ['Sound, Error'])
  assert.equal(first(run('events("sound")[0].slice(1)')), '["Error", "Sound", "The scene went silent"]')
  assert.equal(first(run('events().length')), '22')
  assert.equal(first(run('events("zzqq")')), 'No events match.')
})
test('the history is a list to go back and forth in', () => {
  const repl = new m.SceneScript()
  const start = { ...m.preset(0), flow: 8 }
  const history = new m.EditHistory(0, start)
  const run = (line) => repl.run(line, start, { history })
  assert.equal(first(run('undo()')), 'Nothing to undo.')
  history.edit(history.line, { ...start, flow: 12 })
  history.edit(history.line, { ...start, flow: 12, mist: 40 })
  const { lines } = run('history()')
  assert.deepEqual(lines.map(({ fill }) => fill), ['history(2)', 'history(1)', 'history(0)'])
  assert.match(lines[0].note, /Mist.*40.*Now/)
  assert.deepEqual(run('history("flow")').lines.map(({ fill }) => fill), ['history(1)'])
  assert.equal(first(run('history()[0][0]')), '2')
  assert.deepEqual(run('history(1)').travel, { event: 'history-go', detail: 1 })
  assert.deepEqual(run('history(0)').travel, { event: 'history-go', detail: 0 })
  assert.match(first(run('history(9)')), /There is no step 9/)
  assert.deepEqual(run('undo()').travel, { event: 'history-move', detail: -1 })
  assert.match(first(run('redo()')), /Nothing to redo/)
  history.go(history.line, 1, { ...start, flow: 12 })
  assert.deepEqual(run('redo()').travel, { event: 'history-move', detail: 1 })
  // What would come of both at once is anyone's guess.
  for (const line of ['undo(); undo()', 'undo(); flow(3)', 'scene("lamp street"); undo()', 'flow(3, 2); history(0)']) {
    const answer = run(line)
    assert.deepEqual([answer.travel, answer.patch, answer.visit, answer.lines[0].wrong], [undefined, {}, undefined, true], line)
  }
  assert.match(first(repl.run('history()', start)), /starts with the scene/)
})
test('undo during a tour or a morph goes back to the scene before it, and redo refuses', () => {
  const repl = new m.SceneScript()
  const start = { ...m.preset(0), flow: 8 }
  const history = new m.EditHistory(0, start)
  const run = (line, moving) => repl.run(line, start, { history, moving })
  const back = { event: 'history-move', detail: -1 }
  for (const moving of ['tour', 'morph']) {
    const answer = run('undo()', moving)
    assert.deepEqual([answer.travel, answer.lines], [back, [{ text: `Undo the ${moving}`, note: `back to ${m.presets[0].name}` }]])
  }
  history.edit(history.line, { ...start, flow: 12 })
  assert.equal(first(run('undo()')), 'Undo Flow rate')
  assert.deepEqual([run('undo()', 'tour').travel, first(run('undo()', 'tour'))], [back, 'Undo the tour'], 'the change before it stays')
  history.go(history.line, 0, start)
  assert.equal(first(run('redo()')), 'Redo Flow rate')
  for (const [line, moving, what] of [['redo()', 'tour', 'tour'], ['redo()', 'morph', 'morph'], ['undo()', 'score', 'scored test']]) {
    const { travel, lines: [said] } = run(line, moving)
    assert.deepEqual([travel, said.wrong], [undefined, true])
    assert.match(said.text, new RegExp(`while a ${what} is running`))
  }
})
test('scenes are found and loaded by name', () => {
  const repl = new m.SceneScript()
  const index = m.presets.findIndex(({ name }) => name === 'The Pier Keeps Time')
  const answer = repl.run('scene("the pier keeps time"); flow(flow() / 2)', m.defaults)
  assert.equal(answer.visit, index)
  assert.equal(answer.patch.flow, m.preset(index).flow / 2)
  const many = repl.run('scene("rain")', m.defaults)
  assert.equal(many.visit, undefined)
  assert.ok(many.lines.length > 2 && many.lines[1].fill.startsWith('scene("'))
  assert.equal(repl.run(many.lines[1].fill, m.defaults).visit, m.presets.findIndex(({ name }) => name === many.lines[1].text))
  assert.match(first(repl.run('scene("zzz")', m.defaults)), /No scene is called/)
  assert.ok(repl.run('find("fog")', m.defaults).lines.length > 3)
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


test('a single failed program cancels the whole scene edit and the captured increment', () => {
  const repl = new m.SceneScript()
  const run = source => repl.run(source, m.defaults)
  run('function count(n: number) { return () => ++n }; const advance = count(2)')
  assert.equal(first(run('advance()')), '3')
  for (const bad of ['while(true){}', 'const n: number = "wet"', 'flow(100)', '(() => { missing() })()', '1/0',
    'undo()', 'open("mixer", 1)', 'forget("advance", "unused")', 'set("rain", null)', 'set({})',
    'let a=[]; for(let i=0; i<25; i++) a=[a,a]; a']) {
    const answer = run(`scene("Hidden Sanctuary"); flow(12); mist(30, 2); open("mixer"); advance(); ${bad}`)
    assert.equal(answer.lines[0].wrong, true, bad)
    assert.deepEqual([answer.visit, answer.patch, answer.glides.size, answer.windows.size, answer.travel], [undefined, {}, 0, 0, undefined])
  }
  assert.equal(first(run('_ + advance()')), '7')
  assert.equal(first(run('2 + 2')), '4')
})

test('a scene submission presents its final expression even after a command', () => {
  const repl = new m.SceneScript()
  const run = source => repl.run(source, m.defaults)
  assert.deepEqual(run('flow(17); 8 + 3').lines.map(l => l.text), ['flow 17 m³/s','11'])
  assert.equal(run('find("mist"); true').lines.at(-1).text, 'true')
  assert.equal(first(run('scenes("rain").length')) > 2, true)
  assert.equal(run('find("e")').errorOffset, undefined)
  assert.deepEqual(run('print(1); console.log("test"); false').lines.map(l => l.text), ['1','test','false'])
  assert.deepEqual(run('let gain: number = 3; set({ flow: 10 + gain, mist: 55 })').patch, { flow: 13, mist: 55 })
  assert.deepEqual(run('flow(10, 3); mist(get("flow") + gain)').patch, { mist: 13 })
  assert.match(first(repl.run('flow(17); hdr(true)', m.defaults, { noHdr: 'Unavailable' })), /Unavailable/)
  assert.deepEqual(repl.run('hdr(true)', m.defaults, { noHdr: 'SDR' }).patch, {})
})

test('closures are optional, and panel presses see the current scene and roll back independently', () => {
  const repl = new m.SceneScript()
  const run = (source, callback) => repl.run(source, { ...m.defaults, flow: 4 }, {}, callback)
  run('function surge() { flow(17) }')
  const button = run('button("Go", surge)').lines[0].shown.panel.action
  const press = fn => run(fn.source, fn)
  assert.deepEqual(press(button).patch, { flow: 17 })
  run('function control(n: number) { return button("Plus", () => { flow(flow() + ++n); return n }) }')
  const a = run('control(1)').lines[0].shown.panel.action
  const b = run('control(3)').lines[0].shown.panel.action
  assert.deepEqual(press(a).patch, { flow: 6 })
  assert.deepEqual(press(b).patch, { flow: 8 })
  assert.deepEqual(repl.run(a.source, { ...m.defaults, flow: 24 }, {}, a).patch, {})
  assert.deepEqual(press(a).patch, { flow: 7 })
  repl.nextCue()
  assert.ok(press(a).lines[0].wrong)
  const c = run('control(0)').lines[0].shown.panel.action
  repl.endTour()
  assert.ok(press(c).lines[0].wrong)
  const d = run('control(0)').lines[0].shown.panel.action
  run('clear()')
  assert.ok(press(d).lines[0].wrong)
  assert.equal(first(run('2 + 2')), '4')
})

test('replay, view and introspection commands use session state, and resets are atomic', () => {
  const repl = new m.SceneScript()
  const tour = { name: 'Water', cues: [], loop: false }
  const app = { tours: () => [tour], clock: { tour, cue: 0, time: 2 }, instances: new Map([[12,'Flow']]) }
  const run = source => repl.run(source, m.defaults, app)
  assert.equal(run('tours()').lines[0].fill, 'tour("Water")')
  assert.equal(run('tour()').lines[0].note, 'Cue 1 · 2.0 s')
  assert.equal(run('play("water")').playback.tour, tour)
  assert.equal(run('editTour("Water")').playback.action, 'edit-tour')
  assert.equal(run('seek(4)').playback.seconds, 4)
  assert.equal(run('pause(); next()').playback, undefined)
  assert.equal(run('play("water"); flow(12)').playback, undefined)
  assert.equal(run('focusApp(12)').focusPanel, 12)
  assert.equal(first(run('instances()')), '12 · Flow')
  assert.equal(run('embed("Mixer")').lines[0].shown.panel.id, 'mixer')
  assert.equal(run('embed("ON AIR")').lines[0].shown.panel.kind, 'launch')
  assert.equal(run('embed("WaterfallScript")').lines[0].wrong, true)
  assert.equal(run('apps("KEYBINDINGZ")').lines[0].fill, 'embed("bindings")')
  const def = 'const surge = (n: number) => flow(n)'
  run(def)
  assert.equal(run('source("surge")').lines[0].fill, def)
  assert.equal(run('vars()').lines[0].fill, 'source("surge")')
  assert.equal(run('reset(); missing()').reset, undefined)
  assert.equal(run('forget("surge"); missing()').lines[0].wrong, true)
  assert.equal(run('clear()').clear, true)
  assert.equal(run('surge(12)').patch.flow, 12)
  assert.equal(run('reset()').reset, true)
  assert.ok(run('surge(12)').lines[0].wrong)
})

test('help and the clickable examples use valid TypeScript and match the command vocabulary', async () => {
  const { parse } = await import('@babel/parser')
  const repl = new m.SceneScript()
  const run = source => repl.run(source, m.defaults)
  for (const [name, example] of Object.entries(m.examples)) {
    parse(example, { plugins: ['typescript'] })
    assert.equal(run(name).errorOffset, undefined, name)
    assert.equal(run(`help("${name}")`).errorOffset, undefined, name)
  }
  for (const topic of m.topics) for (const { fill } of m.documentation(topic)) if (fill) parse(fill, { plugins: ['typescript'] })
  assert.equal(run(m.examples.column).lines[0].shown.panel.layout, 'column')
  assert.ok(run('help("topics")').lines[0].picks.some(p => p.text === 'language'))
  assert.ok(run('help("controllers")').lines.some(l => l.fill?.startsWith('bindInput(')))
})

test('omitted and mistyped options cannot clear connections', () => {
  const repl = new m.SceneScript()
  const scene = { ...m.defaults, routes: { flow: 1 } }
  for (const expr of ['disconnect("a", {})','disconnect("a", null)','disconnect("a", undefined)','disconnect("a", false)',
    'lfo("a", { sync: null })', 'channel("drone", { mute: null })', 'lfo("a", { moves: null })']) {
    const result = repl.run(`flow(10); ${expr}`, scene)
    assert.equal(result.lines[0].wrong, true, expr)
    assert.deepEqual(result.patch, {})
  }
  assert.deepEqual(scene.routes, { flow: 1 })
})

test('the guide uses the simulator API and preserves the reusable counter example', async () => {
  const { readFile } = await import('node:fs/promises')
  const guide = await readFile(new URL('../docs/WATERFALLSCRIPT.md', import.meta.url), 'utf8')
  const examples = [...guide.matchAll(/```ts\n([\s\S]*?)\n```/g)]
  assert.ok(examples.length >= 2)
  const repl = new m.SceneScript()
  const sent = []
  const automation = {
    beforeEdit() {},
    call(name, input) {
      if (name === 'get_status') return { paused: false }
      sent.push([name, input])
    },
  }
  const run = (source, callback) => repl.run(source, m.defaults, { automation }, callback)
  for (const [, source] of examples) {
    const answer = run(source)
    assert.equal(answer.errorOffset, undefined, first(answer))
    if (source.includes('send_surge')) {
      assert.deepEqual(sent, [['send_surge', { across: -30, size: 1.5 }]])
      continue
    }
    const action = answer.lines[0].shown.panel.children[1].action
    const firstPress = run(action.source, action)
    assert.equal(firstPress.patch.flow, source.includes('stepper') ? 12 : 17)
    if (source.includes('stepper')) assert.equal(run(action.source, action).patch.flow, 14)
  }
  assert.equal(sent.length, 1)
})

test('a reusable tab group keeps stable items, order and one recoverable close', () => {
  const group = new m.TabGroup(n => ({ id: String(n), label: `Page ${n}` }), 3)
  const act = (action, fields) => group.apply({ action, ...fields })
  const ids = () => group.items.map(item => item.id)
  assert.equal(group.edge, 'top')
  act('close')
  assert.deepEqual(ids(), ['1'])
  act('add')
  const second = group.selected
  act('add')
  act('add')
  assert.equal(group.canAdd, false)
  act('move', { id: '2', to: 0 })
  assert.deepEqual(ids(), ['2', '1', '3'])
  act('move', { id: '2', to: -1 })
  act('select', { id: 'absent' })
  assert.equal(group.selected.id, '3')
  act('select', { id: '2' })
  act('dock', { edge: 'bottom' })
  assert.equal(group.selected, second)
  act('close')
  assert.equal(group.selected.id, '1')
  assert.equal(group.closed, second)
  act('reopen')
  assert.equal(group.selected, second)
  assert.equal(group.closed, undefined)
  assert.deepEqual(ids(), ['2', '1', '3'])
  assert.equal(group.edge, 'bottom')
  act('close')
  act('add')
  act('reopen')
  assert.deepEqual(ids(), ['1', '3', '4'])
})

test('each tab adds a neighbor and closes by ID without borrowing the current selection', () => {
  const group = new m.ScriptTerminals()
  const ids = () => group.items.map(item => item.id)
  group.apply({ action: 'add', id: '1' })
  const second = group.selected
  second.draft = 'flow(3)'
  second.appearance = { scheme: 'Amber', opacity: 60 }
  group.apply({ action: 'add', id: '1' })
  assert.deepEqual(ids(), ['1', '3', '2'])
  const third = group.selected
  assert.equal(third.appearance.opacity, 100)
  group.apply({ action: 'close', id: '2' })
  assert.equal(group.selected, third)
  assert.equal(group.closed, second)
  group.apply({ action: 'add', id: 'missing' })
  group.apply({ action: 'close', id: 'missing' })
  assert.deepEqual(ids(), ['1', '3'])
  group.apply({ action: 'reopen' })
  assert.equal(group.selected, second)
  assert.deepEqual(ids(), ['1', '3', '2'])
  assert.deepEqual(second.appearance, { scheme: 'Amber', opacity: 60 })
  assert.equal(second.draft, 'flow(3)')
  while (group.canAdd) group.apply({ action: 'add', id: '1' })
  group.apply({ action: 'add', id: '2' })
  assert.equal(group.items.length, 8)
})

test('terminal variables, completions, last values, drafts and 200-entry limits are local', () => {
  const sessions = new m.ScriptTerminals()
  const enter = text => sessions.enter(text, m.defaults, {})
  const value = text => enter(text).lines.at(-1).text
  const first = sessions.selected
  first.draft = 'flow(1'
  enter('const wetSeason = 7')
  assert.equal(value('wetSeason + 2'), '9')
  sessions.apply({ action: 'add' })
  const second = sessions.selected
  assert.equal(second.draft, '')
  assert.deepEqual(second.typed, [])
  assert.ok(enter('wetSeason').lines[0].wrong)
  assert.ok(enter('_').lines[0].wrong)
  assert.equal(second.language.complete('wetSeas', 7, m.defaults).options.some(o => o.text === 'wetSeason'), false)
  enter('const wetSeason = 20')
  assert.equal(value('wetSeason'), '20')
  for (let i = 0; i < 210; i++) enter(String(i))
  assert.equal(second.entries.length, 200)
  assert.equal(second.typed.length, 200)
  assert.equal(second.typed[0], '10')
  enter('clear()')
  assert.equal(second.entries.length, 0)
  assert.equal(value('wetSeason'), '20')
  enter('reset()')
  assert.deepEqual(second.typed, [])
  assert.ok(enter('wetSeason').lines[0].wrong)
  sessions.apply({ action: 'select', id: first.id })
  assert.equal(first.draft, 'flow(1')
  assert.deepEqual(first.typed, ['const wetSeason = 7','wetSeason + 2'])
  assert.equal(value('_ + wetSeason'), '16')
})

test('a new visit or cue retires actions in the selected, inactive and restorable terminals', () => {
  for (const transition of ['scene', 'visit', 'cue']) {
    const sessions = new m.ScriptTerminals()
    const opened = {}
    sessions.catchUp(opened, undefined)
    const enter = text => sessions.enter(text, m.defaults, {})
    const callbacks = new Map()
    for (let i = 0; i < 3; i++) {
      if (i) sessions.apply({ action: 'add' })
      enter('const targetFlow = 15')
      const panel = enter('button("Go", () => flow(targetFlow))').lines[0].shown.panel
      callbacks.set(sessions.selected, panel.action)
    }
    sessions.apply({ action: 'close' })
    if (transition === 'scene') {
      const answer = enter('scene("Hidden Sanctuary"); button("Fresh", () => flow(3))')
      const action = answer.lines.find(line => line.shown?.kind === 'panel').shown.panel.action
      assert.deepEqual(sessions.selected.language.run(action.source, m.defaults, {}, action).patch, { flow: 3 })
    } else sessions.catchUp(transition === 'visit' ? {} : opened, transition === 'cue' ? {} : undefined)
    sessions.apply({ action: 'reopen' })
    for (const [tab, callback] of callbacks) {
      assert.equal(tab.entries[1].lines[0].shown, undefined)
      assert.equal(tab.language.run(callback.source, m.defaults, {}, callback).lines[0].wrong, true)
      assert.equal(tab.language.run('targetFlow', m.defaults).lines[0].text, '15')
    }
  }
})
