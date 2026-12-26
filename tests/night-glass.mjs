import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

// Render the real scheduled voices. Inspect source offsets as well as the
// outputs, since the synth under each accent should also play without the tape.
export async function checkNightGlass(page, source) {
  const path = 'audio/night-glass.mp3'
  const bytes = (await readFile('public/' + path)).toString('base64')
  assert.ok(JSON.parse(await readFile('dist/site.json', 'utf8')).includes(path))
  assert.ok(!(await readFile('dist/index.html', 'utf8')).includes(path))
  assert.ok((await readFile('dist/offline.html', 'utf8')).includes('data:audio/mpeg;base64,' + bytes))
  const glob = '**/' + path
  let requests = 0
  const route = r => {
    requests++
    return r.fulfill({ path: 'public/' + path, contentType: 'audio/mpeg' })
  }
  await page.route(glob, route)
  try {
    const result = await page.evaluate(async source => {
      const { createStudio, soundLibrary, areaResponse } = await import(source)
      const { defaults } = window.model
      const rate = 32000
      const strips = ['Field', 'Grains', 'Choir', 'Bells', 'Drone', 'Synth', 'Drums', 'Rings']
      const ctx = new OfflineAudioContext(strips.length, rate * 4, rate)
      const bank = soundLibrary(ctx)
      const first = createStudio(ctx, ctx.createGain(), bank)
      first.update(1, 1, defaults, 0)
      await first.ready
      const cold = !bank.glass.tape
      first.update(1, 1, { ...defaults, audioNightGlass: 80 }, 0)
      await first.ready
      first.close()
      const studio = createStudio(ctx, ctx.createGain(), bank)
      const merger = ctx.createChannelMerger(strips.length)
      for (const [i, id] of strips.entries()) studio.inputs[id].connect(merger, 0, i)
      merger.connect(ctx.destination)
      const starts = new Set()
      const create = ctx.createBufferSource.bind(ctx)
      ctx.createBufferSource = () => {
        const src = create()
        const play = src.start.bind(src)
        src.start = (...args) => {
          if (src.buffer === bank.glass.tape) starts.add(args[1])
          if (src.buffer === bank.glass.grains()) starts.add(12)
          play(...args)
        }
        return src
      }
      const scene = {
        ...defaults, audioNightGlass: 100, audioTempo: 100, audioField: 50, audioFieldTake: 0,
        audioFieldRigEnable: 1, audioFieldRigWet: 45, audioFieldRigSpace: 4,
        audioBeat: 30, audioPad: 34, audioChoir: 39, audioBells: 40, audioHammer: 58,
        audioGrains: 34, audioReverse: 0, audioGrainLive: 0, audioDensity: 10,
        audioSynth: 50, audioSynthKeys: 70, audioSynthPattern: 5, audioEuclid: 48,
        audioRing1Voice: 3, audioRing2Voice: 6, audioRing1Level: 90, audioRing2Level: 90,
        audioRing1Pulses: 8, audioRing2Pulses: 8, audioRing1Steps: 8, audioRing2Steps: 8,
      }
      studio.update(1, 1, scene, 0, areaResponse(scene), { at: 1, pan: 0, size: 1 })
      await studio.ready
      for (let i = 1; i < 80; i++) studio.schedule(i * .05)
      const output = await ctx.startRendering()
      const peaks = Object.fromEntries(strips.map((id, i) =>
        [id, output.getChannelData(i).reduce((peak, v) => Math.max(peak, Math.abs(v)), 0)]))
      const impulse = studio.readField().source?.impulse
      studio.close()
      bank.close()
      return { cold, starts: [...starts].sort((a, b) => a - b), impulse, peaks }
    }, source)
    console.log('Night Glass FM · two decks and eight strips', result)
    assert.equal(requests, 1)
    assert.ok(result.cold && result.impulse)
    assert.deepEqual(result.starts, [0, .25, .5, .75, 1, 2, 4, 8, 12])
    for (const [bus, peak] of Object.entries(result.peaks)) assert.ok(peak > .00001 && peak < 1, bus)
  } finally {
    await page.unroute(glob, route)
  }
}
