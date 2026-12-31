import assert from 'node:assert/strict'

export function launcher(root) {
  const host = root.locator('.utilities instrument-menu')
  const trigger = host.getByRole('button', { name: 'Apps', exact: true })
  const search = host.getByRole('combobox', { name: 'Find an app' })
  const dialog = host.getByRole('dialog', { name: 'Apps' })
  return {
    host,
    trigger,
    search,
    dialog,
    async choose(id) {
      await trigger.click()
      const option = dialog.locator(`[data-app="${id}"]`)
      await option.click()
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
        menu.settings = Object.assign(window.copyToolbarSettings(initial), { theme })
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

export async function checkLauncher(root, page, apps) {
  const { host, trigger, search, dialog } = launcher(root)
  await checkLauncherFinishes(host)
  const folders = dialog.locator('.folders-key')
  const options = dialog.getByRole('option')
  const state = () =>
    root.evaluate((el) =>
      JSON.stringify([el.lab.settings, el.lab.audio.enabled, el.lab.sim.paused, el.lab.index]),
    )
  const before = await state()
  assert.equal(await trigger.locator('waterfall-orb svg').count(), 1)
  assert.equal(await trigger.getAttribute('aria-haspopup'), 'dialog')
  await trigger.click()
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  // Check the full-width, four-column directory with the tree folded away.
  assert.equal(await folders.getAttribute('aria-pressed'), 'true')
  await checkAppNames(host, page)
  await checkZoom(host, page)
  await folders.click()
  await search.focus()
  assert.equal(await search.evaluate((el) => el.matches(':focus')), true)
  assert.deepEqual(
    (await options.evaluateAll((els) => els.map((el) => el.dataset.app))).sort(),
    [...Object.keys(apps),'color','widget','timeline','mixer','input'].sort(),
  )
  for (const width of [1420, 1080, 820]) {
    await page.setViewportSize({ width, height: width === 820 ? 560 : 810 })
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    const box = await dialog.boundingBox()
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width, JSON.stringify(box))
    assert.deepEqual(
      await options.evaluateAll((rows) =>
        rows.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.dataset.app),
      ),
      [],
    )
  }
  await page.setViewportSize({ width: 1420, height: 810 })
  const preview = dialog.locator('app-preview')
  const previewGlass = preview.locator('.screen')
  await search.fill('widget')
  await dialog.locator('[data-app="widget"]').hover()
  const clock = preview.locator('.widget-preview dl div').filter({ hasText: 'LFO tempo' })
  await clock.waitFor()
  assert.equal(await clock.locator('dd').textContent(), await root.evaluate(el => Math.round(el.lab.live.tempo) + ' BPM'))
  // The compact face must follow the same clock as the pinned monitor,
  // including while the simulation is paused and only one tempo changes.
  const clocks = await root.evaluate(async ({ lab, shadowRoot }) => {
    const card = shadowRoot.querySelector('.utilities instrument-menu').shadowRoot.querySelector('app-preview')
    const before = lab.settings, paused = lab.sim.paused, readings = []
    try {
      lab.sim.paused = true
      for (const [tempo, audioTempo] of [[120,85], [120,150], [94,150]]) {
        lab.settings = { ...before, tempo, audioTempo, routes: {} }
        card.requestUpdate()
        await card.updateComplete
        const face = card.shadowRoot.querySelector('.widget-preview')
        const label = [...face.querySelectorAll('dt')].find(el => el.textContent === 'LFO tempo')
        readings.push([face.querySelector('.widget-speed b').textContent, label.nextElementSibling.textContent])
      }
      return readings
    } finally {
      lab.settings = before
      lab.sim.paused = paused
      card.requestUpdate()
      await card.updateComplete
    }
  })
  assert.deepEqual(clocks, [['Paused', '120 BPM'], ['Paused', '120 BPM'], ['Paused', '94 BPM']])
  await search.fill('cliffs')
  await dialog.locator('[data-app="cliffz"]').hover()
  const cliffs = preview.locator('cliffz-studio')
  await cliffs.waitFor({ state: 'visible' })
  assert.ok(await cliffs.evaluate(el => {
    const section = el.shadowRoot.querySelector('canvas')
    const ctx = section.getContext('2d')
    const seed = el.shadowRoot.querySelector('precise-value[entry]')
    return el.preview && seed?.param === 'terrainSeed' && el.shadowRoot.querySelectorAll('flow-slider').length === 8 &&
      ctx.getImageData(section.width / 2, section.height / 2, 1, 1).data[3] === 255
  }), 'the preview shows the whole cliff section and its controls together')
  await search.fill('SunO)))')
  const solar = dialog.getByRole('option', { name: 'SunO)))', exact: true })
  await solar.hover()
  assert.equal(await solar.locator('.app-icon + suno-mark').count(), 1)
  assert.equal(await solar.getByRole('img', { name: 'SunO)))' }).count(), 1)
  assert.equal(await solar.locator('suno-mark .echo path').count(), 3)
  await preview.locator('suno-studio suno-mark[faceplate]').waitFor({ state: 'visible' })
  await search.clear()
  // The mixer's picture is the desk alone. The chain belongs to the open window.
  await dialog.locator('[data-app="mixer"]').hover()
  await preview.locator('sound-mixer .console').waitFor({ state: 'visible' })
  assert.equal(await preview.locator('sound-mixer :is(.rack, #devices)').count(), 0)
  await dialog.locator('[data-app="agate"]').hover()
  await preview.locator('rhythm-studio').waitFor({ state: 'visible' })
  assert.equal(await previewGlass.evaluate(e => e.inert), true)
  await previewGlass.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const fit = await previewGlass.evaluate(el=>{
    const box=el.getBoundingClientRect()
    const face=el.firstElementChild.getBoundingClientRect()
    const {boxShadow,backgroundColor}=getComputedStyle(el)
    return {
      fits:face.left>=box.left-1 && face.top>=box.top-1 && face.right<=box.right+1 && face.bottom<=box.bottom+1,
      fills:Math.max(face.width/box.width,face.height/box.height)>.985,
      bare:boxShadow==='none'&&backgroundColor==='rgba(0, 0, 0, 0)'
    }
  })
  assert.deepEqual(fit,{fits:true,fills:true,bare:true})
  assert.equal(await search.evaluate(e => e.matches(':focus')), true)
  assert.equal(await preview.locator('instrument-view').count(), 1)
  await checkPreviewPane(root, page)
  const education = dialog.getByRole('group', { name: 'Educational', exact: true })
  assert.equal(await dialog.locator('[data-app="calculator"]').count(), 0)
  assert.equal(await education.locator('[data-app="encascada"]').count(), 1)
  assert.equal(await dialog.locator('[data-app="encascada"]').count(), 1)
  const editors = dialog.getByRole('group', { name: 'Editors', exact: true })
  assert.equal(await editors.locator('[data-app="timeline"]').count(), 1)
  assert.equal(await dialog.locator('[data-app="timeline"]').count(), 1)
  const time = dialog.getByRole('group', { name: 'Timekeeping', exact: true })
  assert.equal(await time.locator('[data-app="orbita"]').count(), 1)
  await page.screenshot({ path: '.cache/apps-directory.png' })
  assert.equal(await state(),before)
  await checkAppFavorites(root, page)
  await checkAppList(root, page)
  await checkAppOrders(root, page)
  await (await import('./app-ratings-device.mjs')).checkAppRatings(launcher(root), page)
  await search.fill('antikythera')
  await search.fill('eclipse')
  await search.fill('')
  assert.equal(await preview.locator('instrument-view').count()<=1,true)
  for (const [term, id] of [
    ['tour timeline', 'timeline'],
    ['channel fader', 'mixer'],
    ['microphone', 'input'],
    ['microphones', 'field'],
    ['waterfall-33', 'wf33'],
    ['mudd', 'mudd'],
    ['euclidean', 'agate'],
    ['eurorack', 'lfo'],
    ['eurorack oscillator', 'lfo'],
    ['video eurorack', 'videorack'],
    ['grain film', 'darkroom'],
    ['autofocus', 'lens'],
    ['shrine', 'altar'],
    ['weather storms', 'forecast'],
    ['environmental sensor', 'sensor'],
    ['vegetation', 'growroom'],
    ['poppies', 'opium'],
    ['coconut', 'frondz'],
    ['pine trees', 'treez'],
    ['maelstrom', 'hydro'],
    ['meniscus', 'tension'],
    ['dentist', 'openwide'],
    ['toadstool', 'shroomz'],
    ['jellyfish', 'fathomz'],
    ['geothermal', 'mudd'],
    ['wastewater', 'toxic'],
    ['moss', 'pelt'],
    ['pelt', 'pelt'],
    ['lichen', 'pelt'],
    ['antlers', 'hush'],
    ['giant redwood', 'oldgrowth'],
    ['tannenbaum', 'tinsel'],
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
  assert.equal(await options.count(), Object.keys(apps).length + 5)
  await search.press('ArrowDown')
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
  assert.ok(await dialog.locator('[data-app=agate] i').isVisible())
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
  const menu = launcher(root)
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

/** A long app name must be readable without moving the meter or its neighbors. */
async function checkAppNames(host, page) {
  const previous = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const settings = await host.evaluateHandle(el => el.settings)
  const row = host.locator('#app-carrier')
  const search = host.getByRole('combobox')
  const title = 'Divine Moment of Truth'
  const geometry = () => row.evaluate(el => {
    const box = node => {
      const { x, y, width, height } = node.getBoundingClientRect()
      return [x, y, width, height]
    }
    return [el, el.querySelector('.app-icon'), el.querySelector('.name'), el.querySelector('.menu-meter'),
      el.parentElement.querySelector('.favorite')].map(box)
  })
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await host.evaluate(el => {
      // Live frames inherit unchanged settings. The menu needs those too, including the liquid.
      el.settings = Object.assign(window.copyToolbarSettings(el.settings), {
        audioCarrier: 60, audioMixCarrierDry: 0, audioMixCarrierMute: 0,
      })
    })
    await row.scrollIntoViewIfNeeded()
    await search.hover()
    const before = await geometry()
    assert.ok(before[2][0] + before[2][2] < before[3][0] && before[3][2] > 0)
    assert.equal(await row.locator('.name').textContent(), title)
    const name = row.locator('.name > span')
    assert.ok(await name.evaluate(el => el.scrollWidth > el.clientWidth && getComputedStyle(el).textOverflow === 'ellipsis'))
    const readEnd = () => name.evaluate(el => {
      const motion = el.getAnimations()[0]
      const timing = motion.effect.getTiming()
      motion.pause()
      motion.currentTime = timing.delay + timing.duration / 2
      const track = el.getBoundingClientRect()
      const clip = el.parentElement.getBoundingClientRect()
      return track.left < clip.left && Math.abs(track.right - clip.right) < 1
    })
    await row.hover()
    assert.ok(await readEnd(), 'the entire last word comes into view')
    assert.deepEqual(await geometry(), before)
    await search.hover()
    assert.equal(await name.evaluate(el => el.getAnimations().length), 0)
    await search.fill(title)
    assert.equal(await search.getAttribute('aria-activedescendant'), 'app-carrier')
    assert.ok(await readEnd(), 'combobox selection reveals the same name')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await row.hover()
    assert.equal(await name.evaluate(el => el.getAnimations().length), 0)
    await search.clear()
  } finally {
    await host.evaluate((el, initial) => { el.settings = initial }, settings)
    await settings.dispose()
    await page.emulateMedia({ reducedMotion: previous ? 'reduce' : 'no-preference' })
  }
}

/** Pinch zoom changes the space for Apps without crossing a media breakpoint. */
async function checkZoom(host, page) {
  const client = await page.context().newCDPSession(page)
  const zoom = async pageScaleFactor => {
    await client.send('Emulation.setPageScaleFactor', { pageScaleFactor })
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  }
  try {
    await zoom(3)
    assert.equal(await host.locator('app-folders').count(), 0)
    const list = await host.locator('.directory').boundingBox()
    assert.ok(list.width > 300 && list.height >= 44, JSON.stringify(list))
  } finally {
    await zoom(1)
    await client.detach()
  }
  await host.locator('app-folders').waitFor()
}

/** The mark of the previewed app must not wash out the selected row. */
async function checkSelectedColors(root) {
  const { dialog, search } = launcher(root)
  await search.hover()
  for (const theme of ['Lagoon', 'DOS ASCII', 'Windows 3.11', 'NeXTSTEP', 'CDE'])
    await inTheme(root, theme, async () => {
      await search.fill('agate')
      const row = dialog.locator('[data-app="agate"][data-peek][aria-selected="true"]')
      await row.waitFor()
      const [marked, plain] = await row.evaluate((el) => {
        // Reading the style starts the short fade. Look at its end.
        const settled = () => {
          void getComputedStyle(el).backgroundColor
          for (const fade of el.getAnimations()) fade.finish()
          const { backgroundColor, backgroundImage, color } = getComputedStyle(el)
          return [backgroundColor, backgroundImage, color].join(' ')
        }
        const marked = settled()
        el.removeAttribute('data-peek')
        const plain = settled()
        el.setAttribute('data-peek', '')
        return [marked, plain]
      })
      assert.equal(marked, plain, theme)
      await search.fill('')
    })
}

/** No description, story or keyword is cut off, at common sizes and in the widest lettering. */
async function checkCaptions(root, page) {
  const { dialog } = launcher(root)
  for (const theme of ['Lagoon', 'DOS ASCII'])
    await inTheme(root, theme, async () => {
      for (const [width, height] of [[1366, 768], [1440, 900], [1920, 1080]]) {
        await page.setViewportSize({ width, height })
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
        const ids = await dialog.getByRole('option').evaluateAll((rows) => rows.map((el) => el.dataset.app))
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
        }, ids)
        assert.deepEqual(cut, [], `${theme} at ${width}`)
      }
    })
}

async function checkDirectoryFit(dialog, page) {
  // A long app name in Educational must not push System out of the four-column grid.
  for (const [width, height] of [[1366, 900], [1920, 1080], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    const fit = await dialog.locator('.directory').evaluate((el) => ({
      across: el.scrollWidth - el.clientWidth,
      down: el.scrollHeight - el.clientHeight,
    }))
    assert.ok(fit.down <= 1 && fit.across <= 1, JSON.stringify({ width, height, fit }))
  }
}

// Exercise the same grid as the full launcher test before starting a long release run.
export async function checkAppDirectory(root, page, apps) {
  const { trigger, dialog } = launcher(root)
  await trigger.click()
  const folders = dialog.locator('.folders-key')
  assert.equal(await folders.getAttribute('aria-pressed'), 'true')
  await folders.click()
  await dialog.locator('app-preview').waitFor()
  const options = dialog.getByRole('option')
  const expected = [...Object.keys(apps), 'color', 'widget', 'timeline', 'mixer', 'input'].sort()
  await options.nth(expected.length - 1).waitFor({ state: 'attached' })
  assert.deepEqual((await options.evaluateAll(rows => rows.map(el => el.dataset.app))).sort(), expected)
  await checkDirectoryFit(dialog, page)
}

/** The caption, the face and the marked row belong together. */
async function checkPreviewPane(root, page) {
  const { dialog, search, trigger } = launcher(root)
  const preview = dialog.locator('app-preview')
  const marked = () => dialog.locator('[data-peek]').evaluateAll((rows) => rows.map((el) => el.dataset.app))
  const box = (target) => target.evaluate((el) => {
    const { left, top, bottom, width, height } = el.getBoundingClientRect()
    return { left, top, bottom, width, height }
  })
  assert.deepEqual(await marked(), ['agate'])
  const caption = await box(dialog.locator('app-caption'))
  const hit = await box(preview.locator('.screen + .hit'))
  const face = await box(preview.locator('.device'))
  assert.ok(hit.top >= caption.bottom && hit.top - caption.bottom < 16, JSON.stringify({ caption, hit }))
  for (const side of ['left', 'top', 'width', 'height'])
    assert.ok(Math.abs(hit[side] - face[side]) < 1, JSON.stringify({ hit, face }))
  // The search field explains itself in place, so nothing covers the list.
  assert.equal(await search.evaluate((el) => !!el.closest('[data-no-tips]')), true)
  await checkDirectoryFit(dialog, page)
  const [picture, stars] = [await box(preview.locator('.screen + .hit')), await box(dialog.locator('rating-rows'))]
  assert.ok(stars.height > 0 && stars.top >= picture.bottom, JSON.stringify({ picture, stars }))
  // Left and right go to the same height in the next column, and stop at the edges.
  const active = () => search.getAttribute('aria-activedescendant')
  const at = async () => box(dialog.locator('#' + await active()))
  await search.press('ArrowRight')
  assert.equal(await active(), 'app-designer')
  for (let i = 0; i < 4; i++) await search.press('ArrowDown')
  const start = await at()
  for (let column = 1; column < 4; column++) {
    const before = await at()
    await search.press('ArrowRight')
    const after = await at()
    assert.ok(after.left > before.left && Math.abs(after.top - before.top) < 30, JSON.stringify({ before, after }))
  }
  const last = await active()
  await search.press('ArrowRight')
  assert.equal(await active(), last)
  // Alt, Ctrl and Meta belong to the browser and the system.
  for (const held of ['altKey', 'ctrlKey', 'metaKey']) {
    const taken = await search.evaluate((el, held) => !el.dispatchEvent(new KeyboardEvent('keydown',
      { key: 'ArrowLeft', [held]: true, bubbles: true, cancelable: true, composed: true })), held)
    assert.equal(taken, false, held)
    assert.equal(await active(), last)
  }
  for (let column = 1; column < 4; column++) await search.press('ArrowLeft')
  assert.equal((await at()).left, start.left)
  // Typed text keeps its own cursor keys.
  await search.fill('agate')
  await search.press('ArrowLeft')
  assert.equal(await search.evaluate((el) => el.selectionStart), 4)
  await search.fill('')
  await checkSelectedColors(root, page)
  await checkCaptions(root, page)
  await page.setViewportSize({ width: 1420, height: 810 })
  // The picture opens its app. The empty space beside it does not.
  await dialog.locator('[data-app="speed"]').hover()
  await preview.locator('speed-controls').waitFor({ state: 'visible' })
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  const opened = () => root.evaluate((el) => {
    el.openedFromPicture = []
    const menu = el.renderRoot.querySelector('.utilities instrument-menu')
    menu.addEventListener('open-instrument', (event) => {
      event.stopImmediatePropagation()
      el.openedFromPicture.push(event.detail)
    }, { capture: true, once: true })
  })
  await opened()
  const small = await box(preview.locator('.screen + .hit'))
  await page.mouse.click(small.left + small.width / 2, small.bottom + 40)
  assert.equal(await dialog.isVisible(), true)
  await page.mouse.click(small.left + small.width / 2, small.top + small.height / 2)
  await dialog.waitFor({ state: 'hidden' })
  assert.deepEqual(await root.evaluate((el) => el.openedFromPicture), ['speed'])
  await trigger.click()
  await dialog.locator('[data-app="agate"]').hover()
  await preview.locator('rhythm-studio').waitFor({ state: 'visible' })
  console.log('Apps preview pane: marked row, caption, picture, columns and arrow keys passed')
}

async function checkAppFavorites(root, page) {
  const { host, dialog, search } = launcher(root)
  const star = (title) => dialog.getByRole('button', { name: 'Favorite ' + title, exact: true })
  const only = dialog.getByRole('button', { name: 'Favorites only' })
  const results = () => dialog.getByRole('option').evaluateAll((rows) => rows.map((el) => el.dataset.app))
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('waterfallsim.app-stars.v1')))
  const sceneBefore = await page.evaluate(() => localStorage.getItem('cascade.scene-stars.v1'))
  const caption = dialog.locator('app-caption')
  const initial = await root.evaluate((el) => [el.lab.tool, el.lab.settings, [...el.apps], el.lab.audio.enabled])
  const frame = await dialog.boundingBox()
  const favorites = (await results()).filter(id => id === 'agate' || id === 'skip')
  await caption.getByText('Agate', { exact: true }).waitFor()
  assert.equal(await caption.locator('button.tag').count(), 3)
  assert.match(await caption.locator('.lore').textContent(), /stones/)
  await caption.getByRole('button', { name: 'Filter by euclidean' }).click()
  assert.equal(await search.inputValue(), '#euclidean')
  assert.deepEqual(await results(), ['agate'])
  await star('Agate').click()
  assert.deepEqual(await saved(), ['agate'])
  await search.fill('skip')
  await search.press('Alt+s')
  assert.equal(await star('Skip').getAttribute('aria-pressed'), 'true')
  await search.fill('')
  await only.click()
  assert.deepEqual(await results(), favorites)
  await search.fill('#stone')
  assert.deepEqual(await results(), ['skip'])
  await search.fill('no app here')
  assert.equal((await results()).length, 0)
  assert.deepEqual(await dialog.boundingBox(), frame)
  // Moving into the caption while a newly filtered row settles should
  // neither cancel its first preview nor swap the tags under the pointer.
  await search.fill('#stone')
  const face = dialog.locator('.preview')
  await face.dispatchEvent('pointerenter', {pointerType: 'mouse'})
  await caption.getByText('Skip', {exact:true}).waitFor()
  await search.press('Escape')
  await dialog.evaluate(async el => {
    const row = el.querySelector('[data-app=agate]').closest('.entry')
    row.dispatchEvent(new PointerEvent('pointerenter', {pointerType:'mouse'}))
    el.querySelector('.preview').dispatchEvent(new PointerEvent('pointerenter', {pointerType:'mouse'}))
    await new Promise(resolve => setTimeout(resolve, 180))
  })
  await caption.getByText('Skip', {exact:true}).waitFor()
  assert.deepEqual(await results(), favorites)
  assert.deepEqual(await saved(), ['agate','skip'])

  // New component, same storage. No storage events or full page reload necessary.
  const restored = await host.evaluate(async (el) => {
    const fresh = document.createElement(el.localName)
    return [...fresh.stars]
  })
  assert.deepEqual(restored, ['agate','skip'])
  await star('Agate').click()
  await star('Skip').click()
  assert.deepEqual(await results(), [])
  assert.deepEqual(await saved(), [])
  assert.equal(await dialog.isVisible(), true)
  assert.equal(await page.evaluate(() => localStorage.getItem('cascade.scene-stars.v1')), sceneBefore)
  await only.click()
  assert.ok((await results()).length > 60)
  assert.deepEqual(await root.evaluate((el) => [el.lab.tool, el.lab.settings, [...el.apps], el.lab.audio.enabled]), initial)
  assert.equal(await search.evaluate(el => el.matches(':focus')), true)
  console.log('Apps favorites, persistence, keyboard, keywords, lore and stable empty state passed')
}

