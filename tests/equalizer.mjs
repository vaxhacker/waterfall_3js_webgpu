import assert from 'node:assert/strict'
import { test } from 'node:test'
import './eq-controls.mjs'

export function equalizerTests(model) {
  const { eqCurve, eqPresets, eqRecipes, inputEQControls, outputEQControls } = model
  test('EQ presets fully specify one bus and keep trims close to unity or below', () => {
    for (const bus of ['chain', 'audio']) {
      const controls = bus === 'audio' ? outputEQControls : inputEQControls
      const hz = Array.from({ length: 601 }, (_, i) => 20 * 1000 ** (i / 600))
      const seen = new Set()
      for (const { name, patch, description } of eqPresets(bus)) {
        assert.ok(description && !seen.has(name))
        seen.add(name)
        assert.deepEqual(Object.keys(patch).sort(), Object.keys(controls).sort())
        for (const [k, value] of Object.entries(patch)) {
          const [, min, max, step] = controls[k]
          assert.ok(
            value >= min && value <= max && Math.abs(value / step - Math.round(value / step)) < 1e-7,
            k,
          )
        }
        for (const rate of [32000, 44100, 48000]) {
          for (const lane of patch[bus + 'EqMode'] ? [0, 1] : [0]) {
            const curve = eqCurve(bus, patch, hz, rate, lane)
            assert.ok(curve.every(Number.isFinite), name)
            assert.ok(Math.max(...curve) < (bus === 'audio' ? 1 : 2.1), name)
            const bypass = { ...patch, [bus + 'EqBypass']: 1 }
            assert.ok(
              eqCurve(bus, bypass, hz, rate, lane).every((x) => x === 0),
              name,
            )
          }
        }
      }
      assert.ok(seen.size >= 12)
    }
    const input = eqRecipes('chain')
    for (const f of [50, 60]) {
      const db = eqCurve('chain', input[f + ' Hz hum'], [f, 2 * f, 3 * f, 500])
      assert.ok(db.slice(0, 3).every((x) => x <= -95) && db[3] > -0.05)
    }
    const [bass, upper] = eqCurve('chain', input['Kick focus'], [65, 550])
    assert.ok(bass > -3 && upper < -60)
  })
  test('band switches, adaptive Q, inverse scale and steep cuts share the plotted response', () => {
    const flat = eqRecipes('audio').Flat
    const band = { ...flat, audioEqCHz: 1000, audioEqCGain: 9 }
    const curve = (patch) => eqCurve('audio', { ...band, ...patch }, [250, 1000, 1250])
    assert.deepEqual(eqCurve('audio', band, [250, 1000, 1250], 48000, 1), curve({}))
    assert.deepEqual(curve({ audioEqCOn: 0 }), [0, 0, 0])
    assert.deepEqual(curve({ audioEqScale: 0 }), [0, 0, 0])
    assert.ok(Math.abs(curve({ audioEqScale: -100 })[1] + 9) < 1e-5)
    assert.ok(curve({ audioEqAdaptive: 1 })[2] < curve({})[2])
    assert.ok(curve({ audioEqCType: 7 })[0] < curve({ audioEqCType: 5 })[0] - 60)
    assert.ok(Math.abs(curve({ audioEqCType: 7 })[1]) < 1e-5)
  })
}

