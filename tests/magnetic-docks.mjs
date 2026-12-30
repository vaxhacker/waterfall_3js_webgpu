import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import { launcher } from './app-launcher.mjs'

const middle = async node => {
  const b = await node.boundingBox()
  assert.ok(b)
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

// A desktop inside a larger page measures both windows and neighbors
// from its own origin. Alt must still work after repeated title drags.
async function checkEmbeddedWindow(page, drag) {
  await page.evaluate(() => {
    const host = document.createElement('div')
    host.id = 'embedded-desktop'
    host.style.cssText = 'position:fixed;left:190px;top:150px;width:850px;height:480px;z-index:50000'
    host.attachShadow({ mode: 'open' }).innerHTML = `
      <div class="dock" style="position:absolute;left:600px;top:75px;width:80px;height:100px"></div>
      <studio-window heading="Test" style="position:absolute;width:300px"><div style="height:85px"></div></studio-window>`
    document.body.append(host)
  })
  const desktop = page.locator('#embedded-desktop')
  const panel = desktop.locator('studio-window')
  const handle = panel.locator('.handle').first()
  const move = async (x, y) => {
    const origin = await desktop.boundingBox(), start = await panel.boundingBox(), grip = await middle(handle)
    await drag(handle, { x: grip.x + origin.x + x - start.x, y: grip.y + origin.y + y - start.y })
    return (await panel.boundingBox()).x - origin.x
  }
  try {
    assert.equal(await handle.evaluate(el => getComputedStyle(el).userSelect), 'none')
    assert.equal(await move(284, 100), 292, 'eight pixels before the neighboring dock')
    await desktop.locator('.dock').evaluate(bar => {
      const neighbor = document.createElement('desktop-window')
      neighbor.heading = 'Installed'
      neighbor.style.cssText = 'position:absolute;left:600px;top:75px;width:220px'
      neighbor.innerHTML = '<div style="height:100px"></div>'
      bar.replaceWith(neighbor)
      return neighbor.updateComplete
    })
    assert.equal(await move(284, 100), 292, 'snap beside an installed window')
    assert.equal(await move(534, 230), 542, 'eight pixels from the local right edge')
    assert.equal(await move(14, 208), 8)
    await page.keyboard.down('Alt')
    assert.equal(await move(284, 100), 284)
  } finally {
    await page.keyboard.up('Alt')
    await desktop.evaluate(el => el.remove())
  }
}

export async function checkDocks(root, page) {
  const menu = launcher(root)
  const tools = root.locator('.dock')
  const grip = bar => bar.locator(':scope > .dock-grip')
  const apps = root.locator('.app-dock')
  const shortcuts = apps.locator('.shortcut')
  const titles = () => shortcuts.evaluateAll(items => items.map(item => item.ariaLabel.replace(/^Open /, '')))
  const current = () => root.evaluate(el => [el.lab.tool, el.lab.settings, el.lab.sim.paused, [...el.apps]])
  const before = await current()
  const drag = async (from, end, release = true) => {
    const start = await middle(from)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(end.x, end.y, { steps: 5 })
    if (release) await page.mouse.up()
  }
  const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const fits = async (node, label) => {
    const box = await node.boundingBox()
    const { width, height } = page.viewportSize()
    assert.ok(box && box.x >= -.1 && box.y >= -.1 && box.x + box.width <= width + .1 && box.y + box.height <= height + .1,
      label + ' ' + JSON.stringify(box))
  }
  await checkEmbeddedWindow(page, drag)
  // A bottom orb can stay in layout coordinates below the phone keyboard.
  const room = await root.locator('.utilities instrument-menu').evaluate(menu => {
    const saved = Object.getOwnPropertyDescriptor(window, 'visualViewport')
    const trigger = menu.shadowRoot.querySelector('.trigger')
    const original = Object.getOwnPropertyDescriptor(trigger, 'getBoundingClientRect')
    try {
      trigger.getBoundingClientRect = () => new DOMRect(288, 788, 48, 48)
      Object.defineProperty(window, 'visualViewport', {
        configurable: true, value: { width: 390, height: 420, offsetLeft: 0, offsetTop: 0 },
      })
      menu.place()
      return parseFloat(menu.drawer.style.getPropertyValue('--room'))
    } finally {
      if (saved) Object.defineProperty(window, 'visualViewport', saved)
      else delete window.visualViewport
      if (original) Object.defineProperty(trigger, 'getBoundingClientRect', original)
      else delete trigger.getBoundingClientRect
      menu.place()
    }
  })
  assert.ok(room > 0 && room <= 404, 'Apps fits above the keyboard with both margins')
  await checkArrangement(root, page, drag, settle)
  await checkLayoutClearance(root, page)
  await settle()
  const readouts = root.locator('.readouts')
  const outline = node => node.evaluate(el => getComputedStyle(el).outlineStyle)
  const mathName = readouts.locator('.math-button span')
  const labelVisible = await mathName.isVisible()
  await drag(grip(readouts), { x: 510, y: 360 }, false)
  assert.equal(await outline(readouts), 'dashed')
  assert.equal(await mathName.isVisible(), labelVisible)
  await settle()
  // Check DOM reads on actual pointer events, independent of machine speed.
  const sizes = await readouts.evaluateHandle(bar => {
    const measure = { reads: 0 }
    for (const key of ['offsetWidth', 'offsetHeight']) {
      const get = Object.getOwnPropertyDescriptor(HTMLElement.prototype, key).get
      Object.defineProperty(bar, key, { configurable: true, get() { measure.reads++; return get.call(bar) } })
    }
    return measure
  })
  await page.mouse.move(610, 372, { steps: 10 })
  const reads = await readouts.evaluate((bar, counter) => {
    delete bar.offsetWidth
    delete bar.offsetHeight
    return counter.reads
  }, sizes)
  await sizes.dispose()
  assert.ok(reads <= 2, 'steady drag should reuse its dimensions, saw ' + reads + ' size reads')
  await page.mouse.up()
  assert.equal(await outline(readouts), 'none')
  assert.notEqual(await readouts.evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)')
  const floatingReadouts = await readouts.boundingBox()
  await drag(grip(readouts), { x: 5, y: 280 }, false)
  assert.equal(await outline(readouts), 'solid')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.equal(await outline(readouts), 'none')
  assert.deepEqual(await readouts.boundingBox(), floatingReadouts)
  // The gap belongs to the surface, while its grip captures directly.
  // Losing capture in either case must retire the temporary outline.
  const handle = await grip(readouts).boundingBox()
  const origin = await readouts.boundingBox()
  await page.mouse.move(handle.x + handle.width + 3, handle.y + handle.height / 2)
  await readouts.evaluate(bar => bar.addEventListener('gotpointercapture', event => {
    bar.dataset.capture = String(event.pointerId)
  }, { once: true }))
  await page.mouse.down()
  await page.mouse.move(460, 240, { steps: 4 })
  assert.equal(await outline(readouts), 'dashed')
  await readouts.evaluate(bar => {
    bar.releasePointerCapture(Number(bar.dataset.capture))
    delete bar.dataset.capture
  })
  await page.mouse.move(455, 240)
  await page.mouse.up()
  assert.equal(await outline(readouts), 'none')
  assert.deepEqual(await readouts.boundingBox(), origin)
  await grip(readouts).press('Home')
  const desktop = page.viewportSize()
  await drag(grip(readouts), { x: desktop.width - 8, y: 340 }, false)
  assert.equal(await readouts.getAttribute('data-edge'), 'right')
  await page.setViewportSize({ width: 390, height: 844 })
  await settle()
  const held = await readouts.boundingBox()
  assert.ok(Math.abs(held.x + held.width - 382) <= 1, 'resize refits a held bar before the pointer moves')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.equal(await readouts.getAttribute('data-moved'), null)
  await page.setViewportSize(desktop)
  await settle()
  await menu.trigger.click()
  await menu.dialog.locator('.pin-dock').click()
  await menu.dialog.waitFor({ state: 'hidden' })
  await apps.waitFor()
  const initial = await titles()
  assert.equal(initial.length, 8)
  await drag(shortcuts.first(), await middle(shortcuts.nth(1)))
  assert.deepEqual(await titles(), [initial[1], initial[0], ...initial.slice(2)])
  await shortcuts.nth(1).press('Shift+ArrowLeft')
  assert.deepEqual(await titles(), initial)
  await drag(shortcuts.first(), await middle(shortcuts.nth(2)), false)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.deepEqual(await titles(), initial)

  await drag(grip(apps), { x: 7, y: 410 })
  assert.equal(await apps.getAttribute('data-edge'), 'left')
  assert.equal((await apps.boundingBox()).x, 8)
  assert.ok((await shortcuts.nth(1).boundingBox()).y > (await shortcuts.first().boundingBox()).y)
  await drag(grip(tools), { x: 1410, y: 400 })
  const right = await tools.boundingBox()
  assert.equal(right.x + right.width, 1412)
  await drag(grip(tools), { x: 600, y: 400 }, false)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.deepEqual(await tools.boundingBox(), right)
  await page.screenshot({ path: '.cache/docks-side-1420.png' })

  await menu.trigger.click()
  const drawer = menu.dialog
  const slots = drawer.locator('app-shortcuts .slot')
  await drawer.locator('[data-app="skip"]').dragTo(slots.first())
  assert.equal((await titles())[0], 'Skip')
  await drag(grip(drawer), { x: 800, y: 180 })
  await fits(drawer, 'moved launcher')
  assert.ok((await drawer.boundingBox()).x > 8)
  await grip(drawer).press('Home')
  await menu.search.press('Escape')
  await drawer.waitFor({ state: 'hidden' })
  await shortcuts.first().press('Delete')
  await shortcuts.first().click()
  await slots.first().locator('.empty[aria-pressed=true]').waitFor()
  await drawer.locator('[data-app="skip"]').click()
  await menu.search.press('Escape')
  await drawer.waitFor({ state: 'hidden' })
  assert.equal((await titles())[0], 'Skip')
  assert.deepEqual(await current(), before)
  await shortcuts.first().click()
  const skip = root.locator('studio-window#skip')
  await skip.waitFor()
  const title = skip.locator('header .handle').first()
  const offset = (await middle(title)).x - (await skip.boundingBox()).x
  await drag(title, { x: offset + 17, y: 180 })
  assert.equal((await skip.boundingBox()).x, 8, 'app window snaps to the inset')
  await page.keyboard.down('Alt')
  try {
    await drag(title, { x: offset + 17, y: 190 })
    assert.ok(Math.abs((await skip.boundingBox()).x - 17) < 1, 'Alt bypasses attraction')
  } finally { await page.keyboard.up('Alt') }
  await title.press('Home')
  assert.equal(await skip.getAttribute('floating'), null)
  await skip.getByRole('button', { name: 'Close Skip' }).click()
  await skip.waitFor({ state: 'detached' })

  await grip(tools).press('Home')
  await grip(apps).click()
  await apps.getByRole('button', { name: 'Dock right' }).click()
  assert.equal(await apps.getAttribute('data-edge'), 'right')
  await page.setViewportSize({ width: 390, height: 844 })
  await settle()
  const phone = await apps.boundingBox()
  assert.equal(phone.x + phone.width, 382)
  await page.screenshot({ path: '.cache/docks-side-390.png' })
  const client = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    await touch('touchStart', await middle(menu.trigger))
    await touch('touchMove', { x: 18, y: 821 })
    await touch('touchEnd')
    assert.equal(await menu.host.getAttribute('data-orb'), 'bottom-left')
    await touch('touchStart', await middle(menu.trigger))
    await touch('touchMove', await middle(root.locator('.utilities studio-launch')))
    await touch('touchEnd')
    assert.equal(await menu.host.getAttribute('data-orb'), null, 'the visible Utilities icon wins over the nearby corner')
    assert.ok(!await drawer.isVisible())
    await touch('touchStart', await middle(shortcuts.first()))
    await touch('touchMove', await middle(shortcuts.nth(1)))
    await touch('touchEnd')
    assert.equal((await titles())[1], 'Skip')
    await touch('touchStart', await middle(grip(apps)))
    await touch('touchMove', { x: 200, y: 430 })
    assert.equal(await outline(apps), 'dashed')
    await touch('touchEnd')
    await fits(apps, 'floating phone dock')
    assert.equal(await apps.getAttribute('data-edge'), null)
    assert.equal(await skip.count(), 0)
  } finally { await client.detach() }

  const floating = await apps.boundingBox()
  await root.evaluate(async el => {
    const next = document.createElement(el.localName)
    next.full = true
    el.replaceWith(next)
    await next.updateComplete
    const style = document.createElement('style')
    style.textContent = '.loading{display:none}'
    next.shadowRoot.append(style)
  })
  await settle()
  assert.deepEqual(await apps.boundingBox(), floating)
  assert.equal((await titles())[1], 'Skip')
  await apps.locator('.unpin').click()
  await page.setViewportSize({ width: 1420, height: 810 })
  for (const selector of ['.preset', '.utilities', '.readouts', '.corner', '.dock']) {
    const bar = root.locator(selector).first()
    const handle = grip(bar)
    const origin = await bar.boundingBox()
    await drag(handle, { x: 740, y: 400 })
    assert.equal(await bar.getAttribute('data-moved'), '')
    assert.ok((await bar.boundingBox()).y > 250)
    await handle.press('ArrowLeft')
    await handle.press('Home')
    assert.deepEqual(await bar.boundingBox(), origin)
  }

  const corner = root.locator('.corner')
  const first = corner.locator('button.square').first()
  const second = corner.locator('button.square').nth(1)
  const at = await middle(first)
  await drag(first, await middle(second))
  assert.deepEqual(await middle(second), at)
  await drag(grip(corner), { x: 615, y: 500 })
  await root.evaluate(el => el.help())
  await root.getByRole('button', { name: 'Reset toolbar positions and icon order' }).click()
  assert.deepEqual(await middle(first), at)
  assert.equal(await corner.getAttribute('data-moved'), null)
  await menu.trigger.click()
  await menu.dialog.locator('.pin-dock').click()
  await apps.waitFor()
  assert.equal((await titles())[1], 'Skip', 'Resetting bars preserves Start here')

  await page.setViewportSize({ width: 844, height: 390 })
  await settle()
  await drag(grip(apps), { x: 840, y: 186 })
  await drag(grip(tools), { x: 10, y: 190 })
  assert.equal(await tools.getAttribute('data-edge'), 'left')
  const math = root.locator('.readouts .math-button')
  await math.click()
  const rail = await tools.boundingBox()
  for (const part of [math, root.locator('live-math')]) {
    await part.waitFor()
    assert.ok((await part.boundingBox()).x >= rail.x + rail.width, 'Live math clears the left toolbar')
  }
  await math.click()
  await grip(tools).press('Home')
  await grip(apps).press('Home')

  const issues = []
  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [811, 556], [1420, 810], [1920, 1080]]) {
    await page.setViewportSize({ width, height })
    await settle()
    const failures = await root.evaluate(async el => {
      const bad = []
      for (const paused of [false, true]) {
        el.lab.sim.paused = paused
        el.requestUpdate()
        await el.updateComplete
        for (const bar of el.shadowRoot.querySelectorAll('.preset, .utilities, .readouts, .corner, .dock, .app-dock')) {
          if (!bar.offsetWidth) continue
          const handle = bar.querySelector('.dock-grip')
          const menu = bar.querySelector('.dock-menu')
          for (const edge of ['left', 'right', 'top', 'bottom']) {
            handle.click()
            menu.querySelector('[aria-label="Dock ' + edge + '"]').click()
            const rim = bar.getBoundingClientRect()
            const grip = handle.getBoundingClientRect()
            if (!grip.width || grip.left < rim.left - .5 || grip.top < rim.top - .5 ||
                grip.right > rim.right + .5 || grip.bottom > rim.bottom + .5)
              bad.push([innerWidth, innerHeight, paused, bar.className, edge, 'grip outside bar'])
            for (const part of [bar, handle, ...bar.querySelectorAll('button:not(.dock-grip), flow-action, instrument-menu, studio-launch')]) {
              const box = part.getBoundingClientRect()
              if (!box.width || part.closest('.dock-menu, .hint')) continue
              if (box.left < -.5 || box.top < -.5 || box.right > innerWidth + .5 || box.bottom > innerHeight + .5)
                bad.push([innerWidth, innerHeight, paused, bar.className, edge, part.className, box.x, box.y, box.width, box.height])
            }
            handle.click()
            menu.querySelector(':scope > button').click()
          }
        }
      }
      return bad
    })
    issues.push(...failures)
  }
  assert.equal(issues.length, 0, JSON.stringify(issues.slice(0, 12)))
}

