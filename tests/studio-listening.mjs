import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

// Long-running check for an entire catalog. Keep results per preset so a
// browser restart does not force another complete pass. Tests never open
// an audio device or change the listener's volume.
export async function checkSoundLibrary(page) {
  const directory = '.cache/listening'
  await mkdir(directory, { recursive: true })
  const selected = process.argv
    .find((x) => x.startsWith('--scenes='))
    ?.slice(9)
    .split(',')
    .map(Number)
  const saveAudio = process.argv.includes('--listen')
  const rerun = process.argv.includes('--resume')
  const table = await page.evaluate(() => window.mixes.presets.map((p, i) => ({ index: i, name: p.name })))
  const scenes = selected ? selected.map((i) => table[i]) : table
  const summary = []
  for (const scene of scenes) {
    assert.ok(scene, 'unknown scene index')
    const target = `${directory}/${scene.index}`
    if (rerun) {
      const stored = await readFile(target + '.json', 'utf8').catch(() => null)
      if (stored && JSON.parse(stored).name === scene.name) {
        summary.push(JSON.parse(stored))
        continue
      }
    }
    const { report, sound } = await page.evaluate(
      async ({ scene, saveAudio }) => {
        const { preset, liveSettings, SoundMixer, mixerBuses, areaResponse, riverFlow } = window.mixes
        const base = preset(scene.index)
        const rate = 32000
        const seconds = 12
        const ctx = new OfflineAudioContext(2, seconds * rate, rate)
        const nativeRandom = Math.random
        let seed = 77
        Math.random = () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          return seed / 4294967296
        }
        const original = ctx.createConvolver.bind(ctx)
        let impulses = 0
        ctx.createConvolver = () => {
          impulses++
          return original()
        }
        const mixer = new SoundMixer(ctx)
        try {
          await mixer.ready
          const area = base.audioArea ? areaResponse(base) : undefined
          const tick = (i) => {
            const t = i / 25
            const s = liveSettings(base, { signalTime: t, time: t * base.timeScale })
            // Match the discharge and frozen fraction used by Lab and both
            // decks. Raw Flow can hide a silent patch on a frozen river.
            mixer.update(riverFlow(s) * (1 - s.freeze / 100), s.frameRadius || 10, s, t * base.timeScale, area)
            mixer.schedule(t)
          }
          tick(0)
          if (base.audioRoom && base.audioReverb) {
            const deadline = performance.now() + 4500
            while (impulses < 2 && performance.now() < deadline)
              await new Promise((resolve) => setTimeout(resolve, 12))
          }
          const pending = []
          for (let i = 1; i < seconds * 25; i++) {
            pending.push(
              ctx.suspend(i / 25).then(async () => {
                try {
                  tick(i)
                } finally {
                  await ctx.resume()
                }
              }),
            )
          }
          const [buffer] = await Promise.all([ctx.startRendering(), ...pending])
          const l = buffer.getChannelData(0),
            r = buffer.getChannelData(1)
          let left = 0,
            right = 0,
            cross = 0,
            maxJump = 0,
            limited = 0,
            dc = 0
          const levels = []
          const db = (x) => Math.round(1000 * Math.log10(Math.max(1e-14, x))) / 100
          let sum = 0
          const bytes = saveAudio ? new Int16Array(l.length * 2) : undefined
          for (let i = 0; i < l.length; i++) {
            const a = l[i],
              b = r[i]
            if (!Number.isFinite(a + b)) throw Error('Non-finite master in ' + scene.name + ' sample ' + i)
            left += a * a
            right += b * b
            cross += a * b
            dc += a + b
            sum += a * a + b * b
            if (i % rate === rate - 1) {
              levels.push(db(sum / (rate * 2)))
              sum = 0
            }
            if (i > 0) maxJump = Math.max(maxJump, Math.abs(l[i - 1] - a), Math.abs(r[i - 1] - b))
            if (Math.abs(a) > 0.68 || Math.abs(b) > 0.68) limited++
            if (bytes) {
              bytes[i * 2] = Math.round(32767 * Math.max(-1, Math.min(1, a)))
              bytes[i * 2 + 1] = Math.round(32767 * Math.max(-1, Math.min(1, b)))
            }
          }
          let sound = ''
          if (bytes) {
            const raw = new Uint8Array(bytes.buffer)
            for (let i = 0; i < raw.length; i += 16384)
              sound += String.fromCharCode(...raw.subarray(i, i + 16384))
            sound = btoa(sound)
          }
          const report = {
            ...scene,
            rate,
            seconds,
            impulses,
            levels,
            master: window.statistics(buffer, 0, 1),
            stereo: {
              left: db(left / l.length),
              right: db(right / l.length),
              correlation: Math.round((1000 * cross) / Math.sqrt(left * right || 1)) / 1000,
            },
            limitedSamples: limited,
            dc: dc / (2 * l.length),
            maxJump,
            environment: {
              region: base.region,
              bed: base.bed,
              liquid: base.liquid,
              flow: base.flow,
              discharge: riverFlow(base) * (1 - base.freeze / 100),
              distance: base.frameRadius || 10,
            },
            instruments: mixerBuses.filter((b) => b.sources.some((k) => base[k] > 0)).map((b) => b.name),
            settings: Object.fromEntries(
              Object.entries(base).filter(
                ([k]) => k.startsWith('audio') || k.startsWith('mix') || k === 'tempo',
              ),
            ),
            routes: Object.fromEntries(
              Object.entries(base.routes).filter(([k]) => k.startsWith('audio') || k.startsWith('mix')),
            ),
          }
          return { report, sound }
        } finally {
          Math.random = nativeRandom
          mixer.close()
        }
      },
      { scene, saveAudio },
    )
    const { master } = report
    assert.ok(Number.isFinite(master.rms) && master.rms > -140, `${scene.name} has a silent or invalid master`)
    assert.equal(report.limitedSamples, 0, `${scene.name} hit the safety limiter`)
    if (sound) await writeFile(target + '.wav', waveFile(Buffer.from(sound, 'base64'), report.rate))
    await writeFile(target + '.json', JSON.stringify(report, null, 2))
    summary.push(report)
    console.log(scene.index, scene.name, master.rms, master.peak, report.impulses)
  }
  if (!selected) await writeFile(directory + '/all.json', JSON.stringify(summary))
  console.log('Measured', summary.length, 'stereo scenes in the app mixer')
}

function waveFile(samples, sampleRate) {
  const head = Buffer.alloc(44)
  head.write('RIFF')
  head.writeUInt32LE(36 + samples.length, 4)
  head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(2, 22)
  head.writeUInt32LE(sampleRate, 24)
  head.writeUInt32LE(sampleRate * 4, 28)
  head.writeUInt16LE(4, 32)
  head.writeUInt16LE(16, 34)
  head.write('data', 36)
  head.writeUInt32LE(samples.length, 40)
  return Buffer.concat([head, samples])
}
