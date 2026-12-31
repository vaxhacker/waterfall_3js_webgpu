import assert from 'node:assert/strict'

// The script panel stays dark on every desk, so its hint cannot use the desk's muted ink.
async function scriptHintContrast(page) {
  await page.evaluate(() => window.waterfallMusic.desktop.open('script'))
  const hint = page.locator('.music-script > small')
  await hint.waitFor()
  const contrast = await hint.evaluate(el => {
    const light = color => {
      const [r, g, b] = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(n => n / 255)
        .map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4)
      return .2126 * r + .7152 * g + .0722 * b
    }
    const [low, high] = [getComputedStyle(el).color, getComputedStyle(el.parentElement).backgroundColor]
      .map(light).sort((a, b) => a - b)
    return (high + .05) / (low + .05)
  })
  await page.evaluate(() => window.waterfallMusic.desktop.close('script'))
  return contrast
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
    assert.match(await preview.evaluate(el => getComputedStyle(el).backgroundImage), /^url\("(data:image\/webp;base64,|http.*\.webp"\))/)
    await theme.selectOption('Windows 95')
    assert.equal(await token('desk-name'), 'Windows 95')
    assert.equal(await token('opacity'), '1')
    assert.ok(await scriptHintContrast(page) >= 4.5, 'The WaterfallScript hint must stay readable on a light desk')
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
    // The narrowest bar keeps Undo and Redo instead of this key. Apps has it too.
    if (await button('Desktop pictures').isVisible()) await button('Desktop pictures').click()
    else await page.evaluate(() => document.querySelector('duet-desktop').launch('wallpaper'))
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
