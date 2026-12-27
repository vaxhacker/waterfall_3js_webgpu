import { savedChoices } from '../sim/library-choices'
import { mostStars } from '../sim/star-ratings'
import { searchEntry, searchQuery } from '../sim/library-search'
import { appNotes } from './app-notes'
import { definedEntries, under } from './apps'
import { toolAppIds, toolGlyphs } from './tool-catalog'
import { instruments } from './instrument-catalog'

export const appDirectory = {
  ...instruments,
  color: { title: 'K0LORS', group: 'Image' },
  widget: { title: 'Widget', group: 'System' },
  timeline: { title: 'Tour Editor', group: 'Editors' },
  mixer: { title: 'Mixer', group: 'Sound' },
  input: { title: 'Input', group: 'Sound' },
} as const
export type AppId = keyof typeof appDirectory
// Tour Editor owns this tab's recovery draft. ON AIR owns one preview canvas.
const windowOnly = ['widget', 'lisp', 'timeline', 'onair'] as const satisfies readonly AppId[]
export type EmbeddedApp = Exclude<AppId, typeof windowOnly[number]>
export const canEmbed = (id: AppId): id is EmbeddedApp => !windowOnly.some(own => own === id)
const appIds = Object.keys(appDirectory) as AppId[]

/** Search aliases and compact line drawings belong to the launcher. Device
 * titles, ports and editor ownership always come from the instrument catalog. */
