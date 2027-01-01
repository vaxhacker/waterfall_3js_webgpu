// Prove TheSquirts' exact readings on boxes whose answers are known on paper.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { reference } from './limiter-reference.mjs'
import { bend, bendNames } from './the-squirts/bends.mjs'
import { examine } from './the-squirts/deep.mjs'
import { hear, ladder, others, quarters, read, signals, truePeak } from './the-squirts/exact.mjs'
import { findings } from './the-squirts/findings.mjs'
import { flip, flipping, pairing } from './the-squirts/flips.mjs'
import { delay, musicSound, play } from './the-squirts/gear.mjs'
import { random } from './the-squirts/probes.mjs'
import { excerpt, recordings } from './the-squirts/recordings.mjs'
import { bank, names, render } from './the-squirts/sounds.mjs'
import { layout, ride as tour, sum } from './the-squirts/tour.mjs'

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
  const top = measure('fold13000', cubic)
  close(top.at, 48000 - 3 * 13000, 6, 'folded pitch')
  close(top.worst, 20 * Math.log10(0.729 / 12 / 0.9), 0.1, 'folded level')
  for (const hz of [5000, 9000, 13000]) {
    assert.ok(measure('fold' + hz, same).worst < -120)
    // An echo of the same note after 250 ms is not a false tone.
    const echo = x => {
      const late = v => v.map((s, i) => 0.6 * s + 0.4 * (i >= rate / 4 ? v[i - rate / 4] : 0))
      return { l: late(x.l), r: late(x.r), stop: x.stop }
    }
    assert.ok(measure('fold' + hz, echo).worst < -80, `an echo at ${hz} Hz`)
  }
})

// A box in the shape of a real device: `f` turns one sample and its frame into another.
const box =
  (f = v => v) =>
  () =>
  (l, r, a, b, at) => {
    for (let i = 0; i < l.length; i++) {
      a[i] = f(l[i], at + i)
      b[i] = f(r[i], at + i)
    }
  }

test('every note gets a fresh device, and one bad sample anywhere is caught', () => {
  // One second of echo. A device that heard the last note would play it into this one.
  const echo = () => {
    const store = [new Float32Array(rate), new Float32Array(rate)]
    return (l, r, a, b, at) => {
      for (const [k, x, y] of [
        [0, l, a],
        [1, r, b],
      ])
        for (let i = 0; i < x.length; i++) {
          const p = (at + i) % rate
          y[i] = x[i] + store[k][p]
          store[k][p] = x[i] / 2
        }
    }
  }
  const { fold5000, fold9000, fold13000, hush } = tones
  const look = (make, tones) => examine({ id: 'box/1', name: 'Box', family: 'echo', make }, rate, { tones, sounds: [] })
  const { exact } = look(echo, { fold5000, fold9000, fold13000 })
  for (const name of ['fold5000', 'fold9000', 'fold13000']) assert.ok(exact[name].worst < -100, name)
  // In silence nothing reads the first frames, but they still have to be numbers. The
  // first device made only shows its delay, so the second one is the bad one.
  let made = 0
  assert.throws(
    () =>
      look(
        () => {
          const bad = made++ === 1
          return box((v, i) => (bad && i === 1 ? Number.NaN : v))()
        },
        { hush },
      ),
    /nonfinite sample at frame 1$/,
  )
  assert.equal(made, 2)
  // Played on after the end, for a device with a delay of its own. The sound has 896
  // frames and the delay 200, so the last one that anybody keeps is 1095. The block
  // goes on to 1151, and a bad sample there counts as well.
  for (const bad of [0, 199, 1095, 1151])
    assert.throws(
      () =>
        play(
          box((v, i) => (i === bad ? Number.NaN : v))(),
          { l: new Float32Array(896), r: new Float32Array(896), stop: 896 },
          200,
        ),
      new RegExp(`frame ${bad - 200}$|frame ${bad}$`),
      `frame ${bad}`,
    )
  // Whatever a device throws, it shows up as a failure of that sound.
  for (const thrown of [new Error(''), '', undefined, []]) {
    const { sounds } = examine(
      {
        id: 'box/1',
        name: 'Box',
        family: 'echo',
        // Quiet while its delay is measured, which happens at a level of its own.
        make: () => (l, r, a, b) => {
          if (l[0] === 0.125) throw thrown
          a.set(l)
          b.set(r)
        },
      },
      rate,
      {
        tones: {},
        sounds: [
          {
            name: 'odd',
            family: 'test',
            x: { l: new Float32Array(128).fill(0.125), r: new Float32Array(128), stop: 128 },
          },
        ],
      },
    )
    assert.match(sounds[0].error, /./)
  }
})