// A grip can be completely under the orb even if both are inside the viewport.
async function checkLayoutClearance(root, page) {
  const initial = page.viewportSize()
  const issues = []
  const sizes = [[1440, 900], [820, 556], [912, 682], [320, 568], [390, 568], [390, 844],
    [844, 390], [844, 531], [667, 375], [740, 360]]
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    const conflicts = await root.evaluate(async el => {
      const seen = []
      const settle = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const arrangement = el.toolbars.layout
      const originalPause = el.lab.sim.paused
      const selectors = '.preset, .utilities, .readouts, .corner, .dock, .app-dock, instrument-menu[data-orb]'
      // Pausing adds a Step button to the transport and can widen a side rail.
      for (const [dock, paused] of [[false, false], [false, true], [true, false], [true, true]]) {
        el.lab.sim.paused = paused
        el.requestUpdate()
        el.toolbars.setDocked(dock)
        await el.updateComplete
        await settle()
        for (const name of ['Original', 'Tools left', 'Tools right', 'Low bar']) {
          arrangement.config.choose(name)
          arrangement.fit()
          await settle()
          const elements = [...el.shadowRoot.querySelectorAll(selectors)]
            .filter(item => item.offsetWidth && getComputedStyle(item).visibility === 'visible')
          const boxes = elements.map(item => item.getBoundingClientRect())
          for (const [i, a] of boxes.entries()) {
            for (let j = 0; j < i; j++) {
              const b = boxes[j]
              const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left))
              const h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
              if (w * h > 1) seen.push([innerWidth, innerHeight, dock, paused, name, elements[i].className, elements[j].className])
            }
          }
        }
      }
      arrangement.config.choose('Original')
      arrangement.fit()
      el.lab.sim.paused = originalPause
      el.requestUpdate()
      el.toolbars.setDocked(false)
      await el.updateComplete
      return seen
    })
    issues.push(...conflicts)
  }
  await page.setViewportSize(initial)
  assert.deepEqual(issues, [])
}

