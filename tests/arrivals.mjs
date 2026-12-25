import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { quiet, secondsFor, soundPage } from '../build/sound-levels.mjs'

/** Sounds that come in over the usual water, rendered by the app's own mixer. */
export async function checkArrivals() {
  const browser = await chromium.launch(quiet)
  try {
    const open = () => soundPage(browser, `
      import { alone, bank, readySounds } from './build/ready-sounds.mjs'
      import { arrival, arrive, forgetArrivals } from './src/sim/arrival'
      import levels from './src/sim/arrival-levels.json'
      import { applyPatch } from './src/sim/recipe'
      import { defaults } from './src/sim/settings'
      import { SoundMixer } from './src/sim/sound-morph'
      Object.assign(window, { alone, applyPatch, arrival, arrive, forgetArrivals, bank, defaults, levels, readySounds, SoundMixer })`)
    const pages = await Promise.all(Array.from({ length: 4 }, open))
    const water = await pages[0].evaluate(async () =>
      window.loudness(await window.renderSound(window.applyPatch(window.defaults, { audioResponse: 0 }), 20)))

    // The loudest and the quietest sound of each instrument, where the table has most to do.
    const sounds = await pages[0].evaluate(() => Object.keys(window.readySounds).filter((key) => key !== 'audioField').flatMap((key) => {
      const own = window.bank.map((sound, index) => ({ ...sound, index })).filter((sound) => sound.key === key && sound.name)
      own.sort((a, b) => window.levels[key][a.name] - window.levels[key][b.name])
      return [own[0], own.at(-1)].map(({ index, name }) => {
        window.forgetArrivals()
        const patch = window.arrive(window.defaults, key, name, {})
        return { key, name, index, level: patch[key], patch }
      })
    }))
    const left = sounds.toSorted((a, b) => secondsFor(b.key) - secondsFor(a.key)), found = []
    await Promise.all(pages.map(async (page) => {
      for (let sound = left.shift(); sound; sound = left.shift()) {
        const { whole } = await page.evaluate(([index, level, seconds, patch]) => window.measureSound(index, level, seconds, patch),
          [sound.index, sound.level, secondsFor(sound.key), sound.patch])
        found.push({ ...sound, against: whole - water.whole })
      }
    }))
    found.sort((a, b) => a.against - b.against)
    for (const { key, name, level, against } of found)
      console.log(key.slice(5).padEnd(12), name.padEnd(24), String(level).padStart(4), against.toFixed(1).padStart(6), 'LU against the water')
    assert.ok(found.filter(s => s.level === 80).length <= 15, 'quiet presets regain room on the source fader')
    assert.ok(found.every(s => s.against > -19), 'even the quietest stays audible')
    // One at 80 % is as high as it comes in, however quiet. PAN•FORD's deep sines come in 6 LU higher.
    const heard = found.filter(({ level }) => level < 80).map((sound) => sound.against - (sound.key === 'audioPanFord' ? 6 : 0))
    assert.ok(heard.length > 12 && Math.min(...heard) > -9.5 && Math.max(...heard) < -6.5, `${Math.min(...heard)} … ${Math.max(...heard)}`)
    assert.ok(found.every(({ against }) => against < 0), 'nothing covers the water')

    // Every instrument, one after the other, each at the level it gets. The
    // output is straight to 0.68 and flat above it.
    const all = await pages[0].evaluate(async () => {
      let s = window.applyPatch(window.defaults, { audioResponse: 0 })
      for (const key of Object.keys(window.readySounds)) if (key !== 'audioField') s = window.applyPatch(s, { [key]: window.arrival(s, key) })
      return window.loudness(await window.renderSound(s, 20))
    })
    console.log('Water', water, 'with every instrument', all)
    assert.ok(all.peak < 20 * Math.log10(.68), `peak ${all.peak} dB`)
    assert.ok(all.whole - water.whole < 9, 'the sum does not run away')
  } finally {
    await browser.close()
  }
}
