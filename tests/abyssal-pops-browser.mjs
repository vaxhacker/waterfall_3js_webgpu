// Listens to Abyssal Engine in the real WaterfallMusic desk, in Chrome, and
// lists every pop, dip and gap in what the desk sends to the speaker. Each one
// is put down to a hand-over between two renders, to a late booking, to the
// turn of the loop or to the rendered sound itself.
//
// It also notes the thread and the time of every render of the instrument. The
// page draws the desk and books the notes, so a render there holds up both. The
// run fails when one happens on the page instead of in a channel worker.
//
//   node tests/abyssal-pops-browser.mjs [--root checkout] [--out folder]
//     [--only cold,level-fast] [--device brackish] [--wav]
//
// The page is muted. Nothing is read from or sent to a sound card: a worklet
// inside the desk's own audio graph copies the final output.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire, register } from 'node:module'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'

const { values: args } = parseArgs({
  options: {
    root: { type: 'string', default: '.' },
    out: { type: 'string', default: '.cache/abyssal-pops' },
    only: { type: 'string' },
    device: { type: 'string', default: 'brackish' },
    wav: { type: 'boolean', default: false },
  },
})
const out = resolve(args.out)
const root = resolve(args.root)
await mkdir(out, { recursive: true })
// The fixture and the browser helpers belong to the checkout under test.
process.chdir(root)

/** Added to the end of devices/abyssal.ts in the test build only, for the page
 * and the workers alike. It times each render and says where it ran. */
const stopwatch = `
{
  const render = device.render!
  const page = typeof document !== 'undefined'
  const channel = page ? undefined : new BroadcastChannel('abyssal-renders')
  device.render = (patch, frame) => {
    const from = performance.now()
    render(patch, frame)
    const entry = {
      thread: page ? 'page' : 'worker',
      at: performance.timeOrigin + from,
      ms: performance.now() - from,
      seconds: frame.left.length / frame.rate,
    }
    if (page) (window as any).__pops?.renders.push(entry)
    else channel!.postMessage(entry)
  }
}
`
// The build scripts import esbuild by themselves, so hand them one that has the
// stopwatch in front of their own plugins. This must come before they load.
globalThis.abyssalStopwatch = {
  name: 'abyssal-stopwatch',
  setup(build) {
    build.onLoad({ filter: /[\\/]devices[\\/]abyssal\.ts$/ }, async ({ path }) => ({
      contents: (await readFile(path, 'utf8')) + stopwatch, loader: 'ts', resolveDir: dirname(path),
    }))
  },
}
const esbuild = pathToFileURL(createRequire(resolve(root, 'package.json')).resolve('esbuild')).href
const asModule = source => 'data:text/javascript,' + encodeURIComponent(source)
const timed = asModule(`import * as esbuild from '${esbuild}'
export * from '${esbuild}'
export const build = options => esbuild.build({ ...options, plugins: [globalThis.abyssalStopwatch, ...(options.plugins ?? [])] })`)
register(asModule(`export const resolve = (name, context, next) =>
  name === 'esbuild' ? { url: ${JSON.stringify(timed)}, shortCircuit: true } : next(name, context)`))
const from = file => import(pathToFileURL(resolve(root, 'tests', file)).href)
const { fixture } = await from('music-stress/server.mjs')
const { launchChrome } = await from('launch-chrome.mjs')
const { startEmpty, waitForDesk } = await from('empty-desk.mjs')

/** Runs before the page. Notes each start of a player and each fade into one. */
function watchPlayers() {
  const log = { starts: [], ramps: [], tasks: [], marks: [], clock: [], errors: [], renders: [] }
  window.__pops = log
  new BroadcastChannel('abyssal-renders').onmessage = ({ data }) => log.renders.push(data)
  const { start } = AudioBufferSourceNode.prototype
  AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0, ...rest) {
    // The player fades in from its booked moment, and that ramp was set just before this call. The desk moves a start that has passed to the audio
    // clock of the call, but not the ramp, so the sound comes in at full level.
    const { currentTime: now } = this.context
    if (this.context === window.waterfallMusic?.project.audio.context && this.buffer) {
      const fade = log.ramps.at(-1)
      const own = fade && now - fade.now < 0.2 && Math.abs(fade.from - when) < 0.2
      log.starts.push({ now, asked: when, booked: own ? fade.from : when, fade: own ? fade.end - fade.from : 0, offset, seconds: this.buffer.duration, loop: this.loop })
    }
    return start.call(this, when, offset, ...rest)
  }
  const { linearRampToValueAtTime, setValueAtTime } = AudioParam.prototype
  let silent // The last parameter that was set to zero, and when.
  AudioParam.prototype.setValueAtTime = function (value, at) {
    if (value === 0) silent = { param: this, at }
    return setValueAtTime.call(this, value, at)
  }
  AudioParam.prototype.linearRampToValueAtTime = function (value, end) {
    const ctx = window.waterfallMusic?.project.audio.context
    if (ctx && value === 1 && silent?.param === this) log.ramps.push({ now: ctx.currentTime, from: silent.at, end })
    return linearRampToValueAtTime.call(this, value, end)
  }
  addEventListener('error', e => log.errors.push(String(e.error ?? e.message).slice(0, 300)))
  addEventListener('unhandledrejection', e => log.errors.push(String(e.reason).slice(0, 300)))
  new PerformanceObserver(list => {
    for (const { startTime, duration } of list.getEntries()) log.tasks.push({ at: performance.timeOrigin + startTime, ms: duration })
  }).observe({ type: 'longtask' })
  setInterval(() => {
    const ctx = window.waterfallMusic?.project.audio.context
    if (ctx) log.clock.push([performance.timeOrigin + performance.now(), ctx.currentTime])
  }, 20)
}

