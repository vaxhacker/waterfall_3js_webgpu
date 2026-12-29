import assert from 'node:assert/strict'

/** A blend on a computer that can't play two scenes at once. The first tone
 * plays to the middle and then the second, with one scene running and no click.
 * One blend is told at its start, the other when both scenes already play. The
 * last has let go of the first scene at once, as a fade without a way out does. */
export async function checkBriefBlend(page, source) {
  const result = await page.evaluate(async source => {
    const { SoundMixer, audioDefaults } = await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
    const rate = 48000, out = []
    const power = (x, hz) => {
      let a = 0, b = 0
      x.forEach((v, i) => {
        a += v * Math.sin((i * 2 * Math.PI * hz) / rate)
        b += v * Math.cos((i * 2 * Math.PI * hz) / rate)
      })
      return (2 * Math.hypot(a, b)) / x.length
    }
    for (const [alarm, gone] of [[Infinity], [0], [0.7], [1.1], [0, true]]) {
      const ctx = new OfflineAudioContext(2, 2.4 * rate, rate)
      let now = 0
      const engine = new SoundMixer(ctx, undefined, undefined, undefined, undefined, () => now >= alarm)
      engine.output.connect(ctx.destination)
      const a = {
        ...audioDefaults, audioResponse: 0, audioLevel: 75, audioCarrier: 100, audioCarrierHz: 110,
        audioMixCarrierSolo: 1, audioMixCarrierTapeB: -60, routes: {}, macroMap: [], flow: 12, freeze: 0,
      }
      const b = { ...a, audioCarrierHz: 170 }
      engine.update(12, 6, a, 0)
      await engine.ready
      const scenes = [], updates = new Map()
      // A blend from 0.4 to 1.4 s, in frames of 20 ms.
      const frames = Array.from({ length: 90 }, (_, i) => 0.02 + i * 0.02).map(time => ctx.suspend(time).then(async () => {
        now = time
        const step = Math.round((time - 0.4) * 50), progress = Math.min(1, step / 50)
        if (step > 0 && step <= 50) engine.transition(a, {
          mode: gone ? 'Fade' : 'Dissolve', target: b, progress, complete: progress === 1,
          incoming: gone || progress > 0.5, settings: a,
        })
        engine.update(12, 6, progress >= 1 ? b : a, time)
        if (progress > 0) await engine.ready
        scenes.push(engine.voices.filter(Boolean).length)
        const deck = engine.voices[engine.active]
        if (!updates.has(deck)) {
          const { updateScene } = deck
          updates.set(deck, [])
          deck.updateScene = (...all) => { updates.get(deck).push(now); return updateScene.apply(deck, all) }
        }
        return ctx.resume()
      }))
      const [pcm] = await Promise.all([ctx.startRendering(), ...frames])
      engine.close()
      const x = pcm.getChannelData(0), part = (from, to) => x.subarray(from * rate, to * rate)
      let jump = 0
      for (let i = Math.round(0.1 * rate); i < x.length; i++) jump = Math.max(jump, Math.abs(x[i] - x[i - 1]))
      out.push({
        alarm: String(alarm), gone: !!gone, jump,
        // Frames in which the second scene moved, just after the middle.
        moved: [...updates.values()].at(-1).filter(time => time > 0.93 && time < 1.09).length,
        both: scenes.filter(n => n === 2).length,
        early: [110, 170].map(hz => power(part(0.82, 0.88), hz)), late: [110, 170].map(hz => power(part(1.2, 1.4), hz)),
        after: [110, 170].map(hz => power(part(1.8, 2.2), hz)),
      })
    }
    return out
  }, source)
  const info = JSON.stringify(result, null, 1), [full, ...brief] = result
  assert.ok(full.both > 40, info)
  for (const { alarm, gone, both, jump, early, late, after, moved } of brief) {
    assert.ok(both > 0 && both < full.both - 10, info)
    assert.ok(jump < full.jump * 1.5, info)
    // The last one is told after the middle, and has blended until then.
    if (gone) assert.ok(early[1] > 3 * early[0], info)
    else if (alarm !== '1.1') assert.ok(early[0] > 3 * early[1], info)
    assert.ok(alarm === '1.1' || moved >= 7, info)
    assert.ok(late[1] > 20 * late[0] && after[1] > 20 * after[0], info)
    assert.ok(Math.abs(after[1] / full.after[1] - 1) < 0.02, info)
  }
  console.log('Brief blends', result.map(({ alarm, both, jump }) => ({ alarm, both, jump })))
}

/** The tab is hidden in the middle of a tour's blend. The picture stops, and
 * the audio clock calls ten times a second, as audio-lifecycle.ts does. The
 * louder scene plays alone, whenever the tab comes back, and the blend then
 * ends in the second one. A tab that streams goes on drawing and blending. */
