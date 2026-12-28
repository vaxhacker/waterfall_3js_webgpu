import { context } from 'esbuild'
import assert from 'node:assert/strict'
import { launcher } from './app-launcher.mjs'
import { reportPhoneSteps } from './phone-progress.mjs'

// This checks WebGPU, compact materials and real pointer input through a
// touch viewport. Host timing cannot predict phone thermals or frame rate.
export function checkPhone(page) {
  return reportPhoneSteps((begin) => checkLayouts(page, begin))
}

async function checkLayouts(page, begin) {
  // Exercise individual image requests, which the single-file edition embeds.
  const server = await context({ stdin: { contents: '' }, write: false, logLevel: 'silent' })
  try {
    const { port } = await server.serve({ host: '127.0.0.1', servedir: 'dist' })
    const url = `http://127.0.0.1:${port}/`
    const browser = page.context().browser()
    begin('open phone')
    await phoneScenario(page, url, begin)
    begin('close phone')
    await page.close()
    // Exercise iPadOS with a desktop user agent and primary mouse, using
    // the real Chromium GPU. This is a policy test, not a Metal benchmark.
    begin('open tablet')
    const tablet = await browser.newPage({
      viewport: { width: 1366, height: 1024 }, screen: { width: 1366, height: 1024 },
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15',
      reducedMotion: 'reduce', deviceScaleFactor: 2,
    })
    // This is a separate page. Use the same SwiftShader timeout as the phone.
    tablet.setDefaultTimeout(120000)
    const errors = []
    tablet.on('pageerror', error => errors.push(error.message))
    tablet.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })
    try {
      await tablet.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 }))
      await tablet.goto(url, { timeout: 60000 })
      const deadline = performance.now() + openingMs
      await firstFrame(tablet)
      const result = await tablet.locator('cascade-lab').evaluate(({ lab, error }) => {
        if (error) throw Error(error)
        return {
          touch: lab.handheld, compact: lab.pacer.compact, atlas: lab.maps.width,
          size: Math.max(lab.canvas.width, lab.canvas.height), limit: lab.pacer.limit,
          recovery: sessionStorage.getItem('waterfallsim.graphics-opening'), queries: lab.stats.gpuAvailable,
          saved: localStorage.getItem('cascade.device.v1'),
        }
      })
      console.log('Tablet desktop UA, pointer and touch', result)
      assert.deepEqual(result, {
        touch: true, compact: true, atlas: 512, size: 960, limit: 2, recovery: null, queries: false, saved: null,
      })
      // Both readiness checks share the existing opening deadline. Keep
      // the original capture timeout and full device pixel ratio.
      begin('render tablet materials')
      const remaining = deadline - performance.now()
      assert.ok(remaining > 0, 'Tablet opening deadline reached')
      await tablet.waitForFunction(tabletRendered, undefined, { polling: 250, timeout: Math.min(remaining, 120000) })
      begin('capture tablet')
      await tablet.screenshot({ path: '.cache/tablet-opening.png' })
      assert.deepEqual(errors, [])
      begin('close tablet')
    } finally {
      await tablet.close()
    }
    begin('stop server')
  } finally {
    await server.dispose()
  }
}

// Runs inside the browser. A material mark is emitted exactly once per
// stream, including when a layer has already exhausted its retry.
export async function tabletRendered({ root = document, timeline = performance } = {}) {
  const app = root.querySelector('cascade-lab')
  if (app?.error) throw Error(app.error)
  const mark = timeline.getEntriesByName('cascade:materials').at(-1)
  if (!mark) return false
  const missing = ~mark.detail & 0xfff
  if (missing) {
    const layers = Array.from({ length: 12 }, (_, i) => i).filter(i => missing & (1 << i))
    throw Error(`Missing compact layers ${layers.join(', ')} (mask 0x${missing.toString(16)})`)
  }
  const lab = app?.lab
  if (!lab?.ready || lab.dirty) return false
  const device = lab.device
  await device.queue.onSubmittedWorkDone()
  if (app.error) throw Error(app.error)
  if (app.lab !== lab || lab.device !== device || !lab.ready) throw Error('Tablet device changed while rendering')
  return !lab.dirty
}

const openingMs = 240000

// A rejected adapter, shader failure or device loss has its own error.
// Report it immediately instead of waiting for a frame that cannot arrive.
async function firstFrame(page) {
  await page.waitForFunction(() => {
    const app = document.querySelector('cascade-lab')
    if (app?.error) throw Error(app.error)
    if (!app?.lab?.ready) return false
    // Pause in the same callback that observes the frame. A round trip to
    // Node can otherwise let another expensive animation frame start.
    app.lab.sim.paused = true
    return true
  }, undefined, { timeout: openingMs, polling: 250 })
}

