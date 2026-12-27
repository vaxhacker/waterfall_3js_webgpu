import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tabletRendered } from './phone-browser.mjs'
import { reportPhoneSteps } from './phone-progress.mjs'

function fixture() {
  let time = 0
  const timers = new Set()
  const rows = []
  const options = {
    now: () => time,
    write: (tag, row) => {
      assert.equal(tag, 'Phone check')
      rows.push(row)
    },
    every: (tick, ms) => {
      assert.equal(ms, 30000)
      assert.equal(timers.size, 0)
      const token = { tick, unref: () => { token.unrefed = true } }
      timers.add(token)
      return token
    },
    cancel: (token) => assert.ok(timers.delete(token)),
  }
  function wait() {
    time += 30000
    for (const timer of timers) {
      assert.ok(timer.unrefed)
      timer.tick()
    }
  }
  return { rows, options, timers, wait }
}

test('phone reports name the outstanding action and reset its elapsed time on actual progress', async () => {
  const { options, rows, wait, timers } = fixture()
  const value = await reportPhoneSteps(async (begin) => {
    wait()
    begin('capture Caldera')
    wait()
    wait()
    begin('rotate to landscape')
    return 7
  }, options)
  assert.equal(value, 7)
  assert.equal(timers.size, 0)
  wait()
  assert.deepEqual(rows.map(({ step, status, stepMs, totalMs }) => [step, status, stepMs, totalMs]), [
    ['start server', 'started', 0, 0],
    ['start server', 'waiting', 30000, 30000],
    ['start server', 'finished', 30000, 30000],
    ['capture Caldera', 'started', 0, 30000],
    ['capture Caldera', 'waiting', 30000, 60000],
    ['capture Caldera', 'waiting', 60000, 90000],
    ['capture Caldera', 'finished', 60000, 90000],
    ['rotate to landscape', 'started', 0, 90000],
    ['rotate to landscape', 'finished', 0, 90000],
  ])
})

for (const mode of ['throw', 'reject']) {
  test(`phone reports preserve the original failure and cancel timers on ${mode}`, async () => {
    const { options, rows, timers, wait } = fixture()
    const error = new Error('original failure')
    await assert.rejects(reportPhoneSteps((begin) => {
      begin('touch zoom')
      wait()
      if (mode === 'throw') throw error
      return Promise.reject(error)
    }, options), (reason) => reason === error)
    assert.equal(timers.size, 0)
    wait()
    assert.deepEqual(rows.at(-1), { step: 'touch zoom', status: 'failed', stepMs: 30000, totalMs: 30000 })
    assert.equal(rows.some(row => row.step === 'touch zoom' && row.status === 'finished'), false)
  })
}

function tablet(detail, finish = () => {}) {
  const lab = { ready: true, dirty: false, device: { queue: { onSubmittedWorkDone: () => finish(app) } } }
  const app = { lab }
  const root = { querySelector: () => app }
  const timeline = { getEntriesByName: () => detail === undefined ? [] : [{ detail }] }
  return { app, check: () => tabletRendered({ root, timeline }) }
}

test('tablet waits for the material mark and any queued redraw', async () => {
  assert.equal(await tablet().check(), false)
  const pending = tablet(0xfff, () => assert.fail('No fence before the draw'))
  pending.app.lab.dirty = true
  assert.equal(await pending.check(), false)
  assert.equal(await tablet(0xfff, app => { app.lab.dirty = true }).check(), false)
  assert.equal(await tablet(0x1fff).check(), true)
})

test('a final incomplete atlas reports the missing layers even when a redraw is pending', async () => {
  const failed = tablet(0x7fe, () => assert.fail('A failed texture cannot reach the fence'))
  failed.app.lab.dirty = true
  await assert.rejects(failed.check(), /Missing compact layers 0, 11 \(mask 0x801\)/)
})

test('tablet fails on an opening error or a device change during readback', async () => {
  const failed = tablet()
  failed.app.error = 'shader error'
  await assert.rejects(failed.check(), /shader error/)
  await assert.rejects(tablet(0xfff, app => { app.error = 'device lost' }).check(), /device lost/)
  await assert.rejects(tablet(0xfff, app => { app.lab.device = {} }).check(), /device changed/)
})
