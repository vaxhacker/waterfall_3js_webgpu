// After building the hosted suite, run node tools/suite-review.mjs dist .cache/suite-review.
// Only the files in site.json are served. Each visit gets an empty, disposable browser
// context. There is no existing song, saved scene, device connection or signed-in tab.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { serveFirefox } from '../tests/firefox-server.mjs'
import { launchChrome } from '../tests/launch-chrome.mjs'
import { explorerRows } from '../tests/explorer-rows.mjs'
import { launcher } from '../tests/app-launcher.mjs'

const [, , directory = 'dist', output = '.cache/suite-review'] = process.argv
const only = process.env.SUITE_REVIEW_ONLY
const routes = { music: 'products/waterfallmusic/index.html', sim: '' }
if (only && !Object.hasOwn(routes, only)) throw Error('SUITE_REVIEW_ONLY must be music or sim')
const layouts = { desktop: { width: 1440, height: 960 }, phone: { width: 390, height: 844 } }
const report = {
  revision: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  run: process.env.GITHUB_RUN_ID,
  visits: [],
}
await mkdir(output, { recursive: true })
const save = () => writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n')
const message = error => String(error.message ?? error).split('\n')[0].slice(0, 220)

// A control in a hidden preview can have the right name. Require its visible,
// mounted counterpart, and let the custom element paint before taking the shot.
async function visible(view, timeout = 10000) {
  await view.waitFor({ state: 'visible', timeout })
  await view.evaluate(async element => {
    await element.updateComplete
    await document.fonts.ready
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
  })
}

async function capture(page, visit, name, subject) {
  const { layout, product } = visit
  const file = layout + '-' + product + '-' + name + '.png'
  if (subject) await visible(subject)
  if (product === 'music') {
    // Devices must still have the same transport after the mixer closes.
    const transport = page.locator('music-dock music-toolbar')
    if ((await transport.count()) !== 1) throw Error('Expected one Music transport')
    await visible(transport)
  }
  if (layout === 'desktop') await page.mouse.move(0, 0)
  const pixels = await page.screenshot({ animations: 'disabled', scale: 'css', timeout: 30000 })
  const { width, height } = layouts[layout]
  if (pixels.readUInt32BE(16) !== width || pixels.readUInt32BE(20) !== height)
    throw Error('Unexpected viewport size for ' + file)
  // Sample the pixels actually sent by Chrome, including WebGPU layers. No edits.
  const colors = await page.evaluate(async bytes => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + bytes
    await img.decode()
    const ctx = new OffscreenCanvas(96, 64).getContext('2d')
    ctx.drawImage(img, 0, 0, 96, 64)
    return new Set(new Uint32Array(ctx.getImageData(0, 0, 96, 64).data.buffer)).size
  }, pixels.toString('base64'))
  if (colors < 100) throw Error('Frame has too little image detail')
  const sha256 = createHash('sha256').update(pixels).digest('hex')
  const duplicate = visit.images.find(previous => previous.sha256 === sha256)
  if (duplicate) throw Error('Same frame as ' + duplicate.file)
  await writeFile(join(output, file), pixels)
  visit.images.push({ file, colors, sha256 })
  console.log('Captured', file)
}

