import assert from 'node:assert/strict'

export async function checkBeatDevil(page) {
  const host = page.locator('#beat-devil-test')
  await page.evaluate(() => {
    const el = document.createElement('instrument-view')
    el.id = 'beat-devil-test'
    el.app = 'beatdevil'
    el.standalone = true
    el.audio = { readTick: () => 0 }
    el.playing = el.audible = true
    el.base = el.settings = { ...window.model.defaults, audioBeat: 80, audioSynth: 50 }
    el.style.cssText = 'display:block;position:fixed;inset:0 auto auto 0;width:320px;z-index:10000'
    el.addEventListener('tune', ({ detail }) => {
      if (Object.keys(detail).join() !== 'audioBeatDevil') throw Error('Unexpected edit')
      el.base = el.settings = { ...el.base, ...detail }
    })
    document.body.append(el)
  })
  try {
    const dial = host.getByRole('slider', { name: 'Beat sign', exact: true })
    await dial.waitFor()
    const studio = host.locator('beat-devil-studio')
    assert.equal(await studio.getByRole('combobox').count(), 0)
    assert.equal(await studio.locator('article > p, article > h2').count(), 0)
    const box = await dial.boundingBox()
    assert.ok(box.width <= 320 && box.width > 200)
    assert.equal(await dial.getAttribute('aria-valuetext'), 'Salt · Off')
    for (let i = 1; i <= 9; i++) {
      const a = 2 * Math.PI * i / 9
      await page.mouse.click(box.x + box.width * (.5 - .414 * Math.sin(a)), box.y + box.height * (.5 + .414 * Math.cos(a)))
      assert.equal(await dial.inputValue(), String(i % 9))
    }
    await dial.press('ArrowRight')
    assert.equal(await dial.getAttribute('aria-valuetext'), 'Sun · Make room')
    const meters = () => studio.evaluate(el => ['--hit', '--cut'].map(k => Number(el.style.getPropertyValue(k))))
    assert.ok((await meters()).every(value => value > 0))
    await host.evaluate(el => { el.playing = false })
    assert.deepEqual(await meters(), [0, 0])
    await host.evaluate(el => { el.settings = { ...el.base, audioBeatDevil: 5 } })
    assert.equal(await dial.inputValue(), '1')
    assert.equal(await dial.getAttribute('aria-valuetext'), 'Sun · Make room · Live Mars · Double')
    assert.equal(await studio.locator('.legend b').innerText(), 'Mars')
    await dial.press('Home')
    assert.equal(await dial.inputValue(), '0')
  } finally {
    await host.evaluate(el => el.remove())
  }
}
