import { hardwareField } from '@waterfallsim/studio/scene/hardware'
/**
 * Every setting of a scene: where it starts, its range, and the scenes that
 * come with the app. Whoever imports a value from here gets all of them along.
 */
import { emptyFolders, type Folders } from '@waterfallsim/studio/scene/control-folders'
import { rackControls, videoDefaults } from '@waterfallsim/studio/scene/video-rack'
import { altarDefaults, altarDials, type AltarForm, type AltarMark, type AltarStone } from '@waterfallsim/studio/scene/altar'
import {emptyChains, type EffectChains} from '@waterfallsim/studio/scene/effect-chains'
import { once } from '@waterfallsim/studio/scene/once'
import { scored, scoreWiring, sensorScores } from '@waterfallsim/studio/scene/collections/sensor-patches'
import { performances } from '@waterfallsim/studio/scene/collections'
import { originalSuspension } from '@waterfallsim/studio/scene/suspended'
import scenes from './config/scenes.json'
import { core, initial, initialLiquid, initialOscillators, laterOscillators, sceneChoices } from '@waterfallsim/studio/scene/core-settings'
import { sanctuaryOpening } from '@waterfallsim/studio/scene/studio-materials'
import { addChainRoutes, naturalFalls } from '@waterfallsim/studio/scene/sidechain-presets'
import { flyby, habitat, hearth, soundBeds } from '@waterfallsim/studio/scene/scene-sounds'
import { cycleDefaults, schedule } from '@waterfallsim/studio/scene/forecast-cycle'
import { diveDefaults, diveDials } from '@waterfallsim/studio/scene/dive-design'
import { frameControls, frameDefaults } from '@waterfallsim/studio/scene/framing'
import { illuminationControls, illuminationDefaults } from '@waterfallsim/studio/scene/illumination'
import { moonlight } from '@waterfallsim/studio/scene/moonlight'
import { lensDefaults, lensControls, type lensProfiles, type opticalFilters } from '@waterfallsim/studio/scene/lens'
import { mixtureDefaults, mixtureControls } from '@waterfallsim/studio/scene/liquid-mix'
import { nozzle } from '@waterfallsim/studio/scene/nozzle'
import { cascadeDefaults, cascadeControls } from '@waterfallsim/studio/scene/cascade'
import { reliefs } from '@waterfallsim/studio/scene/reliefs'
import { terraces } from '@waterfallsim/studio/scene/terraces'
import { relics } from '@waterfallsim/studio/scene/relics'
import { orrery, orreryDefaults } from '@waterfallsim/studio/scene/orrery'
import { planetarium } from '@waterfallsim/studio/scene/planetarium'
import { foundry } from '@waterfallsim/studio/scene/foundry'
import { effluent } from '@waterfallsim/studio/scene/effluent'
import { liminal } from '@waterfallsim/studio/scene/liminal'
import { resort, resortDefaults } from '@waterfallsim/studio/scene/resort'
import { machines } from '@waterfallsim/studio/scene/machines'
import { suns } from '@waterfallsim/studio/scene/suns'
import { printmaking } from '@waterfallsim/studio/scene/printmaking'
import { mask } from '@waterfallsim/studio/scene/mask'
import { palace } from '@waterfallsim/studio/scene/palace'
import { drawing } from '@waterfallsim/studio/scene/drawing'
import { neon } from '@waterfallsim/studio/scene/neon'
import { syrup } from '@waterfallsim/studio/scene/syrup'
import { evergreen } from '@waterfallsim/studio/scene/evergreen'
import { treeRoots } from '@waterfallsim/studio/scene/tree-roots'
import { poppies, poppyChoices } from '@waterfallsim/studio/scene/poppies'
import { airjet } from '@waterfallsim/studio/scene/airjet'
import { orbits } from '@waterfallsim/studio/scene/orbits'
import { checker } from '@waterfallsim/studio/scene/checker'
import { floorDials } from '@waterfallsim/studio/scene/hard-floor'
import { industrial } from '@waterfallsim/studio/scene/industrial'
import { webWorld } from '@waterfallsim/studio/scene/vr-world'
import { idle } from '@waterfallsim/studio/scene/idle'
import { emptyLibrary, type MacroLibrary } from '@waterfallsim/studio/scene/macro-library'
import { sceneMasters, type SceneMacro } from '@waterfallsim/studio/scene/macro-dials'
import { pictureGroups } from '@waterfallsim/studio/scene/picture-devices'
import { emptyOctopus, octopusSettings, type Octopus } from '@waterfallsim/studio/scene/octopus-design'
import type { MacroLook } from '@waterfallsim/studio/scene/macro-look'
import { growth } from '@waterfallsim/studio/scene/growth'
import { wetPatterns } from '@waterfallsim/studio/scene/wet-patterns'
import { stability } from '@waterfallsim/studio/scene/stability'
import { waterLight } from '@waterfallsim/studio/scene/water-light'
import { dyeDefaults, dye, type dyeFeeds } from '@waterfallsim/studio/scene/dye'
import { flightControls } from '@waterfallsim/studio/scene/decompression'
import { nappe } from '@waterfallsim/studio/scene/nappe'
import { realFalls } from '@waterfallsim/studio/scene/real-falls'
import type { VintageBanks } from '@waterfallsim/studio/scene/vintage-effects'
import type { Pattern } from '@waterfallsim/studio/scene/px24'
import { placementSettings } from '@waterfallsim/studio/scene/moss'
import { debrisSettings } from '@waterfallsim/studio/scene/debris-design'
import { slabGroup } from '@waterfallsim/studio/scene/monolith'
import { type groupControls, type groupDefaults, settingGroups } from '@waterfallsim/studio/scene/setting-groups'
import { surgeChoices, surgeShape } from '@waterfallsim/studio/scene/surge-kinds'
import { repeatDefaults } from '@waterfallsim/studio/scene/surge-pattern'
import { rockSpray } from '@waterfallsim/studio/scene/rock-spray'
import { rockSettings } from '@waterfallsim/studio/scene/placed-rocks'
import { scriptureWordsDefaults } from '@waterfallsim/studio/scene/scripture-words'
import { whitewater } from '@waterfallsim/studio/scene/whitewater'
import { veil } from '@waterfallsim/studio/scene/veil'
import { sandControls, sandDefaults } from '@waterfallsim/studio/scene/sand'
import { whirlControls, whirlDefaults } from '@waterfallsim/studio/scene/whirlpool'
import { sceneryControls, sceneryDefaults, type hempForms, type horizonStyles, type plantLayouts } from '@waterfallsim/studio/scene/scenery'
import { worldCircuit, impossiblePlaces } from '@waterfallsim/studio/scene/places'
import { reels } from '@waterfallsim/studio/scene/reels'
import { night, terminal } from '@waterfallsim/studio/scene/night-effects'
import { landParts } from '@waterfallsim/studio/scene/land-parts'
import { ingredientDials, lava, lavaFire } from '@waterfallsim/studio/scene/lava'
import { beadShape } from '@waterfallsim/studio/scene/drop-profile'
import { saverDefaults, saverControls, saverScenes } from '@waterfallsim/studio/scene/saver'
import { moteDefaults, moteControls } from '@waterfallsim/studio/scene/motes'
import { oilDefaults, oilControls } from '@waterfallsim/studio/scene/oil'
import { skyDefaults, skyControls, constellations } from '@waterfallsim/studio/scene/sky'
import { splashDefaults, splashControls } from '@waterfallsim/studio/scene/splash'
import { steamDefaults, steamControls } from '@waterfallsim/studio/scene/steam'
import { fireDefaults, fireControls } from '@waterfallsim/studio/scene/fire'
import { stationDefaults, stationControls } from '@waterfallsim/studio/scene/station'
import { waterfrontDefaults, waterfrontControls } from '@waterfallsim/studio/scene/waterfront'
import { audioPresets } from '@waterfallsim/studio/scene/audio-design'
import { lifeDefaults, lifeControls, type mushrooms, habitats } from '@waterfallsim/studio/scene/life'
import { pond } from '@waterfallsim/studio/scene/pond'
import { copyValues, draftFrame, knownNames } from '@waterfallsim/studio/scene/frames'
import { headworksDefaults, works } from '@waterfallsim/studio/scene/headworks-design'
import { flood, floodDefaults } from '@waterfallsim/studio/scene/flood-memory'
import { rippleDefaults, rippleControls } from '@waterfallsim/studio/scene/ripples'
import { chainDefaults, chainControls } from '@waterfallsim/studio/scene/sidechain-design'
import type { DrumLane } from '@waterfallsim/studio/scene/break-score'
import type { GrainLane } from '@waterfallsim/studio/scene/grain-score'
import type { SceneLane } from '@waterfallsim/studio/scene/scene-signals'
import { voicingBank, buildupBank, cassetteBank, studioAdditions, studioBanks, towToneBank, withStudioEffects } from '@waterfallsim/studio/scene/studio-additions'
import { expansionKeys, insertDefaults, insertControls, isAddedInsert, type AddedInsertKey, isMoving, isSpaceInsert, masteringKeys, movingKeys, type MovingKey, type SpaceInsertKey } from '@waterfallsim/studio/scene/insert-design'
import { cliffSurfaceSettings, coastSettings } from '@waterfallsim/studio/scene/lake-cliff'
import { horseSettings } from '@waterfallsim/studio/scene/placed-horses'
import { mistfallSettings } from '@waterfallsim/studio/scene/mistfall'
import { stereoizer } from '@waterfallsim/studio/scene/stereoizer-design'
import { limiterExtension } from '@waterfallsim/studio/scene/limiter-design'
import { audioDefaults, audioControls } from '@waterfallsim/studio/scene/audio-design'
import { effectDefaults, effectControls } from '@waterfallsim/studio/scene/zone-effects'
import { gradeDefaults, gradeControls, type GradeSettings } from '@waterfallsim/studio/scene/zones'
import { colorDefaults, colorControls } from '@waterfallsim/studio/scene/color'
import { opticsDefaults, opticsControls } from '@waterfallsim/studio/scene/optics'
import { textureDefaults, textureControls } from '@waterfallsim/studio/scene/textures'
import { electronica } from '@waterfallsim/studio/scene/electronica'
import { questScenes } from '@waterfallsim/studio/scene/quest'
import { type waterfallShapes, designerDefaults, designerControls } from '@waterfallsim/studio/scene/designer'
import { type nozzles, pourControls, pourDefaults } from '@waterfallsim/studio/scene/pour'
import { lampDefaults, lampControls } from '@waterfallsim/studio/scene/lighting'
import { collection, category } from '@waterfallsim/studio/scene/gallery'
import { sceneTags } from '@waterfallsim/studio/scene/tags'
import { withLiquid, type Liquid } from '@waterfallsim/studio/scene/liquids'
export { liquids, withLiquid, type Liquid } from '@waterfallsim/studio/scene/liquids'
import {
  channels,
  initialClock,
  lfoDials,
  palette,
  sizes,
  type beds,
  type boltTypes,
  type Channel,
  type demos,
  type detail,
  type distortions,
  type dropObjects,
  type envelopeTargets,
  type filters,
  type horizons,
  type lettering,
  type LfoClock,
  type LfoKey,
  type looks,
  type models,
  type moonTypes,
  type paths,
  type planetTypes,
  type plumageLevels,
  type regions,
  type shapes,
  type shelters,
  type skies,
  type spaces,
  type stocks,
  type themes,
  type weatherTypes,
} from '@waterfallsim/studio/scene/setting-options'
export * from '@waterfallsim/studio/scene/setting-options'
export { authoredSettings, copySettings, draftFrame, isFrame, keepBlend, materializeFrame } from '@waterfallsim/studio/scene/frames'
type LaterLfoKey = Extract<LfoKey, keyof typeof laterOscillators>
const lfoTable = Object.entries(Object.fromEntries(
  channels.flatMap((id) => Object.entries(lfoDials).map(([key, dial]) => [key + id, dial])),
) as Record<LfoKey, (typeof lfoDials)[keyof typeof lfoDials]>)
const isLaterLfo = ([key]: readonly [string, unknown]) => Object.hasOwn(laterOscillators, key)
const { chanceA, chanceB, chanceC, chanceD, ...lfoControls } = Object.fromEntries(
  lfoTable.filter((entry) => !isLaterLfo(entry)),
) as Record<Exclude<LfoKey, LaterLfoKey>, (typeof lfoDials)[keyof typeof lfoDials]>
import { skipDefaults, skipControls, type skipPatterns } from '@waterfallsim/studio/scene/skipping'
import type { StoneColor, StoneShape } from '@waterfallsim/studio/scene/stone'
// Keep the positions of surviving dials. The two new Choir controls
// join the 1.23 bank after the released keys, outside the old Night Glass slots.
const { audioFieldRigResponse, audioChoirDrift, audioChoirDetune, audioBreakKit, audioSynthWave, audioBeatDevil,
  audioReturnEchoStereo, audioReturnEchoLoopTone, audioCricketDistance, audioCricketSeed, audioHammerStrike, audioMacawStrike, audioDiveInput, audioWaterInput, ...audio } = audioDefaults
