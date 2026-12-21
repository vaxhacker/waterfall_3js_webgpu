import { defineDials } from './dials'
import { liquids } from './liquids'

export const lava = defineDials({
  magmaFront: [46, 'Cooling front', 0, 100, 1, '%',
    'Drag the cooling boundary downstream from the lip toward the pool. A longer hot run leaves more liquid rock exposed.'],
  magmaFracture: [50, 'Fissure width', 0, 100, 1, '%',
    'Widen the glowing seams between cooled plates in the river, falling lava and pool.'],
  magmaPlate: [50, 'Crust plate size', 0, 100, 1, '%',
    'Grow the basalt islands from fine broken crust to broad slabs. The joints travel with the lava.'],
  magmaPulse: [0, 'Heat pulse', 0, 100, 1, '%',
    'Send a slow heat wave down the channel. Zero holds the heat steady while the lava keeps moving.'],
})

// A owns the general-purpose tension and viscosity controls. Material
// windows edit their own secondary ingredient when A holds something else.
export const ingredientDials = defineDials({
  magmaViscosity: [liquids.Magma.viscosity, 'Magma viscosity', .1, 20000, .1, 'mPa·s',
    'Thicken the magma added in B, C or D. The base liquid keeps its own viscosity.'],
  metalTension: [liquids['Liquid metal'].tension, 'Metal tension', 1, 500, 1, 'mN/m',
    'Set the tension of liquid metal in B, C or D while keeping the base liquid unchanged.'],
})
