import assert from 'node:assert/strict'

export function launcher(root) {
  const host = root.locator('.utilities instrument-menu')
  const trigger = host.getByRole('button', { name: 'Apps', exact: true })
  const search = host.getByRole('combobox', { name: 'Find an app' })
  const dialog = host.getByRole('dialog', { name: 'Apps' })
  /** The row of an app, wherever its folder is. Its id is one of its search words. */
  const show = async (id) => {
    await search.fill(id)
    const option = dialog.locator(`[data-app="${id}"]`)
    await option.waitFor()
    return option
  }
  return {
    host,
    trigger,
    search,
    dialog,
    show,
    async choose(id) {
      await trigger.click()
      await (await show(id)).click()
      await dialog.waitFor({ state: 'hidden' })
    },
  }
}

// The same focusable key survives a desktop change, even with the menu
// closed (where active-level changes intentionally skip Lit updates).
async function checkLauncherFinishes(host) {
  const results = await host.evaluate(async (menu) => {
    const initial = menu.settings
    const key = menu.shadowRoot.querySelector('.trigger')
    const mark = key.querySelector('waterfall-orb')
    const rows = []
    try {
      for (const theme of ['Windows 3.11', 'Atari ST', 'Amiga Workbench', 'DOS ASCII', 'Windows 7', 'Lagoon',
        'CDE', 'Solaris OpenWindows', 'Sun NeWS', 'OSF/Motif', 'NeXTSTEP', 'SGI IRIX', 'OS/2 Warp']) {
        menu.settings = { ...initial, theme }
        await menu.updateComplete
        await mark.updateComplete
        const { width, height } = key.getBoundingClientRect()
        const svg = mark.shadowRoot.querySelector('svg')
        rows.push([key.dataset.finish, svg?.getAttribute('viewBox'), width, height,
          key === menu.shadowRoot.querySelector('.trigger') && key.contains(mark),
          getComputedStyle(mark).getPropertyValue('--sky').trim(), mark.offsetWidth, mark.offsetHeight])
      }
    } finally {
      menu.settings = initial
      await menu.updateComplete
    }
    return rows
  })
  assert.deepEqual(results.map(row => row[0]), [
    'pixel', 'mono', 'workbench', 'dos', 'glass', 'glass',
    'workstation', 'workstation', 'mono', 'workstation', 'workstation', 'workstation', 'pixel',
  ])
  // Catch a shared tile style overriding the real desktop palettes.
  assert.equal(new Set(results.slice(0, 4).map(row => row[5])).size, 4)
  for (const [finish, viewport, width, height, same, , markWidth, markHeight] of results) {
    assert.deepEqual([width, height], [56, 56])
    assert.equal(markWidth, finish === 'glass' ? 56 : 53)
    assert.equal(markHeight, markWidth)
    assert.equal(viewport, finish === 'glass' ? '0 0 96 96' : '0 0 20 20')
    assert.ok(same && width === results[0][2] && height === results[0][3])
  }
}

const frames = (page, count = 2) => page.evaluate(async (count) => {
  for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame)
}, count)

/** Open every folder in turn. Together they hold every app once, and no
 * folder makes the list scroll on a laptop. */
