// Row order is shared with the startup sheet and the WGSL layer IDs.
import galaxy from '../../materials/galaxy.webp'
import sky0 from '../../materials/sky0.webp'
import sky1 from '../../materials/sky1.webp'
import sky2 from '../../materials/sky2.webp'
import sky3 from '../../materials/sky3.webp'
import sky4 from '../../materials/sky4.webp'
import sky5 from '../../materials/sky5.webp'
import jupiterWest from '../../materials/jovian-0.webp'
import jupiterEast from '../../materials/jovian-1.webp'
import marsWest from '../../materials/mars-map-0.webp'
import marsEast from '../../materials/mars-map-1.webp'
import weather from '../../materials/atmosphere.webp'
import earth from '../../materials/earth.webp'
import cliff from '../../materials/rock_face_02.webp'
import cliffNormal from '../../materials/rock_face_02-n.webp'
import stone from '../../materials/rock_moss_set_01.webp'
import stoneNormal from '../../materials/rock_moss_set_01-n.webp'
import fern from '../../materials/fern_02.webp'
import willow from '../../materials/shrub_02.webp'
import sorrel from '../../materials/shrub_03.webp'
import west from '../../materials/canopy-0.webp'
import east from '../../materials/canopy-1.webp'
import color from '../../materials/diff.webp'
import normal from '../../materials/nor_gl.webp'
import arm from '../../materials/arm.webp'

import compactColor from '../../materials/compact/compact-diff.webp'
import compactNormal from '../../materials/compact/compact-nor_gl.webp'
import compactArm from '../../materials/compact/compact-arm.webp'
import compactCliff from '../../materials/compact/compact-rock_face_02.webp'
import compactCliffNormal from '../../materials/compact/compact-rock_face_02-n.webp'
import compactStone from '../../materials/compact/compact-rock_moss_set_01.webp'
import compactStoneNormal from '../../materials/compact/compact-rock_moss_set_01-n.webp'
import compactFern from '../../materials/compact/compact-fern_02.webp'
import compactWillow from '../../materials/compact/compact-shrub_02.webp'
import compactSorrel from '../../materials/compact/compact-shrub_03.webp'
import compactWest from '../../materials/compact/compact-canopy-0.webp'
import compactEast from '../../materials/compact/compact-canopy-1.webp'
import compactEarth from '../../materials/compact/compact-earth.webp'
import compactSky0 from '../../materials/compact/compact-sky0.webp'
import compactSky1 from '../../materials/compact/compact-sky1.webp'
import compactSky2 from '../../materials/compact/compact-sky2.webp'
import compactSky3 from '../../materials/compact/compact-sky3.webp'
import compactSky4 from '../../materials/compact/compact-sky4.webp'
import compactSky5 from '../../materials/compact/compact-sky5.webp'
import compactJupiterWest from '../../materials/compact/compact-jovian-0.webp'
import compactJupiterEast from '../../materials/compact/compact-jovian-1.webp'
import compactMarsWest from '../../materials/compact/compact-mars-map-0.webp'
import compactMarsEast from '../../materials/compact/compact-mars-map-1.webp'
import compactWeather from '../../materials/compact/compact-atmosphere.webp'
import compactGalaxy from '../../materials/compact/compact-galaxy.webp'

const sources = [
  [color, compactColor],
  [normal, compactNormal],
  [arm, compactArm],
  [cliff, compactCliff],
  [cliffNormal, compactCliffNormal],
  [stone, compactStone],
  [stoneNormal, compactStoneNormal],
  [fern, compactFern],
  [willow, compactWillow],
  [sorrel, compactSorrel],
  [west, compactWest],
  [east, compactEast],
  [earth, compactEarth],
  [sky0, compactSky0],
  [sky1, compactSky1],
  [sky2, compactSky2],
  [sky3, compactSky3],
  [sky4, compactSky4],
  [sky5, compactSky5],
  [jupiterWest, compactJupiterWest],
  [jupiterEast, compactJupiterEast],
  [marsWest, compactMarsWest],
  [marsEast, compactMarsEast],
  [weather, compactWeather],
] as const
export const layers = sources.map(([original]) => original)
export const compactLayers = sources.map(([, compact]) => compact)
export { galaxy, compactGalaxy }
