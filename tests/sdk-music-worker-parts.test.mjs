// What a worker sends back besides the sound of an instrument, and how much at once.
//
// Abyssal Engine never renders on the page. Everything else in its chain then comes from
// the worker as well: what the panels of its neighbours draw, and how many passes a loop
// has. All of that has to be the same as if the page had rendered the chain in one go.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bundle } from './transport/sound-desk.mjs'
import { channel, microtasks, workerDesk } from './transport/worker-desk.mjs'

const api = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { deviceBank } from '@waterfallmusic/sdk/devices/bank'
  export { channelRenderer } from '@waterfallmusic/sdk/devices/audio'
  export { notebookOf, slotKey } from '@waterfallmusic/sdk/devices/types'
  export { MusicTransport, renderParts } from '@waterfallmusic/sdk/transport'
`)
const stage = t => workerDesk(t, api)
const MiB = 1024 * 1024

// The devices whose panels draw what the last render did.
for (const id of ['cirrusbay', 'driftbank', 'frostmill', 'onewave', 'phasewell', 'stillroom'])
  test('the panel of ' + id + ' beside Abyssal Engine gets what the worker rendered', async t => {
    const desk = stage(t)
    const { s, song, transport } = desk
    desk.add()
    // Some of these are effects, and need a sound in front of them.
    s.editChain(channel, { add: id })
    s.setStep(channel, 1, { note: 48, velocity: 100 })
    await desk.play()
    desk.turn({ v31: 60 })
    await desk.serve()
    desk.settle()
    assert.equal(transport.missing, undefined)
    const notes = api.notebookOf(id, song.clips.events)
    const slot = api.slotKey({ channel, copy: 0 })
    const fetched = notes.get(slot)
    assert.ok(fetched, 'the page has a note')
    // A render on the page writes the note anew.
    notes.clear()
    api.renderParts(song, true)
    assert.deepEqual(fetched, notes.get(slot))
  })

test('a panel shows the new pass when its sound takes over, and not before', async t => {
  const desk = stage(t)
  const shown = []
  t.mock.method(api.deviceBank.get('abyssal'), 'panelClock', patch => shown.push(patch.v31))
  desk.add()
  await desk.play()
  shown.length = 0
  // A receiver on the same channel, so the page plans the whole song and not one channel.
  desk.turn({ v31: 80 })
  desk.song.receive('Wf33', channel)
  await desk.wait(0.3)
  assert.ok(desk.due.length, 'the worker still renders')
  assert.deepEqual(shown, [], 'the old sound still plays')
  await desk.serve()
  desk.settle()
  assert.equal(shown.at(-1), 80)
  assert.ok(desk.level() > 0.79)
})

test('a panel turns with the fade to its sound, and once', async t => {
  const desk = stage(t)
  const { s, ctx, transport } = desk
  const shown = []
  t.mock.method(api.deviceBank.get('abyssal'), 'panelClock', patch => shown.push(patch.v31))
  desk.add()
  s.editChain(2, { add: 'legowelt' })
  s.setStep(2, 1, { note: 36, velocity: 100 })
  await desk.play()
  shown.length = 0
  desk.turn({ v31: 80 })
  await desk.wait(0.05)
  for (const reply of desk.due.splice(0)) reply()
  await microtasks()
  // The page has the sound and has booked its fade a few milliseconds ahead.
  const { change } = transport.stopVoice
  assert.ok(ctx.currentTime < change)
  desk.run(change - 0.001)
  assert.deepEqual(shown, [], 'the old sound still plays')
  desk.run(change + 0.02)
  assert.deepEqual(shown, [80])
  // A note on another track needs a new plan, in which this channel stays as it is.
  s.setStep(2, 5, { note: 38, velocity: 90 })
  await desk.serve()
  desk.settle()
  assert.deepEqual(shown, [80], 'an edit elsewhere leaves the panel in its round')
  // With Play the clock starts from the top, and so does the panel.
  transport.stop()
  await desk.play()
  assert.deepEqual(shown, [80, 80])
})

// Both effects go on into the next pass, so the loop first has passes of its own.
for (const effect of ['frostmill', 'stillroom'])
  test('WF-33 with ' + effect + ' is the same in Play as in a file', async t => {
    const desk = stage(t)
    const { s, song, transport } = desk
    // The real receiver, in place of the clicks of the desk.
    song.receiver.render.mock.restore()
    desk.add()
    // Echoes that are still to come when the loop starts again.
    desk.turn({ repeats: 1, echo: 8 })
    s.clock(240, 8)
    s.setBars(1)
    song.receive('Wf33', channel)
    s.setStep(channel, 1, { note: 53, velocity: 100 })
    s.setStep(channel, 6, { note: 60, velocity: 110 })
    s.editChain(channel, { add: effect })
    s.editChain(channel, { configure: effect, patch: { repeats: 1 } })
    await desk.play()
    await desk.serve()
    const file = api.renderParts(song, true).voices
    assert.deepEqual(transport.rendered.voices.map(part => part.source).sort(), ['Synth', 'Wf33'])
    for (const part of transport.rendered.voices) {
      const whole = file.find(({ source }) => source === part.source)
      assert.equal(part.prefix, whole.prefix)
      assert.equal(part.opening, whole.opening)
      assert.equal(part.buffer.length, whole.buffer.length)
      for (const side of [0, 1])
        assert.deepEqual(part.buffer.getChannelData(side), whole.buffer.getChannelData(side))
    }
  })

test('long sounds come one after another', async t => {
  const desk = stage(t)
  const { s, transport, due, sent } = desk
  desk.add()
  s.setChannel(4, { volume: 127, expression: 127 })
  s.editChain(4, { add: 'abyssal' })
  // 144 seconds, and both an opening and a pass that repeats.
  s.clock(40, 24)
  s.setBars(16)
  await desk.play()
  await desk.serve()
  sent.length = 0
  desk.turn({ v31: 76 })
  s.editChain(4, { configure: 'abyssal', patch: { v31: 40 } })
  for (let i = 0; i < 2; i++) {
    await desk.wait(0.05)
    assert.equal(due.length, 1, 'renders on their way')
    due.shift()()
    assert.ok(sent[i].bytes > 64 * MiB)
  }
  await desk.serve()
  desk.settle()
  assert.equal(transport.missing, undefined)
  assert.deepEqual(sent.flatMap(({ channels }) => channels).sort(), [channel, 4])
  assert.ok(Math.abs(desk.level() - 0.76) < 1e-6)
  assert.equal(desk.count.page, 0)
})

test('a sound that is far too long is refused before it takes any memory', async t => {
  const desk = stage(t)
  desk.add()
  await desk.play()
  const { worker } = desk.count
  desk.turn({ v31: 70 })
  await desk.wait(0.05)
  // No song gets here by itself: the longest takes 141 MiB. At 20 minutes for one pass it
  // would be 440 MiB, and the limit is 256.
  for (const job of desk.sent.at(-1).jobs) job.seconds = 1200
  for (const reply of desk.due.splice(0)) reply()
  await desk.wait(0.05)
  assert.equal(desk.count.worker, worker, 'nothing was rendered')
  assert.equal(desk.count.page, 0, 'the page does not take over')
  assert.match(desk.transport.error, /choose fewer bars/)
})