/** The tap. Sends blocks of 4096 frames that start at whole multiples of that
 * number. Chrome can pass over a worklet for one turn of 128 frames. Each turn
 * goes to its own place by its frame number, and one that never came stays NaN,
 * or the recording would have a click that nobody can hear. */
const tap = `registerProcessor('pop-tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.open(0) }
  open(block) {
    this.block = block
    this.l = new Float32Array(4096).fill(NaN)
    this.r = new Float32Array(4096).fill(NaN)
  }
  process([input]) {
    const block = Math.floor(currentFrame / 4096)
    if (block !== this.block) {
      if (this.block) this.port.postMessage({ at: this.block * 4096, l: this.l, r: this.r }, [this.l.buffer, this.r.buffer])
      this.open(block)
    }
    const at = currentFrame % 4096
    if (input[0]) { this.l.set(input[0], at); this.r.set(input[1] ?? input[0], at) }
    else { this.l.fill(0, at, at + 128); this.r.fill(0, at, at + 128) }
    return true
  }
})`

/** In the page: helpers for the scenarios below. */
function helpers(tapSource) {
  const desk = window.waterfallMusic
  const { project, sequence, transport, automation } = desk
  const log = window.__pops
  const sleep = ms => new Promise(done => setTimeout(done, ms))
  const now = () => project.audio.context?.currentTime ?? 0
  // Both clocks, because a device can be added before there is an audio clock.
  const mark = text => log.marks.push({ at: now(), wall: performance.timeOrigin + performance.now(), text })
  async function call(name, input) {
    const reply = await automation.call('music_' + name, input)
    if (reply?.error) throw Error(name + ' · ' + reply.error)
    return reply
  }
  const blocks = []
  const counters = () => {
    const stats = project.audio.context.playbackStats
    return stats && { count: stats.underrunEvents, seconds: stats.underrunDuration }
  }
  const drive = {
    desk, sleep, mark, call, blocks,
    async add(key = 'chain:abyssal') {
      const channel = project.addMidiTrack()
      mark('add ' + key)
      const { uid } = await call('add_device', { channel, key })
      return { channel, uid, key }
    },
    async programs(device) {
      const reply = await call('device_presets', { channel: device.channel, uid: device.uid })
      return reply.items
    },
    async program(device, { id, name }) {
      mark('program ' + name)
      await call('load_device_preset', { channel: device.channel, uid: device.uid, preset: id })
    },
    /** One edit of Abyssal Engine, the way its panel makes it. */
    edit: ({ channel }, patch) => sequence.editChain(channel, { configure: 'abyssal', patch }),
    /** A fader that moves by itself stops its loop when a hand takes it. */
    set(device, key, value) {
      if (device.key !== 'chain:abyssal') return call('set_device_parameter', { channel: device.channel, uid: device.uid, key, value })
      const lane = /^v(\d+)$/.exec(key)?.[1]
      const length = lane && sequence.chain(device.channel).patches.abyssal['len' + lane]
      drive.edit(device, { [key]: value, ...(lane && { lane: +lane, ['len' + lane]: 0 }), ...(length && { ['more' + lane]: length }) })
    },
    /** Play with a tape that can be heard, when `key` is a fader of the tape. It rests at zero. */
    async ready(key) {
      const device = await drive.add()
      if (['v17', 'v18', 'v19'].includes(key)) await drive.set(device, 'v16', 90)
      await drive.play()
      return device
    },
    /** One move of a fader, in whole steps, at the rate of pointer events. */
    async drag(device, key, from, to, ms, every = 16) {
      mark(`drag ${key} ${from} to ${to} in ${ms} ms`)
      const begin = performance.now()
      for (let last; ; ) {
        const u = Math.min(1, (performance.now() - begin) / ms)
        const value = Math.round(from + (to - from) * u)
        if (value !== last) await drive.set(device, key, value)
        last = value
        if (u === 1) break
        await sleep(every)
      }
      mark('drag ends')
    },
    async play(warm = 1500) {
      transport.loop = true
      const begin = performance.now()
      mark('play')
      await transport.play()
      if (!transport.playing) throw Error(transport.error || 'Play failed')
      log.playMs = performance.now() - begin
      const { audio } = project
      const url = URL.createObjectURL(new Blob([tapSource], { type: 'text/javascript' }))
      await audio.context.audioWorklet.addModule(url)
      // Its silent output goes to the speaker too. Chrome can pass over a node that leads nowhere.
      const node = new AudioWorkletNode(audio.context, 'pop-tap')
      node.connect(audio.context.destination)
      node.port.onmessage = ({ data }) => blocks.push(data)
      audio.output.connect(node)
      await sleep(warm)
      mark('warm')
      log.stats0 = counters()
    },
    async finish() {
      log.stats1 = counters()
      mark('end')
      await sleep(300)
      const result = {
        ...log, rate: project.audio.context.sampleRate, cycle: sequence.seconds,
        error: transport.error || null, blocks: blocks.length,
      }
      transport.stop()
      return result
    },
    /** Recorded blocks as base64 of interleaved floats. */
    take(first, count) {
      const part = blocks.slice(first, first + count)
      const data = new Float32Array(part.length * 8192)
      part.forEach(({ l, r }, k) => {
        for (let i = 0; i < 4096; i++) {
          data[k * 8192 + 2 * i] = l[i]
          data[k * 8192 + 2 * i + 1] = r[i]
        }
      })
      let text = ''
      const bytes = new Uint8Array(data.buffer)
      for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
      return { at: part.map(b => b.at), data: btoa(text) }
    },
  }
  window.__drive = drive
}

