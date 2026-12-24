import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import { noShaderPictures } from './shader-pictures.mjs'
import { runParts } from './side-by-side.mjs'

const origin = 'https://cascade.test/'
const id = '0123456789abcdef0123456789abcdef'
const api = 'https://api.github.com/gists/' + id

/** The real app without a GPU. Every answer from GitHub is faked, and a
 * request to anywhere else fails the test. */
export async function sharingFixture() {
  const { outputFiles } = await build({
    plugins: [litStyles, noShaderPictures],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import { CascadeLab } from './src/main'
        import { parseTour, saveTour, tours } from './src/sim/tours'
        import { presets } from './src/sim/settings'
        import { entryCode, shareURL, tourURL } from './src/sim/share'
        class SharingFixture extends CascadeLab {
          firstUpdated() { this.canvas = this.renderRoot.querySelector('canvas') }
          mix(position) {
            this.lab.ready = true
            this.mix.open(9)
            this.lab.crossfader.seek(position)
            this.mix.sync()
            this.lab.ready = false
          }
        }
        customElements.define('sharing-fixture', SharingFixture)
        window.catalog = { tours, parseTour, saveTour, tourURL, entryCode, shareURL, names: presets.map(p => p.name) }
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

const sceneNames = page => page.evaluate(() => window.catalog.names)

async function checkSharing(browser, script) {
  await mkdir('.cache/sharing', { recursive: true })
  const gist = {}
  const t = await openSharing(browser, script, wide, url => gist[url])
  const { page, app, button, look, requests } = t
  const shot = name => page.screenshot({ path: `.cache/sharing/${name}.png` })
  const dialog = page.locator('scene-sharing dialog')
  const status = page.locator('scene-sharing [role=status]')
  const names = await sceneNames(page)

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

  // The window asks for no title or name. Nothing has been sent to anyone so far.
  await button('Share or open').first().click()
  assert.equal(await page.locator('share-panel input[type=text]').count(), 0)
  await button('Copy link').click()
  await page.waitForFunction(() => window.copied.length === 3)
  assert.equal(await page.evaluate(() => window.copied.at(-1)), link)
  await button('Share to Gist').click()
  await status.getByText(/^Copied\. On the GitHub page, paste it, name the file [a-z0-9-]+\.json and save\.$/).waitFor()
  const text = await page.evaluate(() => window.copied.at(-1))
  assert.ok(!('title' in JSON.parse(text)) && !('by' in JSON.parse(text)))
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
  const tabsBeforeDeniedCopy = await page.evaluate(() => window.pages.length)
  await page.evaluate(() => {
    window.refuseCopy = true
  })
  await button('Copy link').click()
  const manual = page.locator('manual-copy textarea')
  await manual.waitFor()
  assert.equal(await manual.inputValue(), link)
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

  // A greeting card: a tour, a message and nothing else on the screen.
  await button('Share or open').click()
  await page.getByRole('radio', { name: /A greeting card/ }).check()
  await choice.selectOption({ label: tourName })
  assert.ok(await button('Copy link').isDisabled(), 'no card without a message')
  assert.deepEqual([await button('Share to Gist').count(), await button('Save file').count()], [0, 0])
  await page.getByRole('textbox', { name: 'Message' }).fill('Merry Christmas, Mom')
  await shot('card-wide')
  await button('Copy link').click()
  await status.getByText('Link copied.').waitFor()
  const card = new URL(await page.evaluate(() => window.copied.at(-1))).hash
  assert.match(card, /^#card=1\.[\w-]+$/)
  // Show now opens it as it will open for someone else, and leads back.
  const cardOnScreen = () => app.evaluate(el => [el.tour?.tour.name, el.tour?.tour.intro?.text, el.hiddenUI, el.message])
  await button('Show now').click()
  await dialog.waitFor({ state: 'hidden' })
  await button('Show controls').waitFor()
  assert.equal(await button('Share or open').count(), 0)
  assert.deepEqual(await cardOnScreen(), [tourName, 'Merry Christmas, Mom', true, ''])
  await shot('card-shown-wide')
  await button('Back to mine').click()
  assert.deepEqual((await cardOnScreen()).slice(0, 3), [undefined, undefined, false])
  assert.equal(await t.scene(), before)
  // The card is still there to send, with the same link. Another tour takes the message along.
  await button('Share or open').click()
  assert.ok(await page.getByRole('radio', { name: /A greeting card/ }).isChecked())
  assert.equal(await page.getByRole('textbox', { name: 'Message' }).inputValue(), 'Merry Christmas, Mom')
  assert.equal(await choice.evaluate(el => el.selectedOptions[0].label), tourName)
  await button('Copy link').click()
  await status.getByText('Link copied.').waitFor()
  assert.equal(new URL(await page.evaluate(() => window.copied.at(-1))).hash, card)
  // The tour that plays still comes first for a tour link, whatever the card has.
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await app.evaluate(el => el.tours.play(window.catalog.tours[1]))
  await button('Share or open').click()
  assert.equal(await choice.evaluate(el => el.selectedOptions[0].label), tourName)
  await page.getByRole('radio', { name: /A tour/ }).check()
  assert.equal(await choice.evaluate(el => el.selectedOptions[0].label), await page.evaluate(() => window.catalog.tours[1].name))
  await page.getByRole('radio', { name: /A greeting card/ }).check()
  assert.equal(await choice.evaluate(el => el.selectedOptions[0].label), tourName)
  await app.evaluate(el => el.tours.stop())
  await choice.selectOption({ label: 'Night walk (2)' })
  assert.equal(await page.getByRole('textbox', { name: 'Message' }).inputValue(), 'Merry Christmas, Mom')
  await page.getByRole('textbox', { name: 'Message' }).fill('')
  assert.ok(await button('Copy link').isDisabled(), 'no card once the message is gone')
  await page.getByRole('radio', { name: /The current scene/ }).check()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })

  // While a tour plays, that tour comes first.
  await app.evaluate(el => el.tours.play(window.catalog.tours[1]))
  await button('Share or open').click()
  assert.ok(await page.getByRole('radio', { name: /A tour/ }).isChecked())
  assert.equal(await choice.evaluate(el => el.selectedOptions[0].label), await page.evaluate(() => window.catalog.tours[1].name))
  await page.keyboard.press('Escape')
  await app.evaluate(el => el.tours.stop())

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
  await follow(card)
  await button('Show controls').click()
  assert.deepEqual(await cardOnScreen(), [tourName, 'Merry Christmas, Mom', false, ''])
  await app.evaluate(el => el.tours.stop())
  // A damaged card changes nothing and says so, with the controls there.
  const kept = await t.scene()
  await follow('#card=1.zzzzzz')
  await page.getByText('This link is invalid or out of date.').first().waitFor()
  assert.deepEqual([await t.scene(), await app.evaluate(el => el.hiddenUI)], [kept, false])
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
  await touch.getByRole('radio', { name: /A greeting card/ }).check()
  await touch.getByRole('textbox', { name: 'Message' }).fill('Merry Christmas, Mom')
  await touch.screenshot({ path: '.cache/sharing/card-phone.png' })
  await checkTargets(touch, 'card')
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
  // A long title is cut short. Both buttons stay on the screen.
  await touch.setViewportSize({ width: 390, height: 844 })
  for (const width of [390, 320]) {
    await touch.setViewportSize({ width, height: 844 })
    await small.app.evaluate(el => el.sharing.share())
    await touch.getByRole('tab', { name: 'Open', exact: true }).click()
    await small.look(JSON.stringify({ ...custom('A tour with a name that is far too long for a phone '.repeat(2), names[3]) }))
    await small.button('Open', touch.locator('open-panel')).tap()
    for (const name of ['Back to mine', 'Keep the opened scene']) {
      const { x, width: size } = await small.button(name).boundingBox()
      assert.ok(x >= 0 && x + size <= width, `${name} spans ${x} to ${x + size} of ${width}`)
    }
    await touch.screenshot({ path: `.cache/sharing/go-back-long-${width}.png` })
    await small.button('Back to mine').tap()
  }
  assert.deepEqual(small.errors, [])
  await small.context.close()
  console.log('Sharing window, gist answers, packs, short links and phone sizes passed')
}

/** Opening one shared thing after another, with sound on or mid-transition,
 * must always lead back to exactly what the person had. */
async function checkWayBack(browser, script) {
  const t = await openSharing(browser, script, wide)
  const { app, button, page } = t
  const names = await sceneNames(page)
  const read = () => app.evaluate(el => ({
    scene: el.lab.index, flow: el.lab.settings.flow, level: el.lab.settings.audioLevel,
    sides: el.lab.crossfader && ['A', 'B'].map(side => el.lab.crossfader.slot(side).settings.audioLevel),
    tour: el.tour && [el.tour.tour.name, el.tour.position, el.tour.elapsedHold, el.tour.held],
  }))
  const change = patch => app.evaluate((el, patch) => el.setEdited({ ...el.editable, ...patch }), patch)
  const open = async text => {
    await button('Share or open').first().click()
    await page.getByRole('tab', { name: 'Open', exact: true }).click()
    await t.look(text)
    await button('Open', page.locator('open-panel')).click()
    await page.locator('scene-sharing dialog').waitFor({ state: 'hidden' })
  }
  const base = JSON.parse(await app.evaluate(el => el.lab.json()))
  const shared = (index, settings = {}, more = {}) => JSON.stringify({ ...base, preset: names[index], settings: { ...base.settings, ...settings }, ...more })

  // Own scene, then A and B as they came: one step leads to one's own scene.
  const bar = page.locator('go-back button')
  await change({ flow: 3.21 })
  const mine = await read()
  await open(shared(4, { flow: 5 }))
  await open(shared(7, { flow: 6 }))
  assert.equal((await read()).scene, 7)
  await button('Back to mine').click()
  assert.deepEqual(await read(), mine)
  assert.equal(await bar.count(), 0)
  // The way back stays through every edit, scene, tour and A/B mix, until it
  // is used or closed.
  const work = {
    volume: el => el.setEdited({ ...el.editable, audioLevel: 34 }),
    edit: el => el.setEdited({ ...el.editable, flow: 5.55 }),
    load: el => el.load(12),
    tour: el => el.tours.play(window.catalog.tours[1]),
    mix: el => el.mix(0),
  }
  for (const [name, act] of Object.entries(work)) {
    await open(shared(4, { flow: 5 }))
    await app.evaluate(act)
    await app.evaluate(el => el.sharing.updateComplete)
    assert.equal(await bar.count(), 2, name)
    await button('Back to mine').click()
    assert.deepEqual(await read(), mine, name)
  }
  // Opening something else never costs the person work: the step then leads
  // to what they changed or made. Their volume alone is no such work, nor is
  // anything they only looked at.
  Object.assign(work, {
    'looping tour': el => {
      el.tours.play(window.catalog.tours[1])
      el.tours.follow({ ...el.tour.tour, loop: !el.tour.tour.loop })
    },
    'saved tour': el => {
      const { parseTour, saveTour, tours } = window.catalog
      const tour = parseTour(JSON.stringify({ ...tours[1], name: 'Kept' }))
      localStorage.setItem('cascade.tours.v1', saveTour(null, tour))
      el.tours.play(tour)
    },
    'scene from the book': el => el.visitScene({ detail: { index: 12, elevation: 21 } }),
    remix: el => el.shuffle({ detail: { remix: true, strength: 0.2, tilt: 0, shape: 1 } }),
  })
  const made = {
    edit: work.edit,
    'edited gallery scene': el => {
      el.load(12)
      el.setEdited({ ...el.editable, flow: 5.55 })
    },
    'moved nozzle': el => {
      const { lab } = el, point = lab.camera.target.clone()
      el.load(12)
      lab.settings = { ...lab.settings, pourLocked: true }
      lab.drag = { action: 'Pour', point, x: 0, y: 0 }
      lab.position = () => ({ point })
      lab.sim.pourAt = point
      lab.up({ type: 'pointerup', pointerId: 1, clientX: 0, clientY: 0 })
      delete lab.position
    },
    'remixed edit': el => {
      el.setEdited({ ...el.editable, flow: 5.55 })
      el.shuffle({ detail: { remix: true, strength: 0.2, tilt: 0, shape: 1 } })
    },
    'unsaved tour': el => el.tours.play({ ...window.catalog.tours[1], name: 'Draft' }),
    'open blend': el => el.mix(0.4),
    'applied blend': el => {
      el.mix(0.4)
      el.mix.finish('apply')
    },
    'blend stored on one side': el => {
      el.mix(0.4)
      el.lab.crossfader.capture('B')
      el.mix.sync()
    },
  }
  for (const [name, act] of [...Object.entries(work), ...Object.entries(made)]) {
    await open(shared(4, { flow: 5 }))
    await app.evaluate(act)
    const now = await read()
    await open(shared(7, { flow: 6 }))
    await button('Back to mine').click()
    assert.deepEqual(await read(), name in made ? now : mine, name)
    await app.evaluate((el, flow) => {
      el.load(el.lab.index)
      el.setEdited({ ...el.editable, flow })
    }, 3.21)
    await app.evaluate((el, index) => {
      el.lab.index = index
    }, mine.scene)
  }
  await app.evaluate((el, index) => el.load(index), mine.scene)
  // Keeping an opened scene makes it one's own.
  await open(shared(4))
  await button('Keep the opened scene').click()
  await open(shared(7))
  await button('Back to mine').click()
  assert.equal((await read()).scene, 4)

  // With sound on the listener's volume stays, on both sides of a mix.
  await change({ audioLevel: 10 })
  const slot = index => ({ preset: names[index], patch: { audioLevel: 100 } })
  const mix = { a: slot(7), b: slot(8), position: 0.5, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false }
  const loud = [shared(7, { audioLevel: 100 }), shared(7, { audioLevel: 100 }, { crossfader: mix })]
  const quiet = await read()
  await open(loud[0])
  assert.equal((await read()).level, 100, 'with sound off the scene arrives as it was saved')
  await button('Back to mine').click()
  await app.evaluate(el => Object.defineProperty(el.lab.audio, 'enabled', { configurable: true, get: () => true }))
  for (const text of loud) {
    await open(text)
    const now = await read()
    assert.deepEqual([now.level, now.sides ?? null], [10, text === loud[1] ? [10, 10] : null])
    await button('Back to mine').click()
    assert.deepEqual(await read(), quiet)
  }
  for (const text of loud) {
    await button('Share or open').first().click()
    const link = await app.evaluate(async (el, text) => window.catalog.shareURL(text, location.href), text)
    await button('Close sharing').click()
    await app.evaluate((el, hash) => {
      location.hash = hash
      return el.readLink()
    }, new URL(link).hash)
    const now = await read()
    assert.deepEqual([now.scene, now.level, now.sides ?? null], [7, 10, text === loud[1] ? [10, 10] : null])
    await app.evaluate(el => {
      el.tours.reset()
      history.replaceState(null, '', '/')
    })
  }
  // One's own mix comes back with each side at its own level.
  const uneven = { ...mix, a: { ...slot(4), patch: { audioLevel: 10 } }, b: { ...slot(5), patch: { audioLevel: 40 } }, position: 0 }
  await app.evaluate((el, text) => el.lab.applyScene(text), shared(4, { audioLevel: 10 }, { crossfader: uneven }))
  await open(loud[1])
  await button('Back to mine').click()
  assert.deepEqual((await read()).sides, [10, 40])
  await app.evaluate(el => el.tours.reset())

  // Opening something during a fade brings the tour back at the stop on screen.
  const tour = { name: 'Fades', loop: true, cues: [3, 6, 9].map(i => ({ scene: names[i], hold: 6, mode: 'Fade', out: 1, in: 1 })) }
  for (const [start, share, expected] of [[0, 0.25, [0, 6]], [0, 0.75, [1, 0]], [2, 0.75, [0, 0]]]) {
    await app.evaluate((el, [tour, start, share]) => {
      el.tours.play(tour)
      el.tours.jumpTo(start)
      for (let i = 0; i < 6 * 20 + share * 2 * 20; i++) el.tours.advance(0.05)
    }, [tour, start, share])
    const { scene } = await read()
    await open(shared(12))
    await button('Back to mine').click()
    const now = await read()
    assert.equal(now.scene, scene)
    assert.deepEqual(now.tour, ['Fades', ...expected, false], `${start} at ${share}`)
    await app.evaluate(el => el.tours.stop())
  }
  // Skipping ahead passes over a stop that never reaches the screen.
  await app.evaluate((el, tour) => {
    el.tours.play(tour)
    el.tours.leaveFor(2)
    el.tours.loading = undefined
    for (let i = 0; i < 5; i++) el.tours.advance(0.05)
  }, tour)
  assert.equal((await read()).scene, 3)
  await open(shared(12))
  await button('Back to mine').click()
  assert.deepEqual([(await read()).scene, ...(await read()).tour.slice(0, 2)], [3, 'Fades', 0])
  assert.deepEqual(t.errors, [])
  await t.context.close()
}

/** Links, long sessions, repeated scenes and mapped volume on the way back. */
const steps = (names) => {
  const mapped = { routes: { audioLevel: 1 }, routeRanges: { audioLevel: { 1: { min: 100, max: 100, scale: 1, curve: 1 } } } }
  const stop = (index, settings, more) => ({ scene: names[index], hold: 6, mode: 'Cut', out: 0, in: 0, ...more, ...(settings ? { settings } : {}) })
  const gistOf = content => ({ files: { 'a.json': { truncated: false, content } } })
  return {
    async 'a direct link'({ open, follow, back, edit, flow, page, shared, link }) {
      await edit({ flow: 3.21 })
      await open(shared(4, { flow: 5 }))
      await edit({ flow: 5.55 })
      await follow(await link(shared(7, { flow: 6 })))
      assert.deepEqual(await flow(), [7, 6])
      await back('Back to mine')
      assert.deepEqual(await flow(), [4, 5.55])
      await follow('#t=' + await page.evaluate(() => window.catalog.entryCode(window.catalog.tours[0].name)))
      await back('Back to mine')
      assert.deepEqual(await flow(), [4, 5.55])
      // A link followed first of all leads back as well. The address then no
      // longer names it: it can be followed again, and a reload skips it.
      await follow(await link(shared(7, { flow: 6 })))
      await back('Back to mine')
      assert.deepEqual(await flow(), [4, 5.55])
      assert.equal(await page.evaluate(() => location.hash), '')
    },
    /** Reads the gain that carries the master volume to the speakers, all the
     * way through each entrance. Nothing shared may lift it past the slider. */
    async 'the volume at every entrance'(t) {
      const { app, page, button, open, follow, back, edit, shared, link } = t
      await edit({ audioLevel: 10, audioResponse: 0, routes: {}, macroMap: [] })
      const base = await app.evaluate(el => el.lab.settings)
      const loud = { ...base, audioLevel: 100, ...mapped }
      const tour = (name, exit = {}) => ({ name, loop: true, cues: [
        { ...stop(7, { ...base, ...mapped }, exit), hold: 1 }, { ...stop(8, loud), hold: 1 }] })
      const slot = { preset: names[7], patch: { $mix: 1, audioLevel: 100, audioResponse: 0, ...mapped } }
      const mix = { a: slot, b: slot, position: 0.5, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false }
      const macroMap = Array.from({ length: 8 }, (_, i) => ({ label: 'M' + i, targets: i ? [] : [{ key: 'audioLevel', low: 100, high: 100, home: 100, at: 50, curve: 1 }] }))
      await button('Share or open').first().click()
      await button('Close sharing').click()
      await app.evaluate(async el => {
        const { audio } = el.lab
        await audio.resume()
        // Nothing is drawn here. Tours still flow in, and wait for no landscape.
        el.lab.ready = true
        window.peak = 0
        window.play = () => {
          if (!audio.enabled) return
          audio.update(17, 1, false, el.lab.live, 0, undefined, el.lab.crossfader)
          for (const deck of audio.studio.voices) if (deck) window.peak = Math.max(window.peak, deck.output.gain.value / 0.014)
        }
        setInterval(window.play, 15)
        window.run = async seconds => {
          for (let i = 0; i < seconds * 20; i++) {
            el.tours.loading = undefined
            el.tours.advance(0.05)
            window.play()
            if (i % 4 === 0) await new Promise(done => setTimeout(done, 15))
          }
        }
      })
      const run = seconds => app.evaluate((_, seconds) => window.run(seconds), seconds)
      const louder = []
      const listen = async (name, enter, slider = 10) => {
        await page.evaluate(() => {
          window.peak = 0
        })
        await enter()
        await page.waitForTimeout(350)
        const [peak, shown] = await app.evaluate(el => [window.peak, el.editable.audioLevel])
        if (peak < 1) louder.push(`${name}: nothing played`)
        if (peak > slider + 0.1 || shown > slider) louder.push(`${name}: played at ${peak.toFixed(1)}, slider shows ${shown}`)
        await app.evaluate(async (el, base) => {
          await el.lab.audio.resume()
          el.sharing.settle()
          el.load(el.lab.index)
          el.setEdited({ ...base })
          history.replaceState(null, '', '/')
        }, base)
        await page.waitForTimeout(350)
      }
      const mute = () => app.evaluate(el => el.sound())
      const unmute = mute
      const paste = text => open(typeof text === 'string' ? text : JSON.stringify(text))

      await listen('paste, scene', () => paste(shared(7, loud)))
      await listen('paste, macro', () => paste(shared(7, { ...loud, routes: { macro1: 1 }, routeRanges: {}, macroMap })))
      await listen('paste, A/B mix', () => paste(shared(7, loud, { crossfader: mix })))
      await listen('paste, tour', async () => {
        await paste(tour('Pasted'))
        await run(3)
      })
      await listen('file', async () => {
        await button('Share or open').first().click()
        await page.getByRole('tab', { name: 'Open', exact: true }).click()
        await page.locator('open-panel input[type=file]').setInputFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(shared(7, loud)) })
        await button('Open', page.locator('open-panel')).click()
        await page.locator('scene-sharing dialog').waitFor({ state: 'hidden' })
      })
      await listen('gist', async () => {
        t.gist.body = gistOf(JSON.stringify(tour('Gist')))
        await paste('https://gist.github.com/ada/' + id)
        await run(3)
      })
      await listen('scene link', async () => follow(await link(shared(7, loud))))
      await listen('tour link', async () => {
        await follow(new URL(await page.evaluate(tour => window.catalog.tourURL(tour, 'https://cascade.test/'), tour('Linked'))).hash)
        await run(3)
      })
      await listen('Present', async () => {
        await paste(tour('Shown'))
        await app.evaluate(el => {
          el.tours.play(structuredClone(el.tour.tour), true)
          el.tour.toggleHold()
        })
        await run(6)
      })
      await listen('loop', async () => {
        await paste(tour('Round', { mode: 'Soft morph', out: 0.5, in: 0.5 }))
        await run(8)
      })
      await listen('Next, pressed quickly', async () => {
        const next = tour('Skips', { mode: 'Fade', out: 1, in: 1 })
        await paste({ ...next, cues: [...next.cues, ...next.cues] })
        await app.evaluate(el => {
          for (let i = 0; i < 3; i++) el.tours.step(1)
          el.tours.loading = undefined
        })
        await run(3)
      })
      for (const mode of ['Fade', 'Soft morph', 'Cut']) await listen(`sound switched on during a ${mode}`, async () => {
        await mute()
        await paste(tour('Late', { mode, out: 4, in: 4 }))
        await run(2)
        await unmute()
        await run(9)
      })
      await listen('Back to a shared scene', async () => {
        await mute()
        await paste(shared(7, loud))
        await button('Keep the opened scene').click()
        await paste(shared(8, { ...base, ...mapped }))
        await unmute()
        await back('Back to mine')
      })
      await listen('restore after an update', async () => {
        await paste(tour('Kept'))
        await app.evaluate(el => {
          const text = el.session()
          el.tours.reset()
          el.restoreSession(text)
        })
        await run(3)
      })
      // The person's own slider still goes wherever they move it, and Back
      // returns to their own scene at the level they had.
      await listen('own slider', async () => {
        await app.evaluate(el => el.change({ detail: { audioLevel: 60 } }))
        await page.waitForTimeout(400)
        assert.ok(await page.evaluate(() => window.peak) > 50)
        await paste(shared(7, loud))
        await app.evaluate(el => el.change({ detail: { audioLevel: 20 } }))
        await back('Back to mine')
        assert.equal(await app.evaluate(el => el.lab.settings.audioLevel), 60)
      }, 60)
      // One's own and built-in tours and scenes follow their mappings, also
      // right after something shared.
      const free = async () => assert.ok(await page.evaluate(() => window.peak) > 90)
      await listen('Scene JSON window', async () => {
        await app.evaluate((el, text) => {
          let apply
          const { open } = el.studio
          el.studio.open = (_mode, _text, done) => {
            apply = done
          }
          el.open('json')
          el.studio.open = open
          apply(text)
        }, shared(7, loud, { crossfader: mix }))
        await page.waitForTimeout(400)
        await free()
      }, 100)
      // A file picked there is someone else's.
      await listen('Scene JSON window, a file', async () => {
        await app.evaluate(el => el.open('json'))
        await page.locator('scene-studio input[type=file]').setInputFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(shared(7, loud, { crossfader: mix })) })
        await page.locator('scene-studio').getByText('Loaded a.json').waitFor()
        await button('Apply', page.locator('scene-studio')).click()
      })
      for (const [name, start] of [['saved tour, Play', 'startFromLibrary'], ['tour in the editor', 'cue']]) await listen(name, async () => {
        await paste(shared(7, loud))
        await app.evaluate((el, [tour, start]) => el.tours[start]({ detail: tour }), [tour('Saved'), start])
        // The shared scene keeps its limit until it is off the screen.
        await run(0.5)
        assert.ok(await app.evaluate(el => el.tour.entering))
        const leaving = await page.evaluate(() => window.peak)
        if (leaving > 10.1) louder.push(`${name}, on the way in: played at ${leaving.toFixed(1)}`)
        await run(6)
        await free()
      }, 100)
      await listen('a random tour', async () => {
        await paste(tour('First'))
        await app.evaluate((el, next) => el.tours.playNext(next), tour('Next'))
        const there = () => app.evaluate(el => el.tour.tour.name === 'Next' && !el.tour.entering)
        let leaving = 0
        for (let i = 0; i < 24 && !await there(); i++) {
          leaving = await page.evaluate(() => window.peak)
          await run(0.5)
        }
        assert.ok(await there())
        if (leaving > 10.1) louder.push(`a random tour, on the way in: played at ${leaving.toFixed(1)}`)
        await run(0.8)
        await free()
      }, 100)
      // So do the mappings a person makes in a scene from the gallery.
      await listen('own mapping', async () => {
        await app.evaluate(el => el.load(12))
        await edit({ ...mapped, audioLevel: 10, audioResponse: 0 })
        await page.waitForTimeout(400)
        assert.ok(await page.evaluate(() => window.peak) > 90)
      }, 100)
      // That level does not carry over into what is opened next.
      const late = await app.evaluate(async (el, [mine, text]) => {
        el.load(12)
        el.setEdited({ ...el.editable, ...mine })
        await new Promise(done => setTimeout(done, 400))
        const { studio } = el.lab.audio, level = () => studio.voices[studio.active].output.gain.value / 0.014
        const before = level()
        el.sharing.open({ title: 'Loud', scene: text })
        window.play()
        const from = studio.ctx.currentTime
        while (studio.ctx.currentTime < from + 0.04) await new Promise(done => setTimeout(done, 2))
        return [before, level()]
      }, [{ ...mapped, audioLevel: 10, audioResponse: 0 }, shared(7, loud)])
      if (late[0] < 90 || late[1] > 10.5) louder.push(`after one's own loud scene: ${late}`)
      assert.deepEqual(louder, [])
    },
    async 'the flash warning at every entrance'(t) {
      const { app, page, button } = t
      const flash = { name: 'White', loop: true, cues: [0, 1].map(() => ({ ...stop(3), hold: 1, cutFlash: 100, cutRelease: 0.3 })) }
      const text = JSON.stringify(flash)
      t.gist.body = gistOf(text)
      const url = await page.evaluate(tour => window.catalog.tourURL(tour, 'https://cascade.test/'), flash)
      const panel = page.locator('open-panel')
      const missing = []
      for (const [name, enter] of Object.entries({
        paste: () => t.look(text),
        link: () => t.look(url),
        gist: () => t.look('https://gist.github.com/ada/' + id),
        pack: () => t.look(JSON.stringify({ pack: 1, tours: [flash] })),
        file: () => panel.locator('input[type=file]').setInputFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(text) }),
      })) {
        await button('Share or open').first().click()
        await page.getByRole('tab', { name: 'Open', exact: true }).click()
        await enter()
        await panel.getByText('White').first().waitFor()
        if (!await panel.getByText('Flashes').count()) missing.push(name)
        await button('Close sharing').click()
      }
      // Play and Present in Tours share one preview, which follows the loop switch.
      const label = loop => page.evaluate(async tour => {
        const preview = Object.assign(document.createElement('tour-preview'), { tour })
        document.body.append(preview)
        await preview.updateComplete
        const found = !!preview.shadowRoot.querySelector('.warning')
        preview.remove()
        return found
      }, { ...flash, loop, cues: flash.cues.slice(0, 1) })
      if (!await label(true)) missing.push('Tours')
      assert.equal(await label(false), false)
      // Either side of the A/B mixer.
      const routed = { depthA: 50, lightning: 0, routes: { lightning: 1 } }
      const side = { preset: names[3], patch: { $mix: 1, ...routed } }
      await t.open(t.shared(3, routed, { crossfader: { a: side, b: side, position: 0, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false } }))
      await app.evaluate(el => el.updateComplete)
      if (!await page.locator('scene-crossfader').getByText('Flashes').count()) missing.push('A/B mixer')
      assert.deepEqual(missing, [])
    },
    async 'Share beside a long saved tour'({ app, open, page, button }) {
      const text = JSON.stringify({ name: 'Long', loop: true, format: 2, shots: Array.from({ length: 2000 }, (_, i) => ({ ...stop(3 + i % 2), patch: { $mix: 1, flow: 1 + i / 1000 } })) })
      await page.evaluate(text => localStorage.setItem('cascade.tours.v1', window.catalog.saveTour(null, window.catalog.parseTour(text))), text)
      await open(text)
      await page.evaluate(() => {
        window.longest = 0
        const write = JSON.stringify
        JSON.stringify = (...args) => {
          const text = write(...args)
          window.longest = Math.max(window.longest, text?.length ?? 0)
          return text
        }
      })
      await button('Share or open').first().click()
      await page.locator('share-panel').waitFor()
      const longest = await page.evaluate(() => window.longest)
      assert.ok(longest < 2e6, `opening Share wrote ${longest} characters at once`)
      assert.equal(await app.evaluate(el => el.sharing.shadowRoot.querySelector('share-panel').playing.length), 0, 'the saved copy is recognized')
    },
    async 'a tour that flowed into another'({ app, open, back, edit, flow, shared }) {
      const tour = (name, ...scenes) => ({ name, loop: true, cues: scenes.map(index => ({ ...stop(index), hold: 1 })) })
      const run = seconds => app.evaluate((el, seconds) => {
        for (let i = 0; i < seconds * 20; i++) {
          el.tours.loading = undefined
          el.tours.advance(0.05)
        }
        const { tour, position, elapsedHold, follow } = el.tour
        return [tour.name, position, Math.round(elapsedHold * 100) / 100, follow?.tour.name]
      }, seconds)
      await edit({ flow: 3.21 })
      await open(JSON.stringify(tour('Opened', 3, 6)))
      await app.evaluate((el, next) => el.tours.playNext(next), { ...tour('Next', 8, 12), loop: false, after: {} })
      const first = await run(6.5)
      assert.ok(first[3], 'a random tour waits')
      assert.deepEqual(first.slice(0, 3), ['Next', 1, 0.5])
      await open(shared(7, { flow: 6 }))
      assert.deepEqual(await flow(), [7, 6])
      await back('Back to mine')
      assert.equal((await flow())[0], 12)
      const again = await run(0.2)
      assert.deepEqual(again.slice(0, 3), ['Next', 1, 0.7])
      assert.equal((await run(4))[0], again[3])
    },
    async 'a tour named Showcase'({ app, open, back, shared }) {
      await app.evaluate((el, tour) => el.tours.play(tour), { name: 'Showcase', loop: true, cues: [stop(3), stop(6)] })
      await open(shared(12))
      await back('Back to mine')
      assert.equal(await app.evaluate(el => el.tour?.tour.name), 'Showcase')
    },
    async 'clocks at their limit'({ app, open, back, edit, flow, base, shared }) {
      await edit({ flow: 3.21 })
      await open(shared(4, {}, { physics: { ...base.physics, signalTime: 1e6, time: 1e6, paused: false }, camera: { ...base.camera, clock: 1e6, arrival: 1e6 } }))
      await edit({ flow: 5.55 })
      await app.evaluate(({ lab }) => {
        const { sim, camera } = lab
        lab.settings = { ...lab.settings, lfoClock: { ...lab.settings.lfoClock, triggers: lab.settings.lfoClock.triggers.map(() => 1e6 + 1) } }
        for (const [clocks, key] of [[sim, 'signalTime'], [sim, 'time'], [camera, 'clock'], [camera, 'arrival']]) clocks[key] += 1
      })
      await open(shared(7))
      await back('Back to mine')
      assert.deepEqual(await flow(), [4, 5.55])
    },
    async 'a step that cannot be restored'({ app, open, back, flow, page, shared }) {
      // Nothing to go to leaves everything as it is, the button included.
      await app.evaluate(el => {
        // A camera that has turned for weeks can be saved. One that is nowhere cannot.
        el.lab.camera.yaw = NaN
      })
      await open(shared(7))
      await back('Back to mine')
      assert.equal((await flow())[0], 7)
      assert.equal(await page.locator('go-back button').count(), 2)
    },
    async 'copies of one scene'({ app, open, back, shared }) {
      const base = await app.evaluate(el => el.lab.settings)
      const cues = [[1, 9], [2, 3], [3, 5], [4, 6]].map(([flow, hold]) => ({ ...stop(3, { ...base, flow }), hold }))
      await app.evaluate((el, cues) => {
        el.tours.play({ name: 'Copies', loop: true, cues })
        for (let i = 0; i < 40; i++) el.tours.advance(0.05)
        el.tours.leaveFor(2)
      }, cues)
      await open(shared(12))
      await back('Back to mine')
      const now = await app.evaluate(el => [el.tour.position, el.lab.settings.flow, Math.round(el.tour.elapsedHold * 100) / 100])
      assert.deepEqual(now, [0, 1, 2])
    },
    async 'Reset all'({ app, open, back, edit, shared }) {
      const original = () => app.evaluate(async el => {
        await el.updateComplete
        return el.loadedScene.flow
      })
      await edit({ flow: 3.21 })
      await open(shared(4, { flow: 5 }))
      assert.equal(await original(), 5)
      await edit({ flow: 5.55 })
      await open(shared(7, { flow: 6 }))
      await back('Back to mine')
      assert.equal(await original(), 5)
      const side = (index, flow) => ({ preset: names[index], patch: { $mix: 1, flow } })
      await open(shared(4, { flow: 5 }, { crossfader: { a: side(4, 5), b: side(5, 7), position: 0, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false } }))
      assert.equal(await original(), 5)
      await app.evaluate(el => el.setEdited({ ...el.editable, flow: 5.5 }))
      await open(shared(7))
      await back('Back to mine')
      assert.equal(await original(), 5)
      // The side nobody has looked at yet keeps the sender's settings too.
      await app.evaluate(el => {
        el.lab.crossfader.seek(1)
        el.mix.sync()
      })
      assert.equal(await original(), 7)
    },
    async 'the tour library'({ app, page }) {
      const base = await app.evaluate(el => el.lab.settings)
      const quiet = { ...base, lightning: 0 }
      const show = settings => page.evaluate(async cues => {
        const preview = document.createElement('tour-preview')
        let started = 0
        Object.assign(preview, { tour: { name: 'T', loop: true, cues }, renderer: () => (started++, () => {}) })
        document.body.append(preview)
        await preview.updateComplete
        await new Promise(done => setTimeout(done, 400))
        const label = !!preview.shadowRoot.querySelector('.warning')
        preview.remove()
        return [label, started]
      }, [stop(3, settings), stop(3, quiet)])
      assert.deepEqual(await show(quiet), [false, 1])
      assert.deepEqual(await show({ ...quiet, routes: { lightning: 1 }, depthA: 50 }), [true, 0])
    },
    async 'a long tour'({ app, open, back, page, shared }) {
      const text = JSON.stringify({ name: 'Long', loop: true, format: 2, shots: Array.from({ length: 2000 }, (_, i) => ({ ...stop(3 + i % 2), patch: { $mix: 1, flow: 1 + i / 1000 } })) })
      await app.evaluate((el, text) => el.tours.play(window.catalog.parseTour(text)), text)
      await page.evaluate(() => {
        window.longest = 0
        const write = JSON.stringify
        JSON.stringify = (...args) => {
          const text = write(...args)
          window.longest = Math.max(window.longest, text?.length ?? 0)
          return text
        }
      })
      await open(shared(7))
      await back('Back to mine')
      assert.deepEqual(await app.evaluate(el => [el.tour?.tour.cues.length, el.tour?.tour.cues[1999].settings.flow]), [2000, 2.999])
      const longest = await page.evaluate(() => window.longest)
      assert.ok(longest < 1e6, `going back wrote ${longest} characters at once`)
    },
  }
}