// Keep the launcher mounted while taking it out of Utilities. In particular,
// a corner must leave enough room for the other controls on a narrow phone.
async function checkArrangement(root, page, drag, settle) {
  const { host, trigger, dialog, search } = launcher(root)
  const panel = root.getByRole('dialog', { name: 'Arrange controls' })
  const utilities = root.locator('.utilities')
  const layout = async () => {
    await trigger.click()
    await dialog.getByRole('button', { name: 'Arrange controls' }).click()
    await panel.waitFor()
    assert.ok(!await dialog.isVisible())
  }
  const position = () => host.getAttribute('data-orb')
  const corners = ['top-left', 'top-right', 'bottom-right', 'bottom-left']
  const original = await trigger.boundingBox()
  const menu = await host.elementHandle()
  const place = async (corner, width, height) => {
    const left = corner.endsWith('left'), top = corner.startsWith('top')
    await drag(trigger, { x: left ? 15 : width - 15, y: top ? 15 : height - 15 })
    await settle()
    assert.equal(await position(), corner)
    assert.ok(!await dialog.isVisible(), 'moving Apps does not open it')
    assert.ok(await menu.evaluate(el => el.isConnected))
    const box = await trigger.boundingBox()
    assert.ok(Math.abs((left ? box.x : width - box.x - box.width) - 10) <= 3)
    assert.ok(Math.abs((top ? box.y : height - box.y - box.height) - 10) <= 3)
    assert.deepEqual(await root.evaluate(el => {
      const root = el.shadowRoot
      const menu = root.querySelector('instrument-menu')
      const orb = menu.shadowRoot.querySelector('.trigger').getBoundingClientRect()
      const collisions = []
      if (root.elementFromPoint(orb.x + orb.width / 2, orb.y + orb.height / 2) !== menu) collisions.push('obscured')
      for (const part of root.querySelectorAll('.utilities,.brand,.mobile-help,.preset,.readouts,.dock,.corner,.stats,.app-dock,.dock-grip')) {
        const r = part.getBoundingClientRect()
        if (r.width && (r.left < -.1 || r.top < -.1 || r.right > innerWidth + .1 || r.bottom > innerHeight + .1))
          collisions.push('off screen ' + part.className)
        if (r.width && r.left < orb.right && orb.left < r.right && r.top < orb.bottom && orb.top < r.bottom)
          collisions.push(part.className)
      }
      return collisions
    }), [], corner + ' at ' + width + ' × ' + height)
  }
  await layout()
  await panel.getByRole('button', { name: 'Bottom left' }).click()
  assert.equal(await position(), 'bottom-left')
  await settle()
  const detached = await trigger.boundingBox()
  await drag(utilities.locator(':scope > .dock-grip'), { x: 530, y: 350 }, false)
  assert.deepEqual(await trigger.boundingBox(), detached, 'a detached orb stays fixed while Utilities moves')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  for (const [width, height] of [[1420, 810], [390, 844], [320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height })
    await settle()
    for (const corner of corners) await place(corner, width, height)
    await trigger.click()
    await dialog.waitFor()
    assert.ok((await dialog.boundingBox()).y + (await dialog.boundingBox()).height <= (await trigger.boundingBox()).y)
    await search.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
  }
  await drag(trigger, { x: 20, y: 20 }, false)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.equal(await position(), 'bottom-left')
  assert.ok(!await root.locator('.orb-targets').isVisible())
  await page.setViewportSize({ width: 1420, height: 810 })
  await settle()
  await drag(trigger, await middle(utilities))
  assert.equal(await position(), null)
  assert.deepEqual(await trigger.boundingBox(), original)

  await trigger.click({ button: 'right' })
  await panel.locator('select').selectOption({ label: 'Interaction tools' })
  await panel.getByRole('button', { name: 'Dock right' }).click()
  assert.equal(await root.locator('.dock').getAttribute('data-edge'), 'right')
  await trigger.press('Shift+F10')
  await panel.getByRole('button', { name: 'Top left' }).click()
  assert.equal(await position(), 'top-left')
  await trigger.press('Home')
  assert.equal(await position(), null)
  await layout()
  await panel.getByRole('button', { name: 'Reset all toolbars' }).click()
  assert.equal(await root.locator('.dock').getAttribute('data-edge'), null)
  assert.deepEqual(await trigger.boundingBox(), original)
}

