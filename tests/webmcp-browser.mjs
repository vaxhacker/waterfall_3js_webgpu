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
  await page.waitForFunction(async () => (await document.modelContext.getTools()).length >= 26)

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
  assert.equal((await use('control_tour', { action: 'go_to', scene: 2 })).tour.scene, 2)
  assert.equal((await use('read_tour')).scenes.length, tour.scenes)
  assert.equal((await use('control_tour', { action: 'stop' })).tour, null)

  // A tour of its own, which the person can go on with in the Tour Editor.
  const [one, two] = (await use('find_scenes', { limit: 2 })).results
  await use('make_tour', { name: 'Slow rain', title: 'Slow rain', scenes: [{ scene: one.name, seconds: 60, settings: { rain: 30 } }, { scene: two.name, transition: 'Fade' }] })
  await page.waitForFunction(() => document.querySelector('cascade-lab').tour?.tour.name === 'Slow rain')
  await use('control_tour', { action: 'go_to', scene: 1 })
  assert.equal((await use('get_settings', { keys: ['rain'] }))[0].value, 30)
  await use('set_app', { id: 'timeline', open: true })
  await page.waitForFunction(() => document.querySelector('cascade-lab').renderRoot.querySelector('tour-editor')?.draft?.name === 'Slow rain')
  await shot('3-tour')
  await use('set_app', { id: 'timeline', open: false })
  await use('control_tour', { action: 'stop' })

  // Slowly to a new value, as one step that undo takes back.
  await use('load_scene', { name: found.name })
  const start = (await use('get_settings', { keys: ['flow'] }))[0].value
  const to = start < flow.max / 2 ? flow.max : flow.min
  assert.deepEqual((await use('change_settings', { settings: { flow: to }, seconds: 2 })).moving, { flow: to })
  await page.waitForTimeout(900)
  const between = (await use('get_settings', { keys: ['flow'] }))[0].value
  assert.ok(between !== start && between !== to, `halfway from ${start} to ${to}: ${between}`)
  await page.waitForFunction(() => !document.querySelector('cascade-lab').glides.targets.size, null, { timeout: 6000 })
  assert.equal((await use('get_settings', { keys: ['flow'] }))[0].value, to)
  assert.deepEqual((await use('get_status')).moving, {})
  await use('do_action', { action: 'undo' })
  assert.equal((await use('get_settings', { keys: ['flow'] }))[0].value, start, 'one undo takes the whole move back')
  // A small change over a longer time has pauses of more than a second in it.
  const small = Number((start + (to > start ? 0.3 : -0.3)).toFixed(1))
  await page.waitForTimeout(1100)
  const count0 = (await use('read_history')).found
  await use('change_settings', { settings: { flow: small }, seconds: 6 })
  await page.waitForFunction(() => !document.querySelector('cascade-lab').glides.targets.size, null, { timeout: 12_000 })
  assert.equal((await use('get_settings', { keys: ['flow'] }))[0].value, small)
  const { found: count1, results: [slow] } = await use('read_history')
  await use('do_action', { action: 'undo' })
  assert.equal((await use('get_settings', { keys: ['flow'] }))[0].value, start, `one step, not several: ${count0} to ${count1}, ${JSON.stringify(slow)}`)
  // A tour gives way at once, so its next scene can't end the move.
  await use('play_tour', { name: tour.name })
  await page.waitForFunction(() => document.querySelector('cascade-lab').tour)
  assert.equal((await use('read_history')).results.some(({ here }) => here), false)
  const still = (await use('get_settings', { keys: ['flow'] }))[0].value
  await use('change_settings', { settings: { flow: still < 12 ? 20 : 4 }, seconds: 600 })
  const under = await use('get_status')
  assert.equal(under.tour, null)
  assert.equal(Object.keys(under.moving).length, 1)
  await use('load_scene', { name: found.name })
  await page.waitForTimeout(100)
  // A change on the way ends the move.
  await use('change_settings', { settings: { flow: to }, seconds: 60 })
  await use('change_settings', { settings: { flow: start } })
  assert.deepEqual((await use('get_status')).moving, {})

  // Automation shows in the scene, and undo ends it too.
  const moved = await use('automate_setting', { key: 'flow', from: flow.min, to: flow.max, seconds: 2 })
  assert.equal(moved.automation[0].seconds, 2)
  const seen = new Set()
  for (let i = 0; i < 5; i++) {
    seen.add((await use('get_settings', { keys: ['flow'] }))[0].live)
    await page.waitForTimeout(230)
  }
  if (card) assert.ok(seen.size > 2, `the flow moves: ${[...seen]}`)
  await shot('4-automation')
  await use('do_action', { action: 'undo' })
  assert.equal((await use('get_settings', { keys: ['flow'] }))[0].automation, undefined)
  await use('automate_setting', { key: 'bloom', from: 0, to: 60, source: 'impact', hits: true })
  await use('stop_automation', { keys: ['bloom'] })

  const { results: steps } = await use('read_history')
  // Not always the newest: what was undone stays in the list.
  assert.equal(steps.filter(({ here }) => here).length, 1)
  assert.ok(steps.length > 3)
  const back = steps.find(({ here }) => !here)
  await use('go_to_step', { step: back.step })
  assert.equal((await use('read_history', { limit: 50 })).results.find(({ here }) => here).step, back.step)

  // A mix opens, moves, crosses over by itself and closes again.
  const first = (await use('get_status')).scene
  const other = (await use('find_scenes', { query: 'night', limit: 1 })).results[0].name
  assert.deepEqual((await use('mix_scenes', { scene: other, position: 40 })).mix, { a: first, b: other, position: 40, moving: false })
  await shot('5-mix')
  await use('mix_scenes', { position: 0, sweep_seconds: 1 })
  if (card) await page.waitForFunction(() => document.querySelector('cascade-lab').lab.crossfader.position === 1)
  assert.ok((await use('finish_mix', { action: 'keep' })).mix)
  assert.deepEqual(await use('finish_mix', { action: 'cancel' }), { done: 'cancel', scene: first, mix: null })
  await use('mix_scenes', { scene: other, position: 30 })
  assert.equal((await use('finish_mix', { action: 'apply' })).mix, null)

  await use('do_action', { action: 'orbit_on' })
  const orbiting = await use('get_status')
  assert.deepEqual([orbiting.frozenOrbit, orbiting.paused], [true, true])
  await use('do_action', { action: 'orbit_off' })
  await use('do_action', { action: 'resume' })
  assert.deepEqual([(await use('get_status')).frozenOrbit, (await use('get_status')).paused], [false, false])

  // The book comes in a file of its own, on the first question.
  const [article] = (await use('find_articles', { query: 'Skógafoss' })).results
  assert.match((await use('read_article', { id: article.id })).place, /Iceland/)
  assert.ok((await use('read_events')).found > 0)

  // The tools go when the page's element does.
  await page.evaluate(() => { window.kept = document.querySelector('cascade-lab'); window.kept.remove() })
  assert.equal(await count(), 0)
  assert.deepEqual(errors, [])
  console.log(`WebMCP: all calls passed through Chrome ${browser.version()}`)
} finally {
  await browser.close()
}
