import assert from 'node:assert/strict'

// Keep the original regression shots even after a scene leaves the shelf.
// Like an edited link, include the Real falls controls that were always
// written explicitly, even when the user had left them alone.
const surges = {
  'Silver Nitrate': { realSurges: 1, surgeSize: 1.2, surgeRate: .9, realHeight: 60, realPace: 1, surgeBetween: .6 },
  'Jade Cathedral': { realSurges: 1, surgeSize: .9, surgeRate: .9, realHeight: 45, realPace: 1 },
}

export function regressionScene({ preset, presetIndex, formerScene }, name) {
  const index = presetIndex(name)
  assert.ok(index >= 0, name)
  const previous = formerScene(name)
  const current = preset(index)
  return previous ? { ...current, ...previous, ...surges[name] } : current
}