const entries = {
  ...definedEntries,
  mixer: [
    'channel mixer desk console master fader volume pan mute solo sends returns echo reverb eq strips equalizer loud quiet',
    'M5 3v18m7-18v18m7-18v18M2.5 8h5v3h-5zM9.5 14h5v3h-5zM16.5 6h5v3h-5z',
  ],
  input: [
    'input sidechain side chain microphone mic tab file audio in source detector compressor response automation reactive',
    'M2 12h4l2-6 4 12 2-6h6m-3-3 3 3-3 3M22 3v18',
  ],
  orbit: ['camera position angle zoom framing rotate', toolGlyphs.Orbit],
  pour: ['nozzle jet fountain stream hose', toolGlyphs.Pour],
  splash: ['burst toss spray wave throw', toolGlyphs.Splash],
  skip: ['stone rock spin english skim throw stones skipping pebble', toolGlyphs.Skip],
  drop: ['object ball duck stick toss release throw toys', toolGlyphs.Drop],
  loupe: ['magnifying glass magnifier pixel pin zoom', toolGlyphs.loupe],
  speed: ['simulation speed slow motion time rate faster slower', toolGlyphs.step],
  timeline: ['tour editor tours timeline slides scenes cues sequences arrange transitions slideshow presentation animation story intro text title card', 'M2 5h20M2 9h6v10H2zM11 9h11v10H11zM14 3v18'],
  encascada: [
    'encascada encyclopedia encyclopaedia reference book articles waterfalls falls lava magma volcanoes facts atlas world map timeline diagrams physics geology history learn education study niagara wiki',
    'M12 6q-4-3-9-1v14q5-2 9 1q4-3 9-1V5q-5-2-9 1zM12 6v14M6 9h3m-3 4h3m6-5v8m3-8v8',
  ],
  achievements: [
    'achievements trophies trophy medals awards badges unlock progress goals secrets lore collection rewards',
    'M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3q0 5 4 6M17 5h4q0 5-4 6M12 15v4M7 21h10M9.5 19h5',
  ],
  history: ['history undo redo steps versions branches back commands changes log timeline revert', 'M3 4v5h5M3.6 8.6a9 9 0 1 1-.5 4.6M12 7v5l4 2'],
  ditto: ['ditto notepad notes comment text editor write document preset', 'M4 2h12l4 4v16H4zM15 2v6h5M8 11h8M8 15h8M8 19h5'],
  lisp: ['waterfalllisp lisp repl command line cli console terminal prompt shell script scripting programming code clisp commands', 'M9 3C4 7 4 17 9 21M15 3c5 4 5 14 0 18M12 8v8'],
  events: ['event viewer log console errors warnings messages events debug diagnostics crash', 'M4 2h16v20H4zM8 7h.1M11 7h6M8 12h.1M11 12h6M8 17h.1M11 17h6'],
  orbita: ['orbita clock tempo metronome tuning song key pitch root swing bpm nixie time soviet', 'M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20M12 6v6l5 3'],
  widget: ['performance statistics telemetry fps gpu monitor system audio load cpu latency lag framerate stats', 'M2 4h20v16H2zM4 13h4l2-6 4 10 3-6 1 2h2'],
  color:['kolors color colors colour grading palette tints hue eq materials wax crayon crayons tone curves paint brightness contrast saturation', 'M12 2a10 10 0 1 0 9.8 12q.4-2-2-2h-5q-3 0-2-3l2-5q1-2-2.8-2ZM7 8h.2M6 13h.2M9 17h.2M15 18h.2'],
  designer: [
    'waterfall designer shape ribbons flow laminar spray lip designer edit lip rocks rapids whitewater shelf chute lip foam direction nozzle burst sputter pulse trigger width height size wider taller',
    'M2 4h15l4 4v12M3 8h12l2 2v9M3 12h7l3 2v5M2 19h8M9 4v8m5-8v4M3 4v8',
  ],
  gallium: [
    'metal mercury molten liquid chrome silver specular gloss reflection mirror roughness surface tension beads necks drops',
    'M12 2C10 6 4 10 4 15a8 7 0 0 0 16 0C20 10 14 6 12 2ZM8 15q0-2 2-4M10 19q5 2 7-2',
  ],
  caldera: [
    'magma lava molten rock eruption hot basalt heat cooling front crust plates fissures fracture volcanic fire volcano',
    'M2 21l7-13h6l7 13H2zm5 0 4-9 2 6 1-4 3 7M12 5V2M6 4l2 2m8 0 2-2',
  ],
  boulder: [
    'boulder bouncer bounce rocks rock stone boulders obstacle object place base pool collision impact strike pile',
    'M2 20l3-8 5-3 4 4 3-2 5 9zM10 9l1 6 3-2M12 1v5m4-4-1 5M8 2l1 4',
  ],
  headworks: [
    'headworks dam gate sluice spillway reservoir head weir discharge flow hydrograph level basin pool water control drainage',
    'M2 4h20M4 4v11M20 4v11M12 2v6M7 8h10v5H7zM2 17q2-2 5 0t5 0t5 0t5 0M2 21q2-2 5 0t5 0t5 0t5 0',
  ],
  flood: [
    'flood memory pool rise high water tide mark wet rock stain moss drying drawdown soak surge shore waterline',
    'M2 8h20M5 8V4M19 8V4M2 13q2.5-2 5 0t5 0t5 0t5 0M2 18q2.5-2 5 0t5 0t5 0t5 0M12 2v4M10 4l2-2 2 2',
  ],
  stacks: [
    'stacks surges surge pushes heavy falls stacked lip brink tap send waves pulses tall height crash weight pace skogafoss gullfoss yosemite bridalveil staubbach victoria niagara iguazu thruscross tongues rockets billows rolls tears smoke beads',
    'M4 3h16M4 3q1 6 3.5 6T10 3M10 3q0 11 3.5 11T17 3M7 9q0 12 3 12t3.2-7',
  ],
  ripplez: [
    'ripplez ripples rings waves swell interference pool surface wavelength spacing damping travel chop tap drop splash',
    'M12 12h.1M12 8a4 4 0 1 0 .1 0M12 3a9 9 0 1 0 .1 0',
  ],
  whitewater: [
    'whitewater rapids aeration air bubbles froth breakup threads strands crest lip impact plunge plume rebound splash waterfall',
    'M3 4h6q6 1 6 13M3 8h4q4 1 4 9M2 20q2-2 5 0t5 0 5 0 5 0M18 15q2-5 3-1M8 15Q5 10 4 15M18 9h.1M21 7h.1',
  ],
  foam: [
    'foam bubbles suds soap froth lather raft pool film drainage lace rafts shore',
    'M2 17h20M7 17a4 4 0 1 1 .1 0M15 17a5 5 0 1 1 .1 0M11 8a2.500 2.500 0 1 1 .1 0M18 5h.1M4 21h16',
  ],
  waterway: [
    'upstream river entrance source canal arch gate tunnel liminal gallery pool Riveria destination basin gorge forest watercourse',
    'M2 16q3-3 5 0t5 0 5 0 5 0M2 20q3-3 5 0t5 0 5 0 5 0M3 13V9a9 7 0 0 1 18 0v4M7 13V9a5 4 0 0 1 10 0v4',
  ],
  river: [
    'upstream river channel bend meander bank bed width depth slope rapids riffles silt sediment current discharge stream feed',
    'M9 2c-6 5 9 7 3 12-3 3-6 4-6 8M15 2c-5 5 9 8 3 13-3 3-5 4-5 7M2 8h3M20 6h2M3 16h2M20 19h2',
  ],
  icicle: [
    'icicle ice frozen waterfall freeze winter cold frost thaw melt glacier snow',
    'M2 4h20M4 4l2 9 2-9M9 4l3 17 3-17M16 4l2 7 2-7',
  ],
  spheres: [
    'spheres suspended orbs balls beads droplets floating chrome mercury lens glass ribbons mobius möbius band torus tether satellites dripping refraction pearls',
    'M10 3a7 7 0 1 0 .01 0M7 8a3 3 0 0 1 3-2M19 15a3 3 0 1 0 .01 0M20 4.5a1.5 1.5 0 1 0 .01 0',
  ],
  sensor: [
    'sensor synesthesia synaesthesia synethesia color hue chroma warmth brightness environmental scene signals modulation sidechain water pickup contacts impacts followers triggers thresholds crest spray rain lightning wind fire patterns branching pigment automation automate reactive',
    'M2 12h4l2-7 4 15 3-13 2 5h5M4 6a10 10 0 0 1 16 0M4 18a10 10 0 0 0 16 0',
  ],
  lfo: [
    'oscillator low frequency eurorack designer modular patch modulation envelope adsr waveform mappings tempo sync automation automate wobble random animate',
    'M2 12c3-13 7-13 10 0s7 13 10 0M2 3h5m10 18h5M4 16v5h5M15 3h5v5',
  ],
  spectra: [
    'signal analyzer audio spectrum visualizer visualiser sound waveform spectrogram waterfall frequency stereo phase levels',
    'M2 12v3M5 8v10M9 3v18M13 6v13M17 11v4M21 9v9',
  ],
  interface:['window theme glass appearance desktop display properties user interface opacity font lettering tooltips amiga atari st windows macintosh dark light mode skins preferences options look','M2 4h20v16H2zM2 9h20M5 6.5h1m2 0h1m-3 6h11m-11 4h11M9 11v3m4 1v3'],
  resort: [
    'swimming pools basin mosaic baths industrial',
    'M2 16q3-3 6 0t6 0t6 0M2 21q3-3 6 0t6 0t6 0M6 13V5a3 3 0 0 1 6 0m2 8V5a3 3 0 1 1 6 0M6 8h8M6 12h8',
  ],
  liquid: [
    'liquid mixer blend mixing water oil rainbow film iridescence slick prism storm petrol blue ratio marbling viscosity density fluidity refraction surface tension',
    'M12 21S2 15 2 8.7a5.3 5.3 0 0 1 10-2.5 5.3 5.3 0 0 1 10 2.5C22 15 12 21 12 21ZM3 11q3-3 9 0t9 0M8 8h.2',
  ],
  walker: [
    'syrup syrups maple honey molasses treacle pouring thermal drag transmission bubbles coils',
    'M7 2h10l-2 5H9ZM9 7q0 4-3 7m9-7q0 4 3 7M12 8v8m-3-2c-9 3 15 4 6 0M6 17c-11 6 23 6 12 0',
  ],
  chroma: [
    'dye tracer tracers flow prints pigment ink marbling stream pulse river source print paint',
    'M12 2C9 7 4 11 4 15a8 8 0 0 0 16 0c0-4-5-8-8-13ZM5 12q3-3 7 0t7 0M4 16q3-3 8 0t8 0M7 20q2-3 6-1t6 0',
  ],
  grip: [
    'grip hand griphand camera motion path travel framing entrance drift orbit crane dolly roll starting view waterline underwater dive bubbles wet lens drip muffle pan fly flyover animation',
    'M2 6h13v9H2zM15 9l6-3v9l-6-3M8 15v3l-4 4m4-4 4 4M4 3h8M1 10h4',
  ],
  altar: [
    'altar shrine ritual sigil seal star sculpture temple carving glyph standing stone gold pentagram statue satanic sabbath pagan wiccan santería santeria yemayá yemaya chacmool chac mool monolith slab 2001 candles offerings',
    'M2 20h20M4 17h16M5 17V9h14v8M3 9V5h18v4M7 5V3h10v2m-8 8 3-3 3 3-3 3Z',
  ],
  droplets: ['spray drops water shape', 'M13 2C10 7 5 12 5 15a7 7 0 0 0 14 0c0-4-4-7-6-13ZM8 15q0 3 3 4'],
  beamz: [
    'lighting beam key fill rim lamps strips fixtures studio backlit water backlighting haze fluorescent circuits mist flare dimmer color wheel temperature lights spotlight',
    'M2 6l4-4 5 5-4 4zM9 12l5 10m-2-13 10 5M11 11l9 9M15 2v4m-2-2h4M4 14v4m-2-2h4',
  ],
  suno: [
    'suno sun solar sunlight lighting lightmap light map shafts beams shadows ambient sky fill starlight ice crystals halo sundogs pillars rainbow parhelion sunrise sunset morning time of day lights',
    'M14 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M6 11v.3m4-.3v.3M6 14q2 2 4 0M8 2v2m0 16v2M1 5l1.5 1.5M1 19l1.5-1.5M15 7q4 5 0 10M18 4q7 8 0 16',
  ],
  wrlds: [
    'wrlds vrml wrl sgi irix cosmo siggraph materials finishes original marble jade cobalt obsidian copper chrome arcade arch doorway stairs delta aircraft loggia beacon virtual worlds models temple pavilion orb windmill mill sails jetty towers saucer spacecraft ufo sphere box 3d buildings houses',
    'M12 2l8 4.5v11L12 22l-8-4.5v-11zM4 6.5l8 4.5 8-4.5M12 11v11',
  ],
  moonbeamz: [
    'moonbeams moonlight moonbow lunar optics silver glint reflection moonlit mist corona night telescope rainbow lights',
    'M13 2a8 8 0 1 0 6 12A7 7 0 0 1 13 2ZM15 15l5 7M11 17l2 5M6 16l-2 6',
  ],
  orrery: [
    'planet solar sun moon tide sky orbit position elevation bearing size radius eclipse moonlight antikythera space astronomy stars time of day night dawn dusk',
    'M6 9a7 7 0 1 1 5 10M4 16C-5 20 9 8 17 6s6 2-3 7S1 20 2 17M6 5h.1',
  ],
  growroom: [
    'vegetation greenhouse foliage plants hemp fan leaf leaves grass shrubs forest garden cannabis bank trees weed',
    'M12 22v-5M12 17Q3 20 1 13q5 0 8 2Q3 10 4 5q6 4 7 9Q8 6 12 1q4 5 1 13 1-5 7-9 1 5-5 10 3-2 8-2-2 7-11 4Z',
  ],
  pelt: [
    'pelt moss mosses lichen lichens cushion fern sphagnum peat beard crust colony spores overgrowth green stone bark bryophyte placement tideline spray zone ledges walls',
    'M2.5 12a9.5 9.5 0 1 0 19 0 9.5 9.5 0 1 0-19 0M12 21.5V9M12 13q-4-.5-4.5-4.5 4 .3 4.5 4.5q.3-4.3 4.5-4.5-.4 4-4.5 4.5M12 17.5q-3-.3-3.5-3.3 3 .2 3.5 3.3 .3-3 3.5-3.3-.4 3-3.5 3.3',
  ],
  hush: [
    'deer buck stag hart doe hind fawn calf antlers velvet herd whitetail white-tailed red fallow roe animals wildlife watchfulness bank',
    'M9 12.5Q9 10 12 10t3 2.5l-1.3 7Q12 21 10.3 19.5ZM9 12.5 4.5 11Q5.5 14 9.2 14M15 12.5l4.5-1.5q-1 3-4.7 3M10.5 10Q6 8.5 6.5 3M8 7.3 9.5 4M13.5 10Q18 8.5 17.5 3M16 7.3 14.5 4',
  ],
  oldgrowth: [
    'old growth redwoods giant redwood sequoia sequoias big trees tall trees forest grove plants trunk bark log heartwood',
    'M9 22q1.5-3 1.5-9V2h3v11q0 6 1.5 9M4 22h16M10.5 6 6 8M13.5 5l4.5 2M10.5 10l-3.5 1.5M13.5 9l3.5 1.5',
  ],
  tinsel: [
    'christmas tree trees xmas noel tannenbaum weihnachten yule navidad holiday holidays fairy lights string lights baubles bauble ornaments ornament decorations garland beads ribbon star angel bow topper presents gifts toy train fir spruce snow santa advent december',
    'M12 1.5V5M12 5 6.5 11H9L4.5 17H19.5L15 11H17.5ZM12 17v5M9 22h6',
  ],
  forecast: [
    'weather storms rain hail snow blizzard drizzle crosswind gusts precipitation wetness mist lightning thunderstorm wind windy clouds winter',
    'M6 16a4 4 0 0 1 0-8 6 6 0 0 1 11.8 1A3.5 3.5 0 0 1 18 16H6ZM9 18l-1 3m5-3-1 3m5-3-1 3',
  ],
  skybox: ['sky landscape sunset galaxy panorama background horizon cloud haze backdrop digital stars milky way clouds sunrise dawn dusk night', 'M2 5h20v14H2zM2 15l6-5 5 5 4-3 5 4M16 8.5a1 1 0 1 1 0 .1'],
  hall: ['architecture rooms liminal hallway backrooms buildings indoors', 'M3 21V3h18v18M3 3l6 5h6l6-5M3 21l6-5h6l6 5M9 8v8m6-8v8'],
  saver: ['screensaver flying toasters bubbles', 'M2 4h20v13H2zM8 21h8m-4-4v4M7 10l2-2 2 2-2 2zM14 13l3-4'],
  onair: [
    'on air utility twitch stream streaming live go live broadcast obs channel viewers',
    'M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M7 6a8 8 0 0 0 0 12m10-12a8 8 0 0 1 0 12M4 3a13 13 0 0 0 0 18M20 3a13 13 0 0 1 0 18',
  ],
  textures: [
    'texture mode materials finish roughness relief comic ink anime cartoon oils sgi vrml cgi ega dos playstation ps1 n64 voxel medieval guild pulse elden ring retro film photorealistic art style painting drawing pixels',
    'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5M7 5l10 5M7 10l10-5',
  ],
  lens: [
    'camera lens bokeh iris aperture f stop autofocus auto focus follow waterfall pick macro prime optical blur zoom depth field exposure shutter',
    'M2 6h20v14H2zM7 6l2-3h6l2 3M17 13a5 5 0 1 1-10 0 5 5 0 0 1 10 0M10 13a2 2 0 0 1 2-2M19 9h.5',
  ],
  darkroom: [
    'camera film grain print photo vintage analog filters black white monochrome exposure contrast',
    'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 4l5 8m6-6-6 10m7-1H9m6 5L9 10M4 17l6-10M4 9h10',
  ],
  philter: [
    'filter filters video display format jpeg gif interlaced bbs ansi crt game boy vhs halftone dos vga pixels vintage old tv ascii 8 bit',
    'M3 4h18v16H3zM6 7v5m4-5v5m4-5v5m4-5v5M6 16h4m4 0h4',
  ],
  demo: [
    'demoscene demo effect tunnel kaleidoscope copper bars liquid glass radial folds phase speed display psychedelic trippy',
    'M2 4h20v15H2zM5 8h4l4 4-4 4H5m9 0h5M5 2v2m14-2v2',
  ],
  julia: [
    'julia fractal detail constant mandelbrot burning ship orbit trap cubic contour refraction complex plane ridges psychedelic trippy',
    'M12 2c11 1 12 16 2 17-6 1-10-8-4-10 4-2 7 4 3 5M11 22C1 21-2 9 7 5m-1 7c1-7 11-8 13-2',
  ],
  bash: ['glitch video interference distortion corruption', 'M2 5h17v4h-7l-4 5h9v5H2zM20 11h2m-2 5h2M4 9h3'],
  steel: ['pans drum mallet caribbean tropical music', 'M3 7q9 6 18 0v6q-9 9-18 0zM2 2l6 5m14-5-6 5M8 18l-2 4m10-4 2 4'],
  didgeridoo: ['drone wind mouth tube australian music', 'M19 2 8 10l-6 2 6 9 4-7 10-9zM8 10l4 4m3-8 3 3'],
  carrier: ['carrier tone frequencies divine moment meditation hypnotic music', 'M2 13c5-21 4 21 10 0s6 21 10 0M3 6h3m12 12h3'],
  chant: [
    'chant vowel voice throat vocals singing monks meditation music',
    'M8 10V7a4 4 0 0 1 8 0v3a4 4 0 0 1-8 0ZM5 10a7 7 0 0 0 14 0m-7 7v4m-4 0h8',
  ],
  choir: [
    'voices chorus vowel vocals singing singers church music',
    'M3 15V9a3 3 0 0 1 6 0v6m6 0V9a3 3 0 0 1 6 0v6M9 9V6a3 3 0 0 1 6 0v3m-4 10h2M6 18h.1m12 0h.1',
  ],
  synth: ['synthesizer bass acid step sequence keyboard sequencer techno electronic music', 'M2 5h20v14H2zM8 5v14m8-14v14M6 5v8h4V5m4 0v8h4V5'],
  bells: ['chime hammer campanology church tower music', 'M4 17h16q-3-4-3-9a5 5 0 0 0-10 0q0 5-3 9Zm6 3q2 3 4 0M12 2v1'],
  drone: ['pads ambient chord sustained meditation relaxing calm sleep music', 'M2 9q5-7 10 0t10 0M2 13q5-7 10 0t10 0M2 17q5-7 10 0t10 0'],
  wf2080: [
    'waterfall 2080 synthesizer module synth rack 1990s nineties digital drone strings pad ambient chords shoegaze music',
    'M2 6h20v12H2zM5 9h8v6H5zM16 10h3M16 14h3',
  ],
  city: [
    'midnight neon city ambient synthwave wet streets asphalt cars traffic tires spray sirens chords skyline night',
    'M2 17V9h5v8m0-9V5h5v12m0-6h5v6m0-11h4v11M3 20h7m3 0h8M9 5V2m10 4V4',
  ],
  brin: [
    'ambient generative overlapping sustained drone scales harmonic drift glass bows piano felt meditation relaxing calm sleep music',
    'M3 17a9 9 0 0 1 18 0M7 17a5 5 0 0 1 10 0M3 20h18M13 5a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
  ],
  tekher: ['idm glitch patch percussion fm tekher awtekher11 drums beat beats electronic music', 'M3 5h6v5H3zM15 14h6v5h-6zM6 10v7h9m-6-10h9v7M12 2v3M3 20h3'],
  agate: [
    'euclidean rings rhythms percussion beats drums beat sequencer music',
    'M21 12a9 9 0 1 1-9-9m5 1 2 2M7 12a5 5 0 1 0 10 0m-5-2v4m-2-2h4',
  ],
  infinity: ['infinity big bud downtempo atmospheric drum and bass dnb breakbeat loops sampler drums beat beats music', 'M12 12C7 4 2 6 2 12S7 20 12 12 22 4 22 12 17 20 12 12Z'],
  drums: ['breakbeat pattern percussion kit drums drum machine beat beats sequencer techno electronic music', 'M2 9h20v10H2zM3 9l4 10 5-10 5 10 4-10M4 3l6 4m10-4-6 4'],
  sankyoku: [
    '三曲 japanese classical trio koto shamisen shakuhachi shime daiko polyrhythm strings flute 筝 箏 三味線 尺八 traditional music',
    'M12 2 2 10q5 3 7 10h6q2-7 7-10ZM12 3v16M8 6l2 11m6-11-2 11M8 21h8',
  ],
  panford: [
    'bass drone dub reggae sub motif generator boom reverb spring tail deep ambient music',
    'M12 3a9 9 0 1 0 .1 0M5 12q2-5 4.7 0t4.7 0 4.7 0M12 3v2.5',
  ],
  rainmaker: ['rainstick beads rattle shaker music', 'M15 2 2 15l7 7L22 9zM5 12l7 7M12 5l7 7m-7-1h.1m1.9 3h.1m-5-1h.1'],
  spirit: [
    'radio static noise scanner spirit box ghost paranormal',
    'M2 8h20v12H2zM5 8l12-6M7 11a3 3 0 1 0 0 6 3 3 0 1 0 0-6m6 1h6m-6 4h3',
  ],
  apollo: [
    'apollo 11 apollo 8 genesis christmas eve 1968 anders lovell borman radio nasa flight communications archive houston moon lunar quindar mission chatter telemetry astronauts',
    'M4 6a10 10 0 0 0 14 14L4 6Zm7 7 5-5m-1-1a1 1 0 1 1 2 2 1 1 0 1 1-2-2M15 4a5 5 0 0 1 5 5m-6-8a9 9 0 0 1 9 9M8 19l-2 3h10',
  ],
  scripture: [
    'bible scripture readings spoken word voice verse psalms poetry ecclesiastes genesis amos 9 13 sweet wine librivox stereo delay echoes rhythm cadence beat bars landing word repeat stutter',
    'M12 8Q8 4 2 6V19Q7 17 12 21Q17 17 22 19V6Q16 4 12 8V21M5 10l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1M12 2v2',
  ],
  field: [
    'field recorder recording sample ambience nature quad quadraphonic quadphonic birdsong streams thunder insects ambisonic',
    'M6 9h12v12H6zM8 9 4 5l2-2 5 6m2 0 5-6 2 2-4 4M9 13h6m-5 4h.1m4 0h.1',
  ],
  grains: ['granular synthesis particles sample', 'M2 12h.5M6 8v8m4-13v18m4-14v10m4-8v6m3-3h.5'],
  birds: ['chirps macaw calls parrots', 'M3 16q5 0 8-7 2-6 7-3l4 2-4 1q0 10-11 10H3l4-3m7-4-4 3m6-8h.1'],
  crickets: ['insects field calls nocturnal japanese night', 'M4 18 8 8l8 9-5-3H5m7 0 6-6 4 3m-4-3 2-5M6 4l13 13m-8-2-2 5'],
  campfire: [
    'camp campfire scouting scout bonfire wood campsite visual fireplace embers warmth flames relight douse quench sparks smoke steam',
    'M3 21l18-5M3 16l18 5M12 2C13 7 8 7 8 11c-1-1-2-2-2-4-3 5 0 8 6 8s8-5 4-10c0 3-1 4-2 4 0-3-1-5-2-7Z',
  ],
  dryft: [
    'drift dryft ether vat particles fog mist haze ash embers cinders pollen fireflies insects gnats glitter flakes motes dust atmosphere vapor vapour plume etherite smoke dusty foggy',
    'M8 2h8M9 2v3Q4 8 4 13v8h16v-8q0-5-5-8V2M7 17q2.5-2.5 5 0t5 0M8 13h.1m4-3h.1m3 3h.1',
  ],
  fire: [
    'firesound crackle audio flame embers logs combustion',
    'M11 2q2 6-4 10l-1-4Q-2 20 12 22q12-1 7-14l-2 3q0-6-6-9Zm0 19q-3-4 2-7 3 5-1 7',
  ],
  metal: ['industrial noise steel impacts', 'M5 4h14l-4 5v6l4 5H5l4-5V9zM9 9h6m-6 6h6'],
  falls: [
    'water waterfall spray roar splash white noise relaxing calm sleep',
    'M2 5h9q6 0 6 6v6M2 9h8q3 0 3 4v3M4 13h5v3m-6 4q3-3 6-1t6 0 6 0',
  ],
} satisfies Record<AppId, [string, string]>

