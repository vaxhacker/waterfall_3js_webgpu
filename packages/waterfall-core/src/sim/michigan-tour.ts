import { scenes as cliff } from '@waterfallsim/studio/scene/michigan-cliff'
import { scenes as woods } from '@waterfallsim/studio/scene/michigan-woods'
import type { ReelCue } from '@waterfallsim/studio/scene/reels'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { ShotMove } from '@waterfallsim/studio/scene/shot'

export const scenes = [...cliff, ...woods]

// The road from Munising to Grand Marais, and a year to drive it: from the
// January moon to the last light of November at the falls beside the town.
//
// One melody plays all the way. Root, scale and seed never change, so notes
// ring on from one fall into the next, and only the instruments follow the
// season: glass in the frost, bows in the flood, felt when the leaves are down.
const year = {
  tempo: 60, audioTempo: 60, audioRoot: 110, audioResponse: 18,
  audioBrin: 62, audioBrinScale: 1, audioBrinSeed: 21, audioBrinDrift: 30,
  audioBrinBowsCycle: 34, audioBrinFeltCycle: 23, audioBrinGlassCycle: 29,
  audioBrinBowsAttack: 3.1, audioBrinFeltAttack: 0.1, audioBrinGlassAttack: 1.4,
  audioBrinTail: 22, audioBrinWidth: 84,
} satisfies Partial<Settings>

const move = (target: ShotMove['target'], change: Partial<ShotMove>): ShotMove => ({
  target, strength: 100, across: 0, push: 0, yaw: 0, tilt: 0, ease: 100, start: 0, finish: 100, ...change,
})
const stop = (scene: string, leave: Omit<ReelCue, 'scene' | 'shot' | 'patch'>, shot: ShotMove, patch: Partial<Settings>): ReelCue => ({
  scene, ...leave, shot, patch: { ...year, ...patch },
})

export const cues: ReelCue[] = [
  // January. The lamp in the ice is the only warm thing for miles, so go to it.
  stop('Munising Falls · Winter',
    { hold: 13, mode: 'Match', out: 2, in: 2, matchFrom: 2, matchTo: 2, matchX: 50, matchY: 45, matchZoom: 60, matchBlend: 100 },
    move('View', { push: 24, yaw: -12, tilt: 4 }),
    { audioBrinBows: 24, audioBrinFelt: 34, audioBrinGlass: 92, audioBrinLight: 62 }),
  // April. The ice lets go at the lip, and the whole road comes down.
  stop('Miners Falls',
    { hold: 12, mode: 'Soft morph', out: 2, in: 2, feather: 55, warp: 26, swirl: 0 },
    move('View', { push: -30, yaw: -9, tilt: 3 }),
    { frameRadius: 7.6, frameYaw: 35, framePitch: -8, audioBrinBows: 92, audioBrinFelt: 46, audioBrinGlass: 14, audioBrinLight: 38 }),
  // May, from the boat.
  stop('Bridalveil Falls',
    { hold: 14, mode: 'Fade', out: 1.6, in: 1.8, fadeLight: 6, fadeHue: 250, fadeTint: 70, fadeCurve: 1.2 },
    move('View', { push: 8, yaw: -7, tilt: 1 }),
    { audioBrinBows: 66, audioBrinFelt: 30, audioBrinGlass: 40, audioBrinLight: 44 }),
  // June, the next morning. Same place as the winter, and it takes a second look.
  stop('Munising Falls',
    { hold: 12, mode: 'Match', out: 2, in: 2, matchFrom: 1, matchTo: 1, matchX: 45, matchY: 24, matchZoom: 40, matchBlend: 100 },
    move('View', { push: 6, yaw: 16, tilt: -4 }),
    { frameYaw: -50, framePitch: -16, audioBrinBows: 28, audioBrinFelt: 90, audioBrinGlass: 52, audioBrinLight: 78 }),
  // July. The camera backs out over the lake until the sun is in the picture.
  stop('Spray Falls',
    { hold: 14, mode: 'Soft morph', out: 2, in: 2, feather: 70, warp: 10, swirl: 0 },
    move('View', { push: -26, yaw: -18, tilt: 1 }),
    { frameRadius: 6.6, frameYaw: -48, audioBrinBows: 84, audioBrinFelt: 74, audioBrinGlass: 62, audioBrinLight: 66 }),
  // August. Straight at the stairs, a hand above the water.
  stop('Mosquito Falls',
    { hold: 12, mode: 'Cut', out: 0, in: 0 },
    move('View', { push: 17, yaw: 0, tilt: 1 }),
    { audioBrinBows: 18, audioBrinFelt: 84, audioBrinGlass: 30, audioBrinLight: 58 }),
  // October, early. Down the slide with the water.
  stop('Chapel Falls',
    { hold: 13, mode: 'Soft morph', out: 2, in: 2, feather: 60, warp: 18, swirl: 0 },
    move('Impact', { strength: 34, push: 26, yaw: -14, tilt: -5 }),
    { audioBrinBows: 40, audioBrinFelt: 58, audioBrinGlass: 74, audioBrinLight: 60 }),
  // October, late. The wide one, from end to end.
  stop('Tahquamenon Falls',
    { hold: 14, mode: 'Fade', out: 1.6, in: 2, fadeLight: 14, fadeHue: 28, fadeTint: 100, fadeCurve: 1 },
    move('View', { push: 6, yaw: 16, tilt: 2 }),
    { audioBrinBows: 96, audioBrinFelt: 40, audioBrinGlass: 20, audioBrinLight: 34 }),
  // November. The road ends here, between the spruces. Then the moon again.
  stop('Sable Falls',
    { hold: 15, mode: 'Fade', out: 2.4, in: 2, fadeLight: 0, fadeCurve: 1.4 },
    move('View', { push: 14, yaw: 2, tilt: 0, finish: 92 }),
    { audioBrinBows: 12, audioBrinFelt: 88, audioBrinGlass: 10, audioBrinLight: 26 }),
]