const faders = {
  level: 'v0', drift: 'v8', scan: 'v10', shape: 'v14', start: 'v18', span: 'v19', cutoff: 'v20',
  spin: 'v24', depth: 'v25', chord: 'v26', room: 'v28', decay: 'v29', output: 'v31',
}
const slow = async (d, key) => {
  const a = await d.ready(key)
  await d.drag(a, key, 20, 80, 4000)
  await d.drag(a, key, 80, 20, 4000)
  await d.sleep(600)
}
const fast = async (d, key) => {
  const a = await d.ready(key)
  for (let i = 0; i < 6; i++) {
    await d.drag(a, key, 10, 90, 250)
    await d.drag(a, key, 90, 10, 250)
  }
  await d.sleep(600)
}
/** Several instances, and a slow drag on the first. */
const several = async (d, count) => {
  const a = await d.add()
  for (let i = 1; i < count; i++) await d.add()
  await d.play()
  await d.drag(a, 'v20', 20, 80, 4000)
  await d.sleep(2000)
}
/** Settings that swap a whole stage of the engine, one at a time. */
const modes = async (d, turns) => {
  const a = await d.add()
  await d.play()
  for (const [key, value] of turns) {
    d.mark(key + ' ' + value)
    await d.set(a, key, value)
    await d.sleep(1200)
  }
}
/** Each scenario runs in the page with its input. `slower` divides the speed of
 * the page's thread, as a stand-in for a slower machine. Workers and the audio
 * thread keep theirs. `hand` goes on with a real pointer. */
