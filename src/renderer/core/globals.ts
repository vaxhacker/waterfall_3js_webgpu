/**
 * The numbers that nearly every shader reads as `g`: their names, their types
 * and their order. The struct in WGSL, its length and every position follow
 * from this table. What fills a block is in globals-writers.ts, under the same
 * name.
 *
 * The page starts compiling shaders before the app has arrived, and loads this
 * file for that. Import nothing here that it does not need.
 */

type FieldType = 'vec4f' | 'mat4x4f' | `array<vec4f,${number}>`
type Table = Readonly<Record<string, Readonly<Record<string, FieldType>>>>

/** Blocks of fields, in the order the graphics card gets them. Add a new block
 * at the end. Hues and angles are in radians, lengths in metres and times in
 * seconds, unless a note says otherwise. */
export const globals = {
  view: {
    vp: 'mat4x4f', // from the world to the picture
    inv: 'mat4x4f', // and back
    light: 'mat4x4f', // from the world to the sun's map
    eye: 'vec4f', // xyz, seconds the scene has run
    sun: 'vec4f', // direction, exposure
  },
  water: {
    fluid: 'vec4f', // flow, log viscosity, surface tension, index of refraction
    waves: 'vec4f', // ripple, travel, normal strength, reflections
    tint: 'vec4f', // scattering RGB, absorption
  },
  scene: {
    scene: 'vec4f', // bed, sky, space, liquid
    optics: 'vec4f', // vibrance, bloom, shafts, mist
    physics: 'vec4f', // gravity, wind, flight time, warp
  },
  picture: {
    detail: 'vec4f', // cells of the wave grid, cells of the sheet, mirrored camera, shadows
    fx: 'vec4f', // wetness, foam, spray, water ray mode or frozen path sample
    post: 'vec4f', // anti-aliasing, ambient occlusion, shading model, quality
    screen: 'vec4f', // width, height, sun uv
    style: 'vec4f', // look, grain, texture scale, region
  },
  falls: {
    cascade: 'vec4f', // fluidity, lip width, reach, breakup
    timing: 'vec4f', // attack, sustain, decay, depth
    droplet: 'vec4f', // size, stretch, variation, daylight
  },
  weather: {
    ice: 'vec4f', // fraction, icicles, frost, transmission
    storm: 'vec4f', // type, rate, slant, speed
    weather: 'vec4f', // size, fluff, surface water, falling leaves
  },
  plants: {
    forest: 'vec4f', // shrubs, grass, hemp, sway
    grove: 'vec4f', // height and leaf of the hemp, autumn, plants on or off
    math: 'vec4f', // k, phase, harmonics, modulation
  },
  fire: {
    fire: 'vec4f', // power, height, warmth, flicker
    smoke: 'vec4f', // embers, smoke, steam, share still burning
    stick: 'vec4f', // tip xyz, heat
    steam: 'vec4f', // origin xyz, density
  },
  lens: {
    lens: 'vec4f', // focus, iris, bars, inversion
    pit: 'vec4f', // fire pit xyz, stick visible
    flags: 'vec4f', // stick floating, roll, extended display, headroom
  },
  wind: {
    breeze: 'vec4f', // speed, bearing, gust, seconds between gusts
    flex: 'vec4f', // flutter, size of a gust, ferns, grass
    leaves: 'vec4f', // hemp, then speed, twirl and swirl of falling leaves
  },
  distortion: {
    cycle: 'vec4f', // experimental pi over the real one, folds, rate, amplitude
    pattern: 'vec4f', // kind, frequency, drift and eddies of the mist
    filterFx: 'vec4f', // kind, mix, pixel size, blur
  },
  pool: {
    pool: 'vec4f', // span, z of its middle, depth, leaves in the foreground
    surface: 'vec4f', // shore foam, clarity, swell, gloss
    river: 'vec4f', // current, caustics, heat and crust of magma
  },
  birds: {
    aim: 'vec4f', // xyz the camera looks at, sugar on the terraces
    flock: 'vec4f', // birds, speed, altitude, wingbeat
    birds: 'vec4f', // spacing, width of the flock, size, plumage
    spray: 'vec4f', // glow of a bird, wake, crown and mist of a splash
  },
  rings: {
    fractal: 'vec4f', // finer detail of the pool: strength, scale, drift, octaves
    rings: 'array<vec4f,8>', // xz, when it began, strength
  },
  planets: {
    planet: 'vec4f', // radius, azimuth, altitude, type
    moon: 'vec4f', // the same for the moon
    orbit: 'vec4f', // turn of the planet, rings, their tilt, phase
    celestial: 'vec4f', // phase of the moon, stars, craters, mineral
  },
  lightning: {
    air: 'vec4f', // clay, vapor, vents, haze
    bolt: 'vec4f', // type, branches, width, reach
    arcs: 'vec4f', // where it strikes, links of a chain, color, number of the flash
    flash: 'vec4f', // power, age, duration, sheet glow
  },
  film: {
    film: 'vec4f', // stock, ISO, size and color of the grain
    emulsion: 'vec4f', // grain rate, contrast, halation, share of the stock
    damage: 'vec4f', // glitch, tear, split, lost blocks
    signal: 'vec4f', // scramble, seed, dither, share of a scene blending in
    game: 'vec4f', // raster lines, vertex snap, worn gold, low haze
  },
  canopy: {
    canopy: 'vec4f', // size, curl and spread of leaves, gold
    leaf: 'vec4f', // drift near the camera, updraft, clumping, spare
  },
  boiling: {
    thermal: 'vec4f', // superheat, rise speed, surface tension over density, kinematic viscosity
    vents: 'array<vec4f,48>', // xz, radius, how far its bubble has grown
  },
  exotics: {
    wild: 'vec4f', // palms, their height and lean, strata in the rock
    alien: 'vec4f', // mushrooms, their size, hue and glow
  },
  inflow: {
    inlet: 'vec4f', // width, depth, speed, bends
    channel: 'vec4f', // length, rapids, sill draft, backwater
  },
  demo: {
    demo: 'vec4f', // effect, mix, rate, scale
    globe: 'vec4f', // folds of the effect, then clouds, longitude and tilt of the earth
  },
  iris: {
    lensKit: 'vec4f', // f-stop, blades, turn of the iris, detail of the birds
    iris: 'vec4f', // roundness, stretch, tilt, focal length
    frost: 'vec4f', // icicle radius, trapped air, drip rate, sensor height in millimetres
  },
  flames: {
    combustion: 'vec4f', // radius, speed, curl, density
    plume: 'vec4f', // speed and drag of sparks, lift of smoke, glow of coal
  },
  backdrop: {
    horizon: 'vec4f', // picture, turn, rise, power
  },
  churn: {
    hydraulic: 'vec4f', // turbulence, plunge, chop, life of the foam
    resin: 'vec4f', // film in nanometres, oil shine, necking, bubbles
    drops: 'vec4f', // least and largest radius, bias, lights in the turbine hall
  },
  shade: {
    paint: 'vec4f', // ink, hatching, levels, block size
    ambient: 'vec4f', // light in the shade, floor of a shadow, size of the sun, starlight
    bounce: 'vec4f', // light from the moon and the planet, moon shafts, sun against shade
  },
  lamps: {
    lamps: 'array<vec4f,9>', // for each lamp: xyz and power, direction and cone, hue, color, radius and softness
    lampWhite: 'array<vec4f,3>', // RGB of key, fill and rim, 1 while starting
    lampAxis: 'array<vec4f,3>', // along the bar, size of its housing
  },
  night: {
    nocturne: 'vec4f', // speed and size of bats, sigil, altar
  },
  river: {
    upstream: 'vec4f', // turbulence, chop, foam, metres the river has flowed
    roots: 'array<vec4f,32>', // where trees stand
  },
  finish: {
    materials: 'vec4f', // which maps have arrived, one bit each, then feather, warp and swirl of a blend
    finishDetail: 'vec4f', // relief, microdetail, softness of shadows, spare
    masonry: 'vec4f', // course height, wear, gold, paint
    skyGrade: 'vec4f', // contrast, saturation, blur, spare
  },
  julia: {
    julia: 'vec4f', // amount, xy, zoom
  },
  skipping: {
    skipping: 'vec4f', // glow, hue in turns, cycle, bands
  },
  streamBed: {
    streamBed: 'vec4f', // grade, riffles, shear, silt
  },
  palms: {
    trunk: 'vec4f', // girth, taper, curve, bark
    crown: 'vec4f', // fronds, reach, width, droop
    frond: 'vec4f', // splits, ribs, sway, tempo
    leafColor: 'vec4f', // hue, dry leaves, light, twist
  },
  transition: {
    transition: 'vec4f', // kind, visibility, progress or prism, blur or edge light
  },
  designer: {
    fallShape: 'vec4f', // strength, width, waist, focus
    fallRibbons: 'vec4f', // ribbons, gap, twist in turns, pleats
    fallPath: 'vec4f', // bend, arch, wave, gather
    fallSite: 'vec4f', // depth of a horseshoe, then 1 at Victoria, Multnomah or Latourell
  },
  drawnTextures: {
    outline: 'vec4f', // weight, threshold, detail, ink hue
    press: 'vec4f', // ink lift, chroma, angle, hatching
    dots: 'vec4f', // cross-hatching, dots, pitch, misprint
    paper: 'vec4f', // paper, light, ink in the shade, bias
    cartridge: 'vec4f', // texture size, filter, softness, rows
    video: 'vec4f', // fog, dither, bits, wobble
    guild: 'vec4f', // facets, bands, moss, ore
    realm: 'vec4f', // light, mist, water, pixels
    beat: 'vec4f', // rate, scale, warp, light
    spectrum: 'vec4f', // hue, spread, amount, whole turns
    finish: 'vec4f', // hue, color, contrast, finish
    folio: 'vec4f', // ink, wash, hatching, spacing
    vellum: 'vec4f', // paper, gold, border, hue
  },
  timeLens: {
    focusRays: 'vec4f', // focus, depth, spread and prism of the sun's rays
    expose: 'vec4f', // contrast of the rays, share of the last picture kept, mix and threshold of trails
    trail: 'vec4f', // gain, hue, color, seconds inside the bubble
    timeLens: 'vec4f', // xy, radius, edge
    lensTrim: 'vec4f', // scale, rim, side of the refracted light, exposure on or off
  },
  tints: {
    waterGrade: 'vec4f', // RGB and amount, as in the next seven
    stoneGrade: 'vec4f',
    plantGrade: 'vec4f',
    skyTintGrade: 'vec4f',
    fireGrade: 'vec4f',
    darkGrade: 'vec4f',
    midGrade: 'vec4f',
    brightGrade: 'vec4f',
  },
  life: {
    caps: 'vec4f', // kind of mushroom, cap, stem, gills
    mycelium: 'vec4f', // flecks, wave, glow, spare
    school: 'vec4f', // fish, rays, jellyfish, speed
    diving: 'vec4f', // size, spread, depth, z of the school
    reef: 'vec4f', // hue, glow, fin beat, turn of the shoal
  },
  wakes: {
    wakeSize: 'vec4f', // size, rate, decay, bands
    wakeWave: 'vec4f', // sharpness, drift, skew, echo
    wakeFx: 'vec4f', // twist, foam, glint, scatter
  },
  quench: {
    quench: 'vec4f', // steam, its age, wetness, age of the steam off the stick
    vapor: 'vec4f', // rise, life, spread, curl
    condensate: 'vec4f', // size, drift, softness, scatter
  },
  halos: {
    halo: 'vec4f', // sundogs, halo, its radius and width
    iceLight: 'vec4f', // dispersion, parhelion, pillar, outer arc
    flare: 'vec4f', // gain, spread, size, count
    ghosts: 'vec4f', // fringe, streak, spikes, angle
    galaxy: 'vec4f', // gain, tilt, nebula, eclipse
  },
  oil: {
    slick: 'vec4f', // scale, rate, curl, breaks
    oilSkin: 'vec4f', // edge, bands, roughness, mirror
  },
  motes: {
    emberFlow: 'vec4f', // life, lift, spread, curl
    emberLight: 'vec4f', // size, trail, glow, bursts
    ashFlow: 'vec4f', // size, fall, flutter, light
    pollenFlow: 'vec4f', // size, fall, light, hue in turns
    flyFlow: 'vec4f', // size, speed, glow, blink
    moteAir: 'vec4f', // seed, turbulence, wind, time since the fire went out
    fogFlow: 'vec4f', // size, depth, speed, opacity
    fogSite: 'vec4f', // xz, radius, height
    mistFlow: 'vec4f', // rise, fan, life, twist
    mistShape: 'vec4f', // size, aspect, softness, opacity
    foil: 'vec4f', // size, fall, spin, hue in turns
    sparkle: 'vec4f', // spread, gain, reach, height
    glitter: 'vec4f', // stars, drift, z, 1 with metered mist arrivals
  },
  saver: {
    flight: 'vec4f', // scale, speed, flap and span of the toasters
    bread: 'vec4f', // glide, spread, pop, heat
    enamel: 'vec4f', // hue, chrome, seed, rate
    desktop: 'vec4f', // dimming, stars, city, rose
    saver: 'vec4f', // petals, spot, span, orbit
  },
  effects: {
    code: 'vec4f', // hue, speed, rows, trail
    terminal: 'vec4f', // density, glow, refresh, layers
    scanline: 'vec4f', // skew, arc, pulse, dream
    tunnel: 'vec4f', // lattice, depth, sides, twist
    ribbons: 'vec4f', // amount, bands, spread, width
    tank: 'vec4f', // aquarium, size, shoals, bubbles
    oscillo: 'vec4f', // hue, rainbow, spin, origin
  },
  iceBody: {
    crystal: 'vec4f', // grain, fissures, scatter, glaze
  },
  passage: {
    passage: 'vec4f', // what the kind of transition needs
  },
  scenery: {
    ranges: 'vec4f', // style, height, depth, distance
    ridge: 'vec4f', // roughness, turn, light through leaves, scatter in them
    whitewater: 'vec4f', // light and thickness of spray, foam, scatter of a bloom
    minerals: 'vec4f', // efflorescence, crystal scale, height, glint
    living: 'vec4f', // reach of a glow, shade at roots, variation of plants, scanned hemp
  },
  riverWakes: {
    riverWakes: 'array<vec4f,8>', // xz, when it began, strength
  },
  whirlpool: {
    whirl: 'vec4f', // centre, core radius, signed speed
    funnel: 'vec4f', // depression, inward pull, foam strength, arms
  },
  sand: {
    sand: 'vec4f', // grain scale, moisture, glints, wind ripple relief
  },
  mixture: {
    ingredient: 'vec4f', // RGB and number of the second liquid
    blend: 'vec4f', // ratio, marbling, width, curl
    marbling: 'vec4f', // stretch, travel, boundary, bubbles
  },
  transit: {
    cascadePhase: 'vec4f', // integrated seconds and cycles over whole blocks, signed speed, lower spread
    fallMotion: 'vec4f', // share of the delayed flow, flutter, light through syrup, its rise
    discharge: 'array<vec4f,4>', // flow along the falls, from the lip down
  },
  strands: {
    striae: 'vec4f', // scale and shear of threads, softness, rolling water
    entrain: 'vec4f', // path and pockets of air, froth, side jets
    plunging: 'vec4f', // height and spread of the plume, one plain sheet, foam veins
    impactSpan: 'vec4f', // half the width of the landing, bend at Horseshoe, Victoria and Multnomah
    impactAxis: 'vec4f', // xz along the landing, its depth, reach of the jet
  },
  skyVeils: {
    // A great moon
    lunarDisc: 'vec4f', // radius, azimuth, altitude, phase
    lunarLight: 'vec4f', // hue, power, halo, spill
    lunarFace: 'vec4f', // roll, relief, ashen light, cloud
    // Curtains of light
    veilSky: 'vec4f', // density, bearing, height, span
    veilFold: 'vec4f', // sag, billow, folds, speed
    veilLight: 'vec4f', // hue, glow, fringe, haze
    // Shards that float
    shardField: 'vec4f', // count, xyz
    shardShape: 'vec4f', // length, width, tilt, variation
    shardOrbit: 'vec4f', // radius, spread, angle, speed
    shardLight: 'vec4f', // hue, power, glow, spill
  },
  growth: {
    season: 'vec4f', // how far it has grown, wave, front, moisture
    carpet: 'vec4f', // moss: cover, scale, hue, pile
    lichens: 'vec4f', // amount, size, hue, growth on objects
    spores: 'vec4f', // mold, its hue and fuzz, fungus
    hypha: 'vec4f', // scale, glow and hue of the fungus, density of vines
    climb: 'vec4f', // drop, reach, size and wind of vines
    ivy: 'vec4f', // hue, fruit, hue of the bloom, glow
    support: 'vec4f', // vines on walls, on rock, spare, placement
  },
  branches: {
    shoots: 'array<vec4f,64>', // two pairs of growth stage and water supply per vector
  },
  lampLight: {
    beams: 'vec4f', // mist density, light reach, forward scatter, turbulence
    lensLight: 'vec4f', // local flare gain, streak width and length, glare
    coating: 'vec4f', // tint amount, hue, aperture facets, prism ring
  },
  fireBody: {
    fireBed: 'vec4f', // root of the fuel load, split, taper, edge
    fireFlow: 'vec4f', // draft, twist, eddies per metre, breakup
    fireHeat: 'vec4f', // core, cooler tip, blue base, glow
    fireLamp: 'vec4f', // flicker rate, radius, light on the bed, kelvin of the coal
    fireTrail: 'vec4f', // size and trail of sparks, cooling per second, slope of the smoke
  },
  waterfront: {
    wheelHub: 'vec4f', // pivot xyz, radius scale
    isleSkiff: 'vec4f', // centre xz, scale, heading
    isleTurn: 'vec4f', // axle yaw, jetty length, drive speed, boat lantern
    isleSignal: 'vec4f', // lamp hue, power, verdigris, spare
  },
  forge: {
    forgeGear: 'vec4f', // wheel phase, hammer tilt, age of impact, spark seed
    forgeFrame: 'vec4f', // hinge xy, furnace sine and cosine
    forgeDie: 'vec4f', // world origin and scale
    forgeBase: 'vec4f', // the same for the furnace
    forgeHeat: 'vec4f', // fire, blast, tap, gallery
    forgeFeed: 'vec4f', // race, sparks, throw, billet heat
    forgeMouth: 'vec4f', // firebox opening, scale
  },
  station: {
    stationLight: 'vec4f', // lit fraction, kelvin, variation, spill
    stationGlass: 'vec4f', // room depth, haze, reflections, bar width
    stationYard: 'vec4f', // gate lamps, kelvin, beacons, weathering
    stationSite: 'vec4f', // centre, wing offset, stack rim, bridge height
    stationHalls: 'array<vec4f,3>', // pitch, sill, crown, facade plane
    gateLamps: 'array<vec4f,3>', // mirrored x offset, height, depth, size
    roofShift: 'vec4f', // workers, interval, crossing time, shift index
  },
  city: {
    cityPlan: 'vec4f', // towers, lift, works, channel
    cityBuild: 'vec4f', // spare, pipes, signs, sluice
    cityGlow: 'vec4f', // hue and second hue of the neon, power, drift
    cityLight: 'vec4f', // windows, their power, spill, beacon
    cityAir: 'vec4f', // fog, its hue, two spare
    cityCloud: 'vec4f', // amount, height, speed, size
    cityDrain: 'vec4f', // outfalls, their width, height and flow
    cityHeat: 'vec4f', // barrels, scale, flame, power
    cityFuel: 'vec4f', // heat, smoke, sway, sparks
    citySteel: 'vec4f', // rust, weathering, grime, puddles
    barrels: 'array<vec4f,6>', // xyz, how much of the fire is left
  },
  drumFires: {
    steamJets: 'array<vec4f,16>', // for each cloud: xyz and density, then its age and three spare
  },
  effluent: {
    sludge: 'vec4f', // scum, size and travel of flakes, sludge
    fluorescence: 'vec4f', // glow, flecks, pulse, rate
  },
  hall: {
    hall: 'vec4f', // bays, width, length, height
    ceramic: 'vec4f', // tile width, grout, hue, tint
    glaze: 'vec4f', // wear, glaze, stripe, deck
    tubes: 'vec4f', // power, hue, tint, faults
    ballast: 'vec4f', // flicker, rate, mist, exit glow
  },
  tubes: {
    tubeBody: 'vec4f', // wear, bounce, throw, reflection
    tubeSpread: 'vec4f', // softness, bridge, offset, mean level
    hallAir: 'vec4f', // mean RGB, spare
    circuits: 'array<vec4f,24>', // RGB, 1 while starting
  },
  machines: {
    machinePlan: 'vec4f', // xyz and kind of their light
    machineSkin: 'vec4f', // hue, patina, oil, flutes
    machineLight: 'vec4f', // hue, glow, spill, pulse
    machineDrive: 'vec4f', // elbow of the robot, cycle
  },
  suns: {
    stars: 'array<vec4f,6>', // axis/power, color/radius, corona/local spill/distant spill/daylight
    parhelia: 'array<vec4f,3>', // RGB azimuth offsets and source elevation
    bowStars: 'array<vec4f,2>', // companion bow axes after arc pan and tilt, visible spill
  },
  printmaking: {
    mono: 'vec4f', // mix, weights of red, green and blue
    monoCurve: 'vec4f', // black, white, gamma, steps
    monoColor: 'vec4f', // hue, tint, paper hue, split
    engrave: 'vec4f', // mix, pitch, angle, ripple
    engraver: 'vec4f', // flow, black, cross lines, flecks
    cut: 'vec4f', // scratches, skips, edges, color
    plates: 'vec4f', // color bands, count, hue, arc
    offsetInk: 'vec4f', // clock, key, tone, lift
    glowInk: 'vec4f', // amount, hue, threshold, softness
    inkBreak: 'vec4f', // edge, breaks, spread, second hue
    diagram: 'vec4f', // amount, xy, size
    engraved: 'vec4f', // marks, speed, weight, phase
  },
  mask: {
    carving: 'vec4f', // bone hue and saturation, iris hue and radiance
    maskOrigin: 'vec4f', // mouth position, jaw width
    fossil: 'vec4f', // brow height, asymmetry, seam depth and brightness
    maskShape: 'vec4f', // orbital scale, drip size, jaw length, upper tooth count
    patina: 'vec4f', // engraving, age, overall scale, headdress
  },
  fangs: {
    fangTips: 'array<vec4f,4>', // world position, height of the pool or bank below
  },
  drawing: {
    cel: 'vec4f', // steps, shadow, softness, saturation
    celLine: 'vec4f', // line, width, hue, wobble
    celFilm: 'vec4f', // rate, tooth, fringe, detail
    celBack: 'vec4f', // backdrop, rim, air, hue of the shade
    celEdge: 'vec4f', // ink bleed, punch, hue of the light, print
    celResponse: 'vec4f', // digital share, shadow tint, line reflectance, rim strength
    ega: 'vec4f', // lines, aspect, mix, dither
    adventure: 'vec4f', // edges, sky, hue, punch
    brush: 'vec4f', // radius, drag, wetness, knife
    knife: 'vec4f', // snow, fog, canvas, hue
    canvas: 'vec4f', // forest, sun, stipple, pool
    workstation: 'vec4f', // facets, headlight, gloss, exponent
    wire: 'vec4f', // amount, width, hue, flat shading
    vrSky: 'vec4f', // fog, sky, its hue and bands
    modeler: 'vec4f', // levels, palette, tilt, snap
  },
  syrup: {
    syrup: 'vec4f', // mobility, pull, width, creep
    coiling: 'vec4f', // fold, coils, beads, gloss
    sugar: 'vec4f', // light, air, spray, share of syrup in the mix
  },
  whitewater: {
    // The brink and the falling sheet
    brinkLight: 'vec4f', // roll, clarity, refraction, glint
    breakup: 'vec4f', // thickness, chunks, lace, grain
    breakupFlow: 'vec4f', // roll, bells, scatter, scale
    raft: 'vec4f', // drift, curl and raft of the foam, surge at the impact
    rebound: 'vec4f', // lift and reach of the toe, grain of the spray, density of the plume
    // Foam on the pool
    bubbleFeed: 'vec4f', // feed, drainage, breaks, renewal
    bubbleCell: 'vec4f', // size, spread, growth, stretch
    bubbleRaft: 'vec4f', // lace, clusters, shear, coasting
    bubbleLight: 'vec4f', // walls, glint, scatter, shade
    bubbleBody: 'vec4f', // light from below, coolness, rise, jets
    bubbleSkin: 'vec4f', // film, joins, impact, bursts
    bubbleDetail: 'vec4f', // size sorting, small bubbles, film width, ripple slope
  },
  evergreens: {
    fir: 'vec4f', // height, width, droop, snow
    cone: 'vec4f', // sway, hue, branches, skirt
    needles: 'vec4f', // tips, variance, seed, how many
  },
  airJets: {
    fanSource: 'vec4f', // xyz, speed
    fanAxis: 'vec4f', // direction, length
    fanCone: 'vec4f', // radius, spread, then spread and expansion of the fog
    fogNozzle: 'vec4f', // xyz, speed
    fogAxis: 'vec4f', // direction, lift
    fogPulse: 'vec4f', // life, opacity, hertz, duty
    jetTint: 'vec4f', // hue in turns, color, lamp, spare
  },
  orbits: {
    orbitMap: 'vec4f', // plane, fold, conjugate, cubic
    orbitFrame: 'vec4f', // xy, zoom, turn
    orbitTrap: 'vec4f', // steps, trap, lines per width, bands
    orbitGrade: 'vec4f', // hue, light, hold, lens
  },
  checker: {
    checkBall: 'vec4f', // xyz, radius
    checkInk: 'vec4f', // hue in turns, tiles, tilt, spin
    checkArc: 'vec4f', // squash, height above the water, gloss, floor
    checkGrid: 'vec4f', // size, hue in turns, turn and scroll of the floor
    checkTone: 'vec4f', // contrast, cells along a hard floor, two spare
  },
  industrial: {
    millStock: 'vec4f', // scale, angle, joints, relief
    patinaWear: 'vec4f', // rivets, grain, wear, oxide
    millCoat: 'vec4f', // stains, gloss, hue in turns, paint
    millRelief: 'vec4f', // warning stripes, pitch, wetness, variation
  },
  webWorlds: {
    webShrine: 'vec4f', // xz, temple, orb
    webMotion: 'vec4f', // light and spin of the orb, turns of the sails, yaw of the machine
    webMill: 'vec4f', // xz, mill, towers
    webCity: 'vec4f', // floors, setback, size of the towers, z of the row
    webOrbit: 'vec4f', // ships, orbit, speed, altitude
    webStudy: 'vec4f', // size of a ship, shapes, their yz
    webInk: 'vec4f', // hue in turns, lamp, gloss, repeats
    sail: 'vec4f', // offset, cloth, billow, dye
    mill: 'vec4f', // brick, wear, patina, jetty
  },
  airMotion: {
    stormTravel: 'vec4f', // metres that rain has drifted and fallen, the wind has blown, leaves have fallen
    gasPhase: 'vec4f', // clocks of the flame, its flicker, the smoke and the stick
    sparkPhase: 'array<vec4f,2>', // clocks for eight launch speeds
  },
  idle: {
    hyper: 'vec4f', // amount, size, turns in xw and yz
    projection4: 'vec4f', // turn in wy, depth, tilt, nib
    soap: 'vec4f', // halo of the hypercube, then amount, count and size of bubbles
    lensFilm: 'vec4f', // drift, lens, sheen, thickness
    plasma: 'vec4f', // wobble of a bubble, then amount, pitch and travel of the waves
    contours: 'vec4f', // clipping, orbit, bend, steps
    crt: 'vec4f', // count, width, xz
    crtBank: 'vec4f', // yaw, columns, gap, arc
    crtStand: 'vec4f', // stand, crown, bezel, curve
    crtVideo: 'vec4f', // feed, stagger, power, tint
    crtRaster: 'vec4f', // lines, depth, deflection, roll
    crtScope: 'vec4f', // scope, pitch, ratio, signal
  },
  planetarium: {
    worldLight: 'vec4f', // power, hue, tint, night
    worldAir: 'vec4f', // limb hue, power, width, sunset
    worldCloud: 'vec4f', // cover, hue, scale, speed
    worldStorm: 'vec4f', // bands, size, longitude and latitude of the storm
    worldRings: 'vec4f', // pitch, span, hue, shade
    worldHaze: 'vec4f', // amount, hue, altitude, clouds
    worldShape: 'vec4f', // polar flattening, sun latitude, earth lights, moon clearance
  },
  nappe: {
    jetSection: 'vec4f', // width at the outlet, height of the lip, spread, feed
    jetEdge: 'vec4f', // ribs, folds, tears, glint
    jetAir: 'vec4f', // scatter, granules, drag of the air, tail
    jetSpray: 'vec4f', // veil, bulk, toe, sun
  },
  skyPort: {
    skyPort: 'vec4f', // front wall z, lift progress, two spare
  },
  waterLight: {
    scatterBody: 'vec4f', // multiple scatter, cell width, threads, transmitted edge
    bowOne: 'vec4f', // cos(radius) per band, intensity
    bowTwo: 'vec4f', // the same for the second bow
    bowTrim: 'vec4f', // angular width, moon gain, metal strands, roll
    quicksilver: 'vec4f', // extinction, roughness, reflection, contraction
    prismSource: 'vec4f', // direction to light, volumetric spray
    prismCenter: 'vec4f', // plume center and billow contrast
    prismExtent: 'vec4f', // reciprocal radii and drift
    prismAir: 'vec4f', // Alexander band, inner light, secondary width, rainfall
    prismWave: 'vec4f', // fringe amount, Airy scale, dispersion loss, fog
    prismColor: 'vec4f', // saturation, hue, polarization and filter angle
    metalFoot: 'vec4f', // terminal flare, meniscus height, collar width, wave transfer
  },
  layerClocks: {
    metalClock: 'vec4f', // flights of the beads, what is missing from the speed of the water, their seconds
    metalBlocks: 'vec4f', // whole blocks of 512 in those flights and seconds, then the time of the scene over its blocks, and its blocks
    layerShifts: 'array<vec4f,7>', // two layers in each, see layer-clocks.ts
    patterns: 'array<vec4f,8>', // how far each pattern of the sheet has come, and the size of the clumps
    poolPlaces: 'array<vec4f,4>', // how far the current has carried each pattern of the pool, two in each
    swellTurns: 'vec4f', // of the four long waves in the pool, without whole turns
    moteShifts: 'array<vec4f,4>', // see mote-clocks.ts
    paceShifts: 'array<vec4f,3>', // see pace-clocks.ts
    pulsePlaces: 'vec4f', // what whole blocks of the seconds add to the pulses of the river and to its valve
  },
  macro: {
    closeFocus: 'vec4f', // active, sharp half-depth, pupil clipping, spare
  },
  spheres: {
    sphereCast: 'vec4f', // gain, mirrored fraction, caster count, index of refraction
    sphereCenters: 'array<vec4f,4>', // center and resting radius
  },
  syrupCells: {
    syrupCells: 'vec4f', // peak air radius, size bias, microbubbles, reflections
  },
  wetPatterns: {
    wetPattern: 'vec4f', // mix, reciprocal tile width, moisture threshold, height
    wetMask: 'vec4f', // rock and masonry masks, contour blend, emission
    wetPigments: 'vec4f', // core and edge hue, reciprocal tile side, relief
  },
  grade: {
    gradeMaster: 'vec4f', // active, mix, neutral threshold, active band count
    gradeNeutral: 'vec4f', // hue, tint, brightness, invert mask
    gradeMode: 'vec4f', // inspection, zone index, palette axis, reverse palette
    gradeMap: 'vec4f', // contrast, midpoint, retain light, neutral influence
    gradeRange: 'array<vec4f,3>', // height, wetness, speed
    gradeBand: 'array<vec4f,8>', // center, inverse half-width, feather, Q
    gradeTone: 'array<vec4f,8>', // hue, saturation, vibrance, exposure
    gradeDrive: 'array<vec4f,7>', // blend, EQ, palette, enabled
    gradeZone: 'array<vec4f,7>', // material trim, same units as gradeTone
    gradeCrayon: 'array<vec4f,7>', // material crayon in linear RGB, strength
    gradeStops: 'array<vec4f,5>', // linear RGB, sorted position
  },
  printCurve: {
    printCurve: 'vec4f', // mix, middle gray, slope per stop, shadow bend
    printColor: 'vec4f', // highlight bend, black floor, bleach start and rate
  },
  inks: {
    inkScreen: 'vec4f', // amount, last index, dither, spacing in output pixels
    inkStyle: 'vec4f', // weave, three spare
    inkRanges: 'array<vec4f,3>', // first, last, integer shift, crossfade
  },
  reveal: {
    reveal: 'vec4f', // 1 transmitted light, 2 material blend, exposure, bend, diffusion
    revealOptics: 'vec4f', // absorption multiplier, color mask mix, two spare
    revealWeights: 'array<vec4f,2>', // per zone reveal after the fader
  },
  sends: {
    coverage: 'vec4f', // spatial effect bitset, mask follows a zone, two spare
    sends: 'array<vec4f,14>', // 7 sends per effect, packed 4 + 3
  },
  dye: {
    dye: 'vec4f', // opacity, vein strength, signed grade mask, matte paper
    dyeA: 'vec4f', // pigment RGB, basin
    dyeB: 'vec4f', // pigment RGB, jet length
    dyeC: 'vec4f', // pigment RGB, enabled
    dyeTravel: 'vec4f', // river metres, jet metres, pool drift, fine eddies
    dyeScale: 'vec4f', // source station, lip width, nozzle width and mixing
  },
  dividers: {
    fallNotches: 'vec4f', // uneven spacing, pattern phase, fray, thin threads
  },
  impact: {
    rockLand: 'array<vec4f,3>', // pool xz, intercepted fraction and delayed impulse
    rockTrace: 'array<vec4f,90>', // 3 upper jets x 5 lanes x 6 points
    runoff: 'array<vec4f,4>', // delayed discharge beyond the first flight
    strikes: 'array<vec4f,8>', // eighths of the falls off a placed rock: pool xz and share
  },
  hemp: {
    hemp: 'vec4f', // leaflet width (0 for Classic), flowers, sheen, fiber contrast
    hempTone: 'vec4f', // RGB leaf tint and plum in bract folds
  },
  dropShape: {
    dropShape: 'vec4f', // base ellipsoid length, taper, waist and lateral bend
    dropWave: 'vec4f', // oscillation amplitude, angular frequency, profile enabled, spare
  },
  orrery: {
    orrery: 'vec4f', // solar radius (0 for manual sky), power, daylight, pool tide
    planetSun: 'vec4f', // incident light at planet, planet behind solar disc
    moonSun: 'vec4f', // incident light at Moon, apparent host radius
  },
  sheet: {
    sheetMirror: 'vec4f', // world position of the capture and local mixing factor
    sheetFinish: 'vec4f', // reflected roughness, ripple strength, foam diffusion and gain
    lampWater: 'vec4f', // transmission amount, optical density, forward bias, moving caustics
  },
  neon: {
    neon: 'vec4f', // ridge, stone, falls, pool
    neonHue: 'vec4f', // low, peak, jet and tail, in turns
    neonInk: 'vec4f', // gain, width, glow, shade
    neonFlow: 'vec4f', // streams, traces, cross lines, spacing
    neonRange: 'vec4f', // altitude, teeth, rows, travel of the hue in turns
    neonSun: 'vec4f', // power, radius, cuts, hue in turns
    neonPalm: 'vec4f', // palms, hue in turns, ribs, width
  },
  bash: {
    bash: 'vec4f', // strip height, block scale, video bits and XOR mask
    syncFault: 'vec4f', // playback timebase and delayed scan lines, two spare
  },
  decompression: {
    jetFlight: 'vec4f', // effective crosswind, freeze onset, growth per flight and ice at impact
    airOptics: 'vec4f', // total and warm vapour fractions, fusion/evaporation heat ratio, sun halo
  },
  shimmer: {
    airLens: 'vec4f', // angle, phase speed, cell diameter, boundary in film space
  },
  pond: {
    pondLife: 'vec4f', // pads, flowers, frogs, seed
    pondBed: 'vec4f', // center xz, spread, drift speed
    pondLeaf: 'vec4f', // hue, curl, weathering, water beads
    pondFlower: 'vec4f', // petal hue, blush, opening, tessellation level
    pondFilm: 'vec4f', // algae, duckweed, hue, leaf width
    pondFrog: 'vec4f', // body length, hue, breathing, leaf arcs
    pondSites: 'array<vec4f,58>', // xz, radius, individual seed
    pondLeaps: 'array<vec4f,6>', // position, azimuth, signed height, landing pulse
  },
  palace: {
    palace: 'vec4f', // patina, lancet glow, ivory, tower height
  },
  resort: {
    resort: 'vec4f', // half width (zero when off), shallow end Z, deep depth, floor rise
    resortTile: 'vec4f', // pitch, grout, polish, concrete
    resortGlaze: 'vec4f', // ceramic RGB, iron stains
    resortTrim: 'vec4f', // accent RGB, height of waterline band
    resortLines: 'vec4f', // lane count, depth marks, coping height and width
    resortLamps: 'vec4f', // lamp radiance RGB, pairs
    resortWater: 'vec4f', // volume RGB, amount
    resortShape: 'vec4f', // corner radius, lamp pitch, bezel radius, slope length per metre
  },
  flood: {
    flood: 'vec4f', // level above tide, wet sheen strength, moss depth, enabled
    shore: 'vec4f', // low water, highest flood, shells and lichen, spare
    highWater: 'array<vec4f,18>', // exposed and sheltered pairs, from -0.24 m in 6 cm bands
  },
  dive: {
    dive: 'vec4f', // active, local water level, signed depth below surface, immersion
    diveGlass: 'vec4f', // residual film, seconds above water, entrained air, dry time
  },
  jet: {
    clearJet: 'vec4f', // clear water, its reach and ripple, spray
    valve: 'vec4f', // sputter, hertz, duty, drift
    nozzle: 'vec4f', // root of the opening, speed, aim, lift
    jetCone: 'vec4f', // cosine of its angle, aspect, squared rim, spare
  },
  relics: {
    relic: 'vec4f', // turquoise, amber, patina, burnished edges
    museum: 'vec4f', // carving strength, wet patina, raking light, ready layers
  },
  altar: {
    altarCut: 'vec4f', // engraving, line width, seal scale and pulse depth
    altarFinish: 'vec4f', // hue in turns, edge light, gold leaf and stone index
  },
  glass: {
    lensPlane: 'vec4f', // optical centre and squared distance scale in full-film coordinates
    lensCurve: 'vec4f', // inverse bend, border fit, corner falloff (EV), graduated ND (EV)
    filterGlass: 'vec4f', // linear RGB transmission and polarizer strength
    filterAxis: 'vec4f', // world-space polarizer axis or graduated plate equation
  },
  lava: {
    caldera: 'vec4f', // cooling distance, fissure width, inverse plate scale and heat pulse
    lavaFire: 'vec4f', // burning gas, flame height, sparks, ice around the falls
  },
  moonlight: {
    moonRays: 'vec4f', // inverse width, softness and reach of the shafts, light past obstacles
    moonAir: 'vec4f', // light in mist, glow, ice ring, specular reflection
    moonTone: 'vec4f', // RGB multiplier on moonlight, spare
  },
  sampling: {
    photoUV: 'vec4f', // film UV to pass UV, scale then bias
    sampling: 'vec4f', // output pixel pitch, samples, foliage pass, mirror mode (scene 0, fixed 1, screen -1, screen + forms -2)
    stability: 'vec4f', // spray, leaf edges, wet glints, contact shadows
  },
  phases: {
    ingredientC: 'vec4f', // added liquid RGB and material ID
    ingredientD: 'vec4f', // the same for the fourth
    dose: 'vec4f', // final A, B, C and D shares, or all zero on the original A/B path
  },
  realFalls: {
    realLand: 'vec4f', // landing line, suggested height in metres, shed mist, rising plume
    realMist: 'vec4f', // puffs, drop glow, two words of the feed over the last 12 s
    // The slower fall. `physics.z` shapes the falls as drawn, this times the water in them.
    fallPace: 'vec4f', // the falling water's own seconds, the splash's flights, seconds in the air, their share of drawn ones
    fallBlocks: 'vec4f', // whole blocks of 512 in the seconds, the cycles, the water's own seconds and the splash's flights
    realBody: 'vec4f', // white water, trapped air, fold shading, strand growth
    realClump: 'vec4f', // open columns, falling clumps, clump size, surges
  },
  surges: {
    surgeForm: 'vec4f', // surge size, surge pace, the water's clock in flights modulo 512, spare
    surgeBeat: 'vec4f', // the same clock in spacings of the small and the large surges, whole and rest
    surgeSent: 'array<vec4f,8>', // sent by hand: place on the lip, flights since, size (0 ends the list), seed
    // The kind of surge. One with a time of its own puts its clock in the two above.
    surgeKind: 'vec4f', // place in the list of kinds, water left between, break-up, sway
    surgeSmall: 'vec4f', // small surges: flights between them, lanes and points per metre, depth in spacings
    surgeLarge: 'vec4f', // the same for large ones
    surgeFront: 'vec4f', // roundness, size of the points and of their teeth, steady speed
    surgeTail: 'vec4f', // spacings the trail lasts, how much less at the sides, softness of a front, and how narrow drifting dust is
    surgeLife: 'vec4f', // age of the first and the last, age at which all of it fades in, from and to
    surgeNeed: 'vec4f', // least heavy water for small and large ones, spacings to look down, edge
  },
  deer: {
    waders: 'array<vec4f,9>', // the middle of their fore and of their hind legs in the pool, all 0 after the last
  },
  lakeCliff: {
    lakeCliff: 'vec4f', // stripes, width of the shallow shelf, seed of the beds, height of one
  },
  stain: {
    stain: 'vec4f', // light the water takes out per metre, RGB, and light its clay turns back
    stainForm: 'vec4f', // share of stained water, clear streaks, how far it has replaced clean water, how much the pool keeps
  },
  clouds: {
    stormSky: 'vec4f', // cloud cover, fraction of sunlight blocked, wind travel and cloud evolution in noise cells
  },
  redwoods: {
    redwoods: 'vec4f', // overhead: shade, fog per metre, sway, which grove
  },
  christmas: {
    treeLamps: 'array<vec4f,14>', // light of each tree: foot of the glow and its height, then color and how wide it is
  },
  bank: {
    bankLight: 'vec4f', // sky occlusion strength, grid spacing, half a texel, edge fade width
    geometry: 'vec4f', // projected size multiplier (zero disables refinement), close detail, reserved
  },
  weight: {
    weight: 'vec4f', // the clock of all that falls: its pace, how far it has come, and that over whole blocks of 512 and the blocks
  },
  boilAway: {
    boil: 'vec4f', // fraction, start, end and width of the fog bank
    boilFeed: 'vec4f', // what fed the fog now and about two, five and nine seconds ago
    boilRiver: 'array<vec4f,4>', // the river before any of its water boils away
  },
  lipRapids: {
    lipFlow: 'vec4f', // exposure, rock count, signed current, local foam
    lipStones: 'array<vec4f,12>', // pairs: lane, station, radii; height, crown xz, skew
  },
  capillarity: {
    capillary: 'vec4f', // length in metres, tan(wall tilt/4), wave speed and strength at fresh impacts
    capillaryTrain: 'vec4f', // strength at the falls, cycle, wave number and viscous decay rate
  },
  mushrooms: {
    shroomCrown: 'vec4f', // height, rim curl, tilt, lobes
    shroomStem: 'vec4f', // width, bend, twist, foot
    shroomDye: 'vec4f', // hue shift, saturation, color spread, stem tint
    shroomPattern: 'vec4f', // rings, stripes, repeats, accent hue
    shroomDance: 'vec4f', // sway, breath, tempo, synchrony
    shroomFlow: 'vec4f', // spiral, pattern speed, hue speed, glow wave
  },
  reflections: {
    previousWater: 'mat4x4f',
    paths: 'vec4f', // frame stamp, pixel stride, survey side, bounce limit
    transport: 'vec4f', // volumetric sunlight, falling veil, reserved
  },
} as const satisfies Table

