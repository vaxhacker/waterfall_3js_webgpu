/**
 * The table of the numbers that shaders read, and what fills it. Whatever goes
 * wrong is told by the name of the field.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup } from './gpu-commands.mjs'

/** Switches on what would leave its numbers at zero. */
const busy = {
  oreForge: 1,
  tideWheel: 1,
  wizardHat: 3,
  surgeKind: 'Rockets',
  gateLights: 1,
  hallBays: 6,
  sunBPower: 1,
  sunCPower: 1,
  orbCount: 3,
  patternMix: 50,
  eq1Shift: 10,
  zoneSkyShift: 10,
  zoneSkyCrayon: 20,
  paletteIndexed: 60,
  sendBloomSky: 40,
  orreryEnabled: true,
  lilyPads: 12,
  palaceHeight: 0.7,
  resortEnabled: true,
  mixDoseC: 20,
  mixDoseD: 15,
  liquidMix: 40,
  machineRibs: 4,
  barrelCount: 3,
  riverEnabled: true,
  realHeight: 60,
  realSurges: 0.5,
  realPuffs: 1,
  dyeEnabled: true,
  dyeLead: 3,
  floodEnabled: true,
  altar: true,
  hempForm: 'Regular hemp',
  hemp: 40,
  celSteps: 4,
  stainTannin: 0.5,
  stainSilt: 0.4,
}

/** For the blocks that take a whole list: the fields, each with a setting, or a
 * choice of one, that moves it and nothing else in its block. A field that only
 * follows the state of the scene is left out. */
