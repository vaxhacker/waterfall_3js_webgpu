// Readings in time, rendered in Chrome from the decoded recordings on the
// clock the studio uses. Nothing opens a speaker.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { scriptureVoice } from './packages/waterfall-core/src/sim/scripture'
      import { composeLine } from './packages/waterfall-core/src/sim/scripture-cadence'
      import { scriptureCuts, scripturePresets } from './packages/waterfall-core/src/sim/scripture-design'
      import { markWords, scriptureLine } from './packages/waterfall-core/src/sim/scripture-words'
      import { startingPhrase } from './packages/waterfall-core/src/sim/scripture-phrase'
      import { audioNodes } from './packages/waterfall-core/src/sim/audio-nodes'
      import { PulseClock } from './packages/waterfall-core/src/sim/pulse-clock'
      import { defaults } from './packages/waterfall-core/src/sim/settings'
      window.speech = { scriptureVoice, composeLine, scriptureCuts, scripturePresets, markWords, scriptureLine, startingPhrase, audioNodes, PulseClock, defaults }
    `,
  },
  bundle: true, write: false, minify: true, target: 'es2022', loader: { '.webp': 'dataurl' },
})
const browser = await launchChrome({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    const name = new URL(route.request().url()).pathname.slice(1)
    if (!name) return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
    if (!/^audio\/scripture\/[a-z0-9-]+\.mp3$/.test(name)) return route.abort()
    return route.fulfill({ path: `packages/waterfall-core/public/${name}`, contentType: 'audio/mpeg' })
  })
  await page.goto('https://cascade.test/')
  await page.addScriptTag({ content: outputFiles[0].text })
  await page.evaluate(prepare)
  await checkLanding(page)
  await checkRepeats(page)
  await checkMoves(page)
  await checkDecks(page)
  await checkTempo(page)
  await checkHandover(page)
  await checkCost(page)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

/** Play one or two decks from the studio's 40 ms timer. Each event is a time
 * and what happens then: a change of settings, a deck that stops or starts,
 * or a timer that sleeps for some seconds. */
function prepare() {
  const { audioNodes, PulseClock, scriptureVoice, defaults } = window.speech
  window.base = { ...defaults, audioScripture: 100, audioScriptureTiming: 1, audioScriptureCut: 0, audioScriptureCollection: 4, audioScriptureMode: 1,
    audioScriptureWet: 0, audioScriptureSpread: 0, audioScriptureTurns: 0, audioScripturePull: 100, audioScriptureJitter: 0, audioTempo: 100, audioSwing: 0 }
  window.perform = async ({ patch = {}, seconds, rate = 22050, events = [], factory = scriptureVoice(() => .31), decks = 1 }) => {
    const ctx = new OfflineAudioContext(2, Math.round(seconds * rate), rate), nodes = audioNodes(ctx)
    const slices = [], counts = { made: 0, live: 0, most: 0 }
    // Only the voice makes these two. The echoes detach their gains as a group.
    for (const name of ['createBufferSource', 'createStereoPanner']) {
      const make = ctx[name].bind(ctx)
      ctx[name] = () => {
        const node = make(), cut = node.disconnect.bind(node)
        counts.made++
        counts.most = Math.max(counts.most, ++counts.live)
        let on = true
        node.disconnect = (...to) => { if (on && !to.length) { on = false; counts.live-- } cut(...to) }
        if (name === 'createBufferSource') {
          const start = node.start.bind(node), stop = node.stop.bind(node)
          const slice = { deck: window.speaking, rate: 1 }
          node.start = (at, offset) => { Object.assign(slice, { at, offset, rate: node.playbackRate.value }); slices.push(slice); start(at, offset) }
          node.stop = at => { slice.until = Math.min(slice.until ?? Infinity, at); stop(at) }
        }
        return node
      }
    }
    const merge = ctx.createChannelMerger(2)
    merge.connect(ctx.destination)
    const list = Array.from({ length: decks }, (_, i) => {
      const bus = ctx.createGain(), clock = new PulseClock()
      bus.connect(merge, 0, i)
      return { voice: factory(nodes, bus, clock), clock, live: !i, going: false, s: { ...window.base, ...patch } }
    })
    const frames = [], bars = []
    let asleep = 0
    const tick = async () => {
      const now = ctx.currentTime
      if (now < asleep) return
      for (const [i, d] of list.entries()) {
        window.speaking = i
        if (!d.live) continue
        d.voice.update(d.s, now + 1)
        d.voice.schedule(d.s, now + .008, now + .228)
        if (!d.going) for (const p of d.clock.resume(now, now + .008)) d.voice.pulse(d.s, p.step, p.swung, p.seconds)
        d.going = true
        d.clock.schedule(now, now + .228, 15 / d.s.audioTempo, d.s.audioSwing, p => {
          if (!i && p.step % 16 === 0) bars.push(p.time)
          d.voice.pulse(d.s, p.step, p.swung, p.seconds)
        })
        await d.voice.ready
      }
      const f = list[0].voice.read()
      if (f) frames.push({ time: f.time, status: f.status, position: f.position, cut: f.cut, now: f.score?.now })
    }
    const times = Array.from({ length: Math.floor(seconds / .04) - 1 }, (_, i) => (i + 1) * .04)
    const stops = times.map(t => ctx.suspend(t)), todo = [...events]
    await tick()
    const done = ctx.startRendering()
    for (const [i, stop] of stops.entries()) {
      await stop
      while (todo[0]?.[0] <= times[i] + 1e-6) {
        const [at, what] = todo.shift(), d = list[what.deck ?? 0]
        if (what.set) d.s = { ...d.s, ...what.set }
        if (what.sleep) asleep = at + what.sleep
        if (what.stop) { d.voice.silence(); d.live = d.going = false }
        if (what.start) d.live = true
        if (what.cue) d.voice.play(0, 1)
      }
      await tick()
      await ctx.resume()
    }
    const mix = await done
    nodes.stop()
    return { mix, slices, counts, frames, bars }
  }
  /** Where the word on the bar was put, and where the ear finds it. */
  window.landed = (slices, s, cut, seed) => {
    const score = window.speech.composeLine(cut, seed, s), rate = 2 ** (s.audioScripturePitch / 12)
    const word = score.parts.find(part => part.at === 0)
    const slice = slices.findLast(x => x.offset <= word.beat && x.at + (word.beat - x.offset) / x.rate < x.until)
    return slice.at + (word.beat - slice.offset) / rate
  }
}

async function checkLanding(page) {
  const rows = await page.evaluate(async () => {
    const { startingPhrase, scriptureCuts } = window.speech, rows = []
    for (const [audioTempo, audioScripturePitch] of [[84, 0], [126, 0], [84, -4], [126, -4]]) for (const file of ['sweet-wine', 'light', 'poured', 'season']) {
      const cut = scriptureCuts.findIndex(c => c.file === file), rate = 44100, bar = 240 / audioTempo
      const s = { ...window.base, audioTempo, audioScripturePitch, audioScriptureCut: cut }
      const { mix, slices } = await window.perform({ patch: s, seconds: 9 * bar < 24 ? 9 * bar : 24, rate })
      const at = window.landed(slices, s, cut, startingPhrase(cut, 0).seed)
      const beat = (at - .008) / bar
      // The voice must swell on the bar line, not only be told to.
      const x = mix.getChannelData(0), power = (from, to) => {
        let sum = 0
        for (let i = Math.round(from * rate); i < to * rate; i++) sum += x[i] ** 2
        return sum / (to - from)
      }
      rows.push({ file, audioTempo, audioScripturePitch, error: 1000 * (beat - Math.round(beat)) * bar, rise: power(at, at + .06) / power(at - .1, at - .04) })
    }
    return rows
  })
  console.log('SCRIPTURE · milliseconds from the bar at two tempos and two pitches', rows.map(r => `${r.file} ${r.audioTempo}/${r.audioScripturePitch}: ${Math.abs(r.error).toFixed(3)}`).join(', '))
  for (const row of rows) assert.ok(Math.abs(row.error) < 1 && row.rise > 1.5, JSON.stringify(row))
}

async function checkRepeats(page) {
  const same = await page.evaluate(async () => {
    const patch = { audioScriptureTurns: 100, audioScriptureMode: 0, audioScriptureCollection: 0, audioScriptureBars: 1, audioScriptureWet: 40, audioScriptureSpread: 60 }
    // Another random source, as after a reload, in another browser or in a file.
    const [a, b] = [await window.perform({ patch, seconds: 26 }), await window.perform({ patch, seconds: 26, factory: window.speech.scriptureVoice(() => .87) })]
    const x = a.mix.getChannelData(0), y = b.mix.getChannelData(0)
    let most = 0
    for (let i = 0; i < x.length; i++) most = Math.max(most, Math.abs(x[i] - y[i]))
    return { most, slices: a.slices.length, readings: new Set(a.frames.map(f => f.cut)).size }
  })
  console.log('SCRIPTURE · two plays of one scene', same)
  // Chrome can add the same slices in another order, which moves the last bit.
  assert.ok(same.most < 1e-6)
  assert.ok(same.slices > 15 && same.readings > 1)
}

async function checkMoves(page) {
  const moves = await page.evaluate(async () => {
    const loop = { audioScriptureMode: 0, audioScriptureBars: 0 }
    const cases = {
      steady: [],
      faster: [[4.4, { set: { audioTempo: 170 } }]],
      slower: [[4.4, { set: { audioTempo: 61 } }]],
      pitch: [[4.4, { set: { audioScripturePitch: 6 } }], [5.4, { set: { audioScripturePitch: -7 } }]],
      pause: [[4.4, { stop: true }], [6.12, { start: true }]],
      blink: [[4.4, { stop: true }], [4.48, { start: true }]],
      mute: [[4.4, { set: { audioScripture: 0 } }], [6, { set: { audioScripture: 90 } }]],
      hidden: [[4.4, { sleep: 1.72 }]],
      edit: [[4.4, { set: { scriptureWords: window.speech.markWords('', 0, { states: [1, 1, 1, 1, 0, 0, 2] }) } }]],
      free: [[4.4, { set: { audioScriptureTiming: 0, audioScriptureGap: 1 } }], [9.4, { set: { audioScriptureTiming: 1 } }]],
    }
    const report = {}
    const hold = AudioParam.prototype.cancelAndHoldAtTime
    for (const engine of ['chrome', 'firefox']) {
      // Firefox has no way to stop a ramp where it is.
      if (engine === 'firefox') delete AudioParam.prototype.cancelAndHoldAtTime
      for (const [name, events] of Object.entries(cases)) {
        const { mix, slices, frames } = await window.perform({ patch: loop, seconds: 15, events })
        const x = mix.getChannelData(0), heard = slices.filter(q => q.until > q.at)
        // A click is a jump. Speech has its own, so compare the moment of the change with the steady reading.
        let step = 0, silent = 0
        for (let i = Math.round(4.395 * 22050); i < 4.45 * 22050; i++) step = Math.max(step, Math.abs(x[i] - x[i - 1]))
        for (let i = Math.round(4.45 * 22050); i < 5.9 * 22050; i++) silent = Math.max(silent, Math.abs(x[i]))
        report[engine + ' ' + name] = {
          step, silent, heard: heard.length,
          clash: Math.max(0, ...heard.map((q, i) => heard[i + 1] ? q.until - .16 - heard[i + 1].at : 0)),
          after: heard.filter(q => q.at > 4.5).length,
          offsets: heard.map(q => q.offset),
          status: frames.at(-1).status,
        }
      }
    }
    AudioParam.prototype.cancelAndHoldAtTime = hold
    return report
  })
  for (const engine of ['chrome', 'firefox']) {
    const at = name => moves[`${engine} ${name}`], plain = at('steady')
    console.log(`SCRIPTURE · changes in the middle of a line, ${engine} fades`, Object.fromEntries(Object.entries(moves).filter(([k]) => k.startsWith(engine)).map(([k, m]) => [k.split(' ')[1], `${m.heard} slices, step ${m.step.toFixed(3)}`])))
    for (const name of ['faster', 'slower', 'pitch', 'pause', 'blink', 'mute', 'hidden', 'edit', 'free']) {
      const move = at(name)
      assert.ok(move.after >= 4, `${name} goes on reading`)
      assert.ok(move.clash < .02, `${name} never piles words up: ${move.clash}`)
      assert.ok(move.step < 1.1 * plain.step + .003, `${name} does not click: ${move.step} against ${plain.step}`)
    }
    for (const name of ['pause', 'mute']) assert.ok(at(name).silent < 1e-4, `${name} is silent`)
    // Every word of the line is still there after a pause, in order.
    const words = name => [...new Set(at(name).offsets.slice(0, 11))]
    for (const name of ['pause', 'blink', 'mute']) assert.deepEqual(words(name).slice(0, 9), words('steady').slice(0, 9), name)
  }
}

async function checkDecks(page) {
  const pair = await page.evaluate(async () => {
    const patch = { audioTempo: 90 }
    const { mix, slices } = await window.perform({ patch, seconds: 8, rate: 44100, decks: 2, events: [[2.2, { deck: 1, start: true }], [3.6, { stop: true }]] })
    const x = mix.getChannelData(0), y = mix.getChannelData(1)
    const power = (c, a, b) => { let sum = 0; for (let i = a * 44100; i < b * 44100; i++) sum += c[Math.round(i)] ** 2; return sum }
    const joint = slices.filter(q => q.deck === 1).map(q => slices.reduce((best, p) => p.deck || p.at > q.at + .001 || p.until < q.at ? best
      : Math.min(best, Math.abs(p.at - p.offset - q.at + q.offset)), Infinity))
    return { joint, solo: power(y, 4, 6), gone: power(x, 4, 6), count: joint.length }
  })
  console.log('SCRIPTURE · a second deck says the next word at the same time', pair)
  assert.ok(pair.count >= 4 && Math.max(...pair.joint.slice(0, 2)) < .001)
  assert.ok(pair.solo > 1 && pair.gone < 1e-6)
}

async function checkTempo(page) {
  const rows = await page.evaluate(async () => {
    const { startingPhrase, scriptureCuts } = window.speech, rows = []
    for (const file of ['sweet-wine', 'light', 'poured', 'season']) for (const audioTempo of [140, 170, 70]) {
      const cut = scriptureCuts.findIndex(c => c.file === file), { seed } = startingPhrase(cut, 0)
      const patch = { audioScriptureCut: cut }, s = { ...window.base, ...patch }
      const steady = await window.perform({ patch, seconds: 12 })
      const from = steady.slices[0].at, to = window.landed(steady.slices, s, cut, seed)
      for (const part of [.3, .6]) {
        const { slices, bars } = await window.perform({ patch, seconds: 18, events: [[from + part * (to - from), { set: { audioTempo } }]] })
        const at = window.landed(slices, { ...s, audioTempo }, cut, seed)
        rows.push({ file, audioTempo, part, error: 1000 * Math.min(...bars.map(bar => Math.abs(bar - at))) })
      }
    }
    return rows
  })
  console.log('SCRIPTURE · milliseconds from the bar after a new tempo in mid-line', rows.map(r => `${r.file} ${r.audioTempo}: ${r.error.toFixed(2)}`).join(', '))
  for (const row of rows) assert.ok(row.error < 3, JSON.stringify(row))
}

/** A scene change must not start a reading that Once or On cue has finished. */
async function checkHandover(page) {
  const said = await page.evaluate(async () => {
    const steady = await window.perform({ seconds: 12 })
    const end = Math.max(...steady.slices.map(q => q.until)), report = {}
    for (const [name, at] of [['last word', end - .1], ['silence', end + 1.5]]) for (const audioScriptureMode of [1, 2]) {
      const cue = audioScriptureMode === 2 ? [[.04, { cue: true }]] : []
      const { slices } = await window.perform({ patch: { audioScriptureMode }, seconds: end + 9, decks: 2,
        events: [...cue, [at, { deck: 1, start: true }], [at + .6, { stop: true }]] })
      report[`${audioScriptureMode === 2 ? 'On cue' : 'Once'}, ${name}`] = [0, 1].map(deck => slices.filter(q => q.deck === deck).length)
    }
    return report
  })
  const turns = await page.evaluate(async () => {
    const { markWords, scriptureLine } = window.speech, last = scriptureLine(0).words.length - 1, bar = 2.4, report = {}
    const rested = { scriptureWords: markWords('', 0, { states: Array.from({ length: last + 1 }, (_, i) => i === last ? 2 : 0) }) }
    for (const [name, patch] of [['last word', {}], ['last word at rest', rested]]) {
      const base = { audioScriptureMode: 0, ...patch }
      const once = await window.perform({ patch: { ...patch, audioScriptureMode: 1 }, seconds: 12 })
      const end = Math.max(...once.slices.map(q => q.until)), late = q => q.at > end + .05
      const play = async (from, to) => (await window.perform({ patch: { ...base, audioScriptureMode: from }, seconds: end + 14,
        events: [[end - .3, { set: { audioScriptureMode: to } }]] })).slices.filter(late).length
      const pair = await window.perform({ patch: base, seconds: end + 14, decks: 2, events: [[end - .1, { deck: 1, start: true }]] })
      const [old, next] = [0, 1].map(deck => pair.slices.find(q => q.deck === deck && late(q)))
      report[name] = { continues: await play(1, 0), once: await play(0, 1), cue: await play(0, 2), pause: (old.at - end) / bar, apart: (next.at - old.at) / bar,
        same: next.offset === old.offset, early: pair.slices.filter(q => q.deck === 1 && !late(q)).length }
    }
    return report
  })
  console.log('SCRIPTURE · Playback changed, and a second deck started, in the last word', turns)
  for (const [name, turn] of Object.entries(turns)) {
    assert.ok(turn.continues > 0, `${name}: Continuous reads on`)
    assert.deepEqual([turn.once, turn.cue], [0, 0], `${name}: Once and On cue stop after the line`)
    // The new deck has its own bars, so it can come in up to one bar later.
    assert.ok(turn.same && !turn.early && turn.pause > 1 && turn.apart > -.05 && turn.apart < 1.05, `${name}: ${JSON.stringify(turn)}`)
  }
  console.log('SCRIPTURE · slices on the old and the new deck when a scene changes', said)
  for (const [name, [old, next]] of Object.entries(said)) {
    assert.ok(old > 0, name)
    assert.equal(next, 0, `${name}: the new scene reads again`)
  }
}

async function checkCost(page) {
  const cost = await page.evaluate(async () => {
    const { scripturePresets } = window.speech, rows = {}
    const cases = { 'Free, a second apart': { audioScriptureTiming: 0, audioScriptureGap: 1 },
      'every change, no pause': { audioScriptureTurns: 100, audioScriptureBars: 0 },
      ...Object.fromEntries(scripturePresets.filter(p => p.patch.audioScriptureTiming).map(p => [p.name, p.patch])) }
    for (const [name, patch] of Object.entries(cases)) {
      const start = performance.now()
      const { slices, counts, mix } = await window.perform({ patch: { audioScriptureMode: 0, audioScriptureCollection: 0, audioTempo: 120, ...patch }, seconds: 60, rate: 32000 })
      let peak = 0
      for (const ear of [0, 1]) for (const x of mix.getChannelData(ear)) peak = Math.max(peak, Math.abs(x))
      rows[name] = { slices: slices.length, atOnce: Math.max(...slices.map(q => slices.filter(p => p.at <= q.at && p.until > q.at).length)), most: counts.most, left: counts.live, peak, ms: Math.round(performance.now() - start) }
    }
    return rows
  })
  console.log('SCRIPTURE · a minute of each', cost)
  for (const [name, row] of Object.entries(cost)) {
    assert.ok(row.peak > .05 && row.peak < .95 && row.atOnce <= 3, name)
    assert.ok(row.most <= 8 && row.left <= 6, `${name} lets its nodes go`)
  }
}
