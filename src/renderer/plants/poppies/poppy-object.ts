/**
 * Poppies on both banks, as they stand in a scene. Which stems grow and how
 * they are drawn is in poppy-bed.ts, which the OPIUM window uses too.
 */
import { automated } from '../../../simulation/plants/moss/moss-growth'
import { poppiesMove } from '../../../simulation/plants/poppies/poppies'
import airjetShader from '../../air/airjet.wgsl'
import { PoppyBed } from './poppy-bed'
import { vertexLayout } from './poppy-mesh'
import poppyShader from './poppy.wgsl'
import scene from '../../core/scene.wgsl'
import type { SceneObject } from '../../core/scene-object'
import { instanceLayout } from '../../core/vertex-layouts'

/** How much larger a flower counts when its mesh is chosen, from Low to Ultra. */
const closer = [0.6, 1, 1.4] as const

export const poppyObject = {
  id: 'poppies',
  look: 'poppies',
  passes: {
    label: 'Poppies',
    files: [airjetShader, scene, poppyShader],
    vertex: 'poppyVS',
    fragment: 'poppyFS',
    sun: 'poppySun',
    buffers: [vertexLayout, instanceLayout],
  },
  grows: (s) => s.poppies > 0,
  keeps: (s) => automated(s, 'poppies'),
  moves: poppiesMove,

  create: ({ device, p }) => new PoppyBed(device, p.objectFrame),
  // Rocks someone places leave the poppies where they grow.
  plant(bed, { s, land, area }) {
    bed.plant(s, land, area)
    return bed.stems.length > 0
  },
  draw(bed, pass, { s, from, vp, eye, perMeter, detail, miniature }) {
    if (from === 'capture') {
      bed.draw(pass, 'all', false, 0)
      return
    }
    const finest = miniature ? 1 : from === 'mirror' ? detail : detail ? 3 : 2
    bed.aim(from, s, vp, eye, perMeter * closer[detail]!, finest)
    bed.draw(pass, from, s.poppyDew > 0)
  },
  drawSun: (bed, pass) => bed.draw(pass, 'all', false, 1),
} satisfies SceneObject<PoppyBed>
