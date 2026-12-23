// The whole path, with nothing replaced: an MCP request, the built helper,
// Chrome's local network rules, the key, the simulator and its picture.
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { request } from 'node:http'
import { chromium } from 'playwright-core'

const site = 'https://thewaterfall.co/'
const pictures = process.env.PICTURES ?? '.cache'
let ids = 0
function rpc(method, params) {
  return new Promise((resolve, reject) => {
    const sent = request('http://127.0.0.1:3255/mcp', { method: 'POST', headers: { 'content-type': 'application/json' } }, (response) => {
      let text = ''
      response.setEncoding('utf8').on('data', (part) => (text += part)).on('end', () => resolve(JSON.parse(text).result))
    })
    sent.on('error', reject)
    sent.end(JSON.stringify({ jsonrpc: '2.0', id: ++ids, method, params }))
  })
}
async function use(name, args = {}) {
  const { content: [first], isError } = await rpc('tools/call', { name, arguments: args })
  assert.ok(!isError, `${name}: ${first.text}`)
  return first.type === 'text' && /^[[{]/.test(first.text) ? JSON.parse(first.text) : first
}

async function withoutPicture(page) {
  await page.waitForFunction(() => document.querySelector('cascade-lab')?.hasUpdated)
  await page.evaluate(() => {
    const shell = document.querySelector('cascade-lab')
    shell.querySelector('launch-status')?.remove()
    shell.lab.ready = true
    shell.requestUpdate()
  })
}

/** `picture` waits for the real first frame and looks at it. Without it the
 * graphics adapter never answers, so the test needs no rendering at all. */
export async function checkRemote({ picture = false } = {}) {
  await mkdir(pictures, { recursive: true })
  const start = async () => {
    const helper = spawn(process.execPath, ['dist/waterfall-mcp.mjs'], { stdio: ['ignore', 'pipe', 'inherit'] })
    const [text] = await once(helper.stdout, 'data')
    assert.match(String(text), /Ready/)
    return helper
  }
  let helper = await start()
  const browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: picture ? ['--enable-unsafe-webgpu', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] : [],
  })
  try {
    const context = await browser.newContext({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: picture ? 1 : 2 })
    await context.route(site + '**', (route) => {
      const file = decodeURIComponent(new URL(route.request().url()).pathname.slice(1)) || 'index.html'
      return route.fulfill({ path: 'dist/' + file }).catch(() => route.fulfill({ status: 404 }))
    })
    const errors = []
    const open = async () => {
      const page = await context.newPage()
      if (!picture) await page.addInitScript(() =>
        Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: () => new Promise(() => {}) } }))
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(site)
      return page
    }
    const page = await open()
    const app = page.locator('cascade-lab')
    if (picture) await page.waitForFunction(() => document.querySelector('cascade-lab')?.lab?.ready, null, { timeout: 240_000 })
    else await withoutPicture(page)

    // Until the key turns nothing can reach the page.
    assert.match((await rpc('tools/call', { name: 'status' })).content[0].text, /key is off/)
    await app.evaluate((shell) => shell.openApp('mcp'))
    const panel = app.locator('remote-control')
    const key = panel.getByRole('switch', { name: 'MCP control' })
    await panel.getByRole('heading', { name: 'Off' }).waitFor()
    const lamp = app.locator('link-lamp').getByRole('button')
    assert.equal(await lamp.count(), 0, 'no lamp while the key is off')
    await page.screenshot({ path: `${pictures}/mcp-off.png` })

    // Chrome asks the person first. Until they agree the lamp must not say On.
    await context.clearPermissions()
    await key.click()
    await page.waitForTimeout(1500)
    const permission = await page.evaluate(async () => {
      try { return (await navigator.permissions.query({ name: 'loopback-network' })).state } catch { return 'unsupported' }
    })
    if (permission !== 'granted' && permission !== 'unsupported') {
      assert.equal(await panel.getByRole('heading', { name: 'On', exact: true }).count(), 0)
      const chrome = await context.newCDPSession(page)
      const { targetInfo: { browserContextId } } = await chrome.send('Target.getTargetInfo')
      const answer = (setting) => chrome.send('Browser.setPermission',
        { origin: new URL(site).origin, permission: { name: 'loopback-network' }, setting, browserContextId })
      await answer('denied')
      await panel.getByRole('heading', { name: 'Blocked by the browser' }).waitFor()
      await page.screenshot({ path: `${pictures}/mcp-blocked.png` })
      await answer('granted')
    }
    console.log('Chrome local network permission before the click was answered:', permission)
    await panel.getByRole('heading', { name: 'On', exact: true }).waitFor({ timeout: 15_000 })
    assert.equal(await key.getAttribute('aria-checked'), 'true')

    // The lamp at the orb blinks once for a request too short to see, then
    // stays lit. A longer one keeps it blinking.
    await app.locator('link-lamp').getByRole('button', { name: 'MCP control is on. Open MCP.' }).waitFor()
    await app.evaluate((shell) => {
      window.blinks = []
      const root = shell.renderRoot.querySelector('instrument-menu').renderRoot.querySelector('link-lamp').renderRoot
      root.addEventListener('animationstart', ({ animationName }) => window.blinks.push(animationName))
      root.addEventListener('animationiteration', () => window.blinks.push('whole'))
    })
    await use('status')
    await page.waitForFunction(() => window.blinks.includes('whole'))
    assert.deepEqual(await page.evaluate(() => window.blinks), ['blink', 'whole'])
    const steady = () => app.locator('link-lamp').locator('i:not([data-working])').waitFor()
    await steady()

    // Read, change, and see the change in the simulator itself.
    const status = await use('status')
    assert.deepEqual(status.openApps, ['mcp'])
    const { results: [flow] } = await use('find_settings', { query: 'flow rate', limit: 1 })
    assert.equal(flow.key, 'flow')
    await use('change_settings', { settings: { flow: 21 } })
    assert.equal(await app.evaluate((shell) => shell.editable.flow), 21)
    await use('act', { action: 'pause' })
    assert.equal(await app.evaluate((shell) => shell.lab.sim.paused), true)
    const bodies = () => app.evaluate((shell) => shell.lab.sim.bodies.length)
    const before = await bodies()
    await use('act', { action: 'drop', x: 1, z: 4 })
    assert.equal(await bodies(), before + 1)
    const view = await use('move_camera', { azimuth: 25, distance: 11 })
    assert.deepEqual([view.azimuth, view.distance], [25, 11])
    if (picture) {
      const { data, mimeType } = await use('take_picture', { size: 800 })
      const image = Buffer.from(data, 'base64')
      assert.ok(mimeType === 'image/jpeg' && image.length > 20_000, `picture is ${image.length} bytes`)
      await writeFile(`${pictures}/mcp-picture.jpg`, image)
    }
    const copy = (await rpc('tools/call', { name: 'read_scene' })).content[0].text
    const { results: [scene] } = await use('find_scenes', { query: 'Hidden Sanctuary', limit: 1 })
    await use('load_scene', { name: scene.name })
    assert.equal((await use('status')).scene, scene.name)
    await use('open_scene', { json: copy })
    const back = await use('status')
    assert.deepEqual([back.scene, back.camera.azimuth], [status.scene, 25])
    assert.equal((await use('get_settings', { keys: ['flow'] }))[0].value, 21)
    for (const id of ['orrery', 'mixer', 'color', 'widget']) {
      await use('set_app', { id, open: true })
      assert.ok((await use('status')).openApps.includes(id), id)
      await use('set_app', { id, open: false })
      assert.ok(!(await use('status')).openApps.includes(id), id)
    }
    const { results: [tour] } = await use('find_tours', { limit: 1 })
    await use('play_tour', { name: tour.name })
    assert.equal((await use('status')).tour.name, tour.name)
    if (picture) {
      // Stops change on drawn frames, so only this run can follow one.
      await use('control_tour', { action: 'next' })
      await page.waitForFunction(() => document.querySelector('cascade-lab').tour?.position === 1, null, { timeout: 120_000 })
    }
    await use('control_tour', { action: 'hold' })
    assert.equal((await use('status')).tour.held, true)
    await use('control_tour', { action: 'stop' })
    assert.equal((await use('status')).tour, null)
    assert.ok((await rpc('tools/call', { name: 'change_settings', arguments: { settings: { flow: 999 } } })).isError)
    await use('set_app', { id: 'mcp', open: true })
    await panel.getByRole('list', { name: 'Recent actions' }).getByText('Change settings').first().waitFor()
    await page.screenshot({ path: `${pictures}/mcp-on.png` })

    // Closing the window leaves the key turned. So does a helper restart.
    await app.evaluate((shell) => shell.toggleStudio('mcp'))
    assert.deepEqual((await use('status')).openApps, [])
    await steady()
    await page.screenshot({ path: `${pictures}/mcp-lamp.png`, clip: { x: 800, y: 0, width: 300, height: 90 } })
    await lamp.click()
    await panel.getByRole('heading', { name: 'On', exact: true }).waitFor()
    helper.kill()
    await once(helper, 'exit')
    await panel.getByRole('heading', { name: 'Looking for the helper' }).waitFor()
    await page.screenshot({ path: `${pictures}/mcp-looking.png` })
    helper = await start()
    await panel.getByRole('heading', { name: 'On', exact: true }).waitFor()

    // A new tab starts with the key off and takes over when it is turned.
    const other = await open()
    await withoutPicture(other)
    await other.locator('cascade-lab').evaluate((shell) => shell.openApp('mcp'))
    const second = other.locator('cascade-lab').locator('remote-control')
    await second.getByRole('heading', { name: 'Off' }).waitFor()
    await second.getByRole('switch').click()
    await second.getByRole('heading', { name: 'On', exact: true }).waitFor()
    await panel.getByText('The key was turned in another tab.').waitFor()
    await other.close()
    await key.click()
    await panel.getByRole('heading', { name: 'On', exact: true }).waitFor()
    await key.click()
    await panel.getByRole('heading', { name: 'Off' }).waitFor()
    assert.match((await rpc('tools/call', { name: 'status' })).content[0].text, /key (is|was turned) off/)
    assert.deepEqual(errors, [])
    console.log('Remote control: key, lamp, settings, scenes, tours, apps, camera and picture')
  } finally {
    await browser.close()
    helper.kill()
  }
}
