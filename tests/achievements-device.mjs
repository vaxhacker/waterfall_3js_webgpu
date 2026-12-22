import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../build/styles.mjs'

/** The achievements browser and the notices, without the app around them.
 * Run this file alone, or as part of tests/interface.mjs. */
async function bundle() {
  const { outputFiles } = await build({
    plugins: [litStyles],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './src/ui/achievements-browser'
        import './src/ui/achievement-notice'
        import './src/ui/toast-stack'
        import { html } from 'lit'
        import { achievements } from './src/achievements/catalog'
        import { achievementProgress } from './src/achievements/progress'
        Object.assign(window, { html, achievements, progress: achievementProgress() })
      `,
    },
    loader: { '.webp': 'dataurl', '.svg': 'text' },
    bundle: true, write: false, target: 'es2022',
  })
  return outputFiles[0].text
}

async function browsing(page) {
  await page.evaluate(() => {
    document.body.innerHTML = '<div style="width:900px;height:720px"><achievements-browser></achievements-browser></div>'
  })
  const view = page.locator('achievements-browser')
  const list = view.getByRole('listbox', { name: 'Achievements' })
  const rows = list.getByRole('option')
  const ids = () => rows.evaluateAll((all) => all.map((el) => el.dataset.id))
  const row = (id) => view.locator(`record-list li[data-id="${id}"]`)
  const card = view.locator('achievement-card')
  const read = async (id) => {
    await row(id).click()
    await view.locator(`achievement-card[data-id="${id}"]`).waitFor()
  }
  const search = view.getByRole('searchbox', { name: 'Search achievements' })
  const total = await page.evaluate(() => window.achievements.length)
  const items = (list) => page.evaluate((some) => window.achievements.filter(({ id }) => some.includes(id)), list)
  assert.equal(await rows.count(), total)

  // Lore is the reward. A secret says nothing until then.
  const [{ lore }] = await items(['first-skip'])
  await read('first-skip')
  assert.equal(await card.getByText(lore).count(), 0)
  await read('dry')
  assert.equal(await card.getByRole('heading').textContent(), 'Secret')
  assert.equal(await card.locator('tag-chips, .edit').count(), 0)
  await page.evaluate(() => { window.progress.did('skip'); window.progress.did('dry') })
  await card.getByRole('heading', { name: 'Who Turned That Off?' }).waitFor()
  await read('first-skip')
  await card.getByText(lore).waitFor()
  await view.getByText(`2 of ${total} unlocked`).waitFor()

  // The arrow keys read on, and the row in use is always in view.
  await list.focus()
  await page.keyboard.press('End')
  const chosen = view.locator('record-list li[aria-selected=true]')
  assert.equal(await chosen.getAttribute('data-id'), (await ids()).at(-1))
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowUp')
  assert.equal(await chosen.getAttribute('data-id'), (await ids()).at(-2))
  assert.equal(await card.getAttribute('data-id'), (await ids()).at(-2))
  assert.ok(await chosen.evaluate((el) => {
    const { top, bottom } = el.getBoundingClientRect()
    const pane = el.getRootNode().host.getBoundingClientRect()
    return top >= pane.top - 1 && bottom <= pane.bottom + 1
  }))

  await search.fill('flat rock')
  assert.deepEqual(await ids(), ['first-skip'])
  assert.equal(await card.getAttribute('data-id'), 'first-skip')
  await search.fill('zzz')
  await view.getByText('No achievements found.').waitFor()
  await search.press('Escape')
  assert.equal(await rows.count(), total)

  // A chip filters by its tag.
  await read('skips-10')
  await card.getByRole('button', { name: 'Show achievements tagged skill' }).click()
  assert.ok((await items(await ids())).every(({ tags }) => tags.includes('skill')))
  assert.equal(await list.evaluate((el) => el.getRootNode().activeElement === el), true, 'focus stays in the window')
  const clear = view.getByRole('button', { name: 'Clear filters' })
  const place = () => list.evaluate((el) => JSON.stringify(el.getRootNode().host.parentElement.getBoundingClientRect()))
  const before = await place()
  await clear.click()
  await view.getByRole('button', { name: /^lamps, / }).click()
  assert.equal(await place(), before, 'filters never move the list')
  assert.ok((await items(await ids())).every(({ tags }) => tags.includes('lamps')))
  await clear.click()
  assert.equal(await clear.isDisabled(), true)

  // A category shows how far along it is, and filters.
  const stones = view.getByRole('tab', { name: /^Stones, 1 of / })
  await stones.click()
  assert.equal(await stones.getAttribute('aria-selected'), 'true')
  assert.ok((await items(await ids())).every(({ category }) => category === 'Stones'))
  await stones.press('Home')
  assert.equal(await rows.count(), total)

  // A person's own tag: add and filter.
  await read('skips-10')
  await card.getByRole('button', { name: /^Edit your tags/ }).click()
  await page.keyboard.type('Someday')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  assert.equal(await view.locator('tag-editor').count(), 0)
  await view.getByRole('group', { name: 'Your tags' }).getByRole('button', { name: /^Someday/ }).click()
  assert.deepEqual(await ids(), ['skips-10'])
  await clear.click()

  await view.getByLabel('Sort achievements').selectOption('newest')
  assert.deepEqual((await ids()).slice(0, 2).sort(), ['dry', 'first-skip'])
  await view.getByLabel('Sort achievements').selectOption('closest')
  assert.ok(!(await items((await ids()).slice(0, 1)))[0].secret)

  // Starting over takes two presses, and leaving the button cancels.
  const over = view.locator('footer button')
  await over.click()
  await search.focus()
  assert.equal(await over.textContent(), 'Start over')
  await over.click()
  await over.click()
  await view.getByText(`0 of ${total} unlocked`).waitFor()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage['cascade.achievement-tags.v1'])['skips-10'][0]), 'Someday')

  for (const width of [900, 480, 300]) {
    await view.evaluate((el, size) => { el.parentElement.style.width = `${size}px` }, width)
    assert.equal(await view.evaluate((el) => el.scrollWidth > el.clientWidth + 1), false, `overflows at ${width}`)
    if (process.env.PICTURES) await page.screenshot({ path: `${process.env.PICTURES}/achievements-${width}.png` })
  }
}

async function notices(page) {
  await page.evaluate(() => {
    document.body.innerHTML = '<toast-stack style="position:fixed;left:20px;top:20px;width:360px;--toast-time:60s"></toast-stack>'
    window.opened = []
    const stack = document.querySelector('toast-stack')
    stack.addEventListener('open-toast', ({ detail }) => window.opened.push(detail))
    for (const item of window.achievements.slice(0, 5))
      stack.show({ id: item.id, content: window.html`<achievement-notice .item=${item}></achievement-notice>` })
  })
  const stack = page.locator('toast-stack')
  const each = stack.locator('section')
  await each.first().waitFor()
  assert.equal(await each.count(), 3, 'the others wait')
  const first = await page.evaluate(() => window.achievements[0].id)
  await each.first().getByRole('button', { name: 'Dismiss' }).click()
  await each.first().locator('.open').click()
  assert.equal(await each.count(), 3)
  assert.deepEqual(await page.evaluate(() => window.opened), [await page.evaluate(() => window.achievements[1].id)])
  assert.notEqual(first, undefined)

  // Held notices come back with all of their time.
  await stack.evaluate((el) => { el.held = true })
  await each.first().waitFor({ state: 'detached' })
  await stack.evaluate((el) => { el.held = false })
  assert.equal(await each.count(), 3)

  // Resting on one keeps them all. Moving away lets them go.
  await each.first().hover()
  await stack.evaluate((el) => el.style.setProperty('--toast-time', '0.3s'))
  await page.waitForTimeout(900)
  assert.equal(await each.count(), 3)
  await page.mouse.move(700, 500)
  await each.first().waitFor({ state: 'detached' })
}

export async function checkAchievements(browser) {
  const code = await bundle()
  const errors = []
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const context = await browser.newContext({ viewport: { width: 1000, height: 800 }, reducedMotion })
    const page = await context.newPage()
    page.on('pageerror', (error) => errors.push(error.message))
    // A real origin, so that the page has storage.
    await page.route('http://achievements.test/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body>' }))
    await page.goto('http://achievements.test/')
    await page.addScriptTag({ content: code })
    if (reducedMotion === 'no-preference') await browsing(page)
    await notices(page)
    await context.close()
  }
  assert.deepEqual(errors, [])
  console.log('Achievements: search, tags, secrets, start over, three widths and notices with and without motion passed')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await checkAchievements(browser)
  } finally {
    await browser.close()
  }
}
