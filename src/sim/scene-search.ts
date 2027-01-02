import { match, route } from '@waterfallsim/studio/scene/waterway'
import { lakeLand, oceanAmplitude } from '@waterfallsim/studio/scene/lake-cliff'
import { sceneBase } from '@waterfallsim/studio/scene/scene-base'
import { rackActive, rackVoices } from '@waterfallsim/studio/scene/video-rack'
import { searchEntry, searchQuery } from '@waterfallsim/studio/scene/library-search'
export { searchEntry, searchQuery, searchTags, tagKey, toggleTag } from '@waterfallsim/studio/scene/library-search'
import { blendNames, hasMixture } from '@waterfallsim/studio/scene/liquid-mix'
import { displayActive } from '@waterfallsim/studio/scene/philter'
import { industrialBeds } from '@waterfallsim/studio/scene/industrial'
import { branching } from '@waterfallsim/studio/scene/branches'
import { chantStyles } from '@waterfallsim/studio/scene/chant-score'
import { riverFlow } from '@waterfallsim/studio/scene/environment'
import { sceneFlashes } from '@waterfallsim/studio/scene/flashes'
import { worldEditions, worldFinishes } from '@waterfallsim/studio/scene/vr-world'
import { category, note } from '@waterfallsim/studio/scene/gallery'
import { channels } from '@waterfallsim/studio/scene/lfo-sources'
import { angleOfView } from '@waterfallsim/studio/scene/lens'
import { presetView, presets, type Settings } from '@waterfallsim/studio/scene/settings'

const groupTags: Record<string, string[]> = {
  Briarfall: ['RuneScape', 'OSRS', 'Old School RuneScape', 'fantasy', 'guild'],
  Screensavers: ['After Dark', 'desktop', 'retro'],
  'The Orchard Above the Storm': ['Bastion', 'fantasy', 'painterly'],
  'Hotline Broward County': ['Hotline Miami', 'Florida', 'neon', 'noir'],
  'The Rain Camera': ['lo-fi', 'lofi', 'ambient music', 'field recordings', 'weather'],
  'Committees of Manitoba': ['Boards of Canada', 'BoC', 'analog', 'film'],
  'Divine Moment of Truth': ['Divine Moments of Truth'],
  'Into K-Space': ['K-Space', 'KSpace', 'breakbeat'],
  'What if?': ['crypto', 'imaginary', 'simulated falls', 'impossible atlas'],
  'World falls': ['documentary', 'world tour', 'landmark'],
  'Natural wonders': ['nature', 'landscape'],
  'Field studies': ['nature', 'documentary'],
  'Game worlds': ['video game', 'fantasy'],
  'Glitch lab': ['glitch', 'distortion'],
  Demoscene: ['demo', 'visual effects'],
  Electronica: ['electronic music', 'music', 'synthwave'],
}

