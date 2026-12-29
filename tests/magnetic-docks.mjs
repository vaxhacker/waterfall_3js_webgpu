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