const { audioFieldRigResponse: micResponseControl, audioChoirDrift: choirDriftControl, audioChoirDetune: choirDetuneControl, audioBreakKit: kitControl,
  audioSynthWave: waveControl, audioBeatDevil: beatControl, audioCricketDistance: distanceControl,
  audioReturnEchoStereo: stereoPanControl, audioReturnEchoLoopTone: loopToneControl, audioCricketSeed: seedControl, audioHammerStrike: hammerControl,
  audioMacawStrike: macawControl, audioDiveInput: diveControl, audioWaterInput: waterControl, ...dials } = audioControls
const colony = {
  controls: { audioCricketDistance: distanceControl, audioCricketSeed: seedControl },
  defaults: { audioCricketDistance, audioCricketSeed },
}
// Preserve the released 1.16 strip immediately after Monolith. Later
// processors extend every strip, including this one, at the end of the file.
function splitAudio<T extends object>(table: T) {
  type Machine = Extract<keyof T, `audio${'' | 'Mix' | 'Tone' | 'Fx'}NoiseMachine${string}`>
  type Added = Exclude<Extract<keyof T, AddedInsertKey>, Machine>
  type Space = Exclude<Extract<keyof T, SpaceInsertKey>, Machine>
  type Pipe = Exclude<Extract<keyof T, `audio${'' | 'Mix' | 'Tone' | 'Fx'}LeakyPipe${string}`>, Space | Added>
  type New = Extract<keyof T, 'audioTekherLength' | 'audioTekherMemory' | `audio${string}IR${string}`>
  const original = {}, machine = {}, pipe = {}, space = {}, added = {}, recent = {}, hardware = {}
  for (const [key, value] of Object.entries(table)) {
    if (Object.hasOwn(voicingBank.defaults, key)) continue
    if (Object.hasOwn(cassetteBank.defaults, key) || isMoving(key) || Object.hasOwn(towToneBank.defaults, key) || expansionKeys.has(key) || Object.hasOwn(buildupBank.defaults, key)) continue
    if (/^audio(?:Mix|Tone|Fx)?NoiseMachine/.test(key)) {
      Reflect.set(machine, key, value)
      continue
    }
    if (studioAdditions.has(key) || masteringKeys.has(key) || Object.hasOwn(limiterExtension.defaults, key) || Object.hasOwn(stereoizer.controls, key)) continue
    const group = hardwareField(key) ? hardware : key === 'audioTekherLength' || key === 'audioTekherMemory' || /^audio(?:Fx.+)?IR/.test(key)
      ? recent : isAddedInsert(key) ? added
      : isSpaceInsert(key) ? space : /^audio(?:Mix|Tone|Fx)?LeakyPipe/.test(key) ? pipe : original
    Reflect.set(group, key, value)
  }
  const mastering = Object.fromEntries(Array.from(masteringKeys).filter(key => !Object.hasOwn(machine, key)).map(key => [key, Reflect.get(table, key)]))
  return [original as Omit<T, Pipe | Space | Added | Machine | New | keyof typeof stereoizer.controls | keyof typeof limiterExtension.controls>, pipe as Pick<T, Pipe>, space as Pick<T, Space>, added as Pick<T, Added>, recent as Pick<T, New>, ...studioBanks(table), mastering as object, hardware, machine as Pick<T, Machine>] as const
}
const [originalAudio, pipeDefaults, spaceDefaults, addedDefaults, newAudio, studioDefaults, studioFXDefaults, masteringDefaults, hardwareDefaults, machineDefaults] = splitAudio({ ...audio, ...insertDefaults })
const [originalAudioControls, pipeControls, spaceControls, addedControls, newDials, studioControls, studioFXControls, masteringControls, hardwareControls, machineControls] = splitAudio({ ...dials, ...insertControls })
const { resortReplace, ...poolDefaults } = resortDefaults
const { resortReplace: replaceControl, ...poolControls } = resort.controls
// Keep the audio extensions after the Octopus and folder metadata.
// Later setting groups append after the studio dials and the two board banks.
const afterOctopus = settingGroups.findIndex(group => group === octopusSettings) + 1
const storedVintage = {
  controls: { audioReturnEchoLoopTone: loopToneControl },
  defaults: { audioReturnEchoLoopTone, vintageEQ: null, vintageFX: null },
}
// Pin these EQ controls to the final picture group of 1.22. New groups append after them.
const afterPicture = settingGroups.indexOf(pictureGroups[6]) + 1
// The original Stereoizer bank followed Mistfall. New groups append after
// both so existing links and indexed settings keep their positions.
const afterMistfall = settingGroups.indexOf(mistfallSettings) + 1
// Pin the new inserts and their metadata before future setting groups.
// Appending a group must leave every existing file and control index unchanged.
const studio123 = {
  controls: {
    ...addedControls, chanceA, chanceB, chanceC, chanceD, ...newDials, ...hardwareControls,
    audioChoirDrift: choirDriftControl, audioChoirDetune: choirDetuneControl,
  },
  defaults: {
    ...addedDefaults, ...initial('chanceA', 'chanceB', 'chanceC', 'chanceD'),
    ...newAudio, audioTekherLoop: '', ...hardwareDefaults, fallsOff: null,
    audioChoirDrift, audioChoirDetune,
  },
}
const afterHorses = settingGroups.indexOf(horseSettings) + 1
const machineBank = { controls: machineControls, defaults: machineDefaults }
// The coast was the last released group. Future groups must follow these inputs.
const afterCoast = settingGroups.indexOf(coastSettings) + 1
const sensorBank = {
  controls: {
    audioHammerStrike: hammerControl, audioMacawStrike: macawControl,
    audioDiveInput: diveControl, audioWaterInput: waterControl,
  },
  defaults: { audioHammerStrike, audioMacawStrike, audioDiveInput, audioWaterInput, stoppedVoices: null },
}
// Append these together after moving EQ so no earlier strip or return changes address.
const stereoRoomBank = {
  controls: { ...buildupBank.controls, audioReturnEchoStereo: stereoPanControl },
  defaults: { ...buildupBank.defaults, audioReturnEchoStereo },
}
// Field mic controls already have published positions. Give the optional
// 1.31 response its own slot after the last 1.30 key in both scene tables.
const micResponseBank = {
  controls: { audioFieldRigResponse: micResponseControl },
  defaults: { audioFieldRigResponse },
}
// E to H and the wave dials came after 1.32. They follow everything it had, so
// no older setting moves in a link or a file.
const laterLfoBank = {
  controls: Object.fromEntries(lfoTable.filter(isLaterLfo)) as Record<LaterLfoKey, (typeof lfoDials)[keyof typeof lfoDials]>,
  defaults: laterOscillators,
}
const afterCliffs = settingGroups.indexOf(cliffSurfaceSettings) + 1
const audioTable = { ...audio, ...insertDefaults }, dialTable = { ...dials, ...insertControls }
const movingBank = {
  controls: Object.fromEntries(Array.from(movingKeys).map(key => [key, Reflect.get(dialTable, key)])) as Pick<typeof dialTable, MovingKey>,
  defaults: Object.fromEntries(Array.from(movingKeys).map(key => [key, Reflect.get(audioTable, key)])) as Pick<typeof audioTable, MovingKey>,
}
// Avenue follows the cliffs, the last group of 1.28.
const avenueBank = { controls: {}, defaults: { avenue: null } }
const storedGroups = [
  ...settingGroups.slice(0, afterOctopus),
  { controls: studioControls, defaults: studioDefaults },
  storedVintage,
  ...settingGroups.slice(afterOctopus, afterPicture),
  { controls: masteringControls, defaults: masteringDefaults },
  ...settingGroups.slice(afterPicture, afterMistfall),
  stereoizer,
  studio123,
  limiterExtension,
  colony,
  ...settingGroups.slice(afterMistfall, afterHorses),
  machineBank,
  ...settingGroups.slice(afterHorses, afterCoast),
  sensorBank,
  ...settingGroups.slice(afterCoast, afterCliffs),
  avenueBank,
  towToneBank,
  {
    controls: Object.fromEntries(Object.entries(insertControls).filter(([key]) => expansionKeys.has(key))),
    defaults: Object.fromEntries(Object.entries(insertDefaults).filter(([key]) => expansionKeys.has(key))),
  },
  movingBank,
  stereoRoomBank,
  micResponseBank,
  cassetteBank,
  voicingBank,
  laterLfoBank,
  // Future groups must leave the addresses of 1.32 and the LFOs in place.
  ...settingGroups.slice(afterCliffs),
]
const audioGroups = withStudioEffects(storedGroups, studioDefaults, {
  controls: studioFXControls, defaults: studioFXDefaults,
})
// Extensions of older instruments follow the last group in their release.
// Keep their saved positions when a later version adds another group.
function orderedGroups<P extends 'controls' | 'defaults', T extends object, U extends object>(
  part: P,
  extra: T,
  pipe: P extends 'controls' ? typeof pipeControls : typeof pipeDefaults,
  studio: U,
) {
  const groups = audioGroups.map(group => {
    if (group === placementSettings) return { ...group[part], ...extra }
    if (group === slabGroup) return { ...group[part], ...pipe }
    if (group === debrisSettings) return { ...group[part], ...studio }
    if (part === 'defaults' && group === octopusSettings)
      return { ...group.defaults, octopus: emptyOctopus, explorerFolders: emptyFolders }
    return group[part]
  })
  return Object.assign({}, ...groups) as (P extends 'controls' ? typeof groupControls : typeof groupDefaults & { octopus: Octopus; explorerFolders: Folders }) & T & typeof pipe & U & (typeof storedVintage)[P] & (typeof stereoizer)[P] & (typeof limiterExtension)[P] & (typeof colony)[P] & (typeof studio123)[P] & (typeof machineBank)[P] & (typeof sensorBank)[P] & (typeof avenueBank)[P] & (typeof stereoRoomBank)[P] & (typeof micResponseBank)[P] & (typeof laterLfoBank)[P]
}
// The Sun columns dial belongs with the light controls in the UI. Its saved
// position follows all 1.16 settings, including every Leaky Pipe insert.
const { sunColumns, ...landscapeDefaults } = sceneryDefaults
const { sunColumns: columnsControl, ...landscapeControls } = sceneryControls
export const motionDefaults = {
  ...moteDefaults,
  ...night.defaults,
  ...altarDefaults,
  ...lava.defaults,
  ...lavaFire.defaults,
  ...ingredientDials.defaults,
  ...beadShape.defaults,
  ...terminal.defaults,
  ...saverDefaults,
  ...oilDefaults,
  ...skyDefaults,
  ...illuminationDefaults,
  ...moonlight.defaults,
  ...cycleDefaults,
  ...diveDefaults,
  ...frameDefaults,
  ...landscapeDefaults,
  ...whirlDefaults,
  ...terraces.defaults,
  ...relics.defaults,
  ...reliefs.defaults,
  ...planetarium.defaults,
  ...orreryDefaults,
  ...foundry.defaults,
  ...effluent.defaults,
  ...liminal.defaults,
  ...poolDefaults,
  ...machines.defaults,
  ...suns.defaults,
  ...printmaking.defaults,
  ...mask.defaults,
  ...palace.defaults,
  ...drawing.defaults,
  ...neon.defaults,
  ...syrup.defaults,
  ...evergreen.defaults,
  ...treeRoots.defaults,
  ...poppies.defaults,
  ...poppyChoices,
  ...airjet.defaults,
  ...orbits.defaults,
  ...checker.defaults,
  ...initial('hardFloor'),
  ...floorDials.defaults,
  ...industrial.defaults,
  ...webWorld.defaults,
  ...idle.defaults,
  ...growth.defaults,
  ...pond.defaults,
  ...floodDefaults,
  ...headworksDefaults,
  ...wetPatterns.defaults,
  ...sceneMasters.defaults,
  effectChains: emptyChains,
  macroMap: [],
  macroLibrary: emptyLibrary,
  macroLook: undefined,
  ...whitewater.defaults,
  ...nappe.defaults,
  ...rockSpray.defaults,
  ...realFalls.defaults,
  ...rockSettings.defaults,
  ...scriptureWordsDefaults,
  ...flightControls.defaults,
  ...dyeDefaults,
  ...waterLight.defaults,
  ...stability.defaults,
  ...originalSuspension.defaults,
  ...veil.defaults,
  ...sandDefaults,
  ...cascadeDefaults,
  ...nozzle.defaults,
  ...mixtureDefaults,
  ...lensDefaults,
  ...splashDefaults,
  ...steamDefaults,
  ...fireDefaults,
  ...stationDefaults,
  ...waterfrontDefaults,
  ...core.tips.defaults,
  ...lifeDefaults,
  ...rippleDefaults,
  ...chainDefaults,
  ...originalAudio,
  routeAmounts: {},
  routeRanges: {},
  chainLanes: {},
  ...colorDefaults,
  ...gradeDefaults,
  ...effectDefaults,
  ...opticsDefaults,
  ...textureDefaults,
  ...designerDefaults,
  ...pourDefaults,
  ...skipDefaults,
  ...initial('altar'),
  ...core.altar.defaults,

  ...lampDefaults,
  ...core.skyLight.defaults,
  ...core.stone.defaults,
  ...core.julia.defaults,
  ...core.shading.defaults,
  ...core.ink.defaults,

  ...core.drops.defaults,
  ...core.station.defaults,

  ...core.jets.defaults,
  ...core.monuments.defaults,

  ...initial('riverEnabled', 'riverLinked'),
  ...core.riverBed.defaults,
  ...core.riverFlow.defaults,
  ...initial('shelter', 'backdrop'),
  ...core.fire.defaults,
  ...core.sky.defaults,

  ...initial('demo', 'birdDetail'),
  ...core.rocks.defaults,
  ...core.palms.defaults,
  ...core.fungi.defaults,
  ...core.channel.defaults,
  ...core.upstream.defaults,
  ...core.demo.defaults,
  ...core.lens.defaults,
  ...core.cold.defaults,
  ...core.ridge.defaults,
  ...core.ice.defaults,
  ...core.drips.defaults,
  ...core.earth.defaults,

  ...initial('lettering'),
  ...core.raster.defaults,
  ...initial('theme'),
  ...core.desktop.defaults,
  ...core.leaves.defaults,
  routes: {},
  lfoClock: initialClock,
  ...core.clocks.defaults,
  ...initialOscillators,
  ...initial('planetType', 'moonType', 'boltType', 'stock'),
  ...core.astronomy.defaults,
  ...core.lightning.defaults,
  ...core.boiling.defaults,
  ...core.film.defaults,
  ...core.glitch.defaults,
  ...core.bash.defaults,

  ...core.fractal.defaults,
  ...core.birds.defaults,
  ...core.mixtures.defaults,
  ...core.foreground.defaults,

  ...initial('filter', 'hdr'),
  ...core.display.defaults,
  ...core.pool.defaults,

  ...core.motion.defaults,
  ...core.gusts.defaults,
  ...core.waves.defaults,
  ...initial('pattern'),
}
export const controls = {
  ...moteControls,
  ...night.controls,
  ...altarDials.controls,
  ...lava.controls,
  ...lavaFire.controls,
  ...ingredientDials.controls,
  ...beadShape.controls,
  ...terminal.controls,
  ...saverControls,
  ...oilControls,
  ...skyControls,
  ...illuminationControls,
  ...moonlight.controls,
  ...schedule.controls,
  ...diveDials.controls,
  ...frameControls,
  ...landscapeControls,
  ...whirlControls,
  ...terraces.controls,
  ...relics.controls,
  ...reliefs.controls,
  ...planetarium.controls,
  ...orrery.controls,
  ...foundry.controls,
  ...effluent.controls,
  ...liminal.controls,
  ...poolControls,
  ...machines.controls,
  ...suns.controls,
  ...printmaking.controls,
  ...mask.controls,
  ...palace.controls,
  ...drawing.controls,
  ...neon.controls,
  ...syrup.controls,
  ...evergreen.controls,
  ...treeRoots.controls,
  ...poppies.controls,
  ...airjet.controls,
  ...orbits.controls,
  ...checker.controls,
  ...floorDials.controls,
  ...industrial.controls,
  ...webWorld.controls,
  ...idle.controls,
  ...growth.controls,
  ...pond.controls,
  ...flood.controls,
  ...works.controls,
  ...wetPatterns.controls,
  ...sceneMasters.controls,
  ...whitewater.controls,
  ...nappe.controls,
  ...rockSpray.controls,
  ...realFalls.controls,
  ...flightControls.controls,
  ...dye.controls,
  ...waterLight.controls,
  ...stability.controls,
  ...originalSuspension.controls,
  ...veil.controls,
  ...sandControls,
  ...cascadeControls,
  ...nozzle.controls,
  ...mixtureControls,
  ...lensControls,
  ...splashControls,
  ...steamControls,
  ...fireControls,
  ...stationControls,
  ...waterfrontControls,
  ...core.tips.controls,
  ...lifeControls,
  ...rippleControls,
  ...chainControls,
  ...originalAudioControls,
  ...colorControls,
  ...gradeControls,
  ...effectControls,
  ...opticsControls,
  ...textureControls,
  ...designerControls,
  ...pourControls,
  ...skipControls,
  ...core.altar.controls,

  ...lampControls,
  ...core.skyLight.controls,
  ...core.stone.controls,
  ...core.julia.controls,
  ...core.shading.controls,
  ...core.ink.controls,

  ...core.desktop.controls,
  ...core.leaves.controls,
  ...core.rocks.controls,
  ...core.palms.controls,
  ...core.fungi.controls,
  ...core.channel.controls,
  ...core.riverFlow.controls,
  ...core.riverBed.controls,
  ...core.upstream.controls,
  ...core.demo.controls,
  ...core.lens.controls,
  ...core.cold.controls,
  ...core.ice.controls,
  ...core.ridge.controls,
  ...core.drips.controls,
  ...core.earth.controls,
  ...core.fire.controls,
  ...core.sky.controls,
  ...core.jets.controls,
  ...core.monuments.controls,
  ...core.drops.controls,
  ...core.station.controls,
  ...core.clocks.controls,
  ...lfoControls,
  ...core.astronomy.controls,
  ...core.lightning.controls,
  ...core.boiling.controls,
  ...core.film.controls,
  ...core.glitch.controls,
  ...core.raster.controls,
  ...core.bash.controls,

  ...core.fractal.controls,
  ...core.birds.controls,
  ...core.mixtures.controls,
  ...core.foreground.controls,

  ...core.display.controls,
  ...core.pool.controls,

  ...core.motion.controls,
  ...core.gusts.controls,
  ...core.waves.controls,
  ...core.falls.controls,
  ...core.winter.controls,
  ...core.rain.controls,
  ...core.light.controls,
  ...core.objects.controls,
  ...core.waveMotion.controls,
  ...core.plants.controls,
  ...core.view.controls,
  ...core.textures.controls,

  ...core.flow.controls,
  ...core.fluid.controls,
  ...core.surface.controls,
  ...core.optics.controls,
  ...core.physics.controls,
  ...core.sun.controls,
  ...core.tools.controls,
  ...core.space.controls,
  ...core.fov.controls,
  ...core.pour.controls,
  ...orderedGroups('controls', { resortReplace: replaceControl }, pipeControls, {
    sunColumns: columnsControl,
    audioBreakKit: kitControl,
    audioSynthWave: waveControl,
    ...spaceControls,
    ...rackControls,
    ...core.packets.controls,
    audioBeatDevil: beatControl,
  } as const),
} as const
export type Parameter = keyof typeof controls
export type RouteRange = {
  min: number; max: number; scale: number; curve: number
  /** Optional SC envelope endpoints in percent, before shared depth. */
  sourceMin?: number; sourceMax?: number
}
// A missing entry keeps the original combined detector. Lane assignments
// survive a source change without binding the file to a particular device.
export type ChainLane = 1 | 2 | 3 | SceneLane | GrainLane | DrumLane
export type Settings = Record<Parameter, number> & Omit<typeof groupDefaults, Parameter> & GradeSettings & VintageBanks &
  Record<`shape${Channel}`, (typeof shapes)[number]> &
  Record<`${'sync' | 'loop' | 'envelope'}${Channel}`, boolean> &
  /** The LFO that pushes this one. Its own letter bends it with its own wave. */
  Record<`fmFrom${Channel}`, Channel> &
  Record<`envelopeTo${Channel}`, (typeof envelopeTargets)[number]> & {
    avenue: import('@waterfallsim/studio/scene/avenue').AvenueRack | null
    px24: Pattern | null
    // An explicit stop of routed Falls. Older zero-based automation can still play.
    fallsOff: true | null
    stoppedVoices: readonly import('@waterfallsim/studio/scene/voice-power').SwitchedVoice[] | null
    effectChains: EffectChains
    octopus: Octopus
    macroMap: readonly SceneMacro[]
    explorerFolders: Folders
    macroLibrary: MacroLibrary
    macroLook: MacroLook | undefined
    lfoClock: LfoClock
    mushroom: (typeof mushrooms)[number]
    routeAmounts: Partial<Record<Parameter, Partial<Record<number, number>>>>
    routeRanges: Partial<Record<Parameter, Partial<Record<number, RouteRange>>>>
    chainLanes: Partial<Record<Parameter, ChainLane>>
    routes: Partial<Record<Parameter, number>>
    theme: (typeof themes)[number]
    orreryEnabled: boolean
    orrerySolar: boolean
    orreryPhaseLock: boolean
    philterBypass: boolean
    demoBypass: boolean
    juliaBypass: boolean
    bashBypass: boolean
    rackBypass: boolean
    rackSyncOff: boolean
    rackAirOff: boolean
    rackColorOff: boolean
    rackFoldOff: boolean
    rackPatternOff: boolean
    rackLoopOff: boolean
    rackFreeze: boolean
    rackRiftOff: boolean
    saverBypass: boolean
    hallBypass: boolean
    resortEnabled: boolean
    filmBypass: boolean
    followFocus: boolean
    lensProfile: (typeof lensProfiles)[number]
    opticalFilter: (typeof opticalFilters)[number]
    opticsBypass: boolean
    profileBypass: boolean
    filterBypass: boolean
    planetType: (typeof planetTypes)[number]
    moonType: (typeof moonTypes)[number]
    boltType: (typeof boltTypes)[number]
    stock: (typeof stocks)[number]

    filter: (typeof filters)[number]
    chainCompress: boolean
    hdr: boolean
    pattern: (typeof distortions)[number]
    lettering: (typeof lettering)[number]
    demo: (typeof demos)[number]
    birdDetail: (typeof plumageLevels)[number]
    shelter: (typeof shelters)[number]
    backdrop: (typeof horizons)[number]
    horizonStyle: (typeof horizonStyles)[number]
    plantLayout: (typeof plantLayouts)[number]
    hempForm: (typeof hempForms)[number]
    waterfallShape: (typeof waterfallShapes)[number]
    nozzle: (typeof nozzles)[number]
    hardFloor: boolean
    floodEnabled: boolean
    worksEnabled: boolean
    /** Last audible BAD MATH decisions in clock order. Empty while evolving. */
    audioTekherLoop: string
    /** Words of the readings set to repeat or rest, see scripture-words.ts. */
    scriptureWords: string
    worksDivider: boolean
    pourLocked: boolean
    autoSkip: boolean
    skipPattern: (typeof skipPatterns)[number]
    skipShape: StoneShape
    skipColor: StoneColor
    dyeEnabled: boolean
    dyeHold: boolean
    dyeFeed: (typeof dyeFeeds)[number]
    riverEnabled: boolean
    riverLinked: boolean
    look: (typeof looks)[number]
    region: (typeof regions)[number]
    weather: (typeof weatherTypes)[number]
    ball: (typeof dropObjects)[number]
    path: (typeof paths)[number]
    altar: boolean
    altarForm: AltarForm
    altarMark: AltarMark
    altarStone: AltarStone
    fire: boolean
    weatherCycle: boolean
    diveEnabled: boolean
    diveLoop: boolean
    inverted: boolean
    bars: boolean
    liquidB: Liquid
    liquidC: Liquid
    liquidD: Liquid
    liquid: Liquid
    bed: (typeof beds)[number]
    space: (typeof spaces)[number]
    sky: (typeof skies)[number]
    size: (typeof sizes)[number]
    quality: (typeof detail)[number]
    model: (typeof models)[number]
    aa: boolean
    ao: boolean
    trace: boolean
    shadows: boolean
    foliage: boolean
  }