// Include the effects that are active, never the inactive controls' defaults.
// In particular a scene without a planet still has a planet type and phase.
export function settingTags(s: Settings, labels: readonly string[] = []) {
  const tags: string[] = [s.region, s.bed, s.sky, s.weather, s.look, s.space, s.theme]
  const add = (...values: string[]) => tags.push(...values)
  if (s.backdrop !== 'Landscape') add(s.backdrop, 'skybox', 'panorama')
  if (s.backdrop === 'Red eclipse' || s.backdrop === 'Blood firmament') add('occult', 'red sky')
  if (s.backdrop === 'Red eclipse') add('eclipse')
  if (s.backdrop === 'Milky Way') add('galaxy', 'stars')
  if (s.backdrop === 'Aurora' && !labels.includes('southern lights')) add('northern lights')
  if (s.backdrop === 'Violet dusk') add('classic twilight')
  if (s.horizonStyle !== 'None') add(s.horizonStyle)
  if (s.shelter !== 'Landscape') add(s.shelter)
  if (s.shelter === 'Deep cave' || s.region === 'Cavern') add('cave', 'grotto')
  if (s.region === 'Power station') {
    add('factory', 'industrial', 'power plant', 'substation', 'smokestacks', 'chimneys')
    if (s.windows && s.windowCoverage) add('lit windows')
    if (s.gateLights) add('sluice lamps')
  }
  if (s.region === 'Pyramids') add('egypt', 'desert')
  if (s.region === 'Lake cliff') add('sandstone', 'headland', 'shore', 'lake')
  if (s.beachWidth && lakeLand(s) && sceneBase(s) === 'landscape') add('beach', 'sand', 'coast')
  if (oceanAmplitude(s)) add('ocean', 'surf', 'breakers')
  if (s.region === 'Basalt gorge') add('basalt', 'lava', 'canyon', 'two falls', 'tiered pool', 'upper pool', 'plunge pool', 'forest', 'Multnomah Falls', 'Benson Bridge', 'Columbia River Gorge', 'Oregon')
  if (s.region === 'Ancient ruins') add('temple', 'columns', 'architecture')
  if (s.relicGate || s.relicBays) add('temple', 'flooded city', 'architecture')
  if (s.relicIbis) add('ibis', 'stone birds')
  if (s.relicSteps) add('flood stair')
  if (s.relicGauge) add('flood gauge', 'water level')
  if (s.relicDial) add('bronze dial', 'compass')
  if (industrialBeds.some((b) => b === s.bed)) add('industrial', 'industrial surfaces', 'mill')
  if (s.vrTemple || s.vrMill || s.vrShapes || Math.round(s.vrShips) || Math.round(s.vrTowers)) {
    add('WRLDS.WRL', 'VRML', 'VRML97', 'workstation', '1990s')
    const model = (id: keyof typeof worldEditions, ...labels: string[]) => {
      const { form, choices, finish } = worldEditions[id]
      const shape = choices[Math.round(s[form])]
      const coat = worldFinishes[Math.round(s[finish])]
      add(...labels)
      if (shape) add(shape)
      if (s.vrInlay && coat && coat !== worldFinishes[0]) add(coat)
    }
    if (s.vrTemple) {
      model('temple', 'temple', 'pavilion')
      if (s.vrOrb) add('orb')
    }
    if (s.vrMill) model('mill', 'windmill')
    if (Math.round(s.vrTowers)) model('towers', 'towers')
    if (Math.round(s.vrShips)) {
      model('ships', 'spaceships', 'aircraft')
      if (!Math.round(s.vrShipForm)) add('UFO')
    }
    if (s.vrShapes) model('study', 'study')
  }
  if (s.signalTower) add('signal tower', 'lighthouse', 'beacon')
  if (s.tideWheel) add('waterwheel', 'water wheel', 'tide mill')
  if (s.oreForge) add('forge', 'crucible', 'furnace', 'molten iron')
  if (s.oreForge && s.tideWheel) add('tilt hammer', 'headrace', 'overshot')
  if (s.jetty) add('jetty', 'pier', 'dock')
  if (s.skiff) add('skiff', 'boat', 'rowing boat')
  if (s.region === 'Lunar surface') add('moon', 'lunar')
  if (s.region === 'Cedar ravine') add('forest', 'cedar')
  if (s.region === 'Bamboo grove') add('jungle', 'bamboo')
  if (s.mossCover > 0 && (s.bed === 'Mossy basalt' || s.mossCover > 1 || s.propGrowth)) add('moss')
  if (s.lichen) add('lichen')
  if (s.mold) add('mold', 'mould')
  if (s.fungus) add('fungi', 'mycelium')
  if (s.fungus && s.fungusGlow) add('foxfire', 'bioluminescence', 'glow')
  const forks = branching(s)
  const climbing = s.vineDensity || (forks && s.branchRoots < 1)
  const vines = s.foliage && (climbing || s.vineDrop)
  if (s.growSeconds || s.propGrowth || s.mossCover > 1 || s.lichen || s.mold || s.fungus || vines || forks)
    add('growth')
  if (s.growSeconds || (s.iceGrowth && s.airTemp)) add('time lapse', 'timelapse')
  if (s.growSeconds && s.growCycle) add('regrowth')
  if (s.propGrowth) add('overgrown', 'reclaimed')
  const materials = blendNames(s)
  add(...materials)
  if (materials.length > 1) add('mixed liquids', 'blend', 'mixture')
  if (s.worksEnabled) add('headworks', 'dam', 'sluice', 'hydraulic', 'reservoir', 'spillway')
  if (tags.includes('Honey') || tags.includes('Molasses') || tags.includes('Maple syrup'))
    add('syrup', 'viscous', 'sticky')
  if (tags.includes('Molasses')) add('blackstrap', 'treacle')
  if (tags.includes('Magma')) add('lava', 'volcanic')
  if (tags.includes('Liquid metal')) add('mercury', 'quicksilver')
  if (tags.includes('Kool-Aid')) add('koolaid', 'punch')
  if (tags.includes('Elmer’s Glue')) add('glue', 'white glue', 'elmer')
  if (s.flow && s.fallStrength && s.waterfallShape !== 'Natural') add(s.waterfallShape)
  if (s.flow && s.fallDirection < 0) add('reverse', 'upward', 'reverse waterfall')
  if (s.flow && !s.fallDirection) add('suspended', 'stopped time')
  if (s.flow >= 16) add('flood', 'high flow')
  if (s.riverEnabled) add('river', 'upstream', 'rapids', 'headwaters')
  if (s.riverEnabled || s.waterwayEntry !== 'Match') {
    const { entry, source } = match(route(s))
    if (source !== 'Hidden') add(source)
    add(entry)
  }
  if (s.riverEnabled && s.dyeEnabled) {
    add('dye', 'pigment', 'tracer', 'flow printing')
    if (s.dyePaper) add('marbled paper', 'marbling')
  }
  if (s.patternMix) add('wet patterns', 'Gray Scott', 'reaction diffusion')
  if (s.toneMix && !s.gradeBypass && s.gradeMix) add('tone curve')
  if (s.whirlSpeed) add('whirlpool', 'vortex', 'eddy')
  if (s.freeze || s.bed === 'Glacial ice') add('ice', 'frozen', 'winter')
  if (s.weather === 'Blizzard') add('snow', 'winter', 'storm')
  if (s.weather === 'Snow') add('winter', 'snowfall')
  if (['Rain', 'Drizzle', 'Sideways rain'].includes(s.weather)) add('rain', 'rainy')
  if (s.lightning) add('lightning', 'flashes', 'thunder', 'storm', s.boltType)
  if (s.mist >= 30 || s.groundFog || s.fogClouds) add('mist', 'fog')
  if (s.fanPower) add('wind', 'fan', 'wind machine')
  if (s.fogClouds) add('fog machine', 'nozzle')
  if (s.fire) add('fire', 'campfire', 'embers', 'flame')
  if (s.altar) add('altar', 'ritual', 'occult')
  if (sceneBase(s) === 'landscape') {
    if (Math.round(s.barrelCount) > 0 && s.barrelFlame) add('fire', 'flame', 'burning barrels')
    if (s.deer) add('deer', s.deerKind, 'wildlife', 'animals')
    if (s.xmasTrees) add('christmas tree', s.xmasKind, 'trees')
    if (s.redwoods) add('redwoods', s.redwoodKind, 'trees')
    if (s.poppies) {
      add('poppy', 'poppies', 'flowers')
      if (s.poppyShare < 100) add(s.poppyKind)
      if (s.poppyShare > 0) add(s.poppyOther)
    }
  }
  if (s.ash) add('ash')
  if (s.glitter) add('glitter', 'sparkles')
  if (s.fireflies) add('fireflies', 'insects')
  if (s.foliage) {
    if (s.pines && s.palms < 16) add('evergreen', 'pine', 'spruce', 'trees')
    if (forks) {
      add('branching', 'space colonization')
      if (s.branchRoots) add('roots')
    }
    if (vines) {
      add('ivy', 'vines', 'creepers')
      if (climbing) add('climbing vines')
      if (s.vineDrop) add('hanging vines')
      if (s.vineFruit) add('flowers')
      if (s.vineFruit && s.vineGlow) add('glowing flowers', 'bioluminescence', 'glow')
    }
    if (s.autumn >= 50) add('autumn', 'fall colors')
    if (s.leafFall >= 15) add('falling leaves')
    if (s.hemp >= 55 || (s.hemp > 0 && s.hempForm !== 'Classic fans')) add('hemp', 'cannabis', 'marijuana')
    if (s.hemp > 0 && s.hempForm !== 'Classic fans') {
      add(s.hempForm)
      if (s.hempFlower > 0) {
        add('buds', 'flowers')
        if (s.hempResin > 0) add('trichomes', 'resin')
      }
    }
    if (s.grass >= 60) add('grass', 'reeds')
    if (s.shrubs >= 70) add('foliage', 'ferns')
  }
  if (s.palms) add('palms', 'palm trees', 'tropical')
  if (s.fungi) add('mushrooms', 'fungi', s.mushroom)
  if (s.fungi && s.spores) add('spores')
  if (s.birds) add('birds', 'macaws', 'parrots')
  if (s.bats) add('bats')
  const fish = s.fish || s.aquarium
  if (s.birds || s.bats || fish || s.jellies || s.rays) add('wildlife', 'animals')
  if (fish || s.jellies || s.rays) add('underwater')
  const pond = !s.hardFloor && (s.lilyPads || s.lilyBlooms)
  if (s.aquarium || s.jellies || s.rays || (s.fish && !pond)) add('marine life', 'ocean life', 'reef', 'aquarium')
  if (fish) add('fish', 'school')
  if (!s.hardFloor) {
    if (s.floodEnabled) add('flood memory', 'wet banks', 'high water')
    if (s.lilyPads || s.lilyBlooms || s.frogs || s.pondScum || s.duckweed) add('pond life')
    if (s.lilyPads) add('lily pads', 'lilypads', 'lilypad')
    if (s.lilyBlooms) add('water lilies', 'water lily', 'lilies', 'flowers')
    if (s.duckweed) add('duckweed')
    if (s.pondScum) add('pond scum', 'pondscum', 'algae')
    if (s.frogs) add('frogs', 'frog', 'amphibians', 'wildlife', 'animals')
  }
  if (s.jellies) add('jellyfish', 'jellies')
  if (s.rays) add('manta rays', 'rays')
  if ((s.fungi && s.bioGlow > 0.5) || ((s.jellies || s.rays || s.fish) && s.seaGlow)) add('bioluminescence', 'glow')
  if (tags.includes('bioluminescence')) add('bioluminescent')
  if (s.sky === 'Moonlight') add('night', 'moonlit')
  if (s.sky === 'Sunset') add('dusk', 'evening')
  if (s.sky === 'Sunlight') add('daylight')
  if (s.orreryEnabled) add('orrery', 'antikythera', 'orbits', 'planetary mechanics')
  if (s.orreryEnabled && s.orreryTide && !s.hardFloor) add('tides')
  const planet = s.orreryEnabled ? s.orreryPlanetRadius : s.planet
  const moon = s.orreryEnabled ? s.orreryMoonRadius : s.moon
  if (planet) add('planet', s.planetType)
  if (planet && s.rings) add('rings')
  if (moon) add('moon', s.moonType)
  if (planet || moon || s.sky === 'Nebula' || s.region === 'Outer space') add('space', 'stars')
  if (s.gravity < 6) add('low gravity')
  if (s.lunarRadius) {
    add('moon', 'great moon', 'lunar')
    if (!s.lunarPhase) add('full moon')
  }
  if (Math.round(s.shardCount) > 0) add('crystal', 'crystals', 'shards')
  if (s.sunBPower || s.sunCPower) add('multiple suns')
  if (s.monoMix === 1 && !s.monoTint && !s.glowInk) add('monochrome')
  if (s.sundogs) add('sundogs', 'sun dogs')
  if (s.sundogs || s.halo) add('halo')
  if (s.flare || s.lampFlare) {
    add('flare', 'lens flare')
    if (s.flareVeil) add('glare', 'veiling glare')
  }
  if (s.lampMist) add('light beams', 'volumetric lighting')
  if (s.rayFocus) add('caustics', 'refraction')
  if (s.shutter) add('long exposure', 'trails')
  if (s.bubbleRadius) add('time lens')
  if (s.orbCount) {
    add('sphere', 'spheres', 'liquid sphere', 'liquid spheres', 'orb', 'orbs', 'liquid lenses', 'floating spheres')
    if (s.orbAnchor >= 1) add(s.orbAnchor > 1 && s.riverEnabled ? 'river spheres' : 'lip spheres')
    if (s.orbSatellites) add('satellite beads')
  }
  if (s.cityTowers || s.cityBasin) add('city', 'urban')
  if (s.cityBasin) add('skycity')
  if (s.hallBays) add('liminal','interior')
  if (s.stock !== 'Neutral') add(s.stock, 'film')
  if (s.bars) add('widescreen', 'cinematic')
  if (s.inverted) add('inverted', 'upside down')
  if (s.timeScale < 0.8) add('slow motion', 'slowmo')
  if (s.timeScale > 1.5) add('time lapse', 'timelapse')
  if (s.path !== 'Manual') add(s.path, 'camera', 'camera movement')
  if (s.focusPull) add('focus pull', 'rack focus')
  if (s.aperture >= 30) add('bokeh', 'shallow focus')
  if (s.lensMm) add('lens', 'camera', `${s.lensMm}mm`, `${s.lensMm} mm`)
  if (angleOfView(s) >= 54) add('wide angle')
  if (angleOfView(s) <= 30) add('telephoto', 'long lens', 'close-up')
  if (displayActive(s)) add(s.filter, 'filter', 'philter')
  const terminal = s.backdrop === 'ASCII sky' || s.backdrop === 'Matrix rain'
  if (terminal)
    add(
      s.backdrop === 'ASCII sky' ? 'ASCII' : 'Matrix',
      'terminal',
      'code',
      'glyphs',
      'digital rain',
      'phosphor',
    )
  if (s.toasters) add('flying toasters')
  if (s.toastSlices) add('toast')
  if (s.saverRose) add('vector rose', 'spirograph')
  if (s.saverCity) add('city lights', 'skyline')
  if (s.saverStars) add('starfield')
  if (s.saverSpot) add('spotlight')
  if (s.lattice) add('vector tunnel', 'tunnel')
  if (s.ribbons) add('ribbons', 'trails')
  if (s.aquarium) add('desktop aquarium', 'shoals')
  const screens = Math.round(s.crtCount) > 0
  const lit = screens && s.crtPower > 0
  // A fully routed cube disappears when the scope replaces the monitor feed.
  const cube = s.hypercube && (!screens || s.crtFeed < 100 || (lit && s.crtScope < 100))
  if (screens) add('CRT', 'video wall')
  if (lit && s.crtScope) add('oscilloscope')
  if (cube) add('hypercube', 'tesseract', '4d', 'four dimensions')
  if (s.soap) add('bubbles', 'soap', 'thin film')
  if (s.interference) add('plasma', 'moiré', 'interference')
  const desktop =
    screens || cube ||
    s.soap ||
    s.interference ||
    s.toasters ||
    s.toastSlices ||
    s.saverRose ||
    s.saverCity ||
    s.saverStars ||
    s.saverSpot ||
    s.lattice ||
    s.ribbons ||
    s.aquarium
  if (desktop || s.checkerBall || s.checkerFloor) add('screensaver', 'desktop', 'retro')
  if (s.checkerBall || s.checkerFloor) add('Amiga', 'checkerboard', 'demoscene')
  if (s.checkerBall) add('boing ball', 'checkerball')
  if (s.demo !== 'Off' && !s.demoBypass) add(s.demo, 'demo')
  if (s.pattern !== 'None') add(s.pattern, 'deformation')
  if (s.space === 'Möbius strip') add('moebius')
  if (s.julia && !s.juliaBypass) {
    add('fractal', 'fractals', 'julia', 'Julia set')
    if (s.orbitPlane > 0) add('Mandelbrot')
    if (s.orbitFold > 0.95 && s.orbitPlane > 0.95) add('burning ship')
    if (s.orbitCubic > 0) add('cubic')
  }
  if (rackActive(s)) add('VideoRack', 'analog', 'Eurorack', rackVoices[Math.round(s.rackVoice)]![0])
  if (s.glitch && !s.bashBypass) add('glitch', 'video damage', 'bash')
  if (s.neonRidge || s.neonStone || s.neonFall || s.neonPool || s.neonSun || (s.palms && s.neonPalm))
    add('neon contours', 'synthwave')
  if (s.neonRidge) add('wireframe mountains')
  if (s.neonFall && s.flow) add('waterfall lines')
  if (s.neonPalm && s.foliage && s.palms) add('neon palms')
  if (s.neonSun) add('striped sun')
  if (s.shimmerAir) add('heat shimmer')
  if (s.sheetLocal && s.flow) add('local reflections')
  if (s.sheetBeam && s.flow && (s.keyPower || s.fillPower || s.rimPower)) add('backlight', 'backlit water')
  if (s.autoSkip) add('skipping stones', s.skipPattern)
  if (s.pourLocked) add('pour', s.nozzle)
  if (Object.keys(s.routes).length) add('lfo', 'modulation')
  if (Object.keys(s.routes).length && channels.some(id => s[`sync${id}`]))
    add('tempo sync', `${s.tempo} bpm`, `${s.tempo}bpm`)
  if (Object.values(s.routes).some((mask) => mask & 16)) add('sidechain', 'audio reactive')
  if (s.audioPad || s.audioGrains || s.audioCarrier) add('ambient', 'soundscape')
  if (s.audioPad) add('drone')
  if (s.audioGrains) add('granular')
  if (s.audioCalls || s.audioBirdsong || s.audioMacaw) add('bird calls', 'birdsong')
  if (s.audioMacaw) add('macaw calls')
  if (s.audioCrickets) add('crickets', 'wildlife', 'insect chorus')
  if (s.audioFlame || s.audioTimber || s.audioEmbers) add('fire sounds', 'crackle')
  if (s.audioCarrier) add('DMT', 'carrier', 'carrier tone', 'DMT carrier')
  if (s.audioSynth) add('synth', 'sequencer')
  if (s.audioChant || s.audioChoir) add('voices', 'choir')
  if (s.audioChant) {
    add('chant', 'chanting', 'wordless')
    const phrase = chantStyles[s.audioChantStyle]?.name
    if (phrase) add(phrase)
    if (phrase?.startsWith('Thai')) add('Thai', 'Thai chant')
    if (phrase?.startsWith('Gregorian')) add('Gregorian', 'Gregorian chant')
  }
  if (s.audioApollo && s.audioApolloGenesis >= .5) add('Apollo 8', 'Genesis')
  if (
    s.audioInfinity || s.audioBeat || s.audioEuclid || s.audioSynth || s.audioBells || s.audioChant || s.audioChoir ||
    s.audioBrin || s.audioDidgeridoo || s.audioSankyoku || s.audioWf2080 || s.audioPanFord
  )
    add('music', `${s.audioTempo} bpm`, `${s.audioTempo}bpm`)
  if (s.audioInfinity) add('infinity', 'big bud', 'downtempo', 'atmospheric', 'drum and bass', 'breakbeat')
  if (s.audioInfinity || s.audioBeat || s.audioEuclid) add('beat', 'drums', 'rhythm', 'percussion')
  if (s.audioEuclid) add('euclidean', 'euclidean rhythm')
  if (s.audioBells) add('bells')
  if (s.look === 'PlayStation') add('ps1', 'psx')
  if (s.look === 'N64') add('Nintendo 64', 'Nintendo64')
  if (s.look === 'Comic ink') add('comic', 'comic book')
  if (s.look === 'Voxel') add('voxels', 'blocky')
  if (['Retro', 'PlayStation', 'N64', 'Guild classic'].includes(s.look)) add('retro')
  const surreal =
    desktop ||
    s.pattern !== 'None' ||
    (s.demo !== 'Off' && !s.demoBypass) ||
    s.space !== 'Gorge' ||
    s.fallDirection <= 0 ||
    (s.julia && !s.juliaBypass) ||
    s.inverted ||
    terminal ||
    s.backdrop === 'Deep space' ||
    s.sky === 'Nebula'
  if (surreal) add('surreal', 'mind bending', 'abstract')
  else if (s.look === 'Ultra photorealistic' || s.look === 'Photorealistic') {
    if (s.liquid === 'Water' && !hasMixture(s) && !s.planet && (!s.glitch || s.bashBypass) && !rackActive(s) && !displayActive(s))
      add('realism', 'realistic', 'hyperrealistic', 'hyper realistic')
  }
  return tags
}