const scenarios = {
  cold: { run: async d => { await d.add(); await d.play(0); await d.sleep(3000) } },
  // Four turns of the eight-second loop and nothing else: pops in the sound itself.
  steady: { run: async d => { await d.add(); await d.play(); await d.sleep(33000) } },
  // Added while another track plays.
  add: { run: async (d, id) => { await d.add('chain:' + id); await d.play(); await d.add(); await d.sleep(3000) }, input: args.device },
  ...Object.fromEntries(Object.entries(faders).flatMap(([name, key]) => [
    [name + '-slow', { run: slow, input: key }],
    [name + '-fast', { run: fast, input: key }],
  ])),
  // One step of a fader every half second, far enough apart to hear each hand-over alone.
  nudge: { run: async d => {
    const a = await d.add()
    await d.play()
    for (let i = 0; i < 24; i++) {
      d.mark('nudge cutoff by 1')
      await d.set(a, 'v20', 50 + (i % 2))
      await d.sleep(500)
    }
  } },
  programs: { run: async d => {
    const a = await d.add()
    const names = await d.programs(a)
    await d.play()
    for (const name of names) { await d.program(a, name); await d.sleep(1500) }
  } },
  modes: { run: modes, input: [
    ['room', 3], ['room', 6], ['room', 0], ['chord', 7], ['chord', 12], ['chord', 0], ['oscA', 1], ['oscB', 1],
    ['oscA', 0], ['oscB', 0], ['stage', 1], ['spin', 1], ['stage', 0], ['spin', 0], ['bankA', 3], ['tape', 4],
  ] },
  tempo: { run: async d => {
    await d.add()
    await d.play()
    for (const tempo of [121, 124, 130, 110, 96, 120]) {
      d.mark('tempo ' + tempo)
      d.desk.sequence.clock(tempo, 16)
      await d.sleep(1500)
    }
  } },
  // A recorded gesture lands as one edit: the length of a loop and its sixteen points.
  rec: { run: async d => {
    const a = await d.add()
    await d.play()
    for (const lane of [0, 20, 18]) {
      const patch = { ['len' + lane]: 16 }
      for (let k = 0; k < 16; k++) patch['g' + lane + '_' + k] = Math.round(50 + 45 * Math.sin(k))
      d.mark('rec lane ' + lane)
      d.edit(a, patch)
      await d.sleep(2500)
    }
  } },
  // The panel's own fader under the mouse.
  panel: { run: async d => { const a = await d.add(); await d.desk.windows.open(a.channel, a.uid); await d.play() }, hand: true },
  'panel-steady': { run: async d => { const a = await d.add(); await d.desk.windows.open(a.channel, a.uid); await d.play(); await d.sleep(10000) } },
  two: { run: several, input: 2 },
  four: { run: several, input: 4 },
  keys: { run: async d => {
    const a = await d.add()
    await d.set(a, 'mode', 1)
    for (const [step, note, gate] of [[1, 48, 100], [3, 55, 100], [4, 60, 100], [7, 43, 60], [9, 62, 100], [10, 50, 100], [11, 50, 100], [14, 67, 40]])
      d.desk.sequence.setStep(a.channel, step, { note, velocity: 100, gate })
    await d.play()
    await d.sleep(9000)
  } },
  'keys-drag': { run: async d => {
    const a = await d.add()
    await d.set(a, 'mode', 1)
    for (const step of [1, 5, 9, 13]) d.desk.sequence.setStep(a.channel, step, { note: 40 + step, velocity: 100, gate: 100 })
    await d.play()
    await d.drag(a, 'v20', 20, 80, 4000)
    await d.sleep(600)
  } },
  // The same for an instrument without a panel history, which workers render today.
  control: { run: async (d, id) => {
    const a = await d.add('chain:' + id)
    const { parameters } = await d.call('get_device', { channel: a.channel, uid: a.uid })
    const wide = p => !p.choices && p.max - p.min >= 20
    const dial = parameters.items.find(p => wide(p) && /cutoff|filter|tone|colou?r/i.test(p.key + ' ' + p.label)) ?? parameters.items.find(wide)
    await d.play()
    const at = u => Math.round(dial.min + (dial.max - dial.min) * u)
    await d.drag(a, dial.key, at(0.2), at(0.8), 4000)
    await d.sleep(3000)
  }, input: args.device },
  // Without any edit and without Abyssal Engine: what the tap and the method add by themselves.
  'control-steady': { run: async (d, id) => { await d.add('chain:' + id); await d.play(); await d.sleep(10000) }, input: args.device },
  'slow-cold': { run: async d => { await d.add(); await d.play(0); await d.sleep(4000) }, slower: 4 },
  'slow-steady': { run: async d => { await d.add(); await d.play(); await d.sleep(17000) }, slower: 4 },
  'slow-cutoff': { run: slow, input: 'v20', slower: 4 },
  'slow-modes': { run: modes, input: [['room', 3], ['chord', 7], ['oscA', 1], ['stage', 1], ['spin', 1]], slower: 4 },
  'slow-four': { run: several, input: 4, slower: 4 },
}
for (const name of ['programs', 'tempo', 'panel']) scenarios['slow-' + name] = { ...scenarios[name], slower: 4 }

/** Drag the third fader of the open panel with a real pointer, slowly and then fast. */
async function hand(page) {
  await page.evaluate(() => window.__drive.mark('pointer on the panel'))
  const input = page.locator('.ab-strip-track input').nth(2)
  await input.waitFor({ timeout: 20000 })
  await input.scrollIntoViewIfNeeded()
  const box = await input.boundingBox()
  const x = box.x + box.width / 2
  const y = u => box.y + box.height * (1 - u)
  await page.mouse.move(x, y(0.5))
  await page.mouse.down()
  for (let i = 0; i < 320; i++) {
    await page.mouse.move(x, y(i < 200 ? 0.5 + 0.35 * Math.sin(i / 20) : 0.5 + 0.4 * Math.sin(i / 3)))
    await page.waitForTimeout(16)
  }
  await page.mouse.up()
  await page.waitForTimeout(600)
}

