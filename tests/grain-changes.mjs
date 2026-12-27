import assert from 'node:assert/strict'

// Render short attacks on either side of a control change. The source
// polarity identifies which part of the capture a note actually read.
export async function checkGrainChanges(page) {
  const result = await page.evaluate(async () => {
    const { defaults, audioNodes, createGrains, SoundMixer } = window.grainTools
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
        return (time, offset = 0.024) => pcm.getChannelData(0)[Math.round((time + offset) * rate)]
      }
      return { s, tap, player, hit, render, clip, ctx }
    }

    // An impulse at the midpoint is skipped by a reversal that's one
    // or three frames off the forward sample grid at 2x or 4x.
    async function impulse(audioPitch, audioReverse) {
      const end = audioPitch < 0
      const { hit, render, clip, ctx } = setup({ audioGrainLive: 0, audioPitch, audioReverse, audioPlayhead: end ? 100 : 0 }, {
        backwards(buffer) {
          const copy = ctx.createBuffer(2, buffer.length, rate)
          for (const ear of [0, 1]) copy.getChannelData(ear).set(buffer.getChannelData(ear).slice().reverse())
          return copy
        },
      })
      const speed = 2 ** (audioPitch / 12)
      const index = end ? clip.length - 1 - 0.024 * rate * speed : 0.024 * rate * speed
      for (const ear of [0, 1]) clip.getChannelData(ear).fill(0)[index] = 0.12
      hit(0.32)
      const read = await render()
      return read(0.32, 0.024 - (end === !!audioReverse ? 0 : 1 / rate))
    }

    async function queued(audioGrainLive, mode) {
      const { player, s, hit, render } = setup({ audioGrainLive })
      let stop
      const down = () => { stop = player.hold(s, 0) }
      const change = amount => {
        s.audioGrainLive = amount
        player.update(s)
      }
      const events = []
      if (mode === 'release') events.push([0.256, down])
      events.push([0.512, () => hit(0.704)])
      if (mode === 'press') events.push([0.56, down])
      if (mode === 'release') events.push([0.56, () => stop()])
      if (mode === 'switch' || mode === 'back') events.push([0.56, () => change(100 - audioGrainLive)])
      if (mode === 'back') events.push([0.624, () => change(audioGrainLive)])
      events.push([0.8, () => { stop?.(); hit(0.896) }])
      const read = await render(events)
      return { mode, audioGrainLive, queued: read(0.704), next: read(0.896) }
    }

    async function cancelRepeat(audioGrainLive) {
      const { player, s, hit, render, clip } = setup({
        audioGrainLive, audioGrainBurst: 0, audioGrainHold: 80, audioGrainRise: 5, audioPlayhead: 0,
      })
      for (const ear of [0, 1]) {
        const x = clip.getChannelData(ear)
        for (let i = 0; i < x.length; i++) x[i] = 0.12 * Math.sin(i * 2 * Math.PI * 440 / rate)
      }
      let stop
      const read = await render([
        [0.32, () => { stop = player.hold(s, 0) }],
        [0.512, () => hit(0.704)],
        [0.704, () => stop()],
      ])
      // The release lands exactly on the first frame of the queued repeat.
      return [read(0.328, 0.003), read(0.704, 0.003)]
    }

    async function partial(audioGrainLive) {
      const { player, s, render } = setup({ audioGrainLive, audioGrainRoll: 3, audioTempo: 40 })
      const read = await render([[0.432, () => player.pulse(s, 0, 0.383, 0.375, 0.432)]])
      return [0.432, 0.508, 0.633].map(time => read(time))
    }

    // Rain line rests on steps 3, 5 and 6. Listen on B, back on A,
    // then after releasing the original gesture during the lookahead.
    async function cross() {
      const ctx = new OfflineAudioContext(2, rate * 1.7, rate)
      const engine = new SoundMixer(ctx)
      const a = {
        ...patch, audioGrainFigure: 4, audioLevel: 60, audioMixGrainsSolo: 1,
        audioMixGrainsTapeA: -60, audioMixGrainsTapeB: -60, audioMixGrainsDry: 0,
        audioRoar: 50, audioSpray: 50, audioDrops: 0, audioEcho: 0, audioResponse: 0,
        audioRoot: 110, macroMap: [], routes: {}, flow: 14, freeze: 0,
      }
      const b = { ...a, audioRoot: 147 }
      const mix = {
        audioProgress: 0.01, side: 'A', reverse: false,
        shown: side => ({ settings: side === 'A' ? a : b }),
      }
      let stop
      const times = [0, 0.32, 0.448, 0.896, 1.36, 1.7]
      async function cue(i) {
        mix.audioProgress = i === 2 ? 1 : 0.01
        engine.update(14, 4, a, times[i], undefined, mix)
        if (i === 1) stop = engine.holdGrain(7)
        if (i === 4) stop()
        for (let t = times[i]; t < times[i + 1] - 1e-6; t += 0.04) engine.schedule(t)
        await engine.ready
      }
      await cue(0)
      const stops = times.slice(1, -1).map(t => ctx.suspend(t))
      const done = ctx.startRendering()
      for (const [i, pending] of stops.entries()) {
        await pending
        await cue(i + 1)
        await ctx.resume()
      }
      const x = (await done).getChannelData(0)
      engine.close()
      return [0.758, 1.258, 1.508].map(t => {
        const start = Math.round(t * rate)
        return x.subarray(start, start + 0.048 * rate).reduce((p, v) => Math.max(p, Math.abs(v)), 0)
      })
    }

    const attacks = [], rolls = [], cancelled = []
    for (const live of [0, 100]) {
      for (const mode of ['press', 'release', 'switch', 'back']) attacks.push(await queued(live, mode))
      rolls.push(await partial(live))
      cancelled.push(await cancelRepeat(live))
    }
    const impulses = []
    for (const pitch of [-24, -12, 0, 12, 24]) impulses.push([await impulse(pitch, 0), await impulse(pitch, 100)])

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
      attacks, rolls, cancelled, decks: await cross(), impulses, pending: await loading(false), ready: await loading(true),
      filling: await freeze(0.064), frozen: await freeze(0.24),
    }
  })
  for (const [first, repeat] of result.cancelled) {
    assert.ok(Math.abs(first) > 1e-5)
    assert.equal(repeat, 0)
  }
  for (const attack of result.attacks) {
    const expected = attack.mode === 'press' ? 0 : 0.117
    assert.ok(Math.abs(attack.queued - expected) < 0.001, JSON.stringify(attack))
    assert.ok(Math.abs(attack.next - 0.117) < 0.001, JSON.stringify(attack))
  }
  for (const [late, second, third] of result.rolls) {
    assert.equal(late, 0)
    assert.ok(Math.abs(second - 0.117 * 0.7) < 0.001 && Math.abs(third - 0.117 * 0.49) < 0.001)
  }
  const [onB, backOnA, after] = result.decks
  assert.ok(onB > 0.001 && backOnA > 0.001 && after < 1e-5, JSON.stringify(result.decks))
  for (const [forward, reverse] of result.impulses) {
    assert.ok(forward > 0.1 && Math.abs(forward - reverse) < 0.00001, JSON.stringify(result.impulses))
  }
  assert.ok(result.ready.every(value => value > 0.1))
  assert.deepEqual(result.pending, result.ready, 'A quick pause while loading lost a future grain')
  assert.ok(result.frozen > 0.1 && result.filling > 0.1, 'Frozen history includes paused input')
}
