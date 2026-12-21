import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
const { outputFiles } = await build({
  entryPoints: ['src/sim/voice-rack.ts'],
  format: 'esm',
  platform: 'node',
  bundle: true,
  write: false,
})
const { createVoiceRack } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

function suite() {
  const history = []
  const ctx = { currentTime: 0 }
  const factory = ({ ctx }, destination) => {
    history.push(['created', destination])
    return {
      update(s, t) {
        history.push(['update', s.audioSteel, t])
      },
      pulse(_s, step, when, tick) {
        history.push(['pulse', step, when, tick])
      },
      schedule(_s, a, b) {
        history.push(['schedule', a, b])
      },
      play(n, v) {
        history.push(['play', n, v])
      },
      read() {
        return { time: ctx.currentTime }
      },
      silence() {
        history.push(['silence'])
      },
      close() {
        history.push(['close'])
      },
    }
  }
  const rack = createVoiceRack(
    { ctx },
    { Steel: 'channel 1', Didgeridoo: 'channel 2' },
    { Steel: factory, Didgeridoo: factory },
  )
  return { rack, ctx, history }
}

test('instrument editors never create sound, new voices enter their own strip and retire on the audio clock', async () => {
  const { rack, ctx, history } = suite()
  const mute = { audioSteel: 0, audioDidgeridoo: 0 }
  rack.update(mute, 2147)
  rack.play('Steel', 0, 1)
  assert.equal(rack.read('Steel'), undefined)
  assert.deepEqual(history, [])
  rack.update({ ...mute, audioDidgeridoo: 3 }, 12)
  rack.update({ ...mute, audioSteel: 9 }, 13)
  await rack.ready
  assert.deepEqual(
    history.filter(([event]) => event === 'created'),
    [
      ['created', 'channel 2'],
      ['created', 'channel 1'],
    ],
  )
  ctx.currentTime = 0.499
  rack.update(mute, 1000)
  assert.deepEqual(rack.read('Didgeridoo'), { time: 0.499 })
  ctx.currentTime = 0.5
  rack.update({ ...mute, audioSteel: 20 }, 0)
  assert.equal(rack.read('Didgeridoo'), undefined)
  assert.equal(rack.read('Steel').time, 0.5)
  assert.equal(history.filter(([ev]) => ev === 'created').length, 2)
  ctx.currentTime = 1.01
  rack.update(mute, 4)
  // More than half a second elapsed before this edit reached the rack.
  // The sounding voice must receive the edit and finish its release.
  assert.deepEqual(history.at(-1), ['update', 0, 4])
  assert.equal(rack.read('Steel').time, 1.01)
  ctx.currentTime = 1.509
  rack.update(mute, 4)
  assert.equal(rack.read('Steel').time, 1.509)
  ctx.currentTime = 1.511
  rack.update(mute, 4)
  assert.equal(history.filter(([ev]) => ev === 'close').length, 2)
  assert.equal(rack.read('Steel'), undefined)
})
test('deck clocks retain swing timing and exclude late play, schedule and pause calls after disposal', () => {
  const { rack, history } = suite()
  const s = { audioSteel: 21 }
  rack.update(s, 137)
  rack.pulse(s, 16, 2.771, 0.13)
  rack.schedule(s, 2.74, 2.88)
  rack.play('Steel', 3, 2)
  rack.play('Steel', 4, NaN)
  rack.play('Steel', NaN, 1)
  rack.play('Steel', 0, 0)
  rack.play('Didgeridoo', 0, 1)
  rack.silence()
  rack.silence()
  rack.schedule(s, 5, 6)
  rack.pulse(s, 17, 3, 0.12)
  rack.play('Steel', 3, 1)
  assert.equal(rack.read('Steel'), undefined)
  rack.update(s, 139)
  rack.play('Steel', 2, 0.1)
  rack.close()
  rack.close()
  rack.update(s, 170)
  rack.play('Steel', 3, 0.4)
  assert.deepEqual(history, [
    ['created', 'channel 1'],
    ['update', 21, 137],
    ['pulse', 16, 2.771, 0.13],
    ['schedule', 2.74, 2.88],
    ['play', 3, 1],
    ['silence'],
    ['update', 21, 139],
    ['play', 2, 0.1],
    ['close'],
  ])
})