test('a wire reads as a wire at every rate', () => {
  // At 192 kHz a bin of a short spectrum is so wide that a note hides what is beside it.
  for (const hz of [44100, 96000, 192000]) {
    const at = signals(hz),
      look = name => read(name, at[name], at[name], hz)
    assert.ok(
      look('pair').sidebands.every(v => v < -100),
      `pair at ${hz}`,
    )
    assert.ok(look('fold13000').worst < -100, `fold at ${hz}`)
    for (const { gain } of look('ladder1000')) close(gain, 0, 0.01, `ladder at ${hz}`)
  }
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
  // The curve for drawing holds the same story: ms from the start of the hit, dB.
  const at = ms => deep.curve.find(([t]) => t === ms)[1]
  close(at(-20), 0, 0.01, 'before the hit')
  close(at(20), -11, 0.15, 'deepest point')
  close(at(500), -6, 0.02, 'settled')
})

test('bursts and the spike show how a slow stage and a lookahead behave', () => {
  const held = ride(() => -3)
  assert.ok(measure('bursts', held).every(({ left }) => Math.abs(left) < 0.01))
  // Each burst leaves a cut of its own, from 1 to 5 dB.
  const lengths = [1, 4, 16, 64, 256],
    cut = ride(t => {
      const k = Math.min(4, Math.floor((t + 1) / 1.2)),
        since = t + 1 - k * 1.2 - 0.2
      return since > lengths[k] / 1000 ? -(k + 1) : 0
    })
  for (const [k, { left }] of measure('bursts', cut).entries()) close(left, -(k + 1), 0.01, `after ${lengths[k]} ms`)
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
  // The first and the last sample count too.
  for (const spot of [0, 299]) {
    const l = new Float32Array(300)
    l[spot] = 0.5
    assert.equal(truePeak({ l, r: l }), 0.5)
  }
  // High notes, where samples land far from the peaks and short filters read wrong.
  for (const hz of [12000, 17000, 19200, 20500, 21600]) {
    const l = Float32Array.from({ length: 4800 }, (_, i) => 0.7 * Math.sin((2 * Math.PI * hz * i) / rate + 0.3))
    close(20 * Math.log10(truePeak({ l, r: l }) / 0.7), 0, 0.02, `true peak at ${hz} Hz`)
  }
  // The curve rises to 0.75 between two samples of 0.38, above a lone sample of 0.5.
  const compare = (x, what) => {
    const samples = 20 * Math.log10(x.reduce((p, v) => Math.max(p, Math.abs(v)), 0)),
      best = 20 * Math.log10(reference(64)(x)),
      found = 20 * Math.log10(truePeak({ l: x, r: x }))
    assert.ok(found >= samples && Math.abs(found - best) < 0.05, `${what}: ${found}, reference ${best}`)
    return found - samples
  }
  const l = new Float32Array(400)
  l[40] = 0.5
  l.set([0.1, -0.15, 0.3, -0.38, 0.38, 0.38, -0.38, 0.3, -0.15, 0.1], 200)
  assert.ok(compare(l, 'hidden peak') > 3)
  // Two peaks far apart. What one of them reads must not hide the other, neither
  // next to it nor in the other channel.
  const pair = new Float32Array(400)
  pair.set([0.55, 0.55], 300)
  const alone = compare(pair, 'one peak')
  pair.set([-0.65, 0.65, 0.65, -0.65], 10)
  assert.ok(compare(pair, 'and another at the edge') > alone - 1.5)
  for (let k = 0; k < 20; k++) {
    const noise = random(k + 1),
      loud = () => Float32Array.from({ length: 400 }, (_, i) => (i < 40 || i >= 360 ? 0 : noise() * 2 - 1)),
      left = loud(),
      right = loud(),
      single = x => truePeak({ l: x, r: x })
    assert.equal(truePeak({ l: left, r: right }), Math.max(single(left), single(right)), `two channels ${k}`)
  }
  // Noise that jumps between loud and quiet. Averaging three neighbours takes out
  // the notes just below half the rate, where no short filter is right. Silent at
  // both ends, since the reference leaves out the first and last 32 frames.
  const rng = random(1973)
  for (let k = 0; k < 30; k++) {
    const x = Float32Array.from({ length: 400 }, (_, i) =>
      i < 40 || i >= 360 ? 0 : (rng() * 2 - 1) * ((i >> 5) % 3 ? 0.3 : 1),
    )
    compare(
      x.map((v, i) => v / 2 + ((x[i - 1] ?? 0) + (x[i + 1] ?? 0)) / 4),
      `noise ${k}`,
    )
  }
})

