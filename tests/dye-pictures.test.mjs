import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'
import { studio, differs } from './picture-studio.mjs'

// One camera inside the upstream corridor and one facing the falling sheet.
// Lock time and turn off the paper and masks so only the pigments can change.
for (const name of ['Fluorescent Headwaters', 'Night Gate Seven']) {
  test(`Chroma Flow reaches the visible water in ${name}`, { skip: !process.env.CASCADE_DAWN, timeout: 120000 }, async () => {
    const scene = await studio(name, { ...m.dyeRecipes.Kingfisher, dyeLead: 8, dyeWidth: 1.35,
      dyeOpacity: 100, dyeStation: 42, dyePaper: 0, dyeMask: 0 })
    try {
      const plain = await scene.draw({ dyeEnabled: false })
      const dyed = await scene.draw()
      assert.ok(scene.sim.dye.rows.some(row => row.landed))
      assert.ok(differs(plain, dyed).length > 100, 'visible pigment')
      assert.equal(differs(plain, await scene.draw({ dyeEnabled: false }), 0).length, 0)
    } finally { scene.end() }
  })
}