export const defaults: Settings = {
  ...initial('philterBypass', 'demoBypass', 'juliaBypass', 'bashBypass', 'saverBypass', 'hallBypass', 'filmBypass'),
  ...motionDefaults,
  ...initialLiquid,
  ...initial('look', 'region', 'weather', 'ball', 'path', 'fire', 'inverted', 'bars'),
  ...core.falls.defaults,
  ...core.winter.defaults,
  ...core.rain.defaults,
  ...core.light.defaults,
  ...core.objects.defaults,
  ...core.waveMotion.defaults,
  ...core.plants.defaults,
  ...core.view.defaults,
  ...core.textures.defaults,

  ...core.flow.defaults,
  ...core.surface.defaults,
  ...core.physics.defaults,
  ...core.sun.defaults,
  ...core.tools.defaults,
  ...core.space.defaults,
  ...core.fov.defaults,
  ...core.pour.defaults,
  ...initial('bed', 'space', 'sky', 'size', 'quality', 'model', 'aa', 'trace', 'ao', 'shadows', 'foliage'),
  // Links and saved work count on the order of settings. The older groups are
  // named above and here to keep their places. New ones follow by themselves.
  ...surgeChoices,
  ...surgeShape.defaults,
  ...repeatDefaults,
  ...orderedGroups('defaults', { resortReplace }, pipeDefaults, {
    sunColumns,
    audioBreakKit,
    audioSynthWave,
    ...spaceDefaults,
    ...videoDefaults,
    px24: null,
    audioBeatDevil,
  }),
}

