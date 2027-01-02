// What one strip plays while its sounds change places, see strip-players.ts.
//
// The channel worker in these tests answers late, or not at all. Meanwhile the song is
// muted, looped, retimed or edited once more. Each test listens at the strip: for a hole,
// for two sounds on top of each other, and for a sound that should be gone. Steady tones
// stand in for the instrument, because any change in their level is a fault.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate as nextTurn } from 'node:timers/promises'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { bundle, rate, Sound } from './transport/sound-desk.mjs'
import { channel, microtasks, workerDesk } from './transport/worker-desk.mjs'

const api = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { deviceBank } from '@waterfallmusic/sdk/devices/bank'
  export { channelRenderer } from '@waterfallmusic/sdk/devices/audio'
  export { hearTakes, likeness } from '@waterfallmusic/sdk/loop-audio'
  export { MusicTransport, renderParts } from '@waterfallmusic/sdk/transport'
`)
const stage = (t, synth) => workerDesk(t, api, synth)
/** One key is heard on the left and the other on the right. Such tones never cancel out,
 * so the level of a fade with equal power stays where it was. */
const [west, east] = [36, 43]
const sides = ({ key, v31 }, { left, right }) => {
  left.fill(key === east ? 0 : v31 / 100)
  right.fill(key === east ? v31 / 100 : 0)
}
/** The level of both sides together, sample by sample. */
function power({ ctx, song }, from, to = ctx.currentTime) {
  const [left, right] = ctx.listen(song.destination(channel), from, to)
  return left.map((x, i) => Math.hypot(x, right[i]))
}
const lowest = sound => sound.reduce((a, b) => Math.min(a, b), Infinity)
const highest = sound => sound.reduce((a, b) => Math.max(a, b), 0)
/** Half a decibel under 0.5, the level of most tones here. */
const nearly = 0.47

test('a sound is free once its fade is over', async t => {
  setFlagsFromString('--expose-gc')
  const collect = runInNewContext('gc')
  const desk = stage(t)
  const { ctx } = desk
  desk.add()
  await desk.play()
  const old = []
  for (let v31 = 60; v31 < 68; v31++) {
    old.push(new WeakRef(ctx.players.at(-1).buffer))
    desk.turn({ v31 })
    await desk.serve()
    desk.settle()
    // A browser reports the end of a player, and then drops it.
    for (const player of ctx.players) if (player.end <= ctx.currentTime) player.onended?.()
    ctx.players = ctx.players.filter(player => player.end > ctx.currentTime)
  }
  // The mocks of the desk note every call with its stack, which holds on to the players.
  const { schedule, close } = api.TestGates.prototype
  for (const { mock } of [schedule, close, desk.song.receiver.render, desk.song.update, performance.now])
    mock.resetCalls()
  // A WeakRef holds on until the end of the turn that made it.
  for (let i = 0; i < 4; i++) { await nextTurn(); collect() }
  assert.equal(ctx.players.length, 1)
  assert.equal(old.filter(ref => ref.deref()).length, 0, 'sounds of earlier edits that are still in memory')
})

const other = 4
const silences = {
  Mute: s => s.setChannel(channel, { mute: true }),
  'Solo on another track': s => s.setChannel(other, { solo: true }),
  'taking it out': s => s.editChain(channel, { remove: 'abyssal' }),
  Bypass: s => s.editChain(channel, { bypass: 'abyssal', off: true }),
}
for (const [name, silence] of Object.entries(silences))
  test(name + ' is heard at once while two strips wait for a worker', async t => {
    const desk = stage(t)
    const { s, song, ctx } = desk
    desk.add()
    s.setChannel(other, { volume: 127, expression: 127 })
    s.editChain(other, { add: 'abyssal' })
    s.editChain(other, { configure: 'abyssal', patch: { v31: 50 } })
    song.routeAudio(channel, 'Falls')
    song.routeAudio(other, 'Bells')
    await desk.play()
    desk.turn({ v31: 70 })
    s.editChain(other, { configure: 'abyssal', patch: { v31: 40 } })
    await desk.wait(0.05)
    assert.ok(desk.due.length, 'a worker has the edit')
    const now = ctx.currentTime
    silence(s)
    await desk.wait(0.5)
    // Two render quanta and a fade of 6 ms.
    assert.equal(highest(desk.hear(now + 0.0125)), 0)
    const beside = ctx.listen('Bells', now - 0.01, ctx.currentTime, 1)[0]
    assert.ok(lowest(beside) > 0.49, 'the other strip plays on')
    await desk.serve()
    desk.settle()
    assert.equal(desk.level(), 0)
    assert.equal(desk.count.page, 0)
    assert.equal(desk.transport.error, '')
  })

test('a new loop range is heard while a worker is still busy', async t => {
  // The sound says the place in the song, which is 8 seconds long, from 0 to 1.
  const song = 8 * rate
  const desk = stage(t, (_, { left, right }) => {
    for (let i = 0; i < left.length; i++) left[i] = right[i] = (i % song) / song
  })
  const { s, transport, ctx } = desk
  desk.add()
  await desk.play()
  desk.run(transport.start + 3.1)
  s.setStep(channel, 3, { note: 60, velocity: 100 })
  // Steps 24 and 25 of 64. Without the range the song would be past step 40 by then.
  transport.setLoopRange({ start: 24, length: 2 })
  const inRange = seconds => {
    const sound = desk.hear(ctx.currentTime - seconds)
    assert.ok(lowest(sound) > 23 / 64, 'level ' + lowest(sound))
    // At the turn the sound blends with what comes before the range, at equal power.
    assert.ok(highest(sound) < (26 / 64) * Math.SQRT2, 'level ' + highest(sound))
  }
  await desk.wait(2.2)
  assert.ok(transport.missing, 'the worker has not answered')
  inRange(0.1)
  inRange(0.6)
  await desk.serve()
  await desk.wait(0.5)
  inRange(0.3)
  assert.equal(desk.count.page, 0)
})

const longer = {
  'Loop is switched on': ({ transport }) => { transport.loop = true },
  'the song gets more bars': ({ s }) => s.setBars(8),
}
for (const [name, extend] of Object.entries(longer))
  test('the sound goes on past the old end when ' + name + ' shortly before it', async t => {
    const desk = stage(t)
    const { s, transport, ctx } = desk
    desk.add()
    transport.loop = false
    await desk.play()
    const end = transport.start + s.seconds
    desk.run(end - 0.2)
    extend(desk)
    await desk.wait(0.45)
    assert.ok(transport.playing && transport.missing, 'the song is past its old end without an answer')
    await desk.serve()
    desk.settle()
    assert.ok(lowest(desk.hear(end - 0.2, ctx.currentTime)) > nearly)
    assert.equal(desk.count.page, 0)
  })

for (const [name, into] of Object.entries({ 'just before': -0.01, 'in the middle of': 0.003 }))
  test('another tempo ' + name + ' a hand-over makes no hole', async t => {
    const desk = stage(t, sides)
    const { s, transport, ctx } = desk
    desk.add()
    desk.turn({ key: west })
    await desk.play()
    desk.run(1.4)
    desk.turn({ key: east })
    await desk.wait(0.05)
    for (const reply of desk.due.splice(0)) reply()
    await microtasks()
    desk.run(Math.max(ctx.currentTime, transport.stopVoice.change + into))
    const now = ctx.currentTime
    s.clock(110, 16)
    await desk.wait(0.2)
    assert.ok(lowest(power(desk, now)) > nearly)
    await desk.serve()
    desk.settle()
    const [left, right] = ctx.listen(desk.song.destination(channel), ctx.currentTime - 0.01, ctx.currentTime)
    assert.equal(highest(left), 0, 'the old sound is gone')
    assert.ok(Math.abs(lowest(right) - 0.5) < 1e-6)
    assert.equal(desk.count.page, 0)
  })

test('an edit in the middle of a fade does not add up with the sound that goes', async t => {
  const desk = stage(t, sides)
  const { transport } = desk
  desk.add()
  desk.turn({ key: west })
  await desk.play()
  const answer = async () => {
    await desk.wait(0.05)
    for (const reply of desk.due.splice(0)) reply()
    await microtasks()
  }
  // West fades over to east in 60 ms. East then has to make room for west again, whose
  // first sound is still on its way out.
  desk.turn({ key: east })
  await answer()
  const first = transport.stopVoice.change
  desk.turn({ key: west, v31: 51 })
  await microtasks()
  // The next sound is ready 10 ms into the fade.
  desk.run(first - 0.006)
  for (const reply of desk.due.splice(0)) reply()
  await microtasks()
  await answer()
  await desk.serve()
  desk.settle()
  const sound = power(desk, first - 0.02, first + 0.2)
  // Two sounds that are alike add up to 1.9 dB more at worst on a curve of equal power.
  // With a new one at full level beside the old one it was 4 dB.
  assert.ok(highest(sound) < 0.51 * 10 ** (2 / 20), 'level ' + highest(sound))
  assert.ok(lowest(sound) > 0.5 * 10 ** (-1 / 20), 'level ' + lowest(sound))
})

// Each move takes back the one before, with every fade that it had booked.
for (const [name, lengths] of Object.entries({ once: [32], 'three times': [32, 16, 32] }))
  test('a loop that moves ' + name + ' just before a fade has both of its sounds leave', async t => {
    const desk = stage(t, sides)
    const { transport, ctx } = desk
    desk.add()
    desk.turn({ key: west })
    await desk.play()
    desk.turn({ key: east })
    await desk.wait(0.05)
    for (const reply of desk.due.splice(0)) reply()
    await microtasks()
    // West goes over to east in 60 ms from here on.
    const { change } = transport.stopVoice
    desk.run(change - 0.01)
    assert.ok(ctx.currentTime < change - 0.009, 'the fade is still to come')
    for (const length of lengths) {
      transport.setLoopRange({ start: 0, length })
      ctx.currentTime += 0.002
    }
    // The page is busy from now on, so no timer helps out.
    ctx.currentTime = change + 0.1
    const sound = power(desk, change - 0.02, change + 0.08)
    // While west still was at 97% the new east came in at full level, which is 3 dB more.
    assert.ok(highest(sound) < 0.5 * 10 ** (2 / 20), 'level ' + highest(sound))
    // All of them change places over the rest of the 60 ms. By calculation that loses 1.04 dB
    // at worst. Within 6 ms it was 3 dB, as west is hardly lower yet when the loop moves.
    assert.ok(lowest(sound) > 0.5 * 10 ** (-1.2 / 20), 'level ' + lowest(sound))
    desk.run(ctx.currentTime + 0.1)
    const [left, right] = ctx.listen(desk.song.destination(channel), ctx.currentTime - 0.01, ctx.currentTime)
    assert.equal(highest(left), 0, 'west is gone')
    assert.ok(Math.abs(lowest(right) - 0.5) < 1e-6)
  })

test('two sounds are compared as they will play, round the end of their loop', () => {
  // One second each. They share the last tenth and have nothing in common before it.
  const tone = (pitch, i) => Math.sin((2 * Math.PI * pitch * i) / rate)
  const take = pitch => {
    const buffer = new Sound({ length: rate })
    for (const side of buffer.sides)
      for (let i = 0; i < rate; i++) side[i] = tone(i < 0.9 * rate ? pitch : 200, i)
    return { buffer, at: 0, offset: 0, loop: { from: 0, to: 1 } }
  }
  const [one, other] = [take(300), take(437)]
  // The 60 ms of a fade that begins 10 ms before the end.
  const [end, length] = [0.01 * rate, 0.06 * rate]
  const hear = (...takes) => api.hearTakes(takes, 0.99, length)
  const [heard] = hear(one)
  const [samples] = one.buffer.sides
  assert.deepEqual(heard.subarray(0, end), samples.subarray(rate - end))
  assert.deepEqual(heard.subarray(end), samples.subarray(0, length - end))
  assert.ok(api.likeness(hear(one), hear(one)) > 0.999)
  assert.ok(api.likeness(hear(one), hear(other)) < 0.5, 'the last 60 ms of both would be the same')
  // It also listens on into the next sound of a chain.
  const [chain] = hear({ ...one, until: 1 }, { ...other, at: 1 })
  assert.deepEqual(chain.subarray(0, end), samples.subarray(rate - end))
  assert.deepEqual(chain.subarray(end), other.buffer.sides[0].subarray(0, length - end))
})