/** Names only, or a compact list that says what each app does. */
async function checkAppList(root, page) {
  const { host, dialog, search } = launcher(root)
  const view = (name) => dialog.getByRole('button', { name, exact: true })
  const about = dialog.locator('[role=option] .about')
  const rows = dialog.getByRole('option')
  const before = page.viewportSize()
  const count = await rows.count()
  const order = () => rows.evaluateAll((els) => els.map((el) => el.dataset.app))
  const ids = await order()
  assert.equal(await about.count(), 0, 'The grid is the default')
  await view('List with descriptions').click()
  assert.equal(await about.count(), count)
  // The description is already in aria-description. Keep the option name stable in both layouts.
  const sun = dialog.getByRole('option', { name: 'SunO)))', exact: true })
  assert.equal(await sun.count(), 1)
  assert.ok((await sun.getAttribute('aria-description')).includes(await sun.locator('.about').textContent()))
  assert.deepEqual(await order(), ids)
  assert.ok((await about.allTextContents()).every((text) => text.length > 12))
  for (const [width, height, tallest] of [[1600, 900, 32], [1100, 800, 68], [820, 700, 68], [420, 800, 72]]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    const boxes = await rows.evaluateAll((els) => els.map((el) => {
      const box = el.getBoundingClientRect()
      return [el.dataset.app, box.height, el.scrollWidth - el.clientWidth, el.querySelector('.about').clientWidth]
    }))
    assert.deepEqual(boxes.filter(([, high, over, text]) => high > tallest || over > 0 || text < 120), [], `${width} wide`)
    await page.screenshot({ path: `.cache/apps-list-${width}.png` })
  }
  await page.setViewportSize(before)
  await search.fill('euclidean')
  await search.press('ArrowDown')
  assert.match(await about.first().textContent(), /\w/)
  await search.fill('')
  const kept = await host.evaluate((el) => document.createElement(el.localName).view)
  assert.equal(kept, 'list', 'The choice is remembered')
  await view('Names only').click()
  assert.equal(await about.count(), 0)
  await search.focus()
  console.log('Apps list with descriptions passed')
}

