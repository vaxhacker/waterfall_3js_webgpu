import assert from 'node:assert/strict'

/** The round slider and the diamond in a real page. */
export async function checkMossParts(page) {
  await page.evaluate(() => {
    const stage = document.createElement('div')
    stage.id = 'moss-parts'
    stage.style.cssText = 'position:fixed;inset:0;z-index:1000;background:#0d0f0c'
    const put = (name, left, size, values) => {
      const el = Object.assign(document.createElement(name), values)
      el.style.cssText = `position:absolute;left:${left}px;top:80px;width:${size}px`
      stage.append(el)
      return el
    }
    const heard = []
    stage.heard = heard
    const near = put('arc-slider', 80, 300, { label: 'How close', ticks: 10, marks: [{ at: 0, label: 'far' }, { at: .5 }, { at: 1, label: 'near' }], value: 50 })
    const old = put('arc-slider', 80, 300, { bare: true, ticks: 10, arc: { from: 230, to: 130 }, value: 20 })
    const pad = put('balance-pad', 460, 200, { left: .5, right: .25 })
    pad.append(Object.assign(document.createElement('balance-crust'), { left: ['#7d9a38'], right: ['#e79a35'] }))
    for (const el of [near, old]) el.addEventListener('arc-input', ({ detail }) => { heard.push([el.bare ? 'old' : 'near', detail]); el.value = detail })
    pad.addEventListener('balance', ({ detail }) => { heard.push(['pad', detail]); Object.assign(pad, detail) })
    document.body.append(stage)
  })
  const stage = page.locator('#moss-parts'), slider = stage.getByRole('slider', { name: 'How close' })
  const heard = () => stage.evaluate(el => el.heard.splice(0))
  try {
    assert.equal(await stage.getByRole('slider').count(), 1, 'a bare arc adds no second slider')
    await slider.focus()
    await slider.press('ArrowRight')
    assert.deepEqual(await heard(), [['near', 51]])
    const knob = () => stage.locator('arc-slider').first().evaluate(el => [getComputedStyle(el.shadowRoot.querySelector('i')).width, getComputedStyle(el.shadowRoot.querySelector('input')).outlineStyle])
    assert.deepEqual(await knob(), ['23px', 'none'], 'the keyboard shows by a larger knob')

    // Both arcs lie on one ring. Each takes only its own side, and the middle lets presses through.
    const at = (degrees, radius = 157) => [230 + radius * Math.sin(degrees * Math.PI / 180), 230 - radius * Math.cos(degrees * Math.PI / 180)]
    await page.mouse.move(...at(1))
    await page.mouse.down()
    await page.mouse.move(...at(40), { steps: 4 })
    await page.mouse.move(...at(75), { steps: 4 })
    assert.deepEqual((await heard()).at(-1), ['near', 100], 'past its end it stays there')
    await page.keyboard.press('Escape')
    assert.deepEqual(await heard(), [['near', 51]], 'Escape puts the value back')
    await page.mouse.up()
    const arc = stage.locator('arc-slider').first()
    await page.mouse.move(...at(15))
    await page.mouse.down()
    assert.ok((await heard()).at(-1)?.[1] > 51)
    await arc.evaluate(el => { el.value = 42; return el.updateComplete })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual(await heard(), [], 'Escape leaves a newer edit to this amount alone')
    await page.mouse.move(...at(25))
    await page.mouse.down()
    assert.ok((await heard()).at(-1)?.[1] > 42)
    await arc.evaluate(el => { el.disabled = true; return el.updateComplete })
    await arc.evaluate(el => { el.disabled = false; return el.updateComplete })
    await page.mouse.move(...at(34))
    await page.mouse.up()
    assert.deepEqual(await heard(), [], 'enabling the arc again does not resume an interrupted drag')
    await page.mouse.click(...at(180))
    assert.deepEqual(await heard(), [['old', 50]])
    await stage.locator('arc-slider').last().evaluate(el => { el.disabled = true; return el.updateComplete })
    await page.mouse.click(...at(200))
    assert.deepEqual(await heard(), [], 'a ring at rest takes no press')
    assert.equal(await page.evaluate(() => document.elementFromPoint(230, 230).id), 'moss-parts')

    const pad = await stage.locator('balance-pad').boundingBox()
    await page.mouse.click(pad.x + pad.width / 2, pad.y + pad.height / 2)
    assert.deepEqual(await heard(), [['pad', { left: .5, right: .5 }]])
    await page.mouse.move(pad.x + 100, pad.y + 100)
    await page.mouse.down()
    await page.mouse.move(pad.x + 60, pad.y + 100, { steps: 8 })
    await page.mouse.up()
    const [, moved] = (await heard()).at(-1)
    assert.ok(moved.left > .65 && Math.abs(moved.left + moved.right - 1) < .02, `left is more of the left one: ${JSON.stringify(moved)}`)
    assert.deepEqual(await heard(), [])
    // The corners of its square are not part of the diamond.
    await page.mouse.click(pad.x + 6, pad.y + 6)
    assert.deepEqual(await heard(), [])
  } finally {
    await stage.evaluate(el => el.remove())
  }
}
