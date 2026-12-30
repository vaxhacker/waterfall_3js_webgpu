struct Globals {
  vp: mat4x4f,
  inv: mat4x4f,
  light: mat4x4f,
  eye: vec4f, // xyz, seconds
  sun: vec4f, // direction, exposure
  fluid: vec4f, // flow, log viscosity, surface tension, IOR
  waves: vec4f, // ripple, travel, normal strength, reflections
  tint: vec4f, // scattering, absorption
  scene: vec4f, // material, sky, topology, liquid
  optics: vec4f, // vibrance, bloom, shafts, mist
  physics: vec4f, // gravity, wind, flight time, warp
  detail: vec4f, // tessellation, noise, reflected camera, shadows
  fx: vec4f, // wetness, foam, spray, water rays (0–3 live, 4 + sample for frozen paths)
  post: vec4f, // AA, AO, debug, quality
  screen: vec4f, // width, height, sun uv
  style: vec4f, // mode, grain, map scale, region
  cascade: vec4f, // fluidity, lip width, reach, breakup
  timing: vec4f, // attack, sustain, decay, depth
  droplet: vec4f, // size, stretch, variation, daylight
  ice: vec4f, // fraction, icicles, frost, transmission
  storm: vec4f, // type, rate, slant, speed
  weather: vec4f, // size, fluff, surface water, leaves
  forest: vec4f, // shrubs, grass, hemp, sway
  grove: vec4f, // height, spread, autumn, vegetation
  math: vec4f, // k, phase, harmonics, modulation
  fire: vec4f, // power, height, temperature, flicker
  smoke: vec4f, // sparks, smoke, steam, enabled
  stick: vec4f, // tip xyz, temperature
  steam: vec4f, // origin xyz, density
  lens: vec4f, // focus, iris, bars, inversion
  pit: vec4f, // origin xyz, stick visible
  flags: vec4f, // floating, roll, extended display, headroom
  breeze: vec4f,
  flex: vec4f,
  leaves: vec4f,
  cycle: vec4f,
  pattern: vec4f,
  filterFx: vec4f,
  pool: vec4f,
  surface: vec4f,
  river: vec4f,
  aim: vec4f,
  flock: vec4f,
  birds: vec4f,
  spray: vec4f,
  fractal: vec4f,
  rings: array<vec4f, 8>,
  planet: vec4f,
  moon: vec4f,
  orbit: vec4f,
  celestial: vec4f,
  air: vec4f,
  bolt: vec4f,
  arcs: vec4f,
  flash: vec4f,
  film: vec4f,
  emulsion: vec4f,
  damage: vec4f,
  signal: vec4f,
  game: vec4f, // raster lines, vertex snap, worn gold, low haze
  canopy: vec4f,
  leaf: vec4f,
  thermal: vec4f, // superheat, rise speed, surface tension/density, kinematic viscosity
  vents: array<vec4f, 48>,
  wild: vec4f,
  alien: vec4f,
  inlet: vec4f,
  channel: vec4f, // length, rapids, sill draft, backwater
  demo: vec4f,
  globe: vec4f,
  lensKit: vec4f,
  iris: vec4f,
  frost: vec4f,
  combustion: vec4f,
  plume: vec4f,
  horizon: vec4f,
  hydraulic: vec4f,
  resin: vec4f,
  drops: vec4f,
  paint: vec4f,
  ambient: vec4f,
  bounce: vec4f,
  lamps: array<vec4f, 9>,
  lampWhite: array<vec4f, 3>,
  lampAxis: array<vec4f, 3>,
  nocturne: vec4f,
  upstream: vec4f, // turbulence, chop, foam, integrated travel in metres
  roots: array<vec4f, 32>,
  materials: vec4f,
  finishDetail: vec4f,
  masonry: vec4f,
  skyGrade: vec4f, // contrast, saturation, blur, procedural star weight
  julia: vec4f,
  skipping: vec4f,
  streamBed: vec4f,
  trunk: vec4f,
  crown: vec4f,
  frond: vec4f,
  leafColor: vec4f,
  transition: vec4f,
  fallShape: vec4f,
  fallRibbons: vec4f,
  fallPath: vec4f,
  fallSite: vec4f,
  outline: vec4f,
  press: vec4f,
  dots: vec4f,
  paper: vec4f,
  cartridge: vec4f,
  video: vec4f,
  guild: vec4f,
  realm: vec4f,
  beat: vec4f,
  spectrum: vec4f,
  finish: vec4f,
  folio: vec4f,
  vellum: vec4f,
  focusRays: vec4f,
  expose: vec4f,
  trail: vec4f,
  timeLens: vec4f,
  lensTrim: vec4f,
  waterGrade: vec4f,
  stoneGrade: vec4f,
  plantGrade: vec4f,
  skyTintGrade: vec4f,
  fireGrade: vec4f,
  darkGrade: vec4f,
  midGrade: vec4f,
  brightGrade: vec4f,
  caps: vec4f,
  mycelium: vec4f,
  school: vec4f,
  diving: vec4f,
  reef: vec4f,
  wakeSize: vec4f,
  wakeWave: vec4f,
  wakeFx: vec4f,
  quench: vec4f,
  vapor: vec4f,
  condensate: vec4f,
  halo: vec4f,
  iceLight: vec4f,
  flare: vec4f,
  ghosts: vec4f,
  galaxy: vec4f,
  slick: vec4f,
  oilSkin: vec4f,
  emberFlow: vec4f,
  emberLight: vec4f,
  ashFlow: vec4f,
  pollenFlow: vec4f,
  flyFlow: vec4f,
  moteAir: vec4f,
  fogFlow: vec4f,
  fogSite: vec4f,
  mistFlow: vec4f,
  mistShape: vec4f,
  foil: vec4f,
  sparkle: vec4f,
  glitter: vec4f, // glitter.w selects metered mist arrivals
  flight: vec4f,
  bread: vec4f,
  enamel: vec4f,
  desktop: vec4f,
  saver: vec4f,
  code: vec4f,
  terminal: vec4f,
  scanline: vec4f,
  tunnel: vec4f,
  ribbons: vec4f,
  tank: vec4f,
  oscillo: vec4f,
  crystal: vec4f,
  passage: vec4f,
  ranges: vec4f,
  ridge: vec4f,
  whitewater: vec4f,
  minerals: vec4f,
  living: vec4f,
  riverWakes: array<vec4f, 8>,
  whirl: vec4f, // centre, core radius, signed speed
  funnel: vec4f, // depression, inward pull, foam strength, arms
  sand: vec4f, // grain scale, moisture, glints, wind ripple relief
  ingredient: vec4f, // second tint and material id
  blend: vec4f, // ratio, marbling, width, curl
  marbling: vec4f, // stretch, travel, boundary, bubbles
  cascadePhase: vec4f, // integrated seconds and cycles over whole blocks, signed speed, lower spread
  fallMotion: vec4f, // discharge delay and flutter
  discharge: array<vec4f, 4>,
  striae: vec4f,
  entrain: vec4f,
  plunging: vec4f,
  impactSpan: vec4f,
  impactAxis: vec4f,
  lunarDisc: vec4f,
  lunarLight: vec4f,
  lunarFace: vec4f,
  veilSky: vec4f,
  veilFold: vec4f,
  veilLight: vec4f,
  shardField: vec4f,
  shardShape: vec4f,
  shardOrbit: vec4f,
  shardLight: vec4f,
  season: vec4f,
  carpet: vec4f,
  lichens: vec4f,
  spores: vec4f,
  hypha: vec4f,
  climb: vec4f,
  ivy: vec4f,
  support: vec4f,
  shoots: array<vec4f, 64>, // two pairs of growth stage and water supply per vector
  beams: vec4f, // mist density, light reach, forward scatter, turbulence
  lensLight: vec4f, // local flare gain, streak width and length, glare
  coating: vec4f, // tint amount, hue, aperture facets, prism ring
  fireBed: vec4f,
  fireFlow: vec4f,
  fireHeat: vec4f,
  fireLamp: vec4f,
  fireTrail: vec4f,
  wheelHub: vec4f, // pivot xyz, radius scale
  isleSkiff: vec4f, // centre xz, scale, heading
  isleTurn: vec4f, // axle yaw, jetty length, drive speed, boat lantern
  isleSignal: vec4f, // lamp hue, power, verdigris, reserved
  forgeGear: vec4f, // wheel phase, hammer tilt, age of impact, spark seed
  forgeFrame: vec4f, // hinge xy, furnace sine and cosine
  forgeDie: vec4f,
  forgeBase: vec4f, // world origins and independent scales
  forgeHeat: vec4f, // fire, blast, tap, gallery
  forgeFeed: vec4f, // race, sparks, throw, billet heat
  forgeMouth: vec4f, // firebox opening, scale
  stationLight: vec4f, // lit fraction, kelvin, variation, spill
  stationGlass: vec4f, // room depth, haze, reflections, bar width
  stationYard: vec4f, // gate lamps, kelvin, beacons, weathering
  stationSite: vec4f, // centre, wing offset, stack rim, bridge height
  stationHalls: array<vec4f, 3>, // pitch, sill, crown, facade plane
  gateLamps: array<vec4f, 3>, // mirrored x offset, height, depth, size
  roofShift: vec4f, // workers, interval, crossing time, shift index
  cityPlan: vec4f,
  cityBuild: vec4f,
  cityGlow: vec4f,
  cityLight: vec4f,
  cityAir: vec4f,
  cityCloud: vec4f,
  cityDrain: vec4f,
  cityHeat: vec4f,
  cityFuel: vec4f,
  citySteel: vec4f,
  barrels: array<vec4f, 6>,
  steamJets: array<vec4f, 16>,
  sludge: vec4f,
  fluorescence: vec4f,
  hall: vec4f,
  ceramic: vec4f,
  glaze: vec4f,
  tubes: vec4f,
  ballast: vec4f,
  tubeBody: vec4f,
  tubeSpread: vec4f,
  hallAir: vec4f,
  circuits: array<vec4f, 24>,
  machinePlan: vec4f,
  machineSkin: vec4f,
  machineLight: vec4f,
  machineDrive: vec4f,
  stars: array<vec4f, 6>, // axis/power, color/radius, corona/local spill/distant spill/daylight
  parhelia: array<vec4f, 3>, // RGB azimuth offsets in radians and source elevation
  bowStars: array<vec4f, 2>, // companion bow axes after arc pan and tilt, visible spill
  mono: vec4f,
  monoCurve: vec4f,
  monoColor: vec4f,
  engrave: vec4f,
  engraver: vec4f,
  cut: vec4f,
  plates: vec4f,
  offsetInk: vec4f,
  glowInk: vec4f,
  inkBreak: vec4f,
  diagram: vec4f,
  engraved: vec4f,
  carving: vec4f, // bone hue and saturation, iris hue and radiance
  maskOrigin: vec4f, // mouth position, jaw width
  fossil: vec4f, // brow height, asymmetry, seam depth and brightness
  maskShape: vec4f, // orbital scale, drip size, jaw length, upper tooth count
  patina: vec4f, // engraving, age, overall scale, headdress
  fangTips: array<vec4f, 4>, // world position, height of the pool or bank below
  cel: vec4f,
  celLine: vec4f,
  celFilm: vec4f,
  celBack: vec4f,
  celEdge: vec4f,
  celResponse: vec4f,
  ega: vec4f,
  adventure: vec4f,
  brush: vec4f,
  knife: vec4f,
  canvas: vec4f,
  workstation: vec4f,
  wire: vec4f,
  vrSky: vec4f,
  modeler: vec4f,
  syrup: vec4f,
  coiling: vec4f,
  sugar: vec4f,
  brinkLight: vec4f,
  breakup: vec4f,
  breakupFlow: vec4f,
  raft: vec4f,
  rebound: vec4f,
  bubbleFeed: vec4f,
  bubbleCell: vec4f,
  bubbleRaft: vec4f,
  bubbleLight: vec4f,
  bubbleBody: vec4f,
  bubbleSkin: vec4f,
  bubbleDetail: vec4f, // size sorting, small bubbles, film width, ripple slope
  fir: vec4f,
  cone: vec4f,
  needles: vec4f,
  fanSource: vec4f,
  fanAxis: vec4f,
  fanCone: vec4f,
  fogNozzle: vec4f,
  fogAxis: vec4f,
  fogPulse: vec4f,
  jetTint: vec4f,
  orbitMap: vec4f,
  orbitFrame: vec4f,
  orbitTrap: vec4f,
  orbitGrade: vec4f,
  checkBall: vec4f,
  checkInk: vec4f,
  checkArc: vec4f,
  checkGrid: vec4f,
  checkTone: vec4f,
  millStock: vec4f,
  patinaWear: vec4f,
  millCoat: vec4f,
  millRelief: vec4f,
  webShrine: vec4f,
  webMotion: vec4f,
  webMill: vec4f,
  webCity: vec4f,
  webOrbit: vec4f,
  webStudy: vec4f,
  webInk: vec4f,
  sail: vec4f,
  mill: vec4f, // offset, cloth, billow, dye / brick, wear, patina, jetty
  webFinish: vec4f,
  webSurface: vec4f,
  webForm: vec4f,
  stormTravel: vec4f,
  gasPhase: vec4f,
  sparkPhase: array<vec4f, 2>,
  hyper: vec4f,
  projection4: vec4f,
  soap: vec4f,
  lensFilm: vec4f,
  plasma: vec4f,
  contours: vec4f,
  crt: vec4f,
  crtBank: vec4f,
  crtStand: vec4f,
  crtVideo: vec4f,
  crtRaster: vec4f,
  crtScope: vec4f,
  worldLight: vec4f,
  worldAir: vec4f,
  worldCloud: vec4f,
  worldStorm: vec4f,
  worldRings: vec4f,
  worldHaze: vec4f,
  worldShape: vec4f, // polar flattening, Sun latitude, Earth lights, moon clearance
  jetSection: vec4f,
  jetEdge: vec4f,
  jetAir: vec4f,
  jetSpray: vec4f,
  skyPort: vec4f, // front wall z, lift progress
  scatterBody: vec4f, // multiple scatter, cell width, threads, transmitted edge
  bowOne: vec4f,
  bowTwo: vec4f, // cos(radius) per band, intensity
  bowTrim: vec4f, // angular width, moon gain, metal strands, roll
  quicksilver: vec4f, // extinction, roughness, reflection, contraction
  prismSource: vec4f, // direction to light, volumetric spray
  prismCenter: vec4f, // plume center and billow contrast
  prismExtent: vec4f, // reciprocal radii and drift
  prismAir: vec4f, // Alexander band, inner light, secondary width, rainfall
  prismWave: vec4f, // fringe amount, Airy scale, dispersion loss, fog
  prismColor: vec4f, // saturation, hue, polarization and filter angle
  metalFoot: vec4f, // terminal flare, meniscus height, collar width, wave transfer
  metalClock: vec4f, // flights of the beads, what is missing from the speed of the water, their seconds
  metalBlocks: vec4f, // whole blocks of 512 in those flights and in those seconds, the time of the scene over its blocks, and they
  layerShifts: array<vec4f, 7>, // two layers in each, see layer-clocks.ts
  patterns: array<vec4f, 8>, // sheet positions, clump size and whirlpool angle in radians
  poolPlaces: array<vec4f, 4>, // how far the current has carried each pattern of the pool, two in each, see layer-clocks.ts
  swellTurns: vec4f, // of the four long waves in the pool, without whole turns
  moteShifts: array<vec4f, 4>, // see mote-clocks.ts
  paceShifts: array<vec4f, 3>, // see pace-clocks.ts
  pulsePlaces: vec4f, // what whole blocks of the seconds add to the pulses of the river and to its valve
  closeFocus: vec4f, // active, sharp half-depth, pupil clipping, reserved
  sphereCast: vec4f, // gain, mirrored fraction, caster count, IOR
  sphereCenters: array<vec4f, 4>, // center and resting radius
  syrupCells: vec4f, // peak air radius, size bias, microbubbles, reflections
  wetPattern: vec4f, // mix, reciprocal tile width, moisture threshold, height
  wetMask: vec4f, // rock and masonry masks, contour blend, emission
  wetPigments: vec4f, // core and edge hue, reciprocal tile side, relief in m
  gradeMaster: vec4f, // active, mix, neutral threshold, active band count
  gradeNeutral: vec4f, // hue, tint, brightness, invert mask
  gradeMode: vec4f, // inspection, zone index, palette axis, reverse palette
  gradeMap: vec4f, // contrast, midpoint, retain light, neutral influence
  gradeRange: array<vec4f, 3>, // height, wetness, speed
  gradeBand: array<vec4f, 8>, // center, inverse half-width, feather, Q
  gradeTone: array<vec4f, 8>, // hue, saturation, vibrance, exposure
  gradeDrive: array<vec4f, 7>, // blend, EQ, palette, enabled
  gradeZone: array<vec4f, 7>, // material trim, same units as gradeTone
  gradeCrayon: array<vec4f, 7>, // material crayon in linear RGB, strength
  gradeStops: array<vec4f, 5>, // linear RGB, sorted position
  printCurve: vec4f, // mix, middle gray, slope per stop, shadow bend
  printColor: vec4f, // highlight bend, black floor, bleach start and rate
  inkScreen: vec4f, // amount, last index, dither, spacing in output pixels
  inkStyle: vec4f, // weave
  inkRanges: array<vec4f, 3>, // first, last, integer shift, crossfade
  reveal: vec4f, // 1 transmitted light, 2 material blend, exposure, bend, diffusion
  revealOptics: vec4f, // absorption multiplier, Color mask mix
  revealWeights: array<vec4f, 2>, // per zone reveal after the fader
  coverage: vec4f, // spatial effect bitset
  sends: array<vec4f, 14>, // 7 sends per effect, packed 4 + 3
  dye: vec4f, // opacity, vein strength, signed grade mask, matte paper
  dyeA: vec4f,
  dyeB: vec4f,
  dyeC: vec4f, // pigment RGB, basin, jet length, enabled
  dyeTravel: vec4f, // river metres, jet metres, pool drift, fine eddies
  dyeScale: vec4f, // source station, lip width, nozzle width and mixing
  fallNotches: vec4f, // uneven spacing, pattern phase, fray, thin threads
  rockLand: array<vec4f, 3>, // pool xz, intercepted fraction and delayed impulse
  rockTrace: array<vec4f, 90>, // 3 upper jets x 5 lanes x 6 points
  runoff: array<vec4f, 4>, // delayed discharge beyond the first flight
  strikes: array<vec4f, 8>, // eighths of the falls off a placed rock: pool xz and share
  hemp: vec4f, // leaflet width (0 for Classic), flowers, sheen, fiber contrast
  hempTone: vec4f, // RGB leaf tint and plum in bract folds
  dropShape: vec4f, // base ellipsoid length, taper, waist and lateral bend
  dropWave: vec4f, // oscillation amplitude, angular frequency, profile enabled, spare
  orrery: vec4f, // solar radius (0 for manual sky), power, daylight, pool tide
  planetSun: vec4f, // incident light at planet, planet behind solar disc
  moonSun: vec4f, // incident light at Moon, apparent host radius
  sheetMirror: vec4f, // world position of the capture and local mixing factor
  sheetFinish: vec4f, // reflected roughness, ripple strength, foam diffusion and gain
  lampWater: vec4f, // transmission amount, optical density, forward bias, moving caustics
  neon: vec4f,
  neonHue: vec4f,
  neonInk: vec4f,
  neonFlow: vec4f,
  neonRange: vec4f,
  neonSun: vec4f,
  neonPalm: vec4f,
  bash: vec4f, // strip height, block scale, video bits and XOR mask
  syncFault: vec4f, // playback timebase and delayed scan lines
  jetFlight: vec4f, // effective crosswind, freeze onset, growth per flight and ice at impact
  airOptics: vec4f, // total and warm vapour fractions, fusion/evaporation heat ratio, sun halo
  airLens: vec4f, // angle, phase speed, cell diameter, boundary in film space
  pondLife: vec4f, // pads, flowers, frogs, seed
  pondBed: vec4f, // center xz, spread, drift speed
  pondLeaf: vec4f, // hue, curl, weathering, water beads
  pondFlower: vec4f, // petal hue, blush, opening, tessellation level
  pondFilm: vec4f, // algae, duckweed, hue, leaf width
  pondFrog: vec4f, // body length, hue, breathing, leaf arcs
  pondSites: array<vec4f, 58>, // xz, radius, individual seed
  pondLeaps: array<vec4f, 6>, // position, azimuth, signed height, landing pulse
  palace: vec4f, // patina, lancet glow, ivory, tower height
  resort: vec4f, // half width (zero when off), shallow end Z, deep depth, floor rise
  resortTile: vec4f, // pitch, grout, polish, concrete
  resortGlaze: vec4f, // ceramic RGB, iron stains
  resortTrim: vec4f, // accent RGB, height of waterline band
  resortLines: vec4f, // lane count, depth marks, coping height and width
  resortLamps: vec4f, // lamp radiance RGB, pairs
  resortWater: vec4f, // volume RGB, amount
  resortShape: vec4f, // corner radius, lamp pitch, bezel radius, slope length per metre
  flood: vec4f, // level above tide, wet sheen strength, moss depth, enabled
  shore: vec4f, // low water, highest flood, shells and lichen, ocean swell in metres
  highWater: array<vec4f, 18>, // exposed and sheltered pairs, from -0.24 m in 6 cm bands
  dive: vec4f, // active, local water level, signed depth below surface, immersion
  diveGlass: vec4f, // residual film, seconds above water, entrained air, dry time
  clearJet: vec4f,
  valve: vec4f,
  nozzle: vec4f,
  jetCone: vec4f,
  relic: vec4f, // turquoise, amber, patina, burnished edges
  museum: vec4f, // carving strength, wet patina, raking light, ready layers
  slab: array<vec4f, 6>,
  altarCut: vec4f, // engraving, line width, seal scale and pulse depth
  altarFinish: vec4f, // hue in turns, edge light, gold leaf and stone index
  lensPlane: vec4f, // optical centre and squared distance scale in full-film coordinates
  lensCurve: vec4f, // inverse bend, border fit, corner falloff (EV), graduated ND (EV)
  filterGlass: vec4f, // linear RGB transmission and polarizer strength
  filterAxis: vec4f, // world-space polarizer axis or graduated plate equation
  caldera: vec4f, // cooling distance, fissure width, inverse plate scale and heat pulse
  lavaFire: vec4f, // burning gas, flame height, sparks, ice around the falls
  moonRays: vec4f, // inverse width, softness and reach of the shafts, light past obstacles
  moonAir: vec4f, // light in mist, glow, ice ring, specular reflection
  moonTone: vec4f, // RGB multiplier on moonlight
  photoUV: vec4f, // film UV to pass UV, scale then bias
  sampling: vec4f, // output pixel pitch, samples, foliage pass, mirror mode (scene 0, fixed 1, screen -1, screen + forms -2)
  stability: vec4f, // spray, leaf edges, wet glints, contact shadows
  ingredientC: vec4f,
  ingredientD: vec4f, // added liquid RGB and material ID
  dose: vec4f, // final A, B, C and D shares, or all zero on the original A/B path
  realLand: vec4f, // landing line, suggested height in metres, shed mist, rising plume
  realMist: vec4f, // puffs, drop glow, two words of the feed over the last 12 s
  // The slower fall. Physics.z shapes the falls as drawn, this times the water in them.
  fallPace: vec4f, // the falling water's own seconds, the splash's flights, seconds in the air, their share of drawn ones
  fallBlocks: vec4f, // whole blocks of 512 in the seconds, the cycles, the water's own seconds and the splash's flights
  realBody: vec4f, // white water, trapped air, fold shading, strand growth
  realClump: vec4f, // open columns, falling clumps, clump size, surges
  surgeForm: vec4f, // surge size, surge pace, the water's clock in flights modulo 512
  surgeBeat: vec4f, // the same clock in spacings of the small and the large surges, whole and rest
  surgeSent: array<vec4f, 8>, // sent by hand: place on the lip, flights since, size (0 ends the list), seed
  // The kind of surge. One with a time of its own puts its clock in the two above.
  surgeKind: vec4f, // place in the list of kinds, water left between, break-up, sway
  surgeSmall: vec4f, // small surges: flights between them, lanes and points per metre, depth in spacings
  surgeLarge: vec4f, // the same for large ones
  surgeFront: vec4f, // roundness, size of the points and of their teeth, steady speed
  surgeTail: vec4f, // spacings the trail lasts, how much less at the sides, softness of a front, and how narrow drifting dust is
  surgeLife: vec4f, // age of the first and the last, age at which all of it fades in, from and to
  surgeNeed: vec4f, // least heavy water for small and large ones, spacings to look down, edge
  waders: array<vec4f, 9>, // deer in the pool: the middle of their fore and of their hind legs, all 0 after the last
  lakeCliff: vec4f, // stripes, width of the shallow shelf, seed of the beds, height of one
  stain: vec4f, // light the water takes out per metre, RGB, and light its clay turns back
  stainForm: vec4f, // share of stained water (0 for none), clear streaks, how far it has replaced the look of clean water, how much of it the pool keeps
  stormSky: vec4f, // cloud cover, fraction of sunlight blocked, wind travel and cloud evolution in noise cells
  redwoods: vec4f, // redwoods overhead: shade, fog per metre, sway, which grove
  treeLamps: array<vec4f, 14>, // light of each Christmas tree: foot of the glow and its height, then color and how wide it is
  bankLight: vec4f, // sky occlusion strength, grid spacing, half a texel, edge fade width
  geometry: vec4f, // projected size multiplier (zero disables refinement), close detail, displacement, diffuse scan mean (0 off, -1 gorge atlas)
  weight: vec4f, // the clock of all that falls: its pace, how far it has come, and that over whole blocks of 512 and the blocks
  // Falls that boil in mid-air, all zero where none do. See boilUniforms in cascade.ts.
  boil: vec4f, // how much boils away, the flight at which it starts, at which the last is gone, size of the bank
  boilFeed: vec4f, // the river that made the fog, now and about two, five and nine seconds back
  boilRiver: array<vec4f, 4>, // the river at the stations of discharge as if none had boiled away
  lipFlow: vec4f, // exposure, rock count, signed current, local foam
  lipStones: array<vec4f, 12>, // pairs: lane, station, radii; height, crown xz, skew
  capillary: vec4f, // length in metres, tan(wall tilt/4), wave speed and strength at fresh impacts
  capillaryTrain: vec4f, // strength at the falls, cycle, wave number and viscous decay rate
  shroomCrown: vec4f, // height, rim curl, tilt, lobes
  shroomStem: vec4f, // width, bend, twist, foot
  shroomDye: vec4f, // hue shift, saturation, color spread, stem tint
  shroomPattern: vec4f, // rings, stripes, repeats, accent hue
  shroomDance: vec4f, // sway, breath, tempo, synchrony
  shroomFlow: vec4f, // spiral, pattern speed, hue speed, glow wave
  previousWater: mat4x4f,
  paths: vec4f, // frame stamp, pixel stride, survey side, bounce limit
  transport: vec4f, // volumetric sunlight, falling veil, focus rays, mirror scale
  cinemaSurface: vec4f, // rock scan strength, solar columns, mirror height in pixels, photographic light detail
  videoPass: vec4f, // digital, analogue, valid packet memory, valid return
  dataBus: vec4f,
  packet: vec4f,
  rack: vec4f,
  receiver: vec4f,
  decoder: vec4f,
  lattice: vec4f,
  rescan: vec4f, // beam lift, count of sweeps, held return, points per line
  subBeam: vec4f, // shaft power, width, penetration, caustic sharpness
  subDust: vec4f, // suspended grains, size, bubble turbulence, sample limit
  subWater: vec4f, // absorption, scattering, extra extinction per metre, depth loss
  subTone: vec4f, // underwater RGB and ambient gain
  subTravel: vec4f, // integrated grain displacement and caustic clock
  sips: array<vec4f, 9>, // drinking deer: lip xz and the cosine and sine of a sip, scaled by contact
  mistfall: vec4f, // density, descent speed, lip width multiplier, runout in metres
  mistfallRoute: vec4f, // source across the lip, lateral aim, throw in metres, directed
  bankMist: vec4f, // density on each bank, spread towards the centre and height
  bankPool: vec4f, // bank width, start in metres, light from moving foam
  mistfallPool: vec4f, // sine and cosine of the heading across the pool, curl, lab mist roll speed
  labEddies: array<vec4f, 5>, // picture time then four earlier samples for rain contacts
  labWake: vec4f, // experimental rock wake
}