// ---------------------------------------------------------------------------
// Listening. A pop is a burst of overtones that stands out from the sound
// right around it, so the same test fits a dark drone and a bright one.

const size = 256
const hann = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size))
/** Spectrum of one 5 ms window, by a plain radix-2 transform. */
function spectrum(x, at, re, im) {
  for (let i = 0; i < size; i++) {
    let j = 0
    for (let b = 1, k = size >> 1; b < size; b <<= 1, k >>= 1) if (i & b) j |= k
    re[j] = hann[i] * x[at + i]
    im[j] = 0
  }
  for (let half = 1; half < size; half *= 2)
    for (let k = 0; k < half; k++) {
      const c = Math.cos((-Math.PI * k) / half), s = Math.sin((-Math.PI * k) / half)
      for (let i = k; i < size; i += 2 * half) {
        const a = re[i + half] * c - im[i + half] * s, b = re[i + half] * s + im[i + half] * c
        re[i + half] = re[i] - a
        im[i + half] = im[i] - b
        re[i] += a
        im[i] += b
      }
    }
}
// Edges in Hz. The lowest band starts where a 5 ms window can tell it from the drone.
const edges = [600, 1500, 4000, 10000, 20000]
const bandNames = ['0.6-1.5 kHz', '1.5-4 kHz', '4-10 kHz', '10-20 kHz']
const db = p => 10 * Math.log10(p + 1e-14)
const median = list => {
  const s = [...list].sort((a, b) => a - b)
  return s[s.length >> 1] ?? -140
}

/** Every moment at which a band stands `least` dB above the sound 8 to 60 ms
 * before it and after it. A brighter sound that begins there and stays is no
 * pop. Hand-overs do not count as the sound around another one. */
function findPops(x, rate, busy, least = 10) {
  const hop = 64
  const frames = Math.max(0, Math.floor((x.length - size) / hop))
  const re = new Float64Array(size), im = new Float64Array(size)
  const bands = bandNames.map(() => new Float32Array(frames))
  const loud = new Float32Array(frames)
  const middle = f => f * hop + size / 2
  for (let f = 0; f < frames; f++) {
    const at = f * hop
    let sum = 0
    for (let i = 0; i < size; i++) sum += x[at + i] ** 2
    loud[f] = db(sum / size)
    spectrum(x, at, re, im)
    bands.forEach((band, b) => {
      let p = 0
      for (let k = Math.ceil((edges[b] * size) / rate); k < Math.min(size / 2, (edges[b + 1] * size) / rate); k++)
        p += re[k] ** 2 + im[k] ** 2
      // Both halves of the spectrum, over the power of the window.
      band[f] = db((2 * p) / (0.375 * size * size))
    })
  }
  const clean = Uint8Array.from({ length: frames }, (_, f) => (busy(middle(f)) ? 0 : 1))
  const perMs = rate / 1000 / hop
  const near = Math.round(8 * perMs), far = Math.round(60 * perMs)
  const found = []
  for (let b = 0; b < bands.length; b++)
    for (let f = 1; f < frames - 1; f++) {
      const level = bands[b][f]
      // Nothing below -72 dB of full scale, or 50 dB under the sound of the moment.
      if (level < -72 || level < loud[f] - 50) continue
      if (level < bands[b][f - 1] || level < bands[b][f + 1]) continue
      const before = [], after = []
      for (let k = near; k <= far; k++) {
        if (clean[f - k]) before.push(bands[b][f - k])
        if (clean[f + k]) after.push(bands[b][f + k])
      }
      if (before.length < 8 || after.length < 8) continue
      const over = level - Math.max(median(before), median(after))
      if (over >= least) found.push({ at: middle(f), over, level, band: bandNames[b] })
    }
  found.sort((a, b) => a.at - b.at)
  // One pop rings in several bands and windows. Keep its loudest.
  const merged = []
  for (const pop of found) {
    const last = merged.at(-1)
    if (!last || pop.at - last.at > 0.015 * rate) merged.push(pop)
    else if (pop.over > last.over) merged[merged.length - 1] = pop
  }
  return merged
}
/** How far the sound moves at one hand-over: the largest change in dB of any band
 * between the 5 to 35 ms before it and the same time after it. A fader under a
 * hand should move in many small steps. A few large ones are heard as ticks. */
