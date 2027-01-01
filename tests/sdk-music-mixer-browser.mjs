import assert from 'node:assert/strict'
import { launchChrome } from './launch-chrome.mjs'

/** Headless Chrome hides scroll bars, so this check brings its own browser.
 * Every fader stays on one line, with and without a bar under the strips. */
export async function mixerScrollBarChecks(url) {
  const browser = await launchChrome({
    channel: 'chrome', headless: true, ignoreDefaultArgs: ['--hide-scrollbars'],
    args: ['--mute-audio', '--disable-gpu', '--disable-webgl'],
  })
  try {
    for (const [width, height] of [[1440, 960], [1440, 780], [360, 780]]) {
      const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' })
      await page.goto(url)
      await page.waitForFunction(() => window.waterfallMusic)
      await page.evaluate(() => window.waterfallMusic.desktop.open('mixer'))
      const mixer = page.locator('sound-mixer')
      await mixer.waitFor()
      const rows = async count => {
        await page.evaluate(count => {
          const { project: p } = window.waterfallMusic
          while (p.tracks.audio.length < count) p.addAudioTrack()
          while (p.tracks.audio.length > count) p.removeAudioTrack(p.tracks.audio.at(-1))
        }, count)
        await page.waitForTimeout(400)
        return mixer.evaluate(el => {
          const root = el.shadowRoot
          const bars = [...root.querySelectorAll('.channels, .generators')].map(row => row.offsetHeight - row.clientHeight)
          return {
            bar: Math.max(...bars),
            tops: [...root.querySelectorAll('.console mix-strip')].map(strip => strip.shadowRoot.querySelector('audio-fader').getBoundingClientRect().top),
          }
        })
      }
      for (const [count, scrolls] of [[9, true], [1, width < 500], [9, true]]) {
        const { bar, tops } = await rows(count)
        assert.equal(bar > 0, scrolls, count + ' strips at ' + width + ' × ' + height + ' px have a ' + bar + ' px scroll bar')
        assert.equal(tops.length, count + 3)
        const spread = Math.max(...tops) - Math.min(...tops)
        assert.ok(spread < 1, 'Faders are ' + spread + ' px apart with ' + count + ' strips at ' + width + ' × ' + height + ' px')
      }
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
