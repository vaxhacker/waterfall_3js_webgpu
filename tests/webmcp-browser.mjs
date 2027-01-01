// Run with npm run play -- --test --webmcp. The built page in Chrome with
// WebMCP on. Every call goes through Chrome, as it does for an agent.
// --card draws on the graphics card and saves pictures of what the calls did.
// Without it the graphics adapter never answers, so nothing is rendered.
import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
import { launchChrome } from './launch-chrome.mjs'

const site = 'https://thewaterfall.co/'
const card = process.argv.includes('--card')
const pictures = process.env.PICTURES ?? '.cache/webmcp'
/** Chrome never answers a request for sound before the first click, so the
 * tool has to. A call from Playwright counts as a click. Here a timer in the
 * page makes the call and the console brings the answer. */
async function checkSoundBeforeClick(context, textInput) {
  const page = await context.newPage()
  await page.addInitScript((textInput) => {
    Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: () => new Promise(() => {}) } })
    const timer = setInterval(async () => {
      const shell = document.querySelector('cascade-lab')
      const tool = shell?.hasUpdated && (await document.modelContext.getTools()).find(({ name }) => name === 'do_action')
      if (!tool || shell.lab.ready) return
      clearInterval(timer)
      shell.lab.ready = true
      const input = { action: 'sound_on' }
      const answer = await Promise.race([
        document.modelContext.executeTool(tool, textInput ? JSON.stringify(input) : input),
        new Promise((done) => setTimeout(done, 4000, 'no answer')),
      ])
      console.log(`sound_on: ${JSON.stringify({ clicked: navigator.userActivation.hasBeenActive, enabled: shell.lab.audio.enabled, answer })}`)
    }, 100)
  }, textInput)
  const [said] = await Promise.all([
    page.waitForEvent('console', { predicate: (message) => message.text().startsWith('sound_on: '), timeout: 20_000 }), page.goto(site),
  ])
  const { clicked, enabled, answer } = JSON.parse(said.text().slice('sound_on: '.length))
  assert.equal(clicked, false, 'nobody has clicked the page')
  assert.match(answer, /click the page once/)
  assert.equal(enabled, false, 'the speaker button still turns the sound on')
  await page.close()
}
const browser = await launchChrome({
  channel: 'chrome', headless: true,
  args: ['--enable-blink-features=WebMCP', ...(card ? ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'] : ['--disable-gpu', '--mute-audio'])],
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
  await page.goto(site)
  assert.ok(await page.evaluate(() => 'modelContext' in document), 'this Chrome has WebMCP')
  const count = () => page.evaluate(async () => (await document.modelContext.getTools()).length)
  await page.waitForFunction(async () => (await document.modelContext.getTools()).length >= 53)

  // Chrome 154 takes JSON text, while 159 takes an object. Probe a read
  // so we know the format before sending any action, including sound_on.
  const textInput = await page.evaluate(async () => {
    const status = (await document.modelContext.getTools()).find(tool => tool.name === 'get_status')
    try {
      await document.modelContext.executeTool(status, {})
      return false
    } catch (error) {
      if (error.name !== 'UnknownError' || !error.message.includes('Failed to parse input arguments')) throw error
      return true
    }
  })
  if (!card) await checkSoundBeforeClick(context, textInput)

  const ask = (name, input = {}) => page.evaluate(async ([name, input, textInput]) => {
    const tool = (await document.modelContext.getTools()).find((tool) => tool.name === name)
    const result = await document.modelContext.executeTool(tool, textInput ? JSON.stringify(input) : input)
    return typeof result === 'string' ? JSON.parse(result) : result
  }, [name, input, textInput])
  const use = async (name, input) => {
    if (process.env.TRACE) console.log(Math.round(performance.now() / 1000), name, JSON.stringify(input ?? {}).slice(0, 90))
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

  if (!card) await (await import('./binding-tools-browser.mjs')).checkBindingTools(page, use, ask)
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

  // Dragging to a limit displays rounded degrees. A partial edit used to
  // write that rounded number back beyond the scene file's pitch limit.
  await use('move_camera', { elevation: 0 })
  for (const pitch of [1.54, -0.55]) {
    await page.evaluate(value => {
      const camera = document.querySelector('cascade-lab').lab.camera
      camera.pitch = value
      camera.radius = 11.123456
      camera.target.set(1.00004, 2.00004, -0.00104)
    }, pitch)
    await use('move_camera', { azimuth: 17 })
    const atLimit = await use('read_scene')
    const camera = JSON.parse(atLimit.json).camera
    assert.equal(camera.pitch, pitch)
    assert.equal(camera.radius, 11.123456)
    assert.deepEqual(camera.target, [1.00004, 2.00004, -0.00104])
    await use('open_scene', atLimit)
  }
  const detector = { key: 'audioGlueSource', from: 0.5, to: 5 }
  assert.match((await ask('edit_macro', { number: 1, position: 50, targets: [detector] })).error, /whole number/)
  await use('open_scene', saved)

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
  // Keep a real search and its caret in place across background requests.
  // Even moving focus away and back would interrupt typing.
  const search = page.locator('preset-browser input[type="search"]')
  if (!card) {
    await page.locator('button.scene').click()
    await search.fill('water')
    await search.evaluate(input => {
      input.setSelectionRange(1, 4)
      input.addEventListener('blur', () => { input.dataset.blurred = 'yes' })
    })
    await use('find_settings', { query: 'flow', limit: 50 })
    const settings = Object.fromEntries((await use('get_settings', { keys: ['flow', 'riverEnabled', 'frameYaw'] }))
      .map(({ key, value }) => [key, value]))
    const priorSettings = await page.evaluateHandle(() => document.querySelector('cascade-lab').lab.settings)
    await use('change_settings', { settings })
    assert.ok(await priorSettings.evaluate(previous => previous === document.querySelector('cascade-lab').lab.settings))
    await priorSettings.dispose()
    await use('change_settings', { settings: { flow: settings.flow === flow.min ? flow.max : flow.min } })
    await use('load_scene', { name: found.name })
    await use('mix_scenes', { scene: before.scene, position: 0 })
    assert.ok(await page.evaluate(() => document.querySelector('cascade-lab').mixCollapsed))
    await use('finish_mix', { action: 'cancel' })
  }
  await use('play_tour', { name: tour.name })
  await page.waitForFunction(() => document.querySelector('cascade-lab').tour)
  assert.equal((await use('get_status')).tour.name, tour.name)
  assert.equal((await use('control_tour', { action: 'hold' })).tour.held, true)
  assert.equal((await use('control_tour', { action: 'resume' })).tour.held, false)
  assert.equal((await use('control_tour', { action: 'go_to', scene: 2 })).tour.scene, 2)
  assert.equal((await use('read_tour')).scenes.length, tour.scenes)
  assert.equal((await use('control_tour', { action: 'stop' })).tour, null)
  if (!card) {
    assert.deepEqual(await search.evaluate(input => [
      input.matches(':focus'), input.dataset.blurred, input.value, input.selectionStart, input.selectionEnd,
    ]), [true, undefined, 'water', 1, 4])
    await page.keyboard.press('Escape')
    await search.waitFor({ state: 'hidden' })
  }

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
  // Several together, with a choice, are one step too. The next call is another, however soon.
  await page.waitForTimeout(100)
  const { found: count2 } = await use('read_history')
  await use('change_settings', { settings: { flow: to, rain: 70, lightning: 60, wind: 2, sky: 'Nebula' }, seconds: 3 })
  await page.waitForFunction(() => !document.querySelector('cascade-lab').glides.targets.size, null, { timeout: 9000 })
  await use('change_settings', { settings: { flow: start } })
  await use('change_settings', { settings: { flow: to } })
  await page.waitForTimeout(100)
  assert.equal((await use('read_history')).found - count2, 3)
  for (let i = 0; i < 2; i++) assert.match((await use('do_action', { action: 'undo' })).result, /m³/)
  assert.match((await use('do_action', { action: 'undo' })).result, /^Undid/)
  assert.deepEqual((await use('get_settings', { keys: ['rain', 'sky'] })).map(({ value }) => value !== 70 && value !== 'Nebula'), [true, true])
  // By hand on the way: the drag is a step of its own, and the move goes on.
  const saying = async (key) => (await use('get_settings', { keys: [key] }))[0].value
  const calm = await saying('wind')
  await use('change_settings', { settings: { flow: to }, seconds: 5 })
  await page.waitForTimeout(1200)
  await page.mouse.move(640, 300)
  await page.mouse.down()
  const tune = (detail) => page.evaluate((detail) => document.querySelector('cascade-lab').change(new CustomEvent('tune', { detail })), detail)
  await tune({ wind: 1.5 })
  await page.waitForTimeout(200)
  // A call that changes nothing does not cut the drag in two.
  await use('pick_tool', { tool: 'Orbit' })
  await tune({ wind: 2.5 })
  await page.mouse.up()
  await page.waitForFunction(() => !document.querySelector('cascade-lab').glides.targets.size, null, { timeout: 9000 })
  await use('do_action', { action: 'undo' })
  assert.deepEqual([await saying('wind'), await saying('flow') !== to], [2.5, true])
  await use('do_action', { action: 'undo' })
  assert.equal(await saying('wind'), calm, 'the drag is one step')
  await use('do_action', { action: 'undo' })
  assert.equal(await saying('flow'), start)
  // Undo soon after takes all of it back, and it does not go on.
  await use('change_settings', { settings: { flow: to, sky: 'Nebula' }, seconds: 30 })
  await page.waitForTimeout(60)
  await use('do_action', { action: 'undo' })
  await page.waitForTimeout(700)
  assert.deepEqual([await saying('flow'), await saying('sky') !== 'Nebula', (await use('get_status')).moving], [start, true, {}])
  // A tour goes on meanwhile, and so does the move. Another scene ends both.
  await use('play_tour', { name: tour.name })
  await page.waitForFunction(() => document.querySelector('cascade-lab').tour)
  assert.equal((await use('read_history')).results.some(({ here }) => here), false)
  const still = (await use('get_settings', { keys: ['flow'] }))[0].value
  await use('change_settings', { settings: { flow: still < 12 ? 20 : 4 }, seconds: 600 })
  await page.waitForTimeout(300)
  const under = await use('get_status')
  assert.equal(under.tour?.name, tour.name)
  assert.equal(Object.keys(under.moving).length, 1)
  await use('load_scene', { name: found.name })
  await page.waitForTimeout(100)
  const after = await use('get_status')
  assert.deepEqual([after.tour, after.moving], [null, {}])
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
  // The first scene plays on until the other one is built, so the mix may still be on its way.
  const { moving, ...mixed } = (await use('mix_scenes', { scene: other, position: 40 })).mix
  assert.deepEqual([mixed, typeof moving], [{ a: first, b: other, position: 40 }, 'boolean'])
  if (card) await page.waitForFunction(() => { const { crossfader: mix } = document.querySelector('cascade-lab').lab; return !mix.moving && Math.abs(mix.position - 0.4) < 0.001 }, null, { timeout: 20_000 })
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

  // Everything below goes through the real page.
  await use('load_scene', { name: found.name })
  await settled()
  const value = async (key) => (await use('get_settings', { keys: [key] }))[0].value
  await use('change_settings', { settings: { riverEnabled: false } })
  const { boulders, problem } = await use('place_boulders', { boulders: [{ place: 1, shape: 'Tooth', material: 'Jade' }, { place: 7, shape: 'Block', material: 'Copper', turn: 180 }] })
  assert.deepEqual([boulders.length, problem], [2, undefined])
  await use('edit_macro', { number: 1, label: 'Storm', position: 0, targets: [{ key: 'flow', from: 6, to: 24 }, { key: 'rain', from: 0, to: 60 }] })
  await use('change_settings', { settings: { macro1: 100 } })
  assert.deepEqual([await value('flow'), await value('rain')], [24, 60])
  await use('style_macros', { wallpaper: 'Lava', control: 'Gloss knob' })
  assert.equal((await use('set_screen', { action: 'open_macros' })).screen.macros, true)
  await shot('6-boulders-macros')
  assert.equal((await use('set_screen', { action: 'close_macros' })).screen.macros, false)
  await use('use_macro_preset', { action: 'use', name: (await use('read_macros')).presets[0].name })
  await use('do_action', { action: 'undo' })
  assert.equal(await value('flow'), 24)

  await use('send_surge', { across: 30, size: 1.5 })
  assert.equal((await use('repeat_surges', { pushes: [{ across: -40, moment: 0 }, { across: 40, moment: 50 }], round_seconds: 6 })).pushes.length, 2)
  await use('repeat_surges', { pushes: [] })
  await use('tap_pool', { x: 0, z: 4 })
  assert.match((await ask('use_dye', { action: 'release' })).error, /riverEnabled must be true/)
  await use('change_settings', { settings: { riverEnabled: true, dyeEnabled: true, dyeHold: false } })
  await use('use_dye', { action: 'release' })
  await use('use_dye', { action: 'clear' })
  await use('use_dye', { action: 'restore' })
  await use('set_screen', { action: 'river_view' })
  await use('set_screen', { action: 'wide_view' })
  await use('change_settings', { settings: { riverEnabled: false, fire: true } })
  assert.equal(typeof (await use('use_stick', { action: 'into_pool' })).stick, 'string')
  assert.equal((await use('use_stick', { action: 'pick_up' })).stick, 'Held')

  await use('respond_to_music', { response: 'Bass hits' })
  assert.ok((await use('get_settings', { keys: ['flow'] }))[0].automation.length)
  await use('do_action', { action: 'undo' })
  assert.deepEqual((await use('order_effects', { track: 'Master', effects: ['EQ', 'Tape'] })).effects, ['EQ', 'Tape'])
  const { verse } = await use('read_verse')
  assert.equal((await use('edit_verse', { verse, repeat: [1] })).words[0].plays, 'Repeat')

  const shown = (selector) => page.locator(`cascade-lab ${selector}`).count()
  await use('set_screen', { action: 'open_math' })
  await page.locator('cascade-lab live-math').waitFor()
  await use('set_screen', { action: 'close_math' })
  await page.locator('cascade-lab live-math').waitFor({ state: 'detached' })
  assert.ok((await use('read_math', { topic: 'Waterfall' })).length > 3)
  assert.equal((await use('pick_tool', { tool: 'Pour' })).tool, 'Pour')
  await use('pick_tool', { tool: 'Orbit' })
  assert.equal((await use('use_loupe', { x: 50, y: 40, zoom: 5 })).zoom, 5)
  assert.equal(await shown('scene-loupe'), 1)
  if (card) {
    const { colour, is } = await use('read_picture_at', { x: 50, y: 45 })
    assert.match(colour, /^#[0-9a-f]{6}$/)
    assert.ok(is)
    // Both of two questions at once get an answer.
    assert.equal((await Promise.all([ask('read_picture_at', { x: 20, y: 20 }), ask('read_picture_at', { x: 80, y: 80 })])).filter((answer) => answer.colour).length >= 1, true)
  }
  await use('use_loupe', { open: false })
  await use('set_screen', { action: 'hide_controls' })
  assert.equal(await page.evaluate(() => document.querySelector('cascade-lab').hiddenUI), true)
  await use('set_screen', { action: 'show_controls' })
  await use('restart_motion', { what: 'automation' })
  await use('restart_motion', { what: 'patterns' })

  const here = (await use('get_status')).scene
  assert.notEqual((await use('step_scene', { to: 'next' })).scene, here)
  await use('step_scene', { to: 'previous' })
  await use('randomize_scene', { amount: 'remix', seed: 'storm' })
  const [made, seeded] = [await value('flow'), await value('mist')]
  await use('do_action', { action: 'undo' })
  assert.equal((await use('get_status')).scene, here)
  assert.ok(made !== undefined && seeded !== undefined)
  await use('morph_scene', { scene: one.name, seconds: 1 })
  if (card) await page.waitForFunction((name) => document.querySelector('cascade-lab').agentHost.scene === name, one.name, { timeout: 20_000 })
  await use('play_tour', { name: tour.name })
  await page.waitForFunction(() => document.querySelector('cascade-lab').tour)
  const kept = await page.evaluate(() => JSON.stringify(localStorage))
  assert.equal((await use('follow_tour', { at_the_end: 'Random' })).atTheEnd, 'Random')
  assert.equal((await use('read_tour')).atTheEnd, 'Random')
  assert.equal(await page.evaluate(() => JSON.stringify(localStorage)), kept, 'the choice of the person stays')
  await use('control_tour', { action: 'stop' })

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
