/**
 * Where every source file belongs, by its name alone. Used by build/move-files.mjs.
 *
 * Three questions lead to a folder: which layer, which topic, which thing.
 * The same thing has the same path in every layer: plants/poppies.
 */

/** The layers, and the folders they were before. */
export const layers = { simulation: 'src/sim', renderer: 'src/gpu', interface: 'src/ui' }

/**
 * Topics, and a folder inside for each thing with three files or more in a
 * layer. Smaller things lie in the topic itself, under '.'.
 *
 * Each line says what is inside, then which names go there. A word is the start
 * of a name: `poppy` takes poppy.wgsl and poppy-bed.ts. The longest word wins.
 * Two kinds of word go first: `sim/night` is that one file, in the layer it was
 * in, and `*-tour` is the end of a name.
 */
export const topics = {
  // In front of the camera
  water: {
    '.': [
      'The falls, the pool, the river and every liquid',
      'water-rays decompression discharge inflow pressure splash stability water-light',
    ],
    hydro: [
      'Hydro, the flow chart and the whirlpool dial',
      'hydro chart-land flow-chart flow-lines flow-name flow-painter flow-shaders flow-view flow-water funnel-section stream-arrow whirl-dial',
    ],
    mud: ['Mudd and its basin', 'mud mudd boil-button'],
    outfall: [
      'Toxic, the outfall and its instruments',
      'effluent outfall panel-meter pulse-strip sight-tube toxic tube-sample',
    ],
    boiling: ['Water boiling away and the fog it leaves', 'boil-away boil-falls boil-fog'],
    falls: [
      'The falling sheet: how it leaves the lip, bends and breaks up',
      `airborne-spray cascade cataract drains fall-shares falls nappe nozzle real side-falls
       side-rock side-springs transit-tube white-water`,
    ],
    waterway: ['WATERWAY and its channel', 'waterway'],
    tension: ['Tension and surface waves', 'tension'],
    designer: [
      'Waterfall Designer, and the shapes it makes',
      'designer lip-cut lip-placement lip-plan lip-designer',
    ],
    whitewater: [
      'WHITEWATER: how the curtain tears',
      'cobalt curtain-section page-rocker water-fader whitewater',
    ],
    surges: [
      'Stacks: pushes of water over the lip',
      `fall-clock falls-names height-scale kind lip-launcher pattern-picks pattern-tools
       push stacks surge surges`,
    ],
    river: [
      'Upstream River, and the water between its banks',
      'river.inline brook channel figure-grip lip-rapids plate-brush river upstream-river',
    ],
    headworks: ['HEADWORKS: gates and spillway above the falls', 'headworks'],
    flood: ['Flood Memory: how high the water has been', 'flood level-line shore'],
    pool: [
      'The pool: waves, landing water, reflections and lilies',
      `calm-streaks floating-surface impact-schedule landing local plunge pond pool solver
       waterline waves whirlpool`,
    ],
    ripples: [
      'RiPPLEZ: rings on the pool, seen from above',
      'ripplez.inline pool-basin pool-monitor pool-view puddle ripples ripplez',
    ],
    foam: ['Foam, and its app', 'foam'],
    droplets: ['Droplets: the size and shape of a drop', 'drips drop droplets'],
    spheres: [
      'Spheres: water that floats',
      `liquid-forms orb-stop record-sleeve sleeve-painter sleeve-shaders sphere spheres
       stop-seats suspended`,
    ],
    skipping: ['Stones that skip over the pool', 'skip skipping'],
    pour: ['The beaker that shows how a liquid pours, and the pour tool', 'pour'],
    liquids: [
      'Liquid Love, Walker House and Gallium: what flows',
      `calm-metal gallium liquid liquids material-channel material-studio oil silver syrup
       walker`,
    ],
    lava: ['Caldera: lava and the fire on it', 'caldera lava'],
    dye: ['Chroma Flow: dye in the water', 'chroma dye'],
    patterns: ['Patterns that grow on wet rock', 'pattern-meter wet-patterns wet-studies'],
    ice: ['Icicle, and frozen falls', 'glacier ice icicle'],
  },
  land: {
    '.': ['The ground the water runs over', 'land-parts relief reliefs sand stain water-stain'],
    terrain: [
      'The shape of the ground, its mesh and the worker that builds it',
      `bank bedrock cache cavern crags dripstone gpu/field foothills landscape outcrops
       place-terrain preparation prepare-worker rolling-hills scan-visibility scenery
       cliffz sea-arch terrain`,
    ],
    rocks: [
      'Boulder: rocks you place, and water around them',
      `boulder moving-boulder placed-rock placed-rocks placed-stone reflection-rocks rock
       say-line stone-chips stone-gl stone-letters stone-word`,
    ],
    'rock-slide': [
      'A smooth slope the water slides down',
      'rock-slide slide-drag slide-flow slide-levels slide-stone slide-water',
    ],
    'lake-cliff': ['The cliff at the lake', 'lake'],
  },
  plants: {
    '.': [
      'Everything that grows',
      `placed-patches blades botany creepers evergreen fallen-logs flower flowers growth needles
       part-passes plant-spots planting tree-trunks`,
    ],
    vines: ['Vines and their leaves', 'vine vines'],
    poppies: ['OPIUM: poppies on the banks', 'opium poppies poppy'],
    palms: ['FRONDZ: palms by the water', 'bent-space frondz palm palms wind-fronds'],
    'tree-roots': ['Roots over rock and into water', 'tree-root tree-roots'],
    growroom: [
      'Growroom: hemp, and the bench it stands on',
      `clay-pot flower-study glass-house grow grower-tag growroom hash-jar hemp
       potting-bench sign-letters stencil-crate sway tone-strip`,
    ],
    branches: ['Branches lying in the river', 'branch branches'],
    moss: [
      'Moss and lichen on stone',
      'arc-slider balance crust lichen moss pelt radio-keys stone-picker',
    ],
    mushrooms: ['SHROOMZ: mushrooms by the water', 'shroom shroomz'],
    bamboo: ['Bamboo', 'bamboo'],
    redwoods: [
      'Redwoods',
      'falls.inline far.inline ferns.inline foot.inline tree.inline far-trees foot-drawing old-growth redwood redwoods sheet-helper tall tree-scale trunks',
    ],
    christmas: ['The Christmas tree', 'chosen-tree christmas placed-trees tinsel train tree trees'],
  },
  buildings: {
    '.': ['Everything that was built', 'architecture built palace terraces'],
    altar: ['ALT4R: the altar and its inscription', 'altar'],
    mask: [
      'Open Wide and the stone mask over the falls',
      'mask bone-film face gaze-lamps open-wide patient-view shade-guide tint-of tooth-chart tooth-shapes',
    ],
    machines: ['Machines, and the mill they work in', 'industrial machine machines mill'],
    foundry: ['The foundry and the city around it', 'foundry skycity sluice'],
    forge: ['The water forge', 'forge ore-forge'],
    waterfront: [
      'Tide mill, jetty and boats',
      'jetty joinery lighthouse skiff storm-lamp tide-mill waterfront',
    ],
    station: ['The power station', 'roof-shift station'],
    halls: ['Liminal Spaces: endless rooms', 'hall liminal'],
    resort: ['Riveria: tiled baths', 'resort riviera'],
    ruins: ['Ruins, relics and pyramids', 'pyramids relics ruins'],
    worlds: [
      'WRLDS.WRL: objects from early 3D pages',
      'menu-tabs thumb-wheel vr-world web world wrlds',
    ],
  },
  objects: {
    '.': [
      'Animals and things in the scene, and what you can throw',
      `aquarium bodies breakfast checker chosen duck frog hard-floor launch-sample life
       macaw gpu/monitor objects page-color placing props scene-grip sites solid stone
       wizard-hat`,
    ],
    fathomz: [
      'Fathomz, the aquarium and its animals',
      'fathomz marine sea-stamp tank-glass tank-monitor',
    ],
    placement: ['Maps and masks for placing objects', ''],
    deer: ['Deer on the banks', 'chosen-deer deer herd herding hoof hush opening-view placed-deer'],
  },
  sky: {
    '.': ['The sky behind the falls, day and night', 'night rainbow sky static-sky veil'],
    orrery: [
      'Orrery: sun, moon and planets, and the clock that moves them',
      `makers-mark moved-by orrery planetarium round-parts settle sky-bodies sky-body
       sky-clock sky-edit sky-projection sky-state transport-keys`,
    ],
    moon: [
      'Moonbeamz: moonlight',
      'framed-falls lunar-disc moon moonbeamz moonfall moonlight optic-diagram trim-wheel',
    ],
    sun: ['SunO))): sunlight', 'suno suns'],
    skybox: ['SKYYB0X1000: painted skies', 'sky-monitor sky-screen skybox'],
  },
  air: {
    '.': ['Wind, and what hangs or falls through it', 'air airjet mist'],
    weather: [
      'Local Forecast: rain, snow, storms',
      'rain-contacts forecast local-forecast regional-weather snow-light weather',
    ],
    motes: [
      'DRYFT: dust, pollen and embers in the wind',
      `bank-plan brass dryft glass-tube mote motes particle picture-grip picture-ray
       regulator-art wind-vane`,
    ],
  },
  light: {
    '.': [
      'Lamps and light in the air',
      'light-grid illumination light-desk light-show neon practicals',
    ],
    beams: [
      'Beamz: lamps you place',
      'ballast beam beamz color-temperature light-edit light-placement lighting',
    ],
  },
  fire: {
    '.': ['Fire, and what happens when water meets it', 'drum-fires fire hearth steam thermal'],
    campfire: ['Campfire', 'campfire'],
  },

  // How it is seen and kept
  camera: {
    '.': [
      'Where the camera stands and what it sees',
      'camera close-focus framing image-size match-cut scene-crop scene-size steering',
    ],
    lens: ['LENS: optics and focus', 'lens optics'],
    moves: [
      'GR1PH4ND: camera moves and dives',
      'dive grip motion-layout shot shot-controls shot-scope',
    ],
    loupe: ['The magnifier', 'loupe segments tool-dials'],
    probe: ['Probe: what is under the pointer', 'eyedropper performance-pad probe'],
  },
  picture: {
    '.': [
      'What happens to the finished image',
      'coverage desktop-ink digital drawing idle printmaking traces zone zones',
    ],
    color: [
      'K0LORS: palettes and grading',
      `color hue ink-strip material-edit material-edits material-monitor paint palette
       perceptual-color print-curve`,
    ],
    textures: [
      'Textures: comic, oil, pixels and other finishes',
      'formats mode-samples texture texture-sample textures',
    ],
    film: [
      'Darkroom and PHiLTER: film and old displays',
      'darkroom film-palette philter video-filters video-test-card',
    ],
    switcher: [
      'Video effects and transitions',
      'program-fade switcher video-effects video-transition video-transport video-fields video-diagram',
    ],
    demo: [
      'SCENE.EXE and JUL1A FRACTER',
      'demo julia orbit-display orbit-programs orbit-raster orbits post scene-exe',
    ],
    bash: ['Glitch & Bash', 'bash metal-knob'],
    saver: ['Screensavers', 'saver'],
  },
  capture: {
    '.': [
      'Pictures, films and copies of what you see',
      `animated apng gif image-preview media-export png recorder replay snapshot
       video-frames`,
    ],
    photo: ['Large photos', 'photo'],
    broadcast: ['ON AIR: live to Twitch', 'broadcast on-air onair stream-picture twitch whip'],
  },
  performance: {
    '.': [
      'Keeping the frame rate',
      `geometry-detail graphics-watch scan-detail auto-fit benchmark device-budget device-limits frame-pacing pace-plot performance
       preview-pacer texture-budget timer widget-app`,
    ],
  },

  // What you hear
  sound: {
    '.': [
      'The sound engine: what starts, plays and stops',
      `audio bar-entry divine-presets ensemble note note-output oscillator-bank percussion
       output-levels pulse-clock scene-sounds sequencer session-presets sound soundscape strike
       struck-tone voice worklet-meter`,
    ],
    mixer: [
      'Mixer: strips, sends and meters',
      `open-strip arrival effect-chains effect-rack insert mix-programs mix-strip mixer rack return-status
       stereo-meter strip tap-ruler volume-panel`,
    ],
    rooms: [
      'The room the sound is in',
      'dive-audio environmental environmental-acoustics room-migration',
    ],
    spectra: ['SPECTRASCOPE', 'spectra'],
    clock: ['The clock of the drums', 'clock orbita'],
  },
  instruments: {
    '.': [
      'One folder for each thing that makes a sound',
      'instrument instruments monitor-status recording-shelf',
    ],
    aviary: ['Aviary: birds', 'aviary birds wildlife'],
    apollo: ['APOLLO: radio from the moon flights', 'apollo'],
    bells: ['Belfry', 'belfry bells forge-bell'],
    brin: ['Brïn Éo', 'brin'],
    carrier: ['Divine Moment of Truth', 'carrier harmonic-drag'],
    chant: ['Chant', 'chant'],
    choir: ['Choir', 'choir'],
    city: ['2815: the city at night', 'city'],
    didgeridoo: ['Didgeridoo', 'didgeridoo'],
    drums: ['Rivet: the drum machine', 'break drums'],
    falls: ['Falls: the roar of the water', 'bubbles falls-app falls-plate falls-studio tide'],
    field: ['Field recorder', 'field recording-trace'],
    fire: ['FireSound', 'fire-app fire-glass fire-history fire-sound fire-studio'],
    grains: ['Grains', 'grain grains live-grains'],
    infinity: ['∞: loops', 'infinity'],
    metal: ['Metal', 'metal'],
    mushikago: ['Mushikago: crickets', 'crickets mushikago'],
    'pan-ford': ['PAN•FORD', 'choice-wheel lathe-knob pan-ford panford phrase-glass setting-text'],
    rainmaker: ['Rainmaker', 'rainmaker'],
    rhythm: ['Agate: rings of beats', 'agate pulse-rings rhythm'],
    sankyoku: ['Sankyoku', 'sankyoku'],
    scripture: ['SCRIPTURE', 'scripture'],
    spirit: ['SP1R1TB0X', 'spirit'],
    'steel-pan': ['Steel pan', 'steel'],
    drone: ['Strata: drones', 'drone slow-tones strata'],
    synth: ['Tiny Acid', 'acid-patterns infinity-keys lofi-keys sleeve-keys synth'],
    tekher: ['BAD MATH', 'tekher'],
    wf33: ['WF-33 and its vector control', 'wf33 vector-field'],
    moods: ['Pure Moods and its score', 'mood puremoods'],
    'night-glass': ['Night Glass FM', 'night-glass'],
    wf2080: ['WF-2080', 'dot-display wf2080'],
  },
  effects: {
    '.': [
      'One folder for each effect on a strip',
      'analog device-power device-strip effect effects output-device',
    ],
    blkhole: ['BLKH0LE', 'blkhole hole'],
    converter: ['The converter', 'converter'],
    compressors: [
      'Compressors and limiter',
      `bass-headroom bus-glue chain-lane compressor gain-reduction glue limiter
       master-compressor`,
    ],
    echo: ['Echoes that return to the mix', 'echo multitap return'],
    equalizer: ['The equalizer', 'channel-tone eq equalizer signal-traces'],
    reverb: ['Reverb', 'reverb'],
    tape: ['Tape', 'tape'],
  },

  // What moves by itself
  modulation: {
    '.': [
      'Settings that move by themselves',
      'routing destinations drivers mapping-row modulation parameter-routes route scene-signals',
    ],
    synesthesia: [
      'Synesthesia and picture sampling',
      'picture-signals picture-reader picture-sampler',
    ],
    lfo: ['LFO Studio', 'lfo waveform-choices'],
    macros: [
      'Macros: a few knobs that move many settings',
      `control-face dressed-slider look-sample macro macros panel-looks panel-surface
       scene-looks scene-macros tape-label`,
    ],
    sidechain: ['Input: settings that follow a sound', 'input sidechain'],
    music: ['Looks that follow music', 'music sim/music-tour visualizer'],
    sensors: [
      'Sens0R: settings that follow the scene',
      'environmental-design environmental-water scene-detectors scene-sensors sensor',
    ],
  },
  tours: {
    '.': [
      'Playing and editing tours',
      'cue-rhythm follow-action sim/next-tour reels shoot still-time timeline-app tour tours',
    ],
    'built-in': [
      'The scenes of each tour that comes with the app',
      `*-tour after-hours broward chasing-daylight dub-sessions frequencies in-one-breath
       ink-tours light-study living-score macro-sessions manchester manitoba meridian
       michigan miniatures orbit-study orchard palace-scenes phase-tours prisms-of-winter
       rain-camera reverse-label single-drops sleeve-sound sleeves`,
    ],
    titles: ['The title a tour opens with', 'title title-overlay title-sample'],
    transitions: [
      'From one scene to the next',
      `flashes match match-controls morph morpheus quick-morph slides transition
       transition-fields`,
    ],
  },

  // Your work
  scenes: {
    '.': [
      'The scenes that come with the app, and finding them',
      `browser cards discovery flickering-scenes library loaded-scenes preset-notes preview
       random random-scene removed-scenes scene-changes scene-colors scene-finder scene-owners scene-search
       shipped-pictures ui/studio tags`,
    ],
    collections: [
      'The scenes themselves',
      `electronica encores gallery headliners nature sim/night places quest spectacle
       studio-materials`,
    ],
    pictures: [
      'Small pictures of scenes',
      'behind-opening live-tiles scene-glass scene-pictures scene-stills thumbnail',
    ],
    ratings: [
      'Stars for scenes and apps',
      'rating-rows ratings scene-rating scene-ratings star-rating star-ratings',
    ],
    crossfader: ['A/B: two scenes at once', 'ab-slider crossfader mix sweep'],
    sharing: [
      'Files, links and gists',
      `checks config earlier-scenes file-transfer gist go-back incoming json-files
       link-button manual-copy open-panel scene-sharing share shared-contents
       shared-document sharing`,
    ],
  },
  settings: {
    '.': [
      'Every setting: its range, its name and the control that edits it',
      `advice authored-settings catalog control-marks control-path dials fields held-value
       last-look later-settings legacy look-pill parameter paths pins preset-picker preset-strip
       program-bar recipe reveal selection-swatches setting settings time-span value-scale
       why-idle`,
    ],
    explorer: [
      'Explorer: all settings in one tree',
      `column-splitter crumb-trail explorer recipe-keys scene-folders scene-recipe
       setting-about setting-brief setting-changes setting-facts setting-feed setting-finder
       setting-folder setting-list setting-marks setting-row setting-tags setting-tree
       settings-explorer settings-folders`,
    ],
    jumps: [
      'Leading you to one control',
      `jump jump-line setting-entry setting-jump setting-locations setting-place
       setting-spotlight`,
    ],
  },
  history: {
    '.': [
      'History: undo and versions',
      'edit-history gesture-watch history session-list sheet-rows step timeline-layout',
    ],
  },

  // The page around it
  controls: {
    '.': [
      'Buttons, sliders and lists that know nothing about water',
      `action base brushwork choice clipboard concealed console control-stack desktop dialog
       drag drawer drawn-slider each-frame events face-picker fact-list focus form-field gl-build
       foundation growing-list hold-action icons ink-button keep key-rack live-panel
       live-picture menu-meters motion-pad number-field option-diagram pick-list
       picture-picker picture-choice precise-value press-drag progress range-field required-element rotary
       round-meter row search-field select size-grip slide-switch slider span-slider
       spare-moments steady-bar step-slider text-desktop tree-view visible-meter
       workstations`,
    ],
    tags: ['Tags you can add and filter by', 'tag'],
    lettering: ['Letters drawn in code', 'japanese-type lettering track-lettering'],
    hardware: ['Knobs, tape and brass drawn in code', 'hardware'],
  },
  windows: {
    '.': [
      'Windows: opening, stacking, moving and their glass',
      `appearance desktops glass-monitor instrument-display interface lift meter-regions
       pointers scene-monitor small-screen studio-glass studio-tabs studio-window tip
       title-stripes video-monitor wait-pointer warm-fonts warp-theme window windows
       workstation-theme`,
    ],
  },
  apps: {
    '.': [
      'The Apps menu, and opening an app',
      `app apps ditto instrument-catalog instrument-menu instrument-studios instrument-view
       kolors-mark studio-launch studio-loader view-switch waterfall-orb`,
    ],
    tools: ['The tools in the bar, and their faces', 'orbit-app speed tool transport-controls'],
  },
  shell: {
    '.': [
      'The toolbar, the first seconds, releases and the name on the door',
      `brand company-seal cover credits embed first-device identity launch layout maker-mark
       crash-checkpoint maker-plate mobile-start overlays present presentation release shared shell ui/stage
       style toolbar transport waterfall waterfall-spinner`,
    ],
  },
  achievements: {
    '.': [
      'Achievements: what counts, and the window that shows them',
      `achievement achievements brush clip-art desk-note divider-notebook falls-banner
       foreman ink moving-picture pixel-icon pointer-light record-list short-moves warp
       warp-title water-beaker`,
    ],
  },
  encyclopedia: {
    '.': ['Encascada: what the book says, and how to find it', ''],
    falls: ['Waterfalls of the world', ''],
    models: ['Models to try, with their formulas', ''],
    pictures: ['Drawings', ''],
    pages: [
      'The pages of the book',
      `article atlas-page book-masthead catalog-page diagrams-page encascada entry-card
       featured-fall live-scene options-panel period-scroll scale-page timeline-page`,
    ],
    parts: [
      'Charts, maps and tables that any book could use',
      `bench-model callout-layer choice-box drag-handle fact-table figure-canvas find-list
       graph-plot group-box history-buttons media-box option-set outline-list page-frame
       picture-key plate-frame play-strip scale-bars time-strip title-band tool-key
       track-bar value-list world-map`,
    ],
  },
  events: {
    '.': ['Event Viewer, and the log it shows', 'event events-app'],
  },
  lisp: {
    '.': [
      'WaterfallLISP',
      `ascii-falls ascii-picture command-log command-prompt completion falls-text lisp
       match-list scene-lisp`,
    ],
  },
  math: {
    '.': [
      'Live math: the formulas, with the numbers of the scene',
      'equations formula-line live-plot math plot-pen reading-trace',
    ],
    figures: ['The figures it draws', ''],
  },
  agents: {
    '.': ['Tools that an AI agent in the browser can use (WebMCP)', ''],
  },

  // What a layer is built on
  core: {
    '.': [
      'What every other folder in the layer uses',
      `common compute-passes gpu/desktop dynamics elements environment frames globals kit
       scene-base scene-frame layer-clocks pace-clocks sim/letters long-clock looks material-files materials once pipelines
       plain-text gpu/post reconstruction renderer gpu/scene scene-object scene-objects
       shader-source simulation stage state-part typed vertex-layouts`,
    ],
  },
}

