import assert from 'node:assert/strict'

// These standalone device hosts record the socket request. The production shell
// follows bit 16 to Sens0R, exercised end to end in input-window.mjs.
export async function toggleSidechain(socket) {
  assert.equal(await socket.getAttribute('data-bit'), '16')
  assert.match(await socket.getAttribute('aria-description'), /Sens0R matrix/)
  await socket.click()
  assert.equal(await socket.page().locator('parameter-routes sidechain-fields,flow-slider sidechain-fields').count(), 0)
}
