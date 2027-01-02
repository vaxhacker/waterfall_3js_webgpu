// Run by absolute path from both revisions, with the same installed
// browsers. All changes are local to a new disposable browser profile.
//
//   velocity edit (@)  ->  transport  ->  native gain  ->  silent meter
//   audio clock stamp       coalesce      new level       frame index
//           |_________________________________________________|
//                         elapsed render time
//
// The meter sees the first changed sample. Port delivery can be late.
// Nothing here measures the DAC, the loudspeaker or acoustic latency.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const fromRoot = file => import(pathToFileURL(resolve('tests/music-stress', file)))
const { fixture } = await fromRoot('server.mjs')
const { openBrowser } = await fromRoot('browser.mjs')

const timed = async chosen => {
  const desk = window.waterfallMusic
  const p = new desk.project.constructor()
  const s = p.sequence
  // 'chosen' opens the actual mixer through Audio Settings. 'raw' asks
  // the browser directly. Firefox can return a baseLatency of zero, so
  // only the former has a record of the requested frame count.
  const mixer = desk.project.audio
  if (chosen) await mixer.resume()
  const ctx = chosen ? mixer.context : new AudioContext({ sampleRate: 48000, latencyHint: 512 / 48000 })
  await ctx.resume()
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
  const url = URL.createObjectURL(
    new Blob(
      [
        `
    class Meter extends AudioWorkletProcessor {
      last=0
      process(input) {
        const ch=input[0]?.[0]
        if(ch) for(let i=0;i<ch.length;i++) if(Math.abs(ch[i]-this.last)>.02) {
          this.last=ch[i]
          this.port.postMessage([(currentFrame+i)/sampleRate,this.last])
        }
        return true
      }
    }
    registerProcessor('read-edge',Meter)
  `,
      ],
      { type: 'text/javascript' },
    ),
  )
  await ctx.audioWorklet.addModule(url)
  URL.revokeObjectURL(url)
  const meter = new AudioWorkletNode(ctx, 'read-edge')
  const strips = {}
  const input = bus => (strips[bus] ??= ctx.createGain())
  input('Drums')
  const source = p.instruments.patch(strips)
  const signal = ctx.createConstantSource()
  signal.connect(source.Drums)
  // Meter leaves its destination completely silent. Timestamps come
  // from the rendered samples, independent of MessagePort delivery.
  p.audio = {
    input,
    context: ctx,
    playbackWindow() {},
    close() {},
    async resume() {
      await ctx.resume()
    },
  }
  p.update = () => {}
  s.clock(120, 16)
  s.setBars(4)
  s.setChannel(1, { volume: 127 })
  const note = velocity => s.setNotes(1, { length: 64, notes: [{ at: 0, length: 64, note: 55, velocity }] })
  note(110)
  p.receive('Drums', 1)
  const t = new desk.transport.constructor(p)
  const rows = [],
    events = []
  let hear
  meter.port.onmessage = ({ data }) => {
    events.push(data)
    hear?.(data)
  }
  try {
    await t.play()
    if (!t.playing) throw Error('Play: ' + t.error)
    source.Drums.connect(meter).connect(ctx.destination)
    signal.start()
    for (let step = 0; step < 160 && !events.length; step++) await wait(50)
    await wait(240)
    if (!events.length)
      throw Error('No initial edge ' + JSON.stringify([ctx.state, t.buffering, ctx.currentTime]))
    for (let i = 0; i < 36; i++) {
      const velocity = i % 2 ? 110 : 29
      const high = velocity > 60
      const wall = performance.now(),
        at = ctx.currentTime
      const result = await new Promise((resolve, reject) => {
        const id = setTimeout(
          () =>
            reject(
              Error('Missing change ' + JSON.stringify([i, events.slice(-3), ctx.currentTime, t.buffering])),
            ),
          5000,
        )
        hear = ([time, gain]) => {
          if (time < at || gain <= 0 || high !== gain > 0.5) return
          clearTimeout(id)
          hear = null
          resolve([1000 * (time - at), performance.now() - wall, 1000 * (time - t.stopVoice.change), gain])
        }
        note(velocity)
      })
      if (i >= 4) rows.push(result)
      await wait(22 + ((i * 7) % 11))
    }
    return {
      baseMs: ctx.baseLatency * 1000,
      sampleRate: ctx.sampleRate,
      rows,
      events: events.length,
      buffering: t.buffering || null,
      errors: window.__stressErrors,
    }
  } finally {
    t.close()
    p.close()
    if (chosen) mixer.close()
    else await ctx.close()
  }
}

const chosen = process.argv.includes('--chosen')
const browsers = process.argv.slice(2).filter(arg => arg !== '--chosen')
const server = await fixture({ debug: false, profile: false })
try {
  for (const browser of browsers.length ? browsers : ['chrome', 'firefox', 'opera']) {
    const tab = await openBrowser({ browser, width: 1400, height: 870, timeout: 90 })
    try {
      await tab.goto(server.url)
      if (chosen) {
        await tab.evaluate(
          `localStorage.setItem('waterfallmusic.audio-output.v1',JSON.stringify({buffer:512,rate:48000}))`,
        )
        await tab.goto(server.url + '?chosen')
      }
      const result = await tab.evaluate('(' + timed.toString() + ')(' + chosen + ')')
      const times = result.rows.map(row => row[0]).sort((a, b) => a - b)
      assert.equal(times.length, 32)
      assert.deepEqual(result.errors, [])
      if (result.buffering) assert.equal(result.buffering.backend, 'wasm')
      // A missed deadline is a measurement. Preserve the complete run
      // and count it, including the slowest tail, instead of dropping it.
      let missed = 0
      for (const [i, [ms, , offset, gain]] of result.rows.entries()) {
        assert.ok(ms >= 0 && Number.isFinite(offset), 'invalid audio clock')
        if (Math.abs(offset) > 1000 / result.sampleRate + 1e-6) missed++
        assert.ok(Math.abs(gain - (i % 2 ? 110 : 29) / 127) < 1e-5, 'wrong gain')
      }
      const medianMs = (times[15] + times[16]) / 2
      console.log(
        JSON.stringify({ browser, version: tab.version, chosen, medianMs, p95Ms: times[30], missed, ...result }),
      )
    } finally {
      await tab.close()
    }
  }
} finally {
  server.close()
}
