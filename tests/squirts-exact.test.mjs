// Prove TheSquirts' exact readings on boxes whose answers are known on paper.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hear, ladder, read, signals, truePeak } from './the-squirts/exact.mjs'
import { findings } from './the-squirts/findings.mjs'
import { flip, flipping, pairing } from './the-squirts/flips.mjs'
import { play } from './the-squirts/gear.mjs'
import { bank, names, render } from './the-squirts/sounds.mjs'

const rate = 48000,
  tones = signals(rate),
  full = ladder.length - 1
const each = f => x => ({ l: Float32Array.from(x.l, f), r: Float32Array.from(x.r, f), stop: x.stop })
const measure = (name, box) => read(name, tones[name], box(tones[name]), rate)
const close = (value, wanted, slack, what) =>
  assert.ok(Math.abs(value - wanted) <= slack, `${what}: ${value}, expected ${wanted}`)
const same = each(v => v),
  cubic = each(v => v - v ** 3 / 3)

test('level and harmonics follow the algebra', () => {
  close(measure('ladder1000', same)[6].gain, 0, 0.01, 'a wire')
  close(
    measure(
      'ladder1000',
      each(v => v / 2),
    )[6].gain,
    -6.02,
    0.01,
    'half',
  )
  const bent = measure('ladder1000', cubic)[full]
  close(bent.gain, 20 * Math.log10(0.75), 0.02, 'cubic, fundamental')
  close(bent.harmonics[1], 20 * Math.log10(1 / 12 / 0.75), 0.03, 'cubic, third harmonic')
  const square = measure(
    'ladder1000',
    each(v => v + 0.1 * v * v),
  )[full]
  close(square.harmonics[0], 20 * Math.log10(0.05), 0.03, 'square law, second harmonic')
})

test('a tone folded at half the rate is found at its new pitch', () => {
  const [, , top] = measure('fold', cubic)
  close(top.at, 48000 - 3 * 13000, 6, 'folded pitch')
  close(top.worst, 20 * Math.log10(0.729 / 12 / 0.9), 0.1, 'folded level')
  assert.ok(measure('fold', same).every(({ worst }) => worst < -120))
})

test('the comb reads a one-pole filter to within 0.05 dB', () => {
  const a = Math.exp((-2 * Math.PI * 1000) / rate)
  const filter = x => {
    const run = c => {
      let y = 0
      return Float32Array.from(c, v => (y = (1 - a) * v + a * y))
    }
    return { l: run(x.l), r: run(x.r), stop: x.stop }
  }
  for (const [hz, gain] of measure('comb', filter)) {
    const w = (2 * Math.PI * hz) / rate
    close(gain, 20 * Math.log10((1 - a) / Math.hypot(1 - a * Math.cos(w), a * Math.sin(w))), 0.05, `${hz} Hz`)
  }
})

// A gain change in dB that starts and ends with the loud second.
const ride = gain => x => {
  const l = x.l.map((v, i) => v * 10 ** (gain(i / rate - 1) / 20))
  return { l, r: l, stop: x.stop }
}
test('a jump reports held cut, dip and release', () => {
  const even = measure(
    'jump',
    ride(t => (t >= 0 && t < 1 ? -6 : 0)),
  )
  close(even.held, -6, 0.02, 'held')
  close(even.dip, 0, 0.05, 'no dip')
  assert.equal(even.releaseMs, 6)
  const deep = measure(
    'jump',
    ride(t => (t >= 0 && t < 1 ? -6 - 5 * Math.exp(-(((t - 0.02) / 0.01) ** 2)) : 0)),
  )
  close(deep.dip, 5, 0.15, 'dip')
  const slow = measure(
    'jump',
    ride(t => (t < 0 ? 0 : t < 1 ? -6 : -6 * Math.exp(-(t - 1) / 0.2))),
  )
  close(slow.releaseMs, 200, 6, 'release')
})

test('bursts and the spike show how a slow stage and a lookahead behave', () => {
  const held = ride(() => -3)
  assert.ok(measure('bursts', held).every(({ left }) => Math.abs(left) < 0.01))
  const at = rate / 2,
    notch = x => {
      const l = x.l.map((v, i) => (i >= at - 48 && i <= at + 96 ? v / 2 : v))
      return { l, r: l, stop: x.stop }
    }
  assert.deepEqual(measure('spike', notch), { before: 48, after: 96, deepest: -6.021 })
  assert.equal(
    measure(
      'spike',
      each(() => 0),
    ),
    null,
  )
})

test('peaks between samples are found', () => {
  const x = measure('quarter', same)
  close(x.sample, 20 * Math.log10(0.9 / Math.SQRT2), 0.02, 'sample peak')
  close(x.between, 20 * Math.log10(0.9), 0.05, 'true peak')
  close(20 * Math.log10(truePeak({ l: tones.ladder1000.l, r: tones.ladder1000.r })), 0, 0.02, 'plain tone')
})

