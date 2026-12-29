import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

export async function checkHall(page) {
  const reduced = await page.evaluate(() => {
    const { defaults, applyPatch, palette, updateWindowStyle } = window.model
    const el = document.createElement('hall-studio')
    el.id = 'hall-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:900px;max-height:100dvh;overflow:auto;z-index:500'
    el.pins = []
    el.writes = []
    el.signals = []
    el.video = []
    el.ticks = 0
    el.readTime = () => ++el.ticks * 0.1
    el.watchVideo = (canvas) => {
      el.video.push('start')
      el.screen = canvas
      return () => el.video.push('stop')
    }
    el.theme = (theme) => updateWindowStyle(el.style, { ...defaults, ...palette(theme), theme })
    el.theme('Lagoon')
    el.live = el.settings = {
      ...defaults,
      audioLevel: 21,
      gravity: 4.9,
      tubeRate: 0.37,
      tubeFlicker: 0.2,
      tubeFailures: 0.45,
      tubeSeed: 41,
      routes: { tubeKelvin: 3 },
    }
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.live = el.settings = applyPatch(el.settings, detail)
    })
    for (const type of ['pin-setting', 'map-lfo', 'toggle-audio', 'get-audio'])
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    document.body.append(el)
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  const host = page.locator('#hall-test')
  const role = (name, type = 'button') => host.getByRole(type, { name, exact: true })
  const slider = (name) => role(name, 'slider')
  const count = () => host.evaluate((el) => el.writes.length)
  const get = (key) => host.evaluate((el, key) => el.settings[key], key)
  const last = () => host.evaluate((el) => el.writes.at(-1))
  const preset = role('Gallery preset', 'combobox')
  const light = role('Tube preset', 'combobox')
  const jump = role('Find gallery controls', 'combobox')
  const power = role('Liminal Spaces power', 'switch')
  const camera = role('Gallery camera', 'combobox')
  const status = host.locator('.status')
  const look = slider('Look around the gallery')
  const walk = slider('Walk the gallery')
  const room = host.locator('canvas.room')
  const undo = role('Undo gallery edit')
  const original = page.viewportSize()
  try {
    await page.setViewportSize({ width: 1100, height: 800 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await power.waitFor()
    assert.equal(await count(), 0)
    assert.equal(await host.getByRole('switch').count(), 1)
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    assert.match(await status.innerText(), /Power off/i)
    assert.match(await status.textContent(), /0 saved/)
    assert.match(await host.locator('hall-screen .size').textContent(), /Preview 8 bays/)
    assert.equal(await host.locator('preset-picker button').count(), 0)
    const sliders = await host.locator('flow-slider').evaluateAll(nodes => nodes.map(n => n.param))
    const landscape = role('Gallery landscape', 'combobox')
    const wall = role('Spillway wall')
    assert.deepEqual(await landscape.locator('option').allTextContents(), ['Share banks', 'Fit to banks', 'Replace land'])
    assert.equal(await wall.getAttribute('data-setting'), 'hallBack')
    const fit = await host.locator('flow-select').evaluate(el => el.field)
    assert.equal(fit, 'hallCut')
    const controls = [...sliders, fit, 'hallBack']
    assert.equal(controls.length, 42)
    assert.equal(new Set(controls).size, 42)
    const owned = [...controls.filter((key) => !['tubeRate', 'tubeFlicker'].includes(key)), 'hallBypass'].sort()

    await page.waitForFunction(() => {
      const root = document.querySelector('#hall-test').shadowRoot.querySelector('hall-screen').shadowRoot
      return root.querySelector('.room').width > 300 || !root.querySelector('.plan').hidden
    })
    if (await room.isVisible()) {
      const lit = await lightLevel(page, room)
      await slider('Preview · Tube brightness').press('Home')
      let dark = await lightLevel(page, room)
      for (let attempt = 0; dark >= lit * 0.8 && attempt < 3; attempt++) dark = await lightLevel(page, room)
      assert.ok(dark < lit * 0.8, `Lamp output stayed at ${dark} from ${lit}`)
      await undo.click()
      assert.equal(await get('tubePower'), 1.35)
    }
    const navigation = await count()
    await jump.selectOption({ label: 'Fluorescents' })
    assert.equal(await count(), navigation)
    assert.ok(await host.locator('.scroll').evaluate((el) => el.scrollTop > 0))
    for (const name of ['Municipal', 'Last shift', 'Two banks']) {
      const n = await count()
      await light.selectOption(name)
      await light.selectOption(name)
      assert.equal(await count(), n + 1)
      assert.equal(await light.inputValue(), name)
      assert.equal(await get('hallBays'), 0)
      assert.equal(await power.getAttribute('aria-checked'), 'false')
      assert.deepEqual(Object.keys(await last()).sort(), [
        'tubeBridge',
        'tubeFault',
        'tubeGreen',
        'tubeHue',
        'tubeKelvin',
        'tubePower',
        'tubeSides',
        'tubeTint',
        'tubeVariance',
        'tubeWear',
      ])
    }
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await power.tap()
    else await power.click()
    assert.deepEqual(await last(), { hallBypass: false, hallBays: 8 })
    assert.equal(await get('tubeSides'), 4980)
    await power.press('Space')
    assert.deepEqual(await last(), { hallBypass: true })
    assert.match(await status.textContent(), /8 saved/)
    assert.equal(await get('hallBays'), 8)
    await undo.click()
    assert.equal(await power.getAttribute('aria-checked'), 'true')
    assert.equal(await get('tubeSides'), 4980)

    const names = await preset.locator('option').evaluateAll((list) => list.map((item) => item.value).filter(Boolean))
    for (const name of names) {
      const n = await count()
      await preset.selectOption(name)
      await preset.selectOption(name)
      assert.equal(await count(), n + 1)
      assert.deepEqual(Object.keys(await last()).sort(), owned)
      assert.equal(await preset.inputValue(), name)
      assert.equal(await power.getAttribute('aria-checked'), String(name !== 'Remove building'))
    }
    assert.equal(await get('hallBays'), 0)
    for (const [key, value] of Object.entries({
      audioLevel: 21,
      gravity: 4.9,
      tubeRate: 0.37,
      tubeFlicker: 0.2,
      tubeFailures: 0.45,
      tubeSeed: 41,
      routes: { tubeKelvin: 3 },
    }))
      assert.deepEqual(await get(key), value)
    await preset.selectOption('Night attendant')
    await jump.selectOption({ label: 'Architecture' })
    assert.equal(await get('hallCut'), 2)
    await landscape.press('Home')
    assert.equal(await get('hallCut'), 0)
    await landscape.press('ArrowDown')
    assert.equal(await get('hallCut'), 1)
    await landscape.press('End')
    assert.equal(await get('hallCut'), 2)
    const back = await get('hallBack')
    const edits = await count()
    await wall.press('Space')
    assert.equal(await get('hallBack'), 1 - back)
    await undo.click()
    assert.equal(await get('hallBack'), back)
    assert.equal(await get('hallCut'), 2)
    assert.equal(await count(), edits + 2)
    assert.equal(await undo.isDisabled(), true)
    await slider('Gallery ceiling').press('ArrowUp')
    assert.equal(await preset.inputValue(), '')
    await undo.click()
    assert.equal(await preset.inputValue(), 'Night attendant')
    await role('Edit value · Gallery ceiling').click()
    const exact = host.getByLabel('Exact value · Gallery ceiling')
    await exact.fill('7.035')
    await exact.press('Enter')
    assert.equal(await get('hallHeight'), 7.035)
    await role('Pin Gallery ceiling').click()
    await role('LFO A · Tube brightness').click()
    await checkSidechain(role('Sidechain · Gallery haze'), 'hallMist')
    await jump.selectOption({ label: 'Porcelain' })
    await role('Map LFO · Ceramic hue').click()
    await role('LFO D · Ceramic hue').click()
    assert.deepEqual(await host.evaluate((el) => el.signals), [
      ['pin-setting', 'hallHeight'],
      ['map-lfo', { key: 'tubePower', bit: 1 }],
      ['map-lfo', { key: 'tileHue', bit: 8 }],
    ])
    await host.evaluate((el) => {
      el.live = { ...el.settings, tubePower: 2.66, tileHue: 202 }
    })
    await host.getByText('→ 2.66×', { exact: true }).waitFor()
    await host.getByText('→ 202°', { exact: true }).waitFor()
    assert.equal(await get('tubePower'), 1.58)

    await preset.selectOption('Pool rooms')
    const width = slider('Preview · Pool half-width')
    const box = await width.boundingBox()
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    const drag = async (dx) => {
      await page.mouse.move(x, y)
      await page.mouse.down()
      const held = () => width.evaluate(async el => {
        await el.getRootNode().host.updateComplete
        return el.hasAttribute('data-manual-hold')
      })
      assert.ok(await held(), 'the press survives the first redraw')
      await page.mouse.move(x + dx / 2, y, { steps: 2 })
      assert.ok(await held(), 'a drag survives the echoed value')
      await page.mouse.move(x + dx, y, { steps: 2 })
      assert.ok(await held())
    }
    const before = await count()
    await drag(37)
    assert.ok((await get('hallWidth')) > 6)
    assert.ok((await count()) >= before + 3)
    await page.keyboard.press('Escape')
    await page.mouse.move(x + 43, y)
    await page.mouse.up()
    assert.equal(await get('hallWidth'), 4.32)
    await drag(28)
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await page.mouse.up()
    assert.equal(await get('hallWidth'), 4.32)
    assert.equal(await width.getAttribute('data-manual-hold'), null)
    await drag(28)
    await page.mouse.up()
    assert.equal(await width.getAttribute('data-manual-hold'), null)
    assert.ok((await get('hallWidth')) > 6)
    await undo.click()
    assert.equal(await get('hallWidth'), 4.32)
    await drag(25)
    await host.evaluate(el => { el.settings = { ...el.settings, hallWidth: 5.15 } })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await get('hallWidth'), 5.15, 'Escape keeps a later width change')
    assert.ok(await undo.isDisabled())
    await slider('Preview · Gallery haze').press('ArrowUp')
    assert.equal(await get('hallMist'), 0.24)
    await slider('Preview · Tube brightness').press('Home')
    assert.equal(await get('tubePower'), 0)
    await preset.selectOption('Service tunnel')
    const writes = await count()
    if (await room.isVisible()) {
      const frame = async () => {
        await page.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        )
        return room.screenshot()
      }
      const initial = await frame()
      const lens = await look.boundingBox()
      const cx = lens.x + lens.width / 2,
        cy = lens.y + lens.height / 2
      await page.mouse.move(cx, cy)
      await page.mouse.down()
      await page.mouse.move(cx + 70, cy)
      assert.ok(Number(await look.inputValue()) > 10)
      await page.keyboard.press('Escape')
      await page.mouse.up()
      assert.equal(await look.inputValue(), '0')
      await look.press('d')
      await look.press('w')
      assert.equal(await look.inputValue(), '5')
      assert.ok(Number(await walk.inputValue()) > 0)
      await walk.press('End')
      assert.ok(!(await frame()).equals(initial))
      await walk.press('Home')
      await look.press('0')
      assert.equal(await look.inputValue(), '0')
      const seen = await host.evaluate((el) => el.ticks)
      await host.evaluate((el) => {
        el.running = true
      })
      await page.waitForFunction((n) => document.querySelector('#hall-test').ticks > n + 1, seen)
      await host.evaluate((el) => {
        el.style.display = 'none'
      })
      await page.waitForTimeout(420)
      const asleep = await host.evaluate((el) => el.ticks)
      await page.waitForTimeout(420)
      assert.equal(await host.evaluate((el) => el.ticks), asleep)
      // Coming back draws with the programs it already has.
      const kept = await room.evaluate((el) => {
        const gl = el.getContext('webgl2')
        const link = gl.linkProgram
        gl.links = 0
        gl.linkProgram = (id) => {
          gl.links++
          link.call(gl, id)
        }
        return el.width
      })
      assert.ok(kept > 300, 'the hidden preview keeps its picture')
      await host.evaluate((el) => {
        el.style.display = 'block'
      })
      await page.waitForFunction((n) => document.querySelector('#hall-test').ticks > n + 1, asleep)
      assert.equal(await room.evaluate((el) => el.getContext('webgl2').links), 0, 'showing it again builds shaders')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.waitForTimeout(120)
      const ticks = await host.evaluate((el) => el.ticks)
      await page.waitForTimeout(320)
      assert.equal(await host.evaluate((el) => el.ticks), ticks)
    }
    await camera.selectOption('stage')
    await host.locator('canvas.stage').waitFor()
    assert.ok(await walk.isDisabled())
    assert.equal(await host.locator('.target').count(), 0)
    const events = () => host.evaluate((el) => el.video)
    assert.deepEqual(await events(), ['start'])
    await host.evaluate((el) => {
      el.style.display = 'none'
    })
    await page.waitForFunction(() => document.querySelector('#hall-test').video.at(-1) === 'stop')
    await host.evaluate((el) => {
      el.style.display = 'block'
    })
    await page.waitForFunction(() => document.querySelector('#hall-test').video.at(-1) === 'start')
    await camera.selectOption('room')
    assert.deepEqual(await events(), ['start', 'stop', 'start', 'stop'])
    assert.equal(await count(), writes)
    await checkLayout(host)
    if (await room.isVisible()) {
      const left = await room.evaluate((el) => {
        document.querySelector('#hall-test').remove()
        return el.width
      })
      assert.equal(left, 1, 'closing releases the preview')
    }
    console.log(
      'Liminal Spaces walkthrough, power, 42 controls, scoped presets, scene feed and 245–940 px layouts passed',
    )
  } finally {
    // A failed navigation can detach the fixture. Preserve the original
    // failure instead of waiting for an element that has already gone.
    await page.evaluate(() => document.getElementById('hall-test')?.remove())
    if (original) await page.setViewportSize(original)
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : null })
  }
}

