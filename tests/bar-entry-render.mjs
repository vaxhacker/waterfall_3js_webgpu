import assert from 'node:assert/strict'

// Capture the Strata and Brïn Éo inlets before mixer latency or shared tails.
// Markers are on the audio clock. No live speaker, microphone or GPU is used.
export async function checkBarEntry(page, source) {
  const report = await page.evaluate(async source => {
    const { createStudio, audioDefaults, FallsAudio } =
      await import(`data:text/javascript;base64,${btoa(unescape(encodeURIComponent(source)))}`)
    const rate = 32000 // one 128-sample render quantum is 4 ms
    const scene = {
      ...audioDefaults, audioTempo: 120, audioSwing: 47, audioDrops: 0,
      audioBrinBowsAttack: .1, audioBrinEnter: 1, audioPadEnter: 1,
    }
    const off = new FallsAudio()
    off.update(1, 1, false, { ...scene, audioBrin: 74, audioPad: 81 })
    const closed = off.state === 'off' && !off.output && !off.readVoice('Strata') && !off.readVoice('Brin')

    async function render(length, commands, ranges) {
      const ctx = new OfflineAudioContext(4, length * rate, rate)
      const merger = ctx.createChannelMerger(4)
      merger.connect(ctx.destination)
      const pair = ['Strata', 'Brin'].map((id, i) => {
        const studio = createStudio(ctx, ctx.createGain())
        const split = ctx.createChannelSplitter(2)
        studio.inputs[id === 'Strata' ? 'Drone' : 'Brin'].connect(split)
        for (let ear = 0; ear < 2; ear++) split.connect(merger, ear, i * 2 + ear)
        studio.update(1, 1, scene, 0)
        return { id, studio, key: i ? 'audioBrin' : 'audioPad', score: scene }
      })
      await Promise.all(pair.map(({ studio }) => studio.ready))
      const frames = []
      let next = .1
      let paused = false
      let rendering
      function fill(until) {
        if (paused) return
        while (next < until) {
          for (const { studio } of pair) studio.schedule(next)
          next += .1
        }
      }
      for (const [at, level, patch] of commands) {
        fill(at)
        const marker = ctx.suspend(at)
        if (rendering) await ctx.resume()
        else rendering = ctx.startRendering()
        await marker
        const now = ctx.currentTime
        if (paused) next = now + .1
        paused = level === 'pause'
        frames.push(pair.map(player => {
          const { studio, key, id } = player
          if (paused) studio.silence()
          else if (level !== null) {
            player.score = { ...player.score, [key]: level, ...patch }
            studio.update(1, 1, player.score, now)
          }
          const voice = studio.readVoice(id)
          return { now, step: studio.readStep(), pending: !!voice?.waiting,
            first: voice?.notes?.[0]?.time, felt: voice?.notes?.find(n => n.part === 'Felt')?.time }
        }))
      }
      fill(length)
      await ctx.resume()
      const output = await rendering
      const ears = Array.from({ length: 4 }, (_, c) => {
        const samples = output.getChannelData(c)
        const first = samples.findIndex(x => Math.abs(x) > 1e-9)
        const peaks = ranges.map(([from, to]) => {
          let peak = 0
          for (let i = Math.round(from * rate); i < Math.round(to * rate); i++)
            peak = Math.max(peak, Math.abs(samples[i]))
          return peak
        })
        return { first: first < 0 ? -1 : first / rate, peaks }
      })
      for (const { studio } of pair) studio.close()
      return { frames, ears }
    }

    // Steps 0–7 have already been booked at 120 BPM when tempo goes to 200.
    // Raising the level during the final 128 ms changes the fade target only.
    const tempo = await render(2.6, [
      [.36, 22], [.72, 22, { audioTempo: 200 }], [1.48, 100], [1.76, null],
      [1.92, 7], [2.4, null],
    ], [[0,1.608], [1.608,1.61], [1.76,1.92], [2.1,2.18]])
    // Enter 28 ms before a bar already in lookahead. Withdraw 12 ms before
    // that downbeat and arm again just after it. No cancelled tail may leak.
    const cancel = await render(4.4, [
      [1.98, 100], [1.996, 0], [2.016, 76], [4.16, null],
    ], [[0,4.008], [4.1,4.4]])
    const late = await render(2.4, [[1.98, 83], [2.12, null]], [[0,2.008], [2.1,2.4]])
    // A pause across the scheduled start cancels that target. A short pause
    // after the entrance restores the running voices without a second wait.
    const pause = await render(4.76, [
      [.48, 63], [1.94, 'pause'], [2.056, 63], [4.16, null], [4.24, 'pause'], [4.38, 63], [4.6, null],
    ], [[0,4.008], [4.1,4.2], [4.56,4.72]])
    const modes = await render(1.4, [
      [.28, 100, { audioPadEnter: 0 }], [.64, 100, { audioPadEnter: 1, audioBrinEnter: 0 }],
      [1.1, 73, { audioBrinEnter: 1 }],
    ], [[.38,.62], [.84,1.1]])
    return { tempo, cancel, pause, late, modes, closed }
  }, source)

  const { tempo, late, cancel, pause, modes, closed } = report
  assert.ok(closed, 'an entry choice cannot start playback')
  for (const [take, at] of [[tempo, 1.608], [late, 2.008], [cancel, 4.008], [pause, 4.008]]) {
    for (const ear of take.ears) {
      assert.equal(ear.peaks[0], 0, JSON.stringify(take))
      assert.ok(ear.first >= at && ear.first < at + .0005, JSON.stringify(take))
      assert.ok(Math.max(...ear.peaks) > .005, JSON.stringify(take))
    }
    const first = take.frames.find(([, voice]) => voice.first != null)[1].first
    assert.ok(Math.abs(first - at) < 1e-8, first)
  }
  for (const { peaks: [, attack, full, low] } of tempo.ears) {
    assert.ok(attack < full * .2, 'the entrance fades from silence')
    assert.ok(low > 0 && low < full * .24, 'ordinary level moves remain live')
  }
  assert.ok(tempo.frames.slice(0,3).flat().every(frame => frame.pending))
  assert.ok(tempo.frames.slice(3).flat().every(frame => !frame.pending))
  assert.ok(Math.abs(tempo.frames[5][1].felt - 2.208) < 1e-8, 'Felt keeps its free 600 ms offset')
  assert.ok(cancel.frames[1].every(frame => !frame.pending))
  assert.ok(cancel.frames[2].every(frame => frame.pending))
  assert.ok(pause.frames[1].every(frame => frame.step === -1 && !frame.pending))
  assert.ok(pause.frames[2].every(frame => frame.pending))
  assert.ok(pause.frames[5].every(frame => !frame.pending))
  assert.ok(pause.ears.every(({ peaks }) => peaks[2] > .001))
  assert.deepEqual(modes.frames.map(frame => frame.map(v => v.pending)),
    [[false, true], [false, false], [false, false]])
  assert.ok(modes.ears.every(({ peaks }, i) => (i < 2 ? peaks[0] > .001 : peaks[0] === 0) && peaks[1] > .001))
  console.log('Bar entry · first nonzero audio in both ears of Strata then Brïn Éo', {
    tempo: tempo.ears.map(e => e.first), late: late.ears.map(e => e.first),
    cancel: cancel.ears.map(e => e.first), pause: pause.ears.map(e => e.first),
  })
}