async function phoneScenario(page, url, begin) {
  const requests = []
  page.on('request', (r) => {
    if (r.url().endsWith('.webp')) requests.push(new URL(r.url()).pathname.split('/').pop())
  })
  await page.goto(url, { timeout: 60000 })
  const app = page.locator('cascade-lab')
  await firstFrame(page)
  const start = await app.evaluate(({ lab }) => {
    return {
      handheld: lab.handheld,
      software: lab.fit.software,
      side: lab.maps.width,
      orbit: lab.camera.radius,
      mips: lab.maps.mipLevelCount,
      screen: [screen.width, screen.height],
      dpr: devicePixelRatio,
    }
  })
  console.log('Phone viewport', start)
  assert.equal(start.handheld, true)
  // A software adapter gets the 960px office cap even in a phone viewport.
  // A hardware touch device retains the full mobile atlas.
  assert.equal(start.side, start.software ? 512 : 1024)
  assert.equal(start.mips, start.software ? 10 : 11)
  begin('compact textures')
  await page.waitForFunction(() => performance.getEntriesByName('cascade:materials').length > 0, undefined, {
    timeout: 120000,
  })
  const ready = await page.evaluate(() => performance.getEntriesByName('cascade:materials').at(-1).detail)
  assert.equal(ready & 0xfff, 0xfff)
  const small = requests.filter((name) => name.startsWith('compact-'))
  assert.ok(small.length >= 12, requests.join(' '))
  assert.ok(!requests.some((name) => /^(diff|canopy|galaxy|fern_02|rock_moss_set|rock_face)/.test(name)))
  console.log('First view uses', small.length, 'compact layers')
  begin('capture portrait')
  await page.screenshot({ path: '.cache/phone-portrait.png' })
  begin('touch zoom')
  const client = await page.context().newCDPSession(page)
  const gesture = (type, spread) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        spread === 0 ? [] : [-1, 1].map((offset, i) => ({ x: 195 + offset * spread, y: 390, id: 1 + i })),
    })
  try {
    await gesture('touchStart', 35)
    await gesture('touchMove', 60)
    await gesture('touchMove', 85)
    // Finish the pinch with the fingers at rest. A fast lift can make
    // Chrome swallow the next tap even on a plain button.
    await page.waitForTimeout(100)
    await gesture('touchEnd', 0)
    const result = await app.evaluate(({ lab }) => [lab.camera.radius, lab.pointers.size])
    assert.ok(result[0] < start.orbit, 'Pinching out moves the lens closer')
    assert.equal(result[1], 0)
  } finally {
    await client.detach()
  }
  const viewport = () =>
    app.evaluate(({ lab }) => ({
      w: innerWidth,
      h: innerHeight,
      overflow: document.documentElement.scrollWidth - innerWidth,
      canvas: [lab.canvas.clientWidth, lab.canvas.clientHeight],
    }))
  const portrait = await viewport()
  assert.equal(portrait.overflow, 0)
  assert.deepEqual(portrait.canvas, [390, 844])
  await checkMaterialApps(page, app, begin)
  begin('rotate to landscape')
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForFunction(() => innerWidth === 844 && innerHeight === 390)
  const landscape = await viewport()
  assert.equal(landscape.overflow, 0)
  assert.deepEqual(landscape.canvas, [844, 390])
  begin('capture landscape')
  await page.screenshot({ path: '.cache/phone-landscape.png' })
  console.log('Phone touch zoom, texture residency, rotation and layout passed')
}

// A visible orb is only useful if a real tap opens the menu without
// leaking through to the orbit tool or changing the running recipe.
async function checkMaterialApps(page, root, begin) {
  const menu = launcher(root)
  const state = () => root.evaluate(({ lab }) => ({
    orbit: lab.camera.radius, pointers: lab.pointers.size, paused: lab.sim.paused, sound: lab.audio.enabled,
    liquid: lab.settings.liquid, front: lab.settings.magmaFront, neck: lab.settings.metalNeck,
  }))
  for (const [id, name, preset, patch] of [
    ['caldera', 'Caldera', 'Black raft', { liquid: 'Magma', front: 11 }],
    ['gallium', 'Gallium', 'Split atom', { liquid: 'Liquid metal', neck: 1.5 }],
  ]) {
    begin(`open ${name}`)
    const before = await state()
    await menu.trigger.tap()
    await menu.search.fill(name)
    await menu.dialog.locator('[data-app="' + id + '"]').tap()
    const shell = root.locator('studio-window#' + id)
    await shell.locator(id + '-studio').waitFor()
    assert.deepEqual(await state(), before)
    begin(`select ${preset}`)
    await shell.getByRole('combobox', { name: name + ' preset' }).selectOption(preset)
    assert.deepEqual(await state(), { ...before, ...patch })
    begin(`capture ${name}`)
    await page.screenshot({ path: '.cache/phone-' + id + '.png' })
    begin(`close ${name}`)
    await shell.getByRole('button', { name: /^Close / }).first().tap()
    await shell.waitFor({ state: 'detached' })
    assert.deepEqual(await state(), { ...before, ...patch })
  }
}
