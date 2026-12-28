import assert from 'node:assert/strict'
import { build } from 'esbuild'
import './background.mjs'
import { launchChrome } from './launch-chrome.mjs'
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
        import './src/ui/achievement-toasts'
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

/** Opens every achievement. Gives the places the foreman, the beaker and the
 * check box were in, and the achievements where something is wrong: he stands
 * beside the wrong one, the page scrolls, the note scrolls, the note reaches
 * what he says, or the count is too small to read, too wide for the glass or
 * under his pointer. */
const everyPage = (view) => view.evaluate(async (el) => {
  const list = el.renderRoot.querySelector('record-list'), reader = el.renderRoot.querySelector('.reader')
  const scrolls = (node) => node.scrollHeight > node.clientHeight + 1
  const places = { 'clip-art-foreman': new Set(), 'water-beaker': new Set(), 'clip-art-checkbox': new Set() }
  const wrongProp = [], cut = [], noteCut = [], touching = [], miscounted = []
  for (const { id } of window.achievements) {
    list.dispatchEvent(new CustomEvent('select-record', { detail: id }))
    await el.updateComplete
    const card = el.renderRoot.querySelector('achievement-card')
    await card.updateComplete
    const part = (name) => card.renderRoot.querySelector(name)
    await part('brush-lettering').updateComplete
    await part('clip-art-foreman').updateComplete
    const { x, y } = card.getBoundingClientRect()
    for (const [name, seen] of Object.entries(places)) {
      const box = part(name)?.getBoundingClientRect()
      if (box) seen.add([box.x - x, box.y - y, box.width, box.height].map((n) => Math.round(n * 10) / 10).join())
    }
    // Something to count is in the beaker. A secret does not say that it counts.
    const beaker = card.goal > 1 && !(card.item.secret && !card.unlocked), box = part('clip-art-checkbox')
    if (!!part('water-beaker') !== beaker || !!box === beaker || (box && box.checked !== !!card.unlocked)) wrongProp.push(id)
    if (scrolls(reader)) cut.push(id)
    if (scrolls(part('desk-note').renderRoot.querySelector('.page'))) noteCut.push(id)
    if (part('desk-note').getBoundingClientRect().bottom > part('brush-lettering').renderRoot.querySelector('.ink').getBoundingClientRect().top)
      touching.push(id)
    const count = part('strong'), glass = part('water-beaker')?.getBoundingClientRect(), label = count?.getBoundingClientRect()
    if (!!count !== beaker || (count && (parseFloat(getComputedStyle(count).fontSize) * count.currentCSSZoom < 11.9
      || label.left < glass.left || label.right > part('clip-art-foreman').renderRoot.querySelector('.arm').getBoundingClientRect().left))) miscounted.push(id)
  }
  return { places: Object.fromEntries(Object.entries(places).map(([name, seen]) => [name, [...seen]])), wrongProp, cut, noteCut, touching, miscounted }
})

/** Puts the open achievement at each of these shares of its goal. Gives how far
 * the tip of the pointer is from the water in the canvas, on the way there and
 * at rest, in how many steps it went, how full the glass then is, how far the
 * tip is inside it, and how far the arm is from the count. Lengths are in
 * pixels of the screen. */
