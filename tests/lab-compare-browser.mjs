// Muted, offline Chromium test. Synthetic picks exercise vote mapping only.
import { launchChrome } from './launch-chrome.mjs'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { join } from 'node:path'
const root = process.argv[2]
const lab = process.argv[3]
assert(root && lab, 'Pass the comparison folder and a scratch directory')
const browser = await launchChrome({
  executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
  headless: true,
  args: [
    '--disable-gpu',
    '--disable-background-networking',
    '--mute-audio',
    '--disable-sync',
    '--no-first-run',
    '--disable-dev-shm-usage',
  ],
})
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 940 }, offline: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('requestfailed', (r) => {
    if (!r.url().endsWith('.mp4')) errors.push('failed ' + r.url())
  })
  const path = (file) => pathToFileURL(join(root, file)).href
  p.setDefaultTimeout(70000)
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 325))
  })
  const ready = async () => {
    await p.waitForFunction(
      () =>
        document.querySelector('#load').hidden ||
        document.querySelector('#load').textContent.startsWith('Could not'),
    )
    assert(await p.locator('#load').isHidden(), await p.locator('#load').textContent())
  }
  const shot = async (name) => p.screenshot({ path: join(lab, 'ab-' + name + '.png'), fullPage: true })
  await p.goto(path('Big AB.html'))
  const count = await p.locator('#select option').count()
  assert.equal(count, 12)
  for (let i = 0; i < count; i++) {
    if (i) await p.selectOption('#select', String(i))
    await ready()
    const tag = await p.locator('#select option:checked').innerText()
    console.log('opened', tag)
    {
      assert.equal(await p.locator('#film').evaluate((v) => v.videoWidth), 1280)
      assert.equal(await p.locator('#film').evaluate((v) => v.videoHeight), 1440)
      assert.equal(await p.locator('#film').evaluate((v) => v.duration), 4)
    }
    {
      await p.waitForFunction(() => document.querySelector('#film').currentTime > 0.02)
      await p.click('#play')
      await p.locator('#track').evaluate((el) => {
        el.value = 35
        el.dispatchEvent(new Event('input'))
      })
      await p.waitForFunction(() => document.getElementById('clock').textContent.startsWith('036'))
    }
    await p.locator('[data-mode=pair]').click()
    if ([0, 6, 7, 9].includes(i)) await shot('pair' + i)
    const dims = await p.locator('canvas').evaluate((el) => [el.width, el.height])
    assert.equal(dims[0], (dims[1] * 32) / 9)
    await p.click('[data-mode=a]')
    await p.click('[data-mode=b]')
    await p.click('[data-mode=wipe]')
    await p.locator('#slider').evaluate((el) => {
      el.value = 443
      el.dispatchEvent(new Event('input'))
    })
    await p.click('#zoom')
    await p.click('#zoom')
    {
      await p.click('#hd')
      await ready()
      assert.equal(await p.locator('canvas').evaluate((el) => el.width), 1280)
      if ([0, 1].includes(i)) await shot('hd' + i)
      await p.click('#hd')
      await ready()
    }
    await p.click('#play')
  }
  await p.click('#blind')
  await p.setViewportSize({ width: 393, height: 852 })
  await ready()
  await p.click('[data-mode=pair]')
  await p.waitForFunction(() => document.querySelector('#stage').classList.contains('stack'))
  assert.equal(await p.locator('canvas').evaluate((el) => el.width / el.height), 8 / 9)
  await shot('phone')
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.setViewportSize({ width: 1440, height: 865 })
  await p.click('[data-mode=wipe]')
  for (let i = 0; i < count; i++) {
    await ready()
    assert(!/cold|lagoon|coral|ember|rock|veil|sheet|lapis/i.test(await p.locator('#select').innerText()))
    assert.equal(await p.locator('#left span').textContent(), '')
    assert.equal(await p.locator('#right span').textContent(), '')
    if (i === 0) await shot('blind')
    await p.click(['#pickA', '#tie', '#pickB'][i % 3])
  }
  await p.locator('#reveal').waitFor()
  await shot('score')
  assert.equal(await p.locator('#results .row').count(), 12)
  const [download] = await Promise.all([p.waitForEvent('download'), p.click('#download')])
  await download.saveAs(join(lab, 'synthetic-votes.json'))
  const votes = JSON.parse((await import('node:fs')).readFileSync(join(lab, 'synthetic-votes.json'), 'utf8'))
  assert.equal(new Set(votes.map((x) => x.scene)).size, 12)
  assert.equal(new Set(votes.map((x) => x.position)).size, 12)
  assert(votes.every(x => x.speed === 1))
  assert.equal(votes.filter((x) => x.preferred === 'Tie').length, 4)
  for (const vote of votes) if (vote.pick !== 'Tie') assert(vote.preferred.endsWith(vote['shown' + vote.pick]))
  await p.click('#review')
  await p.click('#blind')
  await ready()
  await p.click('#blind')
  await ready()
  await p.click('#full')
  assert(await p.evaluate(() => !!document.fullscreenElement))
  await p.click('#full')
  assert.deepEqual(errors, [])
  console.log(
    '12 pairs, 12 HD motion clips, 12 HD stills, wipe, single, side by side, zoom, seek, blind order, vote reveal, export, portrait stack, and fullscreen passed',
    await browser.version(),
  )
} finally {
  await browser.close()
}