async function music(page, visit, shot) {
  await page.waitForFunction(() => {
    const opening = document.querySelector('music-opening')
    if (opening?.hasAttribute('failure')) throw Error(opening.textContent)
    return !!window.waterfallMusic && !opening
  }, undefined, { timeout: 90000 })
  visit.catalog = await page.evaluate(() => {
    const { desktop, launcher, shell, sequence, project, receiver, transport } = window.waterfallMusic
    return {
      initial: desktop.active,
      shortcuts: shell.shortcuts,
      newSong: {
        tempo: sequence.tempo, length: sequence.length, beatUnit: sequence.signature.unit,
        bars: sequence.bars ?? 'auto', loop: transport.loop, pingPong: transport.pingPong,
        concertA: receiver.tuning, tracks: project.tracks.midi.map(n => sequence.channelName(n)),
      },
      apps: desktop.apps.map(({ id, title }) => ({ id, title })),
      commands: launcher.apps.map(app => app.id),
    }
  })
  // Preserve the untouched first visit separately from the working project below.
  await shot('start', async () => {
    const desk = page.locator('duet-desktop')
    await desk.locator('img.backdrop').evaluateAll(images => Promise.all(images.map(image => image.decode())))
    return desk
  })
  const phone = visit.layout === 'phone'
  const reset = async () => {
    await page.keyboard.press('Escape')
    await page.locator('duet-desktop desktop-window').evaluateAll(async panels => {
      const { desktop, shell } = window.waterfallMusic
      for (const panel of panels) desktop.close(panel.id.slice('desktop-'.length))
      await shell.updateComplete
    })
  }
  const open = async id => {
    await reset()
    await page.evaluate(id => window.waterfallMusic.desktop.open(id), id)
    return page.locator('#desktop-' + id)
  }
  await shot('tracks', async () => {
    // Distinct tracks for the pads, melodic instrument and generator. No audio
    // is played, no project loaded from disk and no product defaults overwritten.
    visit.tracks = await page.evaluate(() => {
      const { project, sequence } = window.waterfallMusic
      const names = ['Drums', 'Keys', 'Pulse', 'Texture']
      while (project.tracks.audio.length < names.length) project.addAudioTrack()
      while (project.tracks.midi.length < names.length) project.addMidiTrack()
      names.forEach((name, i) => { sequence.renameChannel(i + 1, name) })
      sequence.selectChannel(1)
      return { midi: project.tracks.midi, audio: project.tracks.audio }
    })
    return (await open('midi')).locator('midi-channel-mixer')
  })
  await shot('apps', async () => {
    await reset()
    const menu = page.locator('duet-desktop nav instrument-menu')
    await menu.getByRole('button', { name: 'Apps', exact: true }).click()
    visit.catalog.menu = await menu.evaluate(element => ({
      grouped: [...(element.available ?? [])], tools: (element.extensions ?? []).map(item => item.id),
    }))
    return menu.getByRole('dialog', { name: 'Apps' })
  })
  await shot('picker', async () => {
    const chain = (await open('midi')).locator('music-track-chain').first()
    await chain.getByRole('button', { name: 'Add device', exact: true }).click()
    const picker = chain.getByRole('dialog', { name: /^Add a device to/ })
    await picker.getByRole('combobox', { name: 'Search devices' }).fill('drumwelt')
    await picker.getByRole('treeitem', { name: /drumwelt/i }).first().waitFor()
    return picker
  })

  // Use the desk's public device windows and the same add command as the
  // picker. Each opened editor must actually own the face of the chosen device.
  const device = async (place, key, face) => {
    await reset()
    await page.evaluate(place => window.waterfallMusic.windows.open(place), place)
    const chain = page.locator('desktop-window[data-guest] music-track-chain')
    await visible(chain)
    const selector = 'rack-device[data-device="' + key.slice(key.indexOf(':') + 1) + '"]'
    const row = chain.locator(selector).first()
    if ((await row.count()) === 0) await chain.evaluate((element, key) => element.add({ key }), key)
    const uid = await row.getAttribute('data-uid')
    await page.evaluate(async ({ place, uid }) => {
      const { windows, desktop } = window.waterfallMusic
      const parent = windows.idOf(place)
      await windows.open(place, uid)
      desktop.close(parent)
    }, { place, uid })
    return page.locator('desktop-window[data-guest] ' + selector + ' ' + face).first()
  }
  const views = [
    ['sequencer', 1, 'px', 'midi-step-editor'],
    ['drumwelt', 1, 'chain:legowelt', 'legowelt-drum'],
    ['wf33', 2, 'wf33', 'wf33-studio'],
    ['millrace', 3, 'generator:millrace', 'music-generator'],
    ['glassfin', 4, 'chain:glassfin', '[data-model="glassfin"]'],
    ['eq', 'Master', 'strip:EQ', 'eq-studio'],
    ['reverb', 'Master', 'strip:Reverb', 'reverb-device'],
  ]
  for (const [name, place, key, face] of views)
    await shot(name, () => device(place, key, face))
  await shot('reels', () => device('Master', 'strip:Tape', 'tape-studio'))
  await shot('tapelord', async () => {
    const deck = await device('Master', 'strip:Tape', 'tape-studio')
    await deck.getByRole('group', { name: 'Tape format' }).getByRole('button', { name: 'Cassette', exact: true }).click()
    await deck.locator('.deck footer b').filter({ hasText: 'TAPELORD' }).waitFor()
    const tape = deck.locator('svg.cassette')
    await tape.scrollIntoViewIfNeeded()
    return tape
  })
  for (const [id, panel] of [
    ['mixer', 'sound-mixer'], ['explorer', 'music-explorer tree-view'], ['four', 'music-four'],
    ['bindings', 'controller-studio'], ['knobs', 'music-knob-settings'], ['audio', 'audio-settings'],
    ['lfo', 'lfo-rack'], ['dsp-lab', 'music-dsp-lab'], ['export', 'music-export'],
    ['interface', 'interface-studio'], ['history', 'music-history'],
  ]) {
    if (phone && ['dsp-lab', 'interface', 'history'].includes(id)) continue
    await shot(id, async () => (await open(id)).locator(panel).first())
  }
}

