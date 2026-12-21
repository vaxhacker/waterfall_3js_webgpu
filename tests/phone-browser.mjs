import { context } from 'esbuild'
import assert from 'node:assert/strict'
import { launcher } from './app-launcher.mjs'

// This checks WebGPU, compact materials and real pointer input through a
// touch viewport. Host timing cannot predict phone thermals or frame rate.
export async function checkPhone(page) {
  // Exercise individual image requests, which the single-file edition embeds.
  const server = await context({ stdin: { contents: '' }, write: false, logLevel: 'silent' })
  try {
    const { port } = await server.serve({ host: '127.0.0.1', servedir: 'dist' })
    await phoneScenario(page, `http://127.0.0.1:${port}/`)
  } finally {
    await server.dispose()
  }
}

async function phoneScenario(page, url) {
  const requests = []
  page.on('request', (r) => {
    if (r.url().endsWith('.webp')) requests.push(new URL(r.url()).pathname.split('/').pop())
  })
  await page.goto(url, { timeout: 60000 })
  const app = page.locator('cascade-lab')
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab?.ready, undefined, {
    timeout: 180000,
  })
  const start = await app.evaluate(({ lab }) => {
    lab.sim.paused = true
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
  await page.waitForFunction(() => performance.getEntriesByName('cascade:materials').length > 0, undefined, {
    timeout: 120000,
  })
  const ready = await page.evaluate(() => performance.getEntriesByName('cascade:materials').at(-1).detail)
  assert.equal(ready & 0xfff, 0xfff)
  const small = requests.filter((name) => name.startsWith('compact-'))
  assert.ok(small.length >= 12, requests.join(' '))
  assert.ok(!requests.some((name) => /^(diff|canopy|galaxy|fern_02|rock_moss_set|rock_face)/.test(name)))
  console.log('First view uses', small.length, 'compact layers')
  await page.screenshot({ path: '.cache/phone-portrait.png' })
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
  await checkMaterialApps(page, app)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForFunction(() => innerWidth === 844 && innerHeight === 390)
  const landscape = await viewport()
  assert.equal(landscape.overflow, 0)
  assert.deepEqual(landscape.canvas, [844, 390])
  await page.screenshot({ path: '.cache/phone-landscape.png' })
  console.log('Phone touch zoom, texture residency, rotation and layout passed')
}

// A visible orb is only useful if a real tap opens the menu without
// leaking through to the orbit tool or changing the running recipe.
async function checkMaterialApps(page, root) {
  const menu = launcher(root)
  const state = () => root.evaluate(({ lab }) => ({
    orbit: lab.camera.radius, pointers: lab.pointers.size, paused: lab.sim.paused, sound: lab.audio.enabled,
    liquid: lab.settings.liquid, front: lab.settings.magmaFront, neck: lab.settings.metalNeck,
  }))
  for (const [id, name, preset, patch] of [
    ['caldera', 'Caldera', 'Black raft', { liquid: 'Magma', front: 11 }],
    ['gallium', 'Gallium', 'Split atom', { liquid: 'Liquid metal', neck: 1.5 }],
  ]) {
    const before = await state()
    await menu.trigger.tap()
    await menu.search.fill(name)
    await menu.dialog.locator('[data-app="' + id + '"]').tap()
    const shell = root.locator('studio-window#' + id)
    await shell.locator(id + '-studio').waitFor()
    assert.deepEqual(await state(), before)
    await shell.getByRole('combobox', { name: name + ' preset' }).selectOption(preset)
    assert.deepEqual(await state(), { ...before, ...patch })
    await page.screenshot({ path: '.cache/phone-' + id + '.png' })
    await shell.getByRole('button', { name: /^Close / }).first().tap()
    await shell.waitFor({ state: 'detached' })
    assert.deepEqual(await state(), { ...before, ...patch })
  }
}
