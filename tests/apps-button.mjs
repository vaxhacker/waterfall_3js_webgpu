import assert from 'node:assert/strict'

async function checkUnlock(fixture, page) {
  const notice = () => fixture.evaluate(el => {
    const menu = el.shadowRoot.querySelector('.utilities instrument-menu')
    const key = menu.shadowRoot.querySelector('.trigger')
    const orb = key.querySelector('waterfall-orb')
    const progress = el.achievements.progress
    progress.startOver()
    const bounds = JSON.stringify(key.getBoundingClientRect())
    progress.did('splash')
    const pulses = () => orb.getAnimations().filter(a => a.id === 'achievement')
    const [pulse] = pulses()
    if (!pulse) return null
    pulse.pause()
    pulse.currentTime = pulse.effect.getComputedTiming().endTime / 4
    const scale = Number(getComputedStyle(orb).scale)
    progress.did('picture')
    const single = pulses().length === 1 && pulses()[0] === pulse
    const fixed = bounds === JSON.stringify(key.getBoundingClientRect())
    pulse.finish()
    progress.did('splash')
    return { single, fixed, gentle: scale > 1 && scale < 1.1, quiet: pulses().length === 0 }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  assert.deepEqual(await notice(), { single: true, fixed: true, gentle: true, quiet: true })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await notice(), null)
  await page.emulateMedia({ reducedMotion: null })
}

// A host can provide its own waterfall pictures. They share the same
// circular frame, including while a broken URL falls back to the SVG.
async function checkOrbArtwork(fixture) {
  const mark = fixture.locator('instrument-menu waterfall-orb')
  const image = color => 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${color}"/></svg>`)
  const glass = image('teal'), tile = image('gold')
  const original = await fixture.evaluate(el => el.lab.settings.theme)
  const artwork = value => fixture.evaluate((el, value) => {
    el.desktop.artwork = value
    return el.updateComplete
  }, value)
  try {
    await artwork({ glass, tile })
    for (const [theme, src] of [['Lagoon', glass], ['Windows 8', tile], ['DOS ASCII', tile], ['CDE', tile]]) {
      await fixture.evaluate((el, theme) => el.setTheme(theme), theme)
      const picture = mark.locator('img')
      await picture.evaluate(img => img.decode())
      assert.equal(await picture.getAttribute('src'), src)
      assert.equal(await picture.evaluate(img => getComputedStyle(img).borderRadius), '50%')
    }
    await artwork({ glass })
    assert.equal(await mark.locator('img').getAttribute('src'), glass)
    await artwork({ glass: 'data:image/png;base64,AAAA' })
    await mark.locator('svg clipPath circle').waitFor({ state: 'attached' })
    assert.equal(await mark.evaluate(el => getComputedStyle(el).borderRadius), '50%')
  } finally {
    await artwork(undefined)
    await fixture.evaluate((el, theme) => el.setTheme(theme), original)
  }
}

// Standalone SDK desktops supply their own app catalog. Every button in
// the results should launch an app, even after filtering down to one.
async function checkHostCatalog(page) {
  await page.evaluate(() => {
    const menu = document.createElement('instrument-menu')
    menu.id = 'host-catalog'
    menu.available = new Set()
    menu.extensions = [
      { id: 'terrain', title: 'Landform', description: 'Edit elevation', icon: 'layers' },
      { id: 'atlas', title: 'Atlas', description: 'See the map', icon: 'gallery' },
    ]
    menu.addEventListener('open-extension', e => { menu.dataset.opened = e.detail })
    document.body.append(menu)
    return menu.updateComplete
  })
  const host = page.locator('#host-catalog')
  try {
    await host.getByRole('button', { name: 'Apps', exact: true }).press('ArrowDown')
    const dialog = host.getByRole('dialog', { name: 'Apps' })
    const search = dialog.getByLabel('Find an app')
    await search.fill('elevation')
    await dialog.getByRole('button', { name: /Landform/ }).waitFor()
    assert.equal(await dialog.getByRole('button').count(), 1)
    await search.press('Enter')
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(await host.getAttribute('data-opened'), 'terrain')
  } finally {
    await host.evaluate(el => el.remove())
  }
}

// Use the live theme registry so new window finishes also keep a round launcher.
async function checkOrbThemes(fixture, page) {
  const initial = page.viewportSize()
  let samples = 0
  for (const [width, height, diameter] of [[1440, 900, 56], [390, 844, 44], [844, 390, 44], [320, 568, 36]]) {
    await page.setViewportSize({ width, height })
    const results = await fixture.evaluate(async el => {
      const saved = el.lab.settings
      const menu = el.shadowRoot.querySelector('.utilities instrument-menu')
      const button = menu.shadowRoot.querySelector('.trigger')
      const mark = button.querySelector('waterfall-orb')
      const rows = []
      try {
        for (const theme of el.themes) {
          await el.setTheme(theme)
          await menu.updateComplete
          await mark.updateComplete
          const svg = mark.shadowRoot.querySelector('svg')
          const circle = svg.querySelector('clipPath circle')
          const key = button.getBoundingClientRect()
          const picture = svg.getBoundingClientRect()
          rows.push({
            theme, finish: mark.finish, size: [picture.width, picture.height],
            radius: [getComputedStyle(button), getComputedStyle(mark), getComputedStyle(mark, '::after')].map(s => s.borderRadius),
            clipped: !!circle && !!svg.querySelector('g[clip-path="url(#' + circle.parentElement.id + ')"]'),
            centered: Math.abs(key.left + key.width / 2 - picture.left - picture.width / 2) < .5 &&
              Math.abs(key.top + key.height / 2 - picture.top - picture.height / 2) < .5,
            target: [key.width, key.height],
            same: button === menu.shadowRoot.querySelector('.trigger') && button.contains(mark),
          })
        }
      } finally {
        el.lab.settings = saved
        el.requestUpdate()
        await el.updateComplete
      }
      return rows
    })
    for (const row of results) {
      const label = row.theme + ' at ' + width + ' × ' + height
      const size = row.finish === 'glass' ? diameter : diameter - 3
      assert.deepEqual(row.size, [size, size], label)
      assert.deepEqual(row.target, [diameter, Math.max(diameter, 48)], label)
      assert.deepEqual(row.radius, ['50%', '50%', '50%'], label)
      assert.ok(row.clipped && row.centered && row.same, label)
    }
    samples += results.length
  }
  await page.setViewportSize(initial)
  console.log('Checked round Apps artwork and touch targets in', samples, 'theme and viewport combinations')
}

/** A folded window leaves the Apps button free at every size, and goes back
 * to its place when it opens. Tall faces open below the bar on a phone. */
export async function checkAppsButton(fixture, page) {
  await checkUnlock(fixture, page)
  await checkOrbThemes(fixture, page)
  await checkOrbArtwork(fixture)
  await checkHostCatalog(page)
  const viewport = page.viewportSize()
  const button = fixture.locator('.utilities instrument-menu')
  const box = locator => locator.evaluate(async el => {
    // The window moves in its resize observer, before the second frame.
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
    const { left, top, right, bottom } = el.getBoundingClientRect()
    return { left, top, right, bottom }
  })
  const covers = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  const fold = (shell, folded) => shell.evaluate((el, folded) => { el.folded = folded; return el.updateComplete }, folded)
  const phones = ['orrery', 'moonbeamz', 'dryft']
  for (const [width, height] of [[1420, 810], [1280, 720], [1100, 710], [900, 600], [800, 390], [768, 1024], [390, 780], [375, 667], [320, 568]]) {
    await page.setViewportSize({ width, height })
    for (const id of [...phones, 'drone', 'lens', 'designer', 'splash']) {
      const label = `${id} at ${width} × ${height}`
      await fixture.evaluate((el, id) => el.openInstrument(id), id)
      const shell = fixture.locator('studio-window#' + id)
      await shell.waitFor()
      const open = await box(shell), apps = await box(button)
      if (width <= 810 && height > 550 && phones.includes(id)) {
        assert.ok(open.top >= apps.bottom, `${label} opens over the Apps button`)
        assert.ok(open.bottom <= height, `${label} runs off the screen`)
      }
      await fold(shell, true)
      assert.ok(!covers(await box(shell), apps), `${label} is folded over the Apps button`)
      await fold(shell, false)
      assert.deepEqual(await box(shell), open, `${label} opens again where it was`)
      await shell.getByRole('button', { name: /^Close / }).first().evaluate(el => el.click())
      await shell.waitFor({ state: 'detached' })
    }
  }
  // The same holds for a window moved from its dock.
  await page.setViewportSize({ width: 900, height: 600 })
  await fixture.evaluate(el => el.openInstrument('splash'))
  const shell = fixture.locator('studio-window#splash')
  await shell.waitFor()
  await fold(shell, true)
  const apps = await box(button), handle = shell.locator('.handle')
  for (const key of ['ArrowRight', 'ArrowUp']) for (let i = 0; i < 20; i++) await handle.press('Shift+' + key)
  const moved = await box(shell)
  assert.ok(moved.left < apps.right && moved.right > apps.left, 'the window reached the button')
  assert.ok(!covers(moved, apps))
  await handle.press('Home')
  await shell.getByRole('button', { name: /^Close / }).first().click()
  await shell.waitFor({ state: 'detached' })
  await page.setViewportSize(viewport)
  console.log('Folded windows leave the Apps button free at nine sizes, docked and moved by keyboard')
}
