import assert from 'node:assert/strict'
import { launchChrome } from './launch-chrome.mjs'
import { quiet, secondsFor, soundPage } from '../build/sound-levels.mjs'

/** Sounds that come in over the usual water, rendered by the app's own mixer. */
export async function checkArrivals() {
  const browser = await launchChrome(quiet)
  try {
    const open = () => soundPage(browser, `
      import { alone, bank, readySounds } from './build/ready-sounds.mjs'
      import { arrival } from './packages/waterfall-core/src/sim/arrival'
      import levels from './packages/waterfall-core/src/sim/arrival-levels.json'
      import { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      import { defaults } from './packages/waterfall-core/src/sim/settings'
      import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
      import { guardKnee } from './packages/waterfall-core/src/sim/limiter'
      Object.assign(window, { alone, applyPatch, arrival, bank, defaults, levels, readySounds, SoundMixer, guardKnee })`)
    const pages = await Promise.all(Array.from({ length: 4 }, open))
    const water = await pages[0].evaluate(async () =>
      window.loudness(await window.renderSound(window.applyPatch(window.defaults, { audioResponse: 0 }), 20)))

    // The loudest and the quietest sound of each instrument, where the table has most to do.
    const sounds = await pages[0].evaluate(() => Object.keys(window.readySounds).filter((key) => key !== 'audioField').flatMap((key) => {
      const own = window.bank.map((sound, index) => ({ ...sound, index })).filter((sound) => sound.key === key && sound.name)
      own.sort((a, b) => window.levels[key][a.name] - window.levels[key][b.name])
      return [own[0], own.at(-1)].map(({ index, name }) => ({ key, name, index, level: window.arrival(window.defaults, key, name) }))
    }))
    const left = sounds.toSorted((a, b) => secondsFor(b.key) - secondsFor(a.key)), found = []
    await Promise.all(pages.map(async (page) => {
      for (let sound = left.shift(); sound; sound = left.shift()) {
        const { whole } = await page.evaluate(([index, level, seconds]) => window.measureSound(index, level, seconds),
          [sound.index, sound.level, secondsFor(sound.key)])
        found.push({ ...sound, against: whole - water.whole })
      }
    }))
    found.sort((a, b) => a.against - b.against)
    for (const { key, name, level, against } of found)
      console.log(key.slice(5).padEnd(12), name.padEnd(24), String(level).padStart(4), against.toFixed(1).padStart(6), 'LU against the water')
    // One at 80 % is as high as it comes in, however quiet. PAN•FORD's deep sines come in 6 LU higher.
    const heard = found.filter(({ level }) => level < 80).map((sound) => sound.against - (sound.key === 'audioPanFord' ? 6 : 0))
    assert.ok(heard.length > 12 && Math.min(...heard) > -9.5 && Math.max(...heard) < -6.5, `${Math.min(...heard)} … ${Math.max(...heard)}`)
    assert.ok(found.every(({ against }) => against < 0), 'nothing covers the water')

    // Every instrument, one after the other, each at the level it gets. The
    // final guard must leave the combined attacks alone.
    const all = await pages[0].evaluate(async () => {
      let s = window.applyPatch(window.defaults, { audioResponse: 0 })
      for (const key of Object.keys(window.readySounds)) if (key !== 'audioField') s = window.applyPatch(s, { [key]: window.arrival(s, key) })
      return { ...window.loudness(await window.renderSound(s, 20)), guardKnee: window.guardKnee }
    })
    console.log('Water', water, 'with every instrument', all)
    assert.ok(all.peak < 20 * Math.log10(all.guardKnee), `peak ${all.peak} dB`)
    assert.ok(all.whole - water.whole < 9, 'the sum does not run away')
  } finally {
    await browser.close()
  }
}
