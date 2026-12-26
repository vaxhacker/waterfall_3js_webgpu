// The A/B mix with a real crossfader, and a lab and a shell made of plain objects.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

class Focusable {
  constructor(name) {
    this.name = name
  }
  focus() {
    page.focused = this.name
  }
  focusSlider = () => this.focus()
}
// Under a name of its own, as other suites share this process.
const page = {
  focused: undefined,
  refreshed: 0,
  matchMedia: () => ({ matches: true }),
  HTMLElement: Focusable,
}
globalThis.mixPage = page
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { MixController } from './src/interface/scenes/crossfader/mix-controller'
      export { SceneOwners } from './src/interface/scenes/scene-owners'
      export { landscapes } from './src/renderer/land/terrain/cache'
      export { defaultSlides } from './src/simulation/tours/transitions/slides'
      export { preset } from './src/simulation/settings/settings'
    `,
  },
  plugins: [
    {
      name: 'no drawing',
      setup(b) {
        b.onLoad({ filter: /interface\/scenes\/crossfader\/mix-part\.ts$/ }, () => ({
          contents: 'export const refreshMix = () => { mixPage.refreshed++ }',
        }))
        b.onLoad({ filter: /renderer\/land\/terrain\/cache\.ts$/ }, () => ({
          contents: 'export const landscapes = { requestBeside() {} }',
        }))
      },
    },
  ],
  define: { matchMedia: 'mixPage.matchMedia', HTMLElement: 'mixPage.HTMLElement' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  target: 'es2022',
})
const { MixController, SceneOwners, landscapes, defaultSlides, preset } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

function start() {
  const did = []
  const log = (what) => () => did.push(what)
  const lab = {
    ready: true,
    crossfader: undefined,
    index: 3,
    settings: preset(3),
    ownLevel: 40,
    audio: { clearTail: (side) => did.push(`clear ${side}`), ceiling: undefined },
    stage: { scrubbing: true, cancel: log('cancel') },
    fade: ({ index, settings }) => did.push('scrub') && Object.assign(lab, { index, settings }),
    follow() {},
    settle: log('settle'),
    switching: false,
    holdsFader: () => undefined,
    keys: new Set(),
    json: () => 'the scene before',
    applyScene(json, ready) {
      if (lab.broken) throw Error(lab.broken)
      ready()
      did.push(`apply ${json}`)
    },
    holdVolume() {},
    freeVolume: () => (lab.audio.ceiling = undefined),
    invalidate() {},
    clear: log('clear'),
  }
  const fader = new Focusable('fader')
  const shell = {
    lab,
    owners: new SceneOwners(lab, () => false),
    edits: { paused: false, look() {}, mixCancelled: log('cancelled') },
    achievements: { did: (deed) => did.push(`did ${deed}`), returned() {} },
    given: () => undefined,
    countFrom() {},
    tours: { options: defaultSlides, reset: () => lab.crossfader && mix.end() },
    interrupted: false,
    updateComplete: Promise.resolve(true),
    updates: 0,
    requestUpdate: () => shell.updates++,
    renderRoot: {
      querySelector: (name) =>
        ({
          'scene-crossfader': lab.crossfader ? fader : null,
          '.mix-launch': new Focusable('button'),
        })[name],
    },
    stopLoupe() {},
    menu: (name) => did.push(`menu ${name}`),
    hint: (message) => did.push(`“${message}”`),
    dismissHint() {},
  }
  const mix = new MixController(shell)
  return { mix, lab, shell, fader, news: () => did.splice(0) }
}
const settled = () => new Promise(setImmediate)

test('a mix opens, is put away and comes back', async () => {
  const { mix, lab, news } = start()
  mix.open(7)
  assert.deepEqual([lab.crossfader.slot('A').index, lab.crossfader.slot('B').index], [3, 7])
  assert.equal(mix.original, 'the scene before')
  await settled()
  assert.equal(page.focused, 'fader')
  news()

  lab.crossfader.seek(0.4)
  mix.sync()
  assert.ok(mix.blended)
  mix.open()
  assert.equal(mix.folded, true, 'the same button puts the controls away')
  assert.ok(news().includes('did mix'))
  assert.equal(page.focused, 'button')
  assert.equal(await mix.unfold(), mix.fader)
  assert.equal(mix.folded, false)
})

test('the three ways to end a mix', () => {
  const applied = start()
  applied.mix.open(7)
  applied.lab.crossfader.seek(1)
  applied.mix.sync()
  applied.mix.finish('apply')
  assert.deepEqual(
    [applied.lab.crossfader, applied.lab.index, applied.mix.original],
    [undefined, 7, undefined],
  )
  assert.ok(!applied.news().includes('cancelled'))

  const cancelled = start()
  const { single } = cancelled.shell.owners
  cancelled.mix.open(7)
  cancelled.mix.finish('cancel')
  assert.deepEqual(cancelled.news().slice(-2), ['apply the scene before', 'cancelled'])
  assert.equal(cancelled.shell.owners.single, single, 'it is the same scene again')

  // A snapshot from another version can be refused. The mix goes on then.
  const broken = start()
  broken.mix.open(7)
  broken.lab.broken = 'An old file'
  broken.mix.finish('cancel')
  assert.ok(broken.lab.crossfader)
  assert.match(broken.news().at(-1), /could not be restored/)
  assert.equal(broken.shell.edits.paused, false)
  // Without one, the first side is as it was.
  broken.mix.original = undefined
  broken.mix.finish('cancel')
  assert.deepEqual([broken.lab.crossfader, broken.lab.index], [undefined, 3])
})

test('a scene from the library goes to the side that waits for it', async () => {
  const { mix, lab, shell, fader, news } = start()
  assert.equal(mix.choose(9), false)
  mix.open(7)
  await settled()
  news()
  const choose = (side, from, by) =>
    mix.chooseEndpoint({ detail: side, currentTarget: by, composedPath: () => [from] })
  choose('B', new Focusable('a row in Explorer'), {})
  assert.deepEqual(news(), ['menu presets'])
  assert.equal(mix.choose(9), true)
  assert.equal(lab.crossfader.slot('B').index, 9)
  assert.deepEqual(news(), ['scrub', 'clear to'])
  assert.equal(mix.stopChoosing(), true)
  await settled()
  assert.equal(page.focused, 'a row in Explorer')
  assert.equal(mix.stopChoosing(), false, 'nobody waits any more')

  choose('A', fader, fader)
  mix.stopChoosing()
  assert.equal(page.focused, 'fader')
  choose('A', fader, fader)
  assert.equal(mix.stopChoosing(false), false)
  assert.equal(mix.picking, undefined)
  assert.equal(shell.owners.all.length, 3)
})

test('a mix that moves by itself waits behind a menu', () => {
  const { mix, shell, news } = start()
  mix.open(7)
  news()
  let steps = 0
  const moving = { moving: true, arrive: () => [], advance: () => ++steps }
  shell.interrupted = true
  mix.advance(moving, 1 / 60)
  assert.equal(steps, 0)
  shell.interrupted = false
  mix.advance(moving, 1 / 60)
  assert.equal(steps, 1)
  assert.deepEqual(news(), ['scrub'])
})

test('a performance score puts the mix aside and brings its edits back', () => {
  const { mix, lab, shell } = start()
  mix.open(7)
  const first = lab.crossfader
  shell.owners.loaded.set(first.slot('B'), { ...preset(7), flow: 42 })
  mix.suspend()
  assert.deepEqual([lab.crossfader, mix.suspended], [undefined, true])
  mix.open(7)
  mix.resume()
  assert.equal(mix.suspended, false)
  assert.equal(shell.owners.loaded.known(lab.crossfader.slot('B')).flow, 42)
})

test('an agent sweeps once the other scene can be shown', () => {
  const { mix, lab } = start()
  mix.open(7)
  const { crossfader, stage } = lab
  stage.waitingForPartner = true
  mix.moveTo(0.4)
  assert.equal(crossfader.moving, true, 'on its way to the place that was asked for')
  mix.sweep(3)
  crossfader.seconds = 8
  mix.advance(crossfader, 1 / 60)
  assert.equal(crossfader.seconds, 8, 'the sweep waits')

  stage.waitingForPartner = false
  mix.advance(crossfader, 1 / 60)
  assert.deepEqual([crossfader.seconds, crossfader.moving, crossfader.loop], [3, true, false])
  assert.ok(crossfader.position >= 0.4, 'it starts at that place')

  // Someone moves the mix before it could start.
  stage.waitingForPartner = true
  mix.moveTo(0.4)
  mix.sweep(5)
  crossfader.seek(0.7)
  stage.waitingForPartner = false
  mix.advance(crossfader, 1 / 60)
  assert.deepEqual([crossfader.seconds, crossfader.position], [3, 0.7])
})

test('an agent makes one scene of the place that it asked for', () => {
  const { mix, lab } = start()
  mix.open(7)
  lab.stage.waitingForPartner = true
  mix.moveTo(1)
  assert.notEqual(lab.crossfader.position, 1)
  mix.finishAsAsked('apply')
  assert.deepEqual([lab.crossfader, lab.index], [undefined, 7])
})

test('a side on screen plays on until its new scene can be shown', () => {
  const { mix, lab, news } = start()
  mix.open(7)
  mix.picking = 'A'
  news()
  const { requestBeside } = landscapes
  let building = true
  landscapes.requestBeside = () => () => building
  mix.choose(9)
  const near = lab.crossfader.slot('A')
  assert.deepEqual([near.index, near.before.index, news()], [9, 3, []], 'the picture is as it was')
  mix.advance(lab.crossfader, 1 / 60)
  assert.equal(near.before.index, 3)

  building = false
  mix.advance(lab.crossfader, 1 / 60)
  landscapes.requestBeside = requestBeside
  assert.equal(near.before, undefined)
  assert.deepEqual(news(), ['scrub', 'clear from'])
})

test('a blend that is applied goes on as a scene of its own', () => {
  const { mix, lab, shell, news } = start()
  mix.open(7)
  lab.crossfader.seek(0.4)
  mix.finish('apply')
  assert.ok(news().includes('settle'))
  assert.equal(shell.owners.single.edited, true)

  // A tour or a morph starts from the picture that is on screen.
  mix.open(7)
  lab.crossfader.seek(0.4)
  news()
  shell.tours.reset()
  assert.ok(!news().includes('settle'))
})

test('a saved mix that is still loading waits for a change of it too', () => {
  const { mix, lab, news } = start()
  mix.open(7)
  news()
  lab.switching = true
  lab.stage.scrubbing = false
  let asked = 0
  lab.prepareSwitch = () => asked++
  mix.sync()
  assert.deepEqual([asked, news()], [1, []], 'nothing is drawn yet')
  mix.sync('active')
  assert.deepEqual([asked, news()], [1, ['clear']])
})
