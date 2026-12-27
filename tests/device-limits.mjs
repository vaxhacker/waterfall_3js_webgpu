import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'

// Saved limits need one origin across navigations. Serve the offline file
// directly on loopback so the entire build needn't cross the debugging pipe.
export async function serveOffline(page, url) {
  const html = await readFile(new URL(url))
  const version = await readFile('dist/version.json')
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0]
    if (path === '/version.json') return res.writeHead(200, { 'Content-Type': 'application/json' }).end(version)
    if (path !== '/' && path !== '/index.html') return res.writeHead(204).end()
    res.writeHead(200, { 'Content-Type': 'text/html' }).end(html)
  })
  page.once('close', () => server.close())
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return 'http://127.0.0.1:' + server.address().port + '/'
}

export async function checkDeviceLimits(page) {
  const app = page.locator('cascade-lab')
  const launch = page.getByRole('button', { name: 'Performance', exact: true })
  assert.equal(await page.getByRole('button', { name:/^Device limits/ }).count(),0)
  assert.equal(await app.locator('.stats').evaluate(el=>el.matches('button,[role=button],a,[tabindex]')),false)
  const meter = page.locator('score-panel')
  const limits = meter.locator('device-limits')
  const view = name => meter.getByRole('tab', { name, exact: true }).click()
  const profiles = limits.getByRole('combobox', { name: 'Performance profile' })
  const selectProfile = name => profiles.selectOption({label:name})
  const recheck = limits.getByRole('button',{name:'Recheck', exact:true})
  const positions = () => limits.evaluate((element) => {
    const root = element.shadowRoot
    const frame = element.getRootNode()
    return [frame.querySelector('dialog'), frame.querySelector('studio-tabs'),
      ...root.querySelectorAll('select,input')].map(control => {
      const {x,y,width,height}=control.getBoundingClientRect()
      return {x,y,width,height}
    })
  })
  const settle = () => limits.evaluate(async el=>{
    await el.updateComplete
    await document.fonts.ready
    await new Promise(done => requestAnimationFrame(()=>requestAnimationFrame(done)))
  })
  const option = (name) => limits.getByLabel(name, { exact: true })
  const check = async (limits, label) => {
    await page.waitForFunction(
      ([edge, quality]) => {
        const { lab } = document.querySelector('cascade-lab')
        return (
          lab.ready &&
          lab.budget.limits.edge === edge &&
          lab.budget.limits.quality === quality &&
          Math.max(lab.canvas.width, lab.canvas.height) <= edge &&
          lab.renderer.quality <= ['Low', 'High', 'Ultra'].indexOf(quality)
        )
      },
      limits,
      // A software adapter can recompile the first landscape after page.goto.
      { timeout: 150000 },
    )
    console.log(
      label,
      await app.evaluate(({ lab }) => [lab.dimensions, lab.budget.limits.quality, lab.budget.limits.fps]),
    )
  }
  const open = async () => {
    await launch.click()
    await limits.waitFor()
    assert.equal(await meter.getByRole('button', { name: 'Run test' }).count(), 0)
  }
  const close = async () => meter.getByRole('button', { name: 'Close performance' }).click()
  await open()
  assert.equal(await profiles.inputValue(), 'Auto fit')
  assert.equal(await recheck.count(), 1)
  assert.equal(await app.evaluate(({ lab }) => lab.fit.software), true)
  assert.equal(await app.evaluate(({ lab }) => lab.maps.width), 512, 'software uses the compact atlas')
  const tourFit = await app.evaluate(({ lab }) => {
    const stage = lab.stage
    const paused = stage.sim.paused
    const initialPlan = stage.planned
    try {
      stage.sim.paused = false
      // stage.prepare() holds this plan until the cue changes, even after
      // the upload is complete. The current frame still needs Auto fit.
      stage.planned = lab.settings
      const held = lab.measuringFrame
      stage.sim.paused = true
      return [stage.preparing, held, lab.measuringFrame]
    } finally {
      stage.planned = initialPlan
      stage.sim.paused = paused
    }
  })
  assert.deepEqual(tourFit, [true, true, false], 'single-scene tour holds stay eligible')
  assert.equal(await option('Resolution cap').inputValue(), '960')
  await settle()
  const virtual = option('Virtualized Geometry'), detail = option('Geometry Detail')
  const micro = option('Micro Detail'), adaptive = option('Adaptive Performance')
  assert.equal(await virtual.isChecked(), false)
  assert.ok(await detail.isDisabled() && await micro.isDisabled() && await adaptive.isDisabled())
  await virtual.check()
  await detail.fill('96')
  await micro.fill('48')
  await adaptive.uncheck()
  await settle()
  assert.deepEqual(await app.evaluate(({lab}) => lab.geometry.options), {
    enabled: true, detail: 96, micro: 48, adaptive: false,
  })
  assert.equal(await profiles.inputValue(), 'Auto fit')
  const cinema = option('Cinematic')
  await cinema.check()
  await option('Displacement').fill('42')
  await option('Plant mesh detail').fill('63')
  await option('Light detail').fill('76')
  await option('Dense waterfall').uncheck()
  await limits.getByRole('combobox', { name: 'Rock surface' }).selectOption({ label: 'Red cliff' })
  await limits.getByRole('combobox', { name: 'Rock texture' }).selectOption({ index: 0 })
  await settle()
  assert.deepEqual(await app.evaluate(({ lab }) => lab.geometry.options.cinematic), {
    displacement: 42, vegetation: 63, light: 76, denseWater: false, surface: 'Red cliff', resolution: 2048,
  })
  assert.match(await limits.getByRole('status').filter({ hasText: 'Compact textures' }).innerText(), /original rock/)
  await cinema.uncheck()
  await cinema.check()
  assert.equal(await option('Plant mesh detail').inputValue(), '63')
  assert.equal(await option('Displacement').inputValue(), '42')
  assert.equal(await option('Light detail').inputValue(), '76')
  assert.equal(await option('Dense waterfall').isChecked(), false)
  const compare = name => meter.getByRole('button', { name, exact: true }).click()
  const original = await app.evaluate(() => localStorage.getItem('cascade.geometry.v1'))
  const views = limits.getByRole('region', { name: 'Cinematic views' })
  assert.equal(await views.getByRole('button').count(), 6)
  await compare('Compare light')
  assert.deepEqual(await app.evaluate(({ lab }) => lab.detailComparison), { before: true, lightOnly: true })
  await compare('Light 76%')
  assert.deepEqual(await app.evaluate(({ lab }) => lab.detailComparison), { before: false, lightOnly: true })
  await compare('Light 0%')
  await compare('Done')
  assert.equal(await app.evaluate(({ lab }) => lab.detailComparison), undefined)
  assert.equal(await option('Light detail').inputValue(), '76')
  assert.equal(await app.evaluate(() => localStorage.getItem('cascade.geometry.v1')), original)
  await compare('Compare')
  assert.equal(await app.evaluate(({ lab }) => lab.comparingBefore), true)
  await compare('After')
  assert.equal(await app.evaluate(({ lab }) => lab.comparingBefore), false)
  await compare('Before')
  await compare('Done')
  assert.equal(await app.evaluate(({ lab }) => lab.comparingBefore), false)
  assert.equal(await app.evaluate(() => localStorage.getItem('cascade.geometry.v1')), original)
  await option('Dense waterfall').check()
  await compare('Use Ultra')
  await settle()
  assert.deepEqual(await app.evaluate(({ lab }) => [lab.settings.quality, lab.budget.limits.quality, !!lab.fit]),
    ['Ultra', 'Ultra', false])
  assert.equal(await option('Resolution cap').inputValue(), '960')
  await selectProfile('Auto fit')
  await cinema.uncheck()
  await settle()
  const before = await positions()
  for(const choice of ['Ultra light', 'Detail 30', 'Balanced','Unrestricted','Auto fit','Laptop']) {
    await selectProfile(choice)
    await settle()
    assert.equal(await profiles.inputValue(), choice)
    assert.deepEqual(await positions(), before, choice+' moved the performance controls')
    if(choice==='Detail 30') {
      assert.equal(await option('Render scale').inputValue(), '67')
      assert.equal(await option('Quality cap').inputValue(), 'High')
    }
  }
  console.log('Every profile keeps the dialog and its controls stationary')
  // The reflection choice belongs to no profile, and no profile resets it.
  const rays = option('Water ray tracing')
  assert.equal(await rays.inputValue(), 'Auto')
  for (const mode of ['Off', 'High', 'Ultra']) {
    await rays.selectOption(mode)
    assert.equal(await app.evaluate(({ lab }) => lab.budget.rays.mode), mode)
    assert.equal(await app.evaluate(() => localStorage.getItem('cascade.water-rays.v1')), mode)
  }
  const reflections = option('Ultra pool reflections')
  const half = () => app.evaluate(({ lab }) => [lab.budget.halfReflections, localStorage.getItem('cascade.reflections.v1')])
  assert.equal(await reflections.inputValue(), 'Full size')
  await reflections.selectOption({ index: 1 })
  for (const choice of ['Unrestricted', 'Auto fit', 'Laptop']) {
    await selectProfile(choice)
    await settle()
    assert.equal(await profiles.inputValue(), choice)
    assert.equal(await rays.inputValue(), 'Ultra')
    assert.deepEqual(await half(), [true, 'half'], choice)
  }
  assert.equal(await app.evaluate(({ lab }) => /halfReflections|cascade\.reflections/.test(lab.json())), false)
  await rays.selectOption('Auto')
  await reflections.selectOption({ index: 0 })
  assert.deepEqual(await half(), [false, null])
  await check([1280, 'Low'], 'Laptop')
  assert.equal(await option('Frame cap').inputValue(), '30')
  await view('Benchmark')
  assert.equal(await meter.getByLabel('Test resolution').inputValue(), 'Quick check')
  assert.equal(await meter.getByLabel('Test resolution').locator('option:disabled').count(), 2)
  await view('Graphics')
  await option('Resolution cap').selectOption('640')
  assert.equal(await profiles.inputValue(), 'Custom')
  await option('Frame cap').selectOption('24')
  assert.equal(await option('Target FPS').inputValue(), '24')
  assert.equal(await option('Render scale').inputValue(), '100')
  const sharpness = option('Reconstruction sharpness')
  assert.equal(await sharpness.isEnabled(), false)
  await option('Render scale').selectOption('67')
  assert.equal(await sharpness.isEnabled(), true)
  await sharpness.press('End')
  assert.equal(await sharpness.inputValue(), '100')
  await limits.getByLabel('Shadows').uncheck()
  await meter.locator('dialog').screenshot({ path: '.cache/device-budget.png' })
  await close()
  await app.evaluate((el) => {
    const { lab } = el
    lab.settings = {
      ...lab.settings,
      size: '16K',
      quality: 'Ultra',
      hdr: true,
      trace: true,
      shadows: true,
      ao: true,
    }
    lab.invalidate()
  })
  await page.waitForFunction(
    () => {
      const { lab } = document.querySelector('cascade-lab')
      return lab.canvas.width === 640 && !lab.dirty
    },
    undefined,
    { timeout: 60000 },
  )
  await check([640, 'Low'], '16K request')
  await page.waitForFunction(() => {
    const { lab } = document.querySelector('cascade-lab')
    return lab.spatial?.size?.width === 429 && lab.spatial.size.height === 268 && lab.renderer.width===429
  },undefined,{timeout:30000})
  assert.equal(await app.evaluate(({lab})=>lab.budget.limits.sharpness),100)
  assert.deepEqual(
    await app.evaluate(({ lab }) => [
      lab.canvas.height,
      lab.hdrActive,
      lab.settings.quality,
      lab.settings.hdr,
      lab.settings.size,
      lab.json().includes('cascade.device.v1'),
    ]),
    [400, false, 'Ultra', true, '16K', false],
  )
  await app.evaluate(({ lab }) => {
    lab.settings = { ...lab.settings, size: 'Auto', hdr: false }
    lab.invalidate()
  })
  await open()
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 665 })
    const bad = await limits.evaluate((el) =>
      Array.from(el.shadowRoot.querySelectorAll('label,fieldset,button,select'))
        .filter((node) => node.offsetWidth && node.scrollWidth > node.clientWidth + 2)
        .map((n) => n.outerHTML.slice(0, 55)),
    )
    assert.deepEqual(bad, [], String(width))
    if (width === 390) await page.screenshot({ path: '.cache/device-budget-mobile.png' })
  }
  await page.setViewportSize({ width: 1024, height: 660 })
  const loaded = async (url) => {
    await page.goto(url)
    await app.evaluate((el) => {
      const surface = el.shadowRoot.querySelector('canvas')
      surface.style.cssText = 'width:25vw;height:25vh;transform:scale(4);transform-origin:top left'
      if (!el.lab.sim.paused) el.shadowRoot.querySelector('[aria-label="Pause"]').click()
    })
    await check([640, 'Low'], 'Saved device limits')
  }
  await loaded(page.url())
  await open()
  assert.equal(await option('Frame cap').inputValue(), '24')
  assert.equal(await option('Render scale').inputValue(), '67')
  assert.equal(await sharpness.inputValue(), '100')
  assert.ok(await virtual.isChecked())
  assert.equal(await detail.inputValue(), '96')
  assert.equal(await micro.inputValue(), '48')
  assert.equal(await adaptive.isChecked(), false)
  await virtual.uncheck()
  assert.ok(await detail.isDisabled())
  const base = page.url().split('?')[0].split('#')[0]
  const saved = await app.evaluate(() => localStorage.getItem('cascade.device.v1'))
  await loaded(base + '?lite=ultra')
  await open()
  assert.equal(await option('Render scale').inputValue(), '67')
  assert.equal(await option('Frame cap').inputValue(), '24')
  assert.equal(await app.evaluate(() => localStorage.getItem('cascade.device.v1')),saved)
  assert.equal(await app.evaluate(({lab})=>lab.liteStart),true)
  await loaded(base + '?lite=1')
  await open()
  assert.equal(await option('Frame cap').inputValue(), '24')
  await selectProfile('Unrestricted')
  assert.ok(!page.url().includes('lite'))
  assert.equal(await option('Render scale').inputValue(), '100')
  await view('Benchmark')
  assert.equal(await meter.getByLabel('Test resolution').locator('option:disabled').count(), 0)
  await view('Graphics')
  await selectProfile('Auto fit')
  assert.equal(await profiles.inputValue(), 'Auto fit')
  assert.equal(await app.evaluate(() => localStorage.getItem('cascade.device.v1')), null)
  await recheck.click()
  await check([960, 'Low'], 'Auto fit')
  await selectProfile('Balanced')
  assert.equal(await option('Resolution cap').inputValue(), '1920')
  await selectProfile('Unrestricted')
  await close()
  console.log(
    'Device caps, requested scene isolation, persistence, lightweight start and narrow layouts passed',
  )
}