/** Folders that move as a whole. The longest path wins. */
export const folders = {
  'src/achievements': 'src/interface/achievements',
  'src/encyclopedia': 'src/interface/encyclopedia',
  'src/webmcp': 'src/interface/agents',
  'src/sim/collections': 'src/simulation/scenes/collections',
  'src/gpu/christmas': 'src/renderer/plants/christmas',
  'src/gpu/redwoods': 'src/renderer/plants/redwoods',
  'src/ui/placement': 'src/interface/objects/placement',
  'src/ui/encascada': 'src/interface/encyclopedia/pages',
  'src/ui/encascada/models': 'src/interface/encyclopedia/models',
  'src/ui/encascada/pictures': 'src/interface/encyclopedia/pictures',
  'src/ui/reference': 'src/interface/encyclopedia/parts',
  'src/ui/hardware': 'src/interface/controls/hardware',
  'src/ui/lettering': 'src/interface/controls/lettering',
  'src/ui/math-figures': 'src/interface/math/figures',
  'src/ui/titles': 'src/interface/tours/titles',
}

const files = new Map()
const endings = []
const words = new Map()
for (const [topic, things] of Object.entries(topics))
  for (const [thing, [, names]] of Object.entries(things))
    for (const name of names.split(/\s+/).filter(Boolean)) {
      const folder = thing === '.' ? topic : `${topic}/${thing}`
      const known = name.includes('/') ? files : words
      if (name.startsWith('*')) endings.push([name.slice(1), folder])
      else if (known.has(name)) throw Error(`${name} belongs to ${known.get(name)} and ${folder}`)
      else known.set(name, folder)
    }

