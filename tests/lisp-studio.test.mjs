import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { SceneLisp, fieldNamed } from './src/ui/scene-lisp'
    export { defaults } from './src/sim/settings'
    export { examples, topics } from './src/ui/lisp-help'
    export { read } from './src/sim/lisp'
  ` },
  bundle: true, platform: 'node', write: false, format: 'esm', loader: { '.webp': 'empty', '.css': 'empty' },
})
const { SceneLisp, fieldNamed, defaults, examples, topics, read } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const talk = (lisp = new SceneLisp()) => (text, app = {}) => {
  const answer = lisp.run(text, defaults, app)
  assert.ok(!answer.lines.some(line => line.wrong), text + ' → ' + answer.lines[0]?.text)
  return answer
}
const clock = { tour: { name: 'Test' }, cue: 0, time: 1 }

test('KEYBINDINGZ uses one final Z in search and embedded panels', () => {
  const say = talk()
  for (const name of ['KEYBINDINGZ', 'keybindingz', 'bindings']) {
    const panel = say(`(embed "${name}")`).lines[0].shown.panel
    assert.deepEqual(panel, { kind: 'native', id: 'bindings', title: 'KEYBINDINGZ' })
  }
  const result = say('(apps "KEYBINDINGZ")').lines[0]
  assert.equal(result.text, 'KEYBINDINGZ')
  assert.equal(result.fill, '(embed "bindings")')
  assert.equal(say(result.fill).lines[0].shown.panel.title, 'KEYBINDINGZ')
})

test('choosing a native app writes its ID into a command or saved layout', () => {
  const lisp = new SceneLisp(), say = talk(lisp)
  const openApps = new Set(['bindings'])
  const complete = (line, caret = line.length) => lisp.complete(line, caret, defaults, { openApps })
  for (const action of ['open', 'close', 'embed', 'describe-app']) {
    const choice = complete(`(${action} "keybinding`)
    assert.deepEqual(choice.options.map(({ text, insert }) => [text, insert]), [['KEYBINDINGZ', 'bindings"']])
    assert.equal(choice.agreed, 'bindings"')
  }
  assert.equal(complete('(embed keybinding').options[0].insert, '"bindings"')
  assert.equal(complete('(embed "keybinding")', '(embed "keybinding'.length).options[0].insert, 'bindings')
  const close = say('(close)', { openApps }).lines[0]
  assert.equal(close.text, 'KEYBINDINGZ')
  assert.equal(close.fill, '(close "bindings")')
  assert.deepEqual([...say(close.fill, { openApps }).windows], [['bindings', false]])

  const embed = say('(describe-app "KEYBINDINGZ")').lines[0].fill
  const source = `(defapp desk (row ${embed} (button "Open" (open "KEYBINDINGZ"))))`
  say(source)
  const copy = new SceneLisp()
  copy.restore(lisp.sources.values())
  assert.equal(talk(copy)("(source 'desk)").lines[0].fill, source)
  const [panel, button] = talk(copy)('(embed "desk")').lines[0].shown.panel.children[0].children
  assert.deepEqual(panel, { kind: 'native', id: 'bindings', title: 'KEYBINDINGZ' })
  assert.equal(button.action, '(open "KEYBINDINGZ")')
  assert.equal(complete('(embed "des').options.find(option => option.text === 'desk').insert, 'desk"')
})

test('a later built-in title does not take over an existing custom layout', () => {
  const lisp = new SceneLisp(), say = talk(lisp)
  const source = '(defapp belfry (label "Mine"))'
  assert.equal(lisp.run(source, defaults).lines[0].wrong, true)
  lisp.restore([source])
  assert.equal(say("(source 'belfry)").lines[0].fill, source)
  assert.equal(say('(embed "belfry")').lines[0].shown.panel.children[0].title, 'Mine')
  assert.equal(say('(embed "bells")').lines[0].shown.panel.title, 'Belfry')
  assert.equal(lisp.run('(defapp bells (label "Other"))', defaults).lines[0].wrong, true)
})