function stepAt(x, rate, at, fade) {
  const re = new Float64Array(size), im = new Float64Array(size)
  const level = from => {
    const list = bandNames.map(() => [])
    for (let f = 0; f < 10; f++) {
      const i = Math.round(from + 0.003 * f * rate)
      if (i < 0 || i + size >= x.length) continue
      spectrum(x, i, re, im)
      list.forEach((band, b) => {
        let p = 0
        for (let k = Math.ceil((edges[b] * size) / rate); k < Math.min(size / 2, (edges[b + 1] * size) / rate); k++) p += re[k] ** 2 + im[k] ** 2
        band.push(db((2 * p) / (0.375 * size * size)))
      })
    }
    return list.map(median)
  }
  const before = level(at - 0.04 * rate), after = level(at + (0.004 + fade) * rate)
  // Bands below -72 dB of full scale are not heard.
  return Math.max(...before.map((v, b) => Math.abs(Math.max(v, -72) - Math.max(after[b], -72))))
}
/** Holes of up to 40 ms in which the level falls by `least` dB, and dead silence. */
function findHoles(x, rate, least = 9) {
  const hop = Math.round(rate / 500), long = 2 * hop
  const level = []
  for (let i = 0; i + long <= x.length; i += hop) {
    let s = 0
    for (let j = 0; j < long; j++) s += x[i + j] ** 2
    level.push(db(s / long))
  }
  const dips = []
  for (let f = 10; f < level.length - 10; f++) {
    if (level[f] > level[f - 1] || level[f] > level[f + 1]) continue
    const beside = Math.min(median(level.slice(f - 10, f - 3)), median(level.slice(f + 4, f + 11)))
    if (beside - level[f] >= least && beside > -50) dips.push({ at: f * hop + long / 2, fall: beside - level[f] })
  }
  const zeros = []
  for (let i = 0, run = 0; i < x.length; i++) {
    if (Math.abs(x[i]) < 1e-7) {
      run++
      continue
    }
    if (run >= rate / 1000) zeros.push({ at: i - run, ms: (1000 * run) / rate })
    run = 0
  }
  return { dips, zeros }
}