async function checkFolders(root, page, names) {
  const { dialog, search } = launcher(root)
  const folders = dialog.locator('.folder'), parts = dialog.locator('.part')
  const apps = () => dialog.locator('.row[data-app]').evaluateAll((rows) => rows.map((el) => el.dataset.app))
  const unfold = async (row) => {
    if (await row.getAttribute('aria-expanded') !== 'true') await row.click()
    assert.equal(await row.getAttribute('aria-expanded'), 'true')
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await frames(page)
  const seen = []
  assert.equal(await folders.count(), 10)
  for (let i = 0; i < 10; i++) {
    await unfold(folders.nth(i))
    const count = await parts.count()
    for (let j = 0; j < Math.max(1, count); j++) {
      if (count) await unfold(parts.nth(j))
      const ids = await apps()
      assert.ok(ids.length > 3, `folder ${i} part ${j}`)
      seen.push(...ids)
      assert.ok(await dialog.locator('.tree').evaluate((el) => el.scrollHeight <= el.clientHeight + 1), `folder ${i} part ${j} scrolls`)
    }
    // Only one is open, so the list stays short.
    assert.equal(await dialog.locator('.folder[aria-expanded="true"]').count(), 1)
  }
  assert.deepEqual(seen.sort(), names)
  assert.equal(await search.evaluate((el) => el.matches(':focus')), true, 'Folders leave the search field ready')
  console.log('Apps folders: ten, every app once, no scrolling at 1440 by 900 passed')
}

export async function checkLauncher(root, page, apps) {
  const menu = launcher(root)
  const { host, trigger, search, dialog } = menu
  await checkLauncherFinishes(host)
  const options = dialog.getByRole('option')
  const names = [...Object.keys(apps), 'color', 'widget', 'timeline', 'mixer', 'input'].sort()
  const state = () =>
    root.evaluate((el) =>
      JSON.stringify([el.lab.settings, el.lab.audio.enabled, el.lab.sim.paused, el.lab.index]),
    )
  const before = await state()
  assert.equal(await trigger.locator('waterfall-orb svg').count(), 1)
  assert.equal(await trigger.getAttribute('aria-haspopup'), 'dialog')
  await trigger.click()
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  assert.equal(await search.evaluate((el) => el.matches(':focus')), true)
  await checkFolders(root, page, names)
  for (const width of [1420, 1080, 820]) {
    await page.setViewportSize({ width, height: width === 820 ? 560 : 810 })
    await frames(page)
    const box = await dialog.boundingBox()
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width, JSON.stringify(box))
    assert.deepEqual(await dialog.locator('.row .name').evaluateAll((all) =>
      all.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent)), [])
  }
  await page.setViewportSize({ width: 1420, height: 810 })
  const preview = dialog.locator('app-preview')
  await search.fill('SunO)))')
  const solar = dialog.getByRole('option', { name: 'SunO)))', exact: true })
  await solar.hover()
  assert.equal(await solar.locator('.app-icon + suno-mark').count(), 1)
  assert.equal(await solar.locator('suno-mark .echo path').count(), 3)
  await preview.locator('suno-studio suno-mark[faceplate]').waitFor({ state: 'visible' })
  await checkPreviewPane(root, page, names)
  await page.screenshot({ path: '.cache/apps-directory.png' })
  assert.equal(await state(),before)
  await checkAppFavorites(root, page)
  await checkRoom(root, page)
  await page.setViewportSize({ width: 1420, height: 810 })
  await frames(page)
  await search.fill('antikythera')
  await search.fill('eclipse')
  await search.fill('')
  assert.equal(await preview.locator('instrument-view').count()<=1,true)
  for (const [term, id] of [
    ['tour timeline', 'timeline'],
    ['channel fader', 'mixer'],
    ['microphone', 'input'],
    ['euclidean', 'agate'],
    ['eurorack', 'lfo'],
    ['grain film', 'darkroom'],
    ['autofocus', 'lens'],
    ['shrine', 'altar'],
    ['weather storms', 'forecast'],
    ['environmental sensor', 'sensor'],
    ['vegetation', 'growroom'],
    ['poppies', 'opium'],
    ['coconut', 'frondz'],
    ['lichen', 'pelt'],
    ['antlers', 'hush'],
    ['giant redwood', 'oldgrowth'],
    ['steel pan', 'steel'],
    ['ambient chord', 'drone'],
  ]) {
    await search.fill(term)
    await dialog.locator(`[data-app="${id}"]`).waitFor()
    assert.equal(await search.getAttribute('aria-activedescendant'), 'app-' + id)
  }
  await search.fill('no app here')
  assert.equal(await options.count(), 0)
  await search.press('Escape')
  assert.equal(await search.inputValue(), '')
  assert.equal(await dialog.locator('.folder').count(), 10)
  const first = await search.getAttribute('aria-activedescendant')
  await search.press('ArrowUp')
  assert.notEqual(await search.getAttribute('aria-activedescendant'), first)
  await search.press('ArrowDown')
  assert.equal(await search.getAttribute('aria-activedescendant'), first)
  await search.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.ok(await trigger.evaluate((el) => el.matches(':focus')))
  await trigger.press('Enter')
  await search.fill('Euclidean')
  await search.press('Enter')
  await dialog.waitFor({ state: 'hidden' })
  const sheet = root.locator('studio-window#agate')
  await sheet.locator('rhythm-studio').waitFor()
  await trigger.click()
  assert.ok(await (await menu.show('agate')).locator('i').isVisible())
  await root.evaluate((el) => {
    const ready = el.lab.ready
    el.lab.ready = true
    const down = el.lab.down
    el.lab.down = () => {
      throw Error('The gesture closing Apps leaked into the scene')
    }
    el.restorePointer = () => {
      el.lab.down = down
      el.lab.ready = ready
    }
  })
  await page.mouse.click(3, 300)
  await root.evaluate((el) => {
    el.restorePointer()
    delete el.restorePointer
  })
  await dialog.waitFor({ state: 'hidden' })
  await sheet
    .getByRole('button', { name: /^Close / })
    .first()
    .click()
  await sheet.waitFor({ state: 'detached' })
  assert.equal(await state(), before)
  const timeline = root.locator('studio-window#timeline')
  const field = timeline.getByLabel('Tour name', { exact: true })
  await menu.choose('timeline')
  await field.fill('Reopen the same draft')
  await timeline.getByRole('button', { name: 'Next scene', exact: true }).click()
  await timeline.getByRole('button', { name: 'Close Tour Editor' }).click()
  await menu.choose('timeline')
  assert.equal(await field.inputValue(), 'Reopen the same draft')
  assert.ok(await timeline.getByLabel('Scene 2', {exact:true}).isVisible())
  await root.getByRole('button',{name:'Choose a tour',exact:true}).click()
  assert.equal(await timeline.isVisible(),false)
  await root.getByRole('button',{name:'Close tours',exact:true}).click()
  assert.equal(await field.inputValue(), 'Reopen the same draft')
  await timeline.getByRole('button', { name: 'Close Tour Editor' }).click()
  assert.equal(await state(),before)
  assert.equal(await root.evaluate(e => !!e.tour),false)
  console.log('Apps search, aliases, open marker, focus, wrap, Escape, keyboard launch and detached tour draft passed')
}