/** A category lights its apps and dims the others in place. The orders, the
 * latest apps and the shortcuts belong to this browser. */
async function checkAppOrders(root, page) {
  const { host, dialog, search, trigger } = launcher(root)
  const rows = dialog.getByRole('option')
  const order = () => rows.evaluateAll((els) => els.map((el) => el.dataset.app))
  const lit = () => rows.evaluateAll((els) => els.filter((el) => !el.closest('[data-dim]')).map((el) => el.dataset.app))
  const places = () => rows.evaluateAll((els) => els.map((el) => { const { x, y } = el.getBoundingClientRect(); return [x, y] }))
  const key = (name) => dialog.locator('choice-keys').getByRole('button', { name, exact: true })
  const active = () => search.getAttribute('aria-activedescendant')
  const ids = await order()

  const before = await places()
  await key('Tools').click()
  const tools = await lit()
  assert.ok(tools.includes('orbit') && tools.includes('timeline') && !tools.includes('boulder'))
  assert.deepEqual(await order(), ids)
  assert.deepEqual(await places(), before, 'Nothing moves while a category is lit')
  assert.equal(await dialog.getByText(`${tools.length} apps`, { exact: true }).count(), 1)
  assert.equal(await search.evaluate((el) => el.matches(':focus')), true)
  await search.press('ArrowDown')
  assert.equal(await active(), 'app-' + tools[0])
  await search.press('ArrowUp')
  assert.equal(await active(), 'app-' + tools.at(-1))
  await search.press('Escape')
  assert.deepEqual(await lit(), ids, 'Escape lights everything again')

  await key('A–Z').click()
  const sorted = await order()
  assert.notDeepEqual(sorted, ids)
  assert.deepEqual([...sorted].sort(), [...ids].sort())
  assert.equal(await dialog.locator('.directory h3').count(), 0)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  assert.ok(await dialog.locator('.directory').evaluate((el) => el.scrollHeight <= el.clientHeight + 1))
  await page.setViewportSize({ width: 1420, height: 810 })

  await host.evaluate(async (el) => {
    const open = el.open
    el.open = new Set([...open, 'lens'])
    await el.updateComplete
    el.open = new Set([...open, 'boulder'])
    await el.updateComplete
    el.open = open
    await el.updateComplete
    el.widgetOpen = true
    await el.updateComplete
    el.widgetOpen = false
    await el.updateComplete
  })
  await key('Recent first').click()
  assert.deepEqual((await order()).slice(0, 3), ['widget', 'boulder', 'lens'])
  assert.equal(await host.evaluate((el) => document.createElement(el.localName).order), 'Recent first')
  await key('Groups').click()
  assert.deepEqual(await order(), ids)

  const shortcuts = dialog.locator('app-shortcuts')
  await shortcuts.getByRole('group', { name: 'Start here' }).waitFor()
  assert.equal(await shortcuts.locator('button[title]').count(), 8)
  assert.equal(await dialog.getByText('Your favorites').count(), 0)
  const star = dialog.getByRole('button', { name: 'Favorite Agate', exact: true })
  await star.click()
  const shortcut = shortcuts.getByRole('button', { name: 'Open Agate', exact: true })
  const caption = dialog.locator('app-caption')
  await search.fill('volcano')
  await caption.getByText('Caldera', { exact: true }).waitFor()
  await shortcut.hover()
  await caption.getByText('Agate', { exact: true }).waitFor()
  await search.fill('')
  await caption.getByText('Waterfall Designer', { exact: true }).waitFor()

  // Taking a star away never leaves the cursor on a dimmed app.
  const favorite = (name) => dialog.getByRole('button', { name: 'Favorite ' + name, exact: true })
  for (const name of ['Orbit', 'Skip', 'Boulder']) await favorite(name).click()
  await dialog.getByRole('button', { name: 'Favorites only' }).click()
  await key('Tools').click()
  await favorite('Skip').click()
  assert.equal(await active(), 'app-orbit')
  await favorite('Orbit').click()
  assert.equal(await active(), null)
  await dialog.getByRole('button', { name: 'Favorites only' }).click()
  await key('All').click()
  await favorite('Boulder').click()

  await shortcut.hover()
  await caption.getByText('Agate', { exact: true }).waitFor()
  await root.evaluate((el) => {
    el.openedFromShortcut = []
    el.renderRoot.querySelector('.utilities instrument-menu').addEventListener('open-instrument', (event) => {
      event.stopImmediatePropagation()
      el.openedFromShortcut.push(event.detail)
    }, { capture: true, once: true })
  })
  await shortcut.click()
  await dialog.waitFor({ state: 'hidden' })
  assert.deepEqual(await root.evaluate((el) => el.openedFromShortcut), ['agate'])
  await trigger.click()
  // A mouse has no way to swipe, so nothing hides beside a narrow menu.
  for (const width of [680, 600, 500]) {
    await page.setViewportSize({ width, height: 810 })
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    const [box, last] = await Promise.all([dialog.boundingBox(), key('Recent first').boundingBox()])
    assert.ok(last.x >= box.x && last.x + last.width <= box.x + box.width, JSON.stringify({ width, box, last }))
  }
  await page.setViewportSize({ width: 1420, height: 810 })
  await key('Recent first').click()
  assert.equal((await order())[0], 'agate', 'An app brought forward counts as recent')
  await key('Groups').click()
  await star.click()
  assert.equal(await shortcuts.locator('button[title]').count(), 8)
  console.log('Apps categories, orders, latest apps and independent shortcuts passed')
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
    const { trigger, host, dialog, search } = launcher(page.locator('toolbar-fixture'))
    const favorite = dialog.getByRole('button', { name: 'Favorite Campfire', exact: true })
    const saved = dialog.getByRole('button', { name: 'Favorites only' })
    const keyboardClosed = async () => {
      assert.equal(await search.evaluate(el => el.matches(':focus')), false)
      assert.equal(await dialog.locator('app-preview').count(), 0)
    }
    await trigger.tap()
    await dialog.waitFor()
    await keyboardClosed()
    await dialog.locator('.folders-key').tap()
    const tree = dialog.locator('app-folders')
    await tree.locator('[data-folder="Music"]').tap()
    await tree.locator('[data-folder="Rhythm"]').tap()
    await tree.locator('[data-bank="agate"]').tap()
    await tree.locator('[data-preset="Four floor"]').waitFor()
    const firstSlot = dialog.locator('app-shortcuts .slot').first()
    const box = await firstSlot.boundingBox()
    const client = await page.context().newCDPSession(page)
    try {
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + 24, y: box.y + 18 }] })
      await firstSlot.locator('.remove').waitFor({ timeout: 3000 })
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } finally { await client.detach() }
    await firstSlot.locator('.app[aria-pressed=true]').waitFor()
    await tree.locator('[data-leaf=agate]').tap()
    assert.equal(await dialog.locator('app-shortcuts .app').first().getAttribute('title'), 'Agate')
    await keyboardClosed()
    await tree.getByRole('button', { name: 'All apps' }).tap()
    await tree.waitFor({ state: 'hidden' })
    const gaps = await dialog.locator('.directory h3').evaluateAll((els) => els.slice(1).map((el) => {
      const rows = [...el.getRootNode().querySelectorAll('.entry')]
      const above = rows.filter((row) => row.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1)
      return Math.round(el.getBoundingClientRect().top - above.getBoundingClientRect().bottom)
    }))
    assert.deepEqual([...new Set(gaps)], [10], 'Every heading keeps the same gap')
    await favorite.tap()
    await keyboardClosed()
    assert.equal(await favorite.getAttribute('aria-pressed'), 'true')
    await saved.tap()
    await keyboardClosed()
    assert.equal(await dialog.getByRole('option').count(), 1)
    // Lit apps far down the list come up, and the keyboard stays away.
    await saved.tap()
    await dialog.locator('choice-keys').getByRole('button', { name: 'Music', exact: true }).tap()
    await keyboardClosed()
    const inSight = async () => {
      const [list, first, next] = await Promise.all([
        dialog.locator('.directory').boundingBox(),
        dialog.locator('[data-app="px24"]:not([data-dim])').boundingBox(),
        dialog.locator('[data-app="lfo"]:not([data-dim])').boundingBox(),
      ])
      assert.ok(first.y >= list.y && first.y < list.y + 60, JSON.stringify({ list, first }))
      assert.ok(next.y >= first.y + first.height && next.y + next.height <= list.y + list.height,
        JSON.stringify({ list, first, next }))
    }
    await inSight()
    await saved.tap()
    await saved.tap()
    await host.evaluate((el) => el.updateComplete)
    await inSight()
    await dialog.locator('choice-keys').getByRole('button', { name: 'All', exact: true }).tap()
    // On a tablet the sorted list reads down each column in turn.
    await page.setViewportSize({ width: 1024, height: 768 })
    await dialog.locator('choice-keys').getByRole('button', { name: 'A–Z', exact: true }).tap()
    const spots = await dialog.getByRole('option').evaluateAll((els) => els.map((el) => { const { x, y } = el.getBoundingClientRect(); return [Math.round(x), y] }))
    assert.equal(new Set(spots.map(([x]) => x)).size, 3)
    assert.ok(spots.every(([x, y], i) => !i || x > spots[i - 1][0] || (x === spots[i - 1][0] && y > spots[i - 1][1])))
    await dialog.locator('choice-keys').getByRole('button', { name: 'Groups', exact: true }).tap()
    await page.setViewportSize({ width: 390, height: 844 })
    await saved.tap()
    for (const [width, height] of [[320, 680], [844, 390], [390, 844]]) {
      await page.setViewportSize({ width, height })
      await dialog.evaluate(async () => {
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
      })
      const box = await dialog.boundingBox()
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height,
        JSON.stringify({ width, height, box }))
      const hit = await favorite.boundingBox()
      assert.ok(hit.width >= 40 && hit.height >= 40, JSON.stringify(hit))
      await keyboardClosed()
    }
    await search.tap()
    assert.ok(await search.evaluate(el => el.matches(':focus')))
    await search.fill('#light')
    await favorite.tap()
    await keyboardClosed()
    assert.equal(await dialog.getByRole('option').count(), 0)
    await dialog.press('Escape')
    await dialog.press('Escape')
    await dialog.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await trigger.press('ArrowDown')
    await search.waitFor()
    assert.ok(await search.evaluate(el => el.matches(':focus')))
    assert.equal(await host.evaluate(el => el.stars.size), 0)
    console.log('Touch Apps · no forced keyboard, favorites, both orientations, tap to search and keyboard launch passed')
  } finally {
    await page.close()
  }
}