@group(0) @binding(0) var<uniform> g: Globals;

// The Lake cliff formation stands in open water, src/sim/lake-cliff.ts.
fn atLake() -> bool {
  return g.style.w == 14.;
}

// Basalt gorge. See src/sim/basalt-gorge.ts.
fn inGorge() -> bool {
  return g.style.w == 15.;
}

fn hasRegionalObjects() -> bool {
  return true;
}

// The banks hold the power station, the pyramids, the bamboo or the altar. Any
// other bank is compiled with false here, see landParts() in land-parts.ts.
fn hasObjects() -> bool {
  return true;
}

@group(0) @binding(1) var grain: texture_2d<f32>;
@group(0) @binding(2) var linear: sampler;
@group(0) @binding(3) var shadowDepth: texture_depth_2d;
@group(0) @binding(4) var shadowFilter: sampler_comparison;
@group(0) @binding(13) var<storage, read> floorField: array<vec4f>;

// (elevation, depth, unit-width discharge X and Z). Interpolate the
// same cell-centred field sampled for collisions by HardFloor.sample.
fn floorSample(p: vec2f) -> vec4f {
  let n = i32(g.checkTone.y);
  let uv = (p - vec2f(0., g.pool.y)) / g.pool.x + .5;
  let q = clamp(uv * f32(n) - .5, vec2f(0.), vec2f(f32(n - 1)));
  let cell = min(vec2i(q), vec2i(n - 2));
  let index = cell.y * n + cell.x;
  let f = q - vec2f(cell);
  let a = mix(floorField[index], floorField[index + 1], f.x);
  let b = mix(floorField[index + n], floorField[index + n + 1], f.x);
  return mix(a, b, f.y);
}

