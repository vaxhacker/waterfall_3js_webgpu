// Package the real Share and scene library UI without starting a renderer.
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { communityPages } from '../build/community.mjs'
import { launchChrome } from '../tests/launch-chrome.mjs'
import { sharingFixture } from '../tests/sharing-window.mjs'

const script = await sharingFixture()
const html = `<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"></head>
  <body style="margin:0;height:100vh"><sharing-fixture></sharing-fixture></body></html>`
const { standaloneHTML, hostedHTML } = communityPages(html, {
  WATERFALL_COMMUNITY_API: 'https://metadata.test/v1',
  WATERFALL_TURNSTILE_SITEKEY: 'unit-key',
})
const hosted = 'https://waterfall.test/'
const tmp = await mkdtemp(join(process.env.TMPDIR, 'community-offline-'))
const file = join(tmp, 'offline.html')
const button = (root, name) => root.getByRole('button', { name, exact: true })

async function copyScene(page) {
  await button(page, 'Share or open').first().click()
  await page.evaluate(() => { window.copied = null })
  await button(page, 'Copy link').click()
  await page.locator('share-panel').getByText('Link copied.', { exact: true }).waitFor()
  const url = new URL(await page.evaluate(() => window.copied))
  assert.equal(url.protocol, 'https:')
  assert.match(url.hash, /^#scene=1\./)
  return url.href
}

async function check(browser, edition, body) {
  const fileEdition = edition === 'file'
  const enabled = edition !== 'unconfigured'
  const address = fileEdition ? pathToFileURL(file).href : hosted
  const context = await browser.newContext({
    serviceWorkers: 'block', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
  })
  const requests = [], errors = []
  try {
    // Keep navigator.onLine true. The file itself has to rule out all service traffic.
    await context.route('**/*', route => {
      const request = route.request(), url = request.url()
      if (request.isNavigationRequest() && url === address)
        return fileEdition ? route.continue() : route.fulfill({ contentType: 'text/html', body })
      if (/^(blob|data):/.test(url)) return route.continue()
      requests.push(`${request.method()} ${url}`)
      return route.abort()
    })
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: {
        async writeText(text) { window.copied = text },
      } })
    })
    await page.goto(address, { timeout: 60000 })
    if (!fileEdition) await page.addScriptTag({ content: script })
    const app = page.locator('sharing-fixture')
    await app.evaluate(async el => {
      await el.updateComplete
      const style = document.createElement('style')
      style.textContent = '.loading{display:none}'
      el.shadowRoot.append(style)
    })

    const before = await copyScene(page)
    const community = page.getByRole('tab', { name: 'Community', exact: true })
    assert.equal(await community.count(), Number(enabled))
    if (fileEdition) {
      assert.equal(await button(page, 'Publish to Community').count(), 0)
      await community.click()
      const panel = page.locator('community-panel')
      await panel.getByRole('status').filter({ hasText: /offline edition.*open Waterfall online/i }).waitFor()
      assert.equal(await panel.locator('.save, input, iframe, .tile').count(), 0)
    } else if (!enabled) {
      assert.equal(await button(page, 'Publish to Community').count(), 0)
      assert.equal(await app.evaluate(el => el.sharing.follow('#community=pub-' + crypto.randomUUID())), false)
    }
    await button(page, fileEdition ? 'Close scene library' : 'Close sharing').click()

    // Even with a configured service, rating a built-in changes only local stars.
    await app.locator('header.top button.scene').click()
    const library = app.locator('preset-browser')
    const name = await library.locator('aside .detail-name h4').textContent()
    assert.equal(await button(library, 'Community').count(), Number(enabled))
    await library.locator('aside star-rating').first().getByRole('radio', { name: '4 stars' }).click()
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('cascade.scene-ratings.v1'))),
      { [name]: { overall: 4 } })
    assert.equal(await library.locator('community-stars').count(), 0)
    await button(library, 'Close scene library').click()
    assert.equal(await copyScene(page), before, 'personal stars must stay out of shared links')
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('waterfallsim.community.'))), [])
  } finally {
    await context.close()
  }
  assert.deepEqual(requests, [], edition + ' made unexpected requests')
  assert.deepEqual(errors, [])
  console.log('PASS', edition, 'Share, private preset ratings and no network requests')
}

let browser
try {
  const inline = script.replaceAll(/<\/script/gi, '<\\/script')
  await writeFile(file, standaloneHTML.replace('</body>', () => `<script>${inline}</script></body>`))
  browser = await launchChrome({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
    args: ['--disable-gpu', '--mute-audio', '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND'],
  })
  await check(browser, 'file')
  await check(browser, 'unconfigured', communityPages(html, {}).hostedHTML)
  await check(browser, 'configured', hostedHTML)
} finally {
  await browser?.close()
  await rm(tmp, { recursive: true, force: true })
}