// Measure the actual browser graph with independent L, R, Mid and Side impulses.
// Mid and Side use opposite input polarity to detect crosstalk or a lost factor of two.
export async function checkEqualizer(page, source) {
  const report = await page.evaluate(async (code) => {
    const { createEqualizer, eqRecipes, eqCurve, filterChoices } = await import(
      'data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(code)))
    )
    const stats = { checks: 0, error: 0, null: 0, bypass: 0, transitions: 0 }
    const verify = (pass, message) => {
      if (!pass) throw Error(message)
    }
    const max = (pcm) => pcm.reduce((n, x) => Math.max(n, Math.abs(x)), 0)
    for (const rate of [32000, 44100, 48000]) {
      const flat = eqRecipes('audio').Flat
      async function impulse(settings, mode, lane = 0, solo, silent = false) {
        const ctx = new OfflineAudioContext(2, rate / 2, rate)
        const eq = createEqualizer(ctx, 'audio')
        eq.update(settings)
        eq.scope.monitor(solo)
        eq.output.connect(ctx.destination)
        const stim = ctx.createBufferSource()
        const data = ctx.createBuffer(mode === 'mono' ? 1 : 2, 128, rate)
        const polarity = mode === 'mirror' ? 1 : mode === 'anti' ? -1 : 0
        if (!silent) {
          data.getChannelData(Number(mode === 'right'))[0] = 0.25
          if (polarity) data.getChannelData(1)[0] = polarity * 0.25
        }
        stim.buffer = data
        stim.connect(eq.input)
        stim.start()
        const output = await ctx.startRendering()
        const l = output.getChannelData(Number(mode === 'right'))
        const r = output.getChannelData(Number(mode !== 'right'))
        eq.disconnect()
        const sign = mode === 'mono' ? 1 : polarity
        stats.null = Math.max(stats.null, max(r.map((v, i) => v - sign * l[i])))
        if (silent || (solo && lane !== solo.lane)) {
          verify(max(l) === 0 && max(r) === 0, 'Silent or rejected component leaked')
          return
        }
        if (settings.audioEqBypass || settings.audioEqMix === 0 || settings === flat) {
          verify(l[0] === 0.25 && max(l.subarray(1)) === 0, 'Non-unity or delayed bypass')
        }
        const hz = [60, 135, 420, 800, 1000, 1270, 2600, 6200, 10900, 15200]
        const predicted = eqCurve('audio', settings, hz, rate, lane, solo)
        for (let j = 0; j < hz.length; j++) {
          const w = (2 * Math.PI * hz[j]) / rate
          let re = 0,
            im = 0
          for (let i = 0; i < l.length; i++) {
            re += l[i] * Math.cos(w * i)
            im += l[i] * Math.sin(w * i)
          }
          const db = 20 * Math.log10(Math.hypot(re, im) * 4)
          if (predicted[j] < -60) verify(db < -58, 'Insufficient stop band attenuation')
          else {
            const error = Math.abs(db - predicted[j])
            verify(
              error < 0.035,
              [rate, mode, lane, settings.audioEqCType, hz[j], predicted[j], db].join(' '),
            )
            stats.error = Math.max(stats.error, error)
          }
          stats.checks++
        }
      }
      await impulse(flat, 'left')
      const split = { ...flat, audioEqMode: 1 }
      await impulse(split, 'left')
      await impulse(split, 'mono', 0, { lane: 1 })
      await impulse(split, 'anti', 1, { lane: 0 })
      const banks = eqRecipes('audio')['Wide banks']
      await impulse(banks, 'mirror')
      await impulse(banks, 'anti', 1)
      await impulse(banks, 'anti', 1, { lane: 1 })
      await impulse(banks, 'mirror', 0, { lane: 0, band: 1 })
      await impulse(banks, 'anti', 1, { lane: 1, band: 5 })
      await impulse(banks, 'mirror', 0, undefined, true)
      await impulse({ ...banks, audioEqBypass: 1 }, 'left')
      await impulse({ ...banks, audioEqMix: 0 }, 'anti', 1)
      await impulse(eqRecipes('audio')['Two shores'], 'left')
      await impulse(eqRecipes('audio')['Two shores'], 'right', 1)
      for (const [type] of filterChoices.entries()) {
        const patch = { ...flat, audioEqCType: type, audioEqCGain: 7, audioEqCHz: 1000, audioEqCQ: 1.25 }
        await impulse(patch, 'mirror')
        await impulse({ ...patch, audioEqMix: 69, audioEqScale: -70, audioEqAdaptive: 1 }, 'left')
      }

      // A single source crosses the matrix, a monitor, a bypass and back
      // into ordinary stereo. Mutate one settings object to exercise LFO updates.
      const ctx = new OfflineAudioContext(2, rate * 2, rate)
      const s = { ...flat }
      let filters = 0,
        detached = 0
      const create = ctx.createBiquadFilter.bind(ctx)
      ctx.createBiquadFilter = () => {
        filters++
        const node = create(),
          disconnect = node.disconnect.bind(node)
        node.disconnect = (...args) => {
          detached++
          disconnect(...args)
        }
        return node
      }
      const eq = createEqualizer(ctx, 'audio')
      eq.update(s)
      verify(filters === 0, 'Flat startup installed filters')
      const stim = ctx.createBufferSource()
      const buffer = ctx.createBuffer(2, rate * 2, rate)
      const l = buffer.getChannelData(0),
        r = buffer.getChannelData(1)
      for (let n = 0; n < l.length; n++) {
        const t = (2 * Math.PI * n) / rate
        const m = 0.08 * Math.sin(t * 240),
          side = 0.12 * Math.sin(t * 1200)
        l[n] = m + side
        r[n] = m - side
      }
      stim.buffer = buffer
      stim.connect(eq.input)
      eq.output.connect(ctx.destination)
      stim.start()
      const read = eq.scope.open(false)
      const bins = new Float32Array(168),
        a = new Float32Array(256),
        b = new Float32Array(256)
      const actions = [
        () => {
          s.audioEqMode = 1
          s.audioEqWidth = 0
        },
        () => {
          s.audioEqWidth = 100
          eq.scope.monitor({ lane: 1 })
        },
        () => {
          eq.scope.monitor({ lane: 0, band: 2 })
          s.audioEqCHz = 240
        },
        () => {
          eq.scope.monitor()
          s.audioEqSideCHz = 1200
          s.audioEqSideCGain = -12
        },
        () => {
          s.audioEqSideCGain = 6
        },
        () => {
          s.audioEqBypass = 1
        },
        () => {
          verify(
            read.read(bins, a, b) && max(bins) > 0.4 && max(a) > 0.1 && max(b) > 0.1,
            'Missing FFT or waveform',
          )
          read.close()
          verify(!read.read(bins, a, b), 'Closed tap is still readable')
          s.audioEqBypass = 0
          s.audioEqMode = 0
        },
        () => {
          eq.update(s)
          verify(filters === detached && filters > 0, 'Unused EQ nodes retained')
        },
        () => eq.disconnect(),
      ]
      const checkpoints = actions.map((_, i) => ctx.suspend((i + 1) / 5))
      const rendering = ctx.startRendering()
      for (const [i, task] of actions.entries()) {
        await checkpoints[i]
        task()
        eq.update(s)
        await ctx.resume()
      }
      const out = await rendering
      for (let ear = 0; ear < 2; ear++) {
        const pcm = out.getChannelData(ear)
        for (let block = 0; block < 10; block++) {
          const mid = [1, 1, 0, 1, 1, 1, 1, 1, 1, 0][block]
          const side = [1, 0, 1, 0, 10 ** -0.6, 10 ** 0.3, 1, 1, 1, 0][block]
          const start = Math.round(((block + 0.85) * rate) / 5)
          for (let i = start; i < Math.round(((block + 1) * rate) / 5) - 128; i++) {
            const expected = 0.5 * ((l[i] + r[i]) * mid + (l[i] - r[i]) * side * (ear ? -1 : 1))
            const error = Math.abs(pcm[i] - expected)
            const key = block >= 6 ? 'bypass' : 'transitions'
            stats[key] = Math.max(stats[key], error)
            verify(error < 0.0003, [rate, block, i, expected, pcm[i]].join(' '))
          }
        }
      }
    }
    return stats
  }, source)
  assert.ok(report.null < 1e-7 && report.bypass < 1e-6)
  console.log('EQ at 32, 44.1 and 48 kHz', report)
}
