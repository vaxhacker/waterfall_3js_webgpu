import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import { liquids } from '@waterfallsim/studio/scene/liquids'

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

/** Gas burning over the lava. Off in every scene made before it. */
export const lavaFire = defineDials({
  magmaFire: [0, 'Lava fire', 0, 100, 1, '%',
    'Light the gas that leaks from the hottest seams, the falling lava and the landing. More of them burn as you turn it up. Cooled crust stays bare. Zero is off.'],
  magmaFlame: [1, 'Flame height', .15, 2.5, .01, 'm',
    'Set how tall the tallest flames on the lava grow. Most stay lower.'],
  magmaSparks: [35, 'Fire sparks', 0, 100, 1, '%',
    'Throw embers from the flames and spatter from the landing. Needs lava fire.'],
})
export const lavaFireSettings = settingGroup({ lock: 'Liquid', dials: lavaFire })
