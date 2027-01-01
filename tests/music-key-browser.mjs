// music-key with real keys and a real mouse in Chrome: Tab, Enter, Space, the focus
// ring, a fieldset, a label and forced colours. The rest is in sdk-music-keys.test.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'
import { litStyles } from '../build/styles.mjs'
import { launchChrome } from './launch-chrome.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))

export async function checkMusicKey(browser) {
  const { targets } = policy(manifest('packages/waterfall-core/sdk'), manifest('packages/waterfall-core/src'))
  const { outputFiles } = await build({
    stdin: {
      resolveDir: resolve('packages/waterfall-core/music'),
      contents: `import '@waterfallmusic/sdk/key'
        export { keyButton } from '@waterfallmusic/sdk/choice'
        export { html, render } from 'lit'`,
    },
    alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
    plugins: [litStyles], bundle: true, write: false, format: 'iife', globalName: 'keys', platform: 'browser',
  })
  const page = await browser.newPage({ viewport: { width: 600, height: 400 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setContent(`<!doctype html><style>
    :is(button, music-key) { width: 90px; height: 40px; margin: 4px; border: 5px solid #345; color: #123; background: #cde }
    :is(button, music-key):active { background: #fff }
  </style><main></main>`)
  await page.addScriptTag({ content: outputFiles[0].text })
  await page.evaluate(() => {
    const { html, keyButton, render } = window.keys
    window.heard = []
    const key = (label, more = {}) => keyButton(html, { label, hint: label + ' hint', ...more }, label, () => window.heard.push(label))
    render(html`<p>${key('First', { pressed: true })}${key('Off', { disabled: true })}${key('Second')}</p>
      <fieldset disabled>${key('Fenced')}</fieldset>
      <label><span id="words">Words</span>${key('Named')}</label>`, document.querySelector('main'))
  })
  const heard = () => page.evaluate(() => window.heard.splice(0))
  const ring = () => page.evaluate(() => [...document.querySelectorAll('music-key[data-ring]')]
    .map(key => key.label + ' ' + getComputedStyle(key).outlineStyle).join())
  const key = name => page.getByRole('button', { name, exact: true })

  // One stop for each key that is on, and none for the others.
  for (const name of ['First', 'Second', 'Named']) {
    await page.keyboard.press('Tab')
    assert.equal(await ring(), name + ' solid')
    await page.keyboard.press('Enter')
    assert.deepEqual(await heard(), [name], 'Enter')
    await page.keyboard.press('Space')
    assert.deepEqual(await heard(), [name], 'Space')
  }
  await page.keyboard.press('Shift+Tab')
  assert.equal(await ring(), 'Second solid')
  // It looks pressed while Space is down, like a native button.
  const down = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() =>
    done([...document.querySelectorAll('music-key[data-down]')].map(key => key.label).join())))))
  await page.keyboard.down('Space')
  assert.equal(await down(), 'Second')
  await page.keyboard.up('Space')
  assert.equal(await down(), '')
  assert.deepEqual(await heard(), ['Second'])

  // The mouse draws no ring. Each press counts once, also on the border.
  await key('First').click()
  assert.equal(await ring(), '')
  const box = await page.locator('music-key').first().boundingBox()
  assert.deepEqual([box.width, box.height], [90, 40], 'the panel sizes it like a button')
  await page.mouse.click(box.x + 2, box.y + 2)
  assert.equal(await page.evaluate(() => document.activeElement.label), 'First', 'the border takes the focus too')
  await page.locator('#words').click()
  assert.deepEqual(await heard(), ['First', 'First', 'Named'])

  // Off by itself and through the fieldset.
  for (const at of [1, 3]) {
    const { x, y, width, height } = await page.locator('music-key').nth(at).boundingBox()
    await page.mouse.click(x + width / 2, y + height / 2)
    await page.mouse.click(x + 2, y + 2)
  }
  assert.deepEqual(await heard(), [])
  assert.equal(await page.locator('music-key:disabled').count(), 2)
  assert.equal(await page.locator('music-key:enabled').count(), 3)

  // Assistive technology gets each name once.
  const cdp = await page.context().newCDPSession(page)
  const { nodes } = await cdp.send('Accessibility.getFullAXTree')
  const named = nodes.filter(node => !node.ignored && node.name?.value === 'First')
  assert.deepEqual(named.map(node => [node.role.value, node.description?.value]), [['button', 'First hint']])

  // The clear button inside must not cover the content in forced colours, and a key
  // that is off gets the same grey as a native button.
  await page.emulateMedia({ forcedColors: 'active' })
  assert.match(await key('First').evaluate(button => getComputedStyle(button).backgroundColor), /, 0\)$/)
  const inks = await page.locator('music-key:disabled').first().evaluate(host => {
    const native = host.parentNode.appendChild(Object.assign(document.createElement('button'), { disabled: true }))
    const inks = [host, native].map(el => [getComputedStyle(el).color, getComputedStyle(el).borderTopColor].join())
    native.remove()
    return inks
  })
  assert.equal(inks[0], inks[1])
  assert.deepEqual(errors, [])
  await page.close()
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const browser = await launchChrome({ channel: 'chrome', headless: true, args: ['--disable-gpu'] })
  try {
    await checkMusicKey(browser)
    console.log('music-key: ok')
  } finally {
    await browser.close()
  }
}