const settingsOf = {
  lamps: { lamps: 'keyPower', lampWhite: 'keyKelvin', lampAxis: 'keyBar' },
  designer: { fallShape: 'fallStrength', fallRibbons: 'fallBands', fallPath: 'fallBend' },
  drawnTextures: {
    outline: 'lineWeight',
    press: 'inkLift',
    dots: 'crossHatch',
    paper: 'printPaper',
    cartridge: 'n64Size',
    video: 'n64Fog',
    guild: 'guildFacets',
    realm: 'guildLight',
    beat: 'pulseRate',
    spectrum: 'pulseHue',
    finish: 'surfaceHue',
    folio: 'folioInk',
    vellum: 'folioPaper',
  },
  timeLens: {
    focusRays: 'rayFocus',
    expose: 'rayContrast',
    trail: 'trailGain',
    timeLens: 'bubbleRadius',
    lensTrim: 'shutter',
  },
  tints: {
    waterGrade: 'tintWaterHue',
    stoneGrade: 'tintStoneHue',
    plantGrade: 'tintPlantsHue',
    skyTintGrade: 'tintSkyHue',
    fireGrade: 'tintFireHue',
    darkGrade: 'tintShadowsHue',
    midGrade: 'tintMidtonesHue',
    brightGrade: 'tintHighlightsHue',
  },
  life: {
    caps: 'capWidth',
    mycelium: 'capFleck',
    school: 'fish',
    diving: 'animalSize',
    reef: 'seaHue',
  },
  wakes: { wakeSize: 'rippleSize', wakeWave: 'rippleSharp', wakeFx: 'rippleTwist' },
  quench: { vapor: 'steamLift', condensate: 'steamSize' },
  halos: {
    halo: 'sundogs',
    iceLight: 'dispersion',
    flare: 'flare',
    ghosts: 'flareFringe',
    galaxy: 'galaxyGain',
  },
  oil: { slick: 'slickScale', oilSkin: 'slickEdge' },
  motes: {
    emberFlow: 'emberLife',
    emberLight: 'emberSize',
    ashFlow: 'ashSize',
    pollenFlow: 'pollenSize',
    flyFlow: 'flySize',
    moteAir: 'moteSeed',
    fogFlow: 'fogSize',
    fogSite: 'fogX',
    mistFlow: 'mistRise',
    mistShape: 'mistSize',
    foil: 'glitterSize',
    sparkle: 'glitterSpread',
    glitter: 'glitterStars',
  },
  saver: {
    flight: 'toastScale',
    bread: 'toastGlide',
    enamel: 'toastHue',
    desktop: 'saverDim',
    saver: 'toastOrbit',
  },
  effects: {
    code: 'codeHue',
    terminal: 'codeDensity',
    scanline: 'codeSkew',
    tunnel: 'lattice',
    ribbons: 'ribbons',
    tank: 'aquarium',
    oscillo: 'saverHue',
  },
  scenery: {
    ranges: 'horizonHeight',
    ridge: 'horizonRoughness',
    whitewater: 'sprayLight',
    minerals: 'efflorescence',
    living: 'rootShade',
  },
  whirlpool: { whirl: 'whirlX', funnel: 'whirlFoam' },
  mixture: { ingredient: ['liquidB', 'Water'], blend: 'liquidMix', marbling: 'mixStretch' },
  transit: { cascadePhase: 'realPace', fallMotion: 'syrupRise', discharge: 'riverEnabled' },
  strands: {
    striae: 'threadScale',
    entrain: 'airPath',
    plunging: 'plumeHeight',
    impactSpan: 'syrupResistance',
    impactAxis: 'impactWidth',
  },
  skyVeils: {
    lunarDisc: 'lunarRadius',
    lunarLight: 'lunarHue',
    lunarFace: 'lunarRoll',
    veilSky: 'veilDensity',
    veilFold: 'veilSag',
    veilLight: 'veilHue',
    shardField: 'shardCount',
    shardShape: 'shardLength',
    shardOrbit: 'shardRadius',
    shardLight: 'shardHue',
  },
  growth: {
    season: 'plantAge',
    carpet: 'mossCover',
    lichens: 'lichen',
    spores: 'mold',
    hypha: 'fungusScale',
    climb: 'vineDrop',
    ivy: 'vineHue',
    support: 'vineWall',
  },
  lampLight: { beams: 'lampMist', lensLight: 'lampFlare', coating: 'flareCoating' },
  fireBody: {
    fireBed: 'fuelLoad',
    fireFlow: 'fireDraft',
    fireHeat: 'coreBoost',
    fireLamp: 'flickerRate',
    fireTrail: 'sparkSize',
  },
  waterfront: {
    wheelHub: 'tideWheel',
    isleSkiff: 'jetty',
    isleTurn: 'tideYaw',
    isleSignal: 'signalHue',
  },
  forge: {
    forgeGear: 'tideDrive',
    forgeDie: 'tideWheel',
    forgeHeat: 'forgeBlast',
    forgeFeed: 'forgeRace',
  },
  station: {
    stationLight: 'windowCoverage',
    stationGlass: 'hallDepth',
    stationYard: 'gateLights',
    stationSite: 'stackHeight',
    roofShift: 'roofWorkers',
  },
  city: {
    cityPlan: 'cityTowers',
    cityBuild: 'citySluice',
    cityGlow: 'neonHue',
    cityLight: 'cityWindows',
    cityAir: 'cityFog',
    cityCloud: 'cityClouds',
    cityDrain: 'outfallCount',
    cityHeat: 'barrelScale',
    cityFuel: 'barrelHeat',
    citySteel: 'cityRust',
    barrels: 'barrelX',
  },
  effluent: { sludge: 'scum', fluorescence: 'wasteGlow' },
  hall: {
    hall: 'hallBypass',
    ceramic: 'tileWidth',
    glaze: 'hallDeck',
    tubes: 'tubePower',
    ballast: 'tubeFlicker',
  },
  tubes: { tubeBody: 'tubeWear', tubeSpread: 'hallBeam' },
  machines: {
    machinePlan: 'machinePods',
    machineSkin: 'machinePaintHue',
    machineLight: 'machineLightHue',
    machineDrive: 'machineRobotZ',
  },
  suns: { stars: 'sunBHue', parhelia: 'sundogs', bowStars: 'bowTurn' },
  printmaking: {
    mono: 'monoMix',
    monoCurve: 'monoBlack',
    monoColor: 'monoHue',
    engrave: 'etchMix',
    engraver: 'etchFlow',
    cut: 'etchScratch',
    plates: 'colorBands',
    offsetInk: 'bandClock',
    glowInk: 'glowInk',
    inkBreak: 'glowInkEdge',
    diagram: 'diagram',
    engraved: 'diagramMarks',
  },
  mask: {
    carving: 'maskHue',
    maskOrigin: 'maskX',
    fossil: 'maskCrane',
    maskShape: 'maskJaw',
    patina: 'maskScale',
  },
  drawing: {
    cel: 'celSteps',
    celLine: 'celLine',
    celFilm: 'celRate',
    celBack: 'celBack',
    celEdge: 'celInkBleed',
    ega: 'egaLines',
    adventure: 'egaEdges',
    brush: 'brushRadius',
    knife: 'brushSnow',
    canvas: 'brushForest',
    workstation: 'vrFacet',
    wire: 'vrWire',
    vrSky: 'vrFog',
    modeler: 'vrQuant',
  },
  syrup: { syrup: 'syrupResistance', coiling: 'syrupFold', sugar: 'syrupLight' },
  whitewater: {
    brinkLight: 'crestRoll',
    breakup: 'fallThickness',
    breakupFlow: 'fallRoll',
    raft: 'foamDrift',
    rebound: 'toeLift',
    bubbleFeed: 'foamFeed',
    bubbleCell: 'foamCell',
    bubbleRaft: 'foamLace',
    bubbleLight: 'foamWall',
    bubbleBody: 'foamUnder',
    bubbleSkin: 'foamFilm',
    bubbleDetail: 'foamSort',
  },
  evergreens: { fir: 'pineHeight', cone: 'pineSway', needles: 'pineTips' },
  airJets: {
    fanSource: 'fanPower',
    fanAxis: 'fanYaw',
    fanCone: 'fanRadius',
    fogNozzle: 'fogJetX',
    fogAxis: 'fogYaw',
    fogPulse: 'fogJetLife',
    jetTint: 'fogTint',
  },
  orbits: {
    orbitMap: 'orbitPlane',
    orbitFrame: 'orbitX',
    orbitTrap: 'orbitBudget',
    orbitGrade: 'orbitHue',
  },
  checker: {
    checkBall: 'checkerBall',
    checkInk: 'checkerTilt',
    checkArc: 'checkerGloss',
    checkGrid: 'floorSize',
    checkTone: 'floorContrast',
  },
  industrial: {
    millStock: 'millScale',
    patinaWear: 'millRivets',
    millCoat: 'millStains',
    millRelief: 'millWarning',
  },
  webWorlds: {
    webShrine: 'vrTemple',
    webMotion: 'vrOrbLight',
    webMill: 'vrMill',
    webCity: 'vrFloors',
    webOrbit: 'vrShips',
    webStudy: 'vrShipSize',
    webInk: 'vrRepeat',
    sail: 'vrSailStart',
    mill: 'vrMillBrick',
  },
  airMotion: { stormTravel: 'leafSpeed' },
  idle: {
    hyper: 'hypercube',
    projection4: 'hyperWY',
    soap: 'idleHalo',
    lensFilm: 'soapDrift',
    plasma: 'soapWobble',
    contours: 'interfereClip',
    crt: 'crtCount',
    crtBank: 'crtYaw',
    crtStand: 'crtStand',
    crtVideo: 'crtFeed',
    crtRaster: 'crtLines',
    crtScope: 'crtScope',
  },
  planetarium: {
    worldLight: 'worldPower',
    worldAir: 'limbHue',
    worldCloud: 'cloudCover',
    worldStorm: 'zonalBands',
    worldRings: 'ringPitch',
    worldHaze: 'aerialHaze',
    worldShape: 'worldFlattening',
  },
  nappe: { jetSection: 'jetFeed', jetEdge: 'jetRibs', jetAir: 'jetScatter', jetSpray: 'jetBulk' },
  waterLight: {
    scatterBody: 'innerScatter',
    bowOne: 'bowGain',
    bowTwo: 'bowEcho',
    bowTrim: 'bowWidth',
    quicksilver: 'metalK',
    prismSource: 'orreryEnabled',
    prismCenter: 'bowX',
    prismExtent: 'bowSpan',
    prismAir: 'bowEchoWidth',
    prismWave: 'bowIridescence',
    prismColor: 'bowSaturation',
    metalFoot: 'metalMouth',
  },
  spheres: { sphereCast: 'orbIOR', sphereCenters: 'orbRadius' },
  wetPatterns: { wetPattern: 'patternMix', wetMask: 'patternStone', wetPigments: 'patternHue' },
  grade: {
    gradeMaster: 'gradeMix',
    gradeNeutral: 'neutralHue',
    gradeMode: 'paletteReverse',
    gradeMap: 'paletteContrast',
    gradeRange: 'gradeFloor',
    gradeBand: 'eq1Center',
    gradeTone: 'eq1Shift',
    gradeDrive: 'eqMix',
    gradeZone: 'zoneSkyShift',
    gradeCrayon: 'zoneSkyCrayon',
    gradeStops: 'palette1Position',
  },
  printCurve: { printCurve: 'toneMix', printColor: 'toneShoulder' },
  inks: {
    inkScreen: 'paletteIndexed',
    inkStyle: ['paletteWeave', 'Hatch'],
    inkRanges: 'paletteFoldA',
  },
  sends: { sends: 'sendBloomSky' },
  dye: {
    dye: 'dyeVeins',
    dyeA: 'dyeAHue',
    dyeB: 'dyeBHue',
    dyeC: 'dyeCHue',
    dyeTravel: 'dyeStir',
    dyeScale: 'dyeStation',
  },
  hemp: { hemp: 'hempWidth', hempTone: 'hempTint' },
  dropShape: { dropShape: 'dropAspect', dropWave: 'dropPulse' },
  orrery: { orrery: 'orrerySun', planetSun: 'orrerySolar', moonSun: 'orreryShadow' },
  neon: {
    neon: 'neonRidge',
    neonHue: 'neonLow',
    neonInk: 'neonGain',
    neonFlow: 'neonStreams',
    neonRange: 'neonAltitude',
    neonSun: 'neonSun',
    neonPalm: 'neonPalm',
  },
  decompression: { jetFlight: 'gasPressure', airOptics: 'sunHalo' },
  pond: {
    pondLife: 'lilyPads',
    pondBed: 'pondDrift',
    pondLeaf: 'lilyHue',
    pondFlower: 'lilyOpen',
    pondFilm: 'pondScum',
    pondFrog: 'frogLength',
    pondSites: 'stoneGateway',
    pondLeaps: 'frogHops',
  },
  palace: { palace: 'palaceHeight', hat: 'chacMool', hatFelt: 'wizardHatHue' },
  resort: {
    resort: 'stoneGateway',
    resortTile: 'resortPitch',
    resortGlaze: 'resortHue',
    resortTrim: 'resortBand',
    resortLines: 'hallDeck',
    resortLamps: 'resortLampHue',
    resortWater: 'resortWaterHue',
    resortShape: 'resortRadius',
  },
  altar: { altarCut: 'altarStroke', altarFinish: 'altarHue' },
  glass: {
    lensCurve: ['opticalFilter', 'Graduated ND'],
    filterGlass: ['opticalFilter', 'Blue 80A'],
  },
  moonlight: { moonRays: 'moonBeamWidth', moonAir: 'moonGlint', moonTone: 'moonWarmth' },
  phases: {
    ingredientC: ['liquidC', 'Blood'],
    ingredientD: ['liquidD', 'Blood'],
    dose: 'mixDoseC',
  },
  surges: { surgeForm: 'surgeSize', surgeKind: 'surgeBetween' },
  stain: { stain: 'stainClay', stainForm: 'stainStreaks' },
}