test('nothing between the quarters can hide a peak from them', () => {
  // truePeak looks at both samples and the three quarters between them. It leaves out
  // the other twelve places when all five are below 0.9 of the peak. That is safe if
  // each of the twelve filters is close to a mix of those five readings. The mix can
  // give 0.9 for each unit of weight, and what is left over 1 for each unit of taps.
  // Any mix proves a limit. This looks for a good one: least squares, repeated with
  // more weight on what is small already, which leads to the smallest sum of sizes.
  const spot = at => Float64Array.from({ length: 64 }, (_, i) => Number(i === at)),
    known = [spot(31), spot(32), ...quarters]
  for (const [n, taps] of others.entries()) {
    let least = Number.POSITIVE_INFINITY,
      mix = known.map(() => 1),
      rest = [...taps]
    for (let turn = 0; turn < 60; turn++) {
      const heavy = v => 1 / Math.max(1e-6, Math.abs(v)),
        rows = known.map((a, j) => [
          ...known.map(
            (b, k) => a.reduce((sum, v, i) => sum + v * b[i] * heavy(rest[i]), 0) + (j === k ? 0.9 * heavy(mix[j]) : 0),
          ),
          a.reduce((sum, v, i) => sum + v * taps[i] * heavy(rest[i]), 0),
        ])
      // Gauss and Jordan. The added diagonal keeps every pivot above 0.
      for (const [j, row] of rows.entries()) {
        const pivot = row[j]
        for (let k = 0; k <= known.length; k++) row[k] /= pivot
        for (const other of rows)
          if (other !== row) {
            const times = other[j]
            for (let k = 0; k <= known.length; k++) other[k] -= times * row[k]
          }
      }
      mix = rows.map(row => row.at(-1))
      rest = [...taps].map((v, i) => v - known.reduce((sum, a, j) => sum + a[i] * mix[j], 0))
      const size = list => list.reduce((sum, v) => sum + Math.abs(v), 0)
      least = Math.min(least, 0.9 * size(mix) + size(rest))
    }
    assert.ok(least < 1, `filter ${n} can reach ${least}`)
  }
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
  // Left up and right down. Added together they would look like nothing.
  const apart = { l: clean.l.map(v => v + 0.1), r: clean.r.map(v => v - 0.1), stop: clean.stop }
  close(hear(clean, apart).dc, 0.1, 0.01, 'opposite offsets')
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
  // The same delay, found from a click. Noise has none to find.
  const late = () => {
    const store = new Float32Array(16384)
    return (l, _r, a, _b, at) => {
      store.set(l, at)
      for (let i = 0; i < l.length; i++) a[i] = store[at + i - 72] ?? 0
    }
  }
  assert.equal(delay(late, rate), 72)
  assert.equal(delay(box(), rate), 0)
  assert.equal(
    delay(
      box((_, i) => Math.sin(i * i)),
      rate,
    ),
    0,
  )
})