type SceneInfo = Pick<(typeof presets)[number], 'name' | 'description' | 'tags'>

// Common spelling variants should find the work without becoming visible labels.
const aliases: Record<string, string[]> = {
  'mirror ball': ['mirrorball', 'disco ball'],
  'fog horn': ['foghorn'],
  Synesthesia: ['Synethesia', 'Synaesthesia', 'color sidechain', 'colour sidechain', 'ducking'],
  'The Seven Fields of Aphelion': ['Seven Fields of Aphelion', 'TSFOA', 'Maureen Boyle', 'Maux Boyle'],
  'Black Moth Super Rainbow': ['BMSR', 'Tobacco', 'Tom Fec'],
  Biosphere: ['Geir Jenssen'],
  FSOL: ['Future Sound of London', 'The Future Sound of London'],
  'Paul Kirchner': ['Paul', 'Kirchner', 'Kirchener Paul', 'Kirchner Paul', 'Kirchener'],
  'H. R. Giger': ['Giger', 'HR Giger', 'H.R. Giger', 'Hans Ruedi Giger'],
  Mœbius: ['Moebius', 'Mobius'],
  'Luan Tie': ['Luaan Tie', 'LuanTie'],
  'Takato Yamamoto': ['Ajoato Yamamato'],
}

export function sceneEntry({ name, description, tags }: SceneInfo, s: Settings) {
  const group = category(name)
  const labels = [
    ...tags,
    ...tags.flatMap((term) => aliases[term] ?? []),
    ...settingTags(s, tags),
    group,
    ...(groupTags[group] ?? []),
  ]
  return searchEntry(name, labels, `${description} ${note(name)}`)
}

function describe(scene: (typeof presets)[number], index: number) {
  const { name, description, tags } = scene
  const s = presetView(index)
  return {
    index,
    name,
    description,
    group: category(name),
    tags,
    ...sceneEntry(scene, s),
    liquid: s.liquid,
    gravity: s.gravity,
    flow: Number(riverFlow(s).toFixed(2)),
    flashes: sceneFlashes(s),
  }
}
export type Scene = ReturnType<typeof describe>

const catalog: Scene[] = []
/** Index one more scene, until none are left. Idle moments after start use this. */
export function indexNextScene() {
  const scene = presets[catalog.length]
  if (scene) catalog.push(describe(scene, catalog.length))
  return catalog.length < presets.length
}

/** Build the index once, when a library first asks. Moving between previews
 * never re-evaluates a preset. */
export function sceneCatalog(): readonly Scene[] {
  while (indexNextScene());
  return catalog
}

export function sceneFilter(query: string): (scene: Scene) => boolean {
  const { words, matches } = searchQuery(query)
  const title = words && sceneCatalog().some((scene) => scene.title === words)
  return (scene) => (!title || scene.title === words) && matches(scene)
}
