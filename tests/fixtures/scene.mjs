import assert from 'node:assert/strict'

// Keep the original regression shots even after a scene leaves the shelf.
// Use the values an edit explicitly saved on top of older defaults.
const written = {
  'Executive Aquarium': { impactMist: 0, fillY: 4 },
  'Ultraviolet Orchard': { realSurges: 1, surgeRate: .8, realHeight: 45, realPace: 1 },
  'Rain at the Narrows': { realSurges: .9, surgeRate: .9, realHeight: 35, realPace: 1 },
  'A Bow by Moonlight': { realSurges: .9, surgeRate: .7, realHeight: 30, realPace: 1 },
  'Lunar Tide': { fallGather: 30, reach: 1.6 },
  'Event Horizon': { reach: 1.34 },
  'Wind Through Reeds': { realSurges: 1, surgeSize: .9, surgeRate: .9, realHeight: 45, realPace: 1 },
  Thunderhead: { realSurges: .8, realHeight: 35, realPace: 1 },
  'River Glass': { bloomReach: 50, sunRelief: 70, contactShade: 70, localContrast: 50 },
  'Bonus Lagoon': { sun: -35 },
  'Camp at Blue Hour': { frameYaw: 10, frameX: -1.65, lensMm: 26, backdrop: 'Landscape', skyPower: 1 },
  'Silver Nitrate': { realSurges: 1, surgeSize: 1.2, surgeRate: .9, realHeight: 60, realPace: 1, surgeBetween: .6 },
  'Jade Cathedral': { realSurges: 1, surgeSize: .9, surgeRate: .9, realHeight: 45, realPace: 1 },
}

export function savedControls(name) {
  return { hallCut: 2, resortReplace: 1, ...written[name] }
}

export function regressionScene({ preset, presetIndex, formerScene }, name) {
  const index = presetIndex(name)
  assert.ok(index >= 0, name)
  const previous = formerScene(name)
  const current = preset(index)
  return previous ? { ...current, ...previous, ...savedControls(name) } : current
}