fn floorLevel(p: vec2f) -> f32 {
  let cell = floorSample(p);
  return cell.x + cell.y;
}

fn floorGradient(p: vec2f, water: f32) -> vec2f {
  let dx = g.pool.x / g.checkTone.y;
  let d = vec2f(dx * .5, 0.);
  let plane = vec2f(1., water);
  let x = floorSample(p + d).xy - floorSample(p - d).xy;
  let z = floorSample(p + d.yx).xy - floorSample(p - d.yx).xy;
  return vec2f(dot(x, plane), dot(z, plane)) / dx;
}

const PI = 3.14159265;
const CONSOLE = 5.;
const FANTASY = 6.;
const N64 = 9.;
const GUILD = 10.;
const PULSE = 11.;
const CARTOON = 13.;
const ANIME = 14.;
const OILS = 15.;
const VRML = 16.;
// How far a pattern has come, at so much a second of the scene. A pace that moves
// would send all of the past to another place, so pace-clocks.ts hands over what
// has to go on top, which is nothing while the setting rests.
const PACE_SWAY = 0u;
const PACE_GUSTS = 1u;
const PACE_ARMS = 2u;
const PACE_GLOW = 3u;
const PACE_DEMO = 4u;
const PACE_MARBLING = 5u;
const PACE_BENDS = 6u;
const PACE_DRIPS = 7u;
const PACE_DANCE = 8u;
const PACE_DRIFT = 9u;
const PACE_CYCLE = 10u;
const PACE_BAND = 11u;

fn paceCome(pace: f32, clock: u32) -> f32 {
  return g.eye.w * pace + g.paceShifts[clock / 4u][clock % 4u];
}

// Radius-based Bond and Weber numbers compare gravity and relative
// motion to surface pressure. Viscous resistance opposes the deformation.
// Saturating the fourth root keeps the display stable across six orders
// of magnitude of liquid viscosity. This is a shape closure, not CFD.
fn bubbleStrain(radius: f32, relative: f32) -> f32 {
  let r = max(1.e-5, radius);
  let sigma = max(1.e-9, g.thermal.z);
  let forcing = r * (abs(g.physics.x) * r + relative * relative) / sigma;
  let oh = g.thermal.w * inverseSqrt(sigma * r);
  let root = sqrt(sqrt(forcing));
  return root / (root + 2.54 + 1.65 * sqrt(oh));
}

fn syrupPhase(id: f32) -> f32 {
  return select(0., 1., id == 1. || id == 15. || id == 16.);
}

// Green optical depth per reference cell. The red and blue bands
// approximate amber pigments. Maple transmission is independent of drag.
fn syrupTransmission(id: f32, path: f32) -> vec3f {
  let maple = -log(max(.01, g.fallMotion.z));
  let depth = select(select(.19, .41, id == 15.), maple / 2.45, id == 16.);
  return exp(-path * g.tint.w * depth * vec3f(.29, 1., 3.94));
}

fn syrupPigment(id: f32, pigment: vec3f) -> vec3f {
  if (id != 16.) {
    return pigment;
  }
  let light = g.fallMotion.z;
  return vec3f(.045 + light * 1.14, .005 + .54 * light * light, .001 + .043 * light * light * light);
}

fn syrupLane(pitch: f32, travel: Fallen) -> f32 {
  let drift =
    g.syrup.w * (.142 * sin(clockAngle(travel, 7.2, 1.9 * pitch)) + .061 * sin(
      clockAngle(travel, 16.1, -2.7 * pitch),
    ));
  return fract(.5 + pitch + drift + .25 * (1. + cos(PI * g.syrup.z))) - .5;
}

// Orbit grows near contact. Use the signed integrated flight phase for
// both the strand and the pool, avoiding a jump as temperature changes.
fn syrupBend(t: f32, seed: f32) -> vec2f {
  let wave = sin(clockAngle(fallFlight(t), 8.21, seed));
  let coil = clockAngle(clockScaled(fallFlight(0.), g.coiling.y, COILS), -2. * PI, seed) + 31. * (1. - t);
  let radius = g.coiling.x * (.064 + .19 * (1. - g.syrup.x)) * smoothstep(.86, .99, t);
  return g.sugar.w * (vec2f(.21, .12) * g.syrup.w * wave * t + radius * vec2f(cos(coil), sin(coil)));
}

fn isEffluent(id: f32) -> bool {
  return id == 13. || id == 14.;
}

const POLYGON = 17.;

fn modelView() -> bool {
  return g.style.x == VRML || g.style.x == POLYGON;
}

fn raster() -> vec2f {
  let height = min(g.screen.y, g.game.x);
  return round(g.screen.xy * (height / g.screen.y));
}

fn lensDistance(uv: vec2f) -> f32 {
  return length((uv - g.timeLens.xy) * vec2f(g.screen.x / g.screen.y, 1.)) / max(g.timeLens.z, .00001);
}

fn lensMask(uv: vec2f) -> f32 {
  return 1. - smoothstep(1. - g.timeLens.w, 1., lensDistance(uv));
}

// Thin lens circle of confusion in sensor heights. The blur trim
// magnifies small circles for miniature shots. Close focus uses the
// real radius and an optional band approximating stacked focus planes.
fn focusRadius(depth: f32, y: f32) -> f32 {
  let close = g.closeFocus.x;
  let f = g.iris.w;
  let minFocus = mix(.5, max(.071, (f + 1.) * .001), close);
  let focus = max(minFocus, g.lens.x + (y - .5) * g.iris.z);
  let coc = max(0., abs(depth - focus) - g.closeFocus.y * close) / max(.07, depth);
  let diameter = f * f * coc / (g.lensKit.x * max(1., 1000. * focus - f) * g.frost.w);
  return min(.064, g.lens.y * diameter * mix(15., .5, close));
}

fn sat(x: f32) -> f32 {
  return clamp(x, 0., 1.);
}

// Share the long waves with the wet stone shader. The first component
// is displacement, so the compiler can drop the slopes on the rock pass.
fn swell(p: vec2f, d: vec2f, f: f32, turn: f32) -> vec3f {
  let modulation = dot(p, d.yx) * 1.8 + g.eye.w * 0.72;
  let angle = (f * dot(p, d) + g.math.y + g.math.w * sin(modulation)) * g.cycle.x - turn;
  let derivative = f * d + g.math.w * 1.8 * cos(modulation) * d.yx;
  return vec3f(sin(angle), cos(angle) * derivative * g.cycle.x);
}

// Free surface and its analytic world-space slopes. The same surface is
// used at the wet line on stone, through the caustic pass and at contacts.
fn poolStage() -> f32 {
  return g.orrery.w + g.flood.x;
}

// Directions only flip Y. Points and the reflected eye also translate
// by twice the moving plane height. The ordinary pass stays in world space.
fn scenePoint(p: vec3f) -> vec3f {
  return vec3f(p.x, p.y * (1. - 2. * g.detail.z) + 2. * g.detail.z * poolStage(), p.z);
}

fn mirrorEye() -> vec3f {
  return vec3f(g.eye.x, 2. * poolStage() - g.eye.y, g.eye.z);
}

fn whirlSurface(p: vec2f) -> vec3f {
  // This offset also reaches the wet shoreline and floating props.
  if (g.whirl.w == 0.) {
    return vec3f(poolStage(), 0., 0.);
  }
  let q = (p - g.whirl.xy) / g.whirl.z;
  let h = g.funnel.x * exp(-dot(q, q));
  return vec3f(poolStage() - h, 2. * h * q / g.whirl.z);
}

// Height and exact x,z derivatives. The same two fronts carry floating
// objects and meet airborne drops in poolSurface in sim/ripples.ts.
fn oceanWave(p: vec2f) -> vec3f {
  let incoming = vec2f(.19, -1.26);
  let crossing = vec2f(-.68, -2.51);
  let a = dot(incoming, p) - g.swellTurns.x;
  let b = dot(crossing, p) - g.swellTurns.y;
  let height = .68 * cos(a) + .12 * cos(2. * a) + .2 * cos(b);
  let slope = -(.68 * sin(a) + .24 * sin(2. * a)) * incoming - .2 * sin(b) * crossing;
  return vec3f(height, slope);
}

fn poolSwell(p: vec2f) -> vec3f {
  let a =
    0.043 * swell(p, vec2f(0.48, 0.88), g.math.x, g.swellTurns.x)
      + 0.022 * swell(p, vec2f(-0.87, 0.49), 3.65, g.swellTurns.y)
      + 0.018 * g.math.z * swell(p, vec2f(0.48, 0.88), 2. * g.math.x, g.swellTurns.z)
      + 0.012 * swell(p, vec2f(-0.36, 0.93), 7.8, g.swellTurns.w);
  let surface = a * g.surface.z / (1. + g.fluid.y * .61);
  if (atLake() && g.shore.w > 0.) {
    return surface + g.shore.w * oceanWave(p);
  }
  return surface;
}

fn openWater() -> f32 {
  return ingredientShare(0.) * (1. - smoothstep(.04, .94, g.ice.x));
}

// Extra light transport on clean, moving water in Ultra photorealistic.
// A partial ice cover or liquid blend gradually takes the effect away.
fn cascadeDetail() -> f32 {
  if (g.style.x != 4. || g.post.w < 1. || g.stainForm.x > 0.) {
    return 0.;
  }
  return openWater() * (1. - whiteIce()) * sat(5. * abs(g.cascadePhase.z));
}

// Scenes that leave Real falls at zero draw the falls with this off, so that
// they do not pay for it.
override realFalls: bool = true;
override surges: bool = true; // the same for scenes without surges
override surgeKinds: bool = true; // and for surges that are tongues as they come

// Water that starts to freeze soon stops falling in clumps and foam, so ice
// keeps its own look.
fn whiteIce() -> f32 {
  return smoothstep(0., .3, g.ice.x);
}

// How far the white water light replaces the older one: running water in the
// photographic looks. Stylised looks keep their own.
fn whiteLight() -> f32 {
  let photo = g.style.x == 3. || g.style.x == 4.;
  return select(0., g.realBody.x * (1. - whiteIce()), photo && realFalls);
}

// White water returns every colour alike. The cyan of the day sky and the
// orange of a low sun are far stronger here than in real ones, so foam lit
// by them takes only a part. At night the colour carries the mood.
fn paleLight(c: vec3f) -> vec3f {
  let night = g.scene.y > 1.5;
  return mix(vec3f(dot(c, vec3f(.2126, .7152, .0722))), c, select(.3, .65, night));
}

// Liquid methane also makes a bow. Keep this optical fraction separate
// from the water-specific foam, spray force and ice simulation.
fn bowFluid() -> f32 {
  return (ingredientShare(0.) + ingredientShare(9.)) * (1. - smoothstep(.04, .94, g.ice.x));
}

