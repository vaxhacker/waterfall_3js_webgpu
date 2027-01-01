import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

export async function checkFieldLoops(page, host, source) {
  const library = JSON.parse(await readFile('packages/waterfall-core/src/sim/field-recordings.json', 'utf8'))
  const hosted = await readFile('dist/index.html', 'utf8')
  const offline = await readFile('dist/offline.html', 'utf8')
  const files = JSON.parse(await readFile('dist/site.json', 'utf8'))
  let embedded
  const quads = []
  for (const [i, { file, format = 'mp3', channels }] of library.entries()) {
    const path = `audio/field/${file}.${format}`
    const bytes = (await readFile(`packages/waterfall-core/public/${path}`)).toString('base64')
    assert.ok(files.includes(path))
    assert.ok(!hosted.includes(path) && !hosted.includes(`id="field-${file}"`))
    assert.ok(offline.includes(`id="field-${file}">${bytes}</script>`))
    if (!embedded) embedded = bytes
    if (channels === 4) quads.push({ file, take: i + 1, quad: bytes })
  }
  const requests = []
  const glob = '**/audio/field/*'
  const route = r => {
    const file = new URL(r.request().url()).pathname
    requests.push(file.split('/').at(-1))
    return r.fulfill({ path: `packages/waterfall-core/public${file}`, contentType: file.endsWith('.ogg') ? 'audio/ogg' : 'audio/mpeg' })
  }
  await page.route(glob, route)
  try {
    const captures = await host.evaluate(async (el, { source, count }) => {
      const { defaults } = window.model
      const { createStudio } = await import(source)
      const results = []
      for (let take = 1; take <= count; take++) {
        const rate = 32000
        const ctx = new OfflineAudioContext(2, 26 * rate, rate)
        const studio = createStudio(ctx, ctx.createGain())
        studio.inputs.Field.connect(ctx.destination)
        studio.update(1, 1, { ...defaults, audioField: 100, audioFieldTake: take,
          audioDrops: 0, audioSwell: 0, audioResponse: 0 }, 0)
        await studio.ready
        const reading = studio.readField()
        const audio = await ctx.startRendering()
        const a = audio.getChannelData(0), b = audio.getChannelData(1)
        const frames = Math.round(reading.duration * rate)
        let peak = 0, rms = 0, stereo = 0, error = 0, jump = 0
        for (let i = rate * 2; i < frames; i++) {
          peak = Math.max(peak, Math.abs(a[i]), Math.abs(b[i]))
          rms += a[i] ** 2 + b[i] ** 2
          stereo += (a[i] - b[i]) ** 2
          if (i + frames < a.length)
            error = Math.max(error, Math.abs(a[i] - a[i + frames]), Math.abs(b[i] - b[i + frames]))
        }
        for (const ear of [a,b]) jump = Math.max(jump, Math.abs(ear[frames] - ear[frames-1]))
        if (take === 3) el.shore = studio.readField()
        results.push({ take: reading.take, channels: reading.source?.channels, length: reading.duration, peak, error, jump,
          stereo: Math.sqrt(stereo / frames), rms: Math.sqrt(rms / (2 * frames - 4 * rate)) })
        studio.close()
      }
      return results
    }, { source, count: library.length })
    assert.deepEqual(requests, library.map(take => `${take.file}.${take.format ?? 'mp3'}`))
    console.log('Field · 24 s stereo and quad takes and full wraps', captures)
    for (const [i, t] of captures.entries()) {
      assert.equal(t.take, i + 1)
      assert.equal(t.channels, library[i].channels ?? 2)
      assert.ok(Math.abs(t.length - 23.65) < .002, JSON.stringify(t))
      assert.ok(t.peak < .95 && t.rms > .025 && t.rms < .13 && t.stereo > .01, JSON.stringify(t))
      assert.ok(t.error < .0001 && t.jump < .25, JSON.stringify(t))
    }

    const shaped = await page.evaluate(async ({ source, embedded }) => {
      const data = document.createElement('script')
      data.type = 'text/plain'
      data.id = 'field-waterfall'
      data.textContent = embedded
      document.head.append(data)
      const { createStudio } = await import(source)
      const { defaults } = window.model
      const results = []
      try {
        for (const rate of [32000, 44100, 96000]) {
          const ctx = new OfflineAudioContext(2, Math.floor(13 * rate), rate)
          const studio = createStudio(ctx, ctx.createGain())
          studio.inputs.Field.connect(ctx.destination)
          studio.update(1, 1, { ...defaults, audioField: 100, audioFieldTake: 1,
            audioFieldIn: 20, audioFieldOut: 30, audioFieldAttack: 20, audioFieldRelease: 30,
            audioDrops: 0, audioSwell: 0, audioResponse: 0 }, 0)
          await studio.ready
          const pcm = (await ctx.startRendering()).getChannelData(0)
          const { duration, position } = studio.readField()
          const rms = (from, to) => {
            const start = Math.round(duration * from * rate), end = Math.round(duration * to * rate)
            let energy = 0
            for (let j = start; j < end; j++) energy += pcm[j] ** 2
            return Math.sqrt(energy / (end-start))
          }
          results.push({ rate, duration, position, early: rms(1,1.02), center: rms(1.31,1.48),
            late: rms(1.97,2), fourth: rms(3.994,4.006), fifth: rms(4.994,5.006) })
          studio.close()
        }
      } finally { data.remove() }
      return results
    }, { source, embedded })
    console.log('Field · standalone loop fades', shaped)
    for (const record of shaped) {
      assert.ok(Math.abs(record.duration - 2.365) < .002)
      assert.ok(Math.abs(record.position - (13 % record.duration)) < .001)
      assert.ok(record.center > .02)
      assert.ok(Math.max(record.early, record.late, record.fourth, record.fifth) < record.center * .08)
    }
    assert.equal(requests.length, library.length, 'embedded takes do not fetch MP3s')

    // Exercise the actual decoder, two-input worklet and stereo return together.
    // An unavailable worklet deliberately plays dry audio, which must fail here.
    for (const recording of quads) {
      const rotated = await page.evaluate(async ({ source, quad, take, file }) => {
        const data = document.createElement('script')
        data.id = `field-${file}`
        data.type = 'text/plain'
        data.textContent = quad
        document.head.append(data)
        const { createStudio } = await import(source)
        const { defaults } = window.model
        const rate = 48000
        async function capture(aim) {
          const ctx = new OfflineAudioContext(2, 2 * rate, rate)
          const studio = createStudio(ctx, ctx.createGain())
          try {
            studio.inputs.Field.connect(ctx.destination)
            studio.update(1, 1, { ...defaults, audioField: 100, audioFieldTake: take,
              audioFieldRigEnable: 1, audioFieldMic1Model: 9, audioFieldMic1Aim: aim, audioFieldRigWet: 0,
              audioSwell: 0, audioDrops: 0, audioResponse: 0 }, 0)
            await studio.ready
            const clip = await ctx.startRendering()
            const { source: input } = studio.readField()
            if (input.channels !== 4 || input.room !== 'active') throw Error(`Quad mics: ${input.channels} channels, ${input.room}`)
            return [clip.getChannelData(0), clip.getChannelData(1)]
          } finally { studio.close() }
        }
        try {
          const front = await capture(0), back = await capture(180)
          return front.map((ear, i) => {
            let energy = 0, change = 0, mirror = 0
            for (let j = rate; j < ear.length; j++) {
              energy += ear[j] ** 2
              change += (ear[j] - back[i][j]) ** 2
              mirror += (ear[j] - back[1 - i][j]) ** 2
            }
            return { rms: Math.sqrt(energy / rate), change: change / energy, mirror: mirror / energy }
          })
        } finally { data.remove() }
      }, { source, ...recording })
      console.log('Field · offline quad mic turn', recording.file, rotated)
      for (const ear of rotated) {
        assert.ok(ear.rms > .001 && ear.change > .01 && ear.mirror < ear.change, JSON.stringify(ear))
      }
    }
    assert.equal(requests.length, library.length, 'the embedded four-channel recording plays offline')

    const handoff = await page.evaluate(async source => {
      const { soundLibrary, createStudio } = await import(source)
      const { defaults } = window.model
      const rate = 32000
      const ctx = new OfflineAudioContext(4, rate * 5, rate)
      const merger = ctx.createChannelMerger(4)
      merger.connect(ctx.destination)
      const shelf = soundLibrary(ctx)
      const decks = [0, 2].map(offset => {
        const studio = createStudio(ctx, ctx.createGain(), shelf)
        const split = ctx.createChannelSplitter(2)
        studio.inputs.Field.connect(split)
        for (const ear of [0, 1]) split.connect(merger, ear, offset + ear)
        return studio
      })
      const [first, second] = decks
      const select = (studio, index, level = 100) => studio.update(1, 1, { ...defaults,
        audioFieldTake: index, audioField: level, audioSwell: 0, audioDrops: 0, audioResponse: 0 }, 0)
      const fetch = window.fetch
      window.fetch = (url, options) => String(url).includes('canopy.mp3')
        ? Promise.resolve(new Response('', { status: 503 })) : fetch(url, options)
      try {
        const cold = createStudio(ctx, ctx.createGain(), shelf)
        select(cold, 4)
        await cold.ready
        const fallback = cold.readField()
        cold.close()
        select(first, 1)
        select(second, 2, 0)
        await Promise.all(decks.map(studio => studio.ready))
        const one = ctx.suspend(1)
        const rendered = ctx.startRendering()
        await one
        select(second, 1)
        await second.ready
        const joined = decks.map(studio => studio.readField().position)
        const later = async time => {
          const wait = ctx.suspend(time)
          await ctx.resume()
          await wait
        }
        await later(2.1)
        select(first, 3)
        const loading = first.readField().state
        await first.ready
        const switched = first.readField().take
        await later(2.8)
        select(first, 4)
        await first.ready
        const { take, unavailable } = first.readField()
        await later(3.5)
        select(first, 1)
        await first.ready
        const back = decks.map(studio => studio.readField().position)
        await ctx.resume()
        const audio = await rendered
        let error = 0, min = 1, max = 0
        for (let i = Math.floor(rate * 1.7); i < audio.length; i += rate / 20) {
          let peak = 0
          for (const ear of [0,1]) {
            const a = audio.getChannelData(ear), b = audio.getChannelData(ear+2)
            for (let j = i; j < i + rate / 20; j++) {
              if (j < rate * 2 || j > rate * 4.1) error = Math.max(error, Math.abs(a[j] - b[j]))
              peak = Math.max(peak, Math.abs(a[j]))
            }
          }
          min = Math.min(min,peak)
          max = Math.max(max,peak)
        }
        return { joined, back, switched, loading, take, unavailable, error, min, max,
          cold: [fallback.take, fallback.unavailable] }
      } finally {
        window.fetch = fetch
        for (const studio of decks) studio.close()
        shelf.close()
      }
    }, source)
    console.log('Field · two live decks, failed load and rejoin', handoff)
    assert.deepEqual(requests.slice(library.length), ['waterfall.mp3', 'shore.mp3'])
    assert.deepEqual(handoff.cold, [0,true])
    assert.equal(handoff.loading, 'loading')
    assert.equal(handoff.switched, 3)
    assert.ok(handoff.unavailable && handoff.take === 3)
    for (const positions of [handoff.joined, handoff.back]) assert.equal(positions[0], positions[1])
    assert.ok(handoff.min > .005 && handoff.max < .95 && handoff.error < .0001)
  } finally { await page.unroute(glob, route) }
}
