import assert from 'node:assert/strict'
import { launcher } from './app-launcher.mjs'

const middle = async node => {
  const b = await node.boundingBox()
  assert.ok(b)
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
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
  await checkArrangement(root, page, drag, settle)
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
  const layouts = ui.locator('toolbar-layouts')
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
  await layouts.waitFor()
  await layouts.getByRole('textbox').fill('My bars')
  await button(layouts,'Save layout').click()
  await button(layouts,'Tools left').click()
  assert.equal(await tools.getAttribute('data-edge'),'left')
  assert.equal(await bar.getAttribute('data-edge'),null)
  await button(layouts,'Undo layout').click()
  assert.deepEqual(await bar.boundingBox(), location)
  await button(layouts,'Tools right').click()
  assert.equal(await tools.getAttribute('data-edge'),'right')
  await button(layouts,'Low bar').click()
  assert.equal(await bar.getAttribute('data-edge'),'bottom')
  const low = await bar.boundingBox()
  assert.ok(Math.abs(low.y + low.height - (page.viewportSize().height - 8)) < 1, 'the tools vacate the bottom before Utilities settles')
  await button(layouts,'My bars').click()
  assert.deepEqual(await bar.boundingBox(), location)
  assert.ok(!await move.isVisible())
  assert.equal(await skip(bar).count(),1)
  await button(layouts,'Original').click()
  await button(layouts,'Remove layout My bars').click()
  assert.equal(await button(layouts,'My bars').count(),0)
  await button(ui,'Close UI Settings').click()
  await ui.waitFor({ state: 'detached' })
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
  await root.locator('studio-window#skip').waitFor()
}