async function simulation(page, visit, shot) {
  // Pause after a real WebGPU frame. Avoid another expensive SwiftShader
  // frame between observing readiness and interacting with the desktop.
  await page.waitForFunction(() => {
    const app = document.querySelector('cascade-lab')
    if (app?.error) throw Error(app.error)
    if (!app?.lab?.ready) return false
    app.lab.sim.paused = true
    return true
  }, undefined, { timeout: 240000, polling: 250 })
  const root = page.locator('cascade-lab')
  await page.waitForFunction(() => {
    const app = document.querySelector('cascade-lab')
    if (app.error) throw Error(app.error)
    return performance.getEntriesByName('cascade:materials').length && !app.lab.dirty
  }, undefined, { timeout: 120000, polling: 250 })
  visit.graphics = await root.evaluate(async ({ lab }) => {
    await lab.device.queue.onSubmittedWorkDone()
    return {
      width: lab.canvas.width, height: lab.canvas.height, software: lab.fit.software,
      materials: performance.getEntriesByName('cascade:materials').at(-1).detail,
    }
  })
  await shot('scene', () => root.locator('canvas[aria-label^="Interactive waterfall"]').first())
  const menu = launcher(root)
  await shot('apps', async () => {
    if (visit.layout === 'phone') await menu.trigger.tap()
    else await menu.trigger.click()
    await menu.dialog.waitFor()
    visit.apps = await menu.dialog.locator('[data-app]').evaluateAll(items => items.map(item => item.dataset.app))
    return menu.dialog
  })
  await page.keyboard.press('Escape')
  await shot('explorer', async () => {
    await root.getByRole('button', { name: 'Explorer', exact: true }).click()
    const explorer = explorerRows(root)
    await explorer.search.waitFor()
    await explorer.open('Fluid')
    return explorer.el
  })
  for (const [id, panel] of [
    ['designer', 'waterfall-designer'], ['mixer', 'sound-mixer'], ['textures', 'texture-studio'],
    ['forecast', 'local-forecast'], ['lfo', 'lfo-rack'], ['bindings', 'controller-studio'],
    ['field', 'field-recorder'], ['interface', 'interface-studio'], ['drop', 'tool-face'],
  ]) {
    if (visit.layout === 'phone' && ['lfo', 'field', 'forecast'].includes(id)) continue
    await shot(id, async () => {
      await page.keyboard.press('Escape')
      await root.evaluate(async (app, id) => {
        for (const window of app.shadowRoot.querySelectorAll('studio-window'))
          app.closeApp(new CustomEvent('app', { detail: window.id }))
        await app.updateComplete
        app.openApp(new CustomEvent('app', { detail: id }))
      }, id)
      return root.locator('studio-window#' + id + ' ' + panel).first()
    })
  }
}

async function visitDesktop(browser, url, layout, product) {
  const phone = layout === 'phone'
  const viewport = layouts[layout]
  const context = await browser.newContext({
    viewport, screen: viewport, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1,
    reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: false, locale: 'en-US',
  })
  const visit = { layout, product, viewport, path: routes[product], images: [], misses: [], errors: [] }
  report.visits.push(visit)
  try {
    await context.route('**/*', route => new URL(route.request().url()).origin === new URL(url).origin
      ? route.continue() : route.abort())
    const page = await context.newPage()
    page.setDefaultTimeout(12000)
    page.on('pageerror', error => visit.errors.push(message(error)))
    const response = await page.goto(url + visit.path, { waitUntil: 'domcontentloaded', timeout: 90000 })
    if (!response?.ok()) throw Error('HTTP ' + response?.status() + ' at /' + visit.path)
    visit.title = await page.title()
    visit.pageSha256 = createHash('sha256').update(await response.body()).digest('hex')
    const shot = async (name, prepare) => {
      try {
        await capture(page, visit, name, await prepare())
      } catch (error) {
        visit.misses.push({ name, reason: message(error) })
        console.warn(layout, product, name, message(error))
        if (page.isClosed()) throw error
      }
      await save()
    }
    await (product === 'music' ? music : simulation)(page, visit, shot)
  } catch (error) {
    visit.errors.push(message(error))
    console.error(layout, product, message(error))
  } finally {
    await save()
    await context.close()
  }
  // A missing optional view must not hide the evidence for the other product.
  const required = product === 'music' ? ['tracks', 'mixer'] : ['scene', 'designer']
  if (visit.errors.length || required.some(name => visit.misses.some(miss => miss.name === name))) process.exitCode = 1
}

const server = await serveFirefox(directory)
try {
  const browser = await launchChrome({
    channel: 'chrome', headless: true,
    args: ['--mute-audio', '--disable-background-networking', '--enable-unsafe-webgpu',
      '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'],
  })
  try {
    report.chrome = browser.version()
    for (const product of only ? [only] : Object.keys(routes))
      for (const layout of Object.keys(layouts)) await visitDesktop(browser, server.url, layout, product)
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