/** Browsing is passive, even for a preset that will change the running scene. */
export async function checkAppFolders(root) {
  const { host, trigger, dialog } = launcher(root)
  const tree = dialog.locator('app-folders')
  const state = () => root.evaluate(el => JSON.stringify(el.lab.settings))
  const before = await state()
  await trigger.click()
  const quick = dialog.locator('app-shortcuts')
  assert.equal(await quick.locator('.edit').count(), 0)
  const slots = quick.locator('.slot')
  const first = slots.first()
  const remove = first.locator('.remove')
  assert.equal(await remove.isVisible(), false)
  await first.hover()
  await remove.click()
  await first.locator('.empty').waitFor()
  await trigger.click()
  await trigger.click()
  await first.locator('.empty').waitFor()
  assert.equal(await state(), before)
  // Any app proves the swap. Colors, the fifth, has a light preview. The second,
  // Boulder, draws its rocks in WebGL. Without a graphics card, on a busy
  // computer, that holds up the page for 4 to 7 seconds, and a step here may
  // take 4.
  const light = 4
  await slots.nth(light).locator('.app').dragTo(first)
  await slots.nth(light).locator('.empty').waitFor()
  await first.locator('.app').dragTo(slots.nth(light))
  await first.locator('.empty').waitFor()
  assert.equal(await dialog.locator('.preset-key, app-shortcuts select').count(), 0)
  await dialog.locator('[data-app="designer"]').dragTo(first)
  await dialog.locator('[data-app="agate"]').dragTo(first)
  assert.equal(await quick.locator('.app').nth(5).getAttribute('title'), 'Waterfall Designer')
  await quick.locator('.app').nth(light).press('F2')
  await dialog.locator('[data-app="wf33"]').click()
  assert.equal(await quick.locator('.app').nth(light).getAttribute('title'), 'WF-33')
  assert.equal(await quick.locator('button[title]').first().getAttribute('title'), 'Agate')
  const tip = await dialog.locator('.tip').textContent()
  assert.match(tip, /^Psst! ./)
  const music = tree.locator('[data-folder="Music"]')
  await music.hover()
  await dialog.locator('.summary strong').getByText(/Music/).waitFor()
  assert.equal(await dialog.locator('.preview app-preview, .preview rating-rows').count(), 0)
  assert.equal(await dialog.locator('[data-peek]').count(), 0)
  assert.equal(await music.getAttribute('aria-expanded'), 'false')
  await music.click()
  await dialog.getByRole('button', { name: 'Show presets for Agate', exact: true }).click()
  await tree.locator('[data-preset="Four floor"]').waitFor()
  await tree.locator('[data-bank="agate"]').click()
  const agate = tree.locator('[data-leaf="agate"]')
  await agate.hover()
  await dialog.locator('app-caption').getByText('Agate', { exact: true }).waitFor()
  await tree.locator('[data-bank="agate"]').waitFor()
  assert.equal(await dialog.locator('.preview rating-rows').evaluate(el => el.of), 'agate')
  await agate.press('ArrowRight')
  const preset = tree.locator('[data-preset="Four floor"]')
  await preset.hover()
  await dialog.locator('.summary strong').getByText(/Four floor/).waitFor()
  const preview = dialog.locator('app-preview instrument-view')
  // Agate owns its rings. Only a full arrangement can replace the shared clock.
  const tempo = JSON.parse(before).audioTempo
  const pattern = el => [el.base.audioTempo, el.base.audioEuclid]
  assert.deepEqual(await preview.evaluate(pattern), [tempo, 68])
  assert.equal(await state(), before)
  assert.equal(await dialog.locator('.tip').textContent(), tip)
  await agate.click()
  await dialog.waitFor({ state: 'hidden' })
  await root.locator('studio-window#agate rhythm-studio').waitFor()
  assert.equal(await state(), before)
  await trigger.click()
  assert.notEqual(await dialog.locator('.tip').textContent(), tip)
  assert.equal(await quick.locator('button[title]').first().getAttribute('title'), 'Agate')
  await music.click()
  await tree.locator('[data-folder="Rhythm"]').click()
  await tree.locator('[data-bank="agate"]').click()
  await preset.click()
  await dialog.waitFor({ state: 'hidden' })
  assert.deepEqual(await root.evaluate(el => [el.lab.settings.audioTempo, el.lab.settings.audioEuclid]), [tempo, 68])
  assert.equal(await host.evaluate(el => el.expanded), false)
  console.log('App folders, shortcuts, passive previews and preset recall passed')
}