/** A scene that sends its numbers through some writers, over a trace of what
 * stood there before. */
function stage(writers = m.writers, trace = 0) {
  const { s, sim, rig, output, renderer } = setup(busy)
  const packed = new m.PackedGlobals(writers)
  renderer.packed.write = (frame) => {
    packed.numbers.fill(trace)
    packed.write(frame)
  }
  sim.time = 12.3
  const numbers = () => {
    renderer.render(output, rig, sim, s, 0)
    return packed.numbers.slice()
  }
  return { s, numbers }
}

const part = (numbers, { at, size }) => numbers.subarray(at, at + size)

/** The fields that no writer has filled. */
function unfilled(writers) {
  const trace = 123456
  const numbers = stage(writers, trace).numbers()
  return m.globalFields
    .filter((field) => part(numbers, field).includes(trace))
    .map(({ name }) => name)
}

/** The fields that stand still when their setting moves. */
function misplaced(writers, blocks = Object.keys(settingsOf)) {
  const { s, numbers } = stage(writers)
  // The first frames still choose their pipelines.
  for (let i = 0; i < 3; i++) numbers()
  const still = ([name, setting]) => {
    const [key, choice] = [setting].flat()
    const field = m.globalFields.find((one) => one.name === name)
    const before = part(numbers(), field)
    const was = s[key]
    s[key] = choice ?? another(key, was)
    const after = part(numbers(), field)
    s[key] = was
    return before.every((value, i) => value === after[i])
  }
  return blocks
    .flatMap((block) => Object.entries(settingsOf[block]))
    .filter(still)
    .map(([name]) => name)
}

