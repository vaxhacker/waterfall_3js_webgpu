import assert from 'node:assert/strict'

// A socket reveals its own destination. Only choosing a source can connect it.
export async function openSidechain(socket, key, action = 'click') {
  assert.equal(await socket.getAttribute('data-bit'), '16')
  assert.match(await socket.getAttribute('aria-description'), /sidechain/)
  const pressed = await socket.getAttribute('aria-pressed')
  if (action === 'right') await socket.click({ button: 'right' })
  else if (action === 'click') await socket.click()
  else await socket.press(action)
  const panel = socket.page().locator('.amount:visible').filter({ has: socket.page().locator('sidechain-fields') })
  const fields = panel.locator('sidechain-fields')
  await fields.waitFor()
  assert.equal(await fields.evaluate(el => el.param), key)
  assert.equal(await socket.getAttribute('aria-expanded'), 'true')
  assert.equal(await socket.getAttribute('aria-pressed'), pressed)
  if (pressed === 'true') {
    await fields.locator('route-amount').waitFor()
    await panel.getByRole('button', { name: 'Disconnect', exact: true }).waitFor()
  } else {
    await fields.getByText('No sidechain attached', { exact: true }).waitFor()
    assert.equal(await fields.getByRole('button', { name: 'Scene', exact: true }).getAttribute('aria-pressed'), 'true')
  }
  return panel
}

export async function checkSidechain(socket, key, action) {
  const panel = await openSidechain(socket, key, action)
  await socket.page().keyboard.press('Escape')
  await panel.waitFor({ state: 'hidden' })
  assert.equal(await socket.getAttribute('aria-expanded'), 'false')
}

export async function toggleSidechain(socket, key) {
  const panel = await openSidechain(socket, key)
  if (await socket.getAttribute('aria-pressed') === 'true') {
    await panel.getByRole('button', { name: 'Disconnect', exact: true }).click()
  } else {
    await panel.getByRole('button', { name: 'Input', exact: true }).click()
    await panel.locator('button[data-lane="0"]').click()
    await panel.locator('route-amount').getByRole('slider').press('Escape')
  }
  await panel.waitFor({ state: 'hidden' })
}
