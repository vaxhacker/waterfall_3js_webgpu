import assert from 'node:assert/strict'
import { waitForDesk } from './empty-desk.mjs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { examplePages } from '../build/example-pages.mjs'
import { music, simulation } from '../build/suite.mjs'
import { checkHostedTransport } from './sdk-music-browser.mjs'
import { checkMusicKey } from './music-key-browser.mjs'
import { launchChrome } from './launch-chrome.mjs'

// Exercise only files in the release manifest, including the project-site case.
const manifest = JSON.parse(await readFile('dist/site.json', 'utf8'))
const paths = new Set(manifest)
const directories = [
  `products/${simulation.slug}/`, `products/${music.slug}/`,
  'apps/waterfallsim/', 'apps/waterfallmusic/', 'examples/waterfallmusic/',
  'examples/', ...examplePages.map(({ slug }) => `examples/${slug}/`),
]
const files = manifest.filter(file => /^(?:examples|products|apps)\//.test(file))
assert.deepEqual(files.sort(), directories.map(dir => dir + 'index.html').sort())
const browser = await launchChrome({
  channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu', '--disable-webgl'],
})
try {
  for (const mobile of [false, true]) {
    const root = mobile ? 'https://example.test/project/' : 'https://example.test/'
    const index = root + 'examples/'
    const page = await browser.newPage({
      viewport: mobile ? { width: 320, height: 720 } : { width: 1366, height: 900 },
      hasTouch: mobile, offline: true, serviceWorkers: 'block',
    })
    page.setDefaultTimeout(10000)
    const errors = []
    const requests = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', async route => {
      const url = route.request().url().split('?')[0]
      const file = url.slice(root.length) + (url.endsWith('/') ? 'index.html' : '')
      if (!url.startsWith(root) || !paths.has(file)) {
        errors.push('Unpublished request ' + url)
        return route.abort()
      }
      requests.push(file)
      return route.fulfill({ path: resolve('dist', file) })
    })
    await page.goto(index)
    assert.equal(await page.locator('section a').count(), examplePages.length)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.equal(await page.getByRole('link', { name: simulation.title, exact: true }).evaluate(el => el.href), root)
    if (process.env.EXAMPLE_PICTURES) await page.screenshot({
      path: resolve(process.env.EXAMPLE_PICTURES, mobile ? 'index-phone.png' : 'index-desktop.png'), fullPage: true,
    })
    for (const { slug } of [music, ...examplePages]) {
      const href = slug === music.slug ? `../products/${slug}/` : `./${slug}/`
      const url = new URL(href, index).href
      const link = page.locator(`a[href="${href}"]`)
      requests.length = 0
      if (mobile) await link.tap()
      else await link.click()
      await page.waitForURL(url)
      if (slug === music.slug) await waitForDesk(page)
      await page.waitForFunction(() => window.waterfallAutomation?.list().length > 0)
      if (slug === 'donut') {
        const reading = await page.evaluate(() => window.waterfallAutomation.call('donut_sample', { u: 0.25, v: 0 }))
        assert.equal(reading.source, 'horn')
        assert.equal(reading.length, 1)
      }
      if (slug === 'calculatorsimulator') {
        const answer = await page.locator('calculator-simulator').evaluate(el =>
          el.waterfallScript.call('calculate', { expression: '6*7' }))
        assert.equal(answer, 42)
      }
      if (slug === 'phosphor') {
        await page.locator('#play:enabled').waitFor()
        const picture = await page.evaluate(() => window.waterfallAutomation.waterfallScript.call('picture'))
        assert.equal(picture.look, 'Flux spiral')
        assert.equal(await page.getByRole('button', { name: 'Play', exact: true }).count(), 1)
      }
      if (slug === 'cala') {
        await page.locator('cala-desktop desktop-window').first().waitFor()
        assert.equal(await page.evaluate(() => new URL('.', document.baseURI).href), url)
        const status = await page.evaluate(() => window.waterfallAutomation.call('cala_get_status'))
        assert.equal(typeof status.title, 'string')
      }
      if (slug === '4xsimulator') {
        await page.waitForFunction(() => window.fourXSimulator?.bridge.position(0))
        await page.locator('four-x-desktop canvas#wallpaper').waitFor({ state: 'visible' })
        assert.equal(await page.evaluate(() => new URL('.', document.baseURI).href), url)
      }
      if (slug === 'mapsimulator') {
        await page.waitForFunction(() => window.mapSimulator?.shadowRoot?.querySelector('[data-painted]'))
      }
      if (slug === music.slug || slug === 'waterfall') {
        assert.equal(await page.evaluate(() => document.baseURI), root)
      }
      if (slug === 'waterfall') {
        await page.waitForFunction(() => document.querySelector('img')?.naturalWidth > 0)
        const worker = await page.locator('meta[name=terrain-worker]').getAttribute('content')
        assert.ok(paths.has(worker) && /^terrain-[a-f0-9]+\.js$/.test(worker))
      }
      if (slug === music.slug) {
        assert.equal(await page.evaluate(() => window.waterfallMusic.transport.playing), false)
        assert.ok(!requests.some(name => name.startsWith('audio/')))
        await checkHostedTransport(page)
        assert.ok(requests.includes('preview.webp'))
      }
      if (slug === 'notes') {
        await page.locator('#editor').fill('High water')
        await page.reload()
        assert.equal(await page.locator('#editor').inputValue(), 'High water')
      }
      await page.goBack()
      await page.waitForURL(index)
      assert.deepEqual(errors, [], slug + ' page errors: ' + errors.join(', '))
      console.log('Opened', slug, mobile ? 'on touch' : 'on desktop')
    }
    // A campaign bookmark must work on a cold load, including under a project path.
    await page.goto(index + '4xsimulator/#decade')
    const court = page.locator('#desktop-decade')
    const begin = court.getByRole('button', { name: 'Begin First Decade', exact: true })
    if (mobile) await begin.tap()
    else await begin.click()
    await court.getByText(/^Petition 1 of 10/).waitFor()
    assert.equal(await page.evaluate(() => window.fourXSimulator.game.turn), 0)
    assert.deepEqual(errors, [])
    await page.close()
  }
  await checkMusicKey(browser)
  console.log('music-key: ok')
} finally {
  await browser.close()
}