const pointings = (view, goal, shares) => view.evaluate(async (el, [goal, shares]) => {
  const card = el.renderRoot.querySelector('achievement-card'), part = (name) => card.renderRoot.querySelector(name)
  const { goal: before, done, unlocked } = card
  const frame = () => new Promise(requestAnimationFrame)
  const tip = () => {
    const man = part('clip-art-foreman').renderRoot, box = man.querySelector('svg').getBoundingClientRect(), scale = box.width / 208
    const { x, y } = man.querySelector('.tip').getPointAtLength(0)
    return { x: box.left + (x - 96) * scale, y: box.top + y * scale }
  }
  /** Where the water begins, on average over its waves, and how far up the
   * scale that is. With no water it is where the glass ends. */
  const water = () => {
    const beaker = part('water-beaker'), box = beaker.getBoundingClientRect(), canvas = beaker.renderRoot.querySelector('canvas')
    const dots = canvas.width / beaker.clientWidth, floor = canvas.height - 4 * dots, line = 11 * dots, tops = []
    for (let x = 16; x < 90; x += 2) {
      const column = canvas.getContext('2d').getImageData(Math.round(x * dots), 0, 1, canvas.height).data
      let y = Math.round(10 * dots)
      while (y < floor && column[y * 4 + 3] < 180) y++
      tops.push(Math.min(y, floor))
    }
    const top = tops.reduce((sum, y) => sum + y, 0) / tops.length
    return { y: box.top + top * box.height / canvas.height, full: (floor - top) / (floor - line) }
  }
  const found = []
  for (const share of shares) {
    const way = [], from = tip().y
    Object.assign(card, { goal, done: Math.round(goal * share), unlocked: undefined })
    // At rest once the pointer has not moved for a while.
    for (let last = from, same = 0; same < 5; last = tip().y) {
      await frame()
      same = tip().y === last ? same + 1 : 0
      if (!same) way.push(tip().y - water().y)
    }
    const { x, y } = tip(), at = water(), glass = part('water-beaker').getBoundingClientRect()
    const arm = part('clip-art-foreman').renderRoot.querySelector('.arm').getBoundingClientRect()
    found.push({
      share: card.done / goal, off: Math.max(...[...way, y - at.y].map(Math.abs)), steps: way.length, full: at.full,
      inside: glass.right - x, clear: arm.left - part('strong').getBoundingClientRect().right,
    })
  }
  Object.assign(card, { goal: before, done, unlocked })
  return found
}, [goal, shares])

/** Until he has said his line and shown what he means. */
const rested = (page) => page.waitForFunction(() =>
  document.querySelector('achievements-browser').renderRoot.querySelector('achievement-card').renderRoot.querySelector('clip-art-foreman').resting, undefined, { polling: 50 })

/** What he does when asked again: how many shapes his mouth takes, how far his
 * head, his feet and the tip of his pointer go, and how high the tip gets off
 * what it points at. */
const watching = (view) => view.evaluate(async (el) => {
  const card = el.renderRoot.querySelector('achievement-card'), man = card.renderRoot.querySelector('clip-art-foreman')
  const part = (name) => man.renderRoot.querySelector(name)
  const mouths = new Set(), heads = new Set(), feet = new Set(), across = [], down = []
  card.renderRoot.querySelector('button').click()
  await card.updateComplete
  for (let frames = 0; frames < 1200 && (frames < 5 || !man.resting); frames++) {
    await new Promise(requestAnimationFrame)
    mouths.add(man.posture.mouth)
    heads.add(part('.head').getAttribute('transform'))
    feet.add(JSON.stringify([...man.renderRoot.querySelectorAll('.panel, .shoe, .button')].map((one) => one.getBoundingClientRect())))
    const { x, y } = part('.tip').getPointAtLength(0)
    across.push(x)
    down.push(y)
  }
  const spread = (all) => Math.max(...all) - Math.min(...all)
  return { mouths: mouths.size, heads: heads.size, feet: feet.size, across: spread(across), down: spread(down) }
})

/** Nobody touches the window and he is between two small things. The smoke
 * moves, and the page has nothing to lay out for it. */
async function resting(page, view) {
  const work = await page.context().newCDPSession(page)
  await work.send('Performance.enable')
  const done = async () => {
    const { metrics } = await work.send('Performance.getMetrics')
    return metrics.find(({ name }) => name === 'LayoutCount').value
  }
  await page.mouse.move(0, 0)
  await rested(page)
  await view.locator('clip-art-foreman').evaluate((el) => {
    window.drawings = 0
    const { requestUpdate } = el
    el.requestUpdate = function (...some) { window.drawings++; return requestUpdate.apply(this, some) }
  })
  await page.waitForTimeout(300)
  const before = await done()
  await page.waitForTimeout(600)
  const layouts = await done() - before
  assert.equal(await page.evaluate(() => window.drawings), 0, 'he is drawn while he rests')
  assert.ok(layouts < 6, `${layouts} layouts in 0.6 seconds of rest`)
  await view.locator('clip-art-foreman').evaluate((el) => { delete el.requestUpdate })
  await work.detach()
}

/** The icons are painted with the page, not as a layer each. The light follows
 * the pointer on the header, and nothing else is told where the pointer is. */
