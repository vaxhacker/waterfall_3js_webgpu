import { launchChrome } from './launch-chrome.mjs'
import { strict as assert } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { explorerRows } from './explorer-rows.mjs'

// Exercise a fresh browser profile. This never connects to an existing tab.
export async function smokeTest(url) {
  const tour = process.argv.includes('--tour')
  const toaster = process.argv.includes('--toaster')
  const firstVisit = process.argv.includes('--first-visit')
  const phone = process.argv.includes('--phone')
  const paste = process.argv.includes('--paste')
  if (paste && process.platform !== 'linux') throw Error('Cross-tab paste requires isolated headless Linux')
  const controlsOnly = process.argv.includes('--controls')
  const studioTest = process.argv.includes('--studio')
  const fakeMic = resolve('.cache/mic-tone.wav')
  if (studioTest) {
    // Chrome's built-in beeps can fall between two consecutive samples
    // on a slow software renderer. Use a continuous loop for this meter.
    const { toneFile } = await import('./sidechain-browser.mjs')
    await mkdir('.cache', { recursive: true })
    await writeFile(fakeMic, toneFile())
  }
  const browser = await launchChrome({
    channel: 'chrome',
    headless: true,
    // Playwright hides every scroll bar. One of the window checks is about them.
    ...(process.argv.includes('--windows') ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {}),
    ...(paste ? { env: { ...process.env, DISPLAY: '', WAYLAND_DISPLAY: '' } } : {}),
    args: [
      ...(paste ? ['--ozone-platform=headless'] : []),
      ...(studioTest
        ? ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-file-for-fake-audio-capture=' + fakeMic]
        : []),
      '--enable-unsafe-webgpu',
      '--use-angle=swiftshader',
      '--use-vulkan=swiftshader',
      '--enable-features=Vulkan',
    ],
  })
  try {
    const page = await browser.newPage({
      hasTouch: phone || process.argv.includes('--probe'),
      isMobile: phone,
      deviceScaleFactor: phone ? 2 : 1,
      reducedMotion: tour || firstVisit ? 'no-preference' : 'reduce',
      viewport: phone ? {width:390,height:844} : tour || firstVisit ? { width: 820, height: 556 } : { width: 1440, height: 900 },
    })
    // SwiftShader may spend tens of seconds finishing a single frame on CI.
    page.setDefaultTimeout(toaster ? 240000 : 120000)
    const errors = []
    page.on('pageerror', (error) => {
      errors.push(error.message)
      console.error(error.message)
    })
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text())
        console.error(msg.text())
      }
    })
    page.on('crash', () => console.error('Browser renderer crashed'))
    page.on('requestfailed', (r) => console.log(r.url(), r.failure()))
    // Exercise the new-visitor path separately in the cold startup test.
    // Most interaction tests start from the returning visitor’s quiet scene.
    if (phone) {
      await (await import('./phone-browser.mjs')).checkPhone(page)
      assert.deepEqual(errors, [])
      return
    }
    if (firstVisit) {
      await (await import('./tour-entry.mjs')).checkTourEntry(page, url)
      assert.deepEqual(errors, [])
      return
    }
    const limits = process.argv.includes('--limits')
    const historyTest = process.argv.includes('--history')
    // Chrome can drop sessionStorage on a file: reload. Keep the same
    // offline HTML and give the tab a stable origin for the reload checks.
    if ((limits || historyTest) && url.startsWith('file:')) {
      url = await (await import('./device-limits.mjs')).serveOffline(page, url)
    }
    if (historyTest) {
      const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 720 } })
      const { checkHistoryReload, checkHistorySessions, checkHistoryStart } = await import('./history-window.mjs')
      await checkHistoryReload(context, url, { drawn: false })
      await checkHistoryStart(browser, url)
      await checkHistorySessions(browser, url)
      console.log('History after a reload passed')
      return
    }
    await page.goto(url, { timeout: toaster ? 120000 : 10000 })
    const library = process.argv.includes('--library')
    const captureMode = process.argv.includes('--capture')
    const optics = process.argv.includes('--optics')
    const orrery = process.argv.includes('--orrery')
    const skybox = process.argv.includes('--skybox')
    const bash = process.argv.includes('--bash')
    const textures = process.argv.includes('--textures')
    const bench = process.argv.includes('--benchmark')
    const pictures = process.argv.includes('--pictures')
    const desktop = process.argv.includes('--desktop')
    const crossfader = process.argv.includes('--crossfader')
    const skins = process.argv.includes('--skins')
    const links = process.argv.includes('--links')
    const windows = process.argv.includes('--windows')
    const probe = process.argv.includes('--probe')
    const photo = process.argv.includes('--photo')
    const sessions = process.argv.includes('--sessions')
    const color = process.argv.includes('--color')
    const compact =
      color ||
      sessions ||
      photo ||
      limits ||
      windows ||
      probe ||
      paste ||
      links ||
      pictures ||
      skins ||
      toaster ||
      crossfader ||
      desktop ||
      studioTest ||
      bench ||
      captureMode ||
      library ||
      orrery ||
      skybox ||
      textures ||
      bash ||
      optics ||
      tour ||
      process.argv.includes('--music-live') ||
      process.argv.includes('--source-windows') ||
      process.argv.includes('--actions') ||
      process.argv.includes('--compact')
    if (compact) {
      // Keep the full desktop UI while limiting raster cost on the software adapter.
      await page.locator('cascade-lab').evaluate((root) => {
        const surface = root.shadowRoot.querySelector('canvas')
        surface.style.cssText = 'width:25vw;height:25vh;transform:scale(4);transform-origin:top left'
        root.shadowRoot.querySelector('[aria-label="Pause"]').click()
      })
    }
    await mkdir('.cache', { recursive: true })
    const button = (name) => page.getByRole('button', { name, exact: true })
    // Explorer is closed when the app opens.
    const showExplorer = async () => {
      const explorer = explorerRows(page)
      if (!(await explorer.el.isVisible())) await button('Explorer').click()
      await explorer.search.waitFor()
      return explorer
    }
    await page
      .locator('.stats')
      .getByText(/WebGPU|Preview/)
      .waitFor(toaster ? { timeout: 600000 } : {})
    assert.match(await page.locator('.stats').innerText(), /WebGPU/, await page.locator('body').innerText())
    console.log('First frame', await page.locator('.stats').innerText())
    assert.deepEqual(
      await page.locator('cascade-lab').evaluate(host => host.desktop.apps.map(app => app.id)),
      [],
      'The regular simulator should start without SDK desktop extensions',
    )
    if (textures) {
      await (await import('./texture-browser.mjs')).checkTextureBrowser(page)
      assert.deepEqual(errors, [])
      return
    }
    if (bash) {
      await (await import('./bash-browser.mjs')).checkBashBrowser(page)
      assert.deepEqual(errors, [])
      return
    }
    if (orrery || skybox) {
      if (skybox) await (await import('./skybox-browser.mjs')).checkSkyboxBrowser(page)
      else await (await import('./orrery-browser.mjs')).checkOrreryBrowser(page)
      const fixture = 'https://cascade.test/'
      await page.route(fixture, route => route.fulfill({ contentType: 'text/html', body: '<body></body>' }))
      await page.goto(fixture)
      if (skybox) await (await import('./skybox-gpu.mjs')).checkSkyboxGPU(page)
      else await (await import('./orrery-gpu.mjs')).checkOrreryGPU(page)
      assert.deepEqual(errors, [])
      return
    }
    if (photo || sessions) {
      if (photo) await (await import('./photo-browser.mjs')).checkPhoto(page)
      if (sessions) await (await import('./macro-sessions-browser.mjs')).checkSessions(page)
      assert.deepEqual(errors, [])
      return
    }
    if (pictures) {
      await (await import('./pictures.mjs')).checkPictures(page)
      assert.deepEqual(errors, [])
      return
    }
    if(limits) {
      await (await import('./device-limits.mjs')).checkDeviceLimits(page)
      assert.deepEqual(errors, [])
      return
    }
    if (process.argv.includes('--source-windows')) {
      await (await import('./source-windows.mjs')).checkSourceWindows(page)
      assert.deepEqual(errors, [])
      return
    }
    if (process.argv.includes('--music-live')) {
      await (await import('./actions.mjs')).checkMusicWindow(page)
      assert.deepEqual(errors, [])
      return
    }
    if (process.argv.includes('--actions')) {
      await (await import('./actions.mjs')).checkActions(page)
      assert.deepEqual(errors, [])
      return
    }
    if (color) {
      await (await import('./color-browser.mjs')).checkColorWindow(page)
      assert.deepEqual(errors, [])
      return
    }
    if (probe) {
      await (await import('./probe-browser.mjs')).checkLiveProbe(page)
      assert.deepEqual(errors, [])
      return
    }
    if (windows) {
      await (await import('./studio-windows.mjs')).checkStudioWindows(page)
      assert.deepEqual(errors, [])
      return
    }
    if (paste) {
      await (await import('./paste.mjs')).pasteTest(page)
      assert.deepEqual(errors, [])
      return
    }
    if (links) {
      await (await import('./links.mjs')).linksTest(page, showExplorer)
      assert.deepEqual(errors, [])
      return
    }
    if (skins) {
      await showExplorer()
      await (await import('./desktops.mjs')).verifyDesktops(page)
      assert.deepEqual(errors, [])
      return
    }
    if (toaster) {
      await (await import('./toaster-browser.mjs')).checkToaster(page)
      assert.deepEqual(errors, [])
      return
    }
    if (crossfader) {
      await (await import('./crossfader.mjs')).crossfaderTest(page, showExplorer)
      assert.deepEqual(errors, [])
      return
    }
    if (desktop) {
      const current = page.locator('.scene')
      const original = await current.innerText()
      assert.ok(original.trim())
      const opener = button('Keyboard shortcuts (?)')
      await opener.press('Enter')
      const help = page.getByRole('dialog', { name: 'Controls', exact: true })
      await help.waitFor()
      assert.ok(await help.evaluate(el => el.matches(':modal:focus-within')))
      for (const key of ['Tab', 'Shift+Tab']) {
        await page.keyboard.press(key)
        assert.ok(await help.evaluate(el => el.matches(':focus-within')), key)
      }
      await help.getByRole('button', { name: 'Changes', exact: true }).press('Enter')
      await page.getByRole('dialog', { name: 'Changes', exact: true }).waitFor()
      await page.keyboard.press('Escape')
      await help.waitFor()
      await page.keyboard.press('Escape')
      await help.waitFor({ state: 'detached' })
      assert.ok(await opener.evaluate(el => el.matches(':focus')))
      const library = page.locator('preset-browser')
      await page.locator('.scene').click()
      const search = library.getByLabel('Search presets')
      await search.fill('Hailstone')
      await search.press('ArrowDown')
      const warning = library.locator('.card:focus').filter({ hasText: 'Hailstone' })
      assert.ok(await warning.evaluate(el => el.matches(':focus') && !!el.querySelector('.warning')))
      assert.ok(await library.evaluate(el => {
        const index = el.shadowRoot.querySelector('.card:focus').closest('.tile').dataset.scene
        return el.inspected === Number(index) && !el.pending && !el.stop
      }), 'Keyboard browsing must keep a scene marked Flashes on its still image')
      await search.fill('runescape')
      assert.equal(await library.locator('.card').count(), 11)
      await search.fill('after dark')
      assert.ok((await library.locator('.card').count()) >= 15)
      assert.equal(await library.locator('.card').filter({ hasText: 'Breakfast at 3 AM' }).count(), 1)
      const tile = library.locator('article canvas[data-time]')
      await (await import('./performance-trace.mjs')).timeLiveTile(button('Live tiles'), tile)
      const first = await tile.evaluate((el) => el.parentElement.dataset.preview)
      await tile.evaluate((el) => Promise.all(el.getAnimations().map((anim) => anim.finished)))
      await page.screenshot({ path: '.cache/rolling.png' })
      await library.locator(`article [data-preview="${first}"] canvas`).waitFor({ state: 'detached' })
      await tile.waitFor()
      assert.notEqual(first, await tile.evaluate((el) => el.parentElement.dataset.preview))
      console.log('Live thumbnail rotation and both library aliases passed')
      await button('Live tiles').click()
      await button('Close scene library').click()
      await button('Choose a tour').click()
      await button('Close tours').click()
      assert.equal(await current.innerText(), original, 'Browsing tours must keep the current scene')
      await page.keyboard.press('f')
      await button('Close tours').waitFor()
      const tourSearch = page.getByLabel('Search tours')
      assert.ok(await tourSearch.evaluate(el => el.matches(':focus')))
      await page.keyboard.type('FSOL')
      assert.equal(await tourSearch.inputValue(), 'FSOL')
      await page.keyboard.press('Escape')
      assert.equal(await tourSearch.inputValue(), '')
      await page.keyboard.press('Escape')
      await button('Close tours').waitFor({ state: 'detached' })
      assert.equal(await current.innerText(), original, 'Browsing tours must keep the current scene')
      console.log('Keyboard tour browsing preserves the current scene')
      await button('Choose a tour').click()
      await page.getByRole('option', { name: 'Midnight desktop', exact: true }).click()
      await button('Present').click()
      await page.locator('.scene span').filter({ hasText: 'Breakfast at 3 AM' }).waitFor()
      await button('Resume tour').waitFor()
      await page.keyboard.press('End')
      await page.locator('.scene span').filter({ hasText: 'Butter Beyond Orion' }).waitFor()
      const follow = page.locator('.tour-actions').getByRole('combobox', { name: 'Follow action' })
      assert.equal(await follow.inputValue(), 'Loop')
      await follow.selectOption('Stop')
      assert.equal(await button('Next cue').isDisabled(), true)
      await follow.selectOption('Loop')
      assert.equal(await button('Next cue').isEnabled(), true)
      await button('Previous cue').click()
      await page.locator('.scene span').filter({ hasText: 'The Night Watchman' }).waitFor()
      await page.getByLabel('Go to cue').selectOption({ index: 3 })
      await page.locator('.scene span').filter({ hasText: 'Rose Plotter' }).waitFor()
      await page.keyboard.press('Escape')
      await button('Exit presentation').waitFor({ state: 'detached' })
      await button('Resume tour').click()
      await button('Hold tour').click()
      await button('Stop tour').click()
      // In FELIS the dialogs live several shadow roots below the shell.
      // Synthetic shortcuts exercise the composed path without writing the clipboard.
      await page.locator('cascade-lab').evaluate(el => el.openInstrument('felis'))
      const felis = page.locator('studio-window#felis')
      for (const name of [/^Browse all \d+ coats/, /^Film$/]) {
        await felis.getByRole('button', { name }).click()
        const dialog = felis.locator('dialog[open]')
        const intercepted = await dialog.getByRole('button', { name: 'Close', exact: true }).evaluate(el =>
          ['z', 'y', 'c'].filter(key => !el.dispatchEvent(new KeyboardEvent('keydown', {
            key, ctrlKey: true, bubbles: true, cancelable: true, composed: true,
          }))))
        assert.deepEqual(intercepted, [])
        await page.keyboard.press('Escape')
        await dialog.waitFor({ state: 'hidden' })
      }
      await felis.getByRole('button', { name: /^Close FELIS/ }).click()
      assert.deepEqual(errors, [])
      console.log('Manual presentation, cue jump, previous, hold and return passed')
      return
    }
    if (studioTest) {
      const app = page.locator('cascade-lab')
      await page.screenshot({ path: '.cache/sim-dashboard.png' })
      await button('Randomize (X)').click()
      const studio = page.locator('scene-studio')
      await studio.getByLabel('Seed').fill('Seattle')
      await studio.getByRole('button', { name: 'Remix', exact: true }).click()
      await page.screenshot({ path: '.cache/random.png' })
      await studio.getByRole('button', { name: 'Coherent', exact: true }).click()
      await studio.getByLabel('Recipe').hover()
      await page.getByRole('tooltip').waitFor({ timeout: 3000 })
      await studio.getByRole('button', { name: 'Close', exact: true }).click()
      await button('Splash').press('ArrowDown')
      await page.getByLabel('Splash patterns preset', { exact: true }).selectOption({ label: 'Lotus' })
      assert.equal(await app.evaluate((el) => el.lab.settings.burstJets), 12)
      await button('Test burst').click()
      assert.ok(await app.evaluate((el) => el.lab.sim.bodies.length > 50))
      await button('Close Splash').click()
      await (await import('./mic-controls.mjs')).checkMicControls(page)
      await (await import('./app-launcher.mjs')).launcher(page.locator('cascade-lab')).choose('mixer')
      // A quiet drone is hidden by the Active filter. Its power switch lives
      // in the selected channel's signal chain.
      await page.getByLabel('Mixer sources', { exact: true }).selectOption('All')
      await page.getByRole('group', { name: 'Drone channel', exact: true })
        .getByRole('button', { name: 'Select Drone channel', exact: true }).click()
      const drone = page.getByRole('switch', { name: 'Drone source', exact: true })
      if (await drone.getAttribute('aria-checked') !== 'true') await drone.click()
      assert.ok(await app.evaluate((el) => el.lab.settings.audioPad > 0))
      const masterPower = page.getByRole('switch', { name: 'Master audio', exact: true })
      await masterPower.click()
      await page.waitForFunction(() => document.querySelector('cascade-lab').lab.audio.state === 'running')
      await masterPower.click()
      await page.screenshot({ path: '.cache/sim-audio.png' })
      await button('Close Channel mixer').click()
      console.log('Seeded studio, splash, fake mic, silent WAV input and drone playback passed')
      await (await import('./app-launcher.mjs')).launcher(page.locator('cascade-lab')).choose('dryft')
      const dryft = page.locator('dryft-studio')
      await dryft.getByRole('button', { name: 'Presets', exact: true }).click()
      await dryft.getByRole('button', { name: 'Firestorm preset', exact: true }).click()
      assert.equal(await app.evaluate((el) => el.lab.settings.cinders), 690)
      await button('Close DRYFT').click()
      await button('Advance one step (.)').click()
      await (await showExplorer()).open('World › Campfire & steam')
      await button('Douse fire').click()
      assert.ok(await app.evaluate((el) => el.lab.sim.quench.out))
      await button('Relight').click()
      assert.ok(await app.evaluate((el) => !el.lab.sim.quench.out))
      console.log('Dousing and relighting the campfire passed')
      assert.deepEqual(errors, [])
      return
    }
    if (bench) {
      await (await import('./display.mjs')).checkDisplay(page)
      const meter = page.locator('score-panel')
      await button('Performance').click()
      await meter.getByLabel('Target FPS').selectOption('60')
      assert.equal(await meter.evaluate((el) => el.lab.governor.target), 60)
      await meter.getByRole('tab', { name: 'Benchmark' }).click()
      await meter.getByLabel('Test resolution').selectOption('Quick check')
      await meter.getByRole('button', { name: 'Run test' }).click()
      const report = meter.getByRole('button', { name: 'Download results' })
      await report.waitFor({ timeout: 210000 })
      const [download] = await Promise.all([page.waitForEvent('download'), report.click()])
      await download.saveAs('.cache/score.json')
      const { readFile } = await import('node:fs/promises')
      const stats = JSON.parse(await readFile('.cache/score.json', 'utf8'))
      assert.equal(stats.scenes.length, 3)
      assert.ok(stats.adapter)
      assert.equal(stats.display, 'SDR')
      assert.equal(typeof stats.gpuTimestamps, 'boolean')
      assert.ok(stats.scenes.every((s) => s.count >= 2 && s.fps > 0))
      await meter.getByRole('tab', { name: 'Monitor' }).click()
      await meter.getByRole('button', { name: 'Show monitor' }).click()
      await page.locator('.scene').getByText('Hidden Sanctuary', { exact: true }).waitFor()
      await (await import('./performance-trace.mjs')).checkFrameTrace(page, meter, stats)
      await button('Hide performance monitor').click()
      console.log(
        'Benchmarked all scenes, restored snapshot',
        stats.scenes.map((s) => s.gpu.length),
      )
      assert.deepEqual(errors, [])
      return
    }
    if (captureMode) {
      if (!process.argv.includes('--pin')) {
        await button('Record video').click()
        const recorder = page.locator('clip-recorder')
        // SwiftShader may take several seconds per frame on a busy host.
        // End the clip with Stop once physics advances, before its wall timer.
        await recorder.getByLabel('Length (seconds)').fill('180')
        await recorder.getByRole('button', { name: 'Start recording' }).click()
        await page.waitForFunction(() => document.querySelector('cascade-lab').lab.sim.time > 0.38, null, {
          timeout: 150000,
        })
        await button('Stop recording').click()
        const save = recorder.getByRole('link', { name: 'Save video' })
        await save.waitFor({ timeout: 20000 })
        const [download] = await Promise.all([page.waitForEvent('download'), save.click()])
        await download.saveAs('.cache/test-clip.webm')
        const video = recorder.locator('video')
        await video.evaluate((el) => el.play())
        await page.waitForFunction(
          () =>
            document
              .querySelector('cascade-lab')
              .shadowRoot.querySelector('clip-recorder')
              .shadowRoot.querySelector('video')?.currentTime > 0.05,
        )
        await (await import('./animated-browser.mjs')).checkAnimatedExport(page, recorder, 'gif')
        await button('Close video export').click()
        console.log('Recorded and played exported video', download.suggestedFilename())
        await button('Resume').click()
        await button('Instant replay').click()
        const replay = page.locator('instant-replay')
        await button('Enable replay').click()
        const buffer = replay.getByLabel('Replay buffer')
        await buffer.waitFor()
        await page.keyboard.press('3')
        await page.mouse.click(562, 454)
        await page.waitForFunction(
          () =>
            document
              .querySelector('cascade-lab')
              .shadowRoot.querySelector('instant-replay')
              .shadowRoot.querySelector('flow-progress')?.value >= 2,
          null,
          { timeout: 90000 },
        )
        await page.keyboard.press('u')
        const link = replay.getByRole('link', { name: 'Save replay' })
        await link.waitFor({ timeout: 30000 })
        const videoClip = replay.locator('video')
        await videoClip.evaluate((video) => video.play())
        await replay.getByLabel('Replay speed').selectOption('0.25')
        assert.equal(await videoClip.evaluate((video) => video.playbackRate), 0.25)
        await replay.getByLabel('Replay position').press('Home')
        await replay.getByRole('button', { name: 'Restart replay' }).click()
        const [retained] = await Promise.all([page.waitForEvent('download'), link.click()])
        await retained.saveAs('.cache/retained.webm')
        await (await import('./animated-browser.mjs')).checkAnimatedExport(page, replay, 'apng')
        await button('Back to live').click()
        await page.keyboard.press('1')
        await button('Pause').click()
        console.log('Replay capture, speed, seek, restart, export and return passed')
      }
      await button('Probe').click()
      await page.mouse.click(510, 452)
      const probe = page.locator('scene-probe')
      await probe.getByRole('region', { name: 'Pinned scene probe' }).waitFor()
      const hex = await probe.locator('.reading b').innerText()
      assert.match(hex, /^#[0-9a-f]{6}$/i)
      assert.equal(await page.locator('color-console').count(), 0)
      await page.screenshot({ path: '.cache/probe-check.png' })
      await probe.getByRole('button', { name: 'Close probe' }).click()
      await probe.waitFor({ state: 'detached' })

      // The destination owns the transfer. Sampling alone cannot modify a
      // global tint or open another studio.
      await page.keyboard.press('g')
      const color = page.locator('color-console')
      await color.getByRole('tab', { name: 'Tints' }).click()
      await color.getByLabel('Tint destination').selectOption('Water')
      assert.equal((await color.evaluate((el) => el.sample)).toLowerCase(), hex.toLowerCase())
      await color.getByLabel('Water HEX').fill(hex)
      await page.waitForFunction(() => document.querySelector('cascade-lab').lab.settings.tintWaterAmount > 0)
      await color.getByRole('radio', { name: 'Lagoon swatch' }).click()
      await page.screenshot({ path: '.cache/grade-pin.png' })
      await page.keyboard.press('Escape')
      await color.waitFor({ state: 'detached' })
      console.log('Pinned sample, transferred from Color and graded the water')
      await page.locator('.scene').press('Enter')
      await page.getByLabel('Search presets').fill('lunar falls')
      await button('Morph to Lunar Falls').press('ArrowDown')
      await page.locator('quick-morph canvas[data-time]').waitFor({ timeout: 90000 })
      await page.screenshot({ path: '.cache/morph-live.png' })
      await page.keyboard.press('Escape')
      console.log('Quick morph GPU preview ready')
      assert.deepEqual(errors, [])
      return
    }
    if (optics) {
      const sample = async () => {
        await page.mouse.move(720, 500)
        await page.locator('scene-probe b').waitFor()
        await page.locator('cascade-lab').evaluate(async (el) => {
          await new Promise(requestAnimationFrame)
          await el.lab.device.queue.onSubmittedWorkDone()
        })
      }
      const apps = (await import('./app-launcher.mjs')).launcher(page.locator('cascade-lab'))
      await apps.choose('liquid')
      const liquid = page.locator('studio-window#liquid')
      await liquid.getByRole('combobox', { name: 'Liquid A', exact: true }).selectOption('Oil')
      await liquid.getByLabel('Oil finish preset', { exact: true }).selectOption('Petrol blue')
      await button('Close Liquid Love').click()
      assert.deepEqual(
        await page
          .locator('cascade-lab')
          .evaluate(({ lab }) => [lab.settings.liquid, lab.settings.filmNm, lab.settings.ior]),
        ['Oil', 277, 1.47],
      )
      await button('Advance one step (.)').click()
      await page.locator('.scene').press('Enter')
      await page.getByLabel('Search presets').press('Enter')
      await page.locator('preset-browser').waitFor({ state: 'detached' })
      const applyOptics = async (name) => {
        await (await showExplorer()).open('Render › Light & time')
        const effect = page.locator('optical-controls')
        await effect.getByLabel('light and time effects preset', { exact: true }).selectOption(name)
        await effect.getByRole('button', { name: 'Apply light and time effects preset', exact: true }).click()
        await button('Close Explorer').click()
      }
      await applyOptics('Afterglow')
      await button('Probe').click()
      await sample()
      await button('Advance one step (.)').click()
      await sample()
      await page.screenshot({ path: '.cache/time-lens.png' })
      await button('Probe').click()
      await applyOptics('Off')
      await apps.choose('textures')
      await page.getByRole('combobox', { name: 'Texture mode' }).click()
      await page.getByRole('option', { name: 'Comic ink', exact: true }).click()
      await page.getByLabel('Texture preset', { exact: true }).selectOption('Risograph')
      await button('Close Textures').click()
      await button('Drop').press('ArrowDown')
      await page.getByLabel('Drop object', { exact: true }).selectOption('Door')
      await button('Close Drop').click()
      await page.mouse.click(660, 610)
      await button('Advance one step (.)').click()
      await button('Probe').click()
      await sample()
      const info = await page.locator('cascade-lab').evaluate((el) => ({
        shape: el.lab.sim.bodies.some((b) => b.kind === 'Door'),
        history: !!el.lab.stage.renderer.history,
        rays: !!el.lab.stage.renderer.sunMap,
        offset: el.lab.settings.misprint,
      }))
      assert.deepEqual(info, { shape: true, history: false, rays: false, offset: 3 })
      assert.deepEqual(errors, [])
      console.log('WebGPU light footprints, history, time lens, probe, risograph and door passed')
      return
    }
    if (tour) {
      await button('Choose a tour').click()
      await button('Play tour').click()
      await page.locator('.scene').getByText('The Emerald Window', { exact: true }).waitFor()
      await button('Stop tour').click()
      await button('Choose a tour').click()
      await page.getByRole('option', { name: 'The Bell of Briarfall', exact: true }).click()
      await button('Play tour').click()
      await page.locator('.scene').getByText('The Silent Bell', { exact: true }).waitFor()
      await button('Stop tour').click()
      console.log('Direct tour and Briarfall passed')
      await page.locator('.scene').press('Enter')
      await page.getByLabel('Search presets').fill('Hidden Sanctuary')
      await page.getByLabel('Search presets').press('Enter')
      await page.locator('.scene').getByText('Hidden Sanctuary', { exact: true }).waitFor()
      // While paused the first scene cuts. Flowing in could take minutes on
      // software WebGPU.
      await button('Pause').click()
      await button('Choose a tour').click()
      await page.getByRole('option', {name: 'In One Breath', exact: true}).click()
      await button('Play tour').click()
      await button('Stop tour').waitFor()
      await button('Hold tour').waitFor()
      // A six-second hold followed by two blended views can be much longer
      // on software WebGPU. Wait for the real clock to move before skipping it.
      await page.waitForFunction(() => document.querySelector('cascade-lab').tour?.elapsedHold > 0.05)
      await button('Next cue').click()
      // A second press lands within a few frames, even if a full
      // software-rendered transition would take minutes.
      if (await page.locator('cascade-lab').evaluate((el) => el.tour?.departing)) await button('Next cue').click()
      await page.locator('.scene span').filter({ hasText: 'Blue Until Morning' }).waitFor()
      await button('Stop tour').click()
      assert.deepEqual(errors, [])
      console.log('Selected tour advances and stops')
      await button('Choose a tour').click()
      const query = page.getByLabel('Search tours')
      for (const [term, title] of [
        ['FSOL', 'Environments'],
        ['Androcell', 'Other Frequencies'],
      ]) {
        await query.fill(term)
        await page.getByRole('option', { name: title, exact: true }).waitFor()
      }
      await query.fill('')
      await button('Edit tour').click()
      await button('Save').click()
      await page.getByText(/Saved .*Opening night.* in this browser/).waitFor({ timeout: 10000 })
      await button('New').click()
      await button('Close Tour Editor').click()
      await button('Choose a tour').click()
      await page.getByRole('option', { name: 'Saved · Opening night', exact: true }).click()
      await button('Play tour').click()
      await page.locator('.scene').getByText('The Emerald Window', { exact: true }).waitFor()
      await button('Stop tour').click()
      await button('Choose a tour').waitFor()
      console.log('Playable tour started and stopped')
      await button('Pause').click()
      const apps = (await import('./app-launcher.mjs')).launcher(page.locator('cascade-lab'))
      for (const [title, look] of [
        ['The Drowned Arcade', 'PlayStation'],
        ['Tithe of Gold', 'Elden Ring'],
      ]) {
        await page.locator('.scene').press('Enter')
        const search = page.getByLabel('Search presets')
        await search.fill(title)
        await search.press('Enter')
        await page.locator('preset-browser').waitFor({ state: 'detached', timeout: 5000 })
        await page.locator('.scene').getByText(title, { exact: true }).waitFor()
        await apps.choose('textures')
        assert.equal(await page.getByRole('combobox', { name: 'Texture mode' }).innerText(), look)
        await button('Close Textures').click()
      }
      await showExplorer()
      for (const width of [811, 1024, 1440, 1490, 1491, 1580]) {
        await page.setViewportSize({ width, height: 800 })
        const panel = await page.locator('studio-window#explorer').boundingBox()
        const readouts = await page.locator('.readouts').boundingBox()
        assert.ok(panel.y + panel.height <= readouts.y, 'Explorer covers readouts at ' + width)
      }
      await button('Close Explorer').click()
      for (const width of [320, 375, 390, 475, 476, 570, 571, 811, 900, 1024, 1251, 1440, 1490, 1491, 1579, 1580]) {
        await page.setViewportSize({ width, height: 800 })
        const chooser = await page.locator('.chooser').boundingBox()
        const utilities = await page.locator('.utilities').boundingBox()
        assert.ok(chooser.x + chooser.width <= utilities.x, 'Chooser overlaps utilities at ' + width)
        const tools = await page.locator('.readouts').boundingBox()
        const neighbor = await page.locator('.dock').boundingBox()
        assert.ok(
          tools.x + tools.width <= neighbor.x || tools.y + tools.height <= neighbor.y,
          'Readout overlap at ' + width,
        )
      }
      assert.deepEqual(errors, [])
      console.log('Game worlds, keyboard search and compact header spacing passed')
      return
    }
    if (!compact) await button('Pause').click()
    const studio = page.locator('scene-studio')
    if (!controlsOnly) {
      await page.screenshot({ path: '.cache/start.png' })
      if (compact && !library) {
        await button('Probe').click()
        await page.mouse.move(551, 454)
        await page.locator('scene-probe b').waitFor({ timeout: 45000 })
        assert.match(await page.locator('scene-probe b').textContent(), /^#[0-9a-f]{6}$/)
        await page.screenshot({ path: '.cache/probe.png' })
        await button('Probe').click()
        await button('Pour').press('ArrowDown')
        await page.getByLabel('Pour patterns preset', { exact: true }).selectOption({label:'Lotus'})
        await button('Continuous pour').click()
        await button('Close Pour').click()
        await button('Stop pour').click()
        await button('Drop').press('ArrowDown')
        await page.getByLabel('Drop object', { exact: true }).selectOption('Door')
        await button('Close Drop').click()
        await button('Orbit').click()
        await button('View / copy scene JSON (J)').click()
        await button('Copy URL').click()
        const link = await studio.getByLabel('Share URL').inputValue()
        assert.match(link, /#scene=1\.[a-zA-Z0-9_-]+$/)
        await button('Apply').click()
        await page.evaluate((url) => (location.hash = new URL(url).hash), link)
        await page.getByText('Shared scene loaded').waitFor()
        await button('Keep the opened scene').click()
        await button('View / copy scene JSON (J)').click()
        assert.equal(JSON.parse(await studio.locator('textarea').inputValue()).settings.ball, 'Door')
        await button('Apply').click()
        console.log('GPU probe, object and pour panels, and URL round trip passed')
      }
      await button('Live math').click()
      await page.getByText('Live equations').waitFor()
      const time = page.locator('live-math header b')
      const frozen = await time.textContent()
      assert.equal(await page.locator('live-math dt').count(), 6)
      await page.getByRole('tab', { name: 'Heat & ice', exact: true }).click()
      await page.getByText('Base vent rate').waitFor()
      await page.getByRole('tab', { name: 'Waves', exact: true }).click()
      await page.locator('live-math summary').click()
      const explorer = await showExplorer()
      await explorer.open('Fluid')
      await explorer.button('Map LFO · Fluidity').click()
      for (const letter of 'ABCD') {
        // The details beside the list have the same buttons.
        await explorer.el.locator('.settings').getByRole('button', { name: 'LFO ' + letter + ' · Fluidity', exact: true }).click()
      }
      const { launcher } = await import('./app-launcher.mjs')
      await launcher(page.locator('cascade-lab')).choose('lfo')
      assert.equal(await page.locator('lfo-rack .route').count(), 4)
      assert.equal(await button('Clear all mappings').count(), 0)
      await button('Close LFO Studio').click()
      await button('Close Explorer').click()
      assert.equal(await button('Stop tour').count(), 0)
      await page.locator('.scene').click()
      await page.getByLabel('Preset category').selectOption('Space')
      const preview = page.locator('preset-browser canvas')
      await page.locator('preset-browser .card').filter({ hasText: 'Lunar Falls' }).hover()
      await page.locator('preset-browser canvas[data-time]').waitFor()
      const start = await preview.getAttribute('data-time')
      await page.locator(`preset-browser canvas[data-time="${start}"]`).waitFor({ state: 'detached' })
      assert.equal(await time.textContent(), frozen)
      await page.waitForFunction(() => performance.getEntriesByName('landscape-ready').length > 0, null, {
        timeout: 15000,
      })
      console.log('Background landscape preparation passed')
      await page.screenshot({ path: '.cache/gallery-live.png' })
      await page.emulateMedia({reducedMotion:'no-preference'})
      await page.keyboard.press('Escape')
      await button('Choose a tour').click()
      const settings = page.locator('tour-picker')
      await settings.getByRole('option', {name:'After dark',exact:true}).hover()
      const canvas = settings.locator('tour-preview canvas[data-time]')
      await canvas.waitFor()
      const startPreview = await canvas.getAttribute('data-time')
      await settings.locator(`canvas[data-time="${startPreview}"]`).waitFor({ state: 'detached' })
      await page.screenshot({ path: '.cache/tour-live.png' })
      assert.equal(await time.textContent(), frozen)
      await button('Close tours').click()
      console.log('Math, four LFOs and animated hover preview passed')
      await button('Advance one step (.)').click()
      await page.getByText(frozen, { exact: true }).waitFor({ state: 'hidden' })
      assert.ok(Math.abs(parseFloat(await time.textContent()) - parseFloat(frozen) - 1 / 120) < 0.001)
      if (library) {
        assert.deepEqual(errors, [])
        console.log('Library, transition preview, paused simulation and single step passed')
        return
      }
      await button('Photo (Shift+P)').click()
      const shot = page.waitForEvent('download')
      await button('Save PNG (C)').click()
      const capture = await shot
      assert.match(capture.suggestedFilename(), /^WaterfallSim-.*png$/)
      await capture.saveAs('.cache/snapshot.png')
      await button('Turn world upside down (I)').click()
      await button('View / copy scene JSON (J)').click()
      assert.equal(JSON.parse(await studio.locator('textarea').inputValue()).settings.inverted, true)
      await studio.locator('input[type=file]').setInputFiles('.cache/snapshot.png')
      await studio.getByText(/Loaded snapshot/).waitFor()
      const embedded = JSON.parse(await studio.locator('textarea').inputValue())
      assert.equal(embedded.settings.inverted, false)
      assert.equal(embedded.preset, 'Hidden Sanctuary')
      assert.ok(embedded.physics.paused)
      await button('Apply').click()
      await page.locator('live-math input').first().press('ArrowRight')
      await button('Randomize (X)').click()
      await button('All random').click()
      await button('Randomize scene').click()
      await page.keyboard.press('j')
      await studio.locator('textarea').fill(JSON.stringify(embedded))
      await button('Apply').click()
      console.log('PNG, scene editing and randomization passed')
      await button('Live math').click()
    }
    console.log('Testing splash and orbit')
    await button('Splash').click()
    await page.mouse.click(560, 710)
    await page.keyboard.press('b')
    await page.getByText(/Frozen orbit · B/).waitFor()
    await button('Resume').click()
    await button('Pause').click()
    await button('Reset camera (R)').click()
    console.log('Splash and orbit passed')
    await button('Next preset').click()
    await page.getByText('Golden Hour', { exact: true }).waitFor()
    const explorer = await showExplorer()
    const setting = (name) => explorer.el.getByLabel(name, { exact: true })
    await explorer.open('Fluid')
    assert.equal(await setting('Liquid').inputValue(), 'Water')
    await explorer.open('Render')
    await button('Anti-aliasing · FXAA').click()
    const {launcher} = await import('./app-launcher.mjs')
    await launcher(page.locator('cascade-lab')).choose('philter')
    for (const name of ['BBS ANSI', 'None']) {
      await page.getByRole('combobox', { name: 'Video filter format' }).click()
      await page.getByRole('option', { name, exact: true }).click()
    }
    await button('Close PHiLTER').click()
    await launcher(page.locator('cascade-lab')).choose('interface')
    await page.getByLabel('Window theme', { exact: true }).selectOption('Aero glass')
    await button('Close UI Settings').click()
    await launcher(page.locator('cascade-lab')).choose('textures')
    assert.equal(await page.getByRole('combobox', { name: 'Texture mode' }).innerText(), 'Ultra photorealistic')
    await button('Close Textures').click()
    console.log('Display filters and UI theme passed')
    await launcher(page.locator('cascade-lab')).choose('grip')
    await page.getByLabel('Camera path', { exact: true }).selectOption('Drift')
    await button('Close GR1PH4ND').click()
    await button('Reset camera (R)').click()
    await explorer.open('World')
    await page.getByLabel('Surface', { exact: true }).selectOption({ label: 'Glacial ice' })
    await launcher(page.locator('cascade-lab')).choose('forecast')
    const forecast = page.locator('studio-window#forecast local-forecast')
    await forecast.getByRole('combobox', { name: 'Weather preset' }).selectOption({ label: 'Sapporoa · Snow squall' })
    const weather = forecast.getByRole('combobox', { name: 'Weather', exact: true })
    assert.equal(await weather.inputValue(), 'Blizzard')
    await weather.selectOption('Snow')
    await forecast.locator('forecast-screen').getByText('Snow', { exact: true }).waitFor()
    await button('Close Local Forecast').click()
    await launcher(page.locator('cascade-lab')).choose('growroom')
    await page.locator('studio-window#growroom').getByRole('slider', { name: 'Hemp height' }).waitFor()
    await button('Close Growroom').click()
    await explorer.open('Fluid')
    await setting('Liquid').selectOption({ label: 'Plasma' })
    await explorer.open('Fluid › Advanced physics')
    await page.getByText('Wave travel').waitFor()
    await explorer.open('Fluid › Stones & balls')
    await setting('Drop object').selectOption('Rubber')
    await button('Close Explorer').click()
    await button('Next preset').click()
    await page.getByText('Ember Grotto', { exact: true }).waitFor()
    console.log('Switched landscapes and applied advanced controls')
    assert.equal(await button('Stick').count(), 0)
    await button('Drop').press('ArrowDown')
    await page.locator('object-controls').getByLabel('Drop object', {exact:true}).selectOption('Stick')
    await button('Close Drop').click()
    assert.equal(await button('Drop').getAttribute('aria-pressed'), 'true')
    await button('Toss into fire').click()
    await page.keyboard.press('j')
    const heated = JSON.parse(await studio.locator('textarea').inputValue())
    assert.equal(heated.physics.hearth.state, 'Airborne')
    assert.equal(heated.settings.fire, true)
    await button('Close').click()
    await button('Pick up').click()
    await button('Toss into pool').click()
    await button('Orbit').click()
    await button('Previous preset').click()
    await button('Previous preset').click()
    await page.keyboard.press('6')
    assert.equal(await button('Toss into fire').count(), 0)
    await page.keyboard.press('j')
    const untouched = JSON.parse(await studio.locator('textarea').inputValue())
    assert.equal(untouched.settings.ball, 'Stick')
    assert.equal(untouched.settings.fire, false)
    assert.equal(untouched.physics.hearth.state, 'Ready')
    await button('Close').click()
    // The previous picture stays on screen until the new pool can take a drop.
    await page.waitForFunction(() => !document.querySelector('cascade-lab').lab.switching)
    await page.mouse.click(640, 680)
    await page.keyboard.press('j')
    const tossed = JSON.parse(await studio.locator('textarea').inputValue())
    assert.equal(tossed.settings.fire, false)
    assert.equal(tossed.physics.hearth.destination, 'Pool')
    assert.equal(tossed.physics.hearth.state, 'Airborne')
    await button('Close').click()
    await button('Orbit').click()
    console.log('Stick controls passed')
    await page.setViewportSize({ width: 390, height: 844 })
    await button('Explorer').click()
    await page.screenshot({ path: '.cache/mobile.png' })
    await button('Close Explorer').click()
    await button('Skip').click()
    await page.mouse.click(182, 570)
    await page.keyboard.press('h')
    await button('Show controls').click()
    assert.deepEqual(await page.locator('.loading').allTextContents(), [])
    assert.deepEqual(errors, [])
    console.log('Browser smoke test passed')
  } finally {
    await browser.close()
  }
}