/** Four columns of about the same height, so the wide menu shows every app at once. */
const columns = [
  [
    ['Water', ['designer', 'waterway', 'headworks', 'flood', 'river', 'whitewater', 'stacks', 'foam', 'ripplez', 'spheres', 'icicle', ...under('Water'), 'liquid', 'gallium', 'caldera', 'walker', 'droplets', 'chroma', 'resort']],
    ['Tools', [...toolAppIds, ...under('Tools')]],
  ],
  [
    ['Scene', ['boulder', 'growroom', ...under('Scene'), 'oldgrowth', 'pelt', 'hush', 'tinsel', 'campfire', 'dryft', 'altar', 'beamz', 'wrlds', 'orrery', 'suno', 'moonbeamz', 'forecast', 'skybox', 'hall']],
    ['Image', ['color', 'lens', 'grip', 'textures', 'darkroom', 'philter', ...under('Image')]],
  ],
  [
    ['Video', ['bash', 'demo', 'julia', 'saver', ...under('Video')]],
    ['Rhythm', ['lfo', 'sensor', 'drums', 'infinity', 'agate', 'tekher', ...under('Rhythm')]],
    ['Instruments', ['synth', 'steel', 'didgeridoo', 'bells', 'rainmaker', 'sankyoku', ...under('Instruments')]],
    ['Voices & drones', ['chant', 'choir', 'drone', 'brin', 'city', 'carrier', 'wf2080', 'panford', ...under('Voices & drones')]],
  ],
  [
    ['Editors', ['timeline', ...under('Editors')]],
    ['Timekeeping', ['orbita', ...under('Timekeeping')]],
    ['Soundscape', ['falls', 'fire', 'birds', 'crickets', 'field', 'apollo', 'scripture', ...under('Soundscape')]],
    ['Sound design', ['mixer', 'input', 'spectra', 'grains', 'metal', 'spirit', ...under('Sound design')]],
    ['Educational', ['encascada', ...under('Educational')]],
    ['System', ['history', 'onair', 'widget', 'events', 'achievements', 'ditto', 'lisp', 'interface', ...under('System')]],
  ],
] satisfies [string, AppId[]][][]

