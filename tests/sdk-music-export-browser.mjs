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
import { litStyles } from '../build/styles.mjs'
import { launchChrome } from './launch-chrome.mjs'

const shots = process.argv[2]
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
      import * as transport from '@waterfallmusic/sdk/transport'
      import { routeFour, fourRoutes, startFour } from '@waterfallmusic/sdk/four-routing'
      import { exportAudio } from '@waterfallmusic/sdk/export-window'
      import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
      import { MusicProject } from '@waterfallmusic/sdk/project'
      import { musicOutput } from '@waterfallmusic/sdk/output'
      import { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
      import { devices, fresh } from '@waterfallmusic/sdk/constellation/bank'
      import { addDevice, addStripDevice, stripDevices } from '@waterfallmusic/sdk/track-devices'
      import './waterfallmusic/main'
      window.kit = { ...transport, routeFour, fourRoutes, startFour, deviceBank, devices, addDevice, addStripDevice, stripDevices, exportAudio, MusicProject, musicOutput, fresh, page: generatorDefaults(generators.roadbook) }
    `,
  },
  alias: deskAlias,
  plugins: [litStyles],
  loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.svg': 'text' },
  bundle: true, write: false, format: 'iife', target: 'es2022', outdir: 'unwritten',
})
const script = outputFiles.find(file => file.path.endsWith('.js')).contents
const html = (await mixerPage('waterfallmusic', 'data:,')).replace(/<script[^>]*src="[^"]+"[^>]*>/, '<script defer src="main.js">')
const server = createServer(async (request, response) => {
  const path = request.url.split('?')[0]
  // The site shares its recordings with the page.
  if (/^\/audio\/[a-z]+\/[\w-]+\.mp3$/.test(path)) {
    const recording = await readFile(resolve('public' + path)).catch(() => {})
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
    const { random } = Math, { createElement } = document
    let x = 1
    // Each pass opens its context in a new frame.
    document.createElement = (...given) => {
      if (given[0] === 'iframe') x = 1
      return createElement.apply(document, given)
    }
    Math.random = () => {
      x = (x * 16807) % 2147483647
      return x / 2147483647
    }
    try {
      return await render()
    } finally {
      Math.random = random
      delete document.createElement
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

  await check('many exports in one visit give back the memories of their effects', async () => {
    // A refused memory must not spoil the page of the other checks.
    const fresh = await open({ viewport: { width: 1440, height: 960 } })
    const result = await fresh.evaluate(async () => {
      const p = test.song()
      // Each holds at least one WebAssembly memory of its own. A tab has room
      // for about 125, so 24 exports of six would fail without a release.
      const strips = ['Wf33', 'Master', ...Array.from({ length: 4 }, () => p.addAudioTrack())]
      for (const strip of strips) kit.addStripDevice(p, strip, 'strip:MISTBANK')
      const peaks = []
      try {
        for (let n = 0; n < 24; n++)
          peaks.push(test.peak(test.left(await kit.renderSong(p, .1))))
      } finally {
        p.close()
      }
      return { peaks, frames: document.querySelectorAll('iframe').length }
    }).finally(() => fresh.context().close())
    assert.equal(result.peaks.length, 24)
    assert.ok(result.peaks.every(peak => peak > .001), 'every file has its sound')
    assert.equal(result.frames, 0)
  })

  await check('a buffer made in a removed frame still plays', async () => {
    // Spirit and the reverbs keep what they once made, also when an export made it.
    const heard = await page.evaluate(async () => {
      const frame = document.createElement('iframe')
      document.body.append(frame)
      const buffer = new frame.contentWindow.OfflineAudioContext(1, 128, 48000).createBuffer(1, 128, 48000)
      buffer.getChannelData(0)[0] = .5
      frame.remove()
      const ctx = new OfflineAudioContext(2, 256, 48000), ears = ctx.createChannelMerger(2)
      const source = ctx.createBufferSource(), room = ctx.createConvolver()
      room.normalize = false
      source.buffer = room.buffer = buffer
      source.connect(ears, 0, 0)
      source.connect(room).connect(ears, 0, 1)
      ears.connect(ctx.destination)
      source.start()
      const sound = await ctx.startRendering()
      return [0, 1].map(ear => test.peak(sound.getChannelData(ear)))
    })
    assert.ok(Math.abs(heard[0] - .5) < 1e-6 && Math.abs(heard[1] - .25) < 1e-4, String(heard))
  })

  await check('the twenty-one real bypass paths null against a shifted stereo impulse', async () => {
    const measured = await page.evaluate(async () => {
      const { rate } = test
      const effects = Object.values(kit.devices).filter(d => d.kind === 'effect')
      const rows = []
      // Batches of ten fit Web Audio's 32-channel context limit. Give each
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
    assert.equal(measured.length, 21)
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

  await check('Four takes every input permutation on a single live audio clock', async () => {
    const results = await page.evaluate(async () => {
      const { routeFour, startFour, fourRoutes } = kit
      const list = ['a','b','c','d']
      const values = [.125,.25,.375,.5]
      const permute = arr => !arr.length ? [[]] :
        arr.flatMap(x => permute(arr.filter(y => x !== y)).map(next => [x, ...next]))
      const cases = permute(list)
      const report = []
      for (const rate of [48000, 44100, 96000]) {
        const ctx = new AudioContext({ sampleRate: rate })
        try {
          await ctx.resume()
          // Independent constant inputs make a swap, a sum or a bleed visible
          // in every frame. The input merger, worklet and sample conversion are real.
          let open = 0
          const outlet = levels => {
            const node = ctx.createChannelMerger(levels.length)
            const signals = levels.map((level,i) => {
              const s = ctx.createConstantSource()
              s.offset.value = level
              s.connect(node,0,i)
              s.start()
              return s
            })
            open++
            return {node, close() {
              for (const s of signals) { s.stop(); s.disconnect() }
              node.disconnect()
              open--
            }}
          }
          const project = Object.assign(new EventTarget(), {tracks: {audio:list},trackId:b=>b,
            audio: {context:ctx, tap:bus=>outlet([values[list.indexOf(bus)]]), masterTap:()=>outlet([-.25,.75])}})
          const reset = () => {for (const bus of [...list,'Master']) routeFour(project,bus,0)}
          let count = 0
          const verify = async (routes, expected) => {
            const recording = await startFour(project, routes, .08, new AbortController().signal, ()=>{})
            const tracks = await recording.done
            if (open || tracks.length !== 4) throw Error('Four did not release its input taps')
            for (const [i, lane] of tracks.entries()) {
              if (lane.length !== 3840) throw Error('Mismatched take length ' + lane.length)
              // Omit the filter edges of the native 44.1 to 48 kHz conversion.
              for (let n=1024; n<lane.length-256; n++) {
                if (!(Math.abs(lane[n]-expected[i]) < .001))
                  throw Error(JSON.stringify({rate,case:count,routes:[...routes],i,n,expected,actual:lane[n]}))
              }
            }
            count++
          }
          for (const order of cases) {
            reset()
            order.forEach((bus,i)=>{ routeFour(project,bus,i+1) })
            await verify(fourRoutes(project),order.map(bus=>values[list.indexOf(bus)]))
          }
          for (let mask=1;mask<16;mask++) {
            const inputs = new Map([...fourRoutes(project)].reverse().filter(([, lane])=>mask & (1 << (lane-1))))
            const expected = [0,0,0,0]
            for (const [bus,lane] of inputs) expected[lane-1]=values[list.indexOf(bus)]
            await verify(inputs, expected)
          }
          reset()
          routeFour(project,'d',3)
          routeFour(project,'a',4)
          routeFour(project,'Master',1)
          for (const order of permute([...fourRoutes(project)])) {
            await verify(new Map(order),[-.25,.75,.5,.125])
          }
          // At 44.1 kHz, rounding to the closest device frame and back loses
          // one tape frame for this duration. The last frame belongs to the cut.
          const cut = await startFour(project, fourRoutes(project), 3871 / 48000, new AbortController().signal, () => {})
          if (!(await cut.done).every(track => track.length === 3871)) throw Error('Short punch at ' + rate)
          const next = await startFour(project, fourRoutes(project), 10, new AbortController().signal, () => {})
          await new Promise(resolve=>setTimeout(resolve,85))
          await ctx.close()
          const partial = await next.done
          if (open || !partial[0].length || partial.some(l=>l.length!==partial[0].length)) throw Error('Device loss dropped a take')
          report.push({rate,count})
        } finally {
          if (ctx.state!=='closed') await ctx.close()
        }
      }
      return report
    })
    assert.deepEqual(results, [{rate:48000,count:45},{rate:44100,count:45},{rate:96000,count:45}])
  })

  async function prepareFour(desk) {
    await desk.locator('music-opening').waitFor({ state: 'hidden' })
    return desk.evaluate(async () => {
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
        p.sequence.setStep(channel, lane, { note: 52 + lane, velocity: 105, gate: 22 })
        kit.routeFour(p, bus, lane)
        buses.push(bus)
      }
      await desktop.open('four')
      return buses[0]
    })
  }

  async function controllerTake(stopped) {
    const initialErrors = errors.length
    const desk = await open({ viewport: { width: 1440, height: shots ? 1510 : 1050 } })
    try {
      await desk.locator('music-opening').waitFor({ state: 'hidden' })
      const bus = await desk.evaluate(async () => {
        const { project, desktop, controls } = window.waterfallMusic
        await desktop.close('midi')
        project.addMidiTrack() // Leave MIDI 1 empty to catch a hard-coded destination.
        const bus = project.addAudioTrack()
        const channel = project.addMidiTrack()
        // Use a note-driven instrument so an empty score stays silent between strikes.
        project.sequence.editChain(channel, { add: 'glassfin' })
        project.routeAudio(channel, bus)
        if (!kit.routeFour(project, 'Master', 1)) throw Error('Main 1/2 unavailable')
        if (controls.keys.channel() !== channel) throw Error('Selected MIDI track unavailable')
        controls.mapKeys()
        controls.devices.editBindings([{ action: 'set', source: 'midi:1:1:note61', target: 'note:60' }])
        const pad = {
          index: 0, id: 'Virtual Xbox', connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
          buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
        }
        Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] })
        await desktop.open('four')
        return bus
      })
      const deck = desk.locator('music-four')
      const state = text => deck.locator('#captureState').filter({ hasText: text }).waitFor()
      await desk.waitForFunction(() => window.waterfallMusic.controls.devices.ports.connected.has(0))
      await deck.locator('#arm0').click()
      const saved = () => desk.evaluate(() => window.waterfallMusic.documents.save())
      if (stopped) {
        // Start cold, with no previous note or Play gesture.
        const before = await saved()
        if (shots) await desk.screenshot({ path: join(shots, 'four-armed.png') })
        await deck.locator('#recordLive').click()
        await state(/Recording · (?:0\.[4-9]|[1-9]).*Live input/)
        if (shots) {
          // Play at the tape head, before opening other windows for the walkthrough.
          await desk.keyboard.down('w')
          await desk.waitForFunction(() => window.waterfallMusic.controls.keys.held.size === 1)
          await desk.evaluate(() => window.waterfallMusic.desktop.open('mixer'))
          assert.ok(await desk.locator('sound-mixer').evaluate(mixer => !mixer.paused && !!mixer.reader))
          await desk.waitForFunction(at => window.waterfallMusic.project.audio.context.currentTime >= at,
            await desk.evaluate(() => window.waterfallMusic.project.audio.context.currentTime + .22))
          await desk.screenshot({ path: join(shots, 'main-meter.png') })
          await desk.keyboard.up('w')
          await desk.evaluate(() => window.waterfallMusic.desktop.close('mixer'))
        }
        await desk.evaluate(() => window.waterfallMusic.desktop.open('bindings'))
        const keys = desk.locator('music-piano-keys')
        const target = keys.getByLabel('Play into', { exact: true })
        assert.match(await picked(target), /Selected track.*MIDI 2.*Glassfin/i)
        if (shots) {
          await target.click()
          await desk.screenshot({ path: join(shots, 'play-into.png') })
          await desk.keyboard.press('Escape')
        }
        const pad = keys.locator('.pads button').first()
        await pad.scrollIntoViewIfNeeded()
        const bounds = await pad.boundingBox()
        await desk.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
        const start = await desk.evaluate(() => window.waterfallMusic.project.audio.context.currentTime)
        const attack = await deck.locator('#captureState').textContent()
        const from = Number(attack.match(/([0-9.]+) s/)[1])
        await desk.mouse.down()
        await desk.waitForFunction(() => window.waterfallMusic.controls.keys.held.size > 0)
        if (shots) await desk.screenshot({ path: join(shots, 'playing-glassfin.png') })
        await desk.waitForFunction(time => window.waterfallMusic.project.audio.context.currentTime >= time, start + 2.55)
        await desk.mouse.up()
        await desk.evaluate(() => window.waterfallMusic.desktop.close('bindings'))
        await deck.locator('#stop').click()
        await state('Recorded')
        if (shots) await desk.screenshot({ path: join(shots, 'four-live-stereo.png') })
        const peaks = await deck.evaluate((host, from) => host.tape.data.map(lane =>
          lane.subarray(48000 * from).reduce((peak, x) => Math.max(peak, Math.abs(x)), 0)), from)
        assert.ok(peaks[0] > 1e-4 && peaks[1] > 1e-4, 'stopped mixer ' + JSON.stringify(peaks))
        assert.deepEqual(peaks.slice(2), [0, 0])
        assert.ok(await deck.evaluate((host, from) => host.tape.data[0]
          .subarray(Math.floor((from + 2.25) * 48000)).some(sample => Math.abs(sample) > 1e-4), from),
        'the held note must last beyond the first render')
        assert.equal(await desk.evaluate(() => window.waterfallMusic.transport.playing), false)
        assert.ok((await saved()) === before, 'live input edited the song while stopped')
        assert.deepEqual(errors.slice(initialErrors), [])
        return
      }
      if (shots) {
        await desk.evaluate(() => window.waterfallMusic.desktop.open('mixer'))
        const route = desk.getByLabel('Main Tape To', { exact: true })
        await route.click()
        await desk.screenshot({ path: join(shots, 'main-tape-to.png') })
        await desk.keyboard.press('Escape')
        await desk.evaluate(() => window.waterfallMusic.desktop.close('mixer'))
      }
      await deck.locator('#capture').click()
      await state('Waiting for mixer Play')
      await desk.evaluate(() => window.waterfallMusic.transport.play())
      await state(/Recording · (?:0\.)?[1-9]/)
      // Bound each measurement by the same audio clock as the recorder,
      // so a slow animation frame cannot shift it into another strike.
      const time = () => desk.evaluate(() => {
        const { project, transport } = window.waterfallMusic
        return project.audio.context.currentTime - transport.playbackStart
      })
      const wait = async seconds => desk.waitForFunction(until => {
        const { project, transport } = window.waterfallMusic
        return project.audio.context.currentTime - transport.playbackStart >= until
      }, (await time()) + seconds)
      const strike = async (input, pan, mute = false) => {
        await desk.evaluate(({ bus, input, pan, mute }) => {
          const { project, controls } = window.waterfallMusic
          controls.keys.setTarget(input === 'preview' ? 'preview' : 'shared', 0)
          const strip = 'audioMix' + bus
          project.tune({ [strip + 'Pan']: pan, [strip + 'Mute']: Number(mute) })
        }, { bus, input, pan, mute })
        await wait(.35)
        const before = await saved()
        const button = async down => {
          if (input === 'keyboard') await desk.keyboard[down ? 'down' : 'up']('w')
          else if (input === 'MIDI') await desk.evaluate(pressed => {
            const { devices } = window.waterfallMusic.controls
            devices.midi.enqueue(1, [0x90, 61, pressed ? 110 : 0])
            devices.pollMidi()
          }, down)
          else await desk.evaluate(pressed => {
            navigator.getGamepads()[0].buttons[0] = { pressed, value: Number(pressed) }
          }, down)
          await desk.waitForFunction(count => window.waterfallMusic.controls.keys.held.size === count, Number(down))
        }
        const start = await time()
        await button(true)
        await wait(.75)
        const voice = await desk.evaluate(() => {
          const { keys } = window.waterfallMusic.controls
          const [{ pitch, port }] = keys.held.values()
          return { pitch, port: port ?? null, error: keys.status(port) }
        })
        assert.deepEqual(voice, { pitch: 60, port: input === 'keyboard' ? null : input === 'MIDI' ? 'midi:1' : 0, error: '' }, input)
        const end = await time()
        await button(false)
        assert.ok((await saved()) === before, input + ' edited the song')
        return [start, end]
      }
      const windows = [
        await strike('preview', -100),
        await strike('gamepad', -100),
        await strike('keyboard', 100),
        await strike('gamepad', 100, true),
        await strike('MIDI', 100),
      ]
      await deck.locator('#stop').click()
      await state('Recorded')
      if (shots) await desk.screenshot({ path: join(shots, 'four-pan.png') })
      await desk.evaluate(() => window.waterfallMusic.transport.stop())
      const peaks = await deck.evaluate((host, spans) => spans.map(([start, end]) => {
        return host.tape.data.map(lane => {
          const samples = lane.subarray(Math.round(start * 48000), Math.round(end * 48000))
          if (samples.length < 24000) throw Error('Incomplete controller take')
          return samples.reduce((peak, x) => Math.max(peak, Math.abs(x)), 0)
        })
      }), windows)
      const [preview, [left, spillRight], [spillLeft, right], muted] = peaks
      const detail = JSON.stringify(peaks)
      assert.ok(left > 1e-4 && left > spillRight * 2, 'gamepad left ' + detail)
      assert.ok(right > 1e-4 && right > spillLeft * 2, 'keyboard right ' + detail)
      assert.ok(Math.max(...preview, ...muted) < Math.min(left, right) / 100, 'preview or mute leaked ' + detail)
      assert.ok(peaks[4][1] > 1e-4 && peaks[4][0] < peaks[4][1] / 100, 'mapped MIDI right ' + detail)
      assert.ok(peaks.every(([, , third, fourth]) => third === 0 && fourth === 0), detail)
      assert.deepEqual(errors.slice(initialErrors), [])
    } finally {
      await desk.context().close()
    }
  }

  await check('Controller to Four records only live track notes through Main', () => controllerTake(false))
  await check('Controller to Four records the stopped mixer without Play', () => controllerTake(true))

  await check('Controller to Four records DRUMWELT pads on their mixer strip', async () => {
    const desk = await open({ viewport: { width: 1440, height: 1050 } })
    try {
      await desk.locator('music-opening').waitFor({ state: 'hidden' })
      await desk.evaluate(async () => {
        const { project, desktop } = window.waterfallMusic
        await desktop.close('midi')
        const channel = project.addMidiTrack()
        const uid = kit.addDevice(project, channel, 'chain:legowelt')
        const bus = project.destination(channel) ?? project.addAudioTrack()
        project.routeAudio(channel, bus)
        if (!kit.routeFour(project, bus, 3)) throw Error('Track 3 unavailable')
        kit.pad = { channel, uid }
        await desktop.open('four')
      })
      const deck = desk.locator('music-four')
      await deck.locator('#arm2').click()
      await deck.locator('#recordLive').click()
      await deck.locator('#captureState').filter({ hasText: /Live input/ }).waitFor()
      await desk.evaluate(() => window.waterfallMusic.windows.open(kit.pad.channel, kit.pad.uid))
      const drum = desk.locator('legowelt-drum')
      const hit = drum.locator('[data-pad="0"]').first()
      await hit.click({ delay: 160 })
      await hit.click({ delay: 160 })
      if (shots) await desk.screenshot({ path: join(shots, 'drumwelt-live.png') })
      await desk.evaluate(() => window.waterfallMusic.desktop.open('four'))
      await deck.locator('#stop').click()
      await deck.locator('#captureState').filter({ hasText: /Recorded|No signal/ }).waitFor()
      const peaks = await deck.evaluate(host => host.tape.data.map(lane =>
        lane.reduce((peak, x) => Math.max(peak, Math.abs(x)), 0)))
      assert.ok(peaks[2] > 1e-4, 'pad signal ' + JSON.stringify(peaks))
      assert.deepEqual([peaks[0], peaks[1], peaks[3]], [0, 0, 0])
    } finally {
      await desk.context().close()
    }
  })

  await check('Controller to Four keeps live notes distinct from a playing part', async () => {
    const desk = await open({ viewport: { width: 1440, height: 1050 } })
    try {
      await desk.locator('music-opening').waitFor({ state: 'hidden' })
      await desk.evaluate(async () => {
        const { project, controls, desktop } = window.waterfallMusic
        await desktop.close('midi')
        // Hard-pan the written part and controller to opposite sides.
        // Also capture each strip independently, before the Main copy.
        for (const [lane, pan] of [[3, -100], [4, 100]]) {
          const channel = project.addMidiTrack()
          kit.addDevice(project, channel, 'chain:glassfin')
          const bus = project.destination(channel)
          if (!bus || !kit.routeFour(project, bus, lane)) throw Error('Missing input ' + lane)
          project.tune({ ['audioMix' + bus + 'Pan']: pan })
          if (lane === 3) {
            for (const step of [1, 5, 9, 13])
              project.sequence.setStep(channel, step, { note: 48, velocity: 75, gate: 100 })
          } else controls.keys.setTarget(channel)
        }
        if (!kit.routeFour(project, 'Master', 1)) throw Error('Main unavailable')
        controls.mapKeys()
        await desktop.open('four')
      })
      const deck = desk.locator('music-four')
      for (const i of [0, 2, 3]) await deck.locator('#arm' + i).click()
      await deck.locator('#capture').click()
      await desk.evaluate(() => window.waterfallMusic.transport.play())
      const clock = () => desk.evaluate(() => {
        const { project, transport } = window.waterfallMusic
        return project.audio.context.currentTime - transport.playbackStart
      })
      const until = seconds => desk.waitForFunction(time => {
        const { project, transport } = window.waterfallMusic
        return project.audio.context.currentTime - transport.playbackStart >= time
      }, seconds)
      await until(1.2)
      const down = await clock()
      await desk.keyboard.down('w')
      await until(down + 1.25)
      const up = await clock()
      await desk.keyboard.up('w')
      await until(up + .35)
      await deck.locator('#stop').click()
      await deck.locator('#captureState').filter({ hasText: /Recorded/ }).waitFor()
      await desk.evaluate(() => window.waterfallMusic.transport.stop())
      const levels = await deck.evaluate((host, { down, up }) => {
        const peak = (a, b) => host.tape.data.map(lane =>
          lane.subarray(Math.round(a * 48000), Math.round(b * 48000))
            .reduce((highest, x) => Math.max(highest, Math.abs(x)), 0))
        return [peak(.1, down - .05), peak(down, up)]
      }, { down, up })
      const [before, during] = levels
      assert.ok(before[0] > 1e-4 && before[2] > 1e-4, JSON.stringify(levels))
      assert.ok(before[1] < 1e-6 && before[3] < 1e-6, JSON.stringify(levels))
      assert.ok(during.length === 4 && during.every(peak => peak > 1e-4), JSON.stringify(levels))
    } finally {
      await desk.context().close()
    }
  })

  async function coldInput(order) {
    const desk = await open({ viewport: { width: 1440, height: 1050 } })
    try {
      await prepareFour(desk)
      const deck = desk.locator('music-four')
      await deck.locator('#arm0').click()
      const result = await deck.evaluate(async (host, order) => {
        const { project, transport } = window.waterfallMusic
        const rolling = order === 'rolling'
        host.tape.data = Array.from({ length: 4 }, () => new Float32Array(rolling ? 192000 : 48000))
        host.load()
        if (!rolling) {
          host.tapeEdit('select')
          host.selectRange({ lane: 0, start: 0, end: 960 })
          host.motion.mode()
        }
        // One 20 ms pulse at the scheduled cue. Loading the input after
        // playback starts would lose the whole pulse on this cold device.
        const load = Worklet.prototype.addModule
        const tap = project.audio.tap
        const resume = project.audio.resume
        const wait = ms => new Promise(done => setTimeout(done, ms))
        let delayed = false, loadedAt = 0
        try {
          Worklet.prototype.addModule = async function(url, ...args) {
            if (String(url).startsWith('blob:') && (await (await fetch(url)).text()).includes('waterfall-four-input')) {
              delayed = true
              await wait(180)
              loadedAt = host.tape.head
            }
            return load.call(this, url, ...args)
          }
          project.audio.tap = (bus, stage) => {
            if (stage !== 'mixer' || !kit.fourRoutes(project).has(bus)) return tap.call(project.audio, bus, stage)
            const node = project.audio.context.createConstantSource()
            node.offset.value = .42
            if (rolling) node.start()
            else {
              node.start(transport.playbackStart)
              node.stop(transport.playbackStart + .02)
            }
            return { node, close: () => node.disconnect() }
          }
          if (rolling) {
            await transport.play()
            await host.play()
            for (let i = 0; i < 100 && host.tape.head < .08; i++) await wait(20)
            const pressed = host.tape.head
            const take = host.record('overdub')
            for (let i = 0; i < 100 && !host.recorder; i++) await wait(20)
            await wait(180)
            host.stopKey()
            await take
            const first = host.tape.data[0].findIndex(x => x > .01) / 48000
            return { pressed, loadedAt, first }
          }
          let punch, starting
          if (order === 'play') {
            // Play has resumed the device and checked for a recorder.
            // Press Punch during the next wait, before it chooses a cue.
            project.audio.resume = function(...args) {
              const ready = resume.apply(this, args)
              ready.then(() => queueMicrotask(() => {
                starting = transport.starting
                punch = host.record('punch')
              }))
              return ready
            }
          } else punch = host.record('punch')
          await transport.play()
          await Promise.race([punch, wait(3500)])
          const track = host.tape.data[0]
          return { delayed, starting, peak: Math.max(...track.subarray(0, 960)), outside: track.subarray(960).some(Boolean) }
        } finally {
          Worklet.prototype.addModule = load
          project.audio.tap = tap
          project.audio.resume = resume
          transport.stop()
        }
      }, order)
      if (order === 'rolling') {
        const { pressed, loadedAt, first } = result
        assert.ok(pressed > 0 && loadedAt > pressed + .06 && first >= loadedAt - 1 / 48000, JSON.stringify(result))
        return
      }
      if (order === 'play') assert.equal(result.starting, true)
      assert.ok(result.delayed && result.peak > .4 && !result.outside, JSON.stringify(result))
    } finally {
      await desk.context().close()
    }
  }

  await check('Four captures a short first-beat punch even on a cold recorder', () => coldInput('record'))
  await check('Four captures a cold punch requested while Play is starting', () => coldInput('play'))
  await check('Four overdubs at the rolling tape head after a cold input loads', () => coldInput('rolling'))

  await check('Four records stereo Main behind Tape-only listening and leaves 3 and 4 free', async () => {
    const desk = await open({ viewport: { width: 1440, height: 1050 } })
    try {
      await prepareFour(desk)
      const deck = desk.locator('music-four')
      const state = text => deck.locator('#captureState').filter({ hasText: text }).waitFor()
      await desk.evaluate(() => {
        const { project: p } = window.waterfallMusic
        const buses = [...kit.fourRoutes(p).keys()]
        for (const bus of buses.slice(0, 2)) kit.routeFour(p, bus, 0)
        if (!kit.routeFour(p, 'Master', 1)) throw Error('Could not patch the stereo pair')
        p.tune(Object.fromEntries(buses.map(bus => ['audioMix' + bus + 'Pan', -100])))
      })
      await deck.locator('[data-listen=tape]').click()
      await deck.locator('#arm1').click()
      await deck.locator('#arm3').click()
      assert.deepEqual(await deck.locator('.arm').evaluateAll(keys => keys.map(key => key.ariaPressed)),
        ['true', 'true', 'false', 'true'])
      await deck.locator('#capture').click()
      await desk.evaluate(() => window.waterfallMusic.transport.play())
      await state(/Recording · [1-9]/)
      await desk.evaluate(() => {
        const { project: p } = window.waterfallMusic
        p.tune(Object.fromEntries(p.tracks.audio.map(bus => ['audioMix' + bus + 'Pan', 100])))
      })
      await desk.waitForTimeout(1500)
      await deck.locator('#stop').click()
      await state('Recorded')
      await desk.evaluate(() => window.waterfallMusic.transport.stop())
      const result = await deck.evaluate(host => {
        const peak = segment => segment.reduce((a, x) => Math.max(a, Math.abs(x)), 0)
        const bounds = lane => [peak(lane.subarray(4800, 43200)), peak(lane.subarray(-43200))]
        return { levels: host.tape.data.map(bounds), pan: host.bank.slice(0, 2).map(strip => strip.pan) }
      })
      assert.deepEqual(result.pan, [-1, 1])
      const [[left, spillL], [spillR, right], unarmed, last] = result.levels
      assert.ok(left > 1e-4 && right > 1e-4 && left > spillR * 2 && right > spillL * 2, JSON.stringify(result))
      assert.deepEqual(unarmed, [0, 0])
      assert.ok(last.every(x => x > 1e-4))
    } finally {
      await desk.context().close()
    }
  })


  if (process.env.FOUR_STRESS === '1') {
    await check('Four fills a two-minute cassette while the monitor switches', async () => {
      const desk = await open({ viewport: { width: 1440, height: 1050 } })
      try {
        await prepareFour(desk)
        await desk.evaluate(() => {
          const p = window.waterfallMusic.project
          for (const bus of [...kit.fourRoutes(p).keys()].slice(0, 2)) kit.routeFour(p, bus, 0)
          if (!kit.routeFour(p, 'Master', 1)) throw Error('Could not patch the stereo pair')
        })
        const deck = desk.locator('music-four')
        const state = deck.locator('#captureState')
        for (const key of ['arm0', 'arm2', 'arm3', 'capture']) await deck.locator('#' + key).click()
        await desk.evaluate(() => window.waterfallMusic.transport.play())
        await state.filter({ hasText: /Recording · [1-9]/ }).waitFor()
        const intervals = []
        const at = () => desk.evaluate(() => {
          const { project, transport } = window.waterfallMusic
          return Math.round((project.audio.context.currentTime - transport.playbackStart) * 48000)
        })
        for (let i = 0; i < 24; i++) {
          assert.match(await state.innerText(), /Recording/)
          await deck.locator('[data-listen=' + ['tape', 'song', 'both'][i % 3] + ']').click()
          const from = await at()
          await desk.waitForTimeout(4000)
          intervals.push([from + 4800, (await at()) - 4800])
        }
        await state.filter({ hasText: /Recorded|failed|No signal|Cancelled/ }).waitFor({ timeout: 65000 })
        assert.match(await state.innerText(), /Recorded .*120[.]00 s/)
        await desk.evaluate(() => window.waterfallMusic.transport.stop())
        // Check inside each Listen position. A ten-second bin can span
        // all three positions and hide a muted recording in one of them.
        const tracks = await deck.evaluate((host, intervals) => host.tape.data.map(samples => {
          const peaks = intervals.concat([[samples.length - 192000, samples.length]]).map(([from, to]) => {
            let peak = 0
            for (const sample of samples.subarray(from, to)) peak = Math.max(peak, Math.abs(sample))
            return peak
          })
          return { frames: samples.length, peaks }
        }), intervals)
        assert.equal(tracks.length, 4)
        for (const { frames, peaks } of tracks) {
          assert.equal(frames, 5760000)
          assert.equal(peaks.length, 25)
          assert.ok(peaks.every(x => Number.isFinite(x) && x > 1e-6), JSON.stringify(peaks))
        }
      } finally {
        await desk.context().close()
      }
    })
  }

  await check('Four survives fader reversals, competing patches and an unplug in the middle of a take', async () => {
    const desk = await open({ viewport: { width: 1440, height: 1050 } })
    try {
      await prepareFour(desk)
      const deck = desk.locator('music-four')
      const state = text => deck.locator('#captureState').filter({ hasText: text }).waitFor()
      for (let i = 0; i < 4; i++) await deck.locator('#arm' + i).click()
      await deck.locator('#capture').click()
      await desk.evaluate(() => window.waterfallMusic.transport.play())
      await state(/Recording · [1-9]/)
      await desk.evaluate(() => window.waterfallMusic.desktop.open('mixer'))
      const levels = desk.locator('sound-mixer .generators mix-strip .level audio-fader input[type=range]')
      await levels.first().waitFor()
      assert.equal(await levels.count(), 4)
      // Drive an actual captured pointer across both bounds before the event storm.
      const slide = levels.first()
      const bounds = await slide.boundingBox()
      const x = bounds.x + bounds.width / 2
      const drag = dy => desk.mouse.move(x, bounds.y + dy, { steps: 8 })
      await drag(bounds.height / 2)
      await desk.mouse.down()
      await drag(-24)
      const high = await slide.inputValue()
      await drag(bounds.height + 24)
      const low = await slide.inputValue()
      await drag(-24)
      await desk.mouse.up()
      assert.ok(Number(high) > Number(low))
      assert.equal(await slide.inputValue(), high)
      await slide.dblclick()
      const stress = await deck.evaluate(async (host, sliders) => {
        const { project } = window.waterfallMusic
        const { routeFour, fourRoutes } = kit
        const get = id => host.shadowRoot.getElementById(id)
        const routes = [...fourRoutes(project)]
        const tracks = routes.map(([bus]) => bus)
        const faders = [...sliders, ...host.shadowRoot.querySelectorAll('#strips input[type=range]')]
        const originals = faders.map(el => el.value)
        const change = (el, value) => {
          if (!el.isConnected || el.disabled) throw Error('Fader lost during drag')
          el.value = value
          el.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
        }
        const listen = name => host.shadowRoot.querySelector('[data-listen=' + name + ']').click()
        let collisions = 0, moves = 0
        for (let cycle = 0; cycle < 24; cycle++) {
          listen(['song', 'tape', 'both'][cycle % 3])
          for (let tick = 0; tick < 16; tick++) {
            for (const [index, el] of faders.entries()) {
              const step = (cycle + index) % 2 ? 15 - tick : tick
              change(el, String(+el.min + (el.max - el.min) * step / 15))
              moves++
            }
            for (let i = 0; i < 4; i++) {
              const occupied = 1 + (i + 1 + tick % 3) % 4
              if (routeFour(project, tracks[i], occupied)) throw Error('Strip stole input ' + occupied)
              collisions++
            }
            if (routeFour(project, 'Master', 1)) throw Error('Main stole a strip')
            collisions++
          }
          await new Promise(done => requestAnimationFrame(done))
          if (!host.pending || !window.waterfallMusic.transport.playing) throw Error('Fader cut off capture')
          for (let i = 0; i < 7; i++) {
            if (get('f' + i).valueAsNumber !== host.bank[i].level) throw Error('Tape control drift')
          }
        }
        for (const [i, el] of faders.entries()) change(el, originals[i])
        return { moves, collisions, unchanged: JSON.stringify(routes) === JSON.stringify([...fourRoutes(project)]) }
      }, await levels.elementHandles())
      assert.deepEqual(stress, { moves: 4224, collisions: 1920, unchanged: true })
      await desk.evaluate(() => window.waterfallMusic.desktop.close('mixer'))
      await deck.locator('#stop').click()
      await state('Recorded')
      const take = await deck.evaluateHandle(host => host.tape.data.map(a => a.slice()))
      assert.ok(await take.evaluate(data => data.length === 4 && data.every(lane =>
        lane.length === data[0].length && lane.every(Number.isFinite) && lane.some(x => Math.abs(x) > 1e-6))))
      await deck.locator('#play').click()
      await desk.waitForFunction(host => host.playing, await deck.elementHandle())
      const heads = await deck.evaluate(async host => {
        const get = i => host.shadowRoot.getElementById('jog' + i)
        const nodes = [0, 1, 2, 3].map(get)
        for (let n = 0; n < 32; n++) {
          for (const [i, node] of nodes.entries()) {
            for (const key of (n + i) % 2 ? ['End', 'ArrowLeft', 'Home'] : ['Home', 'ArrowRight', 'End'])
              node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
          }
          await new Promise(done => requestAnimationFrame(done))
        }
        return nodes.every((node, i) => node === get(i) && Number.isFinite(host.cfg.delay[i]))
      })
      assert.ok(heads)
      await deck.locator('#stop').click()
      await deck.locator('#capture').click()
      await state(/Recording · [0-9]+\.[1-9]/)
      await desk.evaluate(() => {
        const { project: p } = window.waterfallMusic
        const all = [...kit.fourRoutes(p).keys()]
        for (const bus of all) kit.routeFour(p, bus, 0)
        for (const [i, bus] of all.reverse().entries()) kit.routeFour(p, bus, i + 1)
      })
      await state('Cancelled')
      assert.ok(await deck.locator('#capture').isDisabled())
      assert.ok(await deck.evaluate((host, original) => host.tape.data.every((lane, i) =>
        lane.length === original[i].length && lane.every((x, n) => Object.is(x, original[i][n]))), take))
      await take.dispose()
      await desk.evaluate(() => window.waterfallMusic.transport.stop())
    } finally {
      await desk.context().close()
    }
  })


  await check('Four punches one track, restores the take and exports the tape', async () => {
    // A separate desk keeps this runnable alone and leaves the song export tests untouched.
    const desk = await open({ viewport: { width: 1440, height: 1050 } })
    try {
      const first = await prepareFour(desk)
      const deck = desk.locator('music-four')
      const edits = deck.locator('#edits')
      const recorded = deck.locator('#captureState')
      await deck.locator('#tapeName').fill('Night Ferry')
      const arm = i => deck.locator('#arm' + i)
      const capture = deck.locator('#capture')
      assert.ok(await capture.isDisabled(), 'routing alone never arms a take')
      for (let i = 0; i < 4; i++) await arm(i).click()
      await capture.click()
      await recorded.filter({ hasText: 'Waiting for mixer Play' }).waitFor()
      assert.equal(await desk.evaluate(() => window.waterfallMusic.transport.playing), false)
      await desk.evaluate(() => window.waterfallMusic.transport.play())
      await recorded.filter({ hasText: /Recording · [1-9]/ }).waitFor()
      await deck.locator('#stop').click()
      await recorded.filter({ hasText: 'Recorded' }).waitFor()
      assert.equal(await desk.evaluate(() => window.waterfallMusic.transport.playing), true)
      const before = await deck.evaluateHandle(host => host.tape.data.map(lane => lane.slice()))
      const frames = await before.evaluate(take => take[0].length)
      assert.ok(frames > 33600, 'the live take must include audio past the marked range')
      assert.deepEqual(await before.evaluate(take => take.map(lane => lane.some(x => Math.abs(x) > 1e-5))), [true, true, true, true])

      await edits.locator('#select').click()
      await deck.locator('#jog0').press('Shift+ArrowRight')
      for (const [edge, value] of [['IN', '0.08'], ['OUT', '0.7']]) {
        const input = edits.getByLabel(edge + ' in seconds')
        await input.fill(value)
        await input.press('Enter')
      }
      assert.deepEqual(await deck.evaluate(host => [host.mark.lane, host.mark.start, host.mark.end]), [0, 3840, 33600])
      // Change the running source at the fader. All other inputs stay live.
      await desk.evaluate(bus => window.waterfallMusic.project.tune({ ['audioMix' + bus + 'Dry']: -18 }), first)
      if (await arm(0).getAttribute('aria-pressed') !== 'true') await arm(0).click()
      await edits.locator('#punch').click()
      await recorded.filter({ hasText: 'Punched · T1' }).waitFor()
      await desk.evaluate(() => window.waterfallMusic.transport.stop())
      const differences = () => deck.evaluate((host, original) => host.tape.data.map((lane, i) => {
        let inside = 0, outside = 0
        for (let n = 0; n < lane.length; n++) {
          if (Object.is(lane[n], original[i][n])) continue
          if (n >= 3840 && n < 33600) inside++
          else outside++
        }
        return { inside, outside, length: lane.length }
      }), before)
      const unchanged = { inside: 0, outside: 0, length: frames }
      const punched = await differences()
      assert.ok(punched[0].inside > 0, 'the live fader change must reach the marked input')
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
      assert.ok(data.length >= 44 + frames * 4)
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
