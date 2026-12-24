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
          const { update } = deck
          updates.set(deck, [])
          deck.update = (...all) => { updates.get(deck).push(now); return update.apply(deck, all) }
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
