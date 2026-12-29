/**
 * Settings that came after scenes were being shared, with the values that
 * older links and files get for them.
 */
import { stereoizer } from './stereoizer-design'
import { audioDefaults } from './audio-design'
import { hardwareField } from './hardware'
import { emptyFolders } from './control-folders'
import { emptyOctopus } from './octopus-design'
import { colorNames } from './color-design'
import { videoDefaults } from './video-rack'
import { analog } from './analog-design'
import { dyeEddyDefaults } from './dye'
import { limiterExtension } from './limiter-design'
import { fieldMics } from './field-mic-design'
import { floorDials } from './hard-floor'
import { insertDefaults, insertOwners, isSpaceInsert, masteringKeys, type Processor } from './insert-design'
import { studioAdditions } from './studio-additions'
import { mixerDefaults } from './mixer'
import { sceneryDefaults } from './scenery'
import { irDials } from './reverb-design'
import { beatDevil } from './beat-devil-design'
import { mood } from './mood-design'
import { scriptureRhythm } from './scripture-design'
import { scriptureWordsDefaults } from './scripture-words'
import { groupDefaults } from './setting-groups'
import { wf2080 } from './wf2080-design'
import { wf33 } from './wf33-design'
import { leakyPipe } from './leaky-pipe-design'

type StripKey = keyof typeof mixerDefaults | keyof typeof insertDefaults | keyof typeof analog.defaults
/** One strip's own faders, sends, saturation and effects, as they start. */
function strip<const Id extends string>(id: Id) {
  const groups = ['Mix', 'Fx', 'Tone'] as const
  const own = Object.entries({ ...mixerDefaults, ...insertDefaults, ...analog.defaults })
    .filter(([key]) => groups.some(group => key.startsWith(`audio${group}${id}`)))
  return Object.fromEntries(own) as Record<Extract<StripKey, `audio${typeof groups[number]}${Id}${string}`>, number>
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
  .filter(([key]) => masteringKeys.has(key) || isSpaceInsert(key) || insertOwners.get(key)?.key.startsWith('audioIR') || laterEffects.includes(insertOwners.get(key)!.device))) as Partial<typeof insertDefaults>

/** Settings added after scenes were already being shared. Links, files and
 * tours leave one out only when it is off, whatever their scene uses today. */
export const laterDefaults = {
  ...stereoizer.defaults,
  explorerFolders: emptyFolders,
  octopus: emptyOctopus,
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
  fallsOff: null,
  ...limiterExtension.defaults,
}