async function inTheme(root, theme, check) {
  await root.evaluate((el, theme) => {
    el.plainSettings = el.lab.settings
    return el.setTheme(theme)
  }, theme)
  try {
    await check()
  } finally {
    await root.evaluate((el) => {
      el.lab.settings = el.plainSettings
      delete el.plainSettings
      el.requestUpdate()
      return el.updateComplete
    })
  }
}

/** No description, story or keyword is cut off, at common sizes and in the widest lettering. */
async function checkCaptions(root, page, names) {
  const { dialog } = launcher(root)
  for (const theme of ['Lagoon', 'DOS ASCII'])
    await inTheme(root, theme, async () => {
      for (const [width, height] of [[1366, 768], [1440, 900], [1920, 1080]]) {
        await page.setViewportSize({ width, height })
        await frames(page)
        const cut = await dialog.locator('app-caption').evaluate(async (el, ids) => {
          const shown = el.app
          const cut = []
          for (const id of ids) {
            el.app = id
            await el.updateComplete
            if (el.scrollHeight > el.clientHeight + 1) cut.push(id)
          }
          el.app = shown
          await el.updateComplete
          return cut
        }, names)
        assert.deepEqual(cut, [], `${theme} at ${width}`)
      }
    })
}

/** Every desktop draws the selected row, the title and the close button its own way.
 * The words in them stay readable, and the menu keeps its size. */
