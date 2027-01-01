import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/src/ui/jump-line.ts'],
  bundle: true, platform: 'node', format: 'esm', write: false,
})
const { JumpLine, overtaken } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

test('closing a window cancels its jump even when nothing else opens', async () => {
  let cleared = 0
  const line = new JumpLine(() => cleared++)
  let release
  const ready = new Promise(resolve => { release = resolve })
  const visits = []
  const pending = line.run('orrery', async current => {
    await ready
    if (current()) visits.push('landed')
  })
  line.leave('orrery')
  assert.equal(overtaken({ id: 'orrery' }), true)
  assert.equal(cleared, 1, 'the ring is released before the editor arrives')
  release()
  await pending
  assert.deepEqual(visits, [])
  assert.equal(cleared, 1)
})

test('a queued jump cannot reopen a closed window', async () => {
  const line = new JumpLine()
  let release
  const first = line.run('designer', () => new Promise(resolve => { release = resolve }))
  let reopened = false
  const next = line.run('designer', async () => { reopened = true })
  line.leave('designer')
  release()
  await Promise.all([first, next])
  assert.equal(reopened, false)
})

test('closing an older window leaves the newer jump in charge', async () => {
  const line = new JumpLine()
  let release
  const ready = new Promise(resolve => { release = resolve })
  const visits = []
  const visit = id => line.run(id, async current => {
    await ready
    if (current()) visits.push(id)
  })
  const first = visit('designer')
  const next = visit('mixer')
  line.leave('designer')
  release()
  await Promise.all([first, next])
  assert.deepEqual(visits, ['mixer'])
})

test('an earlier load cannot release a second closed visit to the same window', async () => {
  const line = new JumpLine()
  const releases = []
  const visit = () => line.run('designer', () => new Promise(resolve => releases.push(resolve)))
  const first = visit()
  line.leave('designer')
  const second = visit()
  line.leave('designer')
  releases[0]()
  await first
  const stillClosed = overtaken({ id: 'designer' })
  releases[1]()
  await second
  assert.equal(stillClosed, true)
  assert.equal(overtaken({ id: 'designer' }), false)
})

test('an editor error releases the ring and the next visit can land', async () => {
  let cleared = 0
  const line = new JumpLine(() => cleared++)
  await assert.rejects(line.run('designer', async () => { throw new Error('load failed') }), /load failed/)
  assert.equal(cleared, 1)
  await line.run('designer', async current => assert.equal(current(), true))
  assert.equal(cleared, 2)
})