/** One of the steps, on a page of its own. */
async function checkStep(browser, script, name) {
  const gist = {}
  const t = await openSharing(browser, script, wide, url => (url === api && gist.body ? { body: gist.body } : undefined))
  const { app, page, button } = t
  const names = await sceneNames(page)
  const base = JSON.parse(await app.evaluate(el => el.lab.json()))
  const tools = {
    ...t, base, gist,
    edit: patch => app.evaluate((el, patch) => el.setEdited({ ...el.editable, ...patch }), patch),
    flow: () => app.evaluate(el => [el.lab.index, el.lab.settings.flow]),
    back: name => button(name).click(),
    shared: (index, settings = {}, more = {}) => JSON.stringify({ ...base, preset: names[index], settings: { ...base.settings, ...settings }, ...more }),
    link: text => app.evaluate(async (el, text) => new URL(await window.catalog.shareURL(text, location.href)).hash, text),
    follow: hash => app.evaluate(async (el, hash) => {
      history.replaceState(null, '', hash)
      await el.readLink(new HashChangeEvent('hashchange'))
    }, hash),
    async open(text) {
      await button('Share or open').first().click()
      await page.getByRole('tab', { name: 'Open', exact: true }).click()
      await t.look(text)
      await button('Open', page.locator('open-panel')).click()
      await page.locator('scene-sharing dialog').waitFor({ state: 'hidden' })
    },
  }
  page.setDefaultTimeout(8000)
  await steps(names)[name](tools)
  assert.deepEqual(t.errors, [])
  await t.context.close()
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

/** The checks of sharing. None needs another, but nothing may run beside the
 * `sound`: it listens to the volume as it plays. */
export async function sharingChecks() {
  const script = await sharingFixture()
  const { 'the volume at every entrance': sound, ...others } = Object.fromEntries(Object.keys(steps([]))
    .map(name => [name, browser => checkStep(browser, script, name)]))
  return {
    sound: { 'the volume at every entrance': sound },
    others: {
      'the sharing window': browser => checkSharing(browser, script),
      'the way back': browser => checkWayBack(browser, script),
      ...others,
    },
  }
}

// Name some checks to run only those.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const wanted = process.argv.slice(2)
  const only = checks => Object.fromEntries(Object.entries(checks).filter(([name]) => !wanted.length || wanted.includes(name)))
  const { sound, others } = await sharingChecks()
  await runParts({ alone: only(sound), sideBySide: only(others) })
}