export async function checkHiddenBlend(page, source) {
  // One scene starts to give way 0.57 s after the tab is gone, for 0.1 s.
  const cases = [
    ...[0.35, 0.65].flatMap(at => [0.62, 1.5].map(away => ({ at, away }))),
    { at: 0.35, away: 1.5, streams: true }, { at: 0.35, away: 1.5, kind: 'ab' }, { at: 0.35, away: 0.3 },
  ]
  const result = await page.evaluate(async ({ source, cases }) => {
    const { SoundMixer, audioDefaults } = await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
    const rate = 48000
    const power = (x, hz) => {
      let a = 0, b = 0
      x.forEach((v, i) => {
        a += v * Math.sin((i * 2 * Math.PI * hz) / rate)
        b += v * Math.cos((i * 2 * Math.PI * hz) / rate)
      })
      return (2 * Math.hypot(a, b)) / x.length
    }
    const out = []
    for (const { at, away, streams, kind } of cases) {
      const ctx = new OfflineAudioContext(2, 4 * rate, rate), engine = new SoundMixer(ctx)
      engine.output.connect(ctx.destination)
      const a = {
        ...audioDefaults, audioResponse: 0, audioLevel: 75, audioCarrier: 100, audioCarrierHz: 110,
        audioMixCarrierSolo: 1, audioMixCarrierTapeB: -60, routes: {}, macroMap: [], flow: 12, freeze: 0,
      }
      const b = { ...a, audioCarrierHz: 170 }
      engine.update(12, 6, a, 0)
      await engine.ready
      const decks = new Set(), scenes = []
      const mix = { side: 'A', reverse: false, audioProgress: 0, shown: side => ({ settings: side === 'A' ? a : b }) }
      // A blend of one second that starts at 0.4 s, in frames of 20 ms.
      const gone = 0.4 + at
      let progress = 0
      const frames = Array.from({ length: 196 }, (_, i) => 0.02 + i * 0.02).map((time, i) => ctx.suspend(time).then(async () => {
        const hidden = time > gone && time <= gone + away
        if (hidden && i % 5 === 0) {
          engine.schedule(time)
          engine.settleBlend()
        }
        if (!hidden || streams) {
          if (time > 0.4 && progress < 1) progress = Math.min(1, progress + 0.02)
          mix.audioProgress = progress
          if (kind !== 'ab' && progress > 0 && progress < 1.02) engine.transition(a, {
            mode: 'Dissolve', target: b, progress, complete: progress === 1, incoming: progress > 0.5, settings: a,
          })
          if (progress === 1) progress = 1.02
          engine.update(12, 6, progress >= 1 ? b : a, time, undefined, kind === 'ab' ? mix : undefined)
          if (progress > 0) await engine.ready
        }
        for (const deck of engine.voices) if (deck) decks.add(deck)
        scenes.push(engine.voices.filter(Boolean).length)
      }).finally(() => ctx.resume()))
      const [pcm] = await Promise.all([ctx.startRendering(), ...frames])
      engine.close()
      const x = pcm.getChannelData(0), levels = (from, to) => [110, 170].map(hz => power(x.subarray(from * rate, to * rate), hz))
      let jump = 0
      for (let i = Math.round(0.1 * rate); i < x.length; i++) jump = Math.max(jump, Math.abs(x[i] - x[i - 1]))
      const count = time => scenes[Math.round(time / 0.02) - 1]
      out.push({
        at, away, streams: !!streams, kind, jump, decks: decks.size, most: Math.max(...scenes),
        hidden: count(gone + Math.min(away, 0.7) - 0.02), alone: levels(gone + away - 0.2, gone + away), after: levels(3.6, 3.9),
      })
    }
    return out
  }, { source, cases })
  const info = JSON.stringify(result, null, 1), [first] = result
  for (const { at, away, streams, kind, jump, decks, most, hidden, alone, after } of result) {
    assert.equal(most, 2, info)
    assert.ok(jump < first.jump * 1.5 && jump < 0.02, info)
    const [loud, quiet] = at < 0.5 ? alone : alone.toReversed()
    // The louder scene never starts over. The quieter one does if it was the second.
    if (away > 0.6 && !streams && !kind) assert.equal(decks, at < 0.5 ? 3 : 2, info)
    if (away > 1 && !streams && !kind) {
      assert.equal(hidden, 1, info)
      assert.ok(loud > 100 * quiet && loud > 0.9 * Math.max(...after), info)
    }
    if (kind) assert.ok(hidden === 2 && alone.every(level => level > 0.1 * loud), info)
    else assert.ok(after[1] > 100 * after[0], info)
    if (streams || (away < 0.5 && !kind)) assert.equal(decks, 2, info)
  }
  console.log('Hidden blends', result.map(({ at, away, decks, jump }) => ({ at, away, decks, jump })))
}

/** Undo or opening a saved mix can restore B's louder fader while only
 * A is playing. Check every sample, including the first limiter block.
 * Move towards an empty B first so a tail from A cannot hide behind B. */