// Layout presets move bars. Pins, hidden commands and the active scene
// survive both applying a preset and undoing it.
export async function checkToolbarApps(root, page) {
  const { trigger, dialog, search } = launcher(root)
  const ui = root.locator('studio-window#interface')
  const arrange = root.getByRole('dialog', { name: 'Arrange controls' })
  const layouts = arrange.locator('toolbar-layouts')
  const picker = layouts.getByRole('combobox', { name: 'Toolbar layout' })
  const choose = async name => {
    await picker.click()
    await layouts.getByRole('option', { name, exact: true }).click()
    assert.equal(await picker.innerText(), name)
  }
  const editor = root.getByRole('dialog', { name: 'Customize bar' })
  const tools = root.locator('.dock')
  const bar = root.locator('.utilities')
  const grip = bar.locator(':scope > .dock-grip')
  const skip = group => group.locator('[data-pin=skip]')
  const button = (scope, name) => scope.getByRole('button', { name, exact:true })
  const drag = async (from, to) => {
    const start = await middle(from), end = await middle(to)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(end.x, end.y, { steps: 8 })
    await page.mouse.up()
  }
  const state = () => root.evaluate(el => [el.lab.settings, el.lab.tool, el.lab.sim.paused])
  const initial = await state()
  const move = bar.locator('.studio-actions button').last()
  const sound = bar.locator('.volume')
  assert.ok((await middle(move)).x < (await middle(sound)).x)
  await drag(move,sound)
  assert.ok((await middle(move)).x > (await middle(sound)).x, 'commands cross the old divider')
  await trigger.click()
  await dialog.locator('[data-app=skip]').dragTo(bar.locator('studio-launch'))
  await search.press('Escape')
  await dialog.waitFor({ state:'hidden' })
  await skip(bar).waitFor()
  // Failed shortcut storage must never remove a pin from its source toolbar.
  const original = await root.evaluateHandle(async el => {
    const docked = el.toolbars.config.docked
    el.toolbars.setDocked(true)
    await el.updateComplete
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'waterfallsim.app-start.v1') throw new DOMException('Full', 'QuotaExceededError')
      return write.call(this, key, value)
    }
    return { el, write, docked }
  })
  try {
    const dock = root.locator('.app-dock app-shortcuts')
    const slots = () => dock.evaluate(el => el.shortcuts)
    const before = await slots()
    await drag(skip(bar), dock.locator('.shortcut').first())
    await dock.getByText('Storage unavailable').waitFor()
    assert.deepEqual(await slots(), before)
    assert.equal(await skip(bar).count(), 1, 'the source survives the failed move')
  } finally {
    await original.evaluate(async ({ el, write, docked }) => {
      Storage.prototype.setItem = write
      el.toolbars.setDocked(docked)
      await el.updateComplete
    })
    await original.dispose()
  }
  await drag(skip(bar),root.locator('.readouts'))
  await skip(root.locator('.readouts')).waitFor()
  assert.equal(await skip(bar).count(),0)
  await drag(skip(root.locator('.readouts')),bar)
  await skip(bar).waitFor()
  await drag(skip(bar),move)
  assert.ok((await middle(skip(bar))).x < (await middle(move)).x)
  await grip.click()
  await button(bar,'Customize bar').click()
  await editor.locator('summary').click()
  const toggle = editor.locator('.builtins button').filter({hasText:'Share'}).first()
  await toggle.click()
  assert.ok(!await move.isVisible())
  await editor.locator('summary').click()
  for (const [name,selector] of [['Scenes','.chooser'],['Interaction tools','.dock'],['Readouts','.readouts'],['View controls','.corner']]) {
    await editor.getByLabel('Toolbar to customize').selectOption({ label:name })
    await editor.getByLabel('Find an app to pin').fill('UI Settings')
    await button(editor,'Pin UI Settings').click()
    await root.locator(selector + ' [data-pin=interface]').waitFor()
  }
  await button(editor,'Done').click()
  await grip.click()
  await button(bar,'Dock right').click()
  assert.equal(await bar.getAttribute('data-edge'),'right')
  const location = await bar.boundingBox()
  await tools.locator('[data-pin=interface]').click()
  await ui.waitFor()
  const openPins = root.locator('[data-pin=interface][data-open]')
  assert.equal(await openPins.count(), 4)
  assert.equal(await ui.locator('toolbar-layouts').count(), 0)
  await button(ui,'Close UI Settings').click()
  await ui.waitFor({ state: 'detached' })
  assert.equal(await openPins.count(), 0)
  await trigger.click({ button: 'right' })
  await layouts.waitFor()
  assert.equal(await picker.innerText(), 'Custom')
  await layouts.getByRole('textbox').fill('My bars')
  await button(layouts,'Save layout').click()
  assert.equal(await picker.innerText(), 'My bars')
  const layoutList = layouts.locator('face-picker')
  const choices = await layoutList.evaluateHandle(node => node.options)
  await picker.click()
  const images = await layouts.getByRole('option').locator('svg').evaluateAll(nodes => nodes.map(n => n.outerHTML))
  assert.equal(new Set(images).size, 5, 'a distinct picture for each choice, including the saved positions')
  await picker.press('Home')
  await picker.press('Escape')
  assert.deepEqual(await bar.boundingBox(), location)
  assert.ok(await arrange.isVisible())
  await picker.press('Home')
  await picker.press('ArrowDown')
  await picker.press('Enter')
  assert.equal(await picker.innerText(), 'Tools left')
  assert.equal(await tools.getAttribute('data-edge'),'left')
  assert.equal(await bar.getAttribute('data-edge'),null)
  await button(arrange,'Close arrangement').click()
  await trigger.press('Shift+F10')
  await button(layouts,'Undo layout').click()
  assert.deepEqual(await bar.boundingBox(), location)
  await choose('Tools right')
  assert.equal(await tools.getAttribute('data-edge'),'right')
  await choose('Low bar')
  assert.equal(await bar.getAttribute('data-edge'),'bottom')
  const low = await bar.boundingBox()
  assert.ok(Math.abs(low.y + low.height - (page.viewportSize().height - 8)) < 1, 'the tools vacate the bottom before Utilities settles')
  await choose('My bars')
  assert.deepEqual(await bar.boundingBox(), location)
  assert.ok(!await move.isVisible())
  assert.equal(await skip(bar).count(),1)
  assert.ok(await layoutList.evaluate((node, options) => node.options === options, choices))
  await button(layouts,'Remove layout My bars').click()
  assert.ok(await layoutList.evaluate((node, options) => node.options !== options, choices))
  await choices.dispose()
  assert.equal(await picker.innerText(), 'Custom')
  await choose('Original')
  await picker.click()
  assert.equal(await layouts.getByRole('option').count(), 4)
  await picker.press('Escape')
  await button(arrange,'Close arrangement').click()
  assert.deepEqual(await state(),initial)
  await page.setViewportSize({ width:390, height:844 })
  await skip(bar).waitFor()
  const client = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    await touch('touchStart', await middle(skip(bar)))
    await touch('touchMove', await middle(tools))
    await touch('touchEnd')
    assert.equal(await skip(tools).count(),1)
    assert.equal(await skip(bar).count(),0)
  } finally { await client.detach() }
  await tools.locator('[data-pin=interface]').press('Delete')
  await skip(tools).click()
  const opened = root.locator('studio-window#skip')
  await opened.waitFor()
  await button(opened,'Close Skip').click()
  await trigger.press('Shift+F10')
  await choose('Tools right')
  await button(arrange,'Close arrangement').click()
  const workspace = () => page.evaluate(() => localStorage.getItem('waterfallsim.workspace.v1'))
  const kept = await workspace()
  assert.ok(kept)
  await root.evaluate(async el => {
    el.load(el.lab.index + 1)
    await el.updateComplete
    await el.setTheme('Amber')
    await el.setTour('tour')
    await el.setTour('idle')
  })
  assert.equal(await workspace(), kept, 'scene and tour changes leave the workspace untouched')
  assert.equal(await tools.getAttribute('data-edge'), 'right')
  assert.equal(await skip(tools).count(), 1)
  assert.equal(await launcher(root).host.getAttribute('data-orb'),'top-right')
  await checkIndependentHosts(page)
}

