import assert from 'node:assert/strict'
import { test } from 'node:test'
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
