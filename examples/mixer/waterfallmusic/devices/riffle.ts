import { render } from '@waterfallmusic/sdk/devices/riffle-audio'
import { face } from '@waterfallmusic/sdk/devices/riffle-face'
import { editLane, riffleDials, type Lane } from '@waterfallmusic/sdk/devices/riffle-state'
import type { Device, Patch } from '@waterfallmusic/sdk/devices/types'

// Author the patterns in the same units as the editor. The stored representation
// and the way a linked edit reaches both channels belong to the lane editor.
function pattern(settings: Patch, rows: Partial<Record<Lane, number[]>>) {
  const patch: Patch = Object.fromEntries(riffleDials.map(field => [field.key, field.value]))
  Object.assign(patch, settings)
  for (const [lane, values] of Object.entries(rows))
    Object.assign(patch, editLane(patch, lane as Lane, values))
  return patch
}

// The host reads the initial pattern from the dial values. Keep the neutral
// grid in riffle-state for Reset and for building independent presets.
const initial = pattern(
  { tail: 0 },
  {
    left: [1, 2, 3, 2, 5, 6, 8, 7],
    leftDir: [0, 0, 0, 1, 0, 0, 0, 0],
    stutter: [1, 1, 1, 1, 1, 1, 1, 3],
    gate: [100, 100, 85, 100, 100, 75, 100, 90],
  },
)

export const device: Device = {
  id: 'riffle',
  title: 'Slice Print',
  kind: 'effect',
  accent: '#65e6d2',
  surface: '#101e24',
  help: 'Each column plays a slice of the incoming sound. Unlink the sides for two orders. Stutter repeats the attack or the end of the previous pass. Freeze holds one column while the other lanes run.',
  panelOnly: true,
  viewKey: 'lane',
  dials: riffleDials.map(d => ({ ...d, value: initial[d.key]! })),
  presets: [
    {
      name: 'Passing trains',
      patch: pattern(
        { link: 0, gain: -2 },
        {
          left: [1, 2, 2, 4, 5, 6, 8, 7],
          right: [1, 3, 4, 3, 5, 7, 6, 8],
          rightDir: [0, 1, 0, 0, 0, 0, 1, 0],
          pan: [0, -55, 55, 0, 0, 55, -55, 0],
        },
      ),
    },
    {
      name: 'Pocket roll',
      patch: pattern(
        { division: 1, tail: 0 },
        {
          left: [1, 2, 3, 4, 5, 5, 7, 5],
          stutter: [1, 1, 1, 2, 1, 2, 1, 4],
          gate: [100, 60, 100, 80, 100, 65, 80, 90],
          amp: [100, 65, 80, 60, 100, 70, 85, 60],
        },
      ),
    },
    {
      name: 'After the rain',
      patch: pattern(
        { steps: 7, smooth: 12 },
        {
          left: [1, 3, 2, 4, 3, 6, 7],
          leftDir: [0, 0, 1, 0, 2, 0, 1],
          stutter: [1, 1, 3, 1, 1, 2, 1],
          pitch: [0, 0, 7, 0, 0, 12, 7],
          amp: [95, 80, 72, 92, 100, 65, 75],
        },
      ),
    },
    {
      name: 'Bell on a wire',
      patch: pattern(
        { freeze: 1, smooth: 15, gain: -3 },
        {
          stutter: [1, 1, 2, 1, 1, 3, 1, 2],
          shift: [0, 40, 120, 240, 200, 120, 40, -40],
          pan: [-65, -30, 0, 30, 65, 30, 0, -30],
          gate: [100, 45, 75, 45, 90, 60, 75, 40],
        },
      ),
    },
  ],
  render,
  face,
}