async function checkLooks(root, page) {
  const { dialog, search } = launcher(root)
  await page.setViewportSize({ width: 1440, height: 900 })
  await search.fill('agate')
  const row = dialog.locator('[data-app="agate"][aria-selected="true"]')
  await row.waitFor()
  await dialog.locator('app-preview rhythm-studio').waitFor()
  // The headings and the favorites are part of a look, and a search hides them.
  await search.fill('')
  await dialog.locator('.pin').first().waitFor()
  const looks = new Map()
  for (const theme of ['Lagoon', 'Aero glass', 'Amber', 'Orchid', 'Polar', 'Graphite', 'Canopy', 'Arcade phosphor', 'Liquid neon', 'Volcanic glass', 'Lunar dust', 'Windows 1.0', 'Windows 3.0', 'Windows 3.1', 'Windows 3.11', 'Windows NT 4.0', 'Windows 2000', 'Windows Me', 'Windows 95', 'Windows 98', 'Windows XP', 'Windows 7', 'Windows 8',
    'Windows 10', 'Windows 11', 'Mac System 1', 'Mac System 6', 'Mac System 7', 'Mac OS 8', 'Mac OS 9 Platinum', 'Mac OS X Aqua', 'macOS Dark', 'Amiga Workbench',
    'Atari ST', 'DOS ASCII', 'CDE', 'Solaris OpenWindows', 'NeXTSTEP', 'SGI IRIX', 'OS/2 Warp'])
    await inTheme(root, theme, async () => {
      await frames(page)
      const { contrast, look } = await dialog.evaluate((el) => {
        const finder = el.querySelector('app-finder').shadowRoot
        const canvas = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })
        // A shine you can see through is measured over the color under it.
        const light = (...coats) => {
          canvas.clearRect(0, 0, 1, 1)
          for (const coat of coats) {
            canvas.fillStyle = coat
            canvas.fillRect(0, 0, 1, 1)
          }
          const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((v) => v / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
          return .2126 * r + .7152 * g + .0722 * b
        }
        const row = finder.querySelector('.row[aria-selected="true"]')
        for (const fade of row.getAnimations()) fade.finish()
        const { color, backgroundColor, backgroundImage, borderRadius } = getComputedStyle(row)
        const papers = backgroundImage === 'none' ? [backgroundColor] : backgroundImage.match(/rgba?\([^)]*\)/g) ?? [backgroundColor]
        const drawn = ['.find', '.tree', '.bar', '.pin'].flatMap((name) => {
          const { background, boxShadow } = getComputedStyle(finder.querySelector(name))
          return [background, boxShadow]
        })
        const shown = (name) => getComputedStyle(el.querySelector(name)).display !== 'none'
        const { boxShadow, backgroundColor: paper } = getComputedStyle(el)
        return {
          contrast: Math.min(...papers.map((paper) => {
            const [a, b] = [light(color), light(backgroundColor, paper)].sort((a, b) => b - a)
            return (a + .05) / (b + .05)
          })),
          look: JSON.stringify([color, papers, borderRadius, shown('.cap'), shown('.side'), shown('.foot'), boxShadow, paper,
            getComputedStyle(el).backgroundImage, getComputedStyle(el.querySelector('.side')).background, ...drawn]),
        }
      })
      // A selection you can see through is measured by eye. All others by number.
      if (!['Windows 11', 'Graphite', 'Liquid neon'].includes(theme)) assert.ok(contrast >= 4, `${theme}: selected row ${contrast.toFixed(1)}`)
      assert.equal(looks.get(look), undefined, `${theme} looks like ${looks.get(look)}`)
      looks.set(look, theme)
    })
  await search.fill('')
  console.log(`Apps looks on ${looks.size} desktops: distinct, with a readable selection passed`)
}

/** The fullest folders open without scrolling, also in a low window and with many favorites. */
async function checkRoom(root, page) {
  const { dialog, trigger, search } = launcher(root)
  await search.fill('')
  const finder = dialog.locator('app-finder')
  const reopen = async () => {
    await dialog.evaluate((el) => el.hidePopover())
    await dialog.waitFor({ state: 'hidden' })
    await trigger.click()
    await dialog.waitFor()
  }
  for (const [width, height] of [[1280, 720], [1366, 768], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    for (const theme of ['Lagoon', 'Windows 95', 'Windows XP', 'Windows 7', 'Windows 8', 'macOS Dark', 'Mac OS X Aqua', 'CDE', 'DOS ASCII', 'Solaris OpenWindows'])
      await inTheme(root, theme, async () => {
        await reopen()
        const { over, pins } = await finder.evaluate(async (el) => {
          const settle = async () => {
            await el.updateComplete
            for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame)
          }
          const kept = el.stars
          el.stars = new Set(['agate', 'skip', 'boulder', 'orbit', 'mixer', 'color', 'lens', 'fire', 'birds', 'steel'])
          const over = []
          for (const name of ['Water', 'Music', 'System']) {
            await settle()
            const folder = el.shadowRoot.querySelector(`.folder[aria-label="${name}"]`)
            if (folder.getAttribute('aria-expanded') !== 'true') folder.click()
            await settle()
            // The longest part of it.
            const parts = [...el.shadowRoot.querySelectorAll('.part')]
            const last = parts.at(name === 'Water' ? 0 : -1)
            if (last && last.getAttribute('aria-expanded') !== 'true') last.click()
            await settle()
            for (const box of el.shadowRoot.querySelectorAll('.tree, #choices'))
              if (getComputedStyle(box).overflowY === 'auto' && box.scrollHeight > box.clientHeight) over.push(`${name} ${box.scrollHeight - box.clientHeight}`)
          }
          const pins = el.shadowRoot.querySelectorAll('[data-pin]').length
          el.stars = kept
          await settle()
          return { over, pins }
        })
        assert.deepEqual(over, [], `${theme} at ${width} by ${height} scrolls`)
        assert.equal(pins, height < 800 ? 3 : 7)
      })
  }
  console.log('Apps room: three full folders and ten favorites without scrolling, three window sizes on ten desktops passed')
}

