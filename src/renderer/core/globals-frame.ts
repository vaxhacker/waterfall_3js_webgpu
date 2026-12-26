/**
 * What the writers of shader numbers may read: the scene, and what the
 * renderer has already worked out for this frame. The renderer fills in one of
 * these for each frame. A value that only one block needs is worked out in the
 * writer of that block instead.
 */
import type { Matrix4, Vector3 } from 'three'
import type { MetalTrail } from '../../simulation/water/liquids/calm-metal'
import type { CameraRig } from '../../simulation/camera/camera'
import type { designerUniforms } from '../../simulation/water/designer/designer'
import type { Simulation } from '../../simulation/core/dynamics'
import type { OpticalClock } from '../../simulation/camera/lens/optics'
import type { OrreryFrame } from '../../simulation/sky/orrery/orrery'
import type { RockImpact } from '../../simulation/land/rocks/rock-impact'
import type { Settings } from '../../simulation/settings/settings'
import type { SlideFrame } from '../../simulation/tours/transitions/slides'
import type { Terrain } from '../../simulation/land/terrain/terrain'
import type { boiling, flash } from '../../simulation/fire/thermal'
import type { TransitionShape } from '../../simulation/tours/transitions/transition'
import type { Reveal } from '../../simulation/picture/zone-effects'
import type { GradePreview } from '../../simulation/picture/zones'
import type { LipStones } from '../water/river/lip-rapids'

/** Numbers that are ready to copy. */
type Numbers = ArrayLike<number>

export interface GlobalsFrame {
  // The scene
  s: Settings
  inked: Settings // the same, without a stain until its passes are ready
  sim: Simulation
  camera: CameraRig
  clock: OpticalClock // turns of sails, inks and tubes
  terrain: Terrain
  dt: number // seconds since the last step of the water

  // Atmospheric and water data shared across blocks
  travel: Numbers
  weatherLight: Numbers
  rays: number
  geometry: { projected: number; micro: number }
  fallback: number
  mirrorSheet: boolean
  priorReflection: number[] | undefined
  survey: number
  bounces: number
  transport: boolean
  fog: boolean

  // The picture
  fullWidth: number // of the whole picture, in pixels
  fullHeight: number
  scaleX: number // from the whole picture to this pass
  scaleY: number
  dx: number
  dy: number
  stride: number // pixels of the picture between two of this pass
  samples: number // rays for each pixel of a photo
  q: number // place in the list of qualities
  miniature: boolean
  extended: boolean // the display can show more than white
  mirrorMode: number // see sampling.w
  inspecting: GradePreview | undefined // a color tool shows its mask

  // Level of detail
  waveCells: number // along one side of the wave grid
  meshSize: number // cells along one side of the falling sheet
  birdLevel: number
  foliagePass: number // that softens edges: 1 scanned leaves, -1 bamboo, 2 both, 0 none
  loadedMaps: number // one bit for each material that has arrived
  reliefLayers: number // the same for museum pieces
  patternSide: number // of the map of wet patterns, 0 without one
  scannedHemp: boolean
  coated: readonly string[] // moss and lichen that grow as plants of their own
  mossCover: number | undefined // how far it has spread, once it grows

  // Sky and light
  light: Matrix4 // from the world to the sun's map
  sun: Vector3
  sunScreen: Vector3 // where the sun is in the picture
  orbit: OrreryFrame | undefined
  moonBounce: number
  moonBeam: number
  moonGain: number
  lightning: ReturnType<typeof flash>

  // Water
  discharge: number // of the river at the lip
  shape: ReturnType<typeof designerUniforms> // how the falls are formed
  transit: Numbers // the flow on its way down
  runoff: Numbers // water that reaches the ground
  lipStones: Pick<LipStones, 'rockCount' | 'footprints'> | undefined
  boil: boolean // the boiling shaders are active
  fallPace: Numbers // the clocks of the water in slower falls
  metal: MetalTrail // how far the beads of liquid metal are behind
  layerShifts: Numbers // of the layers of the sheet, by the clocks they follow
  patterns: Numbers // of the sheet
  poolPlaces: Numbers // of the patterns of the pool
  weight: Numbers // the clock of all that falls
  impact: RockImpact
  strikes: Numbers // where placed rocks break the falls
  pond: Numbers
  misty: boolean // the mist has passes of its own
  surging: boolean // plain surges, without the kinds

  // Things in the scene
  underRedwoods: boolean
  foggy: boolean // the look draws fog
  waders: Numbers // legs of deer in the pool
  treeLamps: Numbers // light of the Christmas trees
  roots: Numbers // where trees stand
  shoots: Numbers // growth of the branches
  heat: ReturnType<typeof boiling>
  forge: Numbers
  skyPort: Numbers
  checker: ReturnType<Simulation['syncChecker']>
  spheres: Numbers
  capture: Vector3 | undefined // where the reflections in the sheet are taken from

  // Film and effects
  filmWet: number // share of the film's own look
  printContrast: number
  halation: number
  stockAmount: number
  optics: Numbers // rays, trails and the time lens
  sends: Numbers // of each effect to each zone
  dyed: boolean // there is a map of pigment

  // On the way to another scene
  mix: { progress: number; shape: TransitionShape } | undefined
  effect: SlideFrame | undefined
  reveal: Reveal | undefined
}