/** Another value for a setting. */
function another(key, value) {
  if (typeof value === 'boolean') return !value
  const [, low, high] = m.controls[key]
  const next = low + (high - low) * 0.37
  return next === value ? high : next
}

test('the struct and the places follow from the table', () => {
  const names = m.globalFields.map(({ name }) => name)
  const twice = names.filter((name, i) => names.indexOf(name) !== i)
  assert.deepEqual(twice, [], 'two fields with one name')

  const lines = [...m.globalsCode.matchAll(/^ {2}(\w+): ([^\n]+),$/gm)]
  assert.deepEqual(
    lines.map(([, name, type]) => [name, type]),
    Object.values(m.globals).flatMap(Object.entries),
  )

  let end = 0
  for (const { name, size } of m.globalFields) {
    assert.equal(m.at[name], end, name)
    end += size
  }
  assert.equal(end, m.globalsLength)
  assert.ok(end <= m.globalsRoom, 'the buffers are too small')
})

test('every field is filled for each frame', () => {
  assert.deepEqual(unfilled(m.writers), [])
})

test('the numbers of a list land in the fields they are for', () => {
  assert.deepEqual(misplaced(m.writers), [])
})

test('a field that is missing or in the wrong place is named', () => {
  const { palms, oil } = m.writers
  const quiet = { set() {} }
  const missing = { ...m.writers, palms: (frame, to) => palms(frame, { ...to, crown: quiet }) }
  assert.deepEqual(unfilled(missing), ['crown'])

  const swap = (to) => ({ copy: (list) => to.copy([...list.slice(4), ...list.slice(0, 4)]) })
  const swapped = { ...m.writers, oil: (frame, to) => oil(frame, { ...to, all: swap(to.all) }) }
  assert.deepEqual(misplaced(swapped, ['oil']), ['slick', 'oilSkin'])

  const cut = (to) => ({ copy: (list) => to.copy(list.slice(4)) })
  const short = { ...m.writers, oil: (frame, to) => oil(frame, { ...to, all: cut(to.all) }) }
  assert.throws(() => stage(short).numbers(), /oil gets 4 numbers for 8 places/)
})

test('lip stones upload their six footprints and clear them on a blocked channel', () => {
  const { s, numbers } = stage()
  Object.assign(s, {
    space: 'Gorge',
    pattern: 'None',
    cityBasin: false,
    citySluice: false,
    riverEnabled: true,
    lipRocks: 75,
    rapids: 0.5,
  })
  const flow = m.globalFields.find((field) => field.name === 'lipFlow')
  const stones = m.globalFields.find((field) => field.name === 'lipStones')
  const wet = numbers()
  assert.deepEqual(Array.from(part(wet, flow)), [0.75, 6, Math.fround(m.riverVelocity(s)), 0.5])
  assert.equal(part(wet, stones).length, 24)
  for (let i = 0; i < 6; i++) {
    assert.ok(part(wet, stones)[4 * i + 2] > 0)
    assert.ok(part(wet, stones)[4 * i + 3] > 0)
  }
  s.region = 'Power station'
  const blocked = numbers()
  assert.deepEqual(Array.from(part(blocked, flow)), [0, 0, 0, 0.5])
  assert.ok(part(blocked, stones).every((value) => value === 0))
})