/** Every app with the name and the group of the menu. */
export const appCatalog = columns.flat().flatMap(([group, ids]) => ids.map((id) => ({ id, name: appDirectory[id].title, group })))

/** Six families over the smaller groups, with the color of their icons and headings. */
export const families = {
  Water: '#7fe3c4',
  Scene: '#f7c385',
  Picture: '#f7a69a',
  Music: '#c4bdff',
  Sound: '#8fcdf9',
  Tools: '#b1f072',
} as const
export type Family = keyof typeof families

const groupFamilies: Readonly<Record<string, Family>> = {
  Water: 'Water',
  Scene: 'Scene',
  Image: 'Picture',
  Video: 'Picture',
  Rhythm: 'Music',
  Instruments: 'Music',
  'Voices & drones': 'Music',
  Soundscape: 'Sound',
  'Sound design': 'Sound',
}
// Every other group is a tool of some kind.
const appFamilies = new Map(columns.flat().flatMap(([group, ids]) =>
  ids.map((id) => [id, groupFamilies[group] ?? 'Tools'] as const)))
export const familyOf = (id: AppId): Family => appFamilies.get(id) ?? 'Tools'

export const appOrders = ['Groups', 'A–Z', 'Recent first'] as const
export type AppOrder = (typeof appOrders)[number]

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true })
// Орбита is filed under the letter it sounds like.
const filedAs = (id: AppId) => (id === 'orbita' ? 'Orbita' : appDirectory[id].title)
const byName = [...appIds].sort((a, b) => collator.compare(filedAs(a), filedAs(b)))

