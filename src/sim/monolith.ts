import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

const dials = defineDials({
  slabHeight: [3.6, 'Height', 1, 7, .05, 'm', 'Distance from the foot of the slab to the top.'],
  slabWidth: [1.6, 'Width', .35, 2.6, .01, 'm', 'Width of the broad face.'],
  slabDepth: [.4, 'Thickness', .08, 1.4, .01, 'm', 'Distance between front and back.'],
  slabBevel: [.008, 'Bevel', .002, .035, .001, 'm', 'Cut a narrow facet along each edge.'],
  slabYaw: [0, 'Turn', -180, 180, 1, '°', 'Rotate around the vertical axis in the pool.'],
  slabLift: [0, 'Lift', 0, 2, .01, 'm', 'Suspend the slab above its outcrop.'],
  slabValue: [1, 'Brightness', 0, 100, 1, '%', 'Set how much light the dark stone returns.'],
  slabTint: [215, 'Stone hue', 0, 360, 1, '°', 'Colour the body of the slab. Raise brightness and saturation to see it.'],
  slabChroma: [8, 'Saturation', 0, 100, 1, '%', 'Move from neutral black and grey toward coloured stone.'],
  slabPolish: [12, 'Polish', 0, 100, 1, '%', 'Bring reflections into focus.'],
  slabMetal: [0, 'Metal', 0, 100, 1, '%', 'Shift the finish from stone to metal.'],
  slabGrain: [0, 'Grain', 0, 100, 1, '%', 'Reveal pores in the finish.'],
  slabHue: [198, 'Light hue', 0, 360, 1, '°', 'Colour the edge, seams and moving light.'],
  slabEdge: [0, 'Rim light', 0, 4, .01, '×', 'Light the edges of the slab.'],
  slabReach: [18, 'Rim width', 1, 100, 1, 'mm', 'Spread the rim inward over each plane.'],
  slabLines: [1, 'Seams', 1, 16, 1, '', 'Repeat the illuminated channels across the face.'],
  slabSlit: [0, 'Seam light', 0, 4, .01, '×', 'Light narrow vertical channels.'],
  slabCut: [8, 'Seam width', 1, 60, 1, 'mm', 'Set the width of each channel.'],
  slabSweep: [0, 'Scan light', 0, 4, .01, '×', 'Send a band of light around all four walls.'],
  slabSpeed: [.18, 'Travel speed', -1, 1, .01, 'Hz', 'Set cycles per second. Negative values move downward.'],
  slabBands: [1, 'Scan bands', 1, 12, 1, '', 'Repeat the moving band up the monolith.'],
  slabSoft: [4, 'Band width', 1, 40, 1, '%', 'Broaden each moving band.'],
  slabBeat: [0, 'Light pulse', 0, 100, 1, '%', 'Breathe the brightness of all three light sources.'],
  slabRate: [.32, 'Pulse rate', .02, 2, .01, 'Hz', 'Set the number of light pulses per second.'],
})
export const slabKeys = Object.keys(dials.controls) as (keyof typeof dials.controls)[]
export const slabDefaults = dials.defaults
export type Slab = typeof slabDefaults
export const slabShape = slabKeys.slice(0, 6)
export const slabGroup = settingGroup({ lock: 'Landscape', dials, ground: slabShape, words: 'altar monolith slab 2001' })
export const slabLooks = {
  Classic: {},
  Eclipse: { slabHue: 28, slabEdge: 2.1, slabReach: 35, slabYaw: 16, slabLift: .2 },
  Beacon: { slabSweep: 2.2, slabSpeed: .13, slabHue: 184, slabLift: .45, slabPolish: 82, slabMetal: 50 },
  Cathedral: { slabHeight: 5.8, slabWidth: 2.1, slabLines: 7, slabSlit: 1.9, slabCut: 16, slabHue: 43, slabBeat: 44 },
  Glacier: { slabValue: 65, slabTint: 193, slabChroma: 50, slabPolish: 72, slabEdge: .75, slabBevel: .034, slabGrain: 30 },
  Signal: { slabYaw: -19, slabEdge: .42, slabLines: 3, slabSlit: 1.2, slabSweep: 2, slabBands: 4, slabHue: 4, slabBeat: 72, slabRate: .72 },
  Mercury: { slabValue: 61, slabMetal: 94, slabPolish: 88, slabDepth: .76, slabYaw: 28, slabLift: .3 },
  Aurora: { slabHue: 153, slabTint: 245, slabValue: 17, slabChroma: 70, slabSweep: 1.2, slabBands: 3, slabSoft: 23, slabSpeed: -.07, slabBeat: 54 },
} satisfies Record<string, Partial<Slab>>

export type SlabTurns = readonly [scan: number, pulse: number]
export const stillSlab: SlabTurns = [0, 0]

/** Advance only the elapsed interval at the current speeds. Keep both phases
 * in a single turn before sending them to the picture as floats. */
export function advanceSlab(s: Slab, seconds: number, before: SlabTurns): SlabTurns {
  if (!seconds) return before
  const scan = before[0] + seconds * s.slabSpeed
  const pulse = before[1] + seconds * s.slabRate
  return [scan - Math.floor(scan), pulse - Math.floor(pulse)]
}

export function slabUniforms(s: Slab & { altarForm: string }, [scan, pulse]: SlabTurns) {
  return [
    s.slabWidth / 2, s.slabHeight, s.slabDepth / 2, s.slabLift + .24,
    s.slabYaw * Math.PI / 180, s.slabValue / 100, s.slabTint / 360, s.slabChroma / 100,
    s.slabPolish / 100, s.slabMetal / 100, s.slabGrain / 100, s.slabHue / 360,
    s.slabEdge, s.slabReach / 1000, s.slabLines, s.slabSlit,
    s.slabCut / 1000, s.slabSweep, scan, s.slabBands,
    s.slabSoft / 100, s.slabBeat / 100, pulse, +(s.altarForm === 'Monolith'),
  ]
}
