import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

export async function checkSaver(page) {
  const keys = await page.evaluate(() => {
    const { defaults, applyPatch, instruments, updateWindowStyle, palette } = window.model
    const panel = document.createElement('saver-studio')
    panel.id = 'saver-test'
    panel.style.cssText = 'position:fixed;inset:0 auto auto 0;width:900px;max-height:100dvh;overflow:auto;z-index:500'
    panel.settings = {
      ...defaults, gravity: 5.17, checkerBall: 0.5, audioPad: 45, frameYaw: 32, codeRows: 80,
      routes: { toastSpeed: 2 },
    }
    panel.running = true
    panel.pins = []
    panel.writes = []
    panel.signals = []
    panel.subscriptions = []
    panel.theme = theme => updateWindowStyle(panel.style, { ...defaults, theme, ...palette(theme) })
    panel.theme('Lagoon')
    panel.watchVideo = canvas => {
      panel.subscriptions.push('start')
      panel.screen = canvas
      return () => panel.subscriptions.push('stop')
    }
    panel.addEventListener('tune', ({ detail }) => {
      panel.writes.push(detail)
      panel.settings = applyPatch(panel.settings, detail)
    })
    for (const name of ['map-lfo', 'pin-setting', 'toggle-audio', 'open-input'])
      panel.addEventListener(name, ({ detail }) => panel.signals.push([name, detail]))
    document.body.append(panel)
    return Object.values(instruments).find(spec => spec.keys.includes('saverBypass')).keys.slice().sort()
  })
  const host = page.locator('#saver-test')
  const button = name => host.getByRole('button', { name, exact: true })
  const slider = name => host.getByRole('slider', { name, exact: true })
  const list = host.getByRole('listbox', { name: 'Screensaver program' })
  const option = name => list.getByRole('option', { name, exact: true })
  const filter = host.getByLabel('Program collection', { exact: true })
  const layers = host.getByLabel('Edit layer', { exact: true })
  const power = host.getByRole('switch', { name: 'Screensaver power' })
  const count = () => host.evaluate(el => el.writes.length)
  const read = key => host.evaluate((el, key) => el.settings[key], key)
  const last = () => host.evaluate(el => el.writes.at(-1))
  const selected = () => list.locator('[aria-selected=true]').evaluateAll(rows => rows.map(row => row.ariaLabel))
  const write = async (name, value) => {
    await button(`Edit value · ${name}`).click()
    const input = host.getByLabel(`Exact value · ${name}`)
    await input.fill(String(value))
    await input.press('Enter')
  }
  try {
    await power.waitFor()
    assert.equal(await count(), 0)
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    assert.deepEqual(await host.evaluate(el => {
      el.fields = [...el.shadowRoot.querySelectorAll('flow-slider')]
      return [...el.fields.map(slider => slider.param), 'saverBypass'].sort()
    }), keys)
    await power.click()
    assert.equal(await count(), 1)
    assert.equal(await read('toasters'), 7)
    assert.deepEqual(await selected(), ['Breakfast flight'])
    await option('Breakfast flight').click()
    assert.equal(await count(), 1)

    const speed = slider('Cruise speed')
    await speed.press('ArrowUp')
    assert.equal(await read('toastSpeed'), 1.01)
    assert.deepEqual(await selected(), [])
    assert.match(await host.locator('.status').innerText(), /Custom/)
    await write('Cruise speed', -1.7)
    await power.press('Space')
    assert.deepEqual(await last(), { saverBypass: true })
    await slider('Loose toast').press('ArrowDown')
    assert.deepEqual(await last(), { toastSlices: 6 })
    assert.equal(await read('saverBypass'), true)
    await power.click()
    assert.deepEqual(await last(), { saverBypass: false })
    assert.equal(await read('toastSpeed'), -1.7)
    assert.equal(await read('toastSlices'), 6)

    await button('Pin Cruise speed').click()
    await button('Map LFO · Cruise speed').click()
    await button('LFO A · Cruise speed').click()
    await toggleSidechain(button('Sidechain · Cruise speed'))
    await button('Map LFO · Cruise speed').click()
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'toastSpeed'], ['map-lfo', { key: 'toastSpeed', bit: 1 }],
      ['map-lfo', { key: 'toastSpeed', bit: 16 }],
    ])

    await power.click()
    const beforeFilter = await count()
    await filter.selectOption('Classic')
    assert.equal(await count(), beforeFilter)
    assert.equal(await list.getByRole('option').count(), 6)
    await list.press('Home')
    assert.deepEqual(await selected(), ['Bubbles'])
    const announced = () => list.evaluate(el => el.querySelector('#' + el.getAttribute('aria-activedescendant'))?.ariaLabel)
    assert.equal(await announced(), 'Bubbles')
    const beforeEmptySelection = await count()
    // Every shipping collection has members. Also exercise a genuinely empty
    // collection through the same filter while the Bubbles layer is playing.
    await filter.evaluate(select => select.add(new Option('Empty', 'Empty')))
    for (const family of ['Night lights', 'Empty']) {
      await filter.selectOption(family)
      assert.equal(await list.getAttribute('aria-activedescendant'), null)
      assert.equal((await list.getByRole('option').count()) === 0, family === 'Empty')
      for (const key of ['Enter', 'Space']) {
        await list.press(key)
        assert.equal(await count(), beforeEmptySelection, family + ' ' + key)
      }
    }
    await filter.selectOption('Classic')
    await filter.evaluate(select => select.querySelector('[value=Empty]')?.remove())
    assert.equal(await announced(), 'Bubbles')
    assert.equal(await read('saverBypass'), false)
    assert.equal(await read('toasters'), 0)
    assert.equal(await read('toastSpeed'), 1)
    assert.equal(await read('soap'), 1)
    await list.press('ArrowDown')
    assert.deepEqual(await selected(), ['Hypercube'])
    assert.equal(await read('soap'), 0)
    assert.equal(await read('hypercube'), 2)
    await list.press('End')
    assert.deepEqual(await selected(), ['Color cycle'])
    await filter.selectOption('')
    await list.press('j')
    assert.deepEqual(await selected(), ['Jukebox'])
    assert.equal(await layers.inputValue(), 'Vector tunnel')
    await list.press('Enter')
    const names = await list.getByRole('option').evaluateAll(rows => rows.map(row => row.ariaLabel))
    assert.equal(names.length, 18)
    for (const name of names) {
      const before = await count()
      await option(name).click()
      assert.deepEqual(await selected(), [name])
      assert.equal(await count(), before + 1)
      assert.deepEqual(Object.keys(await last()).sort(), keys)
      assert.equal(await read('saverBypass'), false)
    }
    await option('Breakfast flight').click()
    await host.evaluate(el => { el.live = { ...el.settings, toastSpeed: 2.16 } })
    await host.getByText('→ 2.16×', { exact: true }).waitFor()
    assert.equal(await speed.inputValue(), '1')
    assert.deepEqual(await selected(), ['Breakfast flight'])
    await host.evaluate(el => { el.live = undefined })
    const box = await speed.boundingBox()
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    const start = await count()
    await page.mouse.move(x + box.width * 0.35, y, { steps: 5 })
    assert.ok(await count() >= start + 3)
    assert.ok(await read('toastSpeed') > 1.8)
    await page.mouse.up()
    assert.deepEqual(await speed.boundingBox(), box)

    const beforeLayer = await count()
    await layers.selectOption('Glass bubbles')
    assert.equal(await count(), beforeLayer)
    await layers.press('Tab')
    assert.ok(await slider('Glass bubbles').evaluate(input => input.matches(':focus')))
    await page.keyboard.press('ArrowUp')
    assert.equal(await read('soap'), 0.01)
    assert.equal(await read('toasters'), 7)
    await button('Reset classic').click()
    assert.equal(await read('soap'), 0)
    assert.equal(await read('toasters'), 7)
    await button('Reset desktop').click()
    assert.equal(await read('toasters'), 0)
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    for (const [key, value] of Object.entries({
      gravity: 5.17, checkerBall: 0.5, audioPad: 45, frameYaw: 32, codeRows: 80, routes: { toastSpeed: 2 },
    })) assert.deepEqual(await read(key), value)

    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await option('Video wall').tap()
    else await option('Video wall').click()
    assert.equal(await read('crtCount'), 6)
    await layout(host)
    const lifecycle = await host.evaluate(async el => {
      if (el.fields.some(field => !field.isConnected) || el.screen !== el.shadowRoot.querySelector('.video')) return
      const feed = el.watchVideo
      el.watchVideo = canvas => feed(canvas)
      await el.updateComplete
      el.remove()
      el.live = { ...el.settings }
      document.body.append(el)
      await el.updateComplete
      el.watchVideo = undefined
      await el.updateComplete
      return el.subscriptions
    })
    assert.deepEqual(lifecycle, ['start', 'stop', 'start', 'stop', 'start', 'stop'])
    console.log('Screensaver programs, layers, power, mappings, monitor and 245–900 px layouts passed')
  } finally { await host.evaluate(el => el.remove()) }
}