/** One run of names, down each of the four columns in turn. */
function inOneList(ids: readonly AppId[]) {
  const rows = Math.ceil(ids.length / columns.length)
  return columns
    .map((_, i) => [{ label: '', ids: ids.slice(i * rows, (i + 1) * rows) }])
    .filter(([list]) => list?.ids.length)
}

export const appGlyph = (id: AppId) => entries[id][1]
export function savedApps(data: string | null) {
  return savedChoices(data, new Set(appIds))
}

// Share exact #tags, word prefixes and spelling normalization with scenes.
// Include the published group names even when editor ownership differs.
const index = new Map(columns.flatMap(column => column.flatMap(([group, ids]) =>
  ids.map(id => {
    const { title, group: family } = appDirectory[id]
    const { tags, use } = appNotes[id]
    return [id, searchEntry(title, [family, group, ...tags], [id, entries[id][0], use].join(' '))] as const
  }))))

export function findApps(query = '', favorites?: ReadonlySet<AppId>, order: AppOrder = 'Groups', recent: ReadonlySet<AppId> = new Set()) {
  const { words, matches } = searchQuery(query)
  const exact = words && appIds.some(id => index.get(id)?.title === words)
  const groups = columns
    .map((column) =>
      column
        .map(([label, ids]) => ({
          label,
          ids: ids.filter((id) => {
            if (favorites && !favorites.has(id)) return false
            const item = index.get(id)
            return !!item && (!exact || item.title === words) && matches(item)
          }),
        }))
        .filter((group) => group.ids.length),
    )
    .filter((column) => column.length)
  const ids: AppId[] = groups.flatMap((column) => column.flatMap((group) => group.ids))
  if (order === 'Groups') {
    // Keep every prefix match, in place. A unique whole keyword can lead
    // the preview even if an earlier group contains a longer word.
    const whole = words && !words.includes(' ') ? ids.filter(id => index.get(id)?.terms.includes(' ' + words + ' ')) : []
    return whole.length === 1 ? { groups, ids, keyword: whole[0] } : { groups, ids }
  }
  const found = new Set(ids)
  const first = order === 'Recent first' ? recent : new Set<AppId>()
  const sorted = [...first, ...byName.filter((id) => !first.has(id))].filter((id) => found.has(id))
  return { groups: inOneList(sorted), ids: sorted }
}

/** The rated ones among the found apps, the best first. Each number of stars is a group. */
export function rankApps({ ids }: { ids: readonly AppId[] }, stars: (id: AppId) => number) {
  const groups = Array.from({ length: mostStars }, (_, i) => mostStars - i)
    .map((most) => [{ label: most === 1 ? '1 star' : `${most} stars`, ids: ids.filter((id) => stars(id) === most) }])
    .filter(([group]) => group?.ids.length)
  return { groups, ids: groups.flat().flatMap((group) => group.ids) }
}
