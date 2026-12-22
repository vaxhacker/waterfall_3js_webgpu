import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../build/styles.mjs'

const origin = 'https://cascade.test/'
const id = '0123456789abcdef0123456789abcdef'
const api = 'https://api.github.com/gists/' + id

/** The real app without a GPU. Every answer from GitHub is faked, and a
 * request to anywhere else fails the test. */
export async function sharingFixture() {
  const { outputFiles } = await build({
    plugins: [litStyles],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import { CascadeLab } from './src/main'
        import { tours } from './src/sim/tours'
        import { presets } from './src/sim/settings'
        class SharingFixture extends CascadeLab {
          firstUpdated() { this.canvas = this.renderRoot.querySelector('canvas') }
        }
        customElements.define('sharing-fixture', SharingFixture)
        window.catalog = { tours, names: presets.map(p => p.name) }
      `,
    },
    loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'empty' },
    bundle: true, write: false, target: 'es2022',
  })
  return outputFiles[0].text
}

export async function openSharing(browser, script, options, answer = () => undefined) {
  const context = await browser.newContext(options)
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  const requests = [], errors = []
  page.on('pageerror', error => errors.push(error.stack))
  await page.route('**/*', async route => {
    const request = route.request(), url = request.url()
    if (url.startsWith('data:') || url.startsWith('blob:')) return route.continue()
    if (url.split('#')[0] === origin)
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0;height:100vh;background:linear-gradient(#5d8fa3,#173840)"><sharing-fixture></sharing-fixture>' })
    if (url.startsWith(origin)) return route.fulfill({ status: 404, body: '' })
    requests.push({ url, method: request.method(), headers: await request.allHeaders() })
    const reply = answer(url)
    if (!reply) return route.abort()
    return route.fulfill({
      status: reply.status ?? 200, contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'x-ratelimit-remaining, x-ratelimit-reset', ...reply.headers },
      body: typeof reply.body === 'string' ? reply.body : JSON.stringify(reply.body ?? {}),
    })
  })
  await page.addInitScript(() => {
    window.copied = []
    window.pages = []
    window.sent = []
    window.open = (...args) => (window.pages.push(args), null)
    navigator.share = async data => void window.sent.push(data)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      async writeText(text) {
        if (window.refuseCopy) throw new DOMException('Blocked', 'NotAllowedError')
        window.copied.push(text)
      },
    } })
  })
  await page.goto(origin)
  await page.addScriptTag({ content: script })
  const app = page.locator('sharing-fixture')
  await app.evaluate(async el => {
    await el.updateComplete
    const sheet = document.createElement('style')
    sheet.textContent = '.loading{display:none}'
    el.shadowRoot.append(sheet)
  })
  const button = (name, root = page) => root.getByRole('button', { name, exact: true })
  const look = async text => {
    await page.locator('open-panel textarea').fill(text)
    await button('Look inside').click()
  }
  return { page, app, context, requests, errors, button, look, scene: () => app.evaluate(el => el.lab.index) }
}
const wide = { viewport: { width: 1280, height: 860 } }
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
const custom = (name, scene, cues = 2) => ({
  name, loop: true, cues: Array.from({ length: cues }, () => ({ scene, hold: 6, mode: 'Cut', out: 0, in: 0 })),
})

export async function checkSharing(browser, script) {
  await mkdir('.cache/sharing', { recursive: true })
  const gist = {}
  const t = await openSharing(browser, script, wide, url => gist[url])
  const { page, app, button, look, requests } = t
  const shot = name => page.screenshot({ path: `.cache/sharing/${name}.png` })
  const dialog = page.locator('scene-sharing dialog')
  const status = page.locator('scene-sharing [role=status]')
  const names = await page.evaluate(() => window.catalog.names)

  // Share the scene as a link: today's link, byte for byte.
  await button('Share or open').first().click()
  await dialog.waitFor()
  await shot('share-wide')
  await button('Copy link').click()
  await status.getByText('Link copied.').waitFor()
  const link = await page.evaluate(() => window.copied.at(-1))
  assert.ok(link.startsWith(origin + '#scene=1.'))
  // The Scene JSON window still makes the link it always made.
  await app.evaluate(async el => {
    el.sharing.dialog.close()
    el.open('json')
  })
  await button('Copy URL').click()
  await page.waitForFunction(n => window.copied.length > n, 1)
  assert.equal(await page.evaluate(() => window.copied.at(-1)), link)
  await page.keyboard.press('Escape')

  // Title and maker travel along. Nothing has been sent to anyone so far.
  await button('Share or open').first().click()
  await page.getByLabel('Title').fill('  Red   evening ')
  await page.getByLabel('Made by').fill('Ada')
  await button('Copy link').click()
  await page.waitForFunction(() => window.copied.length === 3)
  const named = await page.evaluate(() => window.copied.at(-1))
  assert.notEqual(named, link)
  await button('Share to Gist').click()
  await status.getByText('Copied. On the GitHub page, paste it, name the file red-evening.json and save.').waitFor()
  const text = await page.evaluate(() => window.copied.at(-1))
  assert.deepEqual([JSON.parse(text).title, JSON.parse(text).by], ['Red evening', 'Ada'])
  assert.match(text, /^\{\n {2}"title": "Red evening",\n/)
  assert.deepEqual(await page.evaluate(() => window.pages), [['https://gist.github.com/', '_blank', 'noopener,noreferrer']])
  await page.getByLabel(/Paste its address here/).fill('https://example.org/')
  await page.getByText('This is not the address of a gist.').waitFor()
  await page.getByLabel(/Paste its address here/).fill('https://gist.github.com/ada/' + id)
  assert.equal(await page.getByLabel('Short link', { exact: true }).inputValue(), `${origin}#gist=${id}`)
  await button('Copy short link').click()
  await page.waitForFunction(() => window.copied.at(-1).includes('#gist='))
  await shot('share-gist-wide')
  // The short link belongs to the scene just copied, never a different tour.
  await page.getByRole('radio', { name: /A tour/ }).check()
  await button('Copy short link').waitFor({ state: 'detached' })
  await page.getByRole('radio', { name: /The current scene/ }).check()
  await button('Share to Gist').click()
  await page.getByLabel(/Paste its address here/).fill('https://gist.github.com/ada/' + id)
  await button('Copy short link').waitFor()
  await button('Close sharing').click()
  await button('Share or open').first().click()
  await dialog.waitFor()
  await button('Copy short link').waitFor({ state: 'detached' })
  await page.getByLabel('Title').fill('Red evening')
  const tabsBeforeDeniedCopy = await page.evaluate(() => window.pages.length)
  await page.evaluate(() => {
    window.refuseCopy = true
  })
  await button('Copy link').click()
  const manual = page.locator('manual-copy textarea')
  await manual.waitFor()
  assert.equal(await manual.inputValue(), named)
  assert.deepEqual(await manual.evaluate(el => [el.selectionStart, el.selectionEnd === el.value.length, el.matches(':focus')]), [0, true, true])
  await button('Share to Gist').click()
  await page.waitForFunction(() => document.querySelector('sharing-fixture').shadowRoot.querySelector('scene-sharing').shadowRoot.querySelector('share-panel').shadowRoot.querySelector('manual-copy')?.text.startsWith('{'))
  assert.equal((await page.evaluate(() => window.pages)).length, tabsBeforeDeniedCopy, 'no new tab when nothing was copied')
  await page.evaluate(() => {
    window.refuseCopy = false
  })
  const download = page.waitForEvent('download')
  await button('Save file').click()
  assert.equal(await readFile(await (await download).path(), 'utf8'), text)

  // Keys typed in the window never reach the simulator.
  const before = await t.scene()
  await dialog.getByRole('heading', { name: 'Share' }).click()
  await page.keyboard.press('x')
  await page.keyboard.press(']')
  assert.equal(await t.scene(), before)
  assert.equal(await page.locator('scene-studio dialog[open]').count(), 0)

  // Preview, keep mine, open, go back.
  await page.getByRole('tab', { name: 'Open', exact: true }).click()
  const index = 12
  gist[api] = { body: { files: { 'x.json': { truncated: false, content: await app.evaluate((el, [name, text]) => JSON.stringify({ ...JSON.parse(text), preset: name, title: '<img src=https://evil.test/x.png onerror=alert(1)>', by: 'https://evil.test' }), [names[index], text]) } } } }
  await page.locator('open-panel textarea').fill('https://gist.github.com/ada/' + id)
  await page.getByText('A gist. Look inside fetches it from GitHub.').waitFor()
  assert.equal(requests.length, 0, 'GitHub is contacted only on request')
  await page.keyboard.press('Enter')
  const found = page.locator('shared-contents')
  await found.getByText('<img src=https://evil.test/x.png onerror=alert(1)>').waitFor()
  assert.equal(await found.locator('a, img:not(scene-thumb img)').count(), 0)
  assert.ok(await page.locator('open-panel .found').evaluate(el => el.matches(':focus')))
  assert.deepEqual(requests.map(r => [r.url, r.method, r.headers.referer, r.headers.cookie, r.headers.authorization]), [[api, 'GET', undefined, undefined, undefined]])
  assert.equal(await t.scene(), before)
  await button('Keep mine').click()
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(await t.scene(), before)
  await button('Share or open').first().click()
  await page.getByRole('tab', { name: 'Open', exact: true }).click()
  await look(id)
  await button('Open', page.locator('open-panel')).click()
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(await t.scene(), index)
  await shot('go-back-wide')
  await button('Back to mine').click()
  assert.equal(await t.scene(), before)
  await button('Back to mine').waitFor({ state: 'hidden' })

  // A pack: pick what to open, or save the tours beside your own.
  const own = custom('Night walk', names[3], 3)
  await page.evaluate(tour => localStorage.setItem('cascade.tours.v1', JSON.stringify([tour])), own)
  const pack = {
    pack: 1, title: 'Winter set', by: 'Ada', tours: [custom('Night walk', names[5]), custom('Second tour', names[6], 1)],
    favorites: [names[1], names[2]],
  }
  await button('Share or open').first().click()
  await page.getByRole('tab', { name: 'Open', exact: true }).click()
  await look(JSON.stringify(pack))
  await found.getByText('Made by Ada').waitFor()
  await shot('preview-wide')
  await button('Save tours and favorites').click()
  await status.getByText('Saved 2 tours. Find them under Tours. Added the favorite scenes to yours.').waitFor()
  const shelf = () => page.evaluate(() => JSON.parse(localStorage.getItem('cascade.tours.v1')).map(t => t.name))
  assert.deepEqual(await shelf(), ['Night walk (2)', 'Second tour', 'Night walk'])
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('cascade.scene-stars.v1'))), [names[1], names[2]])
  await button('Save tours and favorites').click()
  await status.getByText('You already have saved copies.').waitFor()
  assert.equal((await shelf()).length, 3)
  await page.getByRole('radio', { name: /Second tour/ }).check()
  await button('Open', page.locator('open-panel')).click()
  assert.equal(await app.evaluate(el => el.tour.tour.name), 'Second tour')
  await button('Back to mine').click()
  assert.equal(await app.evaluate(el => el.tour ?? null), null)
  assert.equal(await t.scene(), before)

  // Pick any tour to share, then a pack with other saved tours.
  assert.equal(await button('Share or open').count(), 1)
  await button('Share or open').click()
  assert.ok(await page.getByRole('radio', { name: /The current scene/ }).isChecked())
  const choice = page.getByRole('combobox', { name: 'Tour to share' })
  assert.equal(await choice.count(), 0)
  await page.getByRole('radio', { name: /A tour/ }).check()
  assert.equal(await choice.evaluate(el => el.selectedOptions[0].label), 'Night walk (2)')
  const tourName = await page.evaluate(() => window.catalog.tours[0].name)
  await choice.selectOption({ label: tourName })
  await shot('tour-wide')
  // The maker's name stays filled in until the page closes. The title does not.
  assert.deepEqual([await page.getByLabel('Title').inputValue(), await page.getByLabel('Made by').inputValue()], ['', 'Ada'])
  await page.getByLabel('Made by').fill('')
  await button('Copy link').click()
  await status.getByText('Link copied.').waitFor()
  assert.match(await page.evaluate(() => window.copied.at(-1)), /#t=\w+$/)
  await page.getByRole('radio', { name: /Several together/ }).check()
  await page.getByRole('checkbox', { name: /Night walk \(2\)/ }).check()
  await page.getByRole('checkbox', { name: /Favorite scenes/ }).check()
  assert.equal(await button('Copy link').count(), 0)
  await shot('pack-wide')
  await button('Share to Gist').click()
  await status.getByText(/waterfall-pack\.json/).waitFor()
  const made = JSON.parse(await page.evaluate(() => window.copied.at(-1)))
  assert.deepEqual([made.pack, made.scene.version, made.tours.map(t => t.name), made.favorites], [1, 1, ['Night walk (2)'], [names[1], names[2]]])
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.ok(await button('Share or open').evaluate(el => el.matches(':focus')), 'focus returns to the button')

  // While a tour plays, that tour comes first.
  await app.evaluate(el => el.playTour(window.catalog.tours[1]))
  await button('Share or open').click()
  assert.ok(await page.getByRole('radio', { name: /A tour/ }).isChecked())
  assert.equal(await choice.evaluate(el => el.selectedOptions[0].label), await page.evaluate(() => window.catalog.tours[1].name))
  await page.keyboard.press('Escape')
  await app.evaluate(el => el.stopTour())

  // A friend clicks a short link. The address stays until it is refused.
  const follow = hash => app.evaluate((el, hash) => {
    location.hash = hash
    return el.readLink()
  }, hash)
  await follow('#gist=' + id)
  await found.waitFor()
  assert.equal(await t.scene(), before)
  await button('Keep mine').click()
  assert.equal(new URL(page.url()).hash, '')
  for (const [reply, message] of [
    [{ status: 404 }, /There is no gist at this address/],
    [{ status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 600) } }, /GitHub limits how many gists.*Try again after/],
    [undefined, /GitHub could not be reached/],
    [{ body: { files: { 'a.txt': { truncated: false, content: 'hello' } } } }, /There is no WaterfallSim scene or tour in this gist/],
    [{ body: ' '.repeat(9 * 1024 * 1024) }, /larger than 8 MB/],
  ]) {
    gist[api] = reply
    await follow('#gist=' + id + '/x.json'.repeat(reply?.body?.files ? 0 : 1))
    await status.getByText(message).waitFor()
    assert.equal(await page.locator('open-panel textarea').inputValue(), page.url())
    await button('Close sharing').click()
    await page.evaluate(() => history.replaceState(null, '', '/'))
  }
  await shot('problem-wide')
  await follow('#gist=../../etc')
  await page.getByText(/Not a gist address/).waitFor()
  await button('Close sharing').click()

  // Links and files from before behave as they always did.
  await follow(new URL(link).hash)
  assert.equal(await dialog.isVisible(), false)
  assert.equal(await t.scene(), before)
  await follow('#p=lgc8c5')
  assert.equal(await dialog.isVisible(), false)
  assert.notEqual(await t.scene(), before)

  // Dropped and chosen files.
  await button('Share or open').first().click()
  await page.getByRole('tab', { name: 'Open', exact: true }).click()
  await page.locator('open-panel input[type=file]').setInputFiles('tests/fixtures/mix-v1.json')
  await found.getByText('Hidden Sanctuary').waitFor()
  await page.locator('open-panel .drop').evaluate((el, text) => {
    const dataTransfer = new DataTransfer()
    dataTransfer.items.add(new File([text], 'pack.json'))
    el.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }))
  }, JSON.stringify(pack))
  await found.getByText('Winter set').waitFor()
  await button('Close sharing').click()
  assert.deepEqual([...new Set(requests.map(r => new URL(r.url).origin))], ['https://api.github.com'])
  assert.deepEqual(t.errors, [])

  await t.context.close()

  const small = await openSharing(browser, script, phone, url => gist[url])
  const touch = small.page
  await touch.evaluate(tour => localStorage.setItem('cascade.tours.v1', JSON.stringify([tour])), own)
  await small.button('Open controls').click()
  await small.button('Share or open').first().click()
  await touch.screenshot({ path: '.cache/sharing/share-phone.png' })
  await small.button('Send…').click()
  await touch.waitForFunction(() => window.sent.length === 1)
  assert.match((await touch.evaluate(() => window.sent[0])).url, /#scene=1\./)
  await small.button('Share to Gist').click()
  await touch.getByLabel(/Paste its address here/).fill('https://gist.github.com/ada/' + id)
  await checkTargets(touch, 'share after gist')
  await touch.getByRole('radio', { name: /A tour/ }).check()
  await checkTargets(touch, 'tour')
  await touch.screenshot({ path: '.cache/sharing/tour-phone.png' })
  await touch.getByRole('radio', { name: /Several together/ }).check()
  await checkTargets(touch, 'pack')
  await touch.screenshot({ path: '.cache/sharing/pack-phone.png' })
  await touch.getByRole('tab', { name: 'Open', exact: true }).click()
  await touch.screenshot({ path: '.cache/sharing/open-phone.png' })
  await small.look(JSON.stringify({ ...pack, title: 'A long title that needs more than one line '.repeat(2), by: 'W'.repeat(40) }))
  await touch.locator('shared-contents h3').waitFor()
  await checkTargets(touch, 'preview')
  await touch.screenshot({ path: '.cache/sharing/preview-phone.png' })
  await small.button('Open', touch.locator('open-panel')).tap()
  await small.button('Back to mine').waitFor()
  await touch.screenshot({ path: '.cache/sharing/go-back-phone.png' })
  await small.button('Back to mine').tap()
  for (const width of [320, 667]) {
    await touch.setViewportSize({ width, height: width === 320 ? 568 : 375 })
    await small.app.evaluate(el => el.sharing.share())
    await checkTargets(touch, String(width))
    await touch.getByRole('tab', { name: 'Open', exact: true }).click()
    await checkTargets(touch, String(width))
    await small.button('Close sharing').click()
  }
  assert.deepEqual(small.errors, [])
  await small.context.close()
  console.log('Sharing window, gist answers, packs, short links and phone sizes passed')
}