async function lightly(page, view, still) {
  assert.equal(await view.evaluate((el) => [...el.renderRoot.querySelector('record-list').renderRoot.querySelectorAll('pixel-icon')]
    .every((icon) => icon.renderRoot.querySelector('canvas').getContext('2d').getContextAttributes().willReadFrequently)), true, 'every icon is a layer')
  const light = (name) => view.evaluate((el, name) => getComputedStyle(el.renderRoot.querySelector(name)).getPropertyValue('--light-x'), name)
  const { x, y, width } = await view.boundingBox()
  await page.mouse.move(x + width / 4, y + 200)
  if (!still) await page.waitForFunction(() => document.querySelector('achievements-browser').renderRoot.querySelector('header').style.length)
  assert.deepEqual([await light('header'), await light('record-list')], [still ? '' : '25.0%', ''])
  await page.mouse.move(0, 0)
  assert.equal(await light('header'), '')
}

/** The foreman: what he says, what he stands beside, what he points at, and
 * that he stays in his place. */
async function foreman(page, view, still) {
  const card = view.locator('achievement-card'), man = card.locator('clip-art-foreman'), box = card.locator('clip-art-checkbox')
  const talk = card.getByRole('button', { name: /says the foreman$/ })
  const line = async () => /“(.+)”/.exec(await talk.getAttribute('aria-label'))[1]
  const open = (id) => view.locator(`record-list li[data-id="${id}"]`).click()
  const lines = await page.evaluate(() => window.lines)

  // Asking again gets another line, by mouse or by keyboard. He does not move.
  await open('first-splash')
  const first = await line(), place = await man.boundingBox()
  assert.equal(first, lines.empty[0])
  assert.equal(await card.locator('brush-lettering span').textContent(), first, 'the lettering is text as well')
  await talk.click()
  assert.equal(await line(), lines.empty[1])
  await talk.press('Enter')
  assert.equal(await line(), lines.empty[2])
  assert.deepEqual(await man.boundingBox(), place)
  await open('first-skip')
  await open('first-splash')
  assert.equal(await line(), first, 'he starts over with another achievement')

  // With nothing to count there is a check box. It is a picture: it is not
  // announced, takes no focus, and does nothing under the mouse.
  assert.equal(await card.getByRole('progressbar').count(), 0, 'progress without a count')
  assert.equal(await card.getByRole('checkbox').count(), 0, 'the check box is announced as a control')
  assert.deepEqual(await box.evaluate((el) => [el.tabIndex, el.renderRoot.querySelectorAll('[tabindex], input, button').length]), [-1, 0], 'the check box takes focus')
  // The end of his pointer is in the picture.
  if (!still) await rested(page)
  const look = async () => (await box.screenshot()).toString('base64'), idle = await look()
  await box.hover({ position: { x: 30, y: 90 } })
  assert.equal(await look(), idle, 'the check box looks different under the mouse')
  await page.mouse.down()
  assert.equal(await look(), idle, 'the check box looks pressed')
  await page.mouse.up()
  assert.equal(await line(), first)

  // A locked secret looks the same whatever it takes and with anything done.
  await open('dry')
  assert.ok(lines.secret.includes(await line()))
  assert.equal(await card.getByRole('progressbar').count(), 0)
  const secrets = await card.evaluate(async (el) => {
    const seen = new Set()
    // The last one is how it really is.
    for (const [goal, done] of [[10, 0], [10, 7], [7680, 7679], [1, 0]]) {
      Object.assign(el, { goal, done })
      await el.updateComplete
      const parts = [...el.renderRoot.querySelectorAll('.scene *')]
      await Promise.all(parts.map((part) => part.updateComplete))
      seen.add(parts.map((part) => `${part.localName} ${part.getAttribute('aria-label')} ${part.renderRoot?.innerHTML}`).join('\n'))
    }
    return [...seen]
  })
  assert.equal(secrets.length, 1, 'a secret shows how far along it is')
  assert.equal(await box.evaluate((el) => el.checked), false, 'a locked secret is checked')

  // While he rests only the smoke moves, and not when less motion is wanted.
  assert.deepEqual(await man.evaluate((el) => el.renderRoot.getAnimations().map(({ effect }) => effect.target.getAttribute('class'))), still ? [] : ['smoke'])
  // A pose changes his free arm and his face, and what he points at only the
  // other arm. The rest of him is where it was.
  const bodies = await man.evaluate(async (el) => {
    const { pose, aim } = el, fixed = new Set(), seen = []
    for (const name of window.poses) {
      const rest = new Set()
      for (const height of [undefined, 4, 40, 75, 110, 145]) {
        Object.assign(el, { pose: name, aim: height })
        await el.updateComplete
        fixed.add(JSON.stringify([...el.renderRoot.querySelectorAll('.panel, .shoe, .button, .badge')].map((part) => part.getBoundingClientRect())))
        const copy = el.renderRoot.querySelector('svg').cloneNode(true)
        copy.querySelector('.arm').remove()
        rest.add(copy.innerHTML)
      }
      seen.push(rest.size)
    }
    Object.assign(el, { pose, aim })
    return [fixed.size, ...seen]
  })
  assert.deepEqual([...new Set(bodies)], [1], 'more of him moves than his arms and his face')

  await page.evaluate(() => window.progress.did('skip'))
  await open('first-skip')
  // Done: the box is checked, and the tip of his pointer touches the mark
  // without covering any of it.
  if (!still) await rested(page)
  assert.equal(await box.evaluate((el) => el.checked), true)
  assert.ok(lines.checked.includes(await line()))
  const [gap, covered] = await card.evaluate((el) => {
    const him = el.renderRoot.querySelector('clip-art-foreman').renderRoot, crate = el.renderRoot.querySelector('clip-art-checkbox').renderRoot
    const from = him.querySelector('svg').getBoundingClientRect(), to = crate.querySelector('svg').getBoundingClientRect(), scale = from.width / 208
    const mark = crate.querySelector('.mark'), tip = him.querySelector('.tip'), stick = him.querySelector('.wood')
    const along = (path) => Array.from({ length: Math.ceil(path.getTotalLength()) }, (_, i) => path.getPointAtLength(i))
    /** A point of his picture in the picture of the box. */
    const there = ({ x, y }) => new DOMPoint(x - 96 + (from.left - to.left) / scale, y + (from.top - to.top) / scale)
    const end = there(tip.getPointAtLength(0))
    return [Math.min(...along(mark).map(({ x, y }) => Math.hypot(x - end.x, y - end.y))), along(stick).filter((point) => mark.isPointInFill(there(point))).length]
  })
  assert.ok(gap < 2, `the pointer is ${gap} from the mark`)
  assert.equal(covered, 0, 'the pointer covers the mark')
  // Asked again he says it, taps the mark twice at the same height and rests.
  // His feet and his coat stay where they are. With less motion nothing moves.
  const seen = await watching(view)
  assert.equal(seen.feet, 1, 'he moves from his place')
  assert.ok(seen.down < 0.2, `the tip leaves the height of the mark by ${seen.down}`)
  if (still) assert.deepEqual([seen.mouths, seen.heads, seen.across], [1, 1, 0], 'he moves when less motion is wanted')
  else {
    assert.ok(seen.mouths > 2 && seen.heads > 8, `he says it with ${seen.mouths} mouths and ${seen.heads} places of his head`)
    assert.ok(seen.across > 6 && seen.across < 16, `he taps from ${seen.across} away`)
    await resting(page, view)
  }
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

async function toasts(page) {
  await page.evaluate(() => {
    document.body.innerHTML = '<toast-stack limit="1" held></toast-stack>'
    const stack = document.querySelector('toast-stack')
    stack.style.setProperty('--toast-time', '60s')
    stack.show({ id: 'first', content: 'Replace me' })
    const node = document.createElement('b')
    node.textContent = 'Second'
    stack.show({ id: 'second', content: node })
    stack.show({ id: 'first', content: '<First>' })
  })
  const stack = page.locator('toast-stack')
  assert.equal(await stack.locator('section').count(), 0)
  await stack.evaluate(el => { el.held = false })
  await stack.getByText('<First>').waitFor()
  assert.equal(await stack.locator('section').count(), 1)
  const dismiss = stack.getByRole('button', { name: 'Dismiss' })
  await dismiss.focus()
  assert.equal(await stack.locator('.clock').evaluate(el => getComputedStyle(el).animationPlayState), 'paused')
  await dismiss.press('Enter')
  assert.equal(await stack.locator('b').textContent(), 'Second')
  await stack.evaluate(el => el.style.setProperty('--toast-time', '20ms'))
  await stack.locator('section').waitFor({ state: 'detached', timeout: 3000 })
}

async function browsing(page, still) {
  await page.evaluate(() => {
    document.body.innerHTML = '<div style="width:900px;height:736px"><achievements-browser></achievements-browser></div><achievement-toasts style="--toast-time:60s"></achievement-toasts>'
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

  const catalog = await page.evaluate(() => window.achievements.filter(one => one.tags.includes('playtest') && !one.secret))
  const count = catalog.length
  const tagged = tag => catalog.filter(one => one.tags.includes(tag)).map(one => one.id)
  const playtest = view.getByRole('tab', { name: new RegExp(`^Playtest, 0 of ${count}\\b`) })
  const filter = view.getByLabel('Filter playtests')
  assert.equal(await filter.count(), 0)
  assert.equal(await rows.locator('playtest-star').count(), count)
  await playtest.click()
  assert.equal(await search.inputValue(), '')
  assert.equal(await rows.count(), count)
  assert.equal(await rows.filter({ has: page.locator('playtest-star') }).count(), count)
  assert.match(await rows.first().getAttribute('aria-label'), /Playtest/)
  for (const star of [rows.first(), card]) {
    const art = star.locator('playtest-star svg')
    assert.ok(await art.isVisible())
    assert.equal(await art.evaluate(el => el.getAnimations().length), still ? 0 : 1)
  }
  assert.equal(await playtest.getAttribute('aria-selected'), 'true')
  const everyTest = await ids()
  await filter.selectOption('sidechain')
  const signalTests = await ids()
  assert.deepEqual(signalTests, everyTest.filter(id => tagged('sidechain').includes(id)))
  await search.fill('#field')
  assert.equal(await rows.count(), 5)
  await search.fill('')
  const specialized = new Set(signalTests)
  for (const group of ['controller', 'pathfinder']) {
    const expected = tagged(group)
    assert.equal(await filter.locator(`option[value="${group}"]`).count(), Number(expected.length > 0))
    if (!expected.length) continue
    await filter.selectOption(group)
    assert.deepEqual(await ids(), everyTest.filter(id => expected.includes(id)))
    for (const id of expected) specialized.add(id)
  }
  await filter.selectOption('scenes')
  assert.deepEqual(await ids(), everyTest.filter(id => !specialized.has(id)))
  await filter.selectOption('field')
  const fieldTests = await ids()
  assert.equal(fieldTests.length, 13)
  await filter.selectOption('done')
  await view.getByText(/No matching tests/).waitFor()
  assert.equal(await view.getByRole('button', { name: 'Report a problem' }).isDisabled(), true)
  await filter.selectOption('all')
  await search.fill('sidechain')
  assert.deepEqual(await ids(), signalTests)
  await search.fill('#field')
  assert.deepEqual(await ids(), fieldTests)
  await read('heartbeat')
  const report = view.getByRole('dialog')
  await view.getByRole('button', { name: 'Report a problem' }).click()
  const text = report.getByRole('textbox')
  assert.match(await text.inputValue(), /Heartbeat.*0\/60/)
  assert.ok(await text.evaluate(el => el.value.slice(0, el.selectionStart).endsWith('What I tried — ')))
  await text.fill('Tester note')
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true,
    value: { writeText: content => { window.copied = content } } }))
  await report.getByRole('button', { name: 'Copy' }).click()
  assert.equal(await page.evaluate(() => window.copied), 'Tester note')
  await report.getByRole('button', { name: 'Close' }).click()
  await page.evaluate(() => window.progress.reach('heartbeat', 60))
  await card.locator('playtest-star[complete]').waitFor()
  assert.equal(await row('heartbeat').locator('playtest-star svg').evaluate(el => el.getAnimations().length), 0)
  await search.fill('')
  await filter.selectOption('done')
  assert.deepEqual(await ids(), ['heartbeat'])
  await filter.selectOption('todo')
  assert.deepEqual(await ids(), everyTest.filter(id => id !== 'heartbeat'))
  await view.getByRole('button', { name: 'Playtest summary' }).click()
  assert.ok((await text.inputValue()).includes(`1 of ${count} playtests complete\n✓ Heartbeat`))
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('denied')) })
  await report.getByRole('button', { name: 'Copy' }).click()
  await report.getByText(/Text selected/).waitFor()
  assert.ok(await text.evaluate(el => el.selectionEnd === el.value.length && !el.selectionStart))
  await page.keyboard.press('Escape')
  // A long summary should open with its version and total in view.
  await page.evaluate(() => window.progress.write(saved => {
    for (const item of window.achievements) if (item.tags.includes('playtest')) saved.unlocked[item.id] = 1
    return true
  }))
  await view.getByRole('button', { name: 'Playtest summary' }).click()
  const summary = await text.inputValue()
  assert.ok(summary.includes(`${count} of ${count} playtests complete`))
  for (const { title } of catalog) assert.ok(summary.includes('✓ ' + title), title)
  assert.ok(await text.evaluate(el => el.scrollHeight > el.clientHeight && !el.scrollTop), 'summary starts at the top')
  await page.keyboard.press('Escape')
  await page.evaluate(() => { delete navigator.clipboard; window.progress.startOver() })
  await search.fill('')
  await view.getByRole('tab', { name: /^All,/ }).click()
  assert.equal(await filter.count(), 0)
  assert.equal(await rows.count(), total)

  // Lore is the reward. A secret says nothing until then.
  const [{ lore }] = await items(['first-skip'])
  await read('first-skip')
  assert.equal(await card.locator('playtest-star').count(), 0)
  assert.equal(await card.getByText(lore).count(), 0)
  await read('dry')
  assert.equal(await card.getByRole('heading').textContent(), 'Secret')
  await page.evaluate(() => { window.progress.did('skip'); window.progress.did('dry') })
  await card.getByRole('heading', { name: 'Who Turned That Off?' }).waitFor()
  await read('first-skip')
  await card.getByText(lore).waitFor()
  await view.getByText(`2 of ${total} unlocked`).waitFor()
  await view.getByRole('tab', { name: `All, 2 of ${total}`, exact: true }).waitFor()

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
  assert.equal(await card.getByRole('progressbar').getAttribute('aria-valuetext'), '0 of 25')

  const engineer = view.getByRole('tab', { name: 'Audio Engineer, 0 of 32', exact: true })
  await engineer.click()
  assert.equal(await rows.count(), 32)
  await search.fill('ROT0R')
  assert.deepEqual(await ids(), ['rotor-ratio'])
  await search.fill('')
  await read('chief-engineer')
  assert.equal(await card.getByRole('progressbar').getAttribute('aria-valuetext'), '0 of 31')
  await engineer.press('Home')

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

  const checkbox = view.getByRole('checkbox', { name: 'Show toasts' })
  const stack = page.locator('achievement-toasts')
  const visible = stack.locator('section')
  assert.equal(await checkbox.isChecked(), false)
  assert.equal(await visible.count(), 0)
  await checkbox.check()
  assert.equal(await visible.count(), 0, 'no replay when enabling')
  await page.evaluate(() => window.progress.reach('skips', 16))
  assert.equal(await visible.count(), 2)
  await stack.getByRole('button', { name: 'Dismiss' }).first().click()
  assert.equal(await visible.count(), 1)
  await stack.evaluate(el => { el.held = true })
  await checkbox.uncheck()
  await stack.evaluate(el => { el.held = false })
  await checkbox.check()
  assert.equal(await visible.count(), 0, 'turning off clears held notices')
  await page.evaluate(() => window.progress.did('splash'))
  await stack.getByText('Getting Your Feet Wet').waitFor()

  // Starting over takes two presses, and leaving the button cancels.
  const over = view.getByRole('button', { name: /^(Start over|Lock everything)$/ })
  await over.click()
  await search.focus()
  assert.equal(await over.textContent(), 'Start over')
  await over.click()
  await over.click()
  await view.getByText(`0 of ${total} unlocked`).waitFor()

  assert.equal(await visible.count(), 0)
  assert.equal(await checkbox.isChecked(), true)
  await checkbox.uncheck()
  await lightly(page, view, still)
  await foreman(page, view, still)

  // The usual window, one on a small laptop, a very low one, and narrow ones
  // where the page scrolls.
  for (const [width, height] of [[900, 736], [900, 615], [900, 540], [480, 736], [390, 736], [300, 736]]) {
    const size = `${width} by ${height}`
    await view.evaluate((el, [w, h]) => Object.assign(el.parentElement.style, { width: `${w}px`, height: `${h}px` }), [width, height])
    await engineer.click()
    assert.ok(await engineer.evaluate(el => {
      const tab = el.getBoundingClientRect()
      return [...el.children].every(child => {
        const box = child.getBoundingClientRect()
        return box.left >= tab.left && box.right <= tab.right && box.top >= tab.top && box.bottom <= tab.bottom
      })
    }), `Audio Engineer title or counter clipped at ${size}`)
    await playtest.click()
    await filter.selectOption('sidechain')
    assert.ok(await filter.evaluate(el => {
      const box = el.getBoundingClientRect(), pane = el.closest('.index').getBoundingClientRect()
      return box.left >= pane.left - 1 && box.right <= pane.right + 1 && box.width >= 145
    }), `filter does not fit at ${size}`)
    await view.getByRole('tab', { name: /^All,/ }).click()
    assert.equal(await view.evaluate((el) => el.scrollWidth > el.clientWidth + 1), false, `overflows at ${size}`)
    const locked = await everyPage(view)
    // Unlocked ones have the most to show.
    await page.evaluate(() => { for (const one of window.achievements) window.progress.write((saved) => (saved.unlocked[one.id] = 1)) })
    const unlocked = await everyPage(view), all = (key) => [...locked[key], ...unlocked[key]]
    for (const name of ['clip-art-foreman', 'water-beaker', 'clip-art-checkbox'])
      assert.equal(new Set([...locked.places[name], ...unlocked.places[name]]).size, 1, `${name} moves at ${size}`)
    assert.deepEqual(all('wrongProp'), [], `he stands beside the wrong thing at ${size}`)
    assert.deepEqual(all('touching'), [], `the note reaches his words at ${size}`)
    assert.deepEqual(all('miscounted'), [], `the count does not fit at ${size}`)
    if (width === 900) assert.deepEqual(all('cut'), [], `the page scrolls at ${size}`)
    if (height === 736) assert.deepEqual(all('noteCut'), [], `the note scrolls at ${size}`)
    // On a small laptop the longest lore may, but nothing that is still to do.
    if (height === 615) {
      assert.deepEqual(locked.noteCut, [], `task scrolls at ${size}`)
      assert.ok(unlocked.noteCut.length < 12, `too little fits on the note at ${size} for ${unlocked.noteCut.join(', ')}`)
    }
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

    // He points at the water, wherever that is, and never over the count. With
    // less motion both jump. Otherwise they go together, which takes a while.
    if (!still && size !== '900 by 736') continue
    await row('routes').click()
    // First his arm swings over from the last thing.
    if (!still) await rested(page)
    for (const goal of still ? [3, 20, 7680] : [20]) {
      const shares = still ? Array.from({ length: 21 }, (_, i) => i / 20) : [0.65, 0, 1]
      for (const { share, off, steps, full, inside, clear } of await pointings(view, goal, shares)) {
        const at = `at ${share} of ${goal}, ${size}`
        // Any progress at all shows as a few drops.
        assert.ok(Math.abs(full - (share && Math.max(share, 0.021))) < 0.012, `the glass is ${full} full ${at}`)
        assert.ok(off <= 2, `the pointer is ${off} from the water ${at}`)
        assert.ok(inside > 4 && inside < 24, `the pointer is ${inside} inside the glass ${at}`)
        assert.ok(clear >= 0, `the pointer is ${-clear} over the count ${at}`)
        assert.ok(still ? steps <= 1 : steps > 5, `the pointer takes ${steps} steps ${at}`)
      }
    }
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
    await toasts(page)
    await browsing(page, reducedMotion === 'reduce')
    await context.close()
  }
  assert.deepEqual(errors, [])
  console.log('Achievements: toasts, search, tabs, secrets, start over, the foreman, six sizes, with and without motion passed')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const browser = await launchChrome({ channel: 'chrome', headless: true })
  try {
    await checkAchievements(browser)
  } finally {
    await browser.close()
  }
}
