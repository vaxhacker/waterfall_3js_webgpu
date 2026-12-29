import assert from 'node:assert/strict'

/** Exercise the custom element with an ordinary HTML input as its entire
 * content. Rendering a different tab should never recreate a slotted node. */
export async function checkMovableTabs(page) {
  await page.evaluate(() => {
    const tabs = document.createElement('movable-tabs')
    tabs.style.cssText = 'width:520px;height:360px'
    const input = document.createElement('input')
    input.value = 'keep this'
    tabs.append(input)
    tabs.tabs = ['One', 'Two', 'Three'].map(label => ({ id: label, label }))
    tabs.label = 'Pages'
    tabs.selected = 'One'
    tabs.addEventListener('tabs-request', ({ detail }) => {
      const { action, id, edge, to } = detail
      if (action === 'select') tabs.selected = id
      if (action === 'dock') tabs.edge = edge
      if (action === 'move') {
        const items = [...tabs.tabs]
        const [moved] = items.splice(items.findIndex(tab => tab.id === id), 1)
        items.splice(to, 0, moved)
        tabs.tabs = items
      }
    })
    document.body.replaceChildren(tabs)
  })
  const tabs = page.locator('movable-tabs')
  const nav = tabs.getByRole('tablist', { name: 'Pages' })
  const tab = name => nav.getByRole('tab', { name, exact: true })
  const order = () => nav.getByRole('tab').evaluateAll(nodes => nodes.map(node => node.ariaLabel))
  const active = async name => {
    assert.equal(await tab(name).getAttribute('aria-selected'), 'true')
    assert.equal(await tab(name).evaluate(el => el.getRootNode().activeElement === el), true)
    assert.equal(await tabs.getByRole('tabpanel', { name }).count(), 1)
  }
  assert.equal(await tabs.getByRole('button').count(), 1, 'predefined pages only need the docking control')
  await tab('One').press('End')
  await active('Three')
  await tab('Three').press('ArrowRight')
  await active('One')
  await tab('One').press('Shift+ArrowRight')
  await active('One')
  assert.deepEqual(await order(), ['Two', 'One', 'Three'])

  const drag = async (from, toX, toY, cancel = false) => {
    const box = await from.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(toX, toY, { steps: 10 })
    if (cancel) await page.keyboard.press('Escape')
    await page.mouse.up()
  }
  const three = await tab('Three').boundingBox()
  await drag(tab('Two'), three.x + three.width - 3, three.y + 8, true)
  assert.deepEqual(await order(), ['Two', 'One', 'Three'])
  await drag(tab('Two'), three.x + three.width - 3, three.y + 8)
  assert.deepEqual(await order(), ['One', 'Three', 'Two'])
  assert.equal(await tab('One').getAttribute('aria-selected'), 'true', 'moving a tab does not activate it')
  const dock = tabs.getByRole('button', { name: 'Move tabs to bottom' })
  const top = await dock.boundingBox()
  await drag(dock, top.x + 5, 320)
  const up = tabs.getByRole('button', { name: 'Move tabs to top' })
  assert.ok((await up.boundingBox()).y > top.y + 200)
  await up.press('Enter')
  assert.equal((await dock.boundingBox()).y, top.y)
  assert.equal(await tabs.getByRole('textbox').inputValue(), 'keep this')
  // The other elements also work in an ordinary DOM owner with no interpreter.
  await tabs.evaluate(el => {
    const log = document.createElement('command-log')
    const prompt = document.createElement('command-prompt')
    log.label = 'Lookup results'
    prompt.label = 'Lookup'
    log.entries = [{ lines: [{ text: 'Books', fill: 'books' }] }]
    log.addEventListener('pick-line', event => prompt.put(event.detail))
    prompt.addEventListener('prompt-enter', event => {
      log.entries = [...log.entries, { input: event.detail, lines: [{ text: 'Two titles' }] }]
    })
    el.replaceChildren(log, prompt)
  })
  const query = tabs.getByRole('textbox', { name: 'Lookup' })
  const results = tabs.getByRole('log', { name: 'Lookup results' })
  await results.getByRole('button', { name: 'Books' }).click()
  assert.equal(await query.inputValue(), 'books')
  await query.press('Enter')
  assert.equal(await results.getByText('Two titles').count(), 1)
  await tab('Three').press('Home')
  assert.equal(await results.getByText('Two titles').count(), 1)
  console.log('Movable tabs · slotted HTML, keyboard, drag, Escape, docking and a standalone prompt and log passed')
}