export type Globals = typeof globals
export type BlockName = keyof Globals
/** Every field, whichever block it is in. */
export type GlobalName = { [Block in BlockName]: keyof Globals[Block] }[BlockName]

const floatsIn = (type: FieldType) =>
  type === 'mat4x4f' ? 16 : type === 'vec4f' ? 4 : 4 * Number(type.slice('array<vec4f,'.length, -1))

/** One line of the table, with the position of its first number. */
export interface GlobalField {
  readonly block: string
  readonly name: string
  readonly type: FieldType
  readonly at: number
  readonly size: number
}

/** All fields, one after the other. */
export const globalFields: readonly GlobalField[] = (() => {
  const fields: GlobalField[] = []
  let position = 0
  for (const [block, members] of Object.entries<Table[string]>(globals))
    for (const [name, type] of Object.entries(members)) {
      const size = floatsIn(type)
      fields.push({ block, name, type, at: position, size })
      position += size
    }
  return fields
})()

/** How many numbers the shaders get. */
export const globalsLength = globalFields.reduce((sum, { size }) => sum + size, 0)

/** How many fit into the buffers that hold them. */
export const globalsRoom = 8192

/** Where each field begins: `values[at.eye]` is the x of `g.eye`. */
export const at = Object.fromEntries(
  globalFields.map((field) => [field.name, field.at]),
) as Readonly<Record<GlobalName, number>>

/** The struct as the shaders see it. It goes in front of common.wgsl. */
export const globalsCode = `struct Globals {
${globalFields.map(({ name, type }) => `  ${name}: ${type},`).join('\n')}
}
`
