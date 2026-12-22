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
        import { lines } from './src/achievements/foreman'
        import { achievementProgress } from './src/achievements/progress'
        import { poses } from './src/ui/foreman-art'
        Object.assign(window, { achievements, lines, poses, progress: achievementProgress() })
      `,
    },
    loader: { '.webp': 'dataurl', '.svg': 'text' },
    bundle: true, write: false, target: 'es2022',
  })
  return outputFiles[0].text
}

/** Opens every achievement. Gives the places the foreman and the beaker were
 * in, and the achievements where something did not fit: the page scrolled, the
 * note scrolled, the note reached what he says, or the count was too small to
 * read or too wide for the glass. */
const everyPage = (view) => view.evaluate(async (el) => {
  const list = el.renderRoot.querySelector('record-list'), reader = el.renderRoot.querySelector('.reader')
  const scrolls = (node) => node.scrollHeight > node.clientHeight + 1
  const places = new Set(), cut = [], noteCut = [], touching = [], miscounted = []
  for (const { id } of window.achievements) {
    list.dispatchEvent(new CustomEvent('select-record', { detail: id }))
    await el.updateComplete
    const card = el.renderRoot.querySelector('achievement-card')
    await card.updateComplete
    const part = (name) => card.renderRoot.querySelector(name)
    await part('brush-lettering').updateComplete
    const { x, y } = card.getBoundingClientRect()
    places.add(JSON.stringify(['clip-art-foreman', 'water-beaker'].map((name) => {
      const box = part(name).getBoundingClientRect()
      return [box.x - x, box.y - y, box.width, box.height].map((n) => Math.round(n * 10) / 10)
    })))
    if (scrolls(reader)) cut.push(id)
    if (scrolls(part('desk-note').renderRoot.querySelector('.page'))) noteCut.push(id)
    if (part('desk-note').getBoundingClientRect().bottom > part('brush-lettering').renderRoot.querySelector('.ink').getBoundingClientRect().top)
      touching.push(id)
    const count = part('strong'), glass = part('water-beaker').getBoundingClientRect(), label = count?.getBoundingClientRect()
    if (count && (parseFloat(getComputedStyle(count).fontSize) * count.currentCSSZoom < 11.9 || label.left < glass.left || label.right > glass.right))
      miscounted.push(id)
  }
  return { places: [...places], cut, noteCut, touching, miscounted }
})

/** The foreman: what he says, what he stands beside, and that he stands still. */
async function foreman(page, view, still) {
  const card = view.locator('achievement-card'), man = card.locator('clip-art-foreman')
  const talk = card.getByRole('button', { name: /says the foreman$/ })
  const line = async () => /“(.+)”/.exec(await talk.getAttribute('aria-label'))[1]
  const open = (id) => view.locator(`record-list li[data-id="${id}"]`).click()
  const lines = await page.evaluate(() => window.lines)

  // Asking again gets another line, by mouse or by keyboard. He does not move.
  await open('first-splash')
  const first = await line(), place = await man.boundingBox()
  assert.equal(first, lines.ready[0])
  assert.equal(await card.locator('brush-lettering span').textContent(), first, 'the lettering is text as well')
  await talk.click()
  assert.equal(await line(), lines.ready[1])
  await talk.press('Enter')
  assert.equal(await line(), lines.ready[2])
  assert.deepEqual(await man.boundingBox(), place)
  await open('first-skip')
  await open('first-splash')
  assert.equal(await line(), first, 'he starts over with another achievement')

  // A locked secret looks the same with anything done for it.
  await open('dry')
  assert.ok(lines.secret.includes(await line()))
  assert.equal(await man.evaluate((el) => el.pose), 'guarding')
  assert.equal(await card.getByRole('progressbar').getAttribute('aria-valuetext'), 'Secret')

  // Only the smoke moves, and not when less motion is wanted.
  assert.deepEqual(await man.evaluate((el) => el.renderRoot.getAnimations().map(({ effect }) => effect.target.getAttribute('class'))), still ? [] : ['smoke'])
  // A pose changes his free arm and his face. The rest of him is where it was.
  const fixed = await man.evaluate(async (el) => {
    const seen = new Set()
    for (const pose of window.poses) {
      el.pose = pose
      await el.updateComplete
      seen.add(JSON.stringify([...el.renderRoot.querySelectorAll('.shoe, .button, .wood, .badge')].map((part) => part.getBoundingClientRect())))
    }
    el.pose = 'guarding'
    return seen.size
  })
  assert.equal(fixed, 1, 'a pose moves him')

  // The tip of his pointer is on the top mark of the beaker.
  const tip = await man.evaluate((el) => {
    const { left, top } = el.renderRoot.querySelector('.wood').getBoundingClientRect()
    const beaker = el.getRootNode().querySelector('water-beaker').getBoundingClientRect()
    return [left - beaker.right, top - beaker.top]
  })
  assert.ok(tip[0] > -14 && tip[0] < -2 && Math.abs(tip[1] - 11.5) < 2, `the pointer misses the mark at ${tip}`)

  await page.evaluate(() => window.progress.did('skip'))
  await open('first-skip')
  // The task and the lore can be read on the note.
  const contrast = await card.evaluate((el) => {
    const light = (color) => color.match(/[\d.]+/g).slice(0, 3).map((c) => c / 255)
      .map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0)
    const note = el.renderRoot.querySelector('desk-note').renderRoot
    const paper = light(getComputedStyle(note.querySelector('.sheet')).backgroundColor)
    const strip = light(getComputedStyle(note.querySelector('.strip span')).backgroundColor)
    const on = (back, node) => (back + 0.05) / (light(getComputedStyle(node).color) + 0.05)
    return [on(paper, el.renderRoot.querySelector('p')), on(paper, el.renderRoot.querySelector('blockquote')), on(strip, note.querySelector('.strip span'))]
  })
  for (const ratio of contrast) assert.ok(ratio >= 4.5, `contrast on the note ${contrast}`)
  await page.evaluate(() => window.progress.startOver())
}

async function browsing(page, still) {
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

  // Goals with steps say how far along they are.
  await read('stones-25')
  const steps = card.getByRole('progressbar')
  assert.equal(await steps.getAttribute('aria-valuetext'), '0 of 25')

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

  await foreman(page, view, still)

  // The usual window, one on a small laptop, a very low one, and narrow ones
  // where the page scrolls.
  for (const [width, height] of [[900, 736], [900, 615], [900, 540], [480, 736], [390, 736], [300, 736]]) {
    const size = `${width} by ${height}`
    await view.evaluate((el, [w, h]) => Object.assign(el.parentElement.style, { width: `${w}px`, height: `${h}px` }), [width, height])
    assert.equal(await view.evaluate((el) => el.scrollWidth > el.clientWidth + 1), false, `overflows at ${size}`)
    const locked = await everyPage(view)
    // Unlocked ones have the most to show.
    await page.evaluate(() => { for (const one of window.achievements) window.progress.write((saved) => (saved.unlocked[one.id] = 1)) })
    const unlocked = await everyPage(view), all = (key) => [...locked[key], ...unlocked[key]]
    assert.equal(new Set(all('places')).size, 1, `the foreman or the beaker moves at ${size}`)
    assert.deepEqual(all('touching'), [], `the note reaches his words at ${size}`)
    assert.deepEqual(all('miscounted'), [], `the count does not fit at ${size}`)
    if (width === 900) assert.deepEqual(all('cut'), [], `the page scrolls at ${size}`)
    if (height === 736) assert.deepEqual(all('noteCut'), [], `the note scrolls at ${size}`)
    // On a small laptop the longest lore may, but nothing that is still to do.
    if (height === 615) assert.deepEqual([locked.noteCut, unlocked.noteCut.length < 12], [[], true], `too little fits on the note at ${size}`)
    if (height === 540) {
      // A long text scrolls here, and the next one begins at its top.
      const sheet = view.locator('achievement-card desk-note .page'), open = (id) => view.locator(`record-list li[data-id="${id}"]`).click()
      await open('transits')
      assert.ok(await sheet.evaluate((el) => { el.scrollTop = 999; return el.scrollTop }) > 0)
      await open('gate')
      assert.equal(await sheet.evaluate((el) => el.scrollTop), 0, 'the next text begins halfway')
    }
    const spread = view.locator('.spread'), top = () => spread.evaluate((el) => el.scrollTop)
    await spread.evaluate((el) => (el.scrollTop = 0))
    await view.locator('record-list li').nth(1).click()
    const gap = () => spread.evaluate((el) => Math.round(el.querySelector('.reader').getBoundingClientRect().top - el.getBoundingClientRect().top))
    if (width === 900) assert.equal(await top(), 0, `a click moves the spread at ${size}`)
    else {
      await page.waitForFunction((el) => el.scrollTop > 0, await spread.elementHandle())
      assert.ok(Math.abs(await gap()) <= 1, `a tap does not show the page at ${size}`)
      await spread.evaluate((el) => (el.scrollTop = 0))
      await view.locator('record-list').press('ArrowDown')
      assert.equal(await top(), 0, `the arrow keys leave the list at ${size}`)
    }
    if (process.env.PICTURES) await page.screenshot({ path: `${process.env.PICTURES}/achievements-${width}-${height}.png` })
    await page.evaluate(() => window.progress.startOver())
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
    await browsing(page, reducedMotion === 'reduce')
    await context.close()
  }
  assert.deepEqual(errors, [])
  console.log('Achievements: search, tabs, secrets, start over, the foreman, six sizes, with and without motion passed')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await checkAchievements(browser)
  } finally {
    await browser.close()
  }
}