async function checkIndependentHosts(page) {
  // A fresh document catches implicit dependencies on the simulator's
  // element registrations, global styles or initialization.
  const bundle = await build({
    plugins: [litStyles],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import { ToolbarHost } from './tests/toolbar-host.mjs'
        customElements.define('toolbar-host', ToolbarHost)
      `,
    },
    bundle: true, write: false, metafile: true, target: 'es2022',
    loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'empty' },
  })
  assert.ok(!Object.hasOwn(bundle.metafile.inputs, 'src/main.ts'))
  await page.reload()
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  await page.setViewportSize({ width: 900, height: 620 })
  await page.evaluate(() => {
    for (const id of ['work-a', 'work-b']) {
      const host = document.createElement('toolbar-host')
      host.id = id
      document.body.append(host)
    }
  })
  const a = page.locator('#work-a'), b = page.locator('#work-b')
  const button = (scope, name) => scope.getByRole('button', { name, exact: true })
  const open = async host => {
    await button(host, 'Arrange').click()
    return host.getByRole('dialog', { name: 'Arrange controls' })
  }
  await a.locator('.dock-grip').waitFor()
  assert.equal(await a.locator('.dock-menu button, toolbar-layouts').count(), 0, 'closed menus start empty')
  const grip = a.locator('.dock-grip')
  await grip.press('Enter')
  const first = button(a, 'Dock left')
  assert.ok(await first.evaluate(el => el.matches(':focus')), 'the first keyboard open focuses a command')
  await button(a, 'Reset position').click()
  assert.ok(await grip.evaluate(el => el.matches(':focus')), 'closing returns focus to the grip')
  assert.equal(await a.locator('toolbar-layouts').count(), 0, 'the position menu leaves the picker unloaded')
  const arrange = await open(a)
  const move = arrange.getByLabel('Control to move')
  assert.deepEqual(await move.locator('option').allTextContents(), ['Apps orb', 'Utilities'])
  await move.selectOption({ label: 'Utilities' })
  await button(arrange, 'Customize bar').click()
  const editor = a.getByRole('dialog', { name: 'Customize bar' })
  const field = editor.getByLabel('Find an app to pin')
  await field.waitFor()
  const renders = () => a.evaluate(el => el.updates)
  const before = await renders()
  await field.fill('UI Settings')
  await button(editor, 'Pin UI Settings').waitFor()
  assert.equal(await editor.locator('.pin-list button').count(), 1)
  assert.equal(await renders(), before, 'search only renders the editor')
  await button(editor, 'Pin UI Settings').click()
  await editor.locator('summary').click()
  await button(editor, 'Record').click()
  await button(editor, 'Done').click()
  assert.ok(!await a.locator('.record').isVisible())
  assert.ok(await b.locator('.record').isVisible())
  await a.locator('.bar-pin').click()
  assert.deepEqual(await a.evaluate(el => el.launches), ['interface'])
  assert.equal(await b.locator('.bar-pin').count(), 0)

  await open(a)
  await move.selectOption({ label: 'Utilities' })
  await button(arrange, 'Dock right').click()
  await open(a)
  const picker = host => host.getByRole('combobox', { name: 'Toolbar layout' })
  assert.equal(await picker(a).innerText(), 'Custom', 'a direct move refreshes the preset label')
  await arrange.getByLabel('Layout name').fill('Focus')
  await button(arrange, 'Save layout').click()
  assert.equal(await picker(a).innerText(), 'Focus')
  await button(arrange, 'Close arrangement').click()
  await open(b)
  assert.equal(await picker(b).innerText(), 'Original')
  await button(b, 'Close arrangement').click()
  assert.equal(await b.evaluate(el => localStorage.getItem(el.id)), null)
  await open(b)
  await button(b, 'Bottom left').click()
  const launcher = button(b, 'Arrange')
  assert.equal(await launcher.getAttribute('data-orb'), 'bottom-left')
  assert.equal(await launcher.evaluate(el => getComputedStyle(el).position), 'fixed')
  assert.equal(await button(a, 'Arrange').getAttribute('data-orb'), null)
  await a.evaluate(el => el.replaceWith(el.cloneNode()))
  await a.locator('.bar-pin').waitFor()
  assert.equal(await a.locator('.utilities').getAttribute('data-edge'), 'right')
  assert.ok(!await a.locator('.record').isVisible())
  await open(a)
  assert.equal(await picker(a).innerText(), 'Focus')
  await button(arrange, 'Close arrangement').click()
  await a.locator('.bar-pin').press('F2')
  await field.fill('test')
  await a.evaluate(el => { el.remove(); document.body.append(el) })
  await a.locator('.bar-pin').press('F2')
  assert.equal(await field.inputValue(), '')
  await button(editor, 'Done').click()
  await a.locator('.bar-pin').click()
  assert.deepEqual(await a.evaluate(el => el.launches), ['interface'])
}
