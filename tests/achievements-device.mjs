import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../build/styles.mjs'

/** The achievements browser without the app around them.
 * Run this file alone, or as part of tests/interface.mjs. */
async function bundle() {
  const { outputFiles } = await build({
    plugins: [litStyles],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './src/ui/achievements-browser'
        import { achievements } from './src/achievements/catalog'
        import { achievementProgress } from './src/achievements/progress'
        Object.assign(window, { achievements, progress: achievementProgress() })
      `,
    },
    loader: { '.webp': 'dataurl', '.svg': 'text' },
    bundle: true, write: false, target: 'es2022',
  })
  return outputFiles[0].text
}

async function browsing(page) {
  await page.evaluate(() => {
    document.body.innerHTML = '<div style="width:900px;height:736px"><achievements-browser></achievements-browser></div>'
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

  // Down goes from the search to the list, and nothing moves on the way.
  await search.press('ArrowDown')
  await page.keyboard.press('Home')
  assert.equal(await chosen.getAttribute('data-id'), (await ids())[0])
  assert.equal(await view.locator('tag-chips, tag-editor, filter-list').count(), 0, 'nothing to tag')

  // Goals with steps say how far along they are, and the header adds up litres.
  await read('stones-25')
  const steps = card.getByRole('progressbar')
  assert.equal(await steps.getAttribute('aria-valuetext'), '0 of 25')
  assert.ok(Number(await view.getByRole('progressbar', { name: 'Water collected' }).getAttribute('aria-valuenow')) > 0)

  // A category shows how far along it is, and filters.
  const stones = view.getByRole('tab', { name: /^Stones, 1 of / })
  await stones.click()
  assert.equal(await stones.getAttribute('aria-selected'), 'true')
  assert.ok((await items(await ids())).every(({ category }) => category === 'Stones'))
  await stones.press('Home')
  assert.equal(await rows.count(), total)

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

  for (const width of [900, 480, 300]) {
    await view.evaluate((el, size) => { el.parentElement.style.width = `${size}px` }, width)
    assert.equal(await view.evaluate((el) => el.scrollWidth > el.clientWidth + 1), false, `overflows at ${width}`)
    if (width === 900) {
      // Unlocked ones have the most to show. The scene must still fit.
      await page.evaluate(() => { for (const one of window.achievements) window.progress.write((saved) => (saved.unlocked[one.id] = 1)) })
      const cut = await view.evaluate(async (el) => {
        const list = el.renderRoot.querySelector('record-list'), reader = el.renderRoot.querySelector('.reader'), cut = []
        for (const { id } of window.achievements) {
          list.dispatchEvent(new CustomEvent('select-record', { detail: id }))
          await el.updateComplete
          await el.renderRoot.querySelector('achievement-card').updateComplete
          if (reader.scrollHeight > reader.clientHeight + 1) cut.push([id, reader.scrollHeight - reader.clientHeight])
        }
        return cut
      })
      assert.deepEqual(cut, [], 'cut off at the usual window size')
    }
    if (process.env.PICTURES) await page.screenshot({ path: `${process.env.PICTURES}/achievements-${width}.png` })
  }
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
    await browsing(page)
    await context.close()
  }
  assert.deepEqual(errors, [])
  console.log('Achievements: search, tabs, secrets, start over, three widths, with and without motion passed')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await checkAchievements(browser)
  } finally {
    await browser.close()
  }
}
