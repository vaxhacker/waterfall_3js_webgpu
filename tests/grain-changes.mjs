import assert from 'node:assert/strict'

// Render short attacks on either side of a control change. The source
// polarity identifies which part of the capture a note actually read.
export async function checkGrainChanges(page) {
  const result = await page.evaluate(async () => {
    const { defaults, audioNodes, createGrains } = window.grainTools
    const rate = 48000
    const patch = {
      ...defaults, audioGrains: 75, audioGrainLive: 100, audioGrainFreeze: 1, audioGrainHistory: 200,
      audioGrainSize: 48, audioGrainBurst: 100, audioGrainFigure: 0, audioGrainStride: 1,
      audioGrainRoll: 1, audioTempo: 60, audioSpread: 0, audioReverse: 0, audioPlayhead: 30,
      audioPitch: 0, audioResonance: 0,
    }
    function setup(settings = {}, library = {}) {
      const s = { ...patch, ...settings }
      const ctx = new OfflineAudioContext(2, rate, rate)
      const tap = ctx.createConstantSource()
      tap.offset.value = 0.12
      tap.start()
      const clip = ctx.createBuffer(2, rate, rate)
      for (const ear of [0, 1]) clip.getChannelData(ear).fill(0.12)
      const player = createGrains(audioNodes(ctx), tap, ctx.destination, () => clip, library)
      player.update(s)
      const hit = time => player.pulse(s, 0, time, 0.25)
      async function render(events = []) {
        await player.ready
        const stops = events.map(([time]) => ctx.suspend(time))
        const done = ctx.startRendering()
        for (const [i, stop] of stops.entries()) {
          await stop
          events[i][1]()
          await player.ready
          await ctx.resume()
        }
        const pcm = await done
        player.close()
        return time => pcm.getChannelData(0)[Math.round((time + 0.024) * rate)]
      }
      return { s, tap, player, hit, render, clip, ctx }
    }

    // An impulse at the midpoint is skipped by a reversal that's one
    // or three frames off the forward sample grid at 2x or 4x.
    async function impulse(audioPitch, audioReverse) {
      const { hit, render, clip, ctx } = setup({ audioGrainLive: 0, audioPitch, audioReverse, audioPlayhead: 0 }, {
        backwards(buffer) {
          const copy = ctx.createBuffer(2, buffer.length, rate)
          for (const ear of [0, 1]) copy.getChannelData(ear).set(buffer.getChannelData(ear).slice().reverse())
          return copy
        },
      })
      const speed = 2 ** (audioPitch / 12)
      for (const ear of [0, 1]) clip.getChannelData(ear).fill(0)[0.024 * rate * speed] = 0.12
      hit(0.32)
      const read = await render()
      return read(0.32 - (audioReverse ? 1 / rate : 0))
    }
    const impulses = []
    for (const pitch of [0, 12, 24]) impulses.push([await impulse(pitch, 0), await impulse(pitch, 100)])

    async function loading(wait) {
      const { player, s, hit, render } = setup({ audioGrainHistory: 100 })
      hit(0.192)
      if (wait) await player.ready
      player.pause()
      player.update(s)
      hit(0.384)
      const read = await render()
      return [read(0.192), read(0.384)]
    }

    async function freeze(time) {
      const { player, s, tap, hit, render } = setup()
      tap.offset.setValueAtTime(-0.24, time).setValueAtTime(0.12, 0.448)
      const read = await render([
        [time, () => player.pause()],
        [0.448, () => player.update(s)],
        [0.704, () => hit(0.768)],
      ])
      return read(0.768)
    }

    return {
      impulses, pending: await loading(false), ready: await loading(true),
      filling: await freeze(0.064), frozen: await freeze(0.24),
    }
  })
  for (const [forward, reverse] of result.impulses) {
    assert.ok(forward > 0.1 && Math.abs(forward - reverse) < 0.00001, JSON.stringify(result.impulses))
  }
  assert.ok(result.ready.every(value => value > 0.1))
  assert.deepEqual(result.pending, result.ready, 'A quick pause while loading lost a future grain')
  assert.ok(result.frozen > 0.1 && result.filling > 0.1, 'Frozen history includes paused input')
}
