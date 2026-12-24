// Run with npm run play -- --test --webmcp. The built page in Chrome with
// WebMCP on. Every call goes through Chrome, as it does for an agent.
// --card draws on the graphics card and saves pictures of what the calls did.
// Without it the graphics adapter never answers, so nothing is rendered.
import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const site = 'https://thewaterfall.co/'
const card = process.argv.includes('--card')
const pictures = process.env.PICTURES ?? '.cache/webmcp'
/** Chrome never answers a request for sound before the first click, so the
 * tool has to. A call from Playwright counts as a click. Here a timer in the
 * page makes the call and the console brings the answer. */
async function checkSoundBeforeClick(context) {
  const page = await context.newPage()
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: () => new Promise(() => {}) } })
    const timer = setInterval(async () => {
      const shell = document.querySelector('cascade-lab')
      const tool = shell?.hasUpdated && (await document.modelContext.getTools()).find(({ name }) => name === 'do_action')
      if (!tool || shell.lab.ready) return
      clearInterval(timer)
      shell.lab.ready = true
      const answer = await Promise.race([
        document.modelContext.executeTool(tool, '{"action":"sound_on"}'), new Promise((done) => setTimeout(done, 4000, 'no answer')),
      ])
      console.log(`sound_on: ${JSON.stringify({ clicked: navigator.userActivation.hasBeenActive, enabled: shell.lab.audio.enabled, answer })}`)
    }, 100)
  })
  const [said] = await Promise.all([
    page.waitForEvent('console', { predicate: (message) => message.text().startsWith('sound_on: '), timeout: 20_000 }), page.goto(site),
  ])
  const { clicked, enabled, answer } = JSON.parse(said.text().slice('sound_on: '.length))
  assert.equal(clicked, false, 'nobody has clicked the page')
  assert.match(answer, /click the page once/)
  assert.equal(enabled, false, 'the speaker button still turns the sound on')
  await page.close()
}
const browser = await chromium.launch({
  channel: 'chrome', headless: true,
  args: ['--enable-blink-features=WebMCP', ...(card ? ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'] : [])],
})
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await context.route(`${site}**`, (route) => {
    const file = decodeURIComponent(new URL(route.request().url()).pathname.slice(1)) || 'index.html'
    return route.fulfill({ path: `dist/${file}` }).catch(() => route.fulfill({ status: 404 }))
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  if (!card) await page.addInitScript(() =>
    Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: () => new Promise(() => {}) } }))
  // The first request in a new headless Chrome can come back without a card.
  else await page.addInitScript(() => {
    const { gpu } = navigator
    const request = gpu.requestAdapter.bind(gpu)
    gpu.requestAdapter = async (options) => {
      for (let i = 0; i < 8; i++) {
        const adapter = await request(options)
        if (adapter) return adapter
        await new Promise((next) => setTimeout(next, 250))
      }
      return null
    }
  })
  if (!card) await checkSoundBeforeClick(context)
  await page.goto(site)
  assert.ok(await page.evaluate(() => 'modelContext' in document), 'this Chrome has WebMCP')
  const count = () => page.evaluate(async () => (await document.modelContext.getTools()).length)
  await page.waitForFunction(async () => (await document.modelContext.getTools()).length >= 15)

  const ask = (name, input = {}) => page.evaluate(async ([name, input]) => {
    const tool = (await document.modelContext.getTools()).find((tool) => tool.name === name)
    return JSON.parse(await document.modelContext.executeTool(tool, JSON.stringify(input)))
  }, [name, input])
  const use = async (name, input) => {
    const answer = await ask(name, input)
    assert.ok(!answer?.error, `${name}: ${answer?.error}`)
    return answer
  }

  if (card) {
    await page.waitForFunction(() => {
      const shell = document.querySelector('cascade-lab')
      return shell?.lab?.ready || shell?.error
    }, null, { timeout: 40_000 })
    assert.ok(!(await page.evaluate(() => document.querySelector('cascade-lab').error)), 'the simulator started')
  }
  else {
    // Until the simulator runs an agent can look around but not change anything.
    assert.equal((await use('get_status')).loading, true)
    assert.match((await ask('do_action', { action: 'pause' })).error, /not running yet/)
    await page.evaluate(() => {
      const shell = document.querySelector('cascade-lab')
      shell.querySelector('launch-status')?.remove()
      shell.lab.ready = true
      shell.requestUpdate()
    })
  }
  const settled = () => page.waitForFunction(async () => {
    const { lab, waiting } = document.querySelector('cascade-lab')
    return lab.ready && !waiting
  }, null, { timeout: 60_000 })
  const shot = async (name) => {
    if (!card) return
    await mkdir(pictures, { recursive: true })
    await settled()
    await page.waitForTimeout(4000)
    // Headless Chrome leaves the water out of a screenshot. The app's own
    // photo has it, so that frame goes behind the interface it came from.
    const [photo] = await Promise.all([
      page.waitForEvent('download'), page.evaluate(() => { void document.querySelector('cascade-lab').lab.snapshot() }),
    ])
    const frame = `data:image/png;base64,${(await readFile(await photo.path())).toString('base64')}`
    await page.evaluate(async (frame) => {
      const { canvas } = document.querySelector('cascade-lab')
      const still = Object.assign(new Image(), { id: 'still', src: frame })
      await still.decode()
      still.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
      canvas.after(still)
      canvas.style.visibility = 'hidden'
    }, frame)
    await page.waitForTimeout(3500)
    await page.screenshot({ path: `${pictures}/${name}.png` })
    await page.evaluate(() => {
      const shell = document.querySelector('cascade-lab')
      shell.shadowRoot.querySelector('#still').remove()
      shell.canvas.style.visibility = ''
    })
  }

  const before = await use('get_status')
  const { results: [found] } = await use('find_scenes', { query: 'Emerald Falls' })
  await use('load_scene', { name: found.name })
  assert.equal((await use('get_status')).scene, found.name)
  await shot('1-scene')

  const { results: [flow] } = await use('find_settings', { query: 'flow rate', limit: 1 })
  assert.equal(flow.key, 'flow')
  const changed = await use('change_settings', { settings: { flow: flow.max, sky: 'Moonlight' } })
  assert.equal(changed.values.flow, flow.max)
  assert.equal((await use('get_settings', { keys: ['flow'] }))[0].value, flow.max)
  assert.match((await ask('change_settings', { settings: { flow: 'lots' } })).error, /flow does not accept "lots"/)
  await shot('2-changed')

  await use('do_action', { action: 'undo' })
  assert.equal((await use('get_settings', { keys: ['flow'] }))[0].value, flow.value, 'an agent can take back its change')
  await use('do_action', { action: 'redo' })

  const saved = await use('read_scene')
  await use('load_scene', { name: before.scene })
  await use('open_scene', saved)
  assert.equal((await use('get_settings', { keys: ['flow'] }))[0].value, flow.max, 'a copied scene comes back')
  assert.ok((await ask('open_scene', { json: '{' })).error)

  const view = await use('move_camera', { azimuth: 25, elevation: 12, distance: 14 })
  assert.deepEqual([view.azimuth, view.elevation, view.distance], [25, 12, 14])

  const { results: [app] } = await use('find_apps', { query: 'campfire' })
  await use('set_app', { id: app.id, open: true })
  await page.locator(`cascade-lab studio-window#${app.id}`).waitFor()
  assert.ok((await use('get_status')).openApps.includes(app.id))
  await use('set_app', { id: app.id, open: false })
  await page.locator(`cascade-lab studio-window#${app.id}`).waitFor({ state: 'detached' })

  for (const action of ['splash', 'skip', 'drop', 'douse', 'relight', 'reset_view']) await use('do_action', { action })
  assert.equal((await use('do_action', { action: 'pause' })).paused, true)
  await use('do_action', { action: 'step' })
  assert.equal((await use('do_action', { action: 'resume' })).paused, false)

  const { results: [tour] } = await use('find_tours')
  await use('play_tour', { name: tour.name })
  await page.waitForFunction(() => document.querySelector('cascade-lab').tour)
  assert.equal((await use('get_status')).tour.name, tour.name)
  assert.equal((await use('control_tour', { action: 'hold' })).tour.held, true)
  assert.equal((await use('control_tour', { action: 'resume' })).tour.held, false)
  assert.equal((await use('control_tour', { action: 'stop' })).tour, null)

  // The tools go when the page's element does.
  await page.evaluate(() => { window.kept = document.querySelector('cascade-lab'); window.kept.remove() })
  assert.equal(await count(), 0)
  assert.deepEqual(errors, [])
  console.log(`WebMCP: all calls passed through Chrome ${browser.version()}`)
} finally {
  await browser.close()
}