/** Every setting, in order. Listing the thousands of names again takes about
 * as long as copying their values. */
export const settingNames: readonly (keyof Settings)[] = Object.keys(defaults) as (keyof Settings)[]

knownNames(settingNames)

export interface Preset {
  name: string
  description: string
  options: Partial<Settings>
  /** Opening time in seconds for this card's live preview only. */
  previewAt?: number
  tags?: readonly string[]
}

/** Static scene values override shared sound and landscape layers. A liquid
 * supplies its physical properties just as it does in the editor. */
function coreScene(name: keyof typeof scenes, ...layers: Partial<Settings>[]): Preset {
  const scene = scenes[name]
  if (typeof scene?.description !== 'string' || !scene.description.trim() || !scene.options || Array.isArray(scene.options) ||
      typeof scene.options !== 'object') throw Error(`Invalid scene: ${name}`)
  const options: Partial<Settings> = Object.assign({}, ...layers)
  for (const [key, value] of Object.entries(scene.options)) {
    if (!Object.hasOwn(defaults, key)) throw Error(`Unknown setting in ${name}: ${key}`)
    if (Object.hasOwn(controls, key)) {
      const [, min, max] = controls[key as Parameter]
      if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
        throw Error(`Invalid number in ${name}: ${key}`)
    } else if (Object.hasOwn(sceneChoices, key)) {
      const choices: readonly string[] = sceneChoices[key as keyof typeof sceneChoices]
      if (typeof value !== 'string' || !choices.includes(value))
        throw Error(`Invalid choice in ${name}: ${key}`)
      if (key === 'liquid') {
        // Explicit physical edits win even when they precede the liquid in JSON.
        for (const [field, amount] of Object.entries(withLiquid(value as Liquid)))
          if (field === 'liquid' || !Object.hasOwn(scene.options, field)) Reflect.set(options, field, amount)
        continue
      }
    } else if (typeof defaults[key as keyof Settings] !== 'boolean' || typeof value !== 'boolean') {
      throw Error(`Invalid switch in ${name}: ${key}`)
    }
    Reflect.set(options, key, value)
  }
  return { name, description: scene.description, options }
}

