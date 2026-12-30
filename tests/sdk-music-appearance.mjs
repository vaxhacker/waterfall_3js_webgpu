import assert from 'node:assert/strict'
import { contrast } from './desktop-ink.mjs'

// These windows are slotted from the page, so a theme's ink reaches them by
// inheritance. Their cards have to follow the theme's paper as well.
export async function clipInkChecks(page) {
  const open = id => page.evaluate(id => {
    const { desktop } = window.waterfallMusic
    for (const app of desktop.apps) if (desktop.isOpen(app.id)) desktop.close(app.id)
    return desktop.open(id)
  }, id)
  const targets = {
    clips: [['title', '[slot=mixer] h2'], ['button', '[slot=mixer] .pick'], ['label', '[slot=mixer] .level label'],
      ['caption', '[slot=mixer] .eq-preview > span'], ['hint', '[slot=mixer] .hint']],
    eq: [['title', '[slot=eq] h2, [slot=eq] section label'], ['tab', '[slot=eq] .tabs button'],
      ['preset', '[slot=eq] select'], ['scale', '[slot=eq] .scale span']],
    history: [['title', '[slot=history] h2'], ['step', '[slot=history] li button']],
  }
  for (const [id, list] of Object.entries(targets)) {
    await open(id)
    const found = list.map(([name, css]) => [id + ' ' + name, page.locator('duet-desktop').locator(css).first()])
    for (const [, target] of found) await target.waitFor()
    for (const [name, , ratio] of await contrast(page, found))
      assert.ok(ratio >= 4.5, name + ' contrast ' + ratio)
  }
}

export async function musicAppearanceChecks(page) {
  const button = name => page.getByRole('button', { name, exact: true })
  const picture = page.locator('img.backdrop')
  const panel = page.locator('interface-studio')
  const theme = panel.locator('select').first()
  const token = name => page.locator('duet-desktop').evaluate((host, key) =>
    host.style.getPropertyValue('--' + key), name)
  const song = () => page.evaluate(() => window.waterfallMusic.documents.save())
  const before = await song()
  const readImage = () => picture.evaluate(async image => {
    await image.decode()
    const style = getComputedStyle(image)
    return [image.naturalWidth, image.naturalHeight, style.filter, style.pointerEvents]
  })
  const storageKey = 'waterfallmusic.desktop.v1'
  const original = await page.evaluate(key => localStorage.getItem(key), storageKey)
  try {
    await button('UI Settings').click()
    const preview = panel.locator('.screen')
    assert.match(await preview.evaluate(el => getComputedStyle(el).backgroundImage), /^url\("data:image\/webp;base64,/)
    await theme.selectOption('Windows 95')
    assert.equal(await token('desk-name'), 'Windows 95')
    assert.equal(await token('opacity'), '1')
    await clipInkChecks(page)
    await button('UI Settings').click()
    await panel.locator('select').last().selectOption('PlayStation')
    assert.match(await token('display'), /Courier/)
    const sliders = panel.locator('flow-slider')
    const keys = await sliders.evaluateAll(nodes => nodes.map(node => node.param))
    const change = async (key, value) => {
      assert.ok(keys.includes(key), key)
      await sliders.nth(keys.indexOf(key)).locator('input[type=range]').fill(String(value))
    }
    await change('glassOpacity', 83)
    assert.equal(await token('opacity'), '0.83')
    await change('tipSize', 17)
    await button('Restore palette').click()
    assert.equal(await token('opacity'), '1')
    assert.equal(await panel.evaluate(el => el.settings.tipSize), 17)
    await theme.selectOption('Lagoon')
    assert.equal(await token('desk-name'), '')
    await change('glassBlur', 4)
    assert.equal(await token('blur'), '4px')
    await button('Close UI Settings').click()
    await button('Desktop pictures').click()
    const tiles = page.locator('.wallpapers')
    await tiles.getByRole('button', { name:'Ice', exact:true }).click()
    assert.deepEqual(await readImage(), [3840,2160,'none','none'])
    assert.equal(await tiles.locator('[aria-pressed=true]').getAttribute('aria-label'), 'Ice')
    await button('Next picture').click()
    assert.equal(await page.evaluate(() => window.waterfallMusic.wallpaper.current), 'Lightning')
    await button('Previous picture').click()
    await button('Show desktop').click()
    assert.ok(await tiles.isHidden())
    await button('Restore windows').click()
    assert.ok(await tiles.isVisible())
    await tiles.getByRole('button', { name:'SPECTRASCOPE' }).click()
    await page.locator('spectra-scope[projection][inert]').waitFor()
    await tiles.getByRole('button', { name:'Havasu Falls' }).click()
    assert.equal(await page.locator('spectra-scope[projection]').count(), 0)
    assert.equal(await song(), before)
    assert.equal(await page.evaluate(() => window.waterfallMusic.project.audio.context == null), true)
    await page.reload()
    await picture.waitFor()
    assert.deepEqual(await readImage(), [3840,2160,'none','none'])
    assert.equal(await token('blur'), '4px')
    assert.equal(await page.evaluate(() => window.waterfallMusic.wallpaper.current), 'Havasu Falls')
    assert.equal(await song(), before)
    await page.evaluate(key => localStorage.setItem(key, '{broken'), storageKey)
    await page.reload()
    await picture.waitFor()
    assert.equal(await page.evaluate(() => window.waterfallMusic.wallpaper.current), 'Waterfall')
    assert.equal(await token('blur'), '21px')
  } finally {
    await page.evaluate(({key, original}) => {
      if(original === null) localStorage.removeItem(key)
      else localStorage.setItem(key,original)
    },{key:storageKey,original})
  }
  console.log('Passed WaterfallMusic desktop preferences, 4K pictures, song isolation and storage recovery')
}
