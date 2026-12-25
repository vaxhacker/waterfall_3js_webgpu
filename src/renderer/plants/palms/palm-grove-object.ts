/**
 * The palms that somebody chose, as they stand in a scene with what grows under
 * them. Where they stand and how they are drawn is in palm-grove.ts, which the
 * FRONDZ window uses too.
 */
import { automated } from '../../../simulation/plants/moss/moss-growth'
import { palmGrove, palmsMove } from '../../../simulation/plants/palms/palms'
import airjetShader from '../../air/airjet.wgsl'
import { PalmGrove } from './palm-grove'
import groveShader from './palm-grove.wgsl'
import { groveLayout } from './palm-mesh'
import scene from '../../core/scene.wgsl'
import type { SceneObject } from '../../core/scene-object'

/** How much larger a palm counts when its detail is chosen, from Low to Ultra. */
const closer = [0.6, 1, 1.3] as const

export const palmGroveObject = {
  id: 'palm grove',
  look: 'palms',
  // The plain palms stay up until the passes of the grove are compiled.
  replaces: 'palms',
  passes: {
    label: 'Palm grove',
    files: [airjetShader, scene, groveShader],
    vertex: 'groveVS',
    fragment: 'groveFS',
    sun: 'groveSun',
    buffers: [groveLayout],
  },
  grows: palmGrove,
  keeps: (s) => automated(s, 'palms'),
  casts: (s) => s.palmShade > 0,
  moves: palmsMove,

  create: ({ device, p }) => new PalmGrove(device, p.objectFrame),
  // Rocks someone places leave the palms where they stand.
  plant(grove, { s, bedrock, area, palms }) {
    grove.plant(s, bedrock, area, palms)
    return true
  },
  draw(grove, pass, { s, from, vp, eye, perMeter, detail, miniature }) {
    if (from === 'capture') {
      grove.draw(pass, 'all')
      return
    }
    const finest = miniature || !detail ? 0 : from === 'mirror' ? 1 : 2
    grove.aim(from, s, vp, eye, perMeter * closer[detail]!, finest)
    grove.draw(pass, from)
  },
  drawSun: (grove, pass) => grove.draw(pass, 'all'),
} satisfies SceneObject<PalmGrove>