const sources: Preset[] = [
  // On a phone the fall fills the screen, and at full speed its strands
  // flicker over the flash limit.
  // Keep the roll over the sill, then let the seven ribbons open at uneven intervals.
  // Low sun catches the left bank without drawing a bright band across the crest.
  coreScene('Hidden Sanctuary', sanctuaryOpening, addChainRoutes(defaults, naturalFalls)),
  coreScene('Golden Hour', habitat('After sunset', 67, 43)),
  coreScene('Ember Grotto', soundBeds.stone, hearth('Pine logs', -24)),
  // Carry the frozen curtain past the shoulders of the basalt shelf.
  coreScene('First Snow', soundBeds.snow),
  coreScene('Jade Monsoon', soundBeds.storm, habitat('Fern canopy', 512, 47)),
  coreScene('Red Maple Pass', habitat('High meadow', 841, 29)),
  coreScene('Ice Cathedral'),
  coreScene('Silver Meadow', habitat('High meadow', 161, 32)),
  coreScene('Hailstone', soundBeds.snow),
  coreScene('Emerald Falls'),
  coreScene('Infinite Fold', soundBeds.orbit),
  coreScene('Caldera', soundBeds.molten),
  coreScene('Macaw Crossing', flyby(66, 84), habitat('Fern canopy', 377, 47)),
  coreScene('Cherry Rush', flyby(46, 42)),
  coreScene('Obsidian Forge', soundBeds.molten),
  coreScene('Through the Ferns', habitat('Fern canopy', 995, 16)),
  coreScene('Hemp Garden', habitat('High meadow', 417, 16)),
  coreScene('Helical Spring'),
  // At full speed the beads flickered on wide pictures too.
  coreScene('Liquid Mandala', soundBeds.metal),
  coreScene('Paper Canyon'),
  coreScene('The Sunken Forum', soundBeds.stone, flyby(55, 46)),
  coreScene('Temple of Tides', soundBeds.stone, hearth('Pine logs', -23)),
  coreScene('Periapsis', soundBeds.orbit),
  coreScene('Lunar Falls', soundBeds.orbit),
  // Steam and bubbles continue with no river discharge.
  coreScene('Boiling Mud Flats'),
  ...collection,
]
const questSounds = [
  'Ambient drift',
  'Falls',
  'High tides',
  'Drones',
  'Deep current',
  'Rain glass',
  'Ambient drift',
  'Tape dub',
  'Drones',
  'Deep current',
  'Rain glass',
] as const
for (const [i, quest] of questScenes.entries()) {
  const source = sources.find((p) => p.name === quest.scene)
  if (!source) throw Error('Unknown quest scene ' + quest.scene)
  sources.push({
    ...quest,
    options: { ...source.options, ...audioPresets[questSounds[i]!], ...quest.options },
  })
}
sources.push(
  ...electronica,
  ...habitats,
  ...constellations,
  ...saverScenes,
  ...worldCircuit,
  ...impossiblePlaces,
  ...reels.flatMap(({ scenes }) => scenes),
)
const originalOptions = sources.map(source => once(() => {
  const performance = performances[source.name]
  return performance ? { ...source.options, ...performance } : source.options
}))