/** The preview keeps its place and size, fills its frame and belongs to the marked row. */
async function checkPreviewPane(root, page, names) {
  const { dialog, search, trigger, show } = launcher(root)
  const preview = dialog.locator('app-showcase .frame > app-preview')
  const title = dialog.locator('app-showcase h3.title')
  const active = () => search.getAttribute('aria-activedescendant')
  const box = (target) => target.evaluate((el) => {
    const { left, top, bottom, width, height } = el.getBoundingClientRect()
    return { left, top, bottom, width, height }
  })
  const frame = await box(dialog.locator('.frame'))
  const layout = async (id, face) => {
    await (await show(id)).hover()
    await preview.locator(face).first().waitFor({ state: 'visible' })
    await frames(page, 3)
    assert.deepEqual(await box(dialog.locator('.frame')), frame, id + ' moves the frame')
    return box(preview.locator('.device'))
  }
  // A short face sits in the middle of the frame. A tall one starts at its top.
  const short = await layout('speed', 'speed-controls')
  assert.ok(Math.abs(short.width - frame.width) < 6 && Math.abs(short.top - frame.top - (frame.bottom - short.bottom)) < 3, JSON.stringify({ short, frame }))
  const agate = await layout('agate', 'rhythm-studio')
  assert.ok(Math.abs(agate.width - frame.width) < 6, JSON.stringify({ agate, frame }))
  assert.equal(await preview.locator('.screen').evaluate((e) => e.inert), true)
  assert.equal(await preview.locator('instrument-view').count(), 1)
  assert.equal(await active(), 'app-agate')
  assert.match(await title.textContent(), /Agate/)
  // The search field explains itself in place, so nothing covers the list.
  assert.equal(await search.evaluate((el) => !!el.closest('[data-no-tips]')), true)
  // Going down a tall face brings its lower end into sight.
  const tall = await layout('mixer', 'sound-mixer')
  if (tall.height > frame.height + 40) {
    await page.mouse.move(frame.left + frame.width / 2, frame.bottom - 12, { steps: 3 })
    await page.waitForTimeout(260)
    const down = await box(preview.locator('.device'))
    assert.ok(Math.abs(down.bottom - frame.bottom) < 4, JSON.stringify({ down, frame }))
  }
  // Clearing the search leaves the app in sight, in its folder.
  await show('agate')
  await preview.locator('rhythm-studio').waitFor()
  await search.fill('')
  assert.equal(await active(), 'app-agate')
  assert.equal(await dialog.locator('.folder[aria-expanded="true"]').getAttribute('aria-label'), 'Music')
  // Left goes to the part, its folder and folds them. Right goes back in.
  await search.press('ArrowLeft')
  const part = await active()
  assert.equal(await dialog.locator('#' + part).getAttribute('aria-label'), 'Beats')
  await search.press('ArrowLeft')
  assert.equal(await dialog.locator('#' + part).getAttribute('aria-expanded'), 'false')
  await search.press('ArrowLeft')
  const folder = await active()
  assert.equal(await dialog.locator('#' + folder).getAttribute('aria-label'), 'Music')
  await search.press('ArrowLeft')
  assert.equal(await dialog.locator('.part').count(), 0)
  await search.press('Enter')
  assert.equal(await dialog.locator('.part').count(), 3)
  await search.press('ArrowRight')
  assert.equal(await active(), part)
  // The folder shows everything inside it.
  await search.press('ArrowUp')
  const sheet = dialog.locator('app-sheet')
  await sheet.waitFor()
  assert.equal(await sheet.locator('[data-tile]').count(), 17)
  await page.waitForFunction((sheet) => sheet.shadowRoot.querySelectorAll('app-preview').length === 17, await sheet.elementHandle())
  assert.deepEqual(await sheet.locator('.tile').evaluateAll((all) => all.filter((el) => {
    const { width, height } = el.querySelector('.face').getBoundingClientRect()
    return width < 60 || height < 40
  }).length), 0)
  // A pointer that moves over the small pictures leaves them where they are.
  for (const down of [.2, .5, .8, .4]) {
    await page.mouse.move(frame.left + frame.width * down, frame.top + frame.height * down, { steps: 2 })
    await frames(page)
    assert.equal(await sheet.locator('app-preview').count(), 17, 'Small pictures stay')
  }
  // Alt, Ctrl and Meta belong to the browser and the system.
  for (const held of ['altKey', 'ctrlKey', 'metaKey']) {
    const taken = await search.evaluate((el, held) => !el.dispatchEvent(new KeyboardEvent('keydown',
      { key: 'ArrowLeft', [held]: true, bubbles: true, cancelable: true, composed: true })), held)
    assert.equal(taken, false, held)
    assert.equal(await active(), folder)
  }
  // Encascada is too much to load for a small picture. Its icon stands for it.
  await dialog.locator('.folder[aria-label="System"]').hover()
  await page.waitForFunction((sheet) => sheet.shadowRoot.querySelectorAll('app-preview').length === sheet.ids.length - 1, await sheet.elementHandle())
  assert.equal(await sheet.locator('[data-tile="encascada"] app-preview').count(), 0)
  // Typed text keeps its own cursor keys.
  await show('agate')
  await search.press('ArrowLeft')
  assert.equal(await search.evaluate((el) => el.selectionStart), 4)
  await preview.locator('rhythm-studio').waitFor()
  await checkLooks(root, page)
  await show('agate')
  await preview.locator('rhythm-studio').waitFor()
  await checkCaptions(root, page, names)
  await page.setViewportSize({ width: 1420, height: 810 })
  await frames(page)
  // The picture opens its app.
  await root.evaluate((el) => {
    el.openedFromPicture = []
    const menu = el.renderRoot.querySelector('.utilities instrument-menu')
    menu.addEventListener('open-instrument', (event) => {
      event.stopImmediatePropagation()
      el.openedFromPicture.push(event.detail)
    }, { capture: true, once: true })
  })
  await layout('speed', 'speed-controls')
  await page.mouse.click(frame.left + frame.width / 2, frame.top + frame.height / 2)
  await dialog.waitFor({ state: 'hidden' })
  assert.deepEqual(await root.evaluate((el) => el.openedFromPicture), ['speed'])
  await trigger.click()
  // The next visit starts where this one ended.
  assert.equal(await active(), 'app-speed')
  assert.equal(await dialog.locator('.folder[aria-expanded="true"]').getAttribute('aria-label'), 'Camera & tours')
  await (await show('agate')).hover()
  await preview.locator('rhythm-studio').waitFor({ state: 'visible' })
  await search.fill('')
  console.log('Apps preview: steady frame, full width, glide, folder sheet, captions and arrow keys passed')
}

