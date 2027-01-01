/**
 * Settings that came after scenes were being shared, with the values that
 * older links and files get for them.
 */
import { stereoizer } from '@waterfallsim/studio/scene/stereoizer-design'
import { audioDefaults } from '@waterfallsim/studio/scene/audio-design'
import { hardwareField } from '@waterfallsim/studio/scene/hardware'
import { emptyFolders } from '@waterfallsim/studio/scene/control-folders'
import { emptyOctopus } from '@waterfallsim/studio/scene/octopus-design'
import { colorNames } from '@waterfallsim/studio/scene/color-design'
import { videoDefaults } from '@waterfallsim/studio/scene/video-rack'
import { type analog, resetAnalog } from '@waterfallsim/studio/scene/analog-design'
import { dyeEddyDefaults } from '@waterfallsim/studio/scene/dye'
import { limiterExtension } from '@waterfallsim/studio/scene/limiter-design'
import { fieldMics } from '@waterfallsim/studio/scene/field-mic-design'
import { floorDials } from '@waterfallsim/studio/scene/hard-floor'
import { deviceKeys, isInsert, insertDefaults, insertOwners, isMoving, isSpaceInsert, masteringKeys, type Processor } from '@waterfallsim/studio/scene/insert-design'
import { studioAdditions, towToneBank } from '@waterfallsim/studio/scene/studio-additions'
import { type mixerDefaults, resetStrip } from '@waterfallsim/studio/scene/mixer-design'
import type { Bus } from '@waterfallsim/studio/scene/strip-catalog'
import { sceneryDefaults } from '@waterfallsim/studio/scene/scenery'
import { irDials } from '@waterfallsim/studio/scene/reverb-design'
import { beatDevil } from '@waterfallsim/studio/scene/beat-devil-design'
import { mood } from '@waterfallsim/studio/scene/mood-design'
import { scriptureRhythm } from '@waterfallsim/studio/scene/scripture-design'
import { scriptureWordsDefaults } from '@waterfallsim/studio/scene/scripture-words'
import { groupDefaults } from '@waterfallsim/studio/scene/setting-groups'
import { wf2080 } from '@waterfallsim/studio/scene/wf2080-design'
import { wf33 } from '@waterfallsim/studio/scene/wf33-design'
import { leakyPipe } from '@waterfallsim/studio/scene/leaky-pipe-design'
import { noiseMachine } from '@waterfallsim/studio/scene/noise-machine-design'

type StripKey = keyof typeof mixerDefaults | keyof typeof insertDefaults | keyof typeof analog.defaults
/** One strip's own faders, sends, saturation and effects, as they start. */
function strip<const Id extends Bus>(id: Id) {
  // Follow the registered addresses in save order. The historic EQ controls
  // already belong to resetStrip. Only the local inserts come after them.
  const own: Partial<Record<StripKey, number>> = resetStrip(id)
  for (const key of Object.values(deviceKeys(id))) if (isInsert(key)) own[key] = insertDefaults[key]
  Object.assign(own, resetAnalog(id))
  return own as Record<Extract<StripKey, `audio${'Mix' | 'Fx' | 'Tone'}${Id}${string}`>, number>
}

const { floorErosion, seasonStrength, seasonLength, debrisRate } = floorDials.defaults
const { bloomReach, sunRelief, contactShade, localContrast } = sceneryDefaults
/** The depth and glow of 1.8.0. Three scenes that are older use them. */
export const depthDefaults = { bloomReach, sunRelief, contactShade, localContrast }

// Before standalone foundations, pools kept the banks and galleries
// cleared only the room. New edits save their chosen landscape.
export const fittedLandscape = { resortReplace: 0, hallCut: 1 }
/** Effects that came after scenes were being shared, on every strip. */
const laterEffects: readonly Processor[] = ['FUMAR0LE', 'AUDIOWARMER', 'Gate', ...colorNames, 'Converter']
const effects = Object.fromEntries(Object.entries(insertDefaults)
  .filter(([key]) => masteringKeys.has(key) || isMoving(key) || isSpaceInsert(key) || insertOwners.get(key)?.key.startsWith('audioIR') || laterEffects.includes(insertOwners.get(key)!.device))) as Partial<typeof insertDefaults>

/** Settings added after scenes were already being shared. Links, files and
 * tours leave one out only when it is off, whatever their scene uses today. */
export const laterDefaults = {
  ...stereoizer.defaults,
  explorerFolders: emptyFolders,
  octopus: emptyOctopus,
  audioHammerStrike: 0, audioMacawStrike: 0, audioWaterInput: 0, audioDiveInput: 0,
  bankLightmap: 0,
  ...groupDefaults,
  ...wf2080.defaults,
  ...wf33.defaults,
  ...dyeEddyDefaults,
  ...strip('Wf2080'),
  ...strip('Wf33'),
  ...effects,
  ...Object.fromEntries(studioAdditions),
  ...leakyPipe.defaults,
  ...strip('LeakyPipe'),
  ...noiseMachine.defaults,
  ...strip('NoiseMachine'),
  ...scriptureRhythm.defaults,
  ...scriptureWordsDefaults,
  ...depthDefaults,
  ...fieldMics.defaults,
  ...mood.defaults,
  audioCricketDistance: 22, audioCricketSeed: 271,
  audioChoirDrift: 28,
  audioWaterTone: -1, audioWaterMuteLevel: 0, audioWaterMuteTone: 0,
  audioChoirDetune: 6,
  audioBreakKit: 0,
  audioSynthWave: 0,
  ...fittedLandscape,
  floorErosion, seasonStrength, seasonLength, debrisRate,
  sunColumns: 0,
  ...videoDefaults,
  px24: null,
  ...irDials.defaults,
  ...Object.fromEntries(Object.entries({ ...audioDefaults, ...insertDefaults }).filter(([k]) => hardwareField(k))),
  audioTekherLoop: '', audioTekherLength: 16, audioTekherMemory: 0,
  chanceA: 50, chanceB: 50, chanceC: 50, chanceD: 50,
  ...beatDevil.defaults,
  audioReturnEchoLoopTone: 0,
  vintageEQ: null,
  vintageFX: null,
  audioEqEngine: 0, audioEqOversample: 0,
  ...Object.fromEntries(Object.entries(audioDefaults).filter(([key]) => isMoving(key))),
  fallsOff: null,
  stoppedVoices: null,
  ...limiterExtension.defaults,
  avenue: null,
  ...towToneBank.defaults,
}