/** The folder for a name in one of the old layers: its topic, and its thing. */
function folderFor(layer, name) {
  const file = files.get(`${layer}/${name}`)
  if (file) return file
  const ending = endings.find(([end]) => name.endsWith(end))
  if (ending) return ending[1]
  for (let start = name; start; start = start.slice(0, Math.max(0, start.lastIndexOf('-'))))
    if (words.has(start)) return words.get(start)
}

/**
 * The new path of a file that was in one of the old folders, or undefined when
 * no rule covers it. A file that is not in an old folder keeps its path.
 */
export function place(path) {
  const whole = Object.keys(folders)
    .filter((folder) => path.startsWith(folder + '/'))
    .sort((a, b) => b.length - a.length)[0]
  if (whole) return folders[whole] + path.slice(whole.length)

  const old = /^src\/(sim|gpu|ui)\/(?:styles\/|samples\/)?([^/]+)$/.exec(path)
  if (!old) return /^src\/(sim|gpu|ui)\//.test(path) ? undefined : path
  const [, layer, file] = old
  const top = Object.keys(layers).find((name) => layers[name] === `src/${layer}`)
  if (file === 'README.md') return `src/${top}/${file}`
  const folder = folderFor(layer, file.replace(/\.\w+$/, ''))
  return folder && `src/${top}/${folder}/${file}`
}