// Before the four new inputs, an omitted routing table in an edited link
// meant the original performance, even if a factory card now has a route.
export function earlierWiring(index: number) {
  const card = sources[index]
  return card && sensorScores[card.name] ? scoreWiring(originalOptions[index]!()) : {}
}

export const presets = sources.map((source, index) => {
  const { name, description, tags, previewAt } = source
  const options = once(() => {
    const base = originalOptions[index]!()
    const score = sensorScores[name]
    return score ? scored(base, score) : base
  })
  return {
    name,
    description,
    group: category(name),
    previewAt,
    get options() {
      return options()
    },
    tags: tags ?? sceneTags[name] ?? [],
  }
})
function sceneTheme(group: string, s: Partial<Settings>): Settings['theme'] {
  if (s.filter === 'DOS' || s.filter === 'BBS ANSI' || s.filter === 'Game Boy' || s.look === 'Retro')
    return 'Arcade phosphor'
  if (s.liquid === 'Magma' || s.fire || s.altar) return 'Volcanic glass'
  if (s.region === 'Lunar surface') return 'Lunar dust'
  if (s.region === 'Pyramids' || s.sky === 'Sunset' || group === 'Ruins' || group === 'Geothermal')
    return 'Amber'
  if (s.backdrop === 'Deep space' || group === 'Space') return 'Orchid'
  if (group === 'Weather' || s.bed === 'Glacial ice' || s.region === 'Frozen moon') return 'Polar'
  if (group === 'Cinema' || s.look === 'Film') return 'Graphite'
  if (group === 'Math') return 'Aero glass'
  if (group === 'Demoscene' || group === 'Glitch lab') return 'Liquid neon'
  if (s.palms || s.shrubs || s.hemp) return 'Canopy'
  return 'Lagoon'
}
function populatePreset(target: Settings, index: number, current: Settings) {
  const item = presets[index]
  const theme = item?.options.theme ?? sceneTheme(item?.group ?? 'Other', item?.options ?? {})
  return Object.assign(target, palette(theme), item?.options, {
    routes: { ...item?.options.routes },
    size: current.size,
    quality: current.quality,
    hdr: current.hdr,
  })
}

/** Read-only lookup during search indexing. Read inherited fields directly.
 * A live editor, spread, structured clone or save always uses preset(). */
export function presetView(index: number): Readonly<Settings> {
  return populatePreset(draftFrame(defaults), index, defaults)
}

export function preset(index: number, current: Settings = defaults): Settings {
  return populatePreset(copyValues(defaults), index, current)
}

const slowToPrepare = ['rockSpray', 'realFootLine', 'realLight', 'realCoarsen', 'realGaps', 'realClumps', 'realSurges'] as const
/** Every scene, from this one on, by how long its effects compile. Falls that
 * strike rock or follow a real one take seconds, and so does stone with more
 * in it than most land has. */
export function scenesToPrepare(from: number) {
  const slow: number[] = [], quick: number[] = []
  for (let i = 0; i < presets.length; i++) {
    const scene = (from + i) % presets.length
    const { options } = presets[scene]!
    const heavy = slowToPrepare.some((key) => (options[key] ?? defaults[key]) > 0) || landParts(presetView(scene)).length > 0
    ;(heavy ? slow : quick).push(scene)
  }
  return { slow, quick }
}

export { resolution } from '@waterfallsim/studio/scene/display'