test('a later built-in ID keeps its native commands and the saved layout can be renamed from source', () => {
  const lisp = new SceneLisp(), say = talk(lisp)
  const ids = ['underwater', 'debris', 'videorack', 'pathfinder', 'px24', 'octopus', 'leakypipe', 'beatdevil', 'bindings']
  const layout = id => `(defapp ${id} (label "Mine"))`
  const source = layout('octopus')
  lisp.restore(ids.map(layout))
  for (const id of ids) {
    assert.equal(say("(source '" + id + ')').lines[0].fill, layout(id))
    assert.deepEqual([...say(`(open "${id}")`).windows], [[id, true]])
  }
  assert.equal(say('(apps "octopus")').lines.find(line => line.text === 'octopus').fill, "(source 'octopus)")
  assert.equal(say('(describe-app "octopus")').lines[0].fill, '(embed "octopus")')
  assert.equal(say('(embed "octopus")').lines[0].shown.panel.id, 'octopus')
  assert.equal(lisp.run('(defapp octopus (label "Other"))', defaults).lines[0].wrong, true)
  say(source.replace('octopus', 'my-desk'))
  assert.equal(lisp.sources.get('defapp octopus'), source)
  say("(forget-app 'octopus)")
  assert.equal(say('(embed "my-desk")').lines[0].shown.panel.children[0].title, 'Mine')
  assert.equal(lisp.sources.has('defapp octopus'), false)
})

test('help is searchable, examples parse and no studio command steals a setting', () => {
  const say = talk()
  for (const topic of topics) {
    const { lines } = say('(help "' + topic + '")')
    assert.ok(!lines[0].text.startsWith('No matching'), topic)
    for (const line of lines) if (line.fill) assert.doesNotThrow(() => read(line.fill), line.fill)
  }
  for (const key of Object.keys(examples)) assert.equal(fieldNamed(key), undefined, key)
  assert.ok(say('(help "panel")').lines.some(l => l.fill === '(instances)'))
  assert.ok(say('(help "topics")').lines[0].picks.some(l => l.fill === '(help "tours")'))
  assert.ok(!topics.includes('tasks'))
})

test('layouts retain live controls, defer button actions and persist apart from variables', () => {
  const lisp = new SceneLisp(), say = talk(lisp)
  const source = '(defapp desk (row (embed "Mixer") (flow) (button "Storm" (rain 90))))'
  assert.deepEqual(say('(defvar app-desk 7) ' + source).patch, {})
  assert.equal(say('app-desk').lines[0].text, '7')
  const copy = new SceneLisp()
  copy.restore(lisp.sources.values())
  assert.equal(talk(copy)("(source 'desk)").lines[0].fill, source)
  const { panel, state } = talk(copy)('(embed "desk")').lines[0].shown
  assert.deepEqual(panel.children[0].children.map(c => c.kind), ['native', 'control', 'button'])
  assert.equal(panel.children[0].children[0].id, 'mixer')
  assert.deepEqual(say(panel.children[0].children[2].action).patch, { rain: 90 })
  assert.notEqual(state, talk(copy)('(embed "desk")').lines[0].shown.state)
  assert.match(copy.run('(open "desk")', defaults).lines[0].text, /embed/)
  assert.equal(copy.run('(detach 1)', defaults).lines[0].wrong, true)
  assert.equal(copy.run('(focus-app 1)', defaults, { instances: new Map([[1, 'desk']]) }).focusPanel, 1)
  assert.equal(lisp.run('(defapp desk (embed "desk"))', defaults).lines[0].wrong, true)
  assert.equal(say("(source 'desk)").lines[0].fill, source)
  for (const id of ['WaterfallLISP', 'Widget', 'unknown-name-000']) {
    const failed = lisp.run('(flow 3) (embed "' + id + '")', defaults)
    assert.deepEqual([failed.lines[0].wrong, failed.patch], [true, {}])
  }
  say("(forget-app 'desk)")
  assert.ok(!lisp.sources.has('defapp desk'))
})

test('inline apps share the one tour draft and broadcast preview through their windows', () => {
  for (const [title, id] of [['Tour Editor', 'timeline'], ['ON AIR', 'onair']]) {
    const lisp = new SceneLisp(), say = talk(lisp)
    const shortcut = say(`(embed "${title}")`).lines[0].shown.panel
    assert.deepEqual(shortcut, { kind: 'button', title: 'Open ' + title, action: `(open "${id}")` })
    assert.deepEqual([...say(shortcut.action).windows], [[id, true]])
    assert.equal(say(`(describe-app "${title}")`).lines[0].fill, shortcut.action)
    // Layouts saved before this restriction may embed one by ID, several levels down.
    say(`(defapp desk (row (flow) (embed "${id}")))`)
    const copy = new SceneLisp()
    copy.restore(lisp.sources.values())
    const row = talk(copy)('(embed "desk")').lines[0].shown.panel.children[0]
    assert.equal(row.children[0].kind, 'control')
    assert.deepEqual(row.children[1], shortcut)
  }
})

