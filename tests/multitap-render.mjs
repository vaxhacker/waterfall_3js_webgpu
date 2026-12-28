import assert from 'node:assert/strict'
import { build } from 'esbuild'

// The minified return stage and both inserts are in the path. An impulse
// ends well before any head reads it, so a disconnected-input shortcut
// or an extra quantum of graph delay would lose the expected arrivals.
export async function checkMultitapRender(page) {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        import { audioNodes } from './src/sim/audio-nodes'
        import { createMixer } from './src/sim/mixer'
        import { echoPlayer } from './src/sim/echo'
        import { tapeRack } from './src/sim/tape'
        import { tapPresets, tapKey, tapNumbers } from './src/sim/multitap-design'
        import { audioDefaults } from './src/sim/audio-design'
        window.tapRender = { audioNodes, createMixer, echoPlayer, tapeRack, audioDefaults, tapPresets, tapKey, tapNumbers }
      `,
      resolveDir: process.cwd(),
    },
    target: 'es2022', minify: true, bundle: true, write: false,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const report = await page.evaluate(async () => {
    const { audioNodes, createMixer, echoPlayer, tapeRack, audioDefaults, tapPresets, tapKey, tapNumbers } = window.tapRender
    const base = {
      ...audioDefaults, ...tapPresets.at(-1).patch, audioTempo: 120, audioReturnEchoTap1Level: 0,
      audioMixFallsDry: -60, audioMixFallsTapeB: -60, audioMixFallsSolo: 1, audioMixFallsTapeA: 0, audioTapeALevel: 0,
      audioTapeAHeadBypass: 1,
    }
    const rate = 48000
    async function render(patch, duration = 97000, edits = [], note = false, audition = false) {
      const ctx = new OfflineAudioContext(2, duration, rate)
      const nodes = audioNodes(ctx)
      const sum = nodes.gain(1), eq = nodes.gain(1)
      sum.connect(eq).connect(ctx.destination)
      const rack = tapeRack(nodes, sum, eq)
      const mixer = createMixer(nodes, sum, rack.b.input, eq, rack)
      const emitter = ctx.createBufferSource()
      const signal = ctx.createBuffer(2, note ? duration : 256, rate)
      emitter.buffer = signal
      if (note) {
        const l = signal.getChannelData(0), r = signal.getChannelData(1)
        for (let i = 0; i < duration; i++) l[i] = r[i] = 0.08 * Math.sin(2 * Math.PI * i * 220 / rate)
      } else {
        signal.getChannelData(0)[0] = 1
        signal.getChannelData(1)[0] = -0.25
      }
      if (!audition) {
        emitter.connect(mixer.inputs.Falls)
        emitter.start()
      }
      const s = { ...base, ...patch }
      let meter
      async function apply(change) {
        mixer.update(Object.assign(s, change))
        await Promise.all([mixer.ready, rack.ready])
        meter = rack.a.effect.readTaps()
        return meter?.state
      }
      const state = await apply({})
      let accepted
      async function press() {
        const player = echoPlayer(nodes, sum, sum, rack.b.input, id => id === 'TapeA' ? rack.a.input : sum, mixer.pingEcho)
        const before = JSON.stringify(s)
        accepted = player.play({ mode: 'mix', track: 'TapeA', previewTaps: true })
        if (audition === 'cancel') player.stop()
        if (audition === 'mute') mixer.update({ ...s, audioTapeAMute: 1 })
        await rack.ready
        if (before !== JSON.stringify(s)) throw Error('Ping edited the mix')
      }
      const late = audition === 'late'
      if (audition && !late) await press()
      const states = []
      const changes = edits.map(([time, patch]) => ctx.suspend(time).then(async () => {
        states.push(await apply(patch))
        return ctx.resume()
      }))
      // A real mixer is normally playing by the time a pad is pressed.
      // Start on a render quantum so the reference can be shifted exactly.
      if (late) changes.push(ctx.suspend(7680 / rate).then(async () => {
        await press()
        return ctx.resume()
      }))
      const begin = performance.now()
      const [pcm] = await Promise.all([ctx.startRendering(), ...changes])
      const msPerSecond = (performance.now() - begin) * rate / duration
      if (audition === 'expire') {
        // Give the audio-clock marker its ended event even in an offline context.
        await new Promise(requestAnimationFrame)
        if (rack.a.effect.readTaps()) throw Error('An unrouted preview kept its delay alive after the tail')
      }
      const measured = meter?.peaks[0]
      const l = pcm.getChannelData(0), r = pcm.getChannelData(1)
      const strikes = []
      let jump = 0, peak = 0, left = 0, right = 0
      for (let i = 0; i < l.length; i++) {
        if (!Number.isFinite(l[i] + r[i])) throw Error('Non-finite echo')
        if (!note && (Math.abs(l[i]) > 1e-6 || Math.abs(r[i]) > 1e-6)) {
          strikes.push([i, Math.abs(l[i]) < 1e-12 ? 0 : l[i], Math.abs(r[i]) < 1e-12 ? 0 : r[i]])
        }
        jump = Math.max(jump, Math.abs(l[i] - (l[i - 1] ?? 0)), Math.abs(r[i] - (r[i - 1] ?? 0)))
        if (i > duration - 2400) {
          left = Math.max(left, Math.abs(l[i]))
          right = Math.max(right, Math.abs(r[i]))
        }
        peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
      }
      mixer.close()
      rack.close()
      if (rack.a.effect.readTaps()) throw Error('Retained tap bank')
      return { state, states, strikes, peak, jump, left, right, measured, msPerSecond, accepted }
    }
    const single = []
    const all = {}
    for (const n of tapNumbers) {
      single.push(await render({ [tapKey(n, 'Level')]: 100 }, 6000 * n + 256))
      all[tapKey(n, 'Level')] = 100
    }
    const one = { audioReturnEchoTap3Level: 100, audioReturnEchoTap3Feedback: 100 }
    const silent = []
    for (const patch of [{ audioTapeAMute: 1 }, { audioMixFallsMute: 1 }, { audioMixFallsTapeA: -60 },
      { audioReturnEchoBypass: 1 }, { audioTapeALevel: -60 }, { audioTapeBSolo: 1 },
      { audioReturnEchoTap3Level: 0, audioTapeAHeadBypass: 0 }]) {
      silent.push(await render({ ...one, ...patch }, 24000))
    }
    const ping = await render({ ...one, audioReturnEchoPingPong: 1, audioReturnEchoTap3Pan: -100 }, 68000)
    const dry = await render({ ...one, audioMixFallsDry: 0 }, 68000)
    // No running source, no room measurement. The first sample of the
    // wooden click is zero. Its first nonzero sample must arrive wet.
    const heard = await render(one, 68000, [], false, true)
    const hits = heard.strikes.filter(([i], j, points) => !j || points[j - 1][0] < i - 2000)
    const unopened = { ...one, audioMixFallsTapeA: -60 }
    const cold = await render(unopened, 68000, [[0.15, {}]], false, true)
    if (cold.state !== undefined || cold.states[0] !== 'active' || !cold.accepted)
      throw Error('Ping did not wake and retain the dormant delay')
    function matchPreview(test, offset) {
      if (test.strikes.length !== heard.strikes.length || test.strikes.some(([n, l, r], i) => {
        const v = heard.strikes[i]
        return n !== v[0] + offset || Math.max(Math.abs(l - v[1]), Math.abs(r - v[2])) > 1e-6
      })) throw Error('Dormant ping differs from an open send at offset ' + offset)
    }
    matchPreview(cold, 0)
    matchPreview(await render(unopened, 68000 + 7680, [], false, 'late'), 7680)
    for (const block of [{ audioTapeAMute: 1 }, { audioTapeALevel: -60 }, { audioTapeBSolo: 1 },
      { audioReturnEchoTap3Level: 0 }, { audioReturnEchoBypass: 1 }]) {
      const blocked = await render({ ...unopened, ...block }, 24000, [], false, true)
      if (blocked.accepted || blocked.peak) throw Error('Ping ignored ' + JSON.stringify(block))
    }
    for (const action of ['cancel', 'mute']) {
      const aborted = await render(unopened, 24000, [], false, action)
      if (!aborted.accepted || aborted.peak) throw Error('A late ping escaped ' + action)
    }
    const ended = await render(unopened, 13 * rate, [], false, 'expire')
    if (!ended.accepted || ended.peak < .01) throw Error('Preview never sounded before retirement')
    const muted = await render({ ...one, audioTapeAMute: 1 }, 24000, [], false, true)
    const delay = await render(one, 68000)
    const live = await render({ audioReturnEchoTap1Level: 70 }, 48000, [
      [0.3, { audioReturnEchoTap1Pan: 100, audioReturnEchoTap1Level: 40 }], [0.5, { audioTempo: 190 }],
    ], true)
    const modes = await render({ ...one, audioReturnEchoMs: 25, audioReturnEchoBeats: 0 }, 72000, [
      [0.44, { audioReturnEchoMode: 0 }], [0.62, {}], [0.73, { audioReturnEchoMode: 1 }],
      [1.16, { audioReturnEchoBypass: 1 }], [1.4, {}],
    ], true)
    const dense = { ...all, audioReturnEchoRegen: 82, audioReturnEchoPingPong: 1 }
    for (const n of tapNumbers) {
      dense[tapKey(n, 'Pan')] = (n - 8) * 12
      dense[tapKey(n, 'Spacing')] = 1 + n % 8
      dense[tapKey(n, 'Feedback')] = 92
    }
    const stress = await render(dense, 4 * rate, [], true)
    const tape=await render({...dense,audioReturnEchoLoopTone:2},4*rate,[[1.3,{audioReturnEchoLoopTone:0}],[2.1,{audioReturnEchoLoopTone:2}]],true)
    const worn=await render({...one,audioReturnEchoLoopTone:2},68000)
    return { single, tape, worn, all: await render(all), delay, ping, dry, silent, live, modes, stress,
      audition: { hits, peak: heard.peak, muted: muted.peak } }
  })
  const { single, all, delay, ping, dry, silent, live, modes } = report
  const expected = []
  for (const [i, echo] of single.entries()) {
    const strike = [(i + 1) * 6000, 1, -0.25]
    assert.equal(echo.state, 'active')
    assert.deepEqual(echo.strikes, [strike])
    expected.push(strike)
  }
  assert.deepEqual(all.strikes, expected)
  assert.deepEqual(delay.strikes, [[18000, 1, -0.25], [42000, 0.5, -0.125], [66000, 0.25, -0.0625]])
  assert.deepEqual(ping.strikes, [[18000, 0.375, 0], [42000, 0, 0.1875], [66000, 0.09375, 0]])
  assert.deepEqual(dry.strikes, [[0, 1, -0.25], ...delay.strikes])
  assert.deepEqual(report.audition.hits.map(([frame]) => frame), [18001, 42001, 66001])
  assert.ok(report.audition.peak > 0.01 && report.audition.peak < 0.16)
  assert.equal(report.audition.muted, 0)
  console.log('Ping matches with open and closed sends. Blocking and cancellation passed.')
  for (const item of silent) {
    assert.equal(item.state, undefined)
    assert.equal(item.peak, 0)
  }
  assert.ok(live.left < 1e-6 && Math.abs(live.right - 0.032) < 0.0001 && live.jump < 0.004, JSON.stringify(live))
  assert.ok(live.measured >= 0.03 && live.measured < 0.057, JSON.stringify(live))
  assert.ok(report.stress.peak > 0.3 && report.stress.peak <= 1)
  assert.ok(report.worn.strikes[0][0]>18000&&report.worn.strikes[0][0]<18100)
  assert.ok(report.worn.peak>.05&&report.worn.peak<.4)
  assert.ok(report.tape.peak>.1&&report.tape.peak<=1)
  console.log('Tape ms per audio second', report.tape.msPerSecond.toFixed(1))
  assert.equal(modes.states[2], 'active')
  assert.equal(modes.states.at(-1), undefined)
  assert.ok(modes.peak > 0.05 && modes.jump < 0.008 && modes.left < 1e-6, JSON.stringify(modes))
  console.log('Return A 16 independent taps, stereo, dry, ping-pong, mute, live edits and mode switches',
    delay.strikes, 'maximum switch jump', modes.jump, 'full graph ms per audio second',
    report.stress.msPerSecond.toFixed(1))
}
