import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/src/audio/limiter-program.ts'], bundle: true, format: 'esm',
  platform: 'neutral', target: 'es2022', minify: true, write: false,
})
const { createLimiterProgram } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const base = {
  levelDb: 0, attackMs: 1, releaseMs: 100, kneeDb: 0, link: 1, order: 2,
  enhance: 0, masking: 0, safe: false,
}
function program(settings = {}, rate = 48000) {
  const p = createLimiterProgram(rate)
  p.configure({ ...base, ...settings })
  return p
}
function feed(p, n, l, r = l) {
  for (let i = 0; i < n; i++) p.tick(l, r, .5)
  return p
}

test('one left impulse passes to the fast catch without a slow, deep dip on the right', () => {
  for (const rate of [8000, 44100, 48000, 96000, 192000]) {
    for (const order of [1, 2]) {
      const p = program({ attackMs: .05, order }, rate)
      p.tick(1, .1, .5)
      assert.ok(p.left > .98)
      for (let i = 0; i < rate / 100; i++) {
        assert.ok(p.right > .098 && p.right <= .1)
        p.tick(0, .1, .5)
      }
    }
  }
})

test('link blends sustained main reduction in decibels between independent and equal gains', () => {
  for (const link of [0, .5, 1]) {
    const p = feed(program({ link }), 4800, 1, .1)
    assert.ok(Math.abs(p.left - .5) < 1e-10)
    assert.ok(Math.abs(p.right - .1 * .5 ** link) < 1e-10)
    assert.ok(Math.abs(p.mainDb - 20 * Math.log10(2)) < 1e-10)
  }
})

test('the two detector poles, attack, knee and crest-dependent recovery operate upstream of the catch', () => {
  const a = feed(program({ order: 1 }), 48, 1)
  const b = feed(program(), 48, 1)
  const c = feed(program({ attackMs: 5 }), 48, 1)
  assert.ok(a.mainDb > b.mainDb && b.mainDb > c.mainDb)
  assert.equal(feed(program(), 2400, .45).left, .45)
  assert.ok(feed(program({ kneeDb: 6 }), 2400, .45).left < .44)
  function recovery(length, releaseMs) {
    const p = feed(program({ order: 1, attackMs: .05, releaseMs }), length, 1)
    const before = p.mainDb
    return feed(p, 192, .01).mainDb / before
  }
  assert.ok(recovery(240, 50) < recovery(9600, 50))
  assert.ok(recovery(240, 150) > recovery(240, 50))
})

test('slow leveling follows a loud passage, preserves stereo and fades out on disable', () => {
  const p = feed(program({ levelDb: -12 }), 1, .4, -.2)
  assert.equal(p.levelDb, 0)
  feed(p, 96000, .4, -.2)
  assert.ok(p.levelDb > 10 && p.levelDb < 10.1)
  assert.equal(p.mainDb, 0)
  assert.equal(p.right, -.5 * p.left)
  p.configure(base)
  assert.ok(feed(p, 1, .4).levelDb > 9)
  assert.equal(feed(p, 6000, .4).levelDb, 0)
})

test('enhancement responds to stereo width and history, settles to unity and respects Safe headroom', () => {
  const active = { enhance: 1 }
  const mono = feed(program(active), 48, .3)
  const wide = feed(program(active), 48, .3, -.3)
  const safe = feed(program({ ...active, safe: true }), 48, .3)
  assert.ok(mono.left > wide.left && wide.left > safe.left && safe.left > .3)
  assert.equal(wide.right, -wide.left)
  assert.equal(feed(program({ ...active, safe: true }), 48, .5).left, .5)
  assert.ok(feed(program({ enhance: 1.25 }), 48, .3).left > mono.left)
  for (let i = 0; i < 24000; i++) {
    const sample = .3 * Math.sin(2 * Math.PI * 997 * i / 48000)
    mono.tick(sample, sample, .5)
    if (i > 22000) assert.equal(mono.left, sample)
  }
  assert.equal(mono.enhancementDb, 0)
})

test('the band error estimate limits exposed changes without changing the unrestrained estimate', () => {
  function burst(hz, masking) {
    const p = program({ enhance: 1, masking })
    for (let i = 0; i < 120; i++) {
      const v = .3 * Math.sin(2 * Math.PI * hz * i / 48000)
      p.tick(v, v, .5)
    }
    return p
  }
  const raw = burst(2800, 0), partial = burst(2800, .5), limited = burst(2800, 1)
  assert.ok(raw.exposureDb > 0)
  assert.equal(raw.exposureDb, limited.exposureDb)
  assert.ok(raw.enhancementDb > partial.enhancementDb && partial.enhancementDb > limited.enhancementDb)
  assert.ok(Math.abs(burst(90, 1).exposureDb - limited.exposureDb) > .01)
})

test('minified program survives serialization, extreme samples and live edits with no added delay', () => {
  const make = runInNewContext('(' + createLimiterProgram.toString() + ')')
  for (const rate of [8000, 48000, 192000]) {
    const p = make(rate)
    const s = { ...base, levelDb: -6, enhance: 1, masking: .9 }
    p.configure(s)
    p.tick(NaN, .01, .5)
    assert.equal(p.left, 0)
    assert.equal(p.right, .01)
    for (let i = 0; i < 3000; i++) {
      if (i % 128 === 0) p.configure(i % 256 === 0 ? s : base)
      p.tick(i === 130 ? Infinity : Math.sin(i * .03), i === 401 ? 3e38 : 0, .02)
      assert.ok(Number.isFinite(p.left + p.right + p.levelDb + p.mainDb + p.exposureDb + p.enhancementDb))
    }
    assert.equal(feed(p, 200, 0).right, 0)
    assert.equal(p.left, 0)
  }
})

test('the Music leveler releases after a sustained note only when both sides subside', () => {
  for (const rate of [44100, 48000, 96000]) {
    const make = gaps => {
      const p = createLimiterProgram(rate)
      p.configure({ ...base, levelDb: -12, releaseMs: 200 }, gaps)
      return p
    }
    const slow = make(false), quick = make(true), left = make(true), right = make(true)
    for (const stage of [slow, quick, left, right]) feed(stage, .3 * rate, .8)
    assert.equal(slow.levelDb, quick.levelDb)
    assert.ok(quick.levelDb > 10)
    const atEnd = quick.levelDb
    feed(slow, .15 * rate, .01)
    feed(quick, .15 * rate, .01)
    assert.ok(quick.levelDb < atEnd / 2)
    assert.ok(slow.levelDb > atEnd * .9)
    feed(left, .15 * rate, .8, .01)
    feed(right, .15 * rate, .01, .8)
    assert.equal(left.levelDb, right.levelDb)
    assert.ok(left.levelDb >= atEnd)
  }
})

test('the Music leveler follows a held bass note across zero crossings', () => {
  const a = createLimiterProgram(48000), b = createLimiterProgram(48000)
  for (const levelDb of [-4, -12, -24]) {
    a.configure({ ...base, levelDb })
    b.configure({ ...base, levelDb }, true)
    for (let i = 0; i < 24000; i++) {
      const sample = .8 * Math.sin(i * Math.PI / 1200)
      a.tick(sample, 0, .5)
      b.tick(sample, 0, .5)
      assert.equal(b.levelDb, a.levelDb)
    }
  }
})