async function layout(host) {
  const issues = await host.evaluate(async el => {
    const bad = []
    const root = el.shadowRoot
    const check = [el, ...root.querySelectorAll('.desktop,.mast,.body,.pane,.editor,.bar,.status,.list,footer,flow-slider')]
    const pieces = [...root.querySelectorAll('.power,.programs,.controls,.monitor')]
    for (const width of [900, 796, 795, 742, 741, 650, 585, 584, 461, 460, 390, 320, 280, 245]) {
      el.style.width = `${width}px`
      el.theme(width % 2 ? 'Windows 3.11' : 'Lagoon')
      let before
      for (const saverBypass of [false, true]) {
        el.settings = { ...el.settings, saverBypass }
        await el.updateComplete
        if (check.some(node => node.scrollWidth > node.clientWidth + 1))
          bad.push([width, check.filter(node => node.scrollWidth > node.clientWidth + 1)
            .map(node => node.className || node.param || node.localName)])
        const boxes = pieces.map(node => node.getBoundingClientRect().toJSON())
        if (before && JSON.stringify(boxes) !== before) bad.push([width, 'moving controls'])
        before = JSON.stringify(boxes)
        if (width === 900 && el.scrollHeight > 620) bad.push([width, el.scrollHeight])
      }
    }
    return bad
  })
  assert.deepEqual(issues, [])
}
