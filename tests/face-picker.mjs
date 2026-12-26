import assert from 'node:assert/strict'

// A long list in a scrolling shadow root, as in the floating device editors.
export async function checkFacePicker(page) {
  const original = page.viewportSize()
  await page.evaluate(() => {
    const fixture = document.createElement('div')
    fixture.id = 'picker-test'
    fixture.style.cssText = 'position:fixed;inset:0;z-index:1000'
    const scroller = document.createElement('div')
    scroller.style.cssText = 'height:100%;overflow:auto;text-align:center'
    const picker = document.createElement('face-picker')
    picker.label = 'Program'
    picker.style.cssText = 'margin:45vh auto 100vh;width:160px'
    picker.options = Array.from({ length: 40 }, (_, i) => ({ id: String(i), label: 'Program ' + i }))
    picker.value = '27'
    fixture.choices = []
    picker.addEventListener('choose', ({ detail }) => fixture.choices.push(detail))
    scroller.append(document.createElement('slot'))
    fixture.append(picker)
    fixture.attachShadow({ mode: 'open' }).append(scroller)
    document.body.append(fixture)
  })
  const fixture = page.locator('#picker-test')
  const picker = fixture.locator('face-picker')
  const trigger = picker.getByRole('combobox')
  const checkPosition = async (id) => {
    const placement = await trigger.evaluate(async (button) => {
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
      const root = button.getRootNode()
      const row = root.getElementById(button.getAttribute('aria-activedescendant'))
      const option = row.getBoundingClientRect()
      const list = root.getElementById(button.getAttribute('aria-controls')).getBoundingClientRect()
      const anchor = button.getBoundingClientRect()
      return {
        id: row.dataset.id,
        inView: option.top >= list.top - 1 && option.bottom <= list.bottom + 1,
        attached: Math.min(Math.abs(anchor.top - list.bottom), Math.abs(anchor.bottom - list.top)) < 18,
        visible: list.top >= 0 && list.bottom <= innerHeight && list.right <= innerWidth && list.left >= 0,
      }
    })
    assert.deepEqual(placement, { id, inView: true, attached: true, visible: true })
  }
  try {
    await trigger.click()
    await checkPosition('27')
    const list = picker.locator('#list')
    const before = await list.evaluate(el => el.scrollTop)
    await list.hover()
    await page.mouse.wheel(0, -280)
    await page.waitForFunction(() => {
      const picker = document.querySelector('#picker-test face-picker').shadowRoot
      return picker.getElementById('choice-27').getBoundingClientRect().bottom >
        picker.getElementById('list').getBoundingClientRect().bottom + 50
    })
    // Moving the mixer must not pull a hand-scrolled list back to its old choice.
    await picker.evaluate(el => { el.assignedSlot.parentElement.scrollTop = 42 })
    await list.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    assert.ok(await list.evaluate(el => el.scrollTop) < before - 50)
    assert.deepEqual(await fixture.evaluate(el => el.choices), [])
    await trigger.click()
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
    await trigger.press('End')
    await checkPosition('39')
    await picker.evaluate(el => { el.assignedSlot.parentElement.scrollTop = 90 })
    await checkPosition('39')
    await page.setViewportSize({ width: 320, height: 460 })
    await checkPosition('39')
    await trigger.press('Enter')
    assert.deepEqual(await fixture.evaluate(el => el.choices), ['39'])
    assert.ok(await trigger.evaluate(button => button.matches(':focus')))
  } finally {
    await fixture.evaluate(el => el.remove())
    if (original) await page.setViewportSize(original)
  }
}