export async function checkPresetManager(root, page) {
  const { trigger, dialog } = launcher(root)
  const manager = root.locator('app-preset-manager')
  const click = name => manager.getByRole('button', { name, exact: true }).click()
  const tree = dialog.locator('app-folders')
  const expandAgate = async () => {
    await trigger.click()
    for (const selector of ['[data-folder="Music"]', '[data-folder="Rhythm"]', '[data-bank="agate"]']) {
      const button = tree.locator(selector)
      if (await button.getAttribute('aria-expanded') === 'false') await button.click()
    }
  }
  const open = async () => {
    await expandAgate()
    await tree.getByRole('button', { name: 'Manage presets', exact: true }).click()
    await manager.getByRole('dialog').waitFor()
  }
  const tempo = () => root.evaluate(el => el.lab.settings.audioTempo)
  const rings = () => root.evaluate(el => el.lab.settings.audioEuclid)
  await trigger.click()
  await dialog.locator('app-shortcuts [title="Agate"]').click()
  const agate = root.locator('studio-window#agate')
  await agate.locator('preset-picker select').waitFor()
  const header = agate.locator('section.glass > header').first()
  assert.deepEqual(await header.locator('button').evaluateAll(buttons => buttons.map(b => b.ariaLabel)), ['Chain', 'Open in Mixer', 'Used routes only · Agate', 'Fold Agate', 'Close Agate'])
  await open()
  assert.equal(await manager.getByLabel('Preset app').inputValue(), 'agate')
  const original = await tempo()
  await manager.getByLabel('Preset name', { exact: true }).fill('My rings')
  await click('Save')
  const saved = root.locator('studio-window#agate preset-picker optgroup[label="My presets"] option')
  await saved.waitFor({ state: 'attached' })
  assert.equal(await saved.textContent(), 'My rings')
  await click('Rename My rings')
  await manager.getByLabel('New preset name').fill('Rain')
  await click('Rename')
  assert.equal(await saved.textContent(), 'Rain')
  await manager.getByLabel('Filter presets').fill('four')
  await click('Four floor')
  await manager.waitFor({ state: 'detached' })
  assert.equal(await tempo(), original)
  assert.equal(await rings(), 68)
  // Give the saved pattern a distinct setting. An exact copy matches
  // the factory preset too and cannot prove which bank supplied the edit.
  await agate.getByRole('slider', { name: 'Mix level', exact: true }).press('ArrowLeft')
  assert.equal(await rings(), 67)
  await open()
  await click('Update Rain')
  await click('Update')
  await page.screenshot({ path: '.cache/preset-manager.png' })
  const size = page.viewportSize()
  await page.setViewportSize({ width: 390, height: 844 })
  const bounds = await manager.locator('dialog').boundingBox()
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390 && bounds.y >= 0 && bounds.y + bounds.height <= 844)
  await page.screenshot({ path: '.cache/preset-manager-phone.png' })
  await page.setViewportSize(size)
  await click('Dust trail')
  await manager.waitFor({ state: 'detached' })
  assert.equal(await rings(), 63)
  assert.equal(await tempo(), original)
  await expandAgate()
  await tree.locator('[data-preset="Rain"][data-saved]').click()
  assert.equal(await rings(), 67)
  assert.equal(await tempo(), original)
  const choice = root.locator('studio-window#agate preset-picker select')
  assert.equal(await choice.inputValue(), 'Rain')
  await choice.selectOption('Dust trail')
  assert.equal(await rings(), 63)
  await choice.selectOption('Four floor')
  assert.equal(await rings(), 68)
  await choice.selectOption('Rain')
  assert.equal(await rings(), 67)
  assert.equal(await choice.inputValue(), 'Rain')
  await open()
  await click('Delete Rain')
  await click('Cancel')
  await click('Delete Rain')
  await click('Delete')
  assert.equal(await manager.getByRole('button', { name: 'Rain', exact: true }).count(), 0)
  assert.equal(await saved.count(), 0)
  assert.equal(await rings(), 67)
  const apps = manager.getByLabel('Preset app')
  for (const id of ['history', 'widget', 'timeline']) assert.equal(await apps.locator(`option[value="${id}"]`).count(), 0)
  await click('Close presets')
  assert.equal(await tempo(), original)
  console.log('Preset manager save, rename, recall, update, tree and delete passed')
}