// Sample the rendered picture at fixed camera and time, including reflections.
async function lightLevel(page, canvas) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const shot = await canvas.screenshot()
  return page.evaluate(
    async (url) => {
      const img = new Image()
      img.src = url
      await img.decode()
      const c = document.createElement('canvas')
      c.width = 64
      c.height = 32
      const context = c.getContext('2d')
      context.drawImage(img, 0, 0, c.width, c.height)
      const px = context.getImageData(0, 0, c.width, c.height).data
      let light = 0
      for (let i = 0; i < px.length; i += 4) light += 0.213 * px[i] + 0.715 * px[i + 1] + 0.072 * px[i + 2]
      return light / (c.width * c.height)
    },
    `data:image/png;base64,${shot.toString('base64')}`,
  )
}

async function checkLayout(host) {
  const issues = await host.evaluate(async (el) => {
    el.style.maxHeight = 'none'
    const root = el.shadowRoot
    const screen = root.querySelector('hall-screen').shadowRoot
    const nodes = [
      el,
      ...root.querySelectorAll(
        '.housing,header,.program,.power,h2,.master,.detail,.bar,.scroll,.group,.parameter,.knob,flow-slider,flow-select,.toggle-row,preset-picker',
      ),
      ...screen.querySelectorAll('.walk,.screen,.target'),
    ]
    const sliders = [...root.querySelectorAll('flow-slider')]
    const problems = []
    for (const theme of ['Lagoon', 'Windows 3.11']) {
      el.theme(theme)
      for (const width of [
        940, 900, 825, 824, 710, 705, 670, 650, 640, 639, 520, 445, 444, 410, 390, 384, 383, 350, 320, 316, 315, 305,
        280, 270, 245,
      ]) {
        el.style.width = `${width}px`
        for (const node of nodes)
          if (node.scrollWidth > node.clientWidth + 1)
            problems.push([theme, width, node.param || node.className || node.localName, 'overflow'])
        for (const slider of sliders.filter((n) => n.rotary)) {
          const pin = slider.querySelector('button.pin').getBoundingClientRect()
          const knob = slider.shadowRoot.querySelector('.rotor').getBoundingClientRect()
          if (pin.left < knob.right) problems.push([theme, width, slider.param, 'pin'])
        }
        if (width === 900 && el.scrollHeight > 620) problems.push([theme, width, el.scrollHeight])
      }
    }
    return problems.slice(0, 20)
  })
  assert.deepEqual(issues, [])
}