/** The touch plan: 44 px targets, 16 px fields, nothing cut off sideways. */
async function checkTargets(page, label) {
  const problems = await page.locator('scene-sharing dialog').evaluate(dialog => {
    const found = [], box = dialog.getBoundingClientRect()
    if (dialog.scrollWidth > dialog.clientWidth) found.push('scrolls sideways')
    if (box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight) found.push('outside the screen')
    const visit = root => {
      for (const el of root.querySelectorAll('*')) {
        if (el.shadowRoot) visit(el.shadowRoot)
        if (!el.matches('button, input:not([type=file]), textarea, label:has(input[type=radio], input[type=checkbox])')) continue
        const { width, height, left, right } = el.getBoundingClientRect()
        if (!width || !height) continue
        const name = el.tagName + ' ' + (el.getAttribute('aria-label') ?? el.textContent.trim().slice(0, 24))
        if (left < box.left || right > box.right + 1) found.push(name + ' is cut off')
        if (el.matches('[type=radio], [type=checkbox]')) continue
        if (height < 43.5 || (width < 43.5 && !el.matches('input'))) found.push(`${name} is ${Math.round(width)} × ${Math.round(height)}`)
        if (el.matches('input, textarea') && parseFloat(getComputedStyle(el).fontSize) < 16) found.push(name + ' has small text')
      }
    }
    visit(dialog.getRootNode())
    return found
  })
  assert.deepEqual(problems, [], label)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await checkSharing(browser, await sharingFixture())
  } finally {
    await browser.close()
  }
}
