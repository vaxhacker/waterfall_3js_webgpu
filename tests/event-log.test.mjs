import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { EventLog } from './src/sim/event-log'
      export { EventWatch } from './src/ui/event-watch'
      export { eventText, findEvents } from './src/ui/event-words'
    `,
    resolveDir: process.cwd(),
  },
  platform: 'node', bundle: true, format: 'esm', write: false, target: 'es2022',
})
const { EventLog, EventWatch, eventText, findEvents } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const messages = (log) => log.events.map(({ message }) => message)

test('an event that repeats counts up, and any other starts a line', () => {
  const log = new EventLog()
  let changes = 0
  log.addEventListener('change', () => changes++)
  log.add('Warning', 'Sound', 'Late', 'first', 1000)
  log.add('Warning', 'Sound', 'Late', '', 2000)
  assert.equal(log.events.length, 1)
  assert.deepEqual([log.events[0].count, log.events[0].since, log.events[0].at, log.events[0].detail], [2, 1000, 2000, 'first'])
  log.add('Error', 'Sound', 'Late', '', 3000)
  log.add('Error', 'Sound', 'Late', '', 90_000)
  assert.deepEqual(log.events.map(({ count }) => count), [2, 1, 1], 'another level or a minute later is another line')
  assert.equal(changes, 4)
})

test('the log keeps the newest events and shortens a huge one', () => {
  const log = new EventLog(3)
  for (const name of ['a', 'b', 'c', 'd']) log.add('Information', 'App', name)
  assert.deepEqual(messages(log), ['b', 'c', 'd'])
  assert.equal(new Set(log.events.map(({ id }) => id)).size, 3)
  log.add('Error', 'App', 'x'.repeat(9000), 'y'.repeat(9000))
  assert.ok(log.events.at(-1).message.length < 4100 && log.events.at(-1).detail.length < 4100)
})

test('events return after a reload, in front of the new ones', () => {
  const before = new EventLog(), after = new EventLog()
  before.add('Error', 'Graphics', 'Device lost')
  after.add('Information', 'App', 'Opened')
  after.restore(before.save())
  assert.deepEqual(messages(after), ['Device lost', 'Opened'])
  after.add('Information', 'App', 'Next')
  assert.deepEqual(after.events.map(({ id }) => id), [1, 2, 3])
  for (const bad of ['', '{', 'null', '{"a":1}', '[1,null,{"id":1,"level":"Fatal"}]']) after.restore(bad)
  assert.equal(after.events.length, 3)
})

test('the filter needs every word, in any part of the event', () => {
  const log = new EventLog()
  log.add('Error', 'Graphics', 'Device lost', 'NVIDIA')
  log.add('Information', 'Scene', 'Opened Niagara Falls')
  const find = (query, source = '') => messages({ events: findEvents(log.events, { query, source }) })
  assert.deepEqual(find('nvidia lost'), ['Device lost'])
  assert.deepEqual(find('nvidia niagara'), [])
  assert.deepEqual(find('', 'Scene'), ['Opened Niagara Falls'])
  assert.match(eventText(log.events[0]), /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d {2}Error {2}Graphics {2}Device lost\n {4}NVIDIA$/)
})

test('the watch logs what changed in the app and nothing twice', () => {
  const log = new EventLog()
  const state = { ready: false, adapter: 'WebGPU · test', scene: 'Havasu Falls', tour: undefined, mix: false, sound: 'off', fit: 5, stream: 'idle' }
  const watch = new EventWatch({ addController() {} }, () => ({ ...state }), log)
  const step = (patch) => {
    const from = log.events.length
    Object.assign(state, patch)
    watch.hostUpdated()
    watch.hostUpdated()
    return log.events.slice(from).map(({ message }) => message)
  }
  watch.starting('Starting graphics', 100)
  watch.starting('Loading terrain', 350)
  assert.deepEqual(step({}), [], 'nothing before the first picture')
  const [first, scene] = step({ ready: true })
  assert.match(first, /^First picture after/)
  assert.equal(scene, 'Opened Havasu Falls')
  assert.match(log.events[0].detail, /Starting graphics: 250 ms/)
  assert.deepEqual(step({ scene: 'Niagara Falls' }), ['Opened Niagara Falls'])
  assert.deepEqual(step({ sound: 'starting' }), [])
  assert.deepEqual(step({ sound: 'running' }), ['Sound on'])
  assert.deepEqual(step({ tour: 'One Heat' }), ['Started One Heat'])
  assert.deepEqual(step({ tour: 'Colourfast', mix: true }), ['Left One Heat', 'Started Colourfast', 'Started an A/B mix'])
  assert.deepEqual(step({ tour: undefined, mix: false }), ['Left Colourfast', 'Ended the A/B mix'])
  assert.deepEqual(step({ fit: 4 }), ['Auto fit lowered the quality'])
  assert.deepEqual(step({ stream: 'retrying' }), ['The connection broke. Reconnecting'])
  assert.equal(log.events.at(-1).level, 'Warning')
  watch.failed('Graphics device lost.')
  assert.deepEqual([log.events.at(-1).level, log.events.at(-1).detail], ['Error', 'WebGPU · test'])
})
