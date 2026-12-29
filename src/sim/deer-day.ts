import { type PlacedDeer, writeDeer } from '@waterfallsim/studio/scene/placed-deer'
import type { ReelCue } from '@waterfallsim/studio/scene/reels'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { dissolve } from '@waterfallsim/studio/scene/shoot'
import { type ShotMove, shots } from '@waterfallsim/studio/scene/shot'
import type { SlideOptions } from '@waterfallsim/studio/scene/slides'
import { fadeRecipes } from '@waterfallsim/studio/scene/transition'

// One day with the deer, from the first light on the fjord to a moonbow. The
// camera waits on the bank behind them, so that they stand in front of the
// bright water, and they pay it no attention.
type Role = PlacedDeer['role']
type Stance = PlacedDeer['stance']
const at = (x: number, z: number, heading: number, role: Role, stance: Stance): PlacedDeer => ({ x, z, heading, role, stance })

function visit(
  scene: string,
  herd: PlacedDeer[],
  frame: [x: number, y: number, z: number, yaw: number, pitch: number, radius: number],
  move: Partial<ShotMove>,
  exit: SlideOptions,
  patch: Partial<Settings> = {},
): ReelCue {
  const [frameX, frameY, frameZ, frameYaw, framePitch, frameRadius] = frame
  return {
    scene,
    ...exit,
    shot: { ...shots['Slow push'], ease: 60, ...move },
    patch: {
      deer: writeDeer(herd),
      deerKind: 'White-tailed deer',
      deerSize: 1.15,
      deerAntlers: 0.85,
      path: 'Manual',
      intro: 0,
      aperture: 0,
      fov: 42,
      // No voices and no drums. They would run.
      audioApollo: 0,
      audioBeat: 0,
      audioSynth: 0,
      audioEuclid: 0,
      frameX, frameY, frameZ, frameYaw, framePitch, frameRadius,
      ...patch,
    },
  }
}

export const deerDay = {
  name: 'The Deer Were Here First',
  loop: true,
  cues: [
    visit('Air, With Morning in It', [at(6.67, 7.37, 290, 'male', 'Drinking')], [6.4, 1.35, 7.48, 24.8, 4.7, 5.2], { push: 10, yaw: -5 }, dissolve(13, 4)),
    // The mist on the pool closes over the picture and lifts again.
    visit('Before the First Road', [at(-4.43, 4, 110, 'female', 'Drinking'), at(-5.6, 4.9, 70, 'fawn', 'Standing')], [-4.08, 1.17, 4.14, -21.7, 3.6, 5.2], { push: 10, yaw: 5 }, { mode: 'Fade', hold: 12, out: 2, in: 2, ...fadeRecipes['White mist'], fadeLight: 58, fadeTint: 34, fadeHue: 172 }),
    // This close to a wide fall, the water has to come down slower to stay calm on a phone.
    visit('Hidden Sanctuary', [at(2.18, 3.22, 290, 'male', 'Drinking')], [1.9, 1.32, 3.25, 10.3, 3.6, 5.2], { push: 10, yaw: -5 }, dissolve(12, 4), { fallDirection: 0.48, zoneSheetBrightness: -0.2 }),
    visit('Blue Sky, Moon Still Up', [at(3.59, 8.65, 290, 'female', 'Standing'), at(4.9, 7.7, 300, 'fawn', 'Grazing')], [3.35, 1.7, 8.68, 8.1, -2, 5.2], { push: 10, yaw: 5 }, { mode: 'Wipe', hold: 12, out: 1.6, in: 1.8, wipeAngle: 75, wipeEdge: 60 }),
    visit('The Second Arch', [at(1.34, 3.55, 250, 'male', 'Standing'), at(3.8, 6.4, 290, 'female', 'Drinking')], [1.4, 1.9, 5, 6, -4, 7.5], { push: 10, yaw: 5 }, dissolve(12, 4), { audioField: 26, audioSpray: 12, audioRoar: 12, audioBells: 48 }),
    visit('The Last Warm Light', [at(4.29, 6.49, 290, 'male', 'Standing')], [3.94, 1.47, 6.62, 19.9, 4.8, 5.2], { push: 10, yaw: -5 }, dissolve(12, 4)),
    visit('A Place for the Mist', [at(4.65, 7.27, 290, 'male', 'Standing')], [4.1, 1.9, 7.4, 15.6, -3, 5.4], { push: 10, yaw: 5 }, dissolve(12, 4)),
    visit('Moon Crossing the Spray', [at(-3.1, 4.33, 70, 'male', 'Drinking')], [-2.73, 1.22, 4.4, -11.4, 3.6, 5.2], { push: 10, yaw: 5 }, { mode: 'Fade', hold: 14, out: 1.8, in: 2 }),
  ],
}
