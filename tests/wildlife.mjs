import { test } from 'node:test'
import assert from 'node:assert/strict'

export function wildlifeTests(module) {
  const { wildlife, cricketPhrase, songPhrase, songNames, naturePresets } = module
  const s = wildlife.defaults
  test('perches remain repeatable as a chorus grows, wing pulses leave space for the next call', () => {
    for (const state of Object.values(naturePresets)) {
      for (const [key, [, min, max]] of Object.entries(wildlife.controls))
        assert.ok(state[key] >= min && state[key] <= max, key)
      for (let i = 0; i < 18; i++) {
        const p = cricketPhrase(state, i, 0)
        const more = cricketPhrase({ ...state, audioCricketCount: 18 }, i, 4)
        assert.equal(p.pan, more.pan)
        assert.equal(p.pitch, more.pitch)
        assert.ok(Math.abs(p.pan) <= 1)
        assert.ok(p.interval > p.length)
        assert.deepEqual(p, cricketPhrase(state, i, 0))
      }
    }
    const short = cricketPhrase(
      { ...s, audioCricketSpan: 90, audioCricketPulses: 10, audioCricketRate: 6 },
      0,
      3,
    )
    assert.ok(short.length > 0.65 && short.interval > short.length)
  })
  test('five singing voices have distinct timing, shift in octaves and answer from the opposite bank', () => {
    const patterns = new Set()
    for (let i = 1; i <= songNames.length; i++) {
      const a = { ...s, audioSongType: i, audioSongReply: 0 }
      const notes = songPhrase(a, 0)
      const up = songPhrase({ ...a, audioSongPitch: 12, audioSongPace: 2 }, 0)
      const b = songPhrase({ ...a, audioSongReply: 100 }, 0)
      patterns.add(notes.map((n) => n.when).join())
      assert.equal(b.length, notes.length * 2)
      notes.forEach((n, k) => {
        assert.equal(up[k].from, 2 * n.from)
        assert.equal(up[k].length, n.length * 0.5)
        assert.equal(n.pan, -b[k + notes.length].pan)
        assert.ok(b[k + notes.length].when > n.when + n.length)
      })
      for (const value of [-100, 100])
        for (const n of songPhrase({ ...a, audioSongPan: value }, 2)) assert.equal(n.pan, Math.sign(value))
    }
    assert.equal(patterns.size, 5)
  })
}

export async function renderWildlife(page, code) {
  const results = await page.evaluate(async (source) => {
    const { audioNodes, wildlifeVoices, wildlife } = await import(
      'data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(source)))
    )
    const rates = [24000, 44100, 48000, 96000]
    const runs = []
    for (const rate of rates)
      for (const kind of ['birds', 'insects', 'off']) {
        const t = new OfflineAudioContext(2, rate * 2, rate)
        const nodes = audioNodes(t)
        const voice = wildlifeVoices(nodes, { Birds: t.destination, Crickets: t.destination })
        const state = {
          ...wildlife.defaults,
          audioBirdsong: kind === 'birds' ? 100 : 0,
          audioSongPan: -100,
          audioSongReply: 0,
          audioCrickets: kind === 'insects' ? 100 : 0,
          audioCricketCount: 18,
          audioCricketRate: 6,
          audioCricketPulses: 6,
        }
        voice.update(state)
        for (let now = 0.008; now < 2; now += 0.04) voice.schedule(state, now, now + 0.14)
        const buffer = await t.startRendering()
        const peak = (ear) => buffer.getChannelData(ear).reduce((max, v) => Math.max(max, Math.abs(v)), 0)
        runs.push([rate, kind, peak(0), peak(1)])
      }
    return runs
  }, code)
  for (const [rate, kind, l, r] of results) {
    assert.ok(Number.isFinite(l + r) && Math.max(l, r) < 0.7, kind + ' at ' + rate)
    if (kind === 'birds') assert.ok(l > 0.02 && r < 1e-6)
    if (kind === 'insects') assert.ok(Math.min(l, r) > 0.015)
    if (kind === 'off') assert.equal(l + r, 0)
  }
  console.log(
    'Wildlife audio peak',
    Math.max(...results.flatMap((r) => r.slice(2))),
    'across',
    results.length,
    'isolated renders',
  )
}
