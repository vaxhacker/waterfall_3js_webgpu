// Renders real songs in Chrome and compares the exported files with playback.
// node tests/sdk-music-export-browser.mjs [folder for screenshots]
// CHECKS=recordings runs only the parts with that word in their name.
import assert from 'node:assert/strict'
import { picked, pickOption } from './music-dropdown.mjs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from 'esbuild'
import { mixerPage } from '../build/host.mjs'
import { deskAlias } from './midi/desk-alias.mjs'
import { litStyles, musicOptions } from '@waterfallsuite/core/build'
import { launchOptions } from '@waterfallsuite/core/manifest'
import { music } from '../build/suite.mjs'
import { launchChrome } from './launch-chrome.mjs'

const shots = process.argv[2]
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('packages/waterfall-core/music'),
    contents: `
      import * as transport from '@waterfallmusic/sdk/transport'
      import { routeFour } from '@waterfallmusic/sdk/four-routing'
      import { exportAudio } from '@waterfallmusic/sdk/export-window'
      import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
      import { MusicProject } from '@waterfallmusic/sdk/project'
      import { musicOutput } from '@waterfallmusic/sdk/output'
      import { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
      import { devices, fresh } from '@waterfallmusic/sdk/constellation/bank'
      import { addDevice, addStripDevice, stripDevices } from '@waterfallmusic/sdk/track-devices'
      import { launch } from '@waterfallmusic/sdk/launch'
      launch(${JSON.stringify(launchOptions(music))})
      window.kit = { ...transport, routeFour, deviceBank, devices, addDevice, addStripDevice, stripDevices, exportAudio, MusicProject, musicOutput, fresh, page: generatorDefaults(generators.roadbook) }
    `,
  },
  ...musicOptions(deskAlias),
  plugins: [litStyles],
  bundle: true, write: false, format: 'iife', target: 'es2022', outdir: 'unwritten',
})
const script = outputFiles.find(file => file.path.endsWith('.js')).contents
const html = (await mixerPage('waterfallmusic', 'data:,')).replace(/<script[^>]*src="[^"]+"[^>]*>/, '<script defer src="main.js">')
const server = createServer(async (request, response) => {
  const path = request.url.split('?')[0]
  // The site shares its recordings with the page.
  if (/^\/audio\/[a-z]+\/[\w-]+\.mp3$/.test(path)) {
    const recording = await readFile(resolve('packages/waterfall-core/public' + path)).catch(() => {})
    return response.writeHead(recording ? 200 : 404, { 'content-type': 'audio/mpeg' }).end(recording)
  }
  const found = path === '/' ? ['text/html', html] : path === '/main.js' ? ['text/javascript', script] : undefined
  response.writeHead(found ? 200 : 404, { 'content-type': found?.[0] ?? 'text/plain' }).end(found?.[1])
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const address = 'http://127.0.0.1:' + server.address().port + '/'
const folder = await mkdtemp(join(tmpdir(), 'music-export-'))
const browser = await launchChrome({
  channel: 'chrome', headless: true,
  args: ['--mute-audio', '--disable-gpu', '--autoplay-policy=no-user-gesture-required'],
})
const errors = []
const failed = []
/** Run every part, so that one run shows all that is wrong. */
async function check(name, run) {
  if (!name.includes(process.env.CHECKS ?? '')) return
  const began = Date.now()
  try {
    await run()
    console.log('Passed', name, '· ' + ((Date.now() - began) / 1000).toFixed(1) + ' s')
  } catch (error) {
    failed.push(name)
    console.log('FAILED', name + '\n', error.stack)
  }
}

async function open(options) {
  const context = await browser.newContext({ serviceWorkers: 'block', ...options })
  await context.route('**/*', route => route.request().url().startsWith(address) ? route.continue() : route.abort())
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(address)
  await page.waitForFunction(() => window.waterfallMusic && window.kit)
  await page.evaluate(helpers)
  return page
}

/** Small songs with plain, linear strips, so that sums and shifts are exact. */
function helpers() {
  const rate = 48000
  // Supply precisely timed impulses for the insert and fader tests only.
  const impulses = (p, channel, places) => {
    p.sequence.editChain(channel, { add: 'glassfin' })
    p.sequence.setChannel(channel, { volume: 127, expression: 127, pan: 64 })
    p.sequence.setStep(channel, 1, { note: 60, velocity: 127 })
    const voice = kit.deviceBank.get('glassfin')
    const saved = voice.render
    voice.render = (_, { left, right }) => {
      for (const i of places) left[i] = right[i] = .25
    }
    return () => { voice.render = saved }
  }
  const song = (tempo = 120, length = 8) => {
    const p = new kit.MusicProject()
    p.sequence.clock(tempo, length)
    p.receive('Wf33', 1)
    p.routeAudio(1, 'Wf33')
    p.sequence.setStep(1, 1, { note: 45, velocity: 90, gate: 100 })
    p.sequence.setStep(1, 5, { note: 52, velocity: 90, gate: 100 })
    return p
  }
  const strips = p => {
    // Two other synths join WF-33 on separate strips.
    p.sequence.editChain(2, { add: 'onewave' })
    p.routeAudio(2, 'Grains')
    p.sequence.setStep(2, 3, { note: 60, velocity: 100 })
    return bells(p)
  }
  const bells = p => {
    p.sequence.editChain(3, { add: 'glassfin' })
    p.routeAudio(3, 'Bells')
    p.sequence.setStep(3, 1, { note: 57, velocity: 100 })
    return p
  }
  const roadbook = (p, auto) => {
    const s = p.sequence
    s.setGenerator(1, { ...s.generator(1), active: 'roadbook', patches: { roadbook: { ...kit.page, auto } } })
  }
  const peak = data => data.reduce((top, x) => Math.max(top, Math.abs(x)), 0)
  /** The return reverb draws its room at random. Give renders that are compared the same one. */
  const seeded = async render => {
    const { random } = Math, { OfflineAudioContext } = window
    let x = 1
    window.OfflineAudioContext = class extends OfflineAudioContext {
      constructor(...given) {
        super(...given)
        x = 1
      }
    }
    Math.random = () => {
      x = (x * 16807) % 2147483647
      return x / 2147483647
    }
    try {
      return await render()
    } finally {
      Math.random = random
      window.OfflineAudioContext = OfflineAudioContext
    }
  }
  /** The largest difference between two signals. */
  const apart = (a, b) => a.reduce((top, x, i) => Math.max(top, Math.abs(x - b[i])), 0)
  const left = buffer => buffer.getChannelData(0)
  window.test = { rate, impulses, song, strips, bells, roadbook, peak, apart, left, seeded }
}

const page = await open({ viewport: { width: 1440, height: 960 } })
try {
  const toolbar = page.getByRole('button', { name: 'Export WAV', exact: true })
  const panel = page.locator('music-export')
  const start = panel.getByRole('button', { name: 'Export', exact: true })
  const field = name => panel.getByRole('combobox', { name, exact: true })
  const status = panel.locator('p[role=status]')
  const focused = locator => locator.evaluate(node => node.matches(':focus'))
  const saved = async (action, source = page) => {
    const [file] = await Promise.all([source.waitForEvent('download'), action()])
    const path = join(folder, file.suggestedFilename())
    await file.saveAs(path)
    return { name: file.suggestedFilename(), path, data: await readFile(path) }
  }
  const count = panel.getByRole('spinbutton', { name: 'Bars' })
  const cancel = panel.getByRole('button', { name: 'Cancel', exact: true })
  let downloads = 0

  await check('exact lengths', async () => {
    // The file has exactly the chosen length, at tempos whose bars are no whole number of frames.
    const lengths = await page.evaluate(async () => {
      const { song, rate } = test
      const result = []
      for (const [tempo, length, start, bars, wrap] of [[123, 7, 0, 3, false], [123, 7, 2, 1, false], [207, 5, 1, 2, true]]) {
        const p = song(tempo, length), bar = p.sequence.seconds
        const buffer = await kit.renderSong(p, bars * bar, undefined, { start: start * bar, wrap })
        result.push([buffer.length, Math.ceil((bars * length * 15 * rate) / tempo - 1e-6), buffer.numberOfChannels])
      }
      return result
    })
    for (const [frames, expected, channels] of lengths) assert.deepEqual([frames, channels], [expected, 2])
  })

  await check('Avenue in the exported mix follows the strip and the Main controls exactly once', async () => {
    // A wire can pass the neutral check even if the plug-in never loaded.
    // Invert just one ear, cut the other and bypass with both edits still
    // set. A parallel dry copy or a lost edit then fails a different check.
    for (const bus of ['Grains', 'Master']) {
      const result = await page.evaluate(async bus => {
        const { seeded, peak, apart } = test
        const p = new kit.MusicProject()
        try {
          p.sequence.clock(120, 16)
          p.tune({ audioLevel: 55, audioLimiterBypass: 1 })
          // Stay well below the deck's soft peak guard. It follows a track
          // insert but precedes Main, so hot tones give different ratios.
          p.sequence.editChain(2, { add: 'onewave' })
          p.sequence.setChannel(2, { volume: 30, expression: 100, pan: 64 })
          p.routeAudio(2, 'Grains')
          p.sequence.setStep(2, 1, { note: 60, velocity: 96, gate: 100, time: 8 })
          const read = async () => {
            const file = await seeded(() => kit.renderSong(p, .2))
            return [file.getChannelData(0), file.getChannelData(1)]
          }
          const [l, r] = await read()
          const uid = kit.addStripDevice(p, bus, 'strip:Avenue')
          const device = () => kit.stripDevices(p, bus).find(row => row.uid === uid)
          const error = ([a, b]) => Math.max(apart(a, l), apart(b, r))
          const clean = error(await read())
          device().settings.write({ InputOn: 1, InputLink: 0, Lpole: 1, outLink: 0, Rfader: -12 })
          const [left, right] = await read()
          device().setBypassed(true)
          const bypass = error(await read())
          return {
            level: Math.min(peak(l), peak(r)), clean, bypass,
            inversion: apart(left, l.map(x => -x)), gain: 20 * Math.log10(peak(right) / peak(r)),
          }
        } finally {
          p.close()
        }
      }, bus)
      assert.ok(result.level > .001, bus + ' needs a non-silent reference in both ears')
      assert.ok(result.clean < 1e-6 && result.bypass < 1e-6, bus + ' changed neutral or bypassed audio')
      assert.ok(result.inversion < 1e-6, bus + ' missed or doubled the polarity edit')
      assert.ok(Math.abs(result.gain + 12) < .05, bus + ' measured ' + result.gain + ' dB')
    }
  })

  await check('Avenue in the exported mix reports unavailable processing and preserves unrelated taps', async () => {
    const result = await page.evaluate(async () => {
      const Original = window.AudioWorkletNode
      let failures = 0
      // Let the browser load and run every other processor normally.
      // A rejected Avenue constructor must never produce an unmarked dry print.
      window.AudioWorkletNode = class extends Original {
        constructor(context, name, options) {
          if (name === 'waterfall-avenue') {
            failures++
            throw Error('test fault at Avenue startup')
          }
          super(context, name, options)
        }
      }
      const p = new kit.MusicProject()
      try {
        const bus = p.addAudioTrack()
        const other = p.addAudioTrack()
        p.tune({ audioLimiterBypass: 1 })
        const id = kit.addStripDevice(p, bus, 'strip:Avenue')
        async function render(tap) {
          try {
            const audio = await kit.renderSong(p, .04, tap)
            return audio.length > 0 ? 'ok' : 'empty'
          } catch (error) {
            return error.message
          }
        }
        const whole = await render()
        const pre = await render({ bus, stage: 'pre' })
        const post = await render({ bus, stage: 'post' })
        const unrelated = await render({ bus: other, stage: 'post' })
        kit.stripDevices(p, bus).find(row => row.uid === id).setBypassed(true)
        const bypass = await render()
        // Only the second instance is powered. It feeds a group, then
        // a pair of returns that send back through the mixer's delay.
        kit.addStripDevice(p, bus, 'strip:Avenue')
        p.routeStrip(bus, other)
        const group = await render({ bus: other, stage: 'pre' })
        p.routeStrip(bus, 'sends')
        const disconnected = await render()
        p.setSend(bus, 'A', -6)
        p.setSend('A', 'B', -18)
        p.setSend('B', 'A', -18)
        p.tune({ audioTapeBSolo: 1 })
        const feedback = await render()
        return { failures, whole, pre, post, unrelated, bypass, group, disconnected, feedback }
      } finally {
        window.AudioWorkletNode = Original
        p.close()
      }
    })
    assert.ok(result.failures >= 2, JSON.stringify(result))
    for (const k of ['whole', 'post', 'group', 'feedback']) assert.match(result[k], /Waterfall Avenue is unavailable on Audio /, k)
    for (const k of ['pre', 'unrelated', 'bypass', 'disconnected']) assert.equal(result[k], 'ok', k)
  })

  await check('waits for recordings that load along the way', async () => {
    for (const device of ['studio:scripture', 'studio:apollo']) {
      const began = Date.now()
      const [quick, slow] = await page.evaluate(async device => {
        const { left, peak, seeded, rate } = test
        const { decodeAudioData } = BaseAudioContext.prototype
        const levels = async wait => {
          const p = new kit.MusicProject()
          p.sequence.clock(120, 16)
          p.addMidiTrack()
          kit.addDevice(p, 1, device)
          // Both play for as long as a note is held. This one never ends. Left alone they wait up
          // to half a minute between two recordings, longer than this song.
          p.tune({ audioScriptureGap: 1, audioScriptureJitter: 0, audioApolloGap: 0 })
          p.sequence.setStep(1, 1, { note: 60, velocity: 110, gate: 100, time: 16 })
          BaseAudioContext.prototype.decodeAudioData = async function (bytes) {
            const buffer = await decodeAudioData.call(this, bytes)
            await new Promise(done => setTimeout(done, wait))
            return buffer
          }
          try {
            const sound = left(await seeded(() => kit.renderSong(p, 16)))
            // The loudest sample of every second.
            return Array.from({ length: 16 }, (_, i) => +peak(sound.subarray(i * rate, (i + 1) * rate)).toFixed(4))
          } finally {
            BaseAudioContext.prototype.decodeAudioData = decodeAudioData
            p.close()
          }
        }
        // Four seconds are far more than the song leaves for loading, however slow this computer is.
        return [await levels(0), await levels(4000)]
      }, device)
      console.log('  ', device, ((Date.now() - began) / 1000).toFixed(1) + ' s', quick.join(' '), '|', slow.join(' '))
      assert.ok(quick.filter(level => level > 0.002).length >= 10, device + ' hardly plays')
      for (const [i, level] of slow.entries()) assert.ok(Math.abs(level - quick[i]) < 0.002, device + ' differs in second ' + (i + 1))
    }
  })

  await check('a start in the middle sounds like Play there', async () => {
    // Record the running desk from bar two and a half, and render from the same place.
    const middle = await page.evaluate(async () => {
      const { song, strips, left, rate, peak } = test
      const p = strips(song(120, 16)), s = p.sequence
      s.setStep(1, 9, { note: 57, velocity: 90, gate: 100 })
      p.tune({ audioMixWf33TapeB: 0 })
      const start = 0.8, seconds = 2.6
      const transport = new kit.MusicTransport(p)
      transport.seek(start)
      // A busy page can lose a block. Every sample is recorded beside its own number.
      const size = Math.round((seconds + 0.6) * rate)
      const heard = {}
      let context, last = 0, lead
      // Every start builds a new mixer. Install the taps on its first playing notification.
      transport.addEventListener('change', () => {
        if (!transport.playing || context) return
        context = p.audio.context
        const numbers = context.createBufferSource()
        numbers.buffer = context.createBuffer(1, size, context.sampleRate)
        // Zero means that this frame never reached the recorder.
        numbers.buffer.getChannelData(0).forEach((_, i, data) => { data[i] = i + 1 })
        for (const bus of ['Wf33', 'Grains', 'Bells']) {
          const data = new Float32Array(size), known = new Uint8Array(size)
          heard[bus] = { data, known }
          const ear = context.createChannelSplitter(2), pair = context.createChannelMerger(2)
          const node = context.createScriptProcessor(16384, 2, 1)
          node.onaudioprocess = ({ inputBuffer }) => {
            const samples = inputBuffer.getChannelData(0)
            inputBuffer.getChannelData(1).forEach((number, i) => {
              if (!number) return
              data[number - 1] = samples[i]
              known[number - 1] = 1
              last = Math.max(last, number)
            })
          }
          p.audio.tap(bus, 'mixer').node.connect(ear)
          ear.connect(pair, 0, 0)
          numbers.connect(pair, 0, 1)
          pair.connect(node).connect(context.destination)
        }
        // Building the mixer can take longer than the 55 ms of preroll. If the
        // music has begun, the counter must join it in progress too. Otherwise
        // the correct offset is negative and the search matches a later wave.
        const now = context.currentTime
        lead = Math.round((transport.clock.start - now) * context.sampleRate)
        const elapsed = Math.max(0, Math.round(0.055 * context.sampleRate) - lead)
        numbers.start(now, elapsed / context.sampleRate)
      })
      // A sample-by-sample comparison needs the export rate even on a 44.1 kHz device.
      const previous = kit.musicOutput.value.rate
      kit.musicOutput.set({ rate })
      // Restoring Auto while playing replaces the context, disconnecting all
      // three recording taps before the first batch of samples arrives.
      try {
        await transport.play()
        await new Promise(done => setTimeout(done, (seconds + 1.5) * 1000))
      } finally {
        transport.stop()
        kit.musicOutput.set({ rate: previous })
      }
      const live = context.sampleRate
      const report = { live, lead }
      for (const [bus, { data, known }] of Object.entries(heard)) {
        const file = left(await kit.renderSong(p, seconds, { bus, stage: 'mixer' }, { start }))
        const zero = left(await kit.renderSong(p, start + seconds, { bus, stage: 'mixer' }, {})).slice(Math.round(start * rate))
        // Find the offset with the closest match, then report what is left over.
        const error = (reference, shift, stride) => {
          let sum = 0, all = 1e-12
          for (let i = 0; i < file.length - 9600; i += stride) {
            if (!known[i + shift]) continue
            sum += (data[i + shift] - reference[i]) ** 2
            all += reference[i] ** 2
          }
          return Math.sqrt(sum / all)
        }
        const best = reference => {
          let shift = 0, least = Infinity
          for (let i = 0; i < 9600; i++) {
            const e = error(reference, i, 37)
            if (e < least) [least, shift] = [e, i]
          }
          return [error(reference, shift, 1), shift]
        }
        report[bus] = { file: best(file), zero: best(zero), peak: peak(file), known: known.reduce((n, x) => n + x, 0) / size }
      }
      transport.close()
      report.last = last / size
      return report
    })
    console.log('  live against file', JSON.stringify(middle))
    assert.equal(middle.live, 48000)
    for (const bus of ['Wf33', 'Grains', 'Bells']) {
      assert.ok(middle[bus].peak > 0.01, bus + ' is silent')
      assert.ok(middle[bus].known > 0.6, 'the page was too busy to record ' + bus)
      assert.ok(middle[bus].file[0] < 0.03, bus + ' differs from playback by ' + middle[bus].file[0])
    }
    assert.ok(Math.abs(middle.Wf33.file[1] - middle.Bells.file[1]) < 2, 'strips start together')
  })

  await check('the twenty real bypass paths null against a shifted stereo impulse', async () => {
    const measured = await page.evaluate(async () => {
      const { rate } = test
      const effects = Object.values(kit.devices).filter(d => d.kind === 'effect')
      const rows = []
      // Two batches fit Web Audio's 32-channel context limit. Give each
      // physical processor a separate pair of ears in the offline render.
      for (let first = 0; first < effects.length; first += 10) {
        const batch = effects.slice(first, first + 10)
        const p = new kit.MusicProject()
        const stages = []
        const ctx = new OfflineAudioContext(2 * batch.length, 4096, rate)
        const merge = ctx.createChannelMerger(2 * batch.length)
        merge.connect(ctx.destination)
        const src = ctx.createBufferSource()
        src.buffer = ctx.createBuffer(2, 4096, rate)
        src.buffer.getChannelData(0)[80] = .25
        src.buffer.getChannelData(1)[127] = -.5
        try {
          p.setConstellation(Object.fromEntries(batch.map(({ id }, i) => [id, kit.fresh(id, 'Master', i)])))
          for (const [i, slot] of p.inserts.order.Master.entries()) {
            const split = ctx.createChannelSplitter(2)
            for (const ear of [0, 1]) split.connect(merge, ear, 2 * i + ear)
            const effect = slot.create(split)
            stages.push(effect)
            src.connect(effect.input)
            effect.update(true)
          }
          await Promise.all(stages.map(effect => effect.ready))
          src.start()
          const audio = await ctx.startRendering()
          for (const [i, slot] of p.inserts.order.Master.entries()) {
            let peak = 0
            const frames = slot.frames(rate, true)
            for (const ear of [0, 1]) {
              const ref = src.buffer.getChannelData(ear)
              audio.getChannelData(2 * i + ear).forEach((x, j) => {
                peak = Math.max(peak, Math.abs(x - (ref[j - frames] ?? 0)))
              })
            }
            rows.push({ key: slot.key, frames, peak })
          }
        } finally {
          for (const effect of stages) effect.close()
          p.close()
        }
      }
      return rows
    })
    assert.equal(measured.length, 20)
    for (const row of measured) assert.ok(row.peak < 1e-5, JSON.stringify(row))
  })

  await check('the first beat at full level', async () => {
    // One sample wide hits, the first 1.7 ms into the file. An output that
    // opens with a glide would leave little of the first one and all of the last.
    const hits = await page.evaluate(async () => {
      const p = new kit.MusicProject()
      const places = [80, 2047, 11920]
      const strip = p.addAudioTrack()
      const restore = test.impulses(p, 2, places)
      p.routeAudio(2, strip)
      const levels = buffer => places.map(i => buffer.getChannelData(0)[i])
      const stems = []
      try {
        const song = levels(await kit.renderSong(p, .25))
        for (const mixed of [false, true])
          await kit.renderStrips(p, [strip], .25, { mixed }, (_, buffer) => stems.push(levels(buffer)))
        return [song, ...stems]
      } finally { restore(); p.close() }
    })
    assert.equal(hits.length, 3)
    for (const [first, second, last] of hits) {
      assert.ok(last > .05, JSON.stringify(hits))
      for (const x of [first, second]) assert.ok(Math.abs(x / last - 1) < 1e-3, JSON.stringify(hits))
    }
  })

  await check('insert latency at Main and every stem', async () => {
    const measured = await page.evaluate(async () => {
      const { rate } = test
      const p = new kit.MusicProject()
      const source = p.addAudioTrack(), other = p.addAudioTrack()
      const frames = 12000
      // WF-33 and Glassfin both play these clicks, so that every frame can be counted.
      const clicks = new AudioBuffer({ length: p.sequence.seconds * rate, numberOfChannels: 2, sampleRate: rate })
      for (const ear of [0, 1]) for (const i of [80, 2047, frames - 80]) clicks.getChannelData(ear)[i] = .25
      const receiver = Object.getPrototypeOf(p.receiver)
      const original = receiver.render
      const restore = test.impulses(p, 2, [80, 2047, frames - 80])
      receiver.render = () => clicks
      p.receive('Wf33', 1)
      p.routeAudio(1, source)
      p.routeAudio(2, other)
      const insert = (bus, id) => {
        const uid = kit.addStripDevice(p, bus, 'constellation:' + id)
        return kit.stripDevices(p, bus).find(row => row.uid === uid)
      }
      const files = async mixed => {
        const stems = []
        await kit.renderStrips(p, [source, other], frames / rate, { mixed }, (_, buffer) => stems.push(buffer))
        return stems
      }
      const render = async () => [
        await kit.renderSong(p, frames / rate),
        await kit.renderSong(p, frames / rate, { bus: source, stage: 'post' }),
        ...await files(false), ...await files(true),
      ]
      try {
        const baseline = await render()
        insert(source, 'icesieve').settings.write({ amount: 0, trim: 0, drive: 0, size: 4 })
        insert('TapeB', 'bentreed').setBypassed(true)
        insert('Master', 'prismist').settings.write({ pre: 0, depth: 0, feedback: 0 })
        return (await render()).map((buffer, i) => {
          let residual = 0
          for (const ear of [0, 1]) {
            const ref = baseline[i].getChannelData(ear)
            buffer.getChannelData(ear).forEach((x, j) => { residual = Math.max(residual, Math.abs(x - ref[j])) })
          }
          return [buffer.length, buffer.getChannelData(0).findIndex(x => Math.abs(x) > .0001), residual]
        })
      } finally {
        receiver.render = original
        restore()
        p.close()
      }
    })
    assert.equal(measured.length, 6)
    for (const [frames, first, residual] of measured) {
      assert.equal(frames, 12000)
      assert.equal(first, 80)
      assert.ok(residual < 1e-5, JSON.stringify(measured))
    }
  })

  await check('render as loop', async () => {
    // A loop must equal the same bar played once, with all that rings after it added to its start.
    const loop = await page.evaluate(async () => {
      const { song, left, peak, apart, rate, seeded } = test
      // Two slow steps make the bar. The longest pattern holds it once, then eleven seconds of rest.
      const p = song(30, 2), once = song(30, 24)
      for (const s of [p, once]) {
        s.sequence.setStep(1, 5, { velocity: 0 })
        s.sequence.setStep(1, 2, { note: 52, velocity: 90, gate: 60 })
        s.tune({ audioMixWf33TapeB: 0 })
        const uid = kit.addStripDevice(s, 'Master', 'constellation:icesieve')
        kit.stripDevices(s, 'Master').find(d => d.uid === uid).settings.write({ amount: 0, trim: 0, drive: 0 })
      }
      const span = p.sequence.seconds, frames = span * rate
      const plain = left(await seeded(() => kit.renderSong(p, span)))
      let faded = 0
      const file = left(await seeded(() => kit.renderSong(p, span, undefined, { wrap: true, faded: () => faded++ })))
      const folded = new Float32Array(frames)
      for (const [i, x] of left(await seeded(() => kit.renderSong(once, span * 8, undefined, {}))).entries()) folded[i % frames] += x
      const steps = file.map((x, i) => Math.abs(x - file[(i || file.length) - 1]))
      // Twice round without a gap is two bars of the loop.
      return {
        faded, peak: peak(file), step: steps[0], usual: peak(steps.slice(1)),
        ringing: peak(file.slice(0, 40)), before: peak(plain.slice(0, 40)),
        error: apart(file, folded), alone: apart(plain, folded),
      }
    })
    console.log('  loop', JSON.stringify(loop))
    assert.equal(loop.faded, 0)
    assert.ok(loop.peak > 0.02 && loop.ringing > 0.0005, 'the reverb rings into the start')
    assert.ok(loop.before < loop.ringing / 20, 'a plain file starts silent')
    assert.ok(loop.step <= loop.usual, 'no step where the end meets the start')
    assert.ok(loop.error < 1e-4 && loop.alone > loop.error * 50, 'the whole tail is in the loop, once')
  })

  await check('individual tracks add up', async () => {
    const tracks = await page.evaluate(async () => {
      const { song, strips, bells, left, apart, peak, seeded } = test
      const p = strips(song(120, 8)), span = p.sequence.seconds * 1.5
      const buses = ['Wf33', 'Grains', 'Bells', 'Drone']
      p.tune({ audioMixWf33Dry: -3, audioMixGrainsPan: 40 })
      const sum = async mixed => {
        const files = {}
        await seeded(() => kit.renderStrips(p, buses, span, { mixed }, (bus, buffer) => { files[bus] = left(buffer) }))
        const total = new Float32Array(files.Wf33.length)
        for (const file of Object.values(files)) file.forEach((x, i) => { total[i] += x })
        return { files, total, peaks: buses.map(bus => peak(files[bus])) }
      }
      const direct = await sum(false)
      const single = left(await kit.renderSong(p, span, { bus: 'Bells', stage: 'mixer' }))
      // All strips into one group is the mix before the returns and Main.
      p.replaceSubmix({ Wf33: 'Drone', Grains: 'Drone', Bells: 'Drone' })
      const before = left(await kit.renderSong(p, span, { bus: 'Drone', stage: 'pre' }, {}))
      p.replaceSubmix({})
      // Through a reverb and Main, each strip is heard without the others.
      p.tune({ audioMixWf33TapeB: -3, audioMixBellsTapeB: -6, audioLevel: 10 })
      const mixed = await sum(true)
      // The main effects are no plain sum. A song with nothing but that synth is the exact match.
      const alone = new kit.MusicProject()
      alone.sequence.clock(120, 8)
      bells(alone)
      alone.tune({ audioMixBellsTapeB: -6, audioLevel: 10 })
      const main = left(await seeded(() => kit.renderSong(alone, span, undefined, {})))
      return {
        peaks: direct.peaks, before: peak(before), error: apart(direct.total, before), single: peak(single),
        main: peak(main), mixedError: apart(mixed.files.Bells, main), mixedPeaks: mixed.peaks,
      }
    })
    console.log('  tracks', JSON.stringify(tracks))
    assert.ok(tracks.peaks.slice(0, 3).every(x => x > 0.01) && tracks.peaks[3] === 0)
    assert.ok(tracks.error < 1e-5, 'tracks add up to the mix before the returns')
    assert.ok(tracks.mixedPeaks.slice(0, 3).every(x => x > 0.001))
    assert.ok(tracks.main > 0.01 && tracks.mixedError < 1e-4, 'a track through the returns sounds as it does alone')
  })

  await check('pages turn over a longer length', async () => {
    const pages = await page.evaluate(async () => {
      const { song, roadbook, left, apart, rate, peak } = test
      const bars = async auto => {
        const p = song(120, 8)
        roadbook(p, auto)
        const file = left(await kit.renderSong(p, 4, { bus: 'Wf33', stage: 'mixer' }, {}))
        const bar = n => file.slice(n * rate, (n + 0.9) * rate)
        return [peak(file), ...[0, 1, 2, 3].flatMap(a => [0, 1, 2, 3].filter(b => b > a).map(b => apart(bar(a), bar(b))))]
      }
      return { turning: await bars(1), still: await bars(0) }
    })
    console.log('  pages', JSON.stringify(pages))
    assert.ok(pages.turning.every(x => x > 0.01), 'every bar plays another page')
    assert.ok(pages.still[0] > 0.01 && pages.still.slice(1).every(x => x < 0.001), 'one page repeats')
  })

  await check('edits stay out, and a cancelled render ends early', async () => {
    // Everything is copied before the first wait, including the instrument chain.
    const edits = await page.evaluate(async () => {
      const { song, strips, apart, peak, seeded } = test
      const p = strips(song(120, 24)), choices = { bits: 32, normalize: false, loop: false }
      const pcm = async result => new Float32Array(await result.blob.slice(58).arrayBuffer())
      const before = await pcm(await seeded(() => kit.exportAudio(p, choices, 1)))
      let steps = 0
      const pending = seeded(() => kit.exportAudio(p, choices, 1, { progress: () => {
        if (steps++) return
        p.sequence.clock(90)
        p.sequence.setStep(1, 1, { note: 70 })
        p.sequence.editChain(2, { remove: 'onewave' })
        p.tune({ audioLevel: 5, audioMixWf33Mute: 1 })
      } }))
      p.sequence.setStep(1, 5, { note: 40 })
      const after = await pcm(await pending)
      const changed = await pcm(await kit.exportAudio(p, choices, 1))
      // Repeat the one-bar pattern. Preparing one pass should leave most
      // of the eight-bar render outstanding when we cancel it.
      const abort = new AbortController()
      let last = 0
      const began = performance.now()
      const reason = await kit.exportAudio(p, choices, 8, {
        signal: abort.signal, progress: done => { last = done; if (done > 0.002) abort.abort() },
      }).then(() => 'finished', error => error.name)
      return { peak: peak(before), same: apart(before, after), changed: apart(before, changed), steps, reason, last, waited: performance.now() - began }
    })
    console.log('  edits', JSON.stringify(edits))
    // Two renders of one song can differ in the last bit of a float, about -138 dB.
    assert.ok(edits.peak > 0.01 && edits.same < 1e-6 && edits.changed > 0.01 && edits.steps > 5)
    assert.ok(edits.reason === 'AbortError' && edits.last < 0.5)
  })

  await check('Four punches one track, restores the take and exports the tape', async () => {
    // A separate desk keeps this runnable alone and leaves the song export tests untouched.
    const desk = await open({ viewport: { width: 1440, height: 1050 } })
    try {
      await desk.locator('music-opening').waitFor({ state: 'hidden' })
      const second = await desk.evaluate(async () => {
        const { project: p, desktop } = window.waterfallMusic
        await desktop.close('midi')
        p.sequence.clock(120, 16)
        p.sequence.setBars(1)
        const buses = []
        for (let lane = 1; lane <= 4; lane++) {
          const bus = p.addAudioTrack()
          const channel = p.addMidiTrack()
          p.sequence.editChain(channel, { add: 'rainweir' })
          p.routeAudio(channel, bus)
          kit.routeFour(p, bus, lane)
          buses.push(bus)
        }
        await desktop.open('four')
        return buses[1]
      })
      const deck = desk.locator('music-four')
      const edits = deck.locator('#edits')
      const recorded = deck.locator('#captureState')
      await deck.locator('#tapeName').fill('Night Ferry')
      await deck.locator('#capture').click()
      await recorded.filter({ hasText: 'Recorded' }).waitFor()
      const before = await deck.evaluateHandle(host => host.tape.data.map(lane => lane.slice()))
      assert.deepEqual(await before.evaluate(take => take.map(lane => lane.some(x => Math.abs(x) > 1e-5))), [true, true, true, true])

      await edits.locator('#select').click()
      await deck.locator('#jog0').press('Shift+ArrowRight')
      for (const [edge, value] of [['IN', '0.08'], ['OUT', '0.7']]) {
        const input = edits.getByLabel(edge + ' in seconds')
        await input.fill(value)
        await input.press('Enter')
      }
      assert.deepEqual(await deck.evaluate(host => [host.mark.lane, host.mark.start, host.mark.end]), [0, 3840, 33600])
      // Rain Weir replaces step notes. Sum a second real strip into T1 to change its audio.
      await desk.evaluate(bus => kit.routeFour(window.waterfallMusic.project, bus, 1), second)
      await edits.locator('#punch').click()
      await recorded.filter({ hasText: 'Punched · T1' }).waitFor()
      const differences = () => deck.evaluate((host, original) => host.tape.data.map((lane, i) => {
        let inside = 0, outside = 0
        for (let n = 0; n < lane.length; n++) {
          if (Object.is(lane[n], original[i][n])) continue
          if (n >= 3840 && n < 33600) inside++
          else outside++
        }
        return { inside, outside, length: lane.length }
      }), before)
      const unchanged = { inside: 0, outside: 0, length: 96000 }
      const punched = await differences()
      assert.ok(punched[0].inside > 0, 'the routed second strip must change the selected sound')
      assert.deepEqual(punched, [{ ...unchanged, inside: punched[0].inside }, unchanged, unchanged, unchanged])
      await edits.locator('#undo').click()
      assert.deepEqual(await differences(), Array(4).fill(unchanged))
      await before.dispose()

      await deck.locator('#save').click()
      const options = desk.locator('music-export')
      await options.getByText('Four · Night Ferry.wav', { exact: true }).waitFor()
      await options.locator('summary').click()
      const format = name => options.getByRole('combobox', { name, exact: true })
      assert.equal(await picked(format('Dither')), 'Auto')
      await pickOption(format('Bit depth'), '32 bit float')
      assert.ok(await format('Dither').isDisabled())
      await pickOption(format('Bit depth'), '16 bit')
      assert.equal(await picked(format('Dither')), 'Auto')
      const downloadTape = () => saved(() => options.getByRole('button', { name: 'Export', exact: true }).click(), desk)
      const { name, data } = await downloadTape()
      assert.equal(name, 'Night Ferry.wav')
      assert.equal(data.toString('ascii', 0, 4), 'RIFF')
      assert.deepEqual([data.readUInt16LE(22), data.readUInt32LE(24), data.readUInt16LE(34)], [2, 48000, 16])
      assert.ok(data.length >= 44 + 96000 * 4)
      await pickOption(format('Dither'), 'Off')
      const { data: clean } = await downloadTape()
      assert.equal(clean.length, data.length)
      // TPDF changes the final quantization, never the timing or mix level.
      let peak = 0, delta = 0
      for (let i = 44; i < clean.length; i += 2) {
        const x = clean.readInt16LE(i)
        peak = Math.max(peak, Math.abs(x))
        delta = Math.max(delta, Math.abs(x - data.readInt16LE(i)))
      }
      assert.ok(peak > 1, 'a blank export must not pass because of dither')
      assert.equal(delta, 1, 'Auto changes PCM by at most one quantization step and affects at least one sample')
    } finally {
      await desk.context().close()
    }
  })

  await check('Enter saves the default bar count', async () => {
    // The window itself, from the bottom bar.
    await page.evaluate(() => {
      const { project: p } = window.waterfallMusic
      p.sequence.clock(120, 16)
      const [a, b, c] = [p.addAudioTrack(), p.addAudioTrack(), p.addAudioTrack()]
      for (let n = 1; n <= 3; n++) if (!p.tracks.midi.includes(n)) p.addMidiTrack()
      p.receive('Wf33', 1)
      p.sequence.setStep(1, 1, { note: 45, velocity: 90 })
      p.routeAudio(1, a)
      p.sequence.editChain(2, { add: 'onewave' })
      p.sequence.setStep(2, 3, { note: 60, velocity: 100 })
      p.routeAudio(2, b)
      p.receive('Falls', 3)
      p.routeAudio(3, c)
      p.renameAudio(1, 'Bass / low')
      p.renameAudio(3, 'Empty')
    })
    await page.evaluate(() => localStorage.setItem('waterfallmusic.export.v1', JSON.stringify({ track: 'all', mixed: true })))
    await toolbar.focus()
    await page.keyboard.press('Enter')
    await panel.waitFor()
    // The shared key puts the label on the focused button and the text in its slot.
    await count.and(page.locator(':focus')).waitFor()
    if (shots) await page.screenshot({ path: join(shots, '1440-export.png') })
    // The toolbar focuses Bars even after another window was brought forward.
    await panel.locator('summary').click()
    await page.evaluate(() => window.waterfallMusic.desktop.open('midi'))
    await page.evaluate(() => window.waterfallMusic.desktop.open('export'))
    assert.equal(await count.count(), 1)
    await toolbar.click()
    await count.and(page.locator(':focus')).waitFor()
    assert.equal(await field('File').count(), 0)
    const main = await saved(() => page.keyboard.press('Enter'))
    assert.equal(main.name, 'waterfallmusic.wav')
    assert.equal(main.data.toString('ascii', 0, 4), 'RIFF')
    const encoded = await page.evaluate(async () => {
      const { blob } = await window.waterfallMusic.encode()
      return [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))]
    })
    const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', main.data))]
    assert.deepEqual(digest, encoded, 'Enter saves the same file as before')
    await status.getByText('Exported waterfallmusic.wav.').waitFor()
    assert.ok(await focused(count), 'the keyboard returns to Bars')
  })

  await check('the entered bar count overrides stale strip and range selections', async () => {
    assert.equal(await field('Track').count(), 0)
    if (!(await panel.locator('details').evaluate(el => el.open))) await panel.locator('summary').click()
    assert.equal(await field('File').count(), 0)
    assert.equal(await panel.getByLabel('Start bar').count(), 0)
    for (const bad of ['', '0', '1.5', '301']) {
      await count.fill(bad)
      assert.ok(await start.isDisabled())
    }
    await count.fill('2')
    await pickOption(field('Bit depth'), '24 bit')
    await panel.getByLabel('Normalize').check()
    assert.match(await panel.getByLabel('Length in seconds').innerText(), /4\.00 s/)
    const { name, data } = await saved(() => start.click())
    assert.equal(name, 'waterfallmusic.wav')
    assert.deepEqual([data.readUInt16LE(20), data.readUInt16LE(34), data.length], [1, 24, 44 + 4 * 48000 * 6])
    let top = 0
    for (let i = 44; i < data.length; i += 3) top = Math.max(top, Math.abs(data.readIntLE(i, 3)))
    assert.ok(top >= 8388607, 'the mix is normalized')
    const format = await page.evaluate(() => JSON.parse(localStorage.getItem('waterfallmusic.export.v1')))
    assert.equal('track' in format || 'mixed' in format, false)
  })

  await check('cancel saves nothing, and choices are remembered', async () => {
    // Cancel, and closing the window, save nothing. Moving to another window does not cancel.
    page.on('download', () => { downloads++ })
    await page.evaluate(() => {
      const { sequence } = window.waterfallMusic
      sequence.clock(40, 24)
      sequence.setStep(1, 1, { bar: 16 })
    })
    await count.fill('16')
    await start.click()
    await cancel.waitFor()
    await page.waitForFunction(() => {
      const find = root => root.querySelector('music-export') ??
        [...root.querySelectorAll('*')].map(node => node.shadowRoot && find(node.shadowRoot)).find(Boolean)
      return find(document).shadowRoot.querySelector('progress')?.value > 0.005
    })
    assert.ok(await focused(cancel))
    if (shots) await page.screenshot({ path: join(shots, '1440-progress.png') })
    await page.evaluate(() => window.waterfallMusic.desktop.open('midi'))
    assert.equal(await cancel.count(), 1, 'another window in front leaves the export running')
    await page.evaluate(() => window.waterfallMusic.desktop.open('export'))
    await cancel.click()
    await status.getByText('Cancelled. No file was saved.').waitFor()
    assert.equal(await cancel.count(), 0)
    assert.ok(await start.isEnabled())
    await start.click()
    await cancel.waitFor()
    await page.evaluate(() => window.waterfallMusic.desktop.close('export'))
    await panel.waitFor({ state: 'detached' })

    // Choices stay in this browser. The span starts from the song again.
    await toolbar.click()
    await panel.waitFor()
    assert.equal(await field('Track').count(), 0)
    if (!(await panel.locator('details').evaluate(el => el.open))) await panel.locator('summary').click()
    assert.equal(await picked(field('Bit depth')), '24 bit')
    assert.ok(await panel.getByLabel('Normalize').isChecked())
    await page.evaluate(() => {
      const { sequence } = window.waterfallMusic
      sequence.setStep(1, 1, { bar: 1 })
      sequence.clock(120, 16)
    })
    assert.ok(!(await page.evaluate(() => window.waterfallMusic.documents.save())).includes('normalize'))
    await page.waitForTimeout(500)
    assert.equal(downloads, 0)
  })

  await check('clipping advice', async () => {
    // Check the warning against the actual peak of the 32 bit float export.
    await count.fill('1')
    await panel.getByLabel('Normalize').uncheck()
    await page.evaluate(() => {
      const { project: p } = window.waterfallMusic
      const [bus] = p.tracks.audio
      p.tune({ ['audioMix' + bus + 'Dry']: 6 })
      // Stack several voices on this track and measure the mix after Main.
      p.sequence.setChannel(2, { volume: 127 })
      for (const id of ['glassfin', 'spectraveil']) p.sequence.editChain(2, { add: id })
      p.sequence.setStep(2, 1, { note: 45, velocity: 127 })
      p.routeAudio(2, bus)
    })
    const hot = await saved(() => start.click())
    assert.equal(hot.name, 'waterfallmusic.wav')
    const said = await status.innerText()
    await pickOption(field('Bit depth'), '32 bit float')
    const whole = await saved(() => start.click())
    assert.equal(whole.data.readUInt16LE(20), 3)
    let top = 0
    for (let i = 58; i < whole.data.length; i += 4) top = Math.max(top, Math.abs(whole.data.readFloatLE(i)))
    console.log('  hot', top.toFixed(3), said)
    assert.ok(top > 0, 'the mix includes the hot input')
    assert.equal(said.includes('It clips.'), top > 1, 'warn only when the final mix clips')
    assert.doesNotMatch(await status.innerText(), /It clips/)
    await writeFile(join(folder, 'hot.txt'), said)
  })

  await check('phone widths, touch targets and forced colours', async () => {
    await page.context().close()

    for (const [width, height, forced] of [[360, 780, false], [320, 700, false], [360, 780, true]]) {
      const phone = await open({
        viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
        ...(forced && { forcedColors: 'active' }),
      })
      await phone.evaluate(() => {
        const { project: p } = window.waterfallMusic
        p.renameAudio(1, 'A long name for one strip')
        p.addAudioTrack()
        return window.waterfallMusic.desktop.open('export')
      })
      const view = phone.locator('music-export')
      await view.waitFor()
      await phone.waitForTimeout(400)
      if (shots) await phone.screenshot({ path: join(shots, width + (forced ? '-forced' : '') + '-export.png') })
      const layout = await view.evaluate(host => {
        const box = host.getBoundingClientRect()
        const controls = [...host.shadowRoot.querySelectorAll('summary,button,music-key,music-dropdown,input[type=number],.checks label')].filter(el => el.getClientRects().length)
        return {
          overflow: host.scrollWidth - host.clientWidth,
          outside: controls.filter(node => {
            const r = node.getBoundingClientRect()
            return r.left < box.left || r.right > box.right + 0.5 || box.right > innerWidth + 0.5
          }).length,
          smallest: Math.min(...controls.map(node => node.getBoundingClientRect().height)),
        }
      })
      assert.ok(layout.overflow <= 0 && !layout.outside && layout.smallest >= 32, width + ' ' + JSON.stringify(layout))
      await phone.context().close()
    }
  })

  await check('no page errors', () => assert.deepEqual(errors, []))
  assert.deepEqual(failed, [])
} finally {
  await browser.close()
  server.close()
  await rm(folder, { recursive: true, force: true })
}