export async function checkRestoredLevels(page, source) {
  const result = await page.evaluate(async source => {
    const { SoundMixer, audioDefaults } = await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
    const rate = 48000, out = []
    const cases = [
      { level: 0 }, { level: 1 }, { level: 1, low: true }, { level: 0, effect: 'Reverb' }, { level: 1, effect: 'Reverb' },
      { level: 1, effect: 'BLKH0LE' }, { level: 0, effect: 'Reverb', dive: true }, { level: 1, effect: 'Reverb', dive: true },
      { level: 0, exit: 'apply' }, { level: 0, exit: 'hide' },
      { level: 0, bypass: 'Limiter' }, { level: 0, bypass: 'Reverb', effect: 'Reverb' },
      { level: 0, bypass: 'BLKH0LE', effect: 'BLKH0LE' }, { level: 0, bypass: 'Rack', effect: 'Reverb' },
    ]
    for (const { level, low, effect, dive, exit, bypass } of cases) {
      const ctx = new OfflineAudioContext(2, 3.3 * rate, rate), engine = new SoundMixer(ctx)
      const base = {
        ...audioDefaults, audioResponse: 0, audioLevel: low ? 1 : 60, audioCarrier: 100, audioCarrierHz: 110,
        audioMixCarrierSolo: 1, audioMixCarrierTapeB: -60, routes: {}, macroMap: [], flow: 12, freeze: 0,
        audioLimiterBypass: 0, effectChains: { Master: effect ? [effect] : [] },
        audioFxMasterRoom: 5, audioFxMasterPredelay: 80, audioFxMasterReverbMix: 100,
        audioFxMasterReverbBypass: 0, audioFxMasterHoleMix: 90,
      }
      const a = { ...base, audioLevel: level }
      const b = { ...a, audioLevel: low ? 100 : 40, audioCarrier: 0, audioCarrierHz: 170 }
      const mix = { side: 'A', reverse: false, audioProgress: 0, shown: side => ({ settings: side === 'A' ? a : b }) }
      if (dive) for (const state of [base, a, b]) Object.assign(state, { audioDiveInput: 100, diveMuffle: 100, diveCutoff: 90 })
      const draw = (settings, pair) => engine.update(12, 6, settings, ctx.currentTime, undefined, pair)
      draw(base)
      await engine.ready
      const frames = [
        [0.5, () => {
          engine.levels.adjust(level)
          if (!level || effect) draw(a) // Also try two gestures with no intervening picture.
        }],
        [0.84, () => {
          // The previous insert can still be fading when the mix opens.
          if (!bypass) return
          if (bypass === 'Limiter') a.audioLimiterBypass = 1
          if (bypass === 'Reverb') a.audioFxMasterReverbBypass = 1
          if (bypass === 'BLKH0LE') a.audioFxMasterHoleMix = 0
          if (bypass === 'Rack') a.effectChains = { Master: [] }
          draw(a)
        }],
        [0.85, () => {
          engine.levels.adjust(level)
          if (dive || bypass) mix.audioProgress = 0.25 // Cross in the very first block.
          draw(a, mix)
        }],
        [1.5, () => {
          if (exit === 'hide') {
            engine.transition(a, { mode: 'Match', target: b, progress: 0.6, incoming: true, complete: false, settings: b })
            draw(b)
          } else {
            mix.audioProgress = exit ? 0.6 : 0.5
            draw(a, mix)
          }
        }],
        [2.1, () => {
          if (exit === 'apply') draw(b)
          if (exit === 'hide') engine.settleBlend()
        }],
        [2.3, () => {
          b.audioCarrier = 100
          mix.audioProgress = 1
          if (exit) engine.cancelTransition()
          draw(b, exit ? undefined : mix)
        }],
      ].map(([at, move]) => ctx.suspend(at).then(async () => {
        move()
        await engine.ready
        return ctx.resume()
      }))
      const [pcm] = await Promise.all([ctx.startRendering(), ...frames])
      const peak = (from, to) => {
        let max = 0
        for (let channel = 0; channel < pcm.numberOfChannels; channel++) {
          const x = pcm.getChannelData(channel)
          for (let i = Math.round(rate * from); i < rate * to; i++) max = Math.max(max, Math.abs(x[i]))
        }
        return max
      }
      out.push({
        effect, level, low, dive, exit, bypass, before: peak(0.25, 0.49), quiet: peak(0.72, 0.84),
        early: peak(0.855, 0.875), restored: peak(0.84, 1.5), crossing: peak(1.505, 1.525),
        empty: peak(1.5, 2.28), after: peak(2.85, 3.25),
      })
      engine.close()
    }
    return out
  }, source)
  for (const row of result) {
    const { level, low, before, quiet, restored, empty, after } = row, info = JSON.stringify(row)
    assert.ok(before > (low ? 0.001 : 0.003) && after > 0.001, info)
    if (level) {
      assert.ok(quiet > 1e-5 && restored > 1e-5, info)
      // Just loading a silent B at full level must leave quiet A alone.
      if (!row.effect) assert.ok(row.early > 0.95 * quiet, info)
      if (low) assert.ok(row.crossing > 0.68 * quiet, info)
      assert.ok(Math.max(restored, empty) < (low ? 1.05 : 3) * quiet, info)
    } else assert.ok(Math.max(quiet, restored, empty) < 1e-5, info)
  }
  const muted = result.filter(row => !row.level)
  console.log('Restored mix levels', result.length, 'cases, largest muted sample',
    Math.max(...muted.map(({ quiet, restored, empty }) => Math.max(quiet, restored, empty))))
}
