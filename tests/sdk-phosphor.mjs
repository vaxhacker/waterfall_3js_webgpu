import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const key = 'phosphor.scene.v2'
const playback = page => page.getByRole('button', { name: 'Pause', exact: true })
const edit = (page, name) => page.getByRole('button', { name, exact: true })
const snapshot = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
const field = (page, label) => page.locator('.sculpt').getByLabel(label, { exact: true })
const pixels = stage =>
  stage.evaluate(async canvas => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const c = document.createElement('canvas')
    c.width = 80
    c.height = 48
    const ctx = c.getContext('2d')
    ctx.drawImage(canvas, 0, 0, 80, 48)
    const data = ctx.getImageData(0, 0, 80, 48).data
    const lit = data.filter((v, i) => i % 4 !== 3 && v > 90).length
    return { lit, signature: c.toDataURL() }
  })

/** The same muted offline browser exercises the installed SDK desktop and
 * this independent single-file app. A real AnalyserNode sees the demo. */
export async function checkPhosphor(browser, file) {
  for (const width of [1420, 390, 320]) {
    const mobile = width < 500
    const page = await browser.newPage({
      offline: true,
      hasTouch: mobile,
      viewport: { width, height: width === 320 ? 640 : 850 },
      reducedMotion: width === 320 ? 'reduce' : 'no-preference',
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', r => {
      if (/^https?:/.test(r.url())) errors.push(r.url())
    })
    page.setDefaultTimeout(9000)
    await page.addInitScript(hardware => {
      const adapter = { info: { description: 'Test adapter' }, limits: { maxTextureDimension2D: 8192 } }
      Object.defineProperty(navigator, 'gpu', {
        configurable: true,
        value: hardware ? { requestAdapter: async () => adapter } : undefined,
      })
    }, !mobile)
    await page.goto(pathToFileURL(resolve(file)).href)
    const stage = page.locator('#stage')
    await page.locator('#play:enabled').waitFor()
    await page.waitForFunction(
      () => document.querySelector('phosphor-studio').shadowRoot.querySelector('#stage').width !== 300,
    )
    const initial = await pixels(stage)
    assert.ok(initial.lit > 40, 'Blank stage')
    assert.ok(await stage.evaluate(c => getComputedStyle(c).pointerEvents === 'none'))
    for (const id of ['nav[aria-label="Workspace"]', 'footer', '.sculpt']) {
      assert.ok(
        await page.locator(id).evaluate(el => el.scrollWidth <= el.clientWidth + 1),
        id + ' overflows ' + width,
      )
    }
    if (process.env.SDK_PICTURES)
      await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'phosphor-' + width + '.png') })
    const dialog = page.getByRole('dialog', { name: 'Performance' })
    const openPerformance = () => edit(page, 'Performance').click()
    const profile = dialog.getByLabel('Performance profile', { exact: true })
    const resolution = dialog.getByLabel('Resolution', { exact: true })
    const sizeIs = async (w, h) => {
      await page.waitForFunction(
        ([w, h]) => {
          const c = document.querySelector('phosphor-studio').shadowRoot.querySelector('#stage')
          return c.width === w && c.height === h
        },
        [w, h],
        { timeout: 30000 },
      )
    }
    await openPerformance()
    await profile.waitFor()
    assert.equal(await profile.inputValue(), 'Auto fit')
    assert.ok(
      await dialog.getByRole('tabpanel').evaluate(el => el.scrollWidth <= el.clientWidth + 1),
      'Graphics overflows ' + width,
    )
    await edit(page, 'Detect').click()
    await dialog.getByText(mobile ? /adapter unavailable/ : /Test adapter/).waitFor()
    if (process.env.SDK_PICTURES)
      await page.screenshot({
        path: resolve(process.env.SDK_PICTURES, 'phosphor-performance-' + width + '.png'),
      })
    await profile.selectOption('Laptop')
    await resolution.selectOption('1080p')
    await sizeIs(1280, 720)
    await dialog.getByLabel('Render scale', { exact: true }).selectOption('50')
    await sizeIs(640, 360)
    await profile.selectOption('Auto fit')
    assert.equal(await resolution.inputValue(), 'Auto')
    await dialog.getByRole('tab', { name: 'Monitor' }).click()
    await dialog.locator('pace-plot').waitFor()
    await dialog.getByRole('tab', { name: 'Benchmark' }).click()
    if (!mobile) {
      await edit(page, 'Run quick check').click()
      await dialog.getByText(/intervals|Too few frames/).waitFor()
    }
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert.ok(await page.locator('.sculpt').isVisible())
    if (!mobile) {
      await edit(page, 'Hold picture').click()
      await openPerformance()
      await resolution.selectOption('8K')
      await sizeIs(7680, 4320)
      assert.ok((await pixels(stage)).lit > 40, 'Blank 8K stage')
      await dialog.getByText('7680 × 4320', { exact: true }).first().waitFor()
      if (process.env.SDK_PICTURES)
        await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'phosphor-8k.png') })
      await profile.selectOption('Auto fit')
      await edit(page, 'Close performance').click()
      await edit(page, 'Hold picture').click()
    }
    assert.equal(await page.evaluate(() => localStorage.getItem('phosphor.display.v1')), null)
    assert.equal(await page.locator('.meters b').textContent(), 'Sens0R')
    assert.equal(await page.locator('.meters .bar [data-meter]').count(), 3)
    assert.equal(await page.locator('.meters .edge[data-meter]').count(), 3)
    const pad = page.locator('#lens')
    const twist = field(page, 'Twist exact')
    const look = page.locator('#looks')
    const pin = String((await look.locator('option').count()) - 1)
    const before = await twist.inputValue()
    await pad.scrollIntoViewIfNeeded()
    if (mobile) await pad.tap({ position: { x: 35, y: 32 } })
    else {
      const { x, y } = await pad.boundingBox()
      await page.mouse.move(x + 24, y + 28)
      await page.mouse.down()
      await page.mouse.move(x + 92, y + 58, { steps: 6 })
      await page.mouse.up()
    }
    assert.notEqual(await twist.inputValue(), before)
    assert.equal(await look.inputValue(), '-1')
    await edit(page, 'Undo').click()
    assert.equal(await twist.inputValue(), before)
    assert.equal(await edit(page, 'Undo').isDisabled(), true)
    if (!mobile) {
      const { x, y } = await pad.boundingBox()
      await page.mouse.move(x + 37, y + 29)
      await page.mouse.down()
      await page.keyboard.press('Escape')
      await page.mouse.up()
      assert.equal(await twist.inputValue(), before)
      assert.ok(await edit(page, 'Redo').isEnabled())
    }
    await pad.press('ArrowRight')
    assert.equal(Number(await twist.inputValue()), Number(before) + 1)
    const model = field(page, 'Music model')
    const strength = field(page, 'Strength')
    const press = name => (mobile ? edit(page, name).tap() : edit(page, name).click())
    const original = await snapshot(page)
    await press('Flux')
    assert.equal(await look.locator('option:checked').textContent(), 'Flux spiral')
    assert.equal(await strength.inputValue(), '92')
    await press('Clear look')
    const cleared = await snapshot(page)
    assert.deepEqual(
      [
        cleared.scene.fractal,
        cleared.scene.toaster,
        cleared.scene.bash,
        cleared.scene.rack,
        cleared.scene.trail,
      ],
      [0, 0, 0, 0, 0],
    )
    assert.equal(await strength.inputValue(), '92')
    await press('Undo')
    await press('Undo')
    assert.deepEqual(await snapshot(page), original)
    await press('Sens0R')
    assert.equal(await page.locator('.sensors [data-meter]').count(), 6)
    assert.ok(await edit(page, 'Share tab audio').isVisible())
    await press('Close Sens0R')
    if (!(await page.locator('.sculpt').isVisible())) await press('Light sculptor')
    await model.selectOption({ label: 'Signal break' })
    const switched = await snapshot(page)
    assert.deepEqual(switched.scene, { ...original.scene, model: 4 })
    await press('Undo')
    assert.equal(await model.inputValue(), '0')
    await press('Redo')
    assert.equal(await model.inputValue(), '4')
    await strength.fill('0')
    await look.selectOption('2')
    assert.equal(await strength.inputValue(), '0')
    assert.equal(await model.inputValue(), '4')
    await press('Fractals')
    await press('Burning ship')
    await field(page, 'Zoom').fill('175')
    assert.equal((await snapshot(page)).scene.zoom, 175)
    await press('Video FX')
    for (const option of ['Load video', 'Camera', 'Tab video'])
      assert.ok(await edit(page, option).isVisible())
    await field(page, 'Glitch & Bash').selectOption({ label: 'Loose tracking' })
    await field(page, 'Analog rack').selectOption({ label: 'Broken Broadcast' })
    await field(page, 'Toaster').selectOption({ label: 'Color spiral' })
    assert.equal(await page.locator('.sculpt').evaluate(el => el.scrollWidth <= el.clientWidth + 1), true)
    await press('Sculpt')
    await edit(page, 'Explorer').click()
    assert.equal(await page.locator('.tree [data-key]').count(), 20)
    assert.equal(await page.locator('.tree').getByLabel('Music model', { exact: true }).inputValue(), '4')
    if (!mobile) {
      await press('Reveal Glitch & Bash')
      assert.equal(await field(page, 'Glitch & Bash').evaluate(el => el.matches(':focus')), true)
      await press('Reveal Twist')
    }
    const entry = page.locator('.tree').getByLabel('Twist exact', { exact: true })
    await entry.fill('-39')
    await entry.press('Enter')
    assert.equal(await twist.inputValue(), '-39')
    await edit(page, 'Reveal Twist').click()
    assert.equal(await twist.evaluate(e => e.matches(':focus')), true)
    if (mobile) await edit(page, 'Explorer').tap()
    await edit(page, 'Close Explorer').click()
    await edit(page, 'Pin this look locally').click()
    const saved = await snapshot(page)
    assert.equal(saved.pins.length, 1)
    await page.reload()
    await page.locator('#play:enabled').waitFor()
    assert.equal(await twist.inputValue(), '-39')
    assert.equal(await strength.inputValue(), '0')
    assert.equal(await model.inputValue(), '4')
    assert.equal(await look.inputValue(), pin)
    assert.deepEqual((await snapshot(page)).scene, saved.scene)
    assert.deepEqual(
      [saved.scene.bash, saved.scene.rack, saved.scene.toaster, saved.scene.fractal],
      [2, 1, 2, 3],
    )
    await strength.fill('80')
    assert.equal(await look.inputValue(), pin)
    if (mobile) {
      await edit(page, 'Volume').tap()
      await page.getByLabel('Playback volume').fill('24')
      await edit(page, 'Volume').tap()
      await edit(page, 'Close Light sculptor').tap()
      if (width === 320) {
        await page.waitForTimeout(200)
        const still = await pixels(stage)
        await page.waitForTimeout(200)
        assert.deepEqual(await pixels(stage), still)
      }
      await edit(page, 'Light sculptor').tap()
      assert.equal(await twist.inputValue(), '-39')
    } else {
      const slider = field(page, 'Trails')
      const start = await slider.inputValue()
      await slider.scrollIntoViewIfNeeded()
      const box = await slider.boundingBox()
      await page.mouse.move(box.x + 16, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width - 15, box.y + box.height / 2, { steps: 5 })
      await page.mouse.up()
      assert.notEqual(await slider.inputValue(), start)
      await edit(page, 'Undo').click()
      assert.equal(await slider.inputValue(), start)
      // Freeze the same frame. Each pass changes its pixels and each mix
      // at zero yields the exact dry input, even with a program selected.
      await press('Hold picture')
      await look.selectOption({ label: 'Solar wind' })
      const dry = await pixels(stage)
      await press('Fractals')
      const seen = new Set([dry.signature])
      for (const name of ['Spiral', 'Seahorse', 'Burning ship', 'Triptych', 'Glass']) {
        await press(name)
        const frame = await pixels(stage)
        assert.ok(frame.lit > 35, name)
        seen.add(frame.signature)
      }
      assert.equal(seen.size, 6)
      await press('Next fractal family')
      assert.equal(await field(page, 'Fractal').inputValue(), '6')
      await field(page, 'Fractal').selectOption({ label: 'Nautilus' })
      const near = await pixels(stage)
      await field(page, 'Depth').fill('16')
      assert.equal((await snapshot(page)).scene.depth, 16)
      const far = await pixels(stage)
      assert.ok(far.lit > 35)
      assert.notEqual(near.signature, far.signature)
      if (process.env.SDK_PICTURES)
        await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'phosphor-dive.png') })
      await field(page, 'Fractal mix').fill('0')
      assert.deepEqual(await pixels(stage), dry)
      await press('Video FX')
      for (const [label, program, mix] of [
        ['Glitch & Bash', 'Packet rain', 'Bash mix'],
        ['Analog rack', 'Broken Broadcast', 'Analog mix'],
        ['Toaster', 'Poster paint', 'Toaster mix'],
      ]) {
        await field(page, label).selectOption({ label: program })
        assert.notEqual((await pixels(stage)).signature, dry.signature, program)
        await field(page, mix).fill('0')
        assert.deepEqual(await pixels(stage), dry)
      }
      await press('Sculpt')
      await look.selectOption(pin)
      await press('Hold picture')
      await edit(page, 'Play').click()
      await playback(page).waitFor()
      await page.waitForFunction(
        () =>
          document.querySelector('phosphor-studio').shadowRoot.querySelector('#wave input').valueAsNumber >
          0.3,
      )
      for (const selector of ['.meters .bar i', '.meters .edge']) {
        await page.waitForFunction(selector => {
          const root = document.querySelector('phosphor-studio').shadowRoot
          return [...root.querySelectorAll(selector)].some(
            el => new DOMMatrix(getComputedStyle(el).transform).a > 0.01,
          )
        }, selector)
      }
      const stored = await snapshot(page)
      const cursor = page.getByLabel('Seek')
      const prior = Number(await cursor.inputValue())
      for (const name of [
        'Julia glass',
        'Kick test',
        'Colour organ',
        'Afterimage',
        'Undertow',
        'Classic',
        'Flywheel',
        'Switchback',
        'Echo line',
        'Signal break',
        'Stereo glass',
      ]) {
        await model.selectOption({ label: name })
        assert.equal(await playback(page).isVisible(), true)
        assert.deepEqual((await snapshot(page)).scene, {
          ...stored.scene,
          model: Number(await model.inputValue()),
        })
      }
      assert.ok(Number(await cursor.inputValue()) > prior)
      await page.getByLabel('Seek').fill('13')
      await edit(page, 'Hold picture').click()
      await page.waitForTimeout(120)
      const held = await pixels(stage)
      const clock = page.getByLabel('Seek')
      const at = Number(await clock.inputValue())
      assert.ok(at >= 13)
      await page.waitForTimeout(250)
      assert.deepEqual(await pixels(stage), held)
      assert.ok(Number(await clock.inputValue()) > at)
      await edit(page, 'Hold picture').click()
      for (const i of [
        0, 1, 2, 3, 4, 5, 6, 7, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34,
        35, 36, 37, 38, 39, 40, 41, 42, 43,
      ]) {
        await look.selectOption(String(i))
        await page.waitForTimeout(620)
        const frame = await pixels(stage)
        assert.ok(frame.lit > 40)
        assert.notEqual(frame.signature, held.signature)
        assert.ok(await playback(page).isVisible())
        if (process.env.SDK_PICTURES)
          await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'phosphor-look-' + i + '.png') })
      }
      await edit(page, 'Close Light sculptor').click()
      const unchanged = await snapshot(page)
      await page.mouse.click(420, 300)
      assert.deepEqual(await snapshot(page), unchanged)
      assert.ok(await playback(page).isVisible())
      await edit(page, 'Full screen').click()
      await page.locator('#leave').click()
      await playback(page).click()
      await page
        .locator('#recording')
        .setInputFiles({ name: 'broken.wav', mimeType: 'audio/wav', buffer: Buffer.from('broken') })
      await page.getByRole('alert').waitFor()
      assert.ok(await edit(page, 'Play').isEnabled())
      await page.locator('#recording').setInputFiles('examples/phosphor/afterglow.mp3')
      await page.getByText('afterglow.mp3', { exact: true }).waitFor()
      await edit(page, 'Restore demo track').click()
      await page.getByText('Demo track', { exact: true }).waitFor()
      // Exercise the real MediaStream and detector in a muted browser.
      // Only the system picker is stubbed. No input device or site is opened.
      await page.evaluate(() => {
        const clock = new AudioContext()
        const oscillator = clock.createOscillator()
        oscillator.frequency.value = 85
        oscillator.start()
        window.choice = 'cancel'
        Object.defineProperty(navigator.mediaDevices, 'getDisplayMedia', {
          configurable: true,
          value: async options => {
            if (options.systemAudio !== 'exclude' || options.video.displaySurface !== 'browser')
              throw Error('Expected tab capture')
            if (window.choice === 'cancel') throw new DOMException('Declined', 'NotAllowedError')
            await clock.resume()
            const dest = clock.createMediaStreamDestination()
            const quiet = clock.createGain()
            quiet.gain.value = 0.003
            oscillator.connect(quiet).connect(dest)
            window.sourceGain = quiet.gain
            const [sound] = dest.stream.getAudioTracks()
            window.sound = sound
            window.videoStopped = false
            const video = {
              getSettings: () => ({ displaySurface: window.choice }),
              stop: () => {
                window.videoStopped = true
              },
            }
            return {
              getTracks: () => [video, sound],
              getVideoTracks: () => [video],
              getAudioTracks: () => [sound],
            }
          },
        })
      })
      await edit(page, 'Play').click()
      await playback(page).waitFor()
      await press('Listen to tab')
      await page.getByRole('alert').waitFor()
      assert.ok(await playback(page).isEnabled())
      await page.evaluate(() => {
        window.choice = 'window'
      })
      await press('Listen to tab')
      await page.waitForFunction(() => window.videoStopped && window.sound.readyState === 'ended')
      assert.ok(await playback(page).isEnabled())
      await page.evaluate(() => {
        window.choice = 'browser'
      })
      await edit(page, 'Light sculptor').click()
      await press('Listen to tab')
      await edit(page, 'Stop listening').waitFor()
      assert.ok(await page.evaluate(() => window.videoStopped && window.sound.readyState === 'live'))
      assert.equal(await page.locator('#wave').count(), 0)
      const boost = page.getByLabel('Visual boost', { exact: true })
      assert.equal(await boost.inputValue(), '0')
      await page.getByText(/-5[01] dBFS/).waitFor()
      const response = () =>
        page.locator('#tab-response').evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)
      assert.ok((await response()) < 0.1)
      await boost.press('End')
      assert.equal(await boost.inputValue(), '42')
      assert.equal(await page.evaluate(() => localStorage.getItem('phosphor.tabBoost.v1')), '42')
      await page.waitForFunction(() => {
        const el = document.querySelector('phosphor-studio').shadowRoot.querySelector('[data-meter=bass]')
        return new DOMMatrix(getComputedStyle(el).transform).a > 0.5
      })
      assert.ok((await response()) > 0.5)
      assert.ok(await page.evaluate(() => Math.abs(window.sourceGain.value - 0.003) < 1e-6))
      assert.match(await page.locator('#input-db').textContent(), /-5[01] dBFS/)
      if (process.env.SDK_PICTURES)
        await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'phosphor-boost.png') })
      const previousLook = await snapshot(page)
      await press('Clear look')
      assert.equal(await boost.inputValue(), '42')
      assert.equal(await page.evaluate(() => window.sound.readyState), 'live')
      assert.equal((await snapshot(page)).scene.model, previousLook.scene.model)
      await press('Undo')
      assert.deepEqual(await snapshot(page), previousLook)
      await press('Sens0R')
      const sensitivity = page.getByLabel('Sens0R boost', { exact: true })
      assert.equal(await sensitivity.inputValue(), '42')
      await sensitivity.fill('21')
      assert.equal(await boost.inputValue(), '21')
      if (process.env.SDK_PICTURES)
        await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'phosphor-sensors.png') })
      await press('Close Sens0R')
      await press('Reset visual boost')
      assert.equal(await boost.inputValue(), '0')
      await press('Stop listening')
      assert.equal(await page.evaluate(() => window.sound.readyState), 'ended')
      assert.ok(await edit(page, 'Play').isEnabled())
      await press('Listen to tab')
      await edit(page, 'Stop listening').waitFor()
      await page.evaluate(() => window.sound.dispatchEvent(new Event('ended')))
      await edit(page, 'Play').waitFor()
      assert.equal(await page.evaluate(() => window.sound.readyState), 'ended')
      // Capture a generated test card, never an actual user device. Record
      // the same canvas to exercise decoding as well as real video tracks.
      await press('Hold picture')
      await look.selectOption({ label: 'Solar wind' })
      await press('Video FX')
      const originalCard = await pixels(stage)
      await page.evaluate(() => {
        const image = document.createElement('canvas')
        image.width = 256
        image.height = 144
        const c = image.getContext('2d')
        window.card = () => {
          const stream = image.captureStream(24)
          const [track] = stream.getVideoTracks()
          window.pictureTrack = track
          const draw = () => {
            c.fillStyle = '#ed1937'
            c.fillRect(0, 0, 256, 144)
            c.fillStyle = '#14c7ea'
            c.fillRect(36, 30, 75, 84)
            c.fillStyle = '#faed58'
            c.beginPath()
            c.arc(182, 72, 39, 0, 2 * Math.PI)
            c.fill()
            if (track.readyState === 'live') requestAnimationFrame(draw)
          }
          draw()
          return stream
        }
        Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
          configurable: true,
          value: async options => {
            window.cameraRequest = options
            return window.card()
          },
        })
        Object.defineProperty(navigator.mediaDevices, 'getDisplayMedia', {
          configurable: true,
          value: async options => {
            window.tabRequest = options
            const stream = window.card()
            window.pictureTrack.getSettings = () => ({ displaySurface: window.choice })
            return stream
          },
        })
      })
      await press('Camera')
      const mix = field(page, 'Video mix')
      await mix.waitFor()
      assert.deepEqual(await page.evaluate(() => window.cameraRequest), { video: true, audio: false })
      await mix.fill('0')
      assert.deepEqual(await pixels(stage), originalCard)
      await mix.fill('100')
      const card = await pixels(stage)
      assert.notEqual(card.signature, originalCard.signature)
      assert.ok(card.lit > 1900)
      await press('Fractals')
      await press('Spiral')
      const spiral = await pixels(stage)
      assert.notEqual(spiral.signature, card.signature)
      await field(page, 'Fractal').selectOption({ label: 'Porthole' })
      const trapped = await pixels(stage)
      assert.notEqual(trapped.signature, card.signature)
      assert.notEqual(trapped.signature, spiral.signature)
      if (process.env.SDK_PICTURES)
        await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'phosphor-trap.png') })
      await field(page, 'Fractal mix').fill('0')
      assert.deepEqual(await pixels(stage), card)
      await press('Video FX')
      await field(page, 'Analog rack').selectOption({ label: 'Broken Broadcast' })
      assert.notEqual((await pixels(stage)).signature, card.signature)
      if (process.env.SDK_PICTURES)
        await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'phosphor-card.png') })
      await field(page, 'Analog mix').fill('0')
      await press('Stop video')
      assert.equal(await page.evaluate(() => window.pictureTrack.readyState), 'ended')
      assert.deepEqual(await pixels(stage), originalCard)
      await page.evaluate(() => {
        window.choice = 'window'
      })
      await press('Tab video')
      await page.locator('.feed [role=status]').waitFor()
      assert.equal(await page.evaluate(() => window.pictureTrack.readyState), 'ended')
      await page.evaluate(() => {
        window.choice = 'browser'
      })
      await press('Tab video')
      await mix.waitFor()
      assert.equal(await page.evaluate(() => window.tabRequest.audio), false)
      assert.deepEqual(await pixels(stage), card)
      await page.evaluate(() => window.pictureTrack.dispatchEvent(new Event('ended')))
      await mix.waitFor({ state: 'detached' })
      assert.equal(await page.evaluate(() => window.pictureTrack.readyState), 'ended')
      await page.locator('#clip').evaluate(async picker => {
        const stream = window.card()
        const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' })
        const parts = []
        const stopped = new Promise(resolve => {
          recorder.onstop = resolve
        })
        recorder.ondataavailable = e => parts.push(e.data)
        recorder.start()
        await new Promise(resolve => setTimeout(resolve, 520))
        recorder.stop()
        await stopped
        window.pictureTrack.stop()
        const transfer = new DataTransfer()
        transfer.items.add(new File(parts, 'Test card.webm', { type: 'video/webm' }))
        picker.files = transfer.files
        picker.dispatchEvent(new Event('change', { bubbles: true }))
      })
      await page.getByText('Test card.webm', { exact: true }).waitFor()
      assert.ok((await pixels(stage)).lit > 1700)
      await press('Hold picture')
      await press('Fade')
      await page.waitForFunction(
        () =>
          document.querySelector('phosphor-studio').shadowRoot.querySelector('.feed [type=range]').value ===
          '0',
      )
      await press('Stop video')
      await page.locator('.outgoing summary').click()
      // Fail before negotiation. No network access, keys or real service.
      await page.evaluate(() => {
        window.RTCPeerConnection = class {
          constructor() {
            throw Error('Offline fixture')
          }
        }
      })
      const secret = page.getByLabel('Twitch stream key')
      await secret.fill('offline-fixture')
      await press('Go live on Twitch')
      await page.locator('.outgoing [role=status]').waitFor()
      assert.equal(await secret.inputValue(), '')
      assert.ok(!JSON.stringify(await snapshot(page)).includes('offline-fixture'))
    }
    if (width === 320) {
      const old = { form: 0, palette: 1, twist: 47, fold: 73, trail: 51, drift: 35 }
      await page.evaluate(old => {
        localStorage.removeItem('phosphor.scene.v2')
        localStorage.setItem(
          'phosphor.scene.v1',
          JSON.stringify({ scene: { ...old, bass: 0, mid: 62, high: 73 }, pins: [old] }),
        )
      }, old)
      await page.reload()
      await page.locator('#play:enabled').waitFor()
      assert.equal(await model.inputValue(), '6')
      assert.equal(await twist.inputValue(), '47')
      assert.equal(await look.inputValue(), pin)
      await look.selectOption('0')
      assert.deepEqual((await snapshot(page)).classic, [0, 62, 73])
      await page.reload()
      await page.locator('#play:enabled').waitFor()
      await look.selectOption(pin)
      assert.equal(await twist.inputValue(), '47')
      assert.deepEqual((await snapshot(page)).classic, [0, 62, 73])
    }
    assert.deepEqual(errors, [])
    console.log('Phosphor passed offline at', width)
    await page.close()
  }
}
