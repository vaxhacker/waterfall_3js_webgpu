import { channelIds, deviceKeys } from '@waterfallsim/studio/scene/insert-design'
import type { Parameter } from '@waterfallsim/studio/scene/settings'

/** Settings that pick a pattern instead of measuring something: seeds, and
 * counts that lay out everything again when they change. Halfway between two of
 * them lies a third pattern that belongs to neither scene. Run through the
 * numbers and the mist, the trees or the ribbons are dealt again many times a
 * second, so each scene keeps its own until the change to the next one is over.
 * A new seed or count belongs here. tests/pattern-picks.test.mjs asks for it. */
export const patternPicks: ReadonlySet<Parameter> = new Set<Parameter>([
  // Seeds
  'moteSeed', 'toastSeed', 'tubeSeed', 'pineSeed', 'pondSeed', 'patternSeed', 'orbSeed', 'glitchSeed', 'rackSeed',
  'audioNatureSeed', 'audioCricketSeed', 'audioTekherSeed', 'audioSankyokuSeed', 'audioBrinSeed', 'audioSynthSeed', 'audioBreakSeed',
  // The wear of the cassette on each strip, each return and the master
  ...[...channelIds, 'Master' as const].map(id => deviceKeys(id).audioTapeShellSeed!),
  // Water
  'fallBands', 'pourJets', 'metalCords', 'skipBurst', 'neonStreams', 'ventCount',
  // Plants and animals
  'pines', 'pineBranches', 'mangroves', 'palms', 'palmFronds', 'palmRibs', 'palmFruit', 'poppyCuts',
  'fungi', 'gillCount', 'capRepeats', 'tendrils', 'branches', 'lilyPads', 'lilyBlooms', 'frogs',
  'birds', 'bats', 'fish', 'rays', 'jellies', 'tankShoals',
  // Things that hang, fly or stand in the scene
  'orbCount', 'orbSatellites', 'orbRibbons', 'orbHalfTurns', 'orbSpikeCount', 'orbDripSites', 'shardCount', 'soapCount', 'veilFolds',
  'chainLinks', 'burstJets', 'toasters', 'toastSlices', 'roofWorkers', 'checkerTiles',
  'resortLanes', 'resortLamps', 'crtCount', 'crtColumns', 'crtLines', 'slabLines', 'slabBands',
  'xmasLights', 'xmasBaubles', 'xmasFigures', 'xmasGarlands', 'xmasGifts',
  'vrTowers', 'vrFloors', 'vrShips', 'vrSkyBands', 'vrQuant', 'neonTeeth', 'neonRows', 'neonCuts',
  // Keep each model and its material on its own side of a dissolve.
  'vrTempleForm', 'vrMillForm', 'vrTowerForm', 'vrShipForm', 'vrStudyForm',
  'vrTempleFinish', 'vrMillFinish', 'vrTowerFinish', 'vrShipFinish', 'vrStudyFinish',
  // Folding, petal layout, source selection and video memory have no intermediate states.
  'dubFolds', 'emitShape', 'routerSource', 'routerEffects', 'routerProgram', 'routerPreview', 'routerRecord', 'routerRecall',
  // Patterns of light and in the picture
  'tunnelDepth', 'tunnelSides', 'ribbonBands', 'whirlArms', 'codeRows', 'codeLayers', 'saverPetals',
  'demoFolds', 'pulseSpin', 'interfereSteps', 'folds', 'detailLayers', 'diagramMarks',
  'flareCount', 'flareSpikes', 'blades',
  'monoSteps', 'bandCount', 'celSteps', 'inkLevels', 'paletteSteps', 'palettePitch', 'guildBands', 'guildPixels',
  'n64Size', 'n64Rows', 'n64Bits', 'egaLines', 'rasterLines', 'bashBits', 'pixel',
  'rackLines', 'rackPitch', 'bashPlane',
  // Drawings, film, tears in the picture, code in the sky and lightning are dealt
  // anew, and this says how often. The number of the deal is the time of the
  // scene times this rate, so a rate that moves runs through many of them.
  'celRate', 'filmRate', 'scramble', 'codeRefresh', 'boltRate',
  // At 0 a walking deer waits on its own spot. Anything above puts it where the
  // time of the scene has brought it, up to a few meters along its way.
  'deerMovement',
])