export async function checkCustomFolders(root, page) {
  const { trigger, dialog } = launcher(root)
  const tree = dialog.locator('app-folders')
  const named = name => tree.locator(`[data-folder="${name}"]`)
  const editor = tree.locator('app-folder-editor')
  const agate = root.locator('studio-window#agate rhythm-studio')
  const state = () => root.evaluate(el => JSON.stringify(el.lab.settings))
  const before = await state()
  await trigger.click()
  assert.deepEqual(await tree.locator('.personal > .folder span').allTextContents(), ['Newbies', 'Electronigentsia', 'Glitchnerds', 'Waterfallheadz'])
  for (const [folder, preset] of [['Electronigentsia', 'Lunar dub'], ['Glitchnerds', 'Packet rain'], ['Waterfallheadz', 'Niagara']]) {
    await named(folder).click()
    await tree.locator(`.pin[data-preset="${preset}"]`).waitFor()
    await dialog.locator(`.pins [data-preset="${preset}"]`).waitFor()
    await named(folder).click()
  }
  await named('Newbies').click()
  await tree.locator('[data-leaf=drop]').dragTo(dialog.locator('app-shortcuts .app').first())
  assert.equal(await dialog.locator('app-shortcuts .app').first().getAttribute('title'), await tree.locator('[data-leaf=drop]').getAttribute('title'))
  await tree.locator('.new').click()
  await editor.getByLabel('Folder name').fill('Late night')
  await editor.getByLabel('Find apps and presets').fill('Agate')
  await editor.getByRole('button', { name: 'Agate', exact: true }).click()
  // Refreshing the Apps list must keep both the typed name and the selection.
  await tree.evaluate(async folders => {
    folders.requestUpdate()
    await folders.updateComplete
  })
  assert.equal(await editor.getByLabel('Folder name').inputValue(), 'Late night')
  assert.equal(await editor.getByRole('button', { name: 'Agate', exact: true }).getAttribute('aria-pressed'), 'true')
  await editor.getByRole('button', { name: 'Agate presets' }).click()
  await editor.getByRole('button', { name: 'Four floor' }).click()
  await tree.evaluate(el => { el.requestUpdate(); return el.updateComplete })
  assert.equal(await editor.getByLabel('Folder name').inputValue(), 'Late night')
  await editor.getByRole('button', { name: 'Save · 2' }).click()
  await named('Late night').waitFor()
  await dialog.locator('[data-app=agate]').dragTo(named('Newbies'))
  await tree.locator('[data-folder=Newbies] ~ ul [data-leaf=agate]').waitFor()
  await trigger.click()
  await trigger.click()
  await named('Late night').click()
  const pin = tree.locator('.pin[data-preset="Four floor"]')
  await pin.hover()
  await dialog.locator('.summary strong').getByText(/Four floor/).waitFor()
  await page.screenshot({ path: '.cache/custom-folder.png' })
  assert.equal(await state(), before)
  assert.equal(await agate.count(), 0)
  await pin.dragTo(named('Newbies'))
  await tree.locator('[data-folder=Newbies] ~ ul .pin[data-preset="Four floor"]').click()
  await agate.waitFor()
  assert.deepEqual(await root.evaluate(el => [el.lab.settings.audioTempo, el.lab.settings.audioEuclid]),
    [JSON.parse(before).audioTempo, 68])
  assert.equal(await agate.locator('preset-picker select').inputValue(), 'Four floor')
  await trigger.click()
  await tree.getByRole('button', { name: 'Edit Late night' }).click()
  await editor.getByLabel('Folder name').fill('Morning')
  await tree.evaluate(el => { el.requestUpdate(); return el.updateComplete })
  assert.equal(await editor.getByLabel('Folder name').inputValue(), 'Morning')
  await editor.getByRole('button', { name: 'Save · 2' }).click()
  await tree.getByRole('button', { name: 'Edit Morning' }).click()
  await editor.getByRole('button', { name: 'Delete folder' }).click()
  await editor.getByRole('button', { name: 'Confirm delete folder' }).click()
  assert.equal(await named('Morning').count(), 0)
  assert.equal(await agate.locator('preset-picker select').inputValue(), 'Four floor')
  // Another tab changed the shortcuts after we opened Apps.
  const slots = dialog.locator('app-shortcuts .slot')
  const saved = JSON.stringify(['agate', null, null, null, null, null, null, null])
  await page.evaluate(raw => localStorage.setItem('waterfallsim.app-start.v1', raw), saved)
  await slots.first().hover()
  await slots.first().locator('.remove').click()
  assert.equal(await page.evaluate(() => localStorage.getItem('waterfallsim.app-start.v1')), saved)
  await trigger.click()
  await trigger.click()
  assert.equal(await slots.first().locator('.app').getAttribute('title'), 'Agate')
  await trigger.click()

  // Damaged files must not look like a newly installed list of examples.
  await page.evaluate(() => {
    localStorage.setItem('waterfallsim.app-folders.v2', '{')
    localStorage.setItem('waterfallsim.app-start.v1', '{')
  })
  await trigger.click()
  await tree.getByText('Could not read your folders.').waitFor()
  await dialog.getByText('Could not read shortcuts.').waitFor()
  assert.equal(await tree.locator('.personal').count(), 0)
  assert.equal(await slots.count(), 0)
  assert.equal(await page.evaluate(() => localStorage.getItem('waterfallsim.app-start.v1')), '{')
  console.log('Custom folders, drag and drop, storage and direct launch into a preset passed')
}