/** Sort what was heard by its cause. `first` is the frame number of the first sample. */
function report(name, log, left, right, first, missed) {
  const { rate, marks } = log
  const mono = left.map((v, i) => (v + right[i]) / 2)
  const time = i => (first + i) / rate
  const swaps = []
  for (const s of log.starts) {
    const at = Math.max(s.asked, s.now)
    const last = swaps.at(-1)
    if (last && Math.abs(last.at - at) < 1e-3) last.players++
    else swaps.push({ at, lead: s.booked - s.now, late: Math.max(0, s.now - s.booked), fade: s.fade, players: 1 })
  }
  const begin = swaps[0]?.at ?? 0
  const end = marks.find(m => m.text === 'end')?.at ?? Infinity
  // The desk's own master stage holds the sound back for up to about 10 ms.
  const near = t => swaps.find(s => t > s.at - 0.004 && t < s.at + 0.018 + s.fade)
  const during = t => marks.findLast(m => m.at <= t + 0.001)?.text ?? ''
  const warm = Math.max(time(0), begin) + 0.1
  const blind = t => missed.some(m => t > m.t - 0.006 && t < m.t + m.ms / 1000 + 0.006)
  const inside = t => t > warm && t < end && !blind(t)
  const pops = findPops(mono, rate, i => !!near(time(i))).flatMap(p => {
    const t = time(p.at)
    if (!inside(t)) return []
    const swap = near(t)
    const phase = (((t - begin) % log.cycle) + log.cycle) % log.cycle
    const turn = phase < 0.03 || phase > log.cycle - 0.02
    const cause = swap ? (swap.lead < 0.001 ? 'late hand-over' : 'hand-over') : turn ? 'loop turn' : 'sound'
    return [{ t, phase, cause, over: p.over, level: p.level, band: p.band, during: during(t) }]
  })
  const { dips, zeros } = findHoles(mono, rate)
  const holes = dips.map(d => ({ t: time(d.at), fall: d.fall, handOver: !!near(time(d.at)) })).filter(d => inside(d.t))
  // The wall clock against the audio clock, to place tasks and renders.
  const toAudio = at => {
    const best = log.clock.reduce((a, b) => (Math.abs(b[0] - at) < Math.abs(a[0] - at) ? b : a), log.clock[0] ?? [at, 0])
    return best[1] + (at - best[0]) / 1000
  }
  const act = wall => marks.findLast(m => m.wall <= wall)?.text ?? ''
  const renders = log.renders.sort((a, b) => a.at - b.at).map(({ thread, at, ms, seconds }) =>
    ({ thread, t: toAudio(at), ms, seconds, during: act(at) }))
  const tasks = log.tasks.map(({ at, ms }) => ({
    t: toAudio(at), ms,
    // True when the page was busy with this instrument.
    render: log.renders.some(r => r.thread === 'page' && r.at < at + ms && r.at + r.ms > at),
  })).filter(task => task.t >= begin - 3)
  const most = (list, key) => list.reduce((m, item) => Math.max(m, item[key]), 0)
  const by = cause => pops.filter(p => p.cause.endsWith(cause))
  const swapped = swaps.filter(s => inside(s.at))
  for (const s of swapped) s.step = stepAt(mono, rate, Math.round(s.at * rate) - first, s.fade)
  // Hand-overs each second while a fader moves: how finely the sound follows the hand.
  const drags = marks.flatMap((m, i) => (m.text.startsWith('drag v') ? [[m.at, marks[i + 1].at]] : []))
  const dragged = drags.reduce((n, [a, b]) => n + b - a, 0)
  const followed = swapped.filter(s => drags.some(([a, b]) => s.at > a && s.at <= b + 0.05)).length
  const onPage = renders.filter(r => r.thread === 'page'), inWorker = renders.filter(r => r.thread === 'worker')
  return {
    name, first, seconds: mono.length / rate, rate, playMs: log.playMs,
    renders: {
      page: onPage.length, pageMs: onPage.reduce((n, r) => n + r.ms, 0), pageLongest: most(onPage, 'ms'),
      pageBlock: most(tasks.filter(task => task.render), 'ms'),
      worker: inWorker.length, workerLongest: most(inWorker, 'ms'),
    },
    handOvers: swapped.length, handOversLate: swapped.filter(s => s.lead < 0.001).length,
    steps: swapped.filter(s => s.step >= 6).length, worstStep: most(swapped, 'step'),
    perSecond: dragged ? followed / dragged : null,
    shortestLead: swapped.reduce((m, s) => Math.min(m, 1000 * s.lead), Infinity),
    handOverPops: by('hand-over').length, worstHandOver: most(by('hand-over'), 'over'),
    loopPops: by('loop turn').length, worstLoop: most(by('loop turn'), 'over'),
    soundPops: by('sound').length, worstSound: most(by('sound'), 'over'),
    dipsAtHandOver: holes.filter(h => h.handOver).length, dipsElsewhere: holes.filter(h => !h.handOver).length,
    deepest: most(holes, 'fall'),
    missed: missed.filter(m => m.t > warm && m.t < end).length,
    gaps: zeros.map(z => ({ t: time(z.at), ms: z.ms })).filter(z => inside(z.t)),
    underruns: log.stats0 && log.stats1 ? log.stats1.count - log.stats0.count : null,
    longTasks: tasks.length, longest: most(tasks, 'ms'), error: log.error, errors: log.errors,
    lists: { starts: log.starts, ramps: log.ramps, missed, pops, holes, swaps, tasks, renders, marks },
  }
}

/** 32-bit float WAV, for a look in an editor. */
function wav(left, right, rate) {
  const n = left.length
  const file = Buffer.alloc(44 + 8 * n)
  file.write('RIFF', 0)
  file.writeUInt32LE(36 + 8 * n, 4)
  file.write('WAVEfmt ', 8)
  // Format 3 is float: two channels of four bytes each.
  file.writeUInt32LE(16, 16)
  file.writeUInt16LE(3, 20)
  file.writeUInt16LE(2, 22)
  file.writeUInt32LE(rate, 24)
  file.writeUInt32LE(rate * 8, 28)
  file.writeUInt16LE(8, 32)
  file.writeUInt16LE(32, 34)
  file.write('data', 36)
  file.writeUInt32LE(8 * n, 40)
  for (let i = 0; i < n; i++) {
    file.writeFloatLE(left[i], 44 + 8 * i)
    file.writeFloatLE(right[i], 48 + 8 * i)
  }
  return file
}