fn hash(x: f32) -> f32 {
  var p = fract(vec3f(x) * vec3f(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

fn noise(p: vec2f) -> f32 {
  return textureSampleLevel(grain, linear, p / 512., 0.).r;
}

fn fbm(p: vec2f) -> f32 {
  return
    0.51 * noise(p)
      + 0.26 * noise(p * 2.07)
      + 0.14 * noise(p * 4.19)
      + 0.065 * noise(p * 8.32)
      + 0.025 * noise(p * 16.4);
}

fn stoneCaustic(xz: vec2f) -> f32 {
  let flow = xz * 3. + g.subTravel.w * .39;
  let band = abs(fbm(flow) + fbm(flow.yx * 1.2 - g.subTravel.w * .6) - 1.);
  return 1. + g.river.y * 2.6 * exp(-band * 30. * g.subBeam.w);
}

// A common plant clock keeps roots, fronds and contact shadows in phase.
// Scatter changes the start, while the last shoot still finishes at 100%.
fn plantProgress(p: vec3f, seed: f32) -> f32 {
  if (g.season.x >= 1.) {
    return 1.;
  }
  if (g.season.x <= 0.) {
    return 0.;
  }
  let width = min(.89, .62 * g.season.y + .61 * abs(g.season.z));
  let edge = smoothstep(.4, 14., length(p.xz - vec2f(0., 2.)));
  let phase = select(1. - edge, edge, g.season.z >= 0.);
  let weight = g.season.y + abs(g.season.z);
  let lag = width * (g.season.y * hash(seed) + abs(g.season.z) * phase) / max(.0001, weight);
  return smoothstep(lag, lag + 1. - width, g.season.x);
}

fn skyTint() -> vec3f {
  var tint = vec3f(0.65, 0.9, 1.0);
  if (g.scene.y == 1.) {
    tint = vec3f(0.92, 0.73, 0.66);
  }
  if (g.scene.y == 2.) {
    tint = vec3f(0.21, 0.4, 0.75);
  }
  if (g.scene.y == 3.) {
    tint = vec3f(0.66, 0.24, 0.99);
  }
  if (g.orrery.x > 0.) {
    let twilight = smoothstep(-.18, .09, g.sun.y);
    tint *= mix(vec3f(.025, .05, .12), vec3f(1.), twilight * (.075 + .925 * g.orrery.z));
  }
  // The cloud deck cuts the direct beam more than diffuse skylight.
  tint *= mix(vec3f(1.), vec3f(.69, .78, .91), g.stormSky.y);
  return canopyTint(tint);
}

// A single bilinear comparison suits beads smaller than one shadow texel.
// A billow evaluates the same test across its face, so it can pass through
// a shaft of sunlight without its entire silhouette flashing on and off.
fn sprayLight(p: vec3f) -> f32 {
  if (g.detail.w == 0.) {
    return 1.;
  }
  let q = g.light * vec4f(p, 1.);
  let uv = q.xy * vec2f(.5, -.5) + .5;
  let edge = min(uv, 1. - uv);
  if (q.z <= 0. || q.z >= 1. || min(edge.x, edge.y) <= 0.) {
    return 1.;
  }
  let s = textureSampleCompareLevel(shadowDepth, shadowFilter, uv, q.z - .001);
  return
    mix(1., s, (1. - g.ambient.y) * smoothstep(.001, .054, min(edge.x, edge.y))) * mix(
      1.,
      canopyLight(p),
      1. - g.ambient.y,
    );
}

// Openings in a broken canopy, in metres at y=2.4. Each admits a bundle
// parallel to the sun. Wide penumbras overlap the much narrower shafts.
const GAP_COUNT = 13u;
// Each opening stores x, z, radius and peak density.
const SUN_GAPS =
  array<vec4f, GAP_COUNT>(
    vec4f(-6.1, 2.3, .85, .32),
    vec4f(-4.45, 5.4, 1.48, .17),
    vec4f(-4.67, 5.3, .29, 1.35),
    vec4f(-3.96, 5.5, .13, 1.62),
    vec4f(-2.62, .5, .52, .78),
    vec4f(-.84, 3.6, 1.67, .21),
    vec4f(-1.12, 3.5, .61, .83),
    vec4f(-.48, 3.6, .19, 1.26),
    vec4f(.06, 3.9, .095, 1.8),
    vec4f(1.82, 1.6, .33, .76),
    vec4f(3.76, 5.8, 1.12, .26),
    vec4f(3.54, 5.9, .41, 1.07),
    vec4f(5.58, 1.2, .76, .48),
  );

fn acrossSun(v: vec3f) -> vec3f {
  return v - g.sun.xyz * dot(v, g.sun.xyz);
}

fn gapOffset(p: vec3f, gap: vec4f) -> vec3f {
  return acrossSun(p - vec3f(gap.x, 2.4, gap.y));
}

fn gapWeight(offset: vec3f, gap: vec4f) -> f32 {
  let profile = sat(1. - dot(offset, offset) / (gap.z * gap.z));
  return profile * profile * gap.w;
}

// Same cross section for particles, even when the sun is off screen.
fn columnWeight(p: vec3f) -> f32 {
  if (p.y < poolStage()) {
    return 0.;
  }
  var total = 0.;
  for (var i = 0u; i < GAP_COUNT; i++) {
    let gap = SUN_GAPS[i];
    total += gapWeight(gapOffset(p, gap), gap);
  }
  return total * g.cinemaSurface.y;
}

// A wave crest can be just below the mean plane. Project its position
// back onto that plane along the sun without shifting the light pattern.
fn openingAt(p: vec3f) -> f32 {
  let h = poolStage();
  let xz = p.xz + (h - p.y) * g.sun.xz / max(.04, g.sun.y);
  return sat(columnWeight(vec3f(xz.x, h, xz.y)));
}

fn solarColor() -> vec3f {
  if (g.orrery.x > 0. && g.scene.y == 0.) {
    return mix(vec3f(6., 1.94, .46), vec3f(6.4, 5.43, 3.67), smoothstep(-.05, .28, g.sun.y));
  }
  if (g.scene.y == 1.) {
    return vec3f(6., 2.3, 0.7);
  }
  if (g.scene.y == 2.) {
    return vec3f(0.68, 1.24, 2.2);
  }
  if (g.scene.y == 3.) {
    return vec3f(1.9, 0.65, 3.75);
  }
  return vec3f(6.4, 5.43, 3.67);
}

fn boltTint() -> vec3f {
  return mix(vec3f(1., .65, .41), vec3f(.39, .63, 1.), g.arcs.z);
}

fn lightColor() -> vec3f {
  return solarColor() * g.droplet.w + boltTint() * g.flash.x * (.83 + 1.75 * g.flash.w);
}

fn satelliteTint(body: vec4f) -> vec3f {
  let warm = body.w == 0. || body.w == 2. || (body.w >= 6. && body.w <= 10.);
  return select(vec3f(.53, .74, 1.), vec3f(1., .65, .37), warm);
}

fn moonTint() -> vec3f {
  return satelliteTint(g.moon) * g.moonTone.rgb;
}

fn satelliteLight(
  body: vec4f,
  tint: vec3f,
  power: f32,
  glint: f32,
  n: vec3f,
  v: vec3f,
  c: vec3f,
  rough: f32,
) -> vec3f {
  if (power == 0.) {
    return vec3f(0.);
  }
  let d = vec3f(sin(body.y) * cos(body.z), sin(body.z), -cos(body.y) * cos(body.z));
  return
    tint
      * power
      * (c * sat(dot(n, d)) + pow(
        sat(dot(n, normalize(v + d))),
        mix(118., 6., rough),
      ) * ((1. - rough) * glint));
}

// A finite orange source at the hearth and a smaller, hotter source at
// the die. Evaluate the same emitters on stone, metal and the water plane.
fn forgeSpill(p: vec3f, n: vec3f, v: vec3f, c: vec3f, rough: f32) -> vec3f {
  var sum = vec3f(0.);
  for (var i = 0; i < 2; i++) {
    let die = i == 1;
    let source = select(g.forgeMouth, g.forgeDie, die);
    let size = source.w;
    if (size <= 0.) {
      continue;
    }
    let d = (warp(source.xyz) - p) / size;
    let d2 = max(.001, dot(d, d));
    if (d2 > 32.) {
      continue;
    }
    let r = select(.58, .28, die);
    let power = select(9.3 * g.forgeHeat.x, 1.71 * g.forgeFeed.w, die);
    let l = d * inverseSqrt(d2);
    let half = normalize(l + v + vec3f(.0, .00001, .0));
    let spread = sat(rough + r * .29 * inverseSqrt(d2));
    let gloss = pow(sat(dot(n, half)), mix(151., 5., spread));
    let spec = (1. - rough) * gloss * (.19 + .63 * pow(1. - sat(dot(v, n)), 4.));
    let hot = mix(vec3f(1., .114, .012), vec3f(1., .323, .049), sat(power * .079));
    let falloff = power * (1. - smoothstep(12., 32., d2)) / (r * r + d2);
    sum += hot * falloff * (c * (.077 + sat(dot(n, l))) + spec);
  }
  return sum;
}

// Closest point of a luminous strip to a target. At length zero
// all consumers reduce to the original point source exactly.
fn lampVector(id: u32, p: vec3f) -> vec3f {
  let center = g.lamps[id * 3u].xyz - p;
  let axis = g.lampAxis[id].xyz;
  return center - axis * clamp(dot(center, axis) / max(1e-8, dot(axis, axis)), -1., 1.);
}

// The plain opening has none of these additional light sources.
fn otherLights() -> bool {
  return true;
}

fn rig(p: vec3f, n: vec3f, v: vec3f, c: vec3f, rough: f32) -> vec3f {
  var light = c * vec3f(.41, .57, 1.) * g.ambient.w * (.6 + .4 * n.y);
  light +=
    satelliteLight(g.moon, moonTint(), g.bounce.x, g.moonAir.w, n, v, c, rough) + satelliteLight(
      g.planet,
      satelliteTint(g.planet),
      g.bounce.y,
      1.,
      n,
      v,
      c,
      rough,
    );
  if (otherLights()) {
    light += shardSpill(p, n, v, c, rough);
    light += foundrySpill(p, n, v, c, rough);
    light += hallSpill(p, n, v, c, rough);
    light += companionSpill(n, v, c, rough);
    light += machineSpill(p, n, v, c, rough);
    if (g.forgeBase.w > 0.) {
      light += forgeSpill(p, n, v, c, rough);
    }
  }
  if (g.lamps[0].w + g.lamps[3].w + g.lamps[6].w <= 0.) {
    return light;
  }
  for (var j = 0u; j < 3u; j++) {
    let src = g.lamps[j * 3u];
    if (src.w <= 0.) {
      continue;
    }
    let aim = g.lamps[j * 3u + 1u];
    let style = g.lamps[j * 3u + 2u];
    let diff = lampVector(j, p);
    let d2 = max(.0001, dot(diff, diff));
    let l = diff * inverseSqrt(d2);
    let cone =
      select(smoothstep(aim.w, aim.w + (1. - aim.w) * style.w, dot(aim.xyz, -l)), 1., aim.w < -.99999);
    let tint = g.lampWhite[j].rgb;
    let spec =
      pow(sat(dot(n, normalize(l + v))), mix(172., 4., sat(rough + style.z * .32 * inverseSqrt(d2))));
    let fres = .045 + .955 * pow(1. - sat(dot(n, v)), 5.);
    let diffuse = sat(dot(n, l));
    light +=
      tint
        * cone
        * src.w
        / (d2 + style.z * style.z)
        * (c * (.045 + diffuse) + (.15 + fres) * spec * (1. - rough));
  }
  return light;
}

fn strike(p: vec3f, n: vec3f, v: vec3f, c: vec3f) -> vec3f {
  if (g.flash.x < .001) {
    return vec3f(0.);
  }
  let delta = vec3f(g.arcs.x, clamp(p.y + .8, .4, 9.), .5 - p.y * .44) - p;
  let h = normalize(delta);
  return
    g.flash.x
      * boltTint()
      * (c * (.17 + sat(dot(n, h))) + .62 * pow(sat(dot(n, normalize(h + v))), 48.))
      * 19.
      / (1.46 + dot(delta, delta));
}

fn slickFilm(thickness: f32, cosine: f32) -> vec3f {
  // Snell's law gives the two-pass optical path through the film. Only
  // the air → oil interface reverses phase for a film on water.
  let optical = 2. * thickness * sqrt(max(0., g.fluid.w * g.fluid.w + cosine * cosine - 1.));
  let phase = 2. * PI * optical / vec3f(640., 545., 453.);
  // Average over finite sensor bands with a Gaussian coherence envelope.
  // Fringes fade toward neutral at high orders and grazing angles.
  let sigma = phase * vec3f(.055, .048, .043);
  return .5 - .5 * cos(phase) * exp(-.5 * sigma * sigma) * smoothstep(.02, .28, cosine);
}

fn arrivalFlow(travel: f32) -> f32 {
  let u = sat(travel) * 15.;
  let i = u32(u);
  let j = min(15u, i + 1u);
  let flow = mix(g.discharge[i / 4u][i % 4u], g.discharge[j / 4u][j % 4u], fract(u));
  return mix(g.fluid.x, flow, g.fallMotion.x);
}

// The second set of sixteen samples carries runoff beyond the first impact.
fn runoffFlow(t: f32) -> f32 {
  if (t <= 1.) {
    return arrivalFlow(t);
  }
  let cell = min(15.9999, (t - 1.) * 15.);
  let i = u32(cell);
  let j = max(i, 1u) - 1u;
  let a = select(g.runoff[j / 4u][j % 4u], g.discharge[3].w, i == 0u);
  return mix(g.fluid.x, mix(a, g.runoff[i / 4u][i % 4u], fract(cell)), g.fallMotion.x);
}

// Velocity of a material point on the ballistic sheet. Reuse at the pool
// seam so a speed mask doesn't cut off just above the foam.
fn sheetSpeed(travel: f32, height: f32) -> f32 {
  let span = (1.48 + .75 * sqrt(max(0., arrivalFlow(travel)) / 10.5)) * g.cascade.z;
  return length(vec2f(span, 2. * height * travel)) * abs(g.cascadePhase.z) / g.physics.z;
}

// The clocks of the falls, see fall-clock.wgsl. Only the functions from here to
// splashFlight may read them.
// A layer whose pace a setting can change. The setting times a clock that has
// run for days is another place in the pattern at the smallest move of the
// setting, so layer-clocks.ts adds up how far each layer has come. What it hands
// over goes on top of this product, and is nothing while the setting rests.
const MESH = 0u;
const MESH_FOLDS = 1u;
const MESH_BENDS = 2u;
const MESH_WAVE = 3u;
const SHEET = 4u;
const GAS = 5u;
const CRUST = 6u;
const GRIT = 7u;
const COILS = 8u;
const MELT_CLUMPS = 9u;
const MELT_CRUST = 10u;
const RINGS = 11u;
const LAVA_CRAWL = 12u;
const LAKE = 13u;

fn clockScaled(f: Fallen, rate: f32, layer: u32) -> Fallen {
  let pair = g.layerShifts[layer / 2u];
  let shift = select(pair.xy, pair.zw, (layer & 1u) == 1u);
  return Fallen(f.over * rate + f.marks * shift.x, f.marks, shift.y);
}

// How far the crust on a pool of lava has come.
fn lavaDrift(by: f32) -> vec2f {
  return vec2f(.032, .16) * clockWhole(clockScaled(sceneSeconds(by), g.cascade.x, LAVA_CRAWL));
}

// The patterns that every pixel of the sheet looks up. The processor hands over how
// far each has come, in cells of its noise and with whole rounds left out, so that
// a pixel only adds it to a place that counts from the lip. See layer-clocks.ts.
const SWIRL = 0u;
const STRANDS = 1u;
const FINE = 2u;
const LUMPS = 3u;
const STRIAE = 4u;
const WISPS = 5u;
const FRONT = 6u;
const TURBULENCE = 7u;
const BUBBLES = 8u;
const FACE = 9u;
const POCKETS = 10u;
const FILAMENTS = 11u;
const GRANULES = 12u;
const AIR_CELLS = 13u;
const NEEDLES = 14u;
const EDDIES = 15u;
const COMB = 16u;
const RIDGE = 17u;
const RIDGE_CURL = 18u;
const BEADING = 19u;
const BRAIDS = 20u;
const DRIFTS = 21u;
const COLUMN = 22u;
const COLUMN_EDGES = 23u;
const LANES = 24u;
const LANE_THREADS = 25u;
const FRAYS = 26u;
const BUNDLES = 27u;
const LARGE_CLUMPS = 28u;
const SMALL_CLUMPS = 29u;

fn carried(p: vec2f, pattern: u32) -> vec2f {
  return vec2f(p.x, p.y + g.patterns[pattern / 4u][pattern % 4u]);
}

fn layerScaled(p: FallCells, by: f32, layer: u32) -> FallCells {
  return FallCells(p.x * by, clockScaled(p.y, by, layer));
}

// The clock of the streaks in the sheet, from that of water and that of syrup.
fn sheetClock(water: Fallen, syrup: Fallen, layer: u32) -> Fallen {
  return clockScaled(clockMixed(water, syrup), 1., layer);
}

fn clockMixed(water: Fallen, syrup: Fallen) -> Fallen {
  return Fallen(mix(water.over, 1.61 * syrup.over, g.sugar.w), 1., 0.);
}

// When the water left the lip that is this many flights from it now.
fn fallFlight(lane: f32) -> Fallen {
  return Fallen(lane - g.cascadePhase.y, 1., -g.fallBlocks.y);
}

// The same for a bead of liquid metal, which can be behind the water.
fn beadFlight(lane: f32) -> Fallen {
  return Fallen(lane - g.metalClock.x, 1., -g.metalBlocks.x);
}

fn beadSeconds(by: f32) -> Fallen {
  return Fallen(by - g.metalClock.z, 1., -g.metalBlocks.y);
}

// The seconds of the falls, for the pulses at the lip.
fn fallSeconds(by: f32) -> Fallen {
  return Fallen(g.cascadePhase.x + by, 1., g.fallBlocks.x);
}

// The same without whole rounds of ten blocks, for a slide. All its patterns
// have paces with one decimal, so they come round again with every ten.
fn slideSeconds() -> f32 {
  return g.cascadePhase.x + 512. * (g.fallBlocks.x - 10. * round(g.fallBlocks.x * .1));
}

// The falling sheet carries seconds since the release, less those over whole
// blocks. From them its flights from the lip.
fn releaseSeconds(lane: f32) -> f32 {
  return lane * g.fallPace.z - g.cascadePhase.x;
}

fn releaseLane(release: f32) -> f32 {
  return (release + g.cascadePhase.x) / g.fallPace.z;
}

// The clock that the folds in the sheet count in, from the time to release
// that the pulses use. They stay as long as drawn when the fall takes longer.
fn foldClock(release: f32) -> Fallen {
  let lane = releaseLane(release);
  return
    Fallen(
      release + lane * (g.physics.z - g.fallPace.z) + (g.cascadePhase.x - g.metalClock.z),
      1.,
      -g.metalBlocks.y,
    );
}

// The seconds of the falling water on its own, which takes longer when it is tall.
fn waterSeconds(by: f32) -> Fallen {
  return Fallen(by - g.fallPace.x, 1., -g.fallBlocks.z);
}

// The flights of the splash, which keeps its speed.
fn splashClock(by: f32) -> Fallen {
  return Fallen(g.fallPace.y + by, 1., g.fallBlocks.w);
}

fn splashFlight(lane: f32) -> Fallen {
  return Fallen(lane - g.fallPace.y, 1., -g.fallBlocks.w);
}

// The time of the scene, which nothing slows or turns back.
fn sceneSeconds(by: f32) -> Fallen {
  return Fallen(g.metalBlocks.z + by, 1., g.metalBlocks.w);
}

// What falls keeps its path under any gravity and only takes longer or less long
// over it, by the root. The speed at which falling water throws up a splash goes
// with the root too. So splashes, drips and films are drawn as on Earth, by a clock
// with this pace, and all of them land. At 9.81 it is the time of the scene.
// Anything a wind or a flow moves meanwhile needs seconds of the scene: divide by
// the pace. A speed in metres per second is the drawn one times the pace.
fn weightPace() -> f32 {
  return g.weight.x;
}

fn weightTime() -> f32 {
  return g.weight.y;
}

fn weightSeconds(by: f32) -> Fallen {
  return Fallen(g.weight.z + by, 1., g.weight.w);
}

fn fallNoise(p: FallCells) -> f32 {
  return noise(fallAt(p));
}

fn fallFbm(p: FallCells) -> f32 {
  return
    0.51 * fallNoise(p)
      + 0.26 * fallNoise(fallScaled(p, vec2f(2.07)))
      + 0.14 * fallNoise(fallScaled(p, vec2f(4.19)))
      + 0.065 * fallNoise(fallScaled(p, vec2f(8.32)))
      + 0.025 * fallNoise(fallScaled(p, vec2f(16.4)));
}

fn driftNoise(p: DriftCells) -> f32 {
  return noise(driftAt(p));
}

// What the river sends this many seconds from now, and what it sent when this
// water left the lip. Any pixel may ask, so the processor takes the whole blocks of
// these seconds in rounds of the pulse and of the valve, see pulsePlaces in cascade.ts.
fn flowPulse(later: f32) -> f32 {
  return riverPulse(g.cascadePhase.x + later);
}

// Keep the pressure band under the original sheet. The last station of
// the whole river is zero on ordinary falls. Use arrivalFlow for power.
fn landingSpeed() -> f32 {
  let whole = max(arrivalFlow(1.), g.boilRiver[3].w);
  return sqrt(max(0., whole * flowPulse(-g.fallPace.z) / 10.5));
}

fn releasePulse(release: f32) -> f32 {
  return riverPulse(-release);
}

// Seconds of the scene, which run on when the falls stand still.
fn sceneAhead() -> f32 {
  return g.metalBlocks.z - g.cascadePhase.x + 512. * (g.metalBlocks.w - g.fallBlocks.x);
}

fn riverPulse(t: f32) -> f32 {
  let length = g.timing.x + g.timing.y + g.timing.z;
  let u = fract(t / length + g.pulsePlaces.x) * length;
  let k = min(u / g.timing.x, (length - u) / g.timing.z);
  let pulse = mix(1., smoothstep(0., 1., k), g.timing.w);
  if (g.valve.x <= 0.) {
    return pulse;
  }
  // Symmetric about zero. Delay a cohort at its departure time, including
  // the negative time convention used by the falling sheet.
  let x = t * g.valve.y;
  let a =
    x
      + g.pulsePlaces.y
      + g.valve.w * (.183 * sin(1.17 * x + g.pulsePlaces.z) + .136 * sin(3.09 * x + g.pulsePlaces.w));
  let duty = g.valve.z;
  let edge = min(.046, .48 * min(duty, 1. - duty));
  return pulse * (1. - g.valve.x * smoothstep(-edge, edge, abs(a - floor(a + .5)) - .5 * duty));
}

// Wien approximation at 650, 550 and 450 nm, normalized to red.
// Keeping radiance separate lets the camera meter the incandescent core.
fn glowColor(kelvin: f32) -> vec3f {
  let inv = 1. / max(500., kelvin);
  return vec3f(1., 2.30544 * exp(-4024.55 * inv), 6.28788 * exp(-9837.79 * inv));
}

// A dry inner ring and softened snow line follow the surviving fire.
fn unmelted(p: vec3f) -> f32 {
  if (g.smoke.w <= 0.) {
    return 1.;
  }
  let r = length(p - warp(g.pit.xyz));
  let width = .76 + .16 * g.fire.y + .34 * g.combustion.x;
  return mix(1., smoothstep(.45 * width, 1.39 * width, r), g.smoke.w);
}

fn flicker() -> f32 {
  let clock = g.gasPhase.y;
  let pulse = .114 * sin(clock * 4.21) + .066 * sin(clock * 8.73 + 1.2);
  let fuel = .29 * (noise(vec2f(clock * 4.7, 17.)) - .5);
  return 1. + g.fire.w * (pulse + fuel);
}

// Local crosswind and buoyant rise compete. The same bounded shear is
// used by the volume, the surface lights and the CPU water hit test.
fn fireBend(h: f32) -> f32 {
  let speed = g.combustion.y * sqrt(g.physics.x * h);
  return .72 * h * tanh(.85 * g.fireFlow.x / max(.45, speed));
}

// Linear-light tinting keeps the original detail and dynamic range.
fn gradeTarget(c: vec3f, grade: vec4f) -> vec3f {
  if (grade.w <= 0.) {
    return c;
  }
  let light = dot(c, vec3f(.2126, .7152, .0722));
  let painted = grade.rgb * (.018 + light * 2.4) + c * .07;
  return mix(c, painted, grade.w);
}

// Christmas trees glow over their whole height. The nearest part of the glow
// lights what is around them for a few meters, and smooth things mirror all of it.
fn treeLight(p: vec3f, n: vec3f, view: vec3f, albedo: vec3f, rough: f32) -> vec3f {
  let ray = reflect(-view, n);
  let level = dot(ray.xz, ray.xz) + 1e-5;
  let mirror = (1. - rough) * (1. - rough) * (.05 + .95 * pow(1. - sat(dot(n, view)), 5.));
  // Light goes into clear water and glass and mostly stays there.
  let paint = albedo * (.2 + .8 * smoothstep(.12, .4, rough));
  var sum = vec3f(0.);
  for (var i = 0u; i < 7u; i++) {
    let foot = g.treeLamps[2u * i];
    if (foot.w <= 0.) {
      break;
    }
    let lamp = g.treeLamps[2u * i + 1u];
    let d = warp(vec3f(foot.x, clamp(p.y + .8 * lamp.w, foot.y, foot.y + foot.w), foot.z)) - p;
    let far = length(d);
    let gap = max(0., far - lamp.w);
    let near = 1. / ((.4 + gap * gap) * (1. + .08 * gap * gap));
    // How high the mirrored ray passes the tree, and how far beside its middle.
    let along = max(0., dot(d.xz, ray.xz)) / level;
    let up = (p.y + ray.y * along - foot.y) / foot.w;
    let miss = distance(d.xz, ray.xz * along) / (lamp.w * max(.3, 1.3 - up) + .5 * rough * far);
    let image = exp(-2.5 * miss * miss) * smoothstep(-.35, .05, up) * smoothstep(1.3, .7, up);
    sum +=
      lamp.rgb * (paint * near * (.1 + .9 * sat(.25 + .75 * dot(n, d) / max(.001, far))) + mirror
        * image
        * 2.4
        / foot.w);
  }
  // The brighter the day, the less of it the eye sees.
  return sum / (1. + .16 * max(0., solarColor().g * g.droplet.w - 1.3));
}

fn fireLight(p: vec3f, n: vec3f, view: vec3f, albedo: vec3f, rough: f32) -> vec3f {
  let glow = hearthLight(p, n, view, albedo, rough);
  if (dot(g.treeLamps[1].rgb, vec3f(1.)) <= 0.) {
    return glow;
  }
  return glow + treeLight(p, n, view, albedo, rough);
}

fn hearthLight(p: vec3f, n: vec3f, view: vec3f, albedo: vec3f, rough: f32) -> vec3f {
  if (g.fire.x == 0. && g.stick.w < .01) {
    return vec3f(0.);
  }
  let h = g.fire.y * max(.03, g.smoke.w);
  let speed = g.combustion.y * sqrt(g.physics.x * h);
  let lean = fireBend(h);
  let radius = g.fireLamp.y;
  let clock = g.gasPhase.x;
  let pulse = flicker();
  let gas = glowColor(g.fire.z * (1. + .38 * g.fireHeat.x - .56 * g.fireHeat.y));
  let chroma = mix(gas, vec3f(.12, .42, 1.), .92 * smoothstep(1., 6., g.fireHeat.z));
  let coal = glowColor(g.fireLamp.w);
  // Two finite-radius emitters sample the hot bed and the rising gases.
  // The hand-held stick is an independent emitter even away from the pit.
  var result = vec3f(0.);
  for (var i = 0; i < 3; i++) {
    let stick = i == 2;
    if ((stick && g.stick.w < .01) || (!stick && g.fire.x == 0.)) {
      continue;
    }
    let top = i == 1;
    let lift = select(.16, .56, top);
    let wander = g.combustion.x * g.combustion.z * lift;
    let shift =
      vec3f(
        lean * lift + .29 * wander * sin(clock * 3.1),
        h * lift * pulse,
        .31 * wander * cos(clock * 4.45),
      );
    let lamp = select(g.pit.xyz + shift, g.stick.xyz + vec3f(0., .09 * g.stick.w, 0.), stick);
    let d = warp(lamp) - p;
    let distance2 = max(1e-6, dot(d, d));
    let dir = d * inverseSqrt(distance2);
    let area = select(radius, .16, stick);
    let weight = select(g.fireLamp.z, 1. - g.fireLamp.z, top);
    let flux = select(g.fire.x * weight * 6.5, g.stick.w * g.stick.w * .31, stick);
    let falloff = flux * pulse / (distance2 + area * area);
    let halfDir = normalize(dir + view + vec3f(0., .00001, 0.));
    let nl = sat(dot(n, dir));
    let spread = sat(rough + area * .28 * inverseSqrt(distance2));
    let spec = pow(sat(dot(n, halfDir)), mix(147., 4., spread));
    let fresnel = .045 + .955 * pow(1. - sat(dot(view, halfDir)), 5.);
    let reflection = (1. - rough) * spec * (.28 + 2.1 * fresnel) * (.32 + .68 * nl);
    let light = select(coal, chroma, top || stick);
    result += light * falloff * (albedo * (.072 + nl) + reflection);
  }
  return gradeTarget(result, g.fireGrade);
}

fn guildPaint(c: vec3f, p: vec3f, plant: bool) -> vec3f {
  let moss = smoothstep(.001, .042, c.g - c.r);
  var paint = c * mix(vec3f(1.), vec3f(.88, .4 + .74 * g.guild.z, .7), moss);
  if (!plant) {
    let seam = abs(noise(p.xz * 2. + p.y * 2.7) - .45);
    paint += vec3f(.31, .155, .032) * g.guild.w * (1. - smoothstep(.01, .055, seam)) * (1. - moss);
  }
  return paint;
}

fn waterPaint(source: vec3f) -> vec3f {
  let c = gradeTarget(source, g.waterGrade);
  if (g.style.x != GUILD) {
    return c;
  }
  let value = dot(c, vec3f(.21, .72, .07));
  let azure = mix(vec3f(.018, .18, .23), vec3f(.69, 1., .91), sat(value));
  return mix(c, azure * (.42 + value), g.realm.z);
}

fn airDensity(forward: f32) -> f32 {
  let snow = select(0., g.storm.y * .021, g.storm.x == 6.);
  let shower = g.stormSky.x * g.storm.y * select(.012, .018, g.storm.x >= 5.);
  return (.002 + .010 * g.optics.w + snow + shower) * (1. + .95 * forward);
}

fn atmospheric(p: vec3f, inputColor: vec3f) -> vec3f {
  var c = inputColor;
  if (g.style.x == PULSE) {
    let a = p.xz + vec2f(.72, 1.03);
    let time = g.eye.w * g.beat.x * 2. * PI;
    let phase =
      (length(a) + p.y * .74) * 2. * PI / g.beat.y
        - time
        + g.spectrum.w * atan2(a.y, a.x)
        + g.beat.z * sin(1.7 * p.x + p.z * 1.19 + time * .6 + p.y);
    let crest = .5 + .5 * cos(phase);
    let rgb =
      .5 + .5 * cos(
        g.spectrum.x + g.spectrum.y * (3.4 * crest + 1.5 * sin(phase * .5)) + vec3f(0., -2.094, 2.094),
      );
    let lightness = dot(c, vec3f(.21, .72, .07));
    c = mix(c, rgb * (.06 + lightness * 1.6) + c * .2 + rgb * g.beat.w * pow(crest, 7.), g.spectrum.z);
  }
  if (any(g.finish.xyz != vec3f(0., 1., 1.))) {
    let n = vec3f(.57735027);
    let axis = n * dot(n, c);
    c = axis + g.finish.y * ((c - axis) * cos(g.finish.x) + cross(n, c) * sin(g.finish.x));
    c = .18 * pow(max(c, vec3f(0.)) / .18, vec3f(g.finish.z));
  }
  let v = p - g.eye.xyz;
  let d = length(v);
  if (g.hall.x > 0. && g.ballast.z > 0.) {
    let fluorescent = g.hallAir.rgb;
    let glass = fluorescent * (.095 + g.tubes.x * .124) * g.tubeSpread.w + skyTint() * .079;
    c = mix(c, glass, 1. - exp(-g.ballast.z * max(0., d - 3.4) * .083));
  }
  let forward = pow(sat(dot(normalize(v), g.sun.xyz)), 5.);
  let haze = skyTint() * 0.46 + lightColor() * (forward * 0.092 + 0.004);
  let density = airDensity(forward);
  let fog = 1. - exp(-max(0., d - 7.) * density * g.air.w);
  if (g.style.x == GUILD || g.style.x == N64) {
    let fogGain = select(g.video.x, g.realm.y, g.style.x == GUILD);
    let farHaze = mix(vec3f(.23, .36, .51), haze, .53);
    return mix(c, farHaze, 1. - exp(-fogGain * .029 * max(0., d - 8.) - fog * .67));
  }
  if (g.style.x == FANTASY) {
    let bank = exp(-max(0., p.y - .25) * .46);
    let mist = 1. - exp(-g.game.w * (bank * .024 + .009) * max(0., d - 3.));
    let scatter = mix(vec3f(.105, .149, .158), vec3f(.82, .48, .12), forward * .9);
    return mix(mix(c, haze, fog * .53), scatter, mist);
  }
  return mix(c, haze, fog);
}

@group(1) @binding(8) var milkyWay: texture_2d<f32>;
@group(0) @binding(7) var rockMaps: texture_2d_array<f32>;

fn threePointFilter() -> bool {
  return g.style.x == N64;
}

fn material(uv: vec2f, id: i32, lod: f32) -> vec4f {
  let ready = (u32(g.materials.x) & (1u << u32(id))) != 0u;
  let level = max(lod, select(3., 0., ready)) - f32(12u - textureNumLevels(rockMaps));
  if (threePointFilter() && id < 10) {
    // Two triangles per texel cell. Sample just the three corners surrounding the point.
    let grid = g.cartridge.x;
    let cell = uv * grid - .5;
    let f = fract(cell);
    let upper = f.x + f.y > 1.;
    let weights = select(f, 1. - f, upper);
    let stride = select(1., -1., upper) / grid;
    let origin = (floor(cell) + select(.5, 1.5, upper)) / grid;
    let mip = max(level, log2(f32(textureDimensions(rockMaps).x) / grid));
    let a = textureSampleLevel(rockMaps, linear, origin, id, mip);
    let b = textureSampleLevel(rockMaps, linear, origin + vec2f(stride, 0.), id, mip);
    let c = textureSampleLevel(rockMaps, linear, origin + vec2f(0., stride), id, mip);
    let nearest = select(select(a, b, weights.x > .5), c, weights.y > .5);
    return mix(nearest, a + (b - a) * weights.x + (c - a) * weights.y, g.cartridge.y);
  }
  return textureSampleLevel(rockMaps, linear, uv, id, max(level, 0.));
}

fn ridges(pos: vec2f) -> f32 {
  if (g.fractal.x < .001) {
    return .5;
  }
  var p = pos * g.fractal.y + vec2f(g.eye.w * g.fractal.z);
  var amp = .54;
  var sum = 0.;
  for (var i = 0; i < i32(g.fractal.w); i++) {
    let r = 1. - abs(2. * noise(p) - 1.);
    sum += amp * r * r;
    p = vec2f(1.65 * p.x - 1.25 * p.y, 1.25 * p.x + 1.65 * p.y) + vec2f(r * 1.1, 8.1);
    amp *= .49;
  }
  return sum;
}

// Lava travels in material coordinates. Keep the thermal gradient in
// channel space so the plates darken as they pass the cooling front.
fn meltPulse(run: f32) -> f32 {
  return g.caldera.w * sin(1.93 * g.eye.w - 6.1 * run);
}

fn meltRadiance(heat: f32) -> vec3f {
  let h = sat(heat);
  return g.river.z * vec3f(4.8 * pow(h, 3.1), 1.2 * pow(h, 6.7), .105 * pow(h, 13.));
}

fn lavaBead(seed: f32, rim: f32, run: f32) -> vec3f {
  let cool = smoothstep(-.38, .27, run - g.caldera.x);
  let core = .86 + .18 * fract(59.4 * seed) - .25 * cool * g.river.w + .15 * meltPulse(run);
  return meltRadiance(core - .39 * rim * g.river.w) + vec3f(.046, .017, .012);
}

// The travelling crust at one point: its plates, seams and heat. Flames
// read the same field, so they stand on the seams the surface shows.
struct LavaCrust {
  heat: f32,
  liquid: f32,
  skin: f32,
  fine: f32,
  raft: f32,
  dist: f32, // to the nearest seam, in plates
}

fn lavaCrust(p: vec2f, run: f32, aa: f32) -> LavaCrust {
  // Large folds travel with the lava. Shearing the plate coordinates
  // breaks up the repeated pentagons without another Voronoi pass.
  let curl = vec2f(fbm(p * 1.11), fbm(p * .89 + 5.33)) - .5;
  let flow = vec2f(noise(p * .53 + 7.4), noise(p * .41 - 32.1)) - .5;
  let q = p + 1.41 * curl + .87 * flow;
  let fine = mix(fbm(p * 12. + curl * 2.), .5, smoothstep(.008, .14, aa));
  return
    crustOf(
      q,
      211. * (floor(q.y) + vec3f(-1., 0., 1.)),
      curl,
      flow,
      fine,
      noise(q * 4.14 + curl * 1.24),
      run,
      aa,
    );
}

// The same crust on the falls, where a clock moves it. The rows of plates come
// round with the noise, or all plates would change with every block. They are
// ready before the loop: worked out in it, they make the whole shader of the pool
// half as slow again, lava or not.
fn fallingCrust(p: FallCells, run: f32, aa: f32) -> LavaCrust {
  let curl =
    vec2f(
      fallFbm(fallScaled(p, vec2f(1.11))),
      fallFbm(fallMoved(fallScaled(p, vec2f(.89)), vec2f(5.33))),
    ) - .5;
  let flow =
    vec2f(
      fallNoise(fallMoved(fallScaled(p, vec2f(.53)), vec2f(7.4))),
      fallNoise(fallMoved(fallScaled(p, vec2f(.41)), vec2f(-32.1))),
    ) - .5;
  let q = fallMoved(fallMoved(p, 1.41 * curl), .87 * flow);
  let fine = mix(fallFbm(fallMoved(fallScaled(p, vec2f(12.)), curl * 2.)), .5, smoothstep(.008, .14, aa));
  let at = fallAt(q);
  let rows = floor(at.y) + vec3f(-1., 0., 1.);
  return
    crustOf(
      at,
      211. * (rows - 512. * floor(rows / 512. + .5)),
      curl,
      flow,
      fine,
      fallNoise(fallMoved(fallScaled(q, vec2f(4.14)), curl * 1.24)),
      run,
      aa,
    );
}

fn crustOf(
  q: vec2f,
  rows: vec3f,
  curl: vec2f,
  flow: vec2f,
  fine: f32,
  grain: f32,
  run: f32,
  aa: f32,
) -> LavaCrust {
  let cell = floor(q);
  let at = fract(q);
  // The nearest two cells define a moving raft and the incandescent
  // edge it shares with its neighbour. Integer seeds keep plates stable.
  var nearPair = vec2f(9.);
  var raft = 0.;
  for (var j = -1; j <= 1; j++) {
    for (var i = -1; i <= 1; i++) {
      let offset = vec2f(f32(i), f32(j));
      let id = cell.x + f32(i) + rows[j + 1];
      let site = offset + .15 + .7 * vec2f(hash(id), hash(id + 85.75));
      let d = dot(site - at, site - at);
      if (d < nearPair.x) {
        nearPair = vec2f(d, nearPair.x);
        raft = hash(id + 19.3);
      } else {
        nearPair.y = min(nearPair.y, d);
      }
    }
  }
  let dist = sqrt(nearPair.y) - sqrt(nearPair.x);
  let pulse = meltPulse(run);
  // Older plates turn into basalt while younger skins still transmit
  // light. Cooling proceeds unevenly across the surface of each raft.
  let cooled = smoothstep(-.23, .14, run - g.caldera.x + .31 * curl.y + .27 * flow.x - .115 * pulse);
  let thickness =
    g.river.w * (.16 + 1.03 * cooled) * (.86 + .74 * (raft - .5) + 1.18 * curl.x + .89 * flow.x);
  let skin = smoothstep(.018, .61, thickness - .087 * pulse);
  // A stretched seam glows unevenly. A closed one welds back together.
  let opening = .57 + .77 * flow.y + .98 * curl.y + .46 * (grain - .5) + .21 * pulse;
  let width = .004 + .195 * g.caldera.y * g.caldera.y * max(.08, opening * 1.72);
  let seam = 1. - smoothstep(width - aa, width + aa, dist);
  let glow = exp(-dist * (9.2 + 6. * grain));
  let liquid = sat(.806 + .27 * curl.y + .43 * (fine - .5) + .24 * flow.y + .2 * pulse);
  let scaleGlow = smoothstep(.06, .84, opening);
  let blister = smoothstep(.55, .8, grain + .13 * flow.y + .4 * (fine - .5)) * smoothstep(.58, .91, raft);
  let fissure =
    sat(
      .035 + .16 * grain + .07 * pulse + .26 * blister + (.73 * seam + .36 * glow) * (.34 + .72 * scaleGlow),
    );
  let heat = mix(liquid, fissure, skin);
  return LavaCrust(heat, liquid, skin, fine, raft, dist);
}

fn lavaSkin(material: vec2f, run: f32, pixel: f32) -> vec3f {
  let scale = g.caldera.z;
  return crustLight(lavaCrust(material * scale, run, clamp(pixel * scale, .008, .25)), pixel * scale);
}

fn fallingSkin(material: FallCells, run: f32, pixel: f32) -> vec3f {
  let scale = g.caldera.z;
  return
    crustLight(
      fallingCrust(layerScaled(material, scale, CRUST), run, clamp(pixel * scale, .008, .25)),
      pixel * scale,
    );
}

fn crustLight(c: LavaCrust, pixel: f32) -> vec3f {
  let stone = vec3f(.043, .035, .038) * (.14 + c.fine * 1.26) * (.48 + .95 * c.raft) * c.skin;
  let resolved = stone + meltRadiance(c.heat);
  // Integrate tiny joints into their local glow in a distant shot.
  let average =
    mix(
      meltRadiance(c.liquid),
      vec3f(.031, .024, .022) + meltRadiance(.52) * (.16 + .78 * g.caldera.y),
      c.skin,
    );
  return mix(resolved, average, smoothstep(.125, .4, pixel));
}

// The sky planet's molten ground has its own coordinate system.
fn magma(p: vec2f) -> vec3f {
  let drift = p + 1.35 * vec2f(fbm(p * 2.41), fbm(p * 1.61 + 5.7));
  let coarse = fbm(drift * 1.54);
  let seams = abs(coarse - .48) * 4.8;
  let hot = 1. - smoothstep(.02, .2 + .69 * (1. - g.river.w), seams);
  let fine = fbm(drift * 23.);
  let cracks = 1. - smoothstep(.002, .028, abs(fbm(drift * 6.) - .52));
  let heat = sat(hot * .94 + cracks * .37 + fine * .19 + (1. - g.river.w) * .37);
  let crust = vec3f(.028, .019, .017) * (.26 + fine * 1.27);
  return crust + g.river.z * vec3f(6.2 * pow(heat, 2.7), 1.48 * pow(heat, 5.6), .096 * pow(heat, 12.));
}

fn angles(dir: vec3f) -> vec2f {
  return vec2f(.5 + atan2(dir.x, -dir.z) / (2. * PI), .5 - asin(clamp(dir.y, -1., 1.)) / PI);
}

// Approximate thin two-sided leaf transmission with a broad back-facing
// lobe and a narrower forward lobe. Absorbed blue light warms the edge.
fn leafGlint(n: vec3f, eye: vec3f) -> vec3f {
  let angle = sat(dot(-eye, g.sun.xyz));
  let lobe = mix(pow(angle, 13.), pow(angle, 2.), g.ridge.w);
  let transmission = .21 * sat(dot(-n, g.sun.xyz)) + .37 * lobe;
  // As a leaf turns toward the sun, shift the transmitted light toward
  // green. Retain the scene’s transmission gain and angular spread.
  let back = sat(dot(-n, g.sun.xyz));
  let filtered = vec3f(.79, 1., .62) * (.32 * back + .49 * lobe * (.46 + .54 * back));
  return g.ridge.z * mix(transmission * vec3f(1., .91, .52), filtered, g.cinemaSurface.w);
}

fn sky(dir: vec3f) -> vec3f {
  return environment(dir, 0.);
}

// Shade the full sky once for a filtered, linear-light reflection
// pyramid. Direct views retain native-resolution discs and star fields.
@group(0) @binding(9) var radianceMap: texture_2d<f32>;
@group(0) @binding(10) var worldB: texture_2d<f32>;

fn environment(dir: vec3f, rough: f32) -> vec3f {
  let level = clamp(rough * 7., 0., f32(textureNumLevels(radianceMap) - 1u));
  let uv = angles(dir);
  let limit = .5 * exp2(ceil(level)) / f32(textureDimensions(radianceMap).y);
  return textureSampleLevel(radianceMap, linear, vec2f(uv.x, clamp(uv.y, limit, 1. - limit)), level).rgb;
}

// A place as the sun sees it: across, up and toward the sun, in metres.
fn sunPlane(p: vec3f) -> vec3f {
  let side = normalize(select(vec3f(g.sun.z, 0., -g.sun.x), vec3f(1., 0., 0.), abs(g.sun.y) > .999));
  return vec3f(dot(p, side), dot(p, cross(g.sun.xyz, side)), dot(p, g.sun.xyz));
}

// Sun that comes through the crowns of the redwoods, 1 in a pool of light.
// It is the same all along a ray, so a pool on the ground ends its shaft.
fn canopyLight(p: vec3f) -> f32 {
  if (g.redwoods.x <= 0.) {
    return 1.;
  }
  return canopyGaps(p, 0.);
}

// The same for fog, which looks in paces. Holes narrower than a pace of that
// many metres melt into their average, or they would come and go.
fn canopyGaps(p: vec3f, pace: f32) -> f32 {
  if (g.redwoods.x <= 0.) {
    return 1.;
  }
  // The wind sets how far the crowns sway, not their pace. Times the age of the
  // scene a pace would throw every pool of light about when the wind changes.
  let t = .76 * g.eye.w;
  let sway = g.redwoods.z * min(1., 2.5 * g.breeze.x * g.cycle.x);
  let still = sunPlane(p).xy;
  let q = still + .30 * sway * vec2f(sin(.61 * t), sin(.47 * t + 1.3)) + g.redwoods.w * vec2f(17.3, 41.9);
  // No tree stands over the water, so the falls keep an opening of their own.
  let open = 1. - smoothstep(1.5, 7.5, length(still - sunPlane(vec3f(-.7, 3., -1.)).xy));
  let apart = smoothstep(.50, .68, .64 * noise(q * .27) + .36 * noise(q * .71 + 7.) + .15 * open);
  // Between the sprays of a crown. The limbs that hold them sway a little apart.
  let r = mat2x2f(.8, .6, -.6, .8) * q + .14 * sway * vec2f(sin(.53 * t + 2.), sin(.39 * t));
  let holes = smoothstep(.43, .63, .62 * noise(r * 1.05 + 31.) + .38 * noise(r * 2.4 + 11.));
  let through = mix(mix(holes, .42, smoothstep(.5, 2.2, pace)), 1., .22 * open);
  // The crowns close from about 30 metres up and end at about 90.
  let above = 1. - smoothstep(40., 88., p.y);
  return 1. - g.redwoods.x * above * (1. - apart * through);
}

fn shadow(p: vec3f) -> f32 {
  if (g.detail.w == 0.) {
    return 1.;
  }
  if (g.redwoods.x <= 0.) {
    return castShadow(p);
  }
  return castShadow(p) * mix(1., canopyLight(p), 1. - g.ambient.y);
}

fn castShadow(p: vec3f) -> f32 {
  let q = g.light * vec4f(p, 1.);
  let uv = q.xy * vec2f(0.5, -0.5) + 0.5;
  if (q.z <= 0. || q.z >= 1. || any(uv < vec2f(0.)) || any(uv > vec2f(1.))) {
    return 1.;
  }
  // A separable tent tracks the fractional light texel as the receiver
  // moves. Four hardware comparison taps integrate sixteen texel weights.
  // The 90 m light depth range means even 0.00065 can detach a shadow
  // by almost six centimetres. The caster already includes slope bias.
  let px = 1. / f32(textureDimensions(shadowDepth).x);
  let t = g.stability.w;
  let f = fract(uv / px - .5);
  let w = 3. - 2. * f;
  let a = mix(vec2f(-.85), -(1. - f) / w - f, t);
  let b = mix(vec2f(.85), 1. + f / (4. - w) - f, t);
  let weights = mix(vec2f(.5), w * .25, t);
  let r = px * g.finishDetail.z;
  let z = q.z - mix(.00065, .00015, t);
  let l0 = textureSampleCompareLevel(shadowDepth, shadowFilter, uv + r * a, z);
  let r0 = textureSampleCompareLevel(shadowDepth, shadowFilter, uv + r * vec2f(b.x, a.y), z);
  let l1 = textureSampleCompareLevel(shadowDepth, shadowFilter, uv + r * vec2f(a.x, b.y), z);
  let r1 = textureSampleCompareLevel(shadowDepth, shadowFilter, uv + r * b, z);
  let amount = mix(mix(r1, l1, weights.x), mix(r0, l0, weights.x), weights.y);
  let border = min(uv, 1. - uv);
  let coverage = smoothstep(.001, .054, min(border.x, border.y));
  return mix(1., amount, (1. - g.ambient.y) * coverage);
}

// In Origami the cooling crust rides low while the gorge folds above it.
// Bend the whole contact together, including falling lava, vents and rocks.
// The transition is tall enough to preserve depth order at maximum strength.
fn basinFold(height: f32, liquid: f32) -> f32 {
  return 1. - .8 * liquid * (1. - smoothstep(.2, 2.6, abs(height)));
}

fn warp(source: vec3f) -> vec3f {
  var pos = source;
  let mode = g.pattern.x;
  let t = 2. * PI * paceCome(g.cycle.z * g.cycle.x, PACE_BENDS);
  let radius = length(source.xz);
  let strength = g.cycle.w * (1. - smoothstep(5., 12., radius));
  if (mode > 0. && strength > 0.) {
    let f = g.pattern.y * g.cycle.x;
    if (mode == 1.) {
      let a = (pos.y * .22 * f + sin(t + pos.y) * .51) * strength * (1. - smoothstep(2.5, 5.3, radius));
      pos = vec3f(pos.x * cos(a) - pos.z * sin(a), pos.y, pos.x * sin(a) + pos.z * cos(a));
    } else if (mode == 2.) {
      pos *= 1. + strength * .21 * sin(t + pos.y * f * .61);
    } else if (mode == 3.) {
      pos +=
        vec3f(sin(t * 2. + pos.y * f), .21 * sin(pos.x * f + t), cos(t * g.cycle.y + pos.y * f)) * strength;
    } else if (mode == 4.) {
      let a = atan2(source.z, source.x);
      pos.y += strength * sin(a * g.cycle.y + t) * sin(radius * f);
      pos *= 1. + .12 * strength * cos(a * g.cycle.y + t);
    } else if (mode == 5.) {
      pos.y += sin(radius * 2.7 * f + t) * strength * .54;
    } else {
      let slope = basinFold(source.y - poolStage(), ingredientShare(5.) * (1. - g.ice.x));
      pos.y += strength * slope * (abs(fract((pos.x + pos.z) * f * .53 + t * .06) - .5) - .25) * 1.92;
    }
  }
  if (g.scene.z < 2.) {
    return pos;
  }
  let twist = g.scene.z == 3.;
  let k = g.physics.w * (1. - smoothstep(4., 11., length(pos.xz)));
  if (g.scene.z == 5.) {
    return pos + vec3f(0., (pos.x * pos.x - pos.z * pos.z) * 0.045 * k, 0.);
  }
  if (g.scene.z == 4.) {
    let b = sin(pos.z * 0.54 + g.eye.w * 0.4) * 0.52 * k;
    return
      vec3f(pos.x * cos(b) - pos.y * sin(b), pos.y * cos(b) + pos.x * sin(b), pos.z + sin(pos.x * 0.8) * k);
  }
  let a =
    select(
      sin(pos.z * 0.47 + g.eye.w * 0.26) * 0.42 * k,
      k * pos.y * 0.12 * (1. - smoothstep(3., 6., radius)),
      twist,
    );
  let sc = vec2f(sin(a), cos(a));
  if (twist) {
    return vec3f(pos.x * sc.y - pos.z * sc.x, pos.y, pos.z * sc.y + pos.x * sc.x);
  }
  return vec3f(pos.x * sc.y - pos.y * sc.x, pos.y * sc.y + pos.x * sc.x, pos.z);
}

fn clip(p: vec3f) -> vec4f {
  let q = g.vp * vec4f(scenePoint(p), 1.);
  if (modelView() && g.modeler.w > 0. && q.w > .001) {
    let fine = vec2f(g.screen.x / g.screen.y, 1.) * 160.;
    let snapped = round(q.xy * fine / q.w) * q.w / fine;
    return vec4f(mix(q.xy, snapped, g.modeler.w), q.zw);
  }
  if (g.style.x == CONSOLE && q.w > .001) {
    let grid = raster() * .5;
    let ndc = q.xy / q.w;
    return vec4f(mix(ndc, round(ndc * grid) / grid, g.game.y) * q.w, q.zw);
  }
  return q;
}

fn ray(uv: vec2f) -> vec3f {
  let t = g.inv * vec4f(uv * vec2f(2., -2.) + vec2f(-1., 1.), 0.98, 1.);
  return normalize(t.xyz / t.w - g.eye.xyz);
}

fn project(pos: vec3f) -> vec2f {
  let t = g.vp * vec4f(pos, 1.);
  return t.xy / t.w * vec2f(0.5, -0.5) + 0.5;
}

fn schlick(f0: f32, c: f32) -> f32 {
  return f0 + (1. - f0) * pow(1. - sat(c), 5.);
}

// Trace from the camera's side of the water to the bed (or from a
// submerged eye). Backtrack the refracted sun to its entry point. Use
// the broad swell for parallax and the grid of focused rays for bed detail.
fn submergedColumns(origin: vec3f, dir: vec3f, path: f32) -> vec3f {
  let normal = vec3f(0., 1., 0.);
  let incident = -normalize(g.sun.xyz);
  let eta = 1. / max(1., g.fluid.w);
  let down = refract(incident, normal, eta);
  let level = poolStage();
  var integral = 0.;
  let stepSize = min(9., path) / 3.;
  for (var i = 0; i < 3; i++) {
    let t = (f32(i) + .5) * stepSize;
    let p = origin + t * dir;
    let depth = level - p.y;
    if (depth < 0.) {
      continue;
    }
    let flat = p.xz + depth * down.xz / min(-.16, down.y);
    let slope = poolSwell(flat).yz;
    let bent = refract(incident, normalize(vec3f(-slope.x, 1., -slope.y)), eta);
    let entry = p.xz + depth * bent.xz / min(-.16, bent.y);
    let surface = vec3f(entry.x, level, entry.y);
    let beam = sat(columnWeight(surface));
    if (beam > 0.) {
      integral += beam * sprayLight(surface) * exp(-.46 * depth - .22 * t);
    }
  }
  let forward = sat(dot(dir, -down));
  return
    solarColor()
      * vec3f(.18, .68, .8)
      * (.055 + .19 * pow(forward, 6.))
      * (stepSize * integral)
      * sat(4. * g.sun.y)
      * openWater();
}

fn ggx(n: vec3f, v: vec3f, rough: f32, f0: f32) -> f32 {
  let h = normalize(v + g.sun.xyz);
  let nl = sat(dot(n, g.sun.xyz));
  let nv = sat(dot(n, v));
  let nh = sat(dot(n, h));
  let a2 = pow(rough, 4.);
  let d = nh * nh * (a2 - 1.) + 1.;
  let k = pow(rough + 1., 2.) / 8.;
  let vis = 0.25 / ((nl * (1. - k) + k) * (nv * (1. - k) + k));
  return min(20., schlick(f0, dot(v, h)) * vis * a2 * nl / (PI * d * d));
}

struct Quad {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn quad(@builtin(vertex_index) id: u32) -> Quad {
  let p = vec2f(f32((id << 1u) & 2u), f32(id & 2u));
  return Quad(vec4f(p * 2. - 1., 0.999999, 1.), vec2f(p.x, 1. - p.y));
}

// The optical layers share the flow solver. Keep A/B-only frames on the
// original interpolation path, including pure and identical endpoints.
fn otherLiquids() -> bool {
  return true;
}

fn dosed() -> bool {
  return g.dose.z + g.dose.w > 0.;
}

fn batchShares() -> vec4f {
  if (dosed()) {
    return g.dose;
  }
  return vec4f(1. - g.blend.x, g.blend.x, 0., 0.);
}

fn phaseShare(id: f32, w: vec4f) -> f32 {
  let a = select(0., 1., g.scene.w == id);
  let b = select(0., 1., g.ingredient.w == id);
  if (!dosed()) {
    return mix(a, b, w.y);
  }
  let c = select(0., 1., g.ingredientC.w == id);
  let d = select(0., 1., g.ingredientD.w == id);
  return dot(w, vec4f(a, b, c, d));
}

fn ingredientShare(id: f32) -> f32 {
  return phaseShare(id, batchShares());
}

fn phaseTint(w: vec4f) -> vec3f {
  if (!dosed()) {
    return mix(g.tint.rgb, g.ingredient.rgb, w.y);
  }
  return g.tint.rgb * w.x + g.ingredient.rgb * w.y + g.ingredientC.rgb * w.z + g.ingredientD.rgb * w.w;
}

fn pouredTint() -> vec3f {
  return phaseTint(batchShares());
}

// Secondary lighting and spray historically followed the primary finish.
// Dosed scenes retain A even at 100% B, so use the complete batch there.
fn finishTint() -> vec3f {
  if (!dosed()) {
    return g.tint.rgb;
  }
  return phaseTint(g.dose);
}

fn finishShare(id: f32) -> f32 {
  if (!dosed()) {
    return select(0., 1., g.scene.w == id);
  }
  return phaseShare(id, g.dose);
}

fn phaseCount(w: vec4f) -> i32 {
  if (w.w > 0.) {
    return 4;
  }
  if (w.z > 0.) {
    return 3;
  }
  return select(1, 2, w.y > 0.);
}

fn phaseMaterial(i: i32) -> vec4f {
  if (i < 2) {
    return select(vec4f(g.tint.rgb, g.scene.w), g.ingredient, i == 1);
  }
  return select(g.ingredientC, g.ingredientD, i == 3);
}

fn syrupWeight(w: vec4f) -> f32 {
  let a = syrupPhase(g.scene.w);
  let b = syrupPhase(g.ingredient.w);
  if (!dosed()) {
    return mix(a, b, w.y);
  }
  return dot(w, vec4f(a, b, syrupPhase(g.ingredientC.w), syrupPhase(g.ingredientD.w)));
}

fn syrupTint(w: vec4f) -> vec3f {
  let a = syrupPigment(g.scene.w, g.tint.rgb);
  let b = syrupPigment(g.ingredient.w, g.ingredient.rgb);
  if (!dosed()) {
    return mix(a, b, w.y);
  }
  return
    a * w.x
      + b * w.y
      + syrupPigment(g.ingredientC.w, g.ingredientC.rgb) * w.z
      + syrupPigment(g.ingredientD.w, g.ingredientD.rgb) * w.w;
}

fn syrupFilter(path: f32) -> vec3f {
  let a = syrupTransmission(g.scene.w, path);
  let b = syrupTransmission(g.ingredient.w, path);
  if (!dosed()) {
    return mix(a, b, g.blend.x);
  }
  return
    a * g.dose.x
      + b * g.dose.y
      + syrupTransmission(g.ingredientC.w, path) * g.dose.z
      + syrupTransmission(g.ingredientD.w, path) * g.dose.w;
}

struct Phases {
  weights: vec4f,
  seam: f32,
}

// A repeated material occupies a single optical layer. In particular,
// water coverage and evaporation must be applied only once to the sheet.
fn mergePhases(shares: vec4f) -> vec4f {
  var w = shares;
  if (g.scene.w == g.ingredient.w) {
    w.x += w.y;
    w.y = 0.;
  }
  if (g.ingredientC.w == g.scene.w) {
    w.x += w.z;
    w.z = 0.;
  } else if (g.ingredientC.w == g.ingredient.w) {
    w.y += w.z;
    w.z = 0.;
  }
  if (g.ingredientD.w == g.scene.w) {
    w.x += w.w;
    w.w = 0.;
  } else if (g.ingredientD.w == g.ingredient.w) {
    w.y += w.w;
    w.w = 0.;
  } else if (g.ingredientD.w == g.ingredientC.w) {
    w.z += w.w;
    w.w = 0.;
  }
  return w;
}

fn phaseEdge(w: f32, f: f32) -> f32 {
  let edge = w + 2.32 * (.49 - f) * 4. * w * (1. - w);
  let separate = smoothstep(.5 - g.marbling.z, .5 + g.marbling.z, edge);
  return mix(w, separate, g.blend.y);
}

// The same eddies displace all three boundaries. C enters the 100 mL
// base first, then D is measured against that larger volume. This leaves
// the A:B proportion intact and keeps every patch a convex combination.
fn stirred(st: vec2f) -> Phases {
  let w = g.blend.x;
  let extra = dosed();
  let pure = g.scene.w == g.ingredient.w || w <= 0. || w >= 1.;
  if (pure) {
    if (!extra) {
      return Phases(vec4f(1., 0., 0., 0.), 0.);
    }
    let id = select(g.scene.w, g.ingredient.w, w >= 1.);
    if ((g.dose.z == 0. || g.ingredientC.w == id) && (g.dose.w == 0. || g.ingredientD.w == id)) {
      return Phases(select(vec4f(1., 0., 0., 0.), vec4f(0., 1., 0., 0.), w >= 1.), 0.);
    }
  }
  if (g.blend.y == 0.) {
    if (extra) {
      return Phases(mergePhases(g.dose), 0.);
    }
    return Phases(vec4f(1. - w, w, 0., 0.), 0.);
  }
  let t = paceCome(g.marbling.y, PACE_MARBLING);
  let u = (st - vec2f(0., t * .43)) / vec2f(g.blend.z, g.blend.z * g.marbling.x);
  let twist = vec2f(fbm(u * .78 + t * .058), fbm(u * .71 - t * .041 + 71.)) - .5;
  let p = u + twist * g.blend.w * 2.06;
  var b = select(w, 0., g.scene.w == g.ingredient.w);
  if (!pure) {
    b = phaseEdge(w, fbm(p));
  }
  let join = 4. * b * (1. - b);
  if (!extra) {
    return Phases(vec4f(1. - b, b, 0., 0.), join);
  }
  var c = 0.;
  var d = 0.;
  if (g.dose.z > 0.) {
    c = phaseEdge(g.dose.z / (1. - g.dose.w), fbm(p + vec2f(87., 19.) / 16.));
  }
  if (g.dose.w > 0.) {
    d = phaseEdge(g.dose.w, fbm(p + vec2f(-44., 72.) / 16.));
  }
  let base = (1. - c) * (1. - d);
  let shares = vec4f((1. - b) * base, b * base, c * (1. - d), d);
  return Phases(mergePhases(shares), max(join, 4. * max(c * (1. - c), d * (1. - d))));
}

fn mixtureFoam(phases: Phases, a: f32) -> vec3f {
  return skyTint() * g.marbling.w * g.blend.y * phases.seam * smoothstep(.59, .89, a);
}

// Each effluent has its own scattering and luminescence model.
fn phaseEffluent(w: vec4f, base: vec3f, coarse: f32, fine: f32, edge: f32) -> vec3f {
  if
    (!isEffluent(g.scene.w)
      && !isEffluent(g.ingredient.w)
      && !isEffluent(g.ingredientC.w)
      && !isEffluent(g.ingredientD.w))
  {
    return base;
  }
  if (!dosed()) {
    let a =
      select(base, contaminated(g.scene.w, g.tint.rgb, base, coarse, fine, edge), isEffluent(g.scene.w));
    let b =
      select(
        base,
        contaminated(g.ingredient.w, g.ingredient.rgb, base, coarse, fine, edge),
        isEffluent(g.ingredient.w),
      );
    return mix(a, b, w.y);
  }
  var result = base;
  for (var i = 0; i < phaseCount(w); i++) {
    let m = phaseMaterial(i);
    if (w[i] > 0. && isEffluent(m.w)) {
      result += w[i] * (contaminated(m.w, m.rgb, base, coarse, fine, edge) - base);
    }
  }
  return result;
}

// Analytic box filter for a unit checker. Integration over a pixel footprint
// fades both the horizon and the sphere's poles without stochastic shimmer.
fn checkerIntegral(x: vec2f) -> vec2f {
  return 1. - abs(2. * fract(x * .5) - 1.);
}

fn checkerValue(q: vec2f) -> f32 {
  let size = max(fwidth(q) * g.sampling.x, vec2f(.0001));
  let a = (checkerIntegral(q + .5 * size) - checkerIntegral(q - .5 * size)) / size;
  return .5 + .5 * a.x * a.y;
}

fn checkerTint(h: f32) -> vec3f {
  return clamp(3. * abs(2. * fract(h + vec3f(0., .666667, .333333)) - 1.) - 1., vec3f(0.), vec3f(1.));
}

fn checkerBoard(p: vec2f) -> vec3f {
  let angle = g.checkGrid.z;
  let rot = mat2x2f(cos(angle), sin(angle), -sin(angle), cos(angle));
  let coord = rot * (p + vec2f(0., -g.eye.w * g.checkGrid.w)) / g.checkGrid.x;
  let tile = checkerValue(coord);
  let ink = checkerTint(g.checkGrid.y) * .23 + vec3f(.013);
  return mix(ink, vec3f(.81, .87, .96), mix(.5, tile, g.checkTone.x));
}

fn checkerShadow(p: vec2f) -> f32 {
  let center = g.checkBall.xz - g.checkBall.y * g.sun.xz / max(.48, g.sun.y);
  let offset = p - mix(g.checkBall.xz, center, .31);
  let radius = g.checkBall.w * (.89 + .28 * g.checkArc.y);
  return 1. - .72 * exp(-dot(offset, offset) / (radius * radius) - .55 * g.checkArc.y);
}

// Nearest pair, shared by the ceramic wall and the refracting water.
// Lighting stays constant-cost when the length or fixture count changes.
fn resortLampDelta(p: vec3f) -> vec3f {
  let run = g.resort.y + 3.26;
  let start = g.resortShape.x;
  let spacing = g.resortShape.y;
  let slot = clamp(floor((p.z + 3.26 - start) / spacing), 0., g.resortLamps.w - 1.);
  let z = start + (slot + .5) * spacing;
  let depth = g.resort.z - g.resort.w * z / run;
  return vec3f(g.resort.x - abs(p.x + .72), p.y + min(.42, depth * .51), p.z + 3.26 - z);
}