async function checkAppFavorites(root, page) {
  const { host, dialog, search, show, trigger } = launcher(root)
  const star = (title) => dialog.getByRole('button', { name: 'Favorite ' + title, exact: true })
  const pins = () => dialog.locator('[data-pin]').evaluateAll((all) => all.map((el) => el.dataset.pin))
  const results = () => dialog.getByRole('option').evaluateAll((rows) => rows.map((el) => el.dataset.app))
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('waterfallsim.app-stars.v1')))
  const sceneBefore = await page.evaluate(() => localStorage.getItem('cascade.scene-stars.v1'))
  const caption = dialog.locator('app-caption'), title = dialog.locator('app-showcase h3.title')
  const initial = await root.evaluate((el) => [el.lab.tool, el.lab.settings, [...el.apps], el.lab.audio.enabled])
  const frame = await dialog.boundingBox()
  // Eight good places to start, until the first star.
  assert.equal((await pins()).length, 8)
  assert.equal(await dialog.getByRole('group', { name: 'Start here' }).count(), 1)
  const top = () => dialog.locator('#choices').evaluate((el) => el.getBoundingClientRect().top)
  const folders = await top()
  await title.getByText('Agate', { exact: true }).waitFor()
  assert.equal(await caption.locator('button.tag').count(), 3)
  assert.match(await caption.locator('.lore').textContent(), /stones/)
  await caption.getByRole('button', { name: 'Filter by euclidean' }).click()
  assert.equal(await search.inputValue(), '#euclidean')
  assert.deepEqual(await results(), ['agate'])
  await star('Agate').click()
  assert.deepEqual(await saved(), ['agate'])
  await show('skip')
  await search.press('Alt+s')
  assert.equal(await star('Skip').getAttribute('aria-pressed'), 'true')
  await search.fill('')
  assert.equal(await dialog.getByRole('group', { name: 'Favorites', exact: true }).count(), 1)
  assert.deepEqual(await pins(), ['agate', 'skip'])
  assert.equal(await top(), folders, 'A star leaves the folders in place')
  // Many favorites still take two rows, and the rest is one click away.
  const finder = dialog.locator('app-finder')
  const stars = (ids) => finder.evaluate((el, ids) => {
    el.stars = new Set(ids)
    return el.updateComplete
  }, ids)
  await stars(['agate', 'skip', 'boulder', 'orbit', 'mixer', 'color', 'lens', 'fire', 'birds', 'steel'])
  assert.equal((await pins()).length, 7)
  assert.equal(await top(), folders)
  await dialog.getByRole('button', { name: 'All favorites' }).click()
  assert.equal((await pins()).length, 10)
  await dialog.getByRole('button', { name: 'Fewer favorites' }).click()
  assert.equal((await pins()).length, 7)
  await stars(['agate', 'skip'])
  await search.fill('no app here')
  assert.equal((await results()).length, 0)
  await title.getByText('Nothing found').waitFor()
  assert.deepEqual(await dialog.boundingBox(), frame)
  // Rows crossed on the way to the preview must not change what is in it.
  await show('skip')
  await title.getByText('Skip', { exact: true }).waitFor()
  await search.fill('')
  await dialog.evaluate(async (el) => {
    const finder = el.querySelector('app-finder')
    finder.shadowRoot.querySelector('.folder').dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', screenX: 5, screenY: 5 }))
    el.querySelector('app-showcase').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    await new Promise((resolve) => setTimeout(resolve, 200))
  })
  assert.match(await title.textContent(), /Skip/)
  assert.equal(await search.getAttribute('aria-activedescendant'), 'app-skip')
  assert.deepEqual(await saved(), ['agate','skip'])

  // New component, same storage. No storage events or full page reload necessary.
  const restored = await host.evaluate(() => [...document.createElement('app-finder').stars])
  assert.deepEqual(restored, ['agate','skip'])
  for (const [id, name] of [['agate', 'Agate'], ['skip', 'Skip']]) {
    await show(id)
    await star(name).click()
  }
  assert.deepEqual(await saved(), [])
  await search.fill('')
  assert.equal((await pins()).length, 8)
  // The same from a favorite, with others crossed on the way to its preview.
  await dialog.locator('[data-pin="color"]').hover()
  await title.getByText('K0LORS', { exact: true }).waitFor()
  await dialog.evaluate(async (el) => {
    const finder = el.querySelector('app-finder')
    finder.shadowRoot.querySelector('[data-pin="orbit"]').dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', screenX: 6, screenY: 6 }))
    el.querySelector('app-showcase').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    await new Promise((resolve) => setTimeout(resolve, 200))
  })
  assert.match(await title.textContent(), /K0LORS/)
  // A search without a result is forgotten when the menu opens again.
  await search.fill('no app here')
  await title.getByText('Nothing found').waitFor()
  await dialog.evaluate((el) => el.hidePopover())
  await dialog.waitFor({ state: 'hidden' })
  await trigger.click()
  await title.getByText('K0LORS', { exact: true }).waitFor()
  assert.equal(await search.inputValue(), '')
  // One row of favorites is enough for one star, from the next visit on.
  await star('K0LORS').click()
  assert.equal(await top(), folders)
  await dialog.evaluate((el) => el.hidePopover())
  await dialog.waitFor({ state: 'hidden' })
  await trigger.click()
  assert.ok(await top() < folders - 30)
  await star('K0LORS').click()
  await dialog.evaluate((el) => el.hidePopover())
  await dialog.waitFor({ state: 'hidden' })
  await trigger.click()
  assert.equal(await top(), folders)
  assert.equal(await dialog.isVisible(), true)
  assert.equal(await page.evaluate(() => localStorage.getItem('cascade.scene-stars.v1')), sceneBefore)
  assert.deepEqual(await root.evaluate((el) => [el.lab.tool, el.lab.settings, [...el.apps], el.lab.audio.enabled]), initial)
  assert.equal(await search.evaluate(el => el.matches(':focus')), true)
  console.log('Apps favorites, persistence, keyboard, keywords, lore and stable empty state passed')
}

