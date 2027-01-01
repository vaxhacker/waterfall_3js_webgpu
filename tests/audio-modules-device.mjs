import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

/** Everything that runs as an audio module, switched on in the app's mixer. */
const effects = ['Glue', 'Converter', 'Limiter', 'Tape', 'BLKH0LE', 'Comb', 'SPACEDUB', 'FUMAR0LE', 'AUDIOWARMER', 'Gate',
  'ROT0R', 'TURBULENCE', 'Spectrum', 'Trails', 'Dotted', 'Drive', 'Wavefolder', 'Vintage hall', 'Peak', 'RIPTIDE', 'MISTBANK', 'UNDERTOW', 'Strip sampler', 'Multitap', 'Live grains']

/** Render each effect twice with the same settings and the same noise: as it
 * is, and with audio modules refused. Any difference is the module's work. */
export async function renderModules(page) {
  return page.evaluate(async names => {
    const { SoundMixer, defaults, tapPresets } = window.moduleRender
    const rate = 32000, seconds = 3
    const base = {
      ...defaults, audioResponse: 0, audioRoar: 70, audioSpray: 0, audioDrops: 0, audioField: 0,
      ...Object.fromEntries(Object.keys(defaults).filter(key => /^audioMix.+Tape[AB]$/.test(key)).map(key => [key, -60])),
    }
    const patches = {
      Glue: { audioGlueBypass: 0, audioGlueMix: 100, audioGlueThreshold: -60, audioGlueRatio: 10 },
      Converter: { audioConverterBypass: 0, audioConverterMix: 100, audioConverterBits: 5 },
      Limiter: { audioLimiterBypass: 0, audioLimiterGain: 12, audioLimiterCeiling: -30 },
      Tape: { audioTapeBypass: 0, audioTapeMix: 100, audioTapeSaturation: 80 },
      BLKH0LE: { audioFxMasterHoleMix: 60, effectChains: { Master: ['BLKH0LE'] } },
      Comb: { effectChains: { Master: ['Comb'] } },
      SPACEDUB: { effectChains: { Master: ['SPACEDUB'] } },
      FUMAR0LE: { effectChains: { Master: ['FUMAR0LE'] } },
      Gate: { audioFxMasterGateThreshold: 0, effectChains: { Master: ['Gate'] } },
      AUDIOWARMER: { audioFxMasterWarmDrive: 30, effectChains: { Master: ['AUDIOWARMER'] } },
      RIPTIDE: { effectChains: { Master: ['RIPTIDE'] } },
      UNDERTOW: { effectChains: { Master: ['UNDERTOW'] } },
      MISTBANK: { effectChains: { Master: ['MISTBANK'] } },
      ROT0R: { audioFxMasterRotorHold: 0, effectChains: { Master: ['ROT0R'] } },
      TURBULENCE: { effectChains: { Master: ['TURBULENCE'] } },
      Spectrum: { effectChains: { Master: ['Spectrum'] } },
      Trails: { effectChains: { Master: ['Trails'] } },
      Dotted: { effectChains: { Master: ['Dotted'] } },
      'Vintage hall': { audioFxMasterRoom: 20, audioFxMasterTail: 4.8, audioFxMasterReverbMix: 100,
        audioFxMasterWander: 3.7, effectChains: { Master: ['Reverb'] } },
      Wavefolder: { effectChains: { Master: ['Wavefolder'] } },
      Drive: { effectChains: { Master: ['Drive'] } },
      Peak: { audioFxMasterPeakCeiling: -36, effectChains: { Master: ['Peak'] } },
      'Strip sampler': { audioFxFallsConverterBypass: 0, audioFxFallsConverterBits: 5, effectChains: { Falls: ['Converter'] } },
      Multitap: { ...tapPresets.at(-1).patch, audioTapeALevel: 0, audioMixFallsTapeA: 0 },
      'Live grains': { audioGrains: 80, audioGrainLive: 100, audioGrainHistory: 360 },
    }
    const load = AudioWorklet.prototype.addModule, random = Math.random
    async function render(patch, refuse) {
      let seed = 7
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 4294967296
      }
      const failures = []
      AudioWorklet.prototype.addModule = function (url) {
        return (refuse ? Promise.reject(Error('refused')) : load.call(this, url)).catch(error => {
          failures.push(error.name)
          throw error
        })
      }
      try {
        const ctx = new OfflineAudioContext(2, rate * seconds, rate), desk = new SoundMixer(ctx), s = { ...base, ...patch }
        desk.update(16, 0, s, 0)
        const start = performance.now()
        await desk.ready
        const wait = performance.now() - start
        for (let t = .04; t < seconds; t += .04) desk.schedule(t)
        await desk.ready
        const buffer = await ctx.startRendering()
        desk.close?.()
        return { left: buffer.getChannelData(0), failures, wait }
      } finally {
        AudioWorklet.prototype.addModule = load
        Math.random = random
      }
    }
    const report = {}
    for (const name of names) {
      const heard = await render(patches[name]), without = await render(patches[name], true)
      let change = 0, level = 0, sum = 0
      heard.left.forEach((v, i) => {
        change += (v - without.left[i]) ** 2
        level += without.left[i] ** 2
        sum = (Math.imul(sum, 31) + Math.round(v * 1e6)) | 0
      })
      report[name] = { change: Math.sqrt(change / level), failures: heard.failures, sum, wait: heard.wait }
    }
    return { origin, report }
  }, effects)
}

export async function moduleBundle() {
  const { outputFiles } = await build({
    stdin: {
      contents: `import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
        import { defaults } from './packages/waterfall-core/src/sim/settings'
        import { tapPresets } from './packages/waterfall-core/src/sim/multitap-design'
        window.moduleRender = { SoundMixer, defaults, tapPresets }`,
      resolveDir: process.cwd(),
    },
    target: 'es2022', minify: true, bundle: true, write: false, loader: { '.wgsl': 'text' },
  })
  return outputFiles[0].text
}

/** The offline edition is opened as a file, where the browser is stricter. */
export async function checkAudioModules(browser) {
  await mkdir('.cache', { recursive: true })
  const file = resolve('.cache/audio-modules.html')
  await writeFile(file, '<!doctype html><title>Audio modules</title>')
  const page = await browser.newPage()
  try {
    await page.goto(pathToFileURL(file).href)
    await page.addScriptTag({ content: await moduleBundle() })
    const { origin, report } = await renderModules(page)
    assert.equal(origin, 'null', 'opened as a file')
    for (const [name, { change, failures }] of Object.entries(report)) {
      assert.deepEqual(failures, [], `${name} did not load`)
      assert.ok(change > 0.01, `${name} does not change the sound: ${change}`)
    }
  } finally {
    await page.close()
  }
  console.log('Every audio module loads and is heard on a page opened as a file')
}
