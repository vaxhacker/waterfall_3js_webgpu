import assert from 'node:assert/strict'
import { launchChrome } from './launch-chrome.mjs'

/** Reverse to the previous tick's value, then land on a different
 * setting so a frozen mirror cannot satisfy the endpoint checks. */
async function liveDry(page, mixer) {
  const levels = [-12.3, -23.7, -6, -17.2]
  const probe = await mixer.evaluateHandle(async (el, levels) => {
    const { project, transport, desktop } = window.waterfallMusic
    desktop.close('midi')
    const bus = project.tracks.audio[0]
    const key = 'audioMix' + bus + 'Dry'
    project.tune({ [key]: -6 })
    await transport.play()
    if (!transport.playing) throw Error(transport.error || 'Playback failed')
    await el.selectSource(bus)
    const ctx = project.audio.context, input = project.audio.input(bus)
    if (!input) throw Error('No running strip for ' + bus)
    const range = section => el.shadowRoot.querySelector(section + ' mix-strip[track="' + bus + '"]')
      .shadowRoot.querySelector('audio-fader[mode=Dry]').shadowRoot.querySelector('input')
    const fader = range('.generators'), mirror = range('.editor')
    const calls = [], set = AudioParam.prototype.setTargetAtTime
    let index = -1, before
    // Record only this synchronous burst. No timer, paint or transport
    // tick can deliver any of these targets on behalf of the gesture.
    AudioParam.prototype.setTargetAtTime = function (value, at, tau) {
      calls.push({ param: this, value, at, tau, index, before, now: ctx.currentTime })
      return set.call(this, value, at, tau)
    }
    const live = []
    try {
      for (const [i, db] of levels.entries()) {
        fader.valueAsNumber = db
        index = i
        before = ctx.currentTime
        fader.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
        index = -1
        live.push(project.live[key])
      }
    } finally {
      AudioParam.prototype.setTargetAtTime = set
    }
    const gain = calls.find(call => Math.abs(call.value - 10 ** (levels[0] / 20)) < 1e-6)?.param
    if (!gain) throw Error(key + ' did not reach the running graph during input')
    const changes = calls.filter(call => call.param === gain)
    for (const [i, move] of changes.entries()) {
      if (move.index !== i || move.tau !== .004 || !(move.before <= move.at && move.at <= move.now))
        throw Error('Dry did not start on the input clock in Chrome: ' + JSON.stringify(move))
    }
    const targets = changes.map(({ value }) => Math.round(200 * Math.log10(value)) / 10)
    const read = () => ({
      saved: project.settings[key], values: [fader.valueAsNumber, mirror.valueAsNumber],
      stable: transport.playing && project.audio.context === ctx && project.audio.input(bus) === input &&
        fader === range('.generators') && mirror === range('.editor'),
    })
    return { ctx, until: changes.at(-1).at + .1, gain, targets, live, read }
  }, levels)
  try {
    // Allow the glide to settle in audio time, even on a busy test host.
    await page.waitForFunction(p => p.ctx.currentTime >= p.until, probe)
    const result = await probe.evaluate(p => ({ ...p.read(), actual: p.gain.value, targets: p.targets, live: p.live }))
    assert.deepEqual(result.targets, levels)
    assert.deepEqual(result.live, levels)
    assert.equal(result.stable, true, 'a drag replaced the strip, fader or playback graph')
    assert.equal(result.saved, levels.at(-1))
    assert.deepEqual(result.values, [result.saved, result.saved])
    assert.ok(Math.abs(result.actual - 10 ** (result.saved / 20)) < 1e-5, JSON.stringify(result))
  } finally {
    await probe.dispose()
    await page.evaluate(() => window.waterfallMusic.transport.stop())
  }
}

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
      if (width === 1440) await liveDry(page, mixer)
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