export async function checkTouchLauncher(browser, script) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  try {
    const url = 'https://cascade.test/'
    await page.route(url, route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><toolbar-fixture></toolbar-fixture>',
    }))
    await page.goto(url)
    await page.addScriptTag({ content: script })
    const { trigger, host, dialog, search, show } = launcher(page.locator('toolbar-fixture'))
    const favorite = dialog.getByRole('button', { name: 'Favorite Campfire', exact: true })
    const landscape = dialog.locator('.folder[aria-label="Landscape"]')
    const pins = dialog.locator('[data-pin]')
    const keyboardClosed = async () => {
      assert.equal(await search.evaluate(el => el.matches(':focus')), false)
      assert.equal(await dialog.locator('app-preview').count(), 0)
    }
    await trigger.tap()
    await dialog.waitFor()
    await keyboardClosed()
    await landscape.tap()
    await keyboardClosed()
    assert.equal(await landscape.getAttribute('aria-expanded'), 'true')
    await favorite.tap()
    await keyboardClosed()
    assert.equal(await favorite.getAttribute('aria-pressed'), 'true')
    assert.equal(await pins.count(), 1)
    for (const [width, height] of [[320, 680], [844, 390], [390, 844]]) {
      await page.setViewportSize({ width, height })
      await dialog.evaluate(async () => {
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
      })
      const box = await dialog.boundingBox()
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height,
        JSON.stringify({ width, height, box }))
      await favorite.scrollIntoViewIfNeeded()
      const hit = await favorite.boundingBox()
      assert.ok(hit.width >= 40 && hit.height >= 40, JSON.stringify(hit))
      await keyboardClosed()
    }
    // Every desktop leaves room for a finger.
    for (const theme of ['Windows 95', 'Windows XP', 'Windows 7', 'Mac OS X Aqua', 'Mac OS X Brushed', 'macOS Dark', 'NeXTSTEP', 'DOS ASCII', 'Solaris OpenWindows', 'CDE'])
      await inTheme(page.locator('toolbar-fixture'), theme, async () => {
        const low = await dialog.evaluate((el) => [...el.querySelector('app-finder').shadowRoot.querySelectorAll('.find, .row, .pin')]
          .filter((part) => part.offsetHeight < 44).map((part) => `${part.className} ${part.offsetHeight}`))
        assert.deepEqual(low, [], theme)
      })
    await search.tap()
    assert.ok(await search.evaluate(el => el.matches(':focus')))
    await search.fill('#light')
    await favorite.tap()
    await dialog.press('Escape')
    assert.equal(await pins.count(), 8)
    await dialog.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await trigger.press('ArrowDown')
    await search.waitFor()
    assert.ok(await search.evaluate(el => el.matches(':focus')))
    assert.equal(await host.locator('app-finder').evaluate(el => el.stars.size), 0)
    // A finger on the name of a window moves it, up from the edge and down again.
    await page.locator('toolbar-fixture').evaluate(async el => {
      // All of the app, still without a scene.
      el.full = true
      el.shadowRoot.append(Object.assign(document.createElement('style'), { textContent: '.loading{display:none}' }))
      el.requestUpdate()
      await el.updateComplete
    })
    await trigger.tap()
    await dialog.waitFor()
    await (await show('campfire')).tap()
    const sheet = page.locator('studio-window#campfire'), name = sheet.locator('.handle')
    await name.waitFor()
    const top = async () => (await sheet.boundingBox()).y, cdp = await page.context().newCDPSession(page)
    const pull = async (by) => {
      const { x, y, height } = await name.boundingBox(), touch = (type, to) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: to === undefined ? [] : [{ x: x + 60, y: y + height / 2 + to }] })
      await touch('touchStart', 0)
      for (let i = 1; i <= 10; i++) await touch('touchMove', by * i / 10)
      await touch('touchEnd')
      await page.waitForTimeout(300)
    }
    const docked = await top()
    await pull(-70)
    assert.ok(Math.abs(await top() - docked + 70) <= 2, `the window follows the finger: ${docked} to ${await top()}`)
    await pull(40)
    assert.ok(Math.abs(await top() - docked + 30) <= 2, `and comes down again: ${docked} to ${await top()}`)
    console.log('Touch Apps · no forced keyboard, favorites, folders, both orientations, tap to search, keyboard launch and windows that follow a finger passed')
  } finally {
    await page.close()
  }
}
