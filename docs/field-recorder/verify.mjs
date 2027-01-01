import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { launchChrome } from '../../tests/launch-chrome.mjs'

// Exercise the published guide as a stand-alone app. No dev server or
// external audio files. Use the production room in a separate offline graph.
const browser = await launchChrome({ channel: 'chrome' })
try {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(pathToFileURL('.cache/microphones/Microphones.html').href)
  for (const width of [390, 1060]) {
    await page.setViewportSize({ width, height: 900 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    await page.click('#reset')
    assert.equal(await page.innerText('#winner'), 'Front right')
    await page.locator('#angle').fill('135')
    assert.equal(await page.innerText('#winner'), 'Rear right')
    await page.click('#c2')
    assert.equal(await page.locator('.channel:visible').count(), 2)
    await page.selectOption('#model', '7')
    assert.ok(await page.locator('#angle').isDisabled())
  }
  await page.click('#reset')
  await page.locator('summary').click()
  const inspector = page.locator('#controls')
  await inspector.locator('[data-setting=audioFieldMic1Aim]').fill('135')
  assert.equal(await page.innerText('#winner'), 'Rear right')
  assert.equal(await page.locator('#preview [role=img]').count(), 4)
  await inspector.getByRole('button', { name: 'Channel', exact: true }).click()
  await inspector.getByRole('button', { name: 'Mute mic 1' }).click()
  assert.equal(await page.locator('#stand').evaluate((map) => map.mix.audioFieldMic1Mute), 1)
  await page.click('#reset')
  await page.evaluate(async () => {
    const original = document.querySelector('#stand')
    const second = document.createElement('field-stand-map')
    second.scene = {}
    second.take = 0
    second.selected = 1
    second.mix = { ...original.mix, audioFieldMic1Across: 25 }
    second.id = 'second'
    original.after(second)
    second.addEventListener('tune', (e) => {
      second.mix = { ...second.mix, ...e.detail }
    })
    await second.updateComplete
  })
  const read = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('field-stand-map')].map((map) => map.mix.audioFieldMic1Across),
    )
  const mic = page.locator('#stand .body')
  await mic.press('ArrowRight')
  assert.deepEqual(await read(), [51, 25])
  await page.locator('#second .body').press('ArrowLeft')
  assert.deepEqual(await read(), [51, 24])
  await mic.scrollIntoViewIfNeeded()
  const r = await mic.boundingBox()
  const x = r.x + r.width / 2,
    y = r.y + r.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 70, y, { steps: 8 })
  const moved = await read()
  assert.ok(moved[0] > 51 && moved[1] === 24)
  // Simulate a host changing take during pointer capture.
  await page.evaluate(() => document.getElementById('c2').click())
  await page.mouse.move(x - 80, y)
  await page.mouse.up()
  assert.deepEqual(await read(), moved)
  await page.evaluate(async () => {
    const second = document.querySelector('#second')
    second.remove()
    document.querySelector('#stand').after(second)
    await second.updateComplete
  })
  await page.locator('#second .body').press('ArrowRight')
  assert.deepEqual(await read(), [moved[0], 25])
  console.log('Independent map instances, remount, keyboard, drag cancellation and pickup display passed')

  const audio = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
      import { fieldMics } from './packages/waterfall-core/src/sim/field-mic-design'
      import { createFieldRoom } from './packages/waterfall-core/src/sim/field-room'
      import { audioNodes } from './packages/waterfall-core/src/sim/audio-nodes'
      window.probe={fieldMics,createFieldRoom,audioNodes}
    `,
    },
    bundle: true,
    write: false,
    metafile: true,
  })
  for (const module of ['settings', 'mixer', 'sound-studio'])
    assert.ok(!Object.hasOwn(audio.metafile.inputs, 'packages/waterfall-core/src/sim/' + module + '.ts'))
  await page.addScriptTag({ content: audio.outputFiles[0].text })
  const measure = (opts) =>
    page.evaluate(async ({ channels, angle }) => {
      const { fieldMics, createFieldRoom, audioNodes } = window.probe
      const rate = 48000,
        segment = rate / 8
      const ctx = new OfflineAudioContext(2, rate, rate)
      const room = createFieldRoom(audioNodes(ctx), ctx.destination)
      try {
        const source = ctx.createBufferSource()
        source.buffer = ctx.createBuffer(channels, rate, rate)
        // One isolated pulse per source direction, after the startup fade.
        for (let i = 0; i < channels; i++) source.buffer.getChannelData(i)[rate / 2 + i * segment] = 0.4
        source.connect(room.input(channels))
        source.start()
        room.update({
          ...fieldMics.defaults,
          audioFieldMic1Model: 6,
          audioFieldRigEnable: angle === null ? 0 : 1,
          audioFieldMic1Aim: angle ?? 0,
          audioFieldRigMix: 100,
          audioFieldRigWet: 0,
        })
        await room.ready
        const pcm = await ctx.startRendering()
        return {
          state: room.state(),
          peaks: Array.from({ length: channels }, (_, i) =>
            [0, 1].map((ear) => {
              const offset = rate / 2 + i * segment
              return Math.max(
                ...pcm
                  .getChannelData(ear)
                  .subarray(offset, offset + segment)
                  .map(Math.abs),
              )
            }),
          ),
        }
      } finally {
        room.close()
      }
    }, opts)
  for (const channels of [2, 4]) {
    const dry = await measure({ channels, angle: null })
    assert.equal(dry.state, 'off')
    for (const [i, ears] of dry.peaks.entries()) {
      assert.ok(Math.abs(ears[i % 2] - 0.8 / channels) < 1e-6)
      assert.equal(ears[1 - (i % 2)], 0)
    }
    const angles = [-45, 45, -135, 135].slice(0, channels)
    for (const [i, angle] of angles.entries()) {
      const wet = await measure({ channels, angle })
      assert.equal(wet.state, 'active')
      const gains = wet.peaks.map((pair) => Math.hypot(...pair))
      assert.ok(
        gains[i] > 0.01 && gains.every((v, j) => i === j || gains[i] > v * 3),
        JSON.stringify({ angle, gains }),
      )
      assert.ok(wet.peaks[i][i % 2] > wet.peaks[i][1 - (i % 2)])
    }
    console.log(channels, 'channels · Original, aim and stereo output passed')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
