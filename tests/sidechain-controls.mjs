import assert from 'node:assert/strict'

// The SC button opens the same editor on a slider, dial or mapping row.
// A preview is local to that editor until the user confirms it.
export async function confirmSidechain(scope) {
  const panel = scope.getByRole('group', { name: /^Sidechain mapping · / })
  await panel.locator('button.link-toggle').click()
  await panel.waitFor({ state: 'hidden' })
}

export async function toggleSidechain(socket) {
  const connected = await socket.getAttribute('aria-pressed')
  await socket.click()
  assert.equal(await socket.getAttribute('aria-expanded'), 'true')
  assert.equal(await socket.getAttribute('aria-pressed'), connected)
  await confirmSidechain(socket.page())
}