test('a limiter has to hold its ceiling on every sound', () => {
  const settings = { audioLimiterCeiling: -6, audioLimiterOversample: 2 },
    limiter = { id: 'limiter/1', name: 'Box', family: 'limiter', settings },
    exact = { quarter: { sample: -6, between: -6 } },
    look = sound =>
      findings(limiter, exact, [{ sound: 'bell', in: -20, sideIn: 0, sideOut: 0, dc: 0, ...sound }]).map(f => f.kind)
  assert.deepEqual(look({ peak: -6, between: -5.95 }), [])
  assert.deepEqual(look({ peak: -2, between: -2 }), ['ceiling', 'between'])
  assert.deepEqual(look({ peak: -6, between: -5 }), ['between'])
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
  // A dead device has nothing to compare. That is a fault, not a pass.
  const dead = flip(
    each(() => 0),
    patterns,
  )
  assert.equal(dead.comeback, null)
  assert.deepEqual(
    findings(device, {}, [], dead).map(f => f.kind),
    ['silent'],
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

// None of the tour tests decode a recording, so they also run without ffmpeg.
test('every bend is finite, repeatable and as loud as its sound', () => {
  const x = render('acid', { rate }),
    n = 0.3 * rate
  for (const kind of bendNames) {
    const y = bend(kind, x, n, rate)
    let peak = 0
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(y.l[i]), Math.abs(y.r[i]))
    assert.ok([...y.l, ...y.r].every(Number.isFinite), kind)
    // The fades at the ends may take a little off the top.
    assert.ok(peak > 0.6 && peak <= 0.8001, `${kind} peaks at ${peak}`)
    assert.deepEqual(bend(kind, x, n, rate), y, kind)
    // Every bend has to change the sound, and not by a hair.
    if (kind !== 'raw') {
      const raw = bend('raw', x, n, rate)
      let sum = 0,
        off = 0
      for (let i = 0; i < n; i++) {
        sum += raw.l[i] ** 2
        off += (y.l[i] - raw.l[i]) ** 2
      }
      assert.ok(off > 0.05 * sum, `${kind} leaves the sound as it was`)
    }
  }
  // Known shapes on a steady 1: two full stops in the tremolo, six steps in the surge.
  const one = new Float32Array(n).fill(1),
    steady = { l: one, r: one, stop: n },
    middle = (kind, u) => bend(kind, steady, n, rate).l[Math.round(u * n)]
  for (const [k, wanted] of [0.01, 1, 0.1, 1, 0.032, 1].entries())
    close(middle('surge', (k + 0.5) / 6), wanted, 1e-6, `surge ${k}`)
  close(middle('tremolo', 0.25 / 14 / 0.3), 1, 0.01, 'tremolo open')
  close(middle('tremolo', 0.75 / 14 / 0.3), 0, 0.01, 'tremolo shut')
  // A rising ramp has to come out falling.
  const ramp = Float32Array.from({ length: n }, (_, i) => i / n),
    back = bend('backwards', { l: ramp, r: ramp, stop: n }, n, rate)
  assert.ok(back.l[n / 4] > back.l[n / 2] && back.l[n / 2] > back.l[(3 * n) / 4])
})

test('--music sets the sound options that WaterfallMusic sets', () => {
  const project = readFileSync(new URL('../packages/waterfall-core/music/waterfallmusic/project.ts', import.meta.url), 'utf8')
  const copies = readFileSync(new URL('../packages/waterfall-core/music/waterfallmusic/effect-copies.ts', import.meta.url), 'utf8')
  assert.match(project, /\.\.\.musicProcessing,\s+hostedChains:/)
  const options = copies.match(/export const musicProcessing = \{([^}]+)\} as const/)[1]
  // One option has another name on its way to the kernel. See insert-path.ts.
  const outside = { followSteps: 'warmthFollowsSteps' }
  for (const name of Object.keys(musicSound)) assert.match(options, new RegExp(`\\b${outside[name] ?? name}: true,`), name)
})

const packed = ['take/koto', 'take/kick', 'pad/drums-minitick', 'break/pss795-beat80s', 'loop/sequence-magicjd']
const named = name => recordings().find(r => r.name === name)
test('the packed WaterfallMusic recordings open to the sound they hold', () => {
  // The lengths stand in the first 32 bits of each packed recording.
  for (const [name, frames, rate] of [
    ['take/koto', 64000, 32000],
    ['take/kick', 5634, 32000],
    ['break/pss795-beat80s', 40673, 24000],
    ['loop/sequence-magicjd', 47995, 24000],
  ]) {
    const take = named(name).take()
    assert.deepEqual([take.left.length, take.rate], [frames, rate], name)
    // Read wrongly, the packed bytes are noise: neighbours then differ by twice its power.
    let power = 0,
      steps = 0
    for (let i = 1; i < frames; i++) {
      power += take.left[i] ** 2
      steps += (take.left[i] - take.left[i - 1]) ** 2
    }
    assert.ok(steps < power, `${name}: ${steps / power}`)
  }
  for (const entry of recordings().filter(r => r.take)) {
    const peak = entry.take().left.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
    assert.ok(peak > 0.05 && peak <= 1, `${entry.name} peaks at ${peak}`)
  }
})

// Needs ffmpeg, which the machines for the pull requests do not have. Every run of
// deep.mjs that plays recordings checks the length too.
const silent = spawnSync('ffmpeg', ['-version']).error ? 'no ffmpeg here' : false
test('a packed take is heard from its first sample to its last', { skip: silent }, () => {
  for (const name of packed) {
    const entry = named(name),
      { left, rate } = entry.take()
    const x = excerpt(entry, { rate, seconds: 40, tail: 0 }),
      peak = left.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
    assert.equal(x.stop, left.length, name)
    // The last 4 ms fade out, and the loudest sample before that comes to 0.8.
    let most = 0
    for (let i = 0; i < left.length - 0.004 * rate; i++)
      most = Math.max(most, Math.abs(x.l[i] - (0.8 * left[i]) / peak))
    assert.ok(most < 1e-3, `${name} is off by ${most}`)
  }
})

test('a silent recording cannot count as a tested sound', { skip: silent }, () => {
  const empty = { name: 'take/blank', take: () => ({ left: new Float32Array(2400), rate }) }
  assert.throws(() => excerpt(empty, { rate }), /take\/blank.*silent/)
})

test('a nonfinite sample outside the loudest excerpt still fails a recording', () => {
  const left = new Float32Array(3 * rate)
  left[80] = 0.5
  left[2 * rate] = Number.NaN
  assert.throws(() => excerpt({ name: 'take/bad', take: () => ({ left, rate }) }, { rate }), /take\/bad.*nonfinite/)
})

test('a packed take uses just its own frames of a shared buffer', { skip: silent }, () => {
  const frames = new Float32Array(2420)
  frames[0] = 1
  frames[20 + 80] = 0.5
  const take = () => ({ left: frames.subarray(20), rate })
  // An extra 20 frames slip through the one millisecond tolerance on the decoded length.
  const x = excerpt({ name: 'take/view', take }, { rate, seconds: 0.05, tail: 0 })
  assert.equal(x.stop, 2400)
  assert.equal(x.l[0], 0)
  close(x.l[80], 0.8, 1e-6, 'the impulse in the selected take')
})

test('the shipped recordings are all found', () => {
  const list = recordings()
  assert.equal(new Set(list.map(r => r.name)).size, list.length)
  // At least as many as shipped when this was written. New ones may join.
  for (const [family, count] of Object.entries({
    drum: 6,
    take: 16,
    pad: 208,
    note: 12,
    break: 16,
    loop: 12,
    water: 1,
    room: 4,
    field: 20,
    bird: 14,
    voice: 44,
    radio: 13,
    music: 2,
  }))
    assert.ok(list.filter(r => r.family === family).length >= count, family)
})

test('a tour needs a measurable raw input for every sound', () => {
  // The only nonzero sample disappears in the opening fade.
  const l = new Float32Array(rate)
  l[0] = 1
  const sound = { name: 'missing', family: 'drum', x: { l, r: l, stop: rate } }
  assert.throws(() => layout([sound], rate), /missing.*raw/)
})

test('the tour names the right sound, leaves a wire alone and catches a device that sticks or dies', () => {
  const sounds = ['kick', 'acid', 'bell'].map(name => ({
      name,
      family: bank[name].family,
      x: render(name, { rate }),
    })),
    track = layout(sounds, rate, { raw: 0.4, bent: 0.1 }),
    device = { id: 'box/1', name: 'Box', family: 'warm' }
  // `gain` sees the frame it is on.
  const gained = gain => box((v, i) => v * gain(i))
  const wire = sum(tour(box(), rate, track))
  assert.deepEqual([wire.comeback, wire.settled, wire.gone, wire.mute], [0, 0, 0, 0])
  assert.ok(Object.values(wire.shift).every(v => Math.abs(v) < 0.001))
  assert.deepEqual(findings(device, {}, [], undefined, wire), [])
  // Four times louder during one stop only. That stop has to be the loudest.
  const stop = track.stops.find(s => s.sound === 'acid' && s.bend === 'spin'),
    spike = tour(
      gained(i => (i >= stop.at && i < stop.at + stop.n ? 4 : 1)),
      rate,
      track,
    )
  const top = sum(spike).loudest[0]
  assert.deepEqual([top.sound, top.bend], ['acid', 'spin'])
  close(spike.stops[track.stops.indexOf(stop)].gain, 12.04, 0.01, 'gain of one stop')
  // The same through 300 frames of delay, which must not move the blame.
  const held = [new Float32Array(300), new Float32Array(300)]
  const slow = tour(
    () => (l, r, a, b, at) => {
      const gain = i => (i >= stop.at && i < stop.at + stop.n ? 4 : 1)
      for (const [side, x, y] of [
        [0, l, a],
        [1, r, b],
      ])
        for (let i = 0; i < x.length; i++) {
          const p = (at + i) % 300
          y[i] = held[side][p]
          held[side][p] = x[i] * gain(at + i)
        }
    },
    rate,
    track,
    300,
  )
  close(slow.stops[track.stops.indexOf(stop)].gain, 12.04, 0.01, 'gain of one delayed stop')
  // Half as loud for good once it hears one particular stop. A rest does not bring
  // it back, and neither do eight returns of the first sound.
  const worn = () => {
    let gain = 1
    return (l, r, a, b, at) => {
      for (let i = 0; i < l.length; i++) {
        if (l[i] && at + i >= stop.at && at + i < stop.at + stop.n) gain = 0.5
        a[i] = l[i] * gain
        b[i] = r[i] * gain
      }
    }
  }
  const stuck = sum(tour(worn, rate, track))
  close(stuck.comeback, -6.02, 0.05, 'comeback')
  close(stuck.settled, -6.02, 0.05, 'and still, after eight returns')
  assert.deepEqual(
    findings(device, {}, [], undefined, stuck).map(f => f.kind),
    ['tour-stuck'],
  )
  // Level matching may be off at first, never for good. Others may not be off at all.
  const off = (family, comeback, settled) =>
    findings({ ...device, family }, {}, [], undefined, { ...wire, comeback, settled }).map(f => f.kind)
  assert.deepEqual([off('warm', 2.5, 0.1), off('glue', 2.5, 0.1), off('tape', 2.5, 0.1)], [[], [], ['tour-stuck']])
  assert.deepEqual([off('warm', 2.5, -2.5), off('tape', 0.1, 0.6)], [['tour-stuck'], ['tour-stuck']])
  // Memory explains a few dB, not a whole sound that is missing.
  assert.deepEqual([off('warm', -9, 0), off('glue', 3.2, 0)], [['tour-stuck'], ['tour-stuck']])
  // Silence after the rest, after the tour, and a wrong level on top of that.
  const quiet = counts => findings(device, {}, [], undefined, { ...wire, ...counts }).map(f => f.kind)
  assert.deepEqual(quiet({ comeback: null, settled: null, gone: 8, mute: 8 }), ['silent', 'tour-silent'])
  assert.deepEqual(quiet({ settled: -6.02, gone: 3 }), ['tour-silent', 'tour-stuck'])
  // Mute for some of the eight returns, and right again at the end. Each return is as
  // long as the first stop, in whole blocks, after 2.5 seconds of rest.
  const turn = Math.floor(track.stops[0].n / 128) * 128,
    again = track.l.length + Math.ceil((2.5 * rate) / 128) * 128
  for (const [from, to] of [
    [0, 1],
    [3, 5],
  ]) {
    // Only the device that hears the tour breaks. It is the first one made.
    let made = 0
    const mute = sum(
      tour(
        () => {
          const broken = made++ === 0
          return box((v, i) => (broken && i >= again + from * turn && i < again + to * turn ? 0 : v))()
        },
        rate,
        track,
      ),
    )
    assert.deepEqual([mute.gone, mute.settled], [to - from, 0])
    for (const family of ['warm', 'tape'])
      assert.deepEqual(
        findings({ ...device, family }, {}, [], undefined, mute).map(f => f.kind),
        ['tour-silent'],
      )
  }
  // Mute in the middle for both devices. The rest is no better than the tour then.
  const both = sum(
    tour(
      gained(i => (i >= again + turn && i < again + 7 * turn ? 0 : 1)),
      rate,
      track,
    ),
  )
  assert.deepEqual([both.gone, both.mute, both.comeback, both.settled], [6, 6, 0, 0])
  // A device that skips its work leaves the block before it in the buffers. That is
  // silence, not sound.
  const lazy = sum(
    tour(
      () => (l, r, a, b, at) => {
        if (at >= stop.at && at < stop.at + stop.n) return
        a.set(l)
        b.set(r)
      },
      rate,
      track,
    ),
  )
  assert.ok(lazy.silent.some(s => s.stop === 'acid, spin'))
  // Noise in the delay and in the rest of the last block, silence in the stop itself.
  // Alone it is just as silent, so nothing broke on the way. Every device after the first two plays
  // the stop alone, after its rest.
  let count = 0
  const edge = tour(
    () => {
      const from = count++ >= 2 ? again - track.l.length : 0
      return (_l, _r, a, b, at) => {
        for (let i = 0; i < 128; i++) a[i] = b[i] = at + i < from + 100 || at + i >= from + stop.n + 100 ? 0.01 : 0
      }
    },
    rate,
    { ...track, stops: [{ ...stop, at: 0 }] },
    100,
  )
  assert.ok(edge.stops[0].silentAlone < -130, `${edge.stops[0].silentAlone}`)
  // One stop drops out for a device that has been running. By itself it plays.
  const holed = sum(
    tour(
      gained(i => (i >= stop.at && i < stop.at + stop.n ? 0 : 1)),
      rate,
      track,
    ),
  )
  assert.deepEqual(
    holed.silent.map(s => s.stop),
    ['acid, spin'],
  )
  const lost = (family, silent, id = device.id, at = rate) =>
    findings({ ...device, id, family }, {}, [], undefined, { ...wire, silent }, at).map(f => f.kind)
  assert.deepEqual([lost('warm', holed.silent), lost('vent', holed.silent)], [['tour-silent'], ['tour-silent']])
  // A gate that stays shut below -50 dB, on a tour with one faint sound. Shut both
  // times, so no fault. The same silence from a clear sound is one, unless a filter did it.
  const faint = layout(
      [
        ...sounds,
        {
          name: 'faint',
          family: 'tone',
          x: { ...sounds[1].x, l: sounds[1].x.l.map(v => v / 2000), r: sounds[1].x.r.map(v => v / 2000) },
        },
      ],
      rate,
      { raw: 0.4, bent: 0.1 },
    ),
    gate = sum(
      tour(
        box(v => (Math.abs(v) < 0.003 ? 0 : v)),
        rate,
        faint,
      ),
    )
  // The same for a gate that starts out open and shuts after a second of quiet.
  // Fresh from the shop it would let the faint sound through.
  const slowly = sum(
    tour(
      () => {
        let quiet = 0
        return box(v => {
          quiet = Math.abs(v) < 0.003 ? quiet + 1 : 0
          return quiet > rate ? 0 : v
        })()
      },
      rate,
      faint,
    ),
  )
  assert.ok(slowly.silent.length > 0 && slowly.silent.every(s => s.stop.startsWith('faint') && s.alone < -100))
  assert.ok(gate.silent.length > 5 && gate.silent.every(s => s.stop.startsWith('faint') && s.alone < -100))
  assert.deepEqual(lost('undertow', gate.silent), [])
  // What real filters did, and what a mute with some hiss left would do in their place:
  // device, stop, level in, on the tour and by itself, findings and rate.
  for (const [id, stop, into, out, alone, kinds, at] of [
    // The Ladder at 44.1, 96 and 192 kHz. It takes out a tone that high, but not all of it.
    ['vent/3', 'intersample, tremolo', -3, -104.5, -104.5, []],
    ['vent/3', 'intersample, spin', -3, -107.6, -114.7, []],
    ['vent/3', 'intersample, backwards', 0, -101.6, -124, []],
    ['vent/3', 'intersample, tremolo', -3, -128.5, -128.5, []],
    ['vent/3', 'intersample, tremolo', -3, -140, -140, ['tour-silent']],
    // It passes the clicks of a surge, and crushed to 4 kHz the tone is nearly a constant.
    ['vent/3', 'intersample, surge', -3, -106, -106, ['tour-silent']],
    ['vent/3', 'intersample, crush', -3, -106, -106, ['tour-silent']],
    // Two more filters take the tone out where it is four times as high, and only there.
    ['vent/1', 'intersample, tremolo', -3, -108.7, -109.9, [], 192000],
    ['vent/1', 'intersample, tremolo', -3, -108.7, -109.9, ['tour-silent'], 48000],
    ['vent/4', 'intersample, sweep', -8, -105, -101.1, [], 192000],
    ['vent/4', 'intersample, sweep', -8, -140, -140, ['tour-silent'], 192000],
    ['vent/4', 'intersample, tremolo', -3, -103.8, -102.3, [], 192000],
    // The lowest rate where that happens.
    ['vent/1', 'intersample, tremolo', -3, -106.5, -107.5, [], 176400],
    ['vent/4', 'intersample, tremolo', -3, -100.9, -99.38, [], 176400],
    ['vent/4', 'intersample, tremolo', -3, -100.9, -99.38, ['tour-silent'], 96000],
    // The diode ladder opens further for a whisper after a rest. A mute takes more than that.
    ['vent/4', 'whisper, sweep', -74, -103.2, -81, []],
    ['vent/4', 'whisper, sweep', -74, -110, -81, ['tour-silent']],
    ['vent/4', 'whisper, wobble', -63, -103.2, -81, ['tour-silent']],
    ['vent/3', 'whisper, wobble', -63, -110, -82.7, ['tour-silent']],
    // Anything else that can be heard by itself has to be there on the tour.
    ['undertow/6', 'whisper, sweep', -74, -110, -74, ['tour-silent']],
    ['undertow/6', 'whisper, sweep', -74, -140, -110, ['tour-silent']],
    ['undertow/6', 'whisper, sweep', -74, -120.1, -120.2, []],
  ])
    assert.deepEqual(
      lost(id.split('/')[0], [{ stop, family: 'test', in: into, out, alone }], id, at),
      kinds,
      [id, stop, out, alone].join(' '),
    )
  // A bad sample hides in the rest after the tour. It still has to be found.
  const last = track.stops.at(-1)
  assert.throws(
    () =>
      tour(
        gained(i => (i > last.at + last.n + rate ? Number.NaN : 1)),
        rate,
        track,
      ),
    /after bell, selfFm/,
  )
  assert.throws(
    () =>
      tour(
        gained(i => (i > stop.at ? Number.NaN : 1)),
        rate,
        track,
      ),
    /on acid, spin/,
  )
  assert.deepEqual(
    findings(device, {}, [], undefined, { error: 'nonfinite sample' }).map(f => f.kind),
    ['failed'],
  )
})
