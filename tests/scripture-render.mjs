// Render real decoded phrases on the browser audio clock, without opening a speaker.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { scriptureVoice } from './packages/waterfall-core/src/sim/scripture'
      import { scriptureCuts } from './packages/waterfall-core/src/sim/scripture-design'
      import { createVoiceRack, voiceBuilders } from './packages/waterfall-core/src/sim/voice-rack'
      import { audioNodes } from './packages/waterfall-core/src/sim/audio-nodes'
      import { defaults } from './packages/waterfall-core/src/sim/settings'
      import { createStudio } from './packages/waterfall-core/src/sim/sound-studio'
      window.speech = { scriptureVoice, scriptureCuts, createVoiceRack, voiceBuilders, audioNodes, defaults, createStudio }
    `,
  },
  bundle: true, write: false, minify: true, target: 'es2022',
})
const browser = await launchChrome({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  const errors = [], loaded = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    const name = new URL(route.request().url()).pathname.slice(1)
    if (!name) return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
    if (name === 'audio/water.wav') return route.fulfill({ path: `packages/waterfall-core/public/${name}`, contentType: 'audio/wav' })
    if (!/^audio\/scripture\/[a-z0-9-]+\.mp3$/.test(name)) return route.abort()
    loaded.push(name)
    return route.fulfill({ path: `packages/waterfall-core/public/${name}`, contentType: 'audio/mpeg' })
  })
  await page.goto('https://cascade.test/')
  await page.addScriptTag({ content: outputFiles[0].text })
  await checkStrip(page)
  assert.equal(loaded.length, 2)
  await checkEchoes(page)
  assert.equal(loaded.length, 2, 'offline tag avoids any hosted reads')
  await checkTransport(page)
  await checkEntrances(page)
  await checkLifecycle(page)
  await checkDecks(page)
  await checkBank(page)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

async function checkStrip(page) {
  const results = await page.evaluate(async () => {
    const { createStudio, defaults } = window.speech
    const rows = []
    for (const [level, mute] of [[0,0], [100,0], [100,1]]) {
      const ctx = new OfflineAudioContext(2, 3 * 32000, 32000)
      const studio = createStudio(ctx)
      try {
        studio.update(16,0,{ ...defaults, audioScripture: level, audioField: 0, audioMixScriptureSolo: 1,
          audioMixScriptureMute: mute, audioResponse: 0, audioDrops: 0, audioMixScriptureTapeA: -60, audioMixScriptureTapeB: -60 },0)
        const status = studio.readVoice('Scripture')?.status
        await studio.ready
        studio.meterLevels('Scripture')
        const mix = await ctx.startRendering()
        const frame = studio.readVoice('Scripture')
        const meters = [...studio.meterLevels('Scripture')]
        const y = mix.getChannelData(0)
        let peak = 0, energy = 0
        for (const v of y) {
          peak = Math.max(peak, Math.abs(v))
          energy += v * v
        }
        studio.silence()
        rows.push({ status, after: frame?.status, cut: frame?.cut, peak, rms: Math.sqrt(energy / y.length),
          meters, paused: !studio.readVoice('Scripture') })
      } finally {
        studio.close()
      }
    }
    return rows
  })
  console.log('SCRIPTURE strip · off, active, mute', results)
  const [off, live, muted] = results
  assert.equal(off.peak, 0)
  assert.equal(muted.peak, 0)
  assert.equal(live.status,'loading')
  assert.equal(live.after,'speaking')
  assert.equal(muted.after, 'speaking', 'muting the strip preserves the reading')
  assert.deepEqual(muted.meters, [0, 0])
  assert.ok(live.meters.every(ear => ear > .0001))
  assert.equal(live.cut,0)
  assert.ok(live.rms > .003 && live.peak < .75 && live.paused)
}

async function checkEchoes(page) {
  const audio = (await readFile('packages/waterfall-core/public/audio/scripture/light.mp3')).toString('base64')
  const result = await page.evaluate(async data => {
    const { scriptureVoice, audioNodes, scriptureCuts, defaults } = window.speech
    const tag = document.createElement('script')
    tag.type = 'text/plain'
    tag.id = 'scripture-light'
    tag.textContent = data
    document.body.append(tag)
    const rate = 32000, frames = 6 * rate
    const first = scriptureCuts.findIndex(x => x.file === 'light')
    const base = { ...defaults, audioScripture: 100, audioScriptureCollection: 4, audioScriptureCut: first, audioScriptureSpread: 0,
      audioScriptureWet: 100, audioScriptureFeedback: 0, audioScriptureWidth: 100,
      audioScriptureLeft: 250, audioScriptureRight: 500, audioScriptureDuck: 0 }
    const start = performance.now()
    async function render(patch) {
      const ctx = new OfflineAudioContext(2,frames,rate)
      const nodes = audioNodes(ctx)
      const voice = scriptureVoice(() => .5)(nodes, ctx.destination)
      try {
        voice.update({ ...base, ...patch },0)
        await voice.ready
        const output = await ctx.startRendering()
        return [output.getChannelData(0), output.getChannelData(1)]
      } finally { voice.close(); nodes.stop() }
    }
    function rms(x, a = 0, b = 6) {
      let energy = 0
      for (let i = a * rate; i < b * rate; i++) energy += x[i] ** 2
      return Math.sqrt(energy / ((b-a) * rate))
    }
    function minus(a,b) { return a.map((x,i) => x - b[i]) }
    function sum([l,r]) { return l.map((x,i) => (x + r[i]) / 2) }
    function onset(x) { return x.findIndex(v => Math.abs(v) > .0004) / rate }
    const dry = await render({ audioScriptureWet: 0 })
    const half = await render({ audioScriptureWet: 0, audioScripture: 50 })
    const side = await render({ audioScriptureWet: 0, audioScripturePan: -100 })
    const fast = await render({ audioScriptureWet: 0, audioScripturePitch: 12 })
    const slow = await render({ audioScriptureWet: 0, audioScripturePitch: -12 })
    const taps = await render({})
    const mono = await render({ audioScriptureWidth: 0 })
    const wide = await render({ audioScriptureWidth: 160 })
    const duck = { audioScriptureDuck: 100, audioScriptureFeedback: 74, audioScriptureAttack: 0 }
    const ducked = await render(duck)
    const eased = await render({ ...duck, audioScriptureAttack: 900 })
    const short = await render({ ...duck, audioScriptureRelease: 100 })
    const stress = await render({ audioScriptureFeedback: 85, audioScriptureLeft: 80, audioScriptureRight: 81,
      audioScriptureWidth: 160, audioScriptureRelease: 6000, audioScripturePan: -100 })
    let peak = 0
    for (const track of stress) for (const sample of track) peak = Math.max(peak,Math.abs(sample))
    const tail = ([l]) => rms(l,2.4,3.4)
    const after = ([l]) => rms(l,1.55,1.8)
    return {
      durationMs: performance.now() - start, stress: peak, dry: rms(dry[0]), half: rms(half[0]),
      pan: side.map(x => rms(x)), fast: rms(fast[0],.81,1.35), slow: rms(slow[0],1.6,2.8),
      delays: taps.map((x,i) => onset(minus(x,dry[i])) - onset(dry[0])),
      centred: rms(minus(...mono)), width: rms(minus(...wide)), fold: rms(minus(sum(wide), sum(mono))),
      duck: rms(minus(ducked[0],dry[0]),0,1.44), wet: rms(minus(taps[0],dry[0]),0,1.44),
      attack: [after(ducked),after(eased)], tail: [tail(taps),tail(ducked),tail(short)], end: rms(ducked[0],5,6),
    }
  },audio)
  console.log('SCRIPTURE · two taps, dry gain, mono fold and launch envelope',result)
  assert.ok(result.stress < .95 && result.stress > .05)
  assert.ok(result.dry > .01 && Math.abs(result.dry - 2 * result.half) < 1e-6)
  assert.ok(result.pan[0] > .01 && result.pan[1] < 1e-6)
  assert.ok(result.fast < 1e-6 && result.slow > .001)
  assert.ok(Math.abs(result.delays[0] - .25) < .001 && Math.abs(result.delays[1] - .5) < .001)
  assert.ok(result.centred < 1e-6 && result.width > .01 && result.fold < 1e-6)
  assert.ok(result.duck < 1e-6 && result.wet > .01)
  assert.ok(result.attack[0] > 2 * result.attack[1] && result.attack[1] > 0)
  assert.ok(result.tail[0] < 1e-6 && result.tail[1] > .001 && result.tail[2] < 1e-6)
  assert.ok(result.end < 1e-6)
}

async function checkTransport(page) {
  const result = await page.evaluate(async () => {
    const { scriptureVoice, scriptureCuts, defaults, audioNodes } = window.speech
    const rate = 32000
    const light = scriptureCuts.findIndex(c => c.file === 'light')
    const beginning = scriptureCuts.findIndex(c => c.file === 'beginning')
    const single = { ...defaults, audioScripture: 84, audioScriptureCut: light, audioScriptureCollection: 4,
      audioScriptureGap: 1.5, audioScriptureJitter: 0, audioScriptureWet: 0 }
    const ctx = new OfflineAudioContext(2,rate * 6,rate)
    const nodes = audioNodes(ctx)
    const voice = scriptureVoice(() => .071)(nodes, ctx.destination)
    let s = single
    voice.update(s,0)
    await voice.ready
    const marks = []
    function read() {
      const frame = voice.read()
      if (!frame) return marks.push(null)
      const { cut, time, position, next, rate, status, wait } = frame
      marks.push({ cut, time, position, next, rate, status, wait })
    }
    const steps = [ .4, 1.1, 1.4, 2.1, 2.67, 3.8, 4, 4.1, 4.6, 4.9, 5.2 ]
    const stops = steps.map(t => ctx.suspend(t))
    const done = ctx.startRendering()
    for (const [i,stop] of stops.entries()) {
      await stop
      switch (steps[i]) {
        case .4: read(); voice.silence(); read(); break
        case 1.1: voice.update(s,.4); await voice.ready; break
        case 1.4:
          read()
          s = { ...s, audioScripturePitch: 12 }
          voice.update(s,.7)
          read()
          break
        case 2.1: read(); voice.silence(); break
        case 2.67: voice.update(s,1.4); await voice.ready; read(); break
        case 3.8: voice.schedule(s,ctx.currentTime + .008,ctx.currentTime + .15); break
        case 4: read(); break
        case 4.1: voice.play(beginning,1); await voice.ready; break
        case 4.6: read(); voice.update({ ...s, audioScriptureCollection: 2 },3); await voice.ready; break
        case 4.9: read(); voice.update({ ...s, audioScripture: 0 },3.3); break
        case 5.2: read(); voice.close(); voice.play(0,1); voice.update(s,4); read(); break
      }
      await ctx.resume()
    }
    const output = (await done).getChannelData(0)
    nodes.stop()
    const peak = (a,b) => output.subarray(a*rate,b*rate).reduce((p,x) => Math.max(p,Math.abs(x)),0)
    return { marks, quiet: [peak(.5,1.09),peak(1.9,3.7),peak(5,6)], light, beginning }
  })
  console.log('SCRIPTURE · speaking, pause, rate change, preserved gap, seek and close',result)
  const [before, paused, resumed, pitch, gap, held, again, manual, collection, mute, closed] = result.marks
  assert.equal(before.status,'speaking')
  assert.equal(paused,null)
  assert.ok(Math.abs(resumed.position - before.position - .292) < .01)
  assert.equal(pitch.position,resumed.position)
  assert.equal(pitch.rate,2)
  assert.equal(gap.status,'gap')
  assert.ok(gap.wait > 1.1 && gap.wait < 1.3 && Math.abs(held.wait - gap.wait) < .005)
  assert.equal(held.status,'gap')
  assert.equal(again.cut,result.light)
  assert.equal(again.status,'speaking')
  assert.equal(manual.cut,result.beginning)
  assert.ok(manual.position > .94 && manual.position < 1.04)
  assert.equal(collection.cut,result.light)
  assert.notEqual(collection.next,collection.cut)
  assert.equal(mute,null)
  assert.equal(closed,null)
  assert.ok(result.quiet.every(p => p < 1e-6))
}
async function checkLifecycle(page) {
  const report = await page.evaluate(async () => {
    const { audioNodes, defaults, scriptureVoice, scriptureCuts } = window.speech
    const rate = 16000
    const light = scriptureCuts.findIndex(c => c.file === 'light')
    const active = { ...defaults, audioScripture: 90, audioScriptureCut: light, audioScriptureCollection: 4,
      audioScriptureGap: .06, audioScriptureJitter: 0, audioScripturePitch: 12, audioScriptureWet: 75,
      audioScriptureSpread: 85, audioScriptureFeedback: 74, audioScriptureDuck: 100 }
    const ctx = new OfflineAudioContext(2, rate * 129, rate)
    const nodes = audioNodes(ctx)
    function count(name) {
      const create = ctx[name].bind(ctx)
      const data = { created: 0, live: 0, max: 0 }
      ctx[name] = (...params) => {
        const node = create(...params)
        data.created++
        data.live++
        data.max = Math.max(data.live,data.max)
        const unlink = node.disconnect.bind(node)
        node.disconnect = () => { data.live--; unlink() }
        return node
      }
      return data
    }
    const lines = count('createDelay'), sources = count('createBufferSource')
    const build = scriptureVoice(() => .06)
    const primary = build(nodes, ctx.destination)
    primary.update(active,0)
    await primary.ready
    const times = Array.from({ length: 149 },(_,n) => (n+1) * .8 - .096)
    const stops = [...times, 124.3, 126.4].map(t => ctx.suspend(t))
    const started = performance.now()
    const result = ctx.startRendering()
    for (let i = 0; i < times.length; i++) {
      await stops[i]
      const now = ctx.currentTime
      primary.update(active,now)
      primary.schedule(active,now + .008,now + .15)
      await primary.ready
      await ctx.resume()
    }
    await stops.at(-2)
    // A long gap must release both feedback paths and leave them idle
    // during ordinary display updates, even without a visible meter.
    const idle = { ...active, audioScriptureGap: 125 }
    for (let i=0; i<5000; i++) primary.update(idle,ctx.currentTime)
    const released = { ...lines }
    primary.play(light,1)
    await primary.ready
    await ctx.resume()
    await stops.at(-1)
    const old = primary.read().status
    primary.silence()
    primary.close()
    const disposed = { ...lines }
    await ctx.resume()
    const mix = await result
    const ms = performance.now() - started
    const l = mix.getChannelData(0), r = mix.getChannelData(1)
    let empty = 0, peak = 0, end = 0, rest = 0
    for (let i=0; i<150; i++) {
      let sum = 0
      for (let t = i*12800; t < (i+1)*12800; t++) {
        sum += l[t]**2 + r[t]**2
        peak = Math.max(peak, Math.abs(l[t]), Math.abs(r[t]))
      }
      if (sum < .001) empty++
    }
    for (let t=rate*124; t<rate*124.2; t++) rest = Math.max(rest,Math.abs(l[t]),Math.abs(r[t]))
    for (let t=rate*127; t<l.length; t++) end = Math.max(end, Math.abs(l[t]),Math.abs(r[t]))
    nodes.stop()
    return { ms, peak, empty, old, sources, released, disposed, rest, end }
  })
  console.log('SCRIPTURE · 150 readings, 5000 idle updates, retrigger and retire',report)
  assert.equal(report.empty,0)
  assert.equal(report.sources.created,151)
  assert.equal(report.sources.live,0)
  assert.ok(report.sources.max <= 3 && report.peak < .95)
  assert.equal(report.released.created,2)
  assert.equal(report.released.live,0)
  assert.equal(report.disposed.created,4)
  assert.equal(report.disposed.live,0)
  assert.equal(report.old,'gap')
  assert.equal(report.rest,0)
  assert.equal(report.end,0)
}

async function checkDecks(page) {
  const pair = await page.evaluate(async () => {
    const { audioNodes, defaults, scriptureVoice } = window.speech
    const ctx = new OfflineAudioContext(2, 3 * 44100, 44100)
    const nodes = audioNodes(ctx)
    const merge = ctx.createChannelMerger(2)
    merge.connect(ctx.destination)
    const factory = scriptureVoice(() => .31)
    function deck(side) {
      const bus = nodes.gain(1)
      bus.connect(merge,0,side)
      return factory(nodes,bus)
    }
    const s = { ...defaults, audioScripture: 84, audioScriptureWet: 0 }
    const a = deck(0)
    a.update(s,0)
    await a.ready
    const enter = ctx.suspend(.61)
    const leave = ctx.suspend(2.26)
    const done = ctx.startRendering()
    await enter
    const b = deck(1)
    b.update(s,0)
    await b.ready
    await ctx.resume()
    await leave
    const one = a.read(), two = b.read()
    a.close()
    await ctx.resume()
    const out = await done
    const x = out.getChannelData(0), y = out.getChannelData(1)
    let err = 0, ref = 0, retired = 0, solo = 0
    for (let i = 44100; i < 88200; i++) {
      err += (x[i] - y[i]) ** 2
      ref += x[i] ** 2
    }
    for (let i = 105840; i < x.length; i++) {
      retired += x[i] ** 2
      solo += y[i] ** 2
    }
    b.close()
    nodes.stop()
    return { coherence: Math.sqrt(err / ref), retired, solo, position: one.position - two.position,
      next: [one.next, two.next], elapsed: [one.elapsed, two.elapsed] }
  })
  console.log('SCRIPTURE · matching decks and independent release',pair)
  assert.ok(Math.abs(pair.position) < 1e-6)
  assert.ok(pair.elapsed.every(t => t < 0))
  assert.equal(pair.next[0], pair.next[1])
  assert.equal(pair.retired,0)
  assert.ok(pair.solo > 1 && pair.coherence < 1e-6)
}

async function checkBank(page) {
  const bank = await page.evaluate(async () => {
    const { audioNodes, defaults, scriptureVoice, scriptureCuts } = window.speech
    const rate = 24000
    let peak = 0, positionError = 0, quietest = 1
    for (const [cut, {seconds}] of scriptureCuts.entries()) {
      const ctx = new OfflineAudioContext(2, Math.ceil(rate * (seconds + .5)), rate)
      const nodes = audioNodes(ctx)
      const voice = scriptureVoice(() => .19)(nodes, ctx.destination)
      voice.update({ ...defaults, audioScripture: 100, audioScripturePan: 100, audioScriptureCollection: 4, audioScriptureCut: cut,
        audioScriptureLeft: 80, audioScriptureRight: 81, audioScriptureFeedback: 85, audioScriptureWidth: 160,
        audioScriptureWet: 100, audioScriptureDuck: 0 },0)
      await voice.ready
      const rendered = await ctx.startRendering()
      const frame = voice.read()
      if (frame.status !== 'gap' || frame.cut !== cut) throw Error(`Could not play cut ${cut}`)
      positionError = Math.max(positionError,Math.abs(frame.position - seconds))
      let energy = 0
      for (const ear of [0,1]) {
        for (const x of rendered.getChannelData(ear)) {
          energy += x*x
          peak = Math.max(peak,Math.abs(x))
        }
      }
      quietest = Math.min(quietest, Math.sqrt(energy / (2 * rendered.length)))
      voice.close()
      nodes.stop()
    }
    return { count: scriptureCuts.length, peak, quietest, positionError }
  })
  console.log('SCRIPTURE · all decoded cuts at full level, feedback, width and hard pan',bank)
  assert.equal(bank.count, 44)
  assert.ok(bank.peak < .95 && bank.quietest > .01)
  assert.ok(bank.positionError < .001)
}

// The clock may be many seconds ahead of the decoder's lookahead. A delayed
// entrance and a rising controller edge both owe the listener one complete line.
async function checkEntrances(page) {
  const results = await page.evaluate(async () => {
    const { scriptureVoice, scriptureCuts, defaults, audioNodes } = window.speech
    const rate = 32000
    const cut = scriptureCuts.findIndex(c => c.file === 'god-said')
    const output = []
    for (const mode of [1, 2]) {
      const ctx = new OfflineAudioContext(2, rate * 13, rate)
      const nodes = audioNodes(ctx)
      const voice = scriptureVoice(() => .4)(nodes, ctx.destination)
      const settings = { ...defaults, audioScripture: 85, audioScriptureCut: cut, audioScriptureMode: mode,
        audioScriptureLead: 2.4, audioScriptureGap: 1, audioScriptureWet: 78, audioScriptureJitter: 0 }
      const snapshots = []
      const snap = () => {
        const { status, position, wait, cut } = voice.read()
        snapshots.push({ status, position, wait, cut })
      }
      voice.update(settings, 0)
      snap()
      const times = [.96, 2.32, 2.4, 3.5, 4, 4.1, 7.5, 8.2, 10.5, 12]
      const stops = times.map(t => ctx.suspend(t))
      const done = ctx.startRendering()
      for (const [i,stop] of stops.entries()) {
        await stop
        const t = times[i]
        // A second rising edge during speech cannot truncate or retrigger it.
        if (mode === 2) settings.audioScriptureCue = t >= 2.4 && t !== 4 ? 72 : 16
        voice.update(settings, t)
        voice.schedule(settings, ctx.currentTime, ctx.currentTime + .15)
        await voice.ready
        snap()
        await ctx.resume()
      }
      const audio = await done
      const peak = (from, to) => Math.max(...[0,1].map(channel =>
        audio.getChannelData(channel).subarray(from * rate, to * rate).reduce((p,x)=>Math.max(p,Math.abs(x)),0)))
      output.push({ mode, cut, snapshots, before: peak(0,2.38), first:peak(2.5,3.5), last:peak(6.8,7.7), echo:peak(7.9,8.5) })
      voice.close()
      nodes.stop()
    }
    return output
  })
  for (const {mode,cut,snapshots,before,first,last,echo} of results) {
    assert.ok(cut >= 24)
    assert.equal(before, 0)
    assert.ok(first > .01 && last > .01 && echo > 1e-5, JSON.stringify({mode,first,last,echo}))
    assert.equal(snapshots[0].status,mode === 1 ? 'delay' : 'waiting')
    assert.equal(snapshots[2].status,snapshots[0].status)
    for (const i of [4,5,6,7]) {
      assert.equal(snapshots[i].status,'speaking')
      assert.equal(snapshots[i].cut,cut)
    }
    assert.ok(snapshots[7].position > 5)
    for (const snapshot of snapshots.slice(8)) assert.equal(snapshot.status,mode === 1 ? 'done' : 'waiting')
    console.log('SCRIPTURE · one complete line', {mode, before, first, last, echo})
  }
}