test('each scope has its own lifetime, including shadows and failed writes', () => {
  const lisp = new SceneLisp(), say = talk(lisp)
  say('(defvar level-x 3) (setq level-x 7) (defvar persistent 6 :scope :session)')
  assert.equal(say("(scope 'level-x)").lines[0].note, ':scene')
  assert.equal(lisp.sources.get('setq level-x'), '(defvar level-x 3)')
  lisp.leave()
  assert.equal(say('(list persistent level-x)').lines[0].text, '(6 3)')
  say('(setq visits 4) (defvar turn 2 :scope :cue) (defvar place 9 :scope :scene)', { clock })
  const instance = new Map()
  say('(setq level-x 11)', { instance, clock })
  assert.equal(say('level-x', { instance, clock }).lines[0].text, '11')
  assert.equal(say('level-x', { instance: new Map(), clock }).lines[0].text, '3')
  lisp.run('(setq level-x 12) (flow 99)', defaults, { instance, clock })
  assert.equal(instance.get('level-x'), 11)
  lisp.nextCue()
  assert.equal(say('visits', { clock }).lines[0].text, '4')
  for (const name of ['turn', 'place']) assert.equal(lisp.run(name, defaults, { clock }).lines[0].wrong, true)
  lisp.endTour()
  assert.equal(lisp.run('visits', defaults).lines[0].wrong, true)
  for (const level of [':app', ':tour', ':cue']) assert.equal(lisp.run('(defvar bad 1 :scope ' + level + ')', defaults).lines[0].wrong, true)
})

test('tour reports the entrance before numbering the first cue', () => {
  const say = talk()
  assert.equal(say('(tour)').lines[0].text, 'No tour playing.')
  assert.equal(say('(tour)', { clock: { ...clock, cue: -1 } }).lines[0].note, 'Entering first scene')
  assert.equal(say('(tour)', { clock }).lines[0].note, 'Cue 1 · 1.0 s')
})

test('native tours are data, unsupported scripts and failed lines do nothing', () => {
  const lisp = new SceneLisp(), say = talk(lisp)
  say(examples.deftour)
  const tour = say("(play 'weather)").playback.tour
  assert.deepEqual(tour.cues.map(c => [c.scene, c.mode, c.hold]), [['High Water on Lamp Street', 'Soft morph', 20], ['Victoria Falls', 'Fade', 10]])
  assert.deepEqual(say('(edit-tour "weather")').playback.tour, tour)
  assert.equal(say('(seek 5)', { clock }).playback.seconds, 5)
  for (const action of ['pause', 'resume', 'stop', 'next', 'previous'])
    assert.equal(say('(' + action + ')', { clock }).playback.action, action)
  const bad = lisp.run('(deftour bad (cue "Lamp Street" :enter (rain 90)))', defaults)
  assert.deepEqual([bad.lines[0].wrong, bad.patch], [true, {}])
  assert.equal(lisp.run("(play 'weather) (flow 99)", defaults).playback, undefined)
})

test('saved tours remember full titles and keep their source when a scene leaves', () => {
  const lisp = new SceneLisp(), say = talk(lisp)
  const old = '(deftour old-trip (cue "the bronze meridian" :hold 7))'
  const missing = '(deftour fix-me (cue "Unavailable scene 0000"))'
  const button = '(defapp back-home (button "Return" (scene "The Bronze Meridian")))'
  lisp.restore([old, missing, button])
  assert.equal(say("(source 'old-trip)").lines[0].fill, old)
  assert.equal(say("(play 'old-trip)").playback.tour.cues[0].scene, 'The Fourteenth Mark')
  const { action } = say('(embed "back-home")').lines[0].shown.panel.children[0]
  const fromButton = say(action)
  assert.equal(fromButton.visit, say('(scene "The Fourteenth Mark")').visit)
  assert.equal(fromButton.lines[0].text, 'The Fourteenth Mark')
  assert.equal(say("(source 'fix-me)").lines[0].fill, missing)
  assert.equal(lisp.run("(play 'fix-me)", defaults).playback, undefined)
  assert.equal(lisp.run(missing, defaults).lines[0].wrong, true)
  say('(deftour fix-me (cue "Lamp Street" :hold 7))')
  const copy = new SceneLisp()
  copy.restore(lisp.sources.values())
  assert.equal(talk(copy)("(source 'fix-me)").lines[0].fill, '(deftour fix-me (cue "High Water on Lamp Street" :hold 7))')
})

test('tail calls preserve a panel through 12000 mutual calls and the step budget still applies', () => {
  const lisp = new SceneLisp(), say = talk(lisp)
  say('(defun ping (n) (if (= n 0) (embed "History") (pong (1- n))))')
  say("(defun pong (n) (funcall #'ping (1- n)))")
  assert.equal(say('(ping 12000)').lines[0].shown.panel.id, 'history')
  assert.match(lisp.run('(ping -1)', defaults).lines[0].text, /300,000 steps/)
})