/** Play one scenario on a fresh page and bring back its sound and its log. */
async function listen(browser, url, name) {
  const { run, input, slower = 1, hand: pointer } = scenarios[name]
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, serviceWorkers: 'block' })
  try {
    await page.addInitScript(watchPlayers)
    await startEmpty(page)
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 })
    await waitForDesk(page)
    await page.evaluate(`(${helpers})(${JSON.stringify(tap)})`)
    if (slower > 1) {
      const session = await page.context().newCDPSession(page)
      await session.send('Emulation.setCPUThrottlingRate', { rate: slower })
    }
    await page.evaluate(`(${run})(window.__drive, ${JSON.stringify(input)})`)
    if (pointer) await hand(page)
    const log = await page.evaluate(() => window.__drive.finish())
    if (!log.blocks) throw Error('Nothing was recorded')
    const parts = []
    for (let i = 0; i < log.blocks; i += 64) {
      const { at, data } = await page.evaluate(i => window.__drive.take(i, 64), i)
      const all = new Float32Array(new Uint8Array(Buffer.from(data, 'base64')).buffer)
      for (const [k, frame] of at.entries()) parts.push({ frame, sound: all.subarray(k * 8192, (k + 1) * 8192) })
    }
    const first = parts[0].frame
    const length = parts.at(-1).frame + 4096 - first
    const left = new Float32Array(length).fill(NaN), right = new Float32Array(length).fill(NaN)
    for (const { frame, sound } of parts)
      for (let j = 0; j < 4096; j++) {
        left[frame - first + j] = sound[2 * j]
        right[frame - first + j] = sound[2 * j + 1]
      }
    // Bridge each turn that the tap missed with a straight line, and leave it out of the results.
    const missed = []
    for (let i = 0; i < length; i++) {
      if (!Number.isNaN(left[i])) continue
      let end = i
      while (end < length && Number.isNaN(left[end])) end++
      for (const side of [left, right]) {
        const a = side[i - 1] || 0, b = side[end] || 0
        for (let j = i; j < end; j++) side[j] = a + ((b - a) * (j - i + 1)) / (end - i + 1)
      }
      missed.push({ t: (first + i) / log.rate, ms: (1000 * (end - i)) / log.rate })
      i = end
    }
    if (args.wav) await writeFile(resolve(out, name + '.wav'), wav(left, right, log.rate))
    return { ...report(name, log, left, right, first, missed), slower }
  } finally {
    await page.close()
  }
}

const wanted = args.only?.split(',') ?? Object.keys(scenarios)
for (const name of wanted)
  if (!scenarios[name]) throw Error('No scenario ' + name + '. Known: ' + Object.keys(scenarios).join(', '))
const server = await fixture({ debug: true })
const browser = await launchChrome({
  channel: 'chrome', headless: true,
  args: ['--disable-gpu', '--disable-webgl', '--mute-audio', '--autoplay-policy=no-user-gesture-required'],
})
const results = []
try {
  for (const name of wanted) {
    try {
      const r = await listen(browser, server.url, name)
      const { lists: _, ...short } = r
      results.push(short)
      await writeFile(resolve(out, name + '.json'), JSON.stringify(r, null, 1))
      const n = v => Math.round(v ?? 0)
      console.log([
        name.padEnd(14) + (n(r.seconds) + ' s').padStart(5),
        `renders page ${r.renders.page} (longest ${n(r.renders.pageLongest)} ms, block ${n(r.renders.pageBlock)} ms), worker ${r.renders.worker} (${n(r.renders.workerLongest)} ms)`,
        `hand-overs ${r.handOvers}, late ${r.handOversLate} (lead from ${Number.isFinite(r.shortestLead) ? n(r.shortestLead) : '-'} ms), pops ${r.handOverPops} (${n(r.worstHandOver)} dB), dips ${r.dipsAtHandOver}, steps over 6 dB ${r.steps} (${n(r.worstStep)} dB)${r.perSecond === null ? '' : `, ${r.perSecond.toFixed(1)} a second in drags`}`,
        `loop pops ${r.loopPops} (${n(r.worstLoop)} dB)`, `sound pops ${r.soundPops} (${n(r.worstSound)} dB), dips ${r.dipsElsewhere}`,
        `gaps ${r.gaps.length}`, `tap missed ${r.missed}`, `underruns ${r.underruns}`, `play ${n(r.playMs)} ms`, `long tasks ${r.longTasks}, ${n(r.longest)} ms`,
        ...[r.error, ...r.errors].filter(Boolean),
      ].join(' · '))
    } catch (error) {
      console.log(name.padEnd(14) + ' · failed · ' + error.message.split('\n')[0])
      process.exitCode = 1
    }
  }
} finally {
  await browser.close()
  server.close()
}
await writeFile(resolve(out, 'summary.json'), JSON.stringify(results, null, 1))
// The proof of the right thread. A run in which nothing rendered proves nothing.
const wrong = results.filter(r => r.renders.page)
const idle = results.filter(r => !r.name.startsWith('control') && !r.renders.page && !r.renders.worker)
for (const r of wrong) console.log(`FAIL · ${r.name} · ${r.renders.page} renders on the page, up to ${Math.round(r.renders.pageLongest)} ms`)
for (const r of idle) console.log(`FAIL · ${r.name} · no render was seen`)
if (wrong.length || idle.length) process.exitCode = 1
else console.log('Every render of Abyssal Engine ran in a worker.')