test('every sound is finite, repeatable and ends in silence', () => {
  assert.equal(names.length, 72)
  for (const name of names) {
    const a = render(name, { rate }),
      b = render(name, { rate })
    assert.ok(a.l.every(Number.isFinite) && a.r.every(Number.isFinite), name)
    assert.ok(a.l.every((v, i) => v === b.l[i]) && a.r.every((v, i) => v === b.r[i]), name)
    assert.ok(a.l.subarray(a.stop).every(v => !v) && a.r.subarray(a.stop).every(v => !v), `${name} rings on`)
    if (bank[name].family !== 'test') {
      const { gain, sideIn, sideOut, dc, tail } = hear(a, a)
      assert.deepEqual([gain, sideIn, dc], [0, sideOut, 0], name)
      assert.ok(tail < -130, name)
    }
  }
})

test('the fault finder names a dip, a mono fold and a dead device, and leaves a wire alone', () => {
  const look = (box, family = 'glue') => {
    const exact = Object.fromEntries(Object.entries(tones).map(([k, x]) => [k, read(k, x, box(x), rate)]))
    const sounds = ['breakbeat', 'supersaw', 'widephase'].map(sound => {
      const x = render(sound, { rate })
      return { sound, family: bank[sound].family, ...hear(x, box(x)) }
    })
    return findings({ id: 'box/1', name: 'Box', family }, exact, sounds).map(f => f.kind)
  }
  assert.deepEqual(look(same), [])
  assert.ok(look(ride(t => (t >= 0 && t < 0.05 ? -11 : t >= 0 && t < 1 ? -3 : 0))).includes('dip'))
  assert.ok(
    look(x => {
      const l = x.l.map((v, i) => (v + x.r[i]) / 2)
      return { l, r: l, stop: x.stop }
    }).includes('mono'),
  )
  assert.ok(look(each(() => 0)).includes('silent'))
})

// Turning a sound up is not a fault, pushing it off centre is.
test('an offset counts only when the device adds it', () => {
  const x = render('dcwobble', { rate })
  assert.equal(hear(x, each(v => 2 * v)(x)).dc, 0)
  assert.equal(hear(x, each(() => 0)(x)).dc, 0)
  const clean = render('sub808', { rate })
  close(hear(clean, each(v => v + 0.1)(clean)).dc, 0.1, 0.01, 'added offset')
})

test('playing through a device takes its lookahead out', () => {
  const x = { l: new Float32Array(1024).fill(0.5), r: new Float32Array(1024), stop: 1024 }
  x.l[100] = 1
  const store = new Float32Array(2048)
  const y = play(
    (l, r, outL, outR, at) => {
      store.set(l, at)
      for (let i = 0; i < l.length; i++) outL[i] = store[at + i - 72] ?? 0
      outR.set(r)
    },
    x,
    72,
  )
  assert.deepEqual(y.l, x.l)
})

test('rapid flipping leaves a wire alone and catches a device that sticks or blows up', () => {
  const patterns = { flipped: flipping(rate), paired: pairing(rate) }
  const device = { id: 'box/1', name: 'Box', family: 'warm' }
  const wire = flip(same, patterns)
  assert.deepEqual([wire.comeback, wire.left], [0, -140])
  assert.ok(wire.peak <= 0 && wire.peak > -3)
  assert.ok(wire.speeds.every(s => Math.abs(s.all) + Math.abs(s.loud) + Math.abs(s.quiet) < 0.001))
  assert.deepEqual(findings(device, {}, [], wire), [])
  const half = flip(
    each(v => v / 2),
    patterns,
  )
  assert.ok(half.speeds.every(s => Math.abs(s.loud + 6.02) < 0.01 && Math.abs(s.quiet + 6.02) < 0.01))
  // Halves its output for good once it has heard sound in the flipping part.
  const sticky = x => {
    const { from, until } = patterns.flipped
    const worn = x.l.length === patterns.flipped.x.l.length && x.l.subarray(from, until).some(Boolean)
    const l = x.l.map((v, i) => (worn && i >= until ? v / 2 : v))
    const r = x.r.map((v, i) => (worn && i >= until ? v / 2 : v))
    return { l, r, stop: x.stop }
  }
  const stuck = flip(sticky, patterns)
  close(stuck.comeback, -6.02, 0.01, 'stuck level')
  close(stuck.left, -6.02, 0.01, 'stuck difference')
  assert.deepEqual(
    findings(device, {}, [], stuck).map(f => f.kind),
    ['stuck'],
  )
  assert.throws(
    () =>
      flip(
        each(v => (v > 0.7 ? Number.NaN : v)),
        patterns,
      ),
    /nonfinite/,
  )
})
