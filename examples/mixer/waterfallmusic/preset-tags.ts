/** The tags of every factory preset, and the words they are made of.
 *
 * A preset says how it differs from its device: what it sounds like, how it
 * feels, what it does or how its pattern moves. What the device already says
 * in device-tags.ts is not repeated, because a preset inherits it. Each has
 * two to four tags. The presets that WaterfallSim made are tagged here too,
 * so their own files stay as they are.
 *
 * A tag has to be true. It comes from the settings, the notes and the
 * rendered sound, not from the name: a "Bright seam" that measures dark is
 * dark. The words about patterns have limits, so two people tag the same way. */

/** Short words that a musician types. Add one only when no other fits. */
export const presetWords: readonly string[] = [
  // What it is. A `bass` line stays around C3 (MIDI 48) or below. `fx` makes
  // no sound by itself, or is a sound effect such as a laser.
  'bass lead pad keys bells pluck strings organ voice drone chords loop noise fx',
  'drums kick snare hats percussion',
  // Synthesis method and style of the recorded kits.
  'fm electro',
  // How it feels, next to the other presets of the same device. `clean` also
  // stands for the plain setting that leaves things as they are.
  // `short`: notes under a sixteenth, or a quick decay. `long`: notes over
  // two sixteenths, or a long tail.
  'dark bright warm soft hard clean dirty wide deep thin high short long slow fast calm wild strange',
  // What an effect does.
  'room hall echo slap dub glue punch crush shimmer freeze stutter wobble',
  // How a pattern moves. `straight` stands on sixteenths or halves of them,
  // `swing` is late or uneven against them. In a bar of sixteen steps
  // `sparse` starts up to ten times and `busy` fifteen times or more.
  'straight swing triplet sparse busy climbing falling random',
].flatMap(line => line.split(' '))

/** Presets by device key, as `Name: tags; Name, Name: tags`. Two names share
 * their tags when they hold the same settings or sound alike. A line break
 * counts as a space. The test names any preset that is missing here. */
export const presetSheet: Readonly<Record<string, string>> = {
  // Notes: melodies and patterns
  px: 'Default: clean straight',
  'generator:catchwater': `
    Default, Glow minnows: calm random sparse; Deep trawl: bass hard straight;
    Skitter shrimp: busy fast high short; Two tides: bass random`,
  'generator:oxbow': `
    Default, Walnut bend: busy straight; Twin ferries: busy high soft triplet;
    Low water: deep sparse straight; Glass rapids: busy fast high short`,
  'generator:foamreader': `
    Default, Foam patrol: busy straight; Deck drums: busy drums fast short; Siren bank: busy fast short wild;
    Squall line: busy fast wild`,
  'generator:sunbreak': `
    Default, Desert check-in: busy long; Poolside reply: busy high straight; Key return: busy fast;
    Courtyard choir: chords high sparse straight`,
  'generator:splitcurrent': `
    Default, Lime wheels: short straight; Velvet rope: bass long slow sparse;
    Disco stairs: high short straight`,
  'generator:forklight': `
    Default, Ferris lights: busy short; Brass parade: busy drums fast short;
    Midnight carousel: calm sparse straight`,
  'generator:floodgate': `
    Default, Night shift: busy drums fast soft; Neap tide: busy drums soft;
    Spillway rush: busy drums fast wild`,
  'generator:springheads': `
    Default, Cherry float: clean straight; Lime triplets: busy triplet; Malt shake: busy hats wild;
    Lucky dip: busy random`,
  'generator:onedrop': `
    Default, Cherry pop: calm sparse straight; Lime twist: bass soft swing; Berry bounce: long slow sparse;
    Peach fizz: random triplet`,
  'generator:patchcreek': `
    Default, Creek local: clean straight; Night freight: calm triplet; Trestle waltz: high straight;
    Switchyard: busy fast wild`,
  'generator:lockstep': `
    Default: busy hard short; Switchbacks: hard straight; Night train: deep short straight;
    Snowdrift: hard high random`,
  'generator:pebblegrid': `
    Default, Cherry Pop: busy snare; Mint Chip: busy fast short snare; Lemon Twist: busy fast hats triplet`,
  'generator:negspace': `
    Default, Velvet rope: bass soft straight; Last elevator: bass short soft straight;
    Rooftop swim: long soft sparse`,
  'generator:braided': `
    Default: busy straight; Hot towel: climbing deep hard; Clipper race: busy fast short;
    Moonlit pier: calm slow soft`,
  'generator:fishladder': `
    Default, Coho leap: short soft; Switchback: bass busy short swing; Sunlit ford: calm high swing`,
  'generator:millrace': `
    Default, Copper Run: busy climbing; Lanterns: calm climbing long slow; Underflow: bass short straight;
    Night Ferry: bass deep straight; Kingfisher: high lead short; Glass River: calm high lead sparse;
    Spindrift: busy pluck straight; Overfall: pluck straight`,
  'generator:rill': `
    Default, Skipping stones: calm straight; Estuary glass: calm long soft sparse;
    Undercurrent: bass short straight; Spray: busy fast high soft`,
  'generator:ricochet': `
    Default, Slate shelf: hard random; Crossing wakes: busy hard random swing;
    Pebble kick: hard kick sparse straight; Lanterns: hard high triplet`,
  'generator:fourfalls': `
    Default, Glass terraces: busy soft; Ascending mist: long soft triplet;
    Two spillways: busy fast short soft`,
  'generator:ebb': `
    Default, Rose current: busy falling fast; Glass steps: high straight; Long eclipse: busy long random`,
  'generator:mistcell': `
    Default, Cloud lattice: short straight; Pebble kit: drums short straight; Veiled ascent: sparse straight`,
  'generator:acidrain': `
    Default, Amber drops: climbing straight; Deep pocket: deep sparse straight;
    Glass stair: climbing high short straight`,
  'generator:tributary': `
    Default, Charcoal: hard sparse straight; Tidal steps: busy falling triplet; Copper reeds: climbing short`,
  'generator:meander': `
    Default, Side channels: short straight; Glass eddy: busy fast high short;
    Underpass: bass slow sparse straight`,
  'generator:pitchpool': `
    Default, Violet stones: deep straight; Low current: bass long slow sparse;
    Skimming light: high short triplet`,
  'generator:roadbook': `
    Default, Lakeshore: busy fast short; High ridge: calm soft; Foxglove glen: busy fast short wild;
    Night ferry: busy deep fast soft`,
  'generator:spinrack': `
    Default, Slipstream: bass straight; Night ferry: bass busy short soft;
    Glass beads: bass climbing soft straight`,
  'generator:luckycrate': `
    Default, Dock shift: climbing soft straight; Glass chimes: busy soft straight;
    Night freight: busy snare soft straight; Sound check: busy climbing straight`,
  'generator:hexaflow': `
    Default, Crossing lights: short straight; Six strings: busy pluck strings;
    Percussion relay: busy drums fast short; Glancing bells: calm long soft`,
  'generator:rainradar': `
    Default, Silver curtain: busy hats swing; Glass steps: clean soft straight;
    Whitewater: busy fast hats wild; Under the ledge: hats swing`,
  'generator:junglegym': `
    Default, Canopy run: hats straight; Bare branches: clean hard sparse straight;
    Bark and wire: short soft straight; Vine whip: busy hard wild`,
  'generator:notemotel': `
    Default, Pool lights: calm sparse straight; Freight elevator: deep falling hard straight;
    Daybreak: high slow sparse`,
  'chain:orbitloom': `
    Default, Sun Dial: short swing; Meridian: climbing sparse straight; Bright Relay: busy climbing swing;
    Barycentre: sparse triplet; Opal Transit: busy falling fast; Anvil Waltz: hard straight;
    Cloud Atlas: climbing long soft; Rain Dial: busy fast high short; Resonant Pair: climbing high triplet;
    Clockglass: busy short; Horizon Choir: calm long slow soft; Solar Steps: busy fast high triplet;
    Eccentric Moons: swing wild; Small Hours: busy falling long soft; Tidal Lock: long slow sparse;
    Asterism: busy fast hard short; Cinder Rings: climbing deep straight; Copper Tide: busy swing wild;
    Small Procession: calm straight; Herring Shoal: soft sparse straight; Long Exposure: soft straight`,
  'chain:orbitrain': `
    Default, Glass ferry: busy swing; Copper hail: busy fast short; High mist: high soft sparse;
    Low lanterns: bass hard straight`,
  'chain:springbox': `
    Default: calm soft straight; Loose springs: busy short; Still room: calm long slow sparse;
    Pinhole: busy fast high short`,
  'chain:contourbay': `
    Default: climbing straight; Lift: busy climbing straight; Shelf: deep falling;
    Evening arc: high straight; Sea glass: busy fast high short`,
  'chain:pillarchord': `
    Default, Sandstone: climbing long; Wide steps: deep falling hard; Carved glass: climbing high long;
    Still arch: long slow soft sparse`,
  'chain:millwheel': `
    Default, Estuary: hats soft straight; Seven paddles: busy fast short; Chiming gears: bells soft straight;
    Slow axle: slow sparse straight`,
  'chain:jetsteps': `
    Default: kick short; Hot rivets: hard kick sparse straight; Side thrust: busy fast hats soft;
    Twin exhaust: fast short snare`,

  // Notes: what changes a performance
  'chain:pitch': `
    Default: clean straight; Octave down: bass deep; Fifth up: clean high; Octave up: bright high`,
  'chain:range': 'Default: clean straight; Low split: bass deep; High split: high lead',
  'chain:velocity': 'Default: clean straight; Softer: calm soft; Firmer: hard punch',
  'chain:length': 'Default: clean straight; Staccato: pluck short; Legato: long soft',
  'chain:timing': 'Default: clean straight; Ahead: fast straight; Behind: slow straight',
  'chain:stitchpool': `
    Default, Shallow ford: busy soft; Needlework: busy fast short; Long cast: calm long;
    Skipping light: sparse triplet`,
  'chain:driftwood': `
    Default, Longshore: long soft; Shingle: climbing fast short; Caught wind: lead short;
    Overpass: slow strange`,
  'chain:baylight': `
    Default, Beacon: fast wobble; Signal flags: fast hard stutter; Fog banks: random slow soft;
    Sea stairs: busy fast short`,
  'chain:irisdrop': `
    Default, Petal turn: fast short soft; Back touch: echo soft; Dewfall: falling soft;
    Split stem: busy fast short`,
  'chain:plumbline': `
    Default, Light touch: soft straight; Loose ends: long triplet; Pin square: hard straight;
    Third rail: hard triplet`,
  'chain:rucksack': `
    Default, Pocket shift: straight strange; Inside out: strange wild; Draw lots: calm strange;
    Empty seats: strange swing`,
  'chain:tidegate': `
    Default, Full tide: long pad; Skipping stones: pluck short; Soft overlap: long soft;
    Breath marks: calm soft`,
  'chain:fingerpier': `
    Default, Amber pick: climbing pluck; Upstream: falling pluck; Double sweep: pluck slow;
    Fingertip: fast soft`,
  'chain:sandclock': `
    Default, Dune crest: swing wobble; Drawn out: slow swing; Accelerando: fast wild;
    Sand steps: strange swing`,
  'chain:airbrush': `
    Default, Wild lilac: hard punch; Ink wash: slow soft; Side light: hard wobble; Paper grain: soft warm`,
  'chain:skyladder': `
    Default, Daybreak: climbing straight; Crosswind: busy climbing fast short; Static stars: long random;
    Searchlight: short triplet`,
  'chain:conduit': `
    Default, Soft aperture: soft warm; Aftertouch bloom: long slow soft; Side pressure: dark soft;
    Short pedal: clean short`,
  'chain:reedgate': `
    Default, Short reed: pluck short; Breath behind: soft strange; Marsh light: long soft strange;
    Held breeze: calm long; Last leaf: long strange`,
  'chain:cliffshift': `
    Default, Sandstone: bright high; Low bridge: bass deep; Chalk steps: high warm; High pass: high thin`,
  'chain:dicefall': `
    Default, Meadow hops: high wild; Two ledges: deep falling; Tidal bowl: strange wild;
    Rare drop: deep sparse`,
  'chain:basinmap': `
    Default, Open water: clean straight; Reed beds: dark deep; Salt flats: high strange;
    Hollow keys: dark sparse strange`,
  'chain:hammerfelt': `
    Default, Rosewood: soft warm; Practice felt: calm soft; Polished steel: bright hard;
    Accent sieve: hard sparse; Level touch, Open action: clean straight`,
  'chain:windsock': `
    Default, Rising gust: bright hard; Steady air: climbing straight; Crosswind: random wild;
    Thermal: soft warm`,
  'chain:ribbonbend': `
    Default, Silk: clean soft; Elastic: hard wild; Touch glass: calm soft; Reverse bow: strange wild`,
  'chain:foamcurve': `
    Default, Foam line: bright punch; Surface tension: soft warm; Wavelets: fast wobble; Undercut: dark echo;
    Drift: random slow wobble; Mirror pool: echo strange`,
  'chain:stairwell': `
    Default, Gallery: busy climbing fast; Marble turn: falling long triplet;
    Broken elevator: busy fast random short; Balcony: high short straight`,
  'chain:cleave': `
    Default, Double cut: busy fast stutter; Hollow teeth: short stutter; Bent copper: fast stutter wild;
    Thread rain: busy fast short stutter`,
  'chain:canyonchoir': `
    Default, Sandstone: soft warm; Low arch: deep slow; Rain steps: climbing soft; Twin shadow: echo soft`,
  'chain:rockecho': `
    Default, Strata: falling slow; Pumice: climbing high short; Overhang: deep falling long;
    Limestone: fast short straight; Long valley: long straight`,
  'chain:tideglass': `
    Default, Glint: bright short; Low tide: slow soft; Harbor bells: echo short;
    Beacon: fast straight stutter`,
  'chain:lightlog': `
    Default, Key lights: clean keys; Event history: clean long; Finger detail: keys soft;
    Controller watch: clean fx`,

  // Drums
  'chain:pulseforge': `
    Default, Amber Circuit: straight warm; Init 1 · Backbone: clean kick sparse straight;
    Init 2 · Split: clean snare straight; Brass Foundry: busy fast hard; Coal Train: busy fast hard short;
    Split Rail: hats short straight; Porcelain: bells clean straight; Paired Pendulums: bells busy fast soft;
    Tin Roof: straight warm; Copper Drizzle: random straight; Valve Choir: bells long warm;
    Coke Oven: bright busy hard wild; Slag Hammer: deep hard punch; West Sluice: random straight;
    Punched Tape: busy fast short; Reverse Cascade: straight strange; Tungsten: busy fast hard triplet;
    Last Light: calm long`,
  'chain:etchbox': `
    Default, Aluminium Run: busy hard straight; Seven Bells: dark long straight; Corrosion: dirty hard wild;
    Slow Distillate: long slow sparse`,
  'chain:rushcut': `
    Default, Blue sluice: busy fast short; Plain circuit: clean hats straight;
    Slip relay: busy fast stutter wild; Turbine teeth: bright busy fast wild; After rain: dark echo;
    Triplet shear: bright busy fast triplet`,
  'chain:ionbath': `
    Default: straight warm; Violet rain: slow soft warm; Nickel foil: bright short sparse thin;
    Low voltage: dark deep soft sparse; Frozen current: bright freeze slow sparse;
    Arc fountain: strange triplet`,
  'chain:cellarium': `
    Default, Ice current: busy straight; Tin switches: bright busy fast; Drift chamber: calm sparse;
    Basalt springs: straight warm; Geyser field: busy dark`,
  'chain:strataforge': `
    Default: dark soft; Tin lightning: bright thin; Slate weight: dark deep sparse;
    Slow spill: slow sparse wide; Drifting wires: dark long`,
  'chain:cracklebank': `
    Default, Deep bore: deep loop; Bright seam: dark loop; Static raft: calm loop;
    Double fault: hard loop stutter; Hot iron: hard loop warm; Frost line: loop punch;
    Molten wire: bright loop wild; Arc flash: hard loop punch`,
  'chain:sluicebeat': `
    Default, Copper lock: deep straight; Chain ferry: deep hats straight;
    Salt glass: bright hats soft straight; Deep reach: deep slow sparse`,
  'chain:rivetroll': `
    Default, Copper Run: busy dark fast; Bell Foundry: bells long swing; Side Street: bright busy fast noise;
    Twin Punch: busy deep fast punch`,
  'chain:stonejar': `
    Default, River shelf: deep straight; Kiln dust: busy dark short; Cistern: long slow sparse;
    Raked metal: bright swing; Taut skin: deep short straight`,
  'chain:chalkline': `
    Default, Mineral dust: straight warm; Folded paper: bright stutter thin wide;
    Carbon impression: dark deep slow; Eight blocks: clean keys short`,
  'chain:talus': `
    Default, Scree: deep short; Deep quarry: dark deep echo long; Pumice: bright soft;
    Hollow shale: deep strange wide; Pad 1 and stone: long warm`,
  'chain:inkreef': `
    Default, Lagoon: dark punch; Limestone: busy dark deep; Cuttlefish: bright short wide;
    Pad exchange: long pad warm`,
  'chain:crossferry': `
    Default, Dry dock: straight warm; Tugboat: punch short; Harbour lights: bells busy wild;
    Two decks: pad strange`,
  'chain:rainweir': `
    Default, Cistern: deep straight; Broken banks: busy fast kick short; Glass reeds: high sparse straight;
    Sluice: fast kick short triplet; Copper mist: dark soft straight`,
  'chain:mossgrid': `
    Default, Woodland: soft straight warm; Frost petals: calm soft sparse; Spore rain: busy fast short;
    Stone arch: busy deep soft straight`,
  'chain:legowelt': `
    Default, Ruby Dub: dub echo warm; Miami Laser: bright electro hard; FM Arcade: crush fm;
    DX Basement: deep fm punch; DX Bazaar: fm percussion; FM Parlor: clean fm soft;
    FM Toybox: bass bells fm long; Acid Shed: deep electro strange; Night Shift: electro percussion short;
    Laser Mill: bright electro fx; DX Furnace: dirty fm hard; Wizard Loft: bright short;
    Wolf Room: dark deep long; Noise Annex: fx noise strange`,
  'constellation:slatequarry': `
    Default: hard straight; Open cut: deep room; Ore lift: busy dirty hard; Night shift: hall long`,
  'constellation:stackshack': `
    Default, Short order: clean punch short; Tin roof: bright short thin; Night ferry: long slow strange;
    Double scoop: deep warm`,
  'constellation:rainradarbox': `
    Default, Silver curtain: busy hats swing; Glass steps: clean straight; Whitewater: busy fast hats wild;
    Under the ledge: hats swing`,
  'constellation:junglegymbox': `
    Default, Canopy run: hats straight; Bare branches: clean hard sparse straight;
    Bark and wire: short soft straight; Vine whip: busy hard wild`,
  'studio:drums': `
    Default, Factory kit: clean straight; Air brake: busy warm; Cut paper: busy hard short;
    In half: long slow sparse; Small hours: slow soft sparse; Counterweight: busy hard short;
    Undertow: deep long slow`,
  'studio:infinity': 'Default: loop straight',
  'studio:agate': `
    Default: drums straight; Four floor: drums kick straight; Dust trail: drums swing triplet;
    Lunar dub: deep dub slow sparse; Wire garden: drums strange wide; Broken orbit: busy drums short;
    Star map: slow sparse wide; Tidal step: drums swing; Signal box: short thin wide`,
  'studio:tekher': `
    Default, Split axle: busy drums short; Iron teeth: busy hard wild; Glass shaft: long soft sparse;
    Fault line: dirty hard short; Undertow: deep long soft`,

  // Synths
  'chain:spectraveil': `
    Default, Pale current: warm wide; Cathedral glass: hall long slow wide;
    Short circuit: random short thin wide; Copper frets: bright pluck wide; Ice core bass: bass warm wide;
    Night semaphore: echo random sparse wide; Pollen: calm slow soft wide; Violet squall: fast wide wild`,
  'chain:phasewell': `
    Default, Deep current: dark slow wide; Porcelain tide: calm warm; Obsidian rotor: dark deep wild; Ice on wire: calm clean deep;
    Shorted relay: dirty wide wild; Silt cathedral: dark deep slow wide; Ribbon fracture: deep strange wild;
    Hollow stone: calm warm wide; Copper mesh: dark deep wide`,
  'chain:abyssal': `
    Default, Blue Descent: slow warm; Brine Pool: bass dark deep slow; Lantern Shoal: calm pluck warm;
    Siren Ice: dark voice wide; Bent Hull: dark deep strange; False Echo: echo strange voice;
    Cable Static: bright strange; Silt Bloom: dark strange wide; Hatch Pulse: bass deep straight;
    Porcelain Teeth: bright pluck; Fault Relay: bass dark straight; Surface Code: bright echo pad;
    Drowned Organ: organ slow wide; Copper Stair: dark deep slow; Hand on the Reel: dark deep strange;
    Well Shaft: dark slow wide`,
  wf33: `
    Default, Vapor: long slow soft voice; Chimes: bells bright pluck; Engine: bass hard straight;
    Brine: calm dark slow strange`,
  'constellation:foreverfalls': `
    Default: calm climbing slow; Up the Spout: climbing fast; Down the Drain: deep falling;
    High Water: climbing fast hard; Still Water: calm clean long; Low Tide: falling slow;
    River mist: climbing slow strange`,
  'constellation:glasslake': `
    Default: clean drone warm; Reed bed: deep drone warm; Buoy bells: bells clean;
    Ice halo: drone slow strange`,
  'constellation:eightings': `
    Default, Poolside organ: clean short warm; Glass lanterns: bells bright long;
    Mirage choir: long slow soft wide`,
  'constellation:foldwater': `
    Default, Berry twist: pluck warm; Sea glass: long slow strange; Pepper snaps: dirty hard short wild;
    Spun sugar: clean long soft`,
  'constellation:beaconrock': `
    Default, Distress call: short straight; Prime tide: straight strange; Harbor reply: busy random;
    Storm front: random short wild`,
  'constellation:facets': `
    Default, Mint condition: dark warm; Porcelain ping: bells bright high; Velvet brass: slow warm;
    Gilt pipes: bright organ`,
  'constellation:windover': `
    Default: soft warm; Skywriter: clean soft; Steam whistle: bright fast wild; Fog bank: slow soft`,
  'constellation:ripplewell': `
    Default, Amber pools: calm warm; Wire lattice: bright fast short; Violet shelf: long slow soft`,
  'constellation:watershed': `
    Default, Glass shoal: pluck warm; Floodplain: dark long pad slow; Copper spray: bright dirty fast hard`,
  'constellation:fogparlor': `
    Default, Milk glass: calm room soft; Railway arch: dark hall slow; Mica rain: bright hall;
    Low cloud: calm dark deep`,
  'constellation:darwin': `
    Default, Coral nursery: high soft strings; Kelp forest: dark long soft; Silver spray: bright noise short;
    Glass minnows: bells long strange`,
  'studio:synth': `
    Default: chords dub; Acid · Frog hop: busy hard; Acid · Jellyfish: busy long;
    Acid · Pepper pip: bright busy hard short; Acid · Starfruit: bright busy; Orchard dub: dub sparse warm;
    Rubber step: punch straight; Contrary motion: bright dirty; Stutter acid: bright hard stutter;
    Tape chords: chords long slow soft; Firefly keys: bright keys long;
    Quay steps, Negative space: chords dark sparse; Glass splice: bright short;
    Opal resolution, Distant dial: chords slow soft; Milkweed: bright long slow; Pocket sun: chords warm;
    Bent aerial: chords long strange; Two panes: chords clean slow; Hollow keys: chords dark slow soft;
    Plastic ocean: bright busy lead; Soft reset: chords soft warm; Last acetate: chords dark;
    Half a mile: dark deep; Slate dub: dark dub sparse; Salt keys: deep keys slow soft;
    Lateral drift: deep warm; Glass fins: chords deep soft; Return tide: dark deep slow soft`,
  'studio:drone': `
    Default, Blue hour: calm pad warm; Eclipse: clean pad; Ice floes: calm clean pad;
    Sun dogs: pad warm wide; Solar wind: pad wide; Long night: pad strange wobble`,
  'studio:brin': `
    Default, Blue threads: bells calm keys slow; A Slower Signal: dark slow strings;
    Perihelion: bells bright slow wide; Low tide: dark slow soft strings; Orchard: bright calm keys;
    In the reeds: slow strings wide`,
  'studio:carrier': `
    Default, Pure carrier: calm clean; Slow ascent: high slow; Prism pair: high wobble;
    Low mirror: calm deep; Prism tide: calm high wobble; Folded halo: deep slow;
    Clear return: calm clean soft`,
  'studio:wf2080': 'Default, Strings: pad slow wide; Drone: dark deep wide; Both: deep pad wide',
  'studio:panford': `
    Default, Slow ford: deep dub echo slow; Long wait, Step down: deep echo slow sparse;
    Standing water: calm deep long; Far bank: echo long sparse`,
  'studio:metal': `
    Default, Cold steel: slow strange; Lathe: fast thin; Sheet brass: dirty slow;
    Saw teeth: bright hard wild; Wire whistle: high slow thin; Steady hiss: calm long`,

  // Loops and samples
  'chain:breakdeck': `
    Default, Copper rush: fast punch; Night courier: dark echo slow; Trip wire: fast stutter triplet;
    Foam reversal: echo strange wide; Shoulder Pads: dark straight; Jack Swing: busy swing;
    Robot Picnic: bright busy electro; Cold Chrome: deep electro straight; Parachute Pants: dark punch;
    Warehouse Key: busy straight; Island Ferry: busy triplet; Power Cable: deep hard; Slow Elevator: high soft;
    Funky Drawer: bright punch; Funky Rabbit: bright busy; Neon Perm: bright busy soft; Nasty Weather: deep hard;
    Wet Pavement: hard straight; Corner Boom: hard punch; Soca Bus: busy hard straight`,
  'chain:shardpad': `
    Default, Chip Quarry: bright soft; Nickel Grid: busy fast short; Glass Wires: bright short;
    Long Spill: dark deep long slow; Splice Sparks: busy fast short stutter; Briar Choir: dark straight;
    Four Stamps: bright busy fast stutter`,
  'chain:driftbank': `
    Default, Glass inlet: calm soft; Reed current: dark long slow warm; Kiln fragments: dark random short;
    Cobalt filament: dark deep strange; Suspended rain: calm slow soft wide`,
  'chain:octaslice': `
    Default, Copper steps · 01: drums straight; Air pockets · 05: bright drums; Jet stream · 10: drums warm;
    Hollow bridge · 14: bright drums punch; Signal crossing · 19: bright drums hats;
    After the rush · 23: drums punch warm; Violet hours · 28: bright hats thin;
    Last spill · 32: drums noise warm`,
  'chain:vitreous': `
    Default, 001  Umber Pier: drums warm; 015  Tidal Dunes: drums warm; 029  Frost Harbour: bright drums;
    043  Satin Ledge: dark drums punch; 058  Amber Mirror: bright drums hard;
    072  Blue Garden: dark drums punch; 086  Bright Canopy: bright drums; 100  Silver Reef: drums hard punch`,
  'chain:cirrusbay': `
    Default, Sea lace: soft warm; Copper hail: short stutter thin; Night mooring: dark deep slow;
    Eight inlets: hard keys short; Orchid ascent: slow soft strings wide; Glacier dust: echo wide;
    Overcast: dark deep slow wide`,
  'chain:soundings': `
    Default, Survey: straight warm; Night buoy: long strange; Parallel tide: slow warm;
    Breakwater: bright fast hard`,
  'chain:onewave': `
    Default, Round horizon: clean soft warm; Tine drop: bells bright pluck; Reed current: warm wobble`,
  sampler: 'Default: clean straight',
  'constellation:glaciermill': `
    Default, Peppermint: calm warm; Blue slush: dark deep wide; Lemon pearls: bright busy high;
    Fizzy cherry: busy random wild`,
  'constellation:confluence': `
    Default, Amber channel: straight warm; Spray field: busy fast random wide; Backwater: slow sparse strange`,
  'constellation:undertide': `
    Default, Shallow bells: echo random; Salt crystals: echo fast high short;
    Sunken hull: dark deep echo slow`,
  'constellation:cinderpool': `
    Default, Amber felt: random room warm; Backspin: random strange wide; Velvet rail: dark hall long slow;
    Bank shots: busy echo fast high`,
  'constellation:trailglass': `
    Default, Fern grotto: calm hall; Foxfire: bells hall; Moraine: bells dark long slow;
    Star chart: busy hall strange`,
  'constellation:gritmill': `
    Default, Golden flour: calm warm; Soda crackers: high pluck short; Soft sift: dark deep pad soft;
    Salt shaker: bright high random wide`,
  'constellation:sluicebox': `
    Default, Coin counter: short straight; Token booth: loop soft; Tidal ledger: deep echo slow; Dividend: dirty fast strange;
    Long division: deep echo long slow`,
  'constellation:looptavern': `
    Default, Amber hour: dirty warm; Velvet stairs: bells dirty slow; Last ferry: slow strange wobble;
    Counter service: clean fast high; House band opener: drums warm; House band closer: dirty drums slow wobble;
    Border radio: dirty warm; Rental tape: dirty slow wobble; Regatta morning: calm clean`,
  'constellation:notemotelbox': `
    Default, Pool lights: calm sparse straight; Freight elevator: deep falling hard straight;
    Daybreak: high slow sparse`,
  'constellation:chopmarina': `
    Default, Dockside shuffle: busy straight; Three against five: bells strange;
    Mooring bells: deep long slow; Spray off the bow: fast random short wild;
    Harbor break: drums straight; Two crews one crane: busy drums punch;
    Cargo in the wrong hold: drums random stutter; Arcade on the pier: bright straight;
    Radio from the next boat: busy stutter`,
  'studio:grains': `
    Default: calm dark; Silt choir: deep long pad wide; Switchback: high short strange wild;
    Flood bells: bells pluck; Frost tape: freeze slow strange`,

  // Played instruments
  'chain:brackish': `
    Default, Salt reed: lead warm; Tidal flats: long noise slow; Glass skiff: bright clean thin;
    Inlet: dark deep long warm`,
  'chain:overtonemill': `
    Default, Cedar Light: soft warm; Felt Bass: bass short soft; Chapel Air: bright pad soft;
    Porcelain Tip: clean short; Pocket Reed: short warm; Copper Step: pluck punch short;
    Vesper Cut: bright hard wobble; Amber Mouth: voice warm; Bowed Wire: slow strings warm;
    Open Vault: long pad slow; Morning Bell: bells bright; Shuttle: fast strange wobble;
    Rotor Bass: bass fast wobble; Deep Prism: bass long wobble; Ice Curtain: bright pad slow strange`,
  'chain:glassfin': `
    Default, Shell light: warm wide; Woven cane: lead warm wide; Tin rain: echo pluck short wide;
    Blue depth: hall long pad slow`,
  'constellation:floodbell': `
    Default, Lock keeper: clean long; Cut crystal: bright high short; Fog choir: long pad slow soft;
    Old foundry: dark deep long slow`,
  'constellation:tinharp': `
    Default, Honey wire: bright room; Porcelain: calm hall slow; Wire brush: clean fast short;
    Night ferry: dark random slow wide`,
  'studio:steel': `
    Default, Sea breeze: bells warm; Soft rain: bells long soft sparse; Double time: bright busy fast short;
    Low tide: long slow sparse; By hand: bells clean`,
  'studio:didgeridoo': `
    Default, Open air: deep warm; Long tube: calm dark deep; Cheek swell: warm wobble; Undertone: deep voice;
    High tongue: bright hard; Split current: busy hard wild`,
  'studio:bells': `
    Default: calm clean; Rest: calm sparse; Distant glass: calm soft thin; Wide peal: bright wide;
    Glass & iron: hard wide; Foundry duet: hard punch`,
  'studio:rainmaker': `
    Default, Fern canopy: calm slow soft; River stones: sparse warm; Monsoon: busy fast wide wild;
    Tree mist: calm slow soft; Glass seeds: bright sparse wide; Hand pour: soft warm`,
  'studio:sankyoku': `
    Default, Moon on water: calm pluck strings; Plum at dusk: calm slow strings; Silk fan: soft strings;
    Herons: busy strings wide; By hand: clean soft strings; Winter reed: calm lead slow soft;
    Bridge of rain: busy pluck strings; Paper lanterns: hard short strings;
    Still pond: calm sparse straight strings; Falling leaves: busy strings wild;
    Crossing tides: drums straight strings; River festival: busy drums fast hard;
    Passing clouds: busy drums wide`,
  'constellation:mouthriver': `
    Default, Velvet lips: soft straight; Tap shoes: bright fast hard short; Undertow: dark slow strange;
    Long breath: calm long slow soft`,
  'studio:chant': `
    Default: calm warm; Gregorian line: calm long; Thai response: wide wobble; Open fifth: bright chords;
    Glass throat: bright strange; Round dance: fast short; Deep answer: deep slow wide`,
  'studio:choir': `
    Default, Soft · aw: pad soft; Round · oo: dark pad soft; Warm · oh: pad soft warm; Open · ah: clean pad;
    Clear · eh: bright clean pad; Bright · ee: bright pad thin`,

  // Places and field sounds
  'studio:scripture': `
    Default, Night watch: calm echo sparse; Lectern: clean sparse; Cathedral: echo slow wide;
    Across the river: busy echo wide; Small hours: echo slow sparse; Procession: deep echo slow wide;
    Two lecterns: echo wide; Testimony: echo swing; Dub psalter: deep dub echo sparse;
    First light: clean echo straight; Dust to dust: clean dark deep slow; Rain in threes: echo triplet;
    Two banks: clean wide; Break the seal: fast high slap; Under the deep: dark deep echo slow;
    Winepress: dark echo; Night crossing: dark echo slow wide`,
  'constellation:murmur': `
    Default, Dawn chorus: busy high; Starlings: busy fast wild; Marsh flutes: calm slow soft sparse;
    Cliff replies: hall short sparse`,
  'studio:leakypipe': `
    Default, Loose tap: random sparse; Copper tank: deep long slow sparse; Cracked elbow: busy fast high wide`,
  'studio:falls': `
    Default: calm noise; Ravine at dusk: dark noise; Tumpak Sewu: bright noise;
    Angel mist: bright noise soft thin; Gorge springs: bright clean sparse;
    Basalt plunge: dark deep hard noise; Still pool: calm soft sparse`,
  'studio:noisemachine': `
    Default, Ocean waves: calm slow soft; White noise: bright clean; Pink noise: calm warm;
    Brown noise: calm dark deep; Slow breathing: slow soft warm; Sea breeze: calm slow soft;
    Drifting embers: dark slow wide; Crosscurrents: calm slow wide`,
  'studio:fire': `
    Default: calm warm; Banked coals: calm dark soft; Pine logs: hard warm; Open furnace: deep hard wild;
    Cold hearth: calm soft; Gas lantern: calm soft thin; Split oak: hard short sparse;
    Spark shower: bright busy wide`,
  'studio:birds': `
    Default, Reed beds: calm sparse; Dawn duet: bright busy wide; Upper canopy: busy fast high;
    Riverbank, Evening flute: calm slow soft sparse; Scarlet flight: fast wild`,
  'studio:crickets': `
    Default, Silver reeds: busy high wide; One lantern: clean slow sparse; Bamboo duet: sparse swing wide;
    Temple bells: high slow sparse; Evening rain: busy swing wide; Summer heat: busy fast;
    Moonlit pond: calm slow wide`,
  'studio:field': 'Default: clean wide',
  'studio:city': `
    Default, After closing: calm noise; Pink underpass: bright busy noise wide; Night bus: calm dark slow;
    Midnight highway: fast pad wide; Room 808: calm dark sparse; Crosswalk: bright noise;
    Vacancy: calm pad slow wide`,
  'studio:apollo': `
    Default, Open circuit: calm voice; Tracking room: busy clean voice;
    Lunar shadow: noise sparse thin voice; Radio watch: slow sparse voice; Short passes: busy thin voice;
    Apollo 8 · Genesis: calm clean voice`,
  'studio:spirit': `
    Default, Night watch: slow strange; Fixed star: calm clean thin; Heat lightning: dirty fast wild;
    Wind tunnel: slow soft; Lost convoy: slow strange; Whiteout: bright hard`,

  // Tape, saturation and amplifiers
  'strip:Tape': `
    Default: soft warm; Master · 30: clean glue; Studio · 15: glue warm; Drum crush: crush drums hard punch;
    Slow dub: dark dub warm wobble; Sun faded: dark dirty wobble; Pocket tape: dirty thin wobble;
    Valve reel, 911 · 15, 38 · Eight track: dirty warm; Headroom: clean warm;
    Skewed cassette: dark dirty noise; Reel crossing: slow strange; A800 · Weight: deep punch warm;
    A80 · Round: soft warm; ATR-102 · Print: clean glue; 424 · Cassette: dirty warm wobble;
    PCM-R500 · DAT: bright clean;
    Cassette · Side A: warm glue; Cassette · Chrome air: clean soft; Cassette · Metal master: clean wide;
    Cassette · Cobalt drums: drums punch; Cassette · Studio second gen: warm clean; Cassette · Fast four: clean punch;
    Cassette · Garage bounce: dirty glue; Cassette · Ferric velvet: dark warm; Cassette · Bright copy: bright noise;
    Cassette · Wrong button: dark soft; Cassette · Late drive: slow wobble; Cassette · Home movies: noise wobble;
    Cassette · Pocket diary: thin dark; Cassette · Double dub: dirty noise; Cassette · Left in the sun: wild wobble;
    Cassette · Loose belt: fast wobble; Cassette · Edge damage: strange random; Cassette · Ghost print: echo soft;
    Cassette · After the flood: dirty wild noise`,
  'strip:Converter': `
    Default, Glass cartridge: bright crush; Studio 24: clean crush; Velvet 11: dark soft;
    Porcelain: clean dark; Eight-bit tails: crush dirty; Broken pocket: crush dirty noise wild;
    Copper bells: bright crush strange; Square dust: crush dirty hard; Whitewater: dirty warm;
    Canopy: dark dirty warm; Thunder steps: crush deep dirty hard; Valve alone: clean warm;
    S950 · Chopped air: bright punch; S1000 · Glass keys, S3000XL · Polished: bright clean;
    SP-1200 · Dust: crush dirty drums punch; E6400 · Velvet: clean soft warm; S-760 · Mist: dark soft;
    Packed gravel: crush drums punch; Porous glass: bright crush drums`,
  'strip:AUDIOWARMER': `
    Default, Bath temperature, Steady current: glue warm; Drums in hot water: drums punch warm;
    Slow and thick: dark slow warm; Boiling over: bright dirty hard; Basin fog: dark soft warm;
    Round kick: drums punch; Cello grain: soft warm; Ember press: dirty hard punch; CR-1604 · Red light: bright dirty hard; Ghost · Silk: clean soft;
    GS3 · Channel: clean warm; 1073 · Iron: deep warm; 4000 E · Attack: bright punch;
    550A · Forward: bright hard`,
  'strip:Drive': 'Default: dirty warm',
  'strip:Wavefolder': `
    Default, Round trip: dirty warm; Odd steps: hard strange; Brass bloom: bright hard;
    Soft attack: dirty soft; Bent wire: dirty strange wild`,
  'strip:RIPTIDE': `
    Default, Pebble beach: dirty warm; Clear edges: bright hard; Cross currents: dirty hard;
    Furnace spray: bright dirty hard; Oxide wash: soft warm; Jetty lights: dirty glue;
    Narrow spark: bright dirty punch; Parallel bite: bright dirty hard`,
  'strip:UNDERTOW': `
    Default, Shore break: dirty hard; Low current: bass deep dirty; Salt spray: bright dirty;
    Wire bridge: dirty strange; Razor foam: bright dirty hard; Flood gate: hard short;
    Stereo silt: dirty wide; Glass canyon: bright strange wide; Undercut: dark dirty;
    Upper octave: bright high; Single chute: dirty hard; Clear water: clean warm;
    Solid floor: clean deep warm; Strike: dirty hard punch; Side light: bright wide;
    Amber seam: soft warm; Copper bend: dirty warm; Wire lead: bright dirty lead`,
  'chain:pedal': `
    Default, Copper wire: bright dirty; Bottle green: clean soft warm; Switchback: dirty hard;
    Torn paper: dirty hard wild`,
  'chain:amp': `
    Default, Brass edge: bright warm; Narrow panel: dirty warm; Black panel: clean dark;
    Copper chime: clean warm; Lead stack: dirty hard lead; Daylight: bright clean; Hot iron: dirty hard wild;
    Deep current: bass clean warm`,
  'chain:cabinet': `
    Default, Studio twelve: clean warm; Field session: room thin; Close thirty: clean punch;
    Heavy cone: hard punch; Side address: dark warm; Green pair, Twin ribbons: dark soft warm;
    Green room: dark room warm; Open window: bright room thin; Back wall: bright room;
    Low oak: bass punch warm`,
  'constellation:bentreed': `
    Default, Brass bend: dirty warm; Soft clip: soft warm; Hard clip: dirty hard;
    Rattlesnake: dirty strange wild; Half moon: dirty hard strange`,

  // Tone and level
  'strip:EQ': `
    Default, Flat: clean soft; Clear spray: bright clean; Deep pool: dark deep warm; Soft rapids: soft warm;
    First drops: bright thin; Under the ledge: dark deep; Warm tape: dark soft warm;
    Pocket radio: thin voice; Night listen: soft thin; Bell garden: bells strange; Dub spring: deep dub;
    Wide banks: bright wide; Mono bass: bass clean; Center voice: clean voice; Distant rain: dark soft wide;
    Two shores: warm wide; Tideglass · Live keys: clean keys; Tideglass · Air veil: bright soft;
    Tideglass · River mist: clean soft; Tideglass · Open shore: bright wide;
    Tideglass · Hollow rock: clean thin; Tideglass · Sky window: bright clean;
    Tideglass · Ribbon live: clean soft; Tideglass · Copper edge: bright punch;
    Tideglass · Catch the spray: soft voice; Tideglass · Twin hollow: clean soft;
    Tideglass · Quiet glass: dark soft; Tideglass · Reed body: clean thin;
    Tideglass · Low arch: bass clean`,
  'strip:EQ+': `
    Default: clean soft; Spillway: deep punch; Throat: hard voice; Line 600: clean thin;
    Four Coils: bright punch; Albion: bright warm; Long Throw: punch warm; Red Room: bright dirty punch;
    Nine Stops: bright deep; Pinpoint: clean punch; Tracking Four: bright clean punch; Velvet: soft warm;
    Balance: dark warm; Cutting Room: bright clean; Chest voice: clean voice; Floorboard: bass warm; Spillway EX: bright deep punch; Albion EX: bright warm`,
  'strip:Avenue': `
    Default, Flat transfer: clean soft; Cobalt lacquer: bright glue wide; Open windows: clean wide;
    Night pressing: glue hard; Felt hammer: drums punch; Paper cone: bass warm; Ribbon pair: clean wide;
    Warm desk: warm glue; Kick print: kick punch; Vocal edge: voice bright; Low ceiling: dark bass;
    Pink riot: drums dirty punch; Broken radio: thin dirty; Concrete teeth: hard crush; Last fuse: wild dirty;
    Oil slick: strange wobble; Dead air: hard crush; Stolen twice: wild crush`,
  'strip:Glue': `
    Default: clean glue; Light touch: clean glue soft; Keep the snap: drums punch;
    Parallel lift: glue hard punch; Opto · Float: glue slow soft; FET · Crack: dirty hard punch;
    VCA · Lock: glue punch; Vari-Mu · Bloom: glue slow warm; Vintage tube · Ember: glue soft warm;
    Diode bridge · Weight: punch warm; Bass duck: bass punch; Duck test: hard wild;
    160A · Breaks: drums punch; 3630 · Pump: hard wobble; DL241 · Even: clean glue soft;
    1176 · Smack: fast hard punch; G Bus · Bind: clean glue punch; Distressor · Crush: crush dirty hard`,
  'strip:Gate': `
    Default, Clean pauses: clean short; Tight drums: punch short; Cut the room: hard short;
    Step back: slow soft; Soft shoreline: calm slow soft; Close voice: clean voice; Wide spray: short wide`,
  'strip:Peak': 'Default: clean glue; Close fence: clean punch',
  'constellation:icesieve': `
    Default, Club soda: strange thin; Peach frost: bright high strange; Root float: deep dirty`,

  // Rooms
  'strip:Reverb': `
    Default: soft warm; Open air: dark soft; Lake echo: echo long wide; Studio plate: bright clean;
    Velvet plate: long soft warm; ’80s kit: drums punch; Reverse hit: strange wide;
    Stepped bloom: bright strange wide; Neon hall: long wide wobble; Zero gravity: long slow wide;
    Endless observatory: dark drone long wide; Ice cathedral: bright long wide; Hall at dusk: long warm;
    Steel mist: bright long; Spring runoff: bright dub; Flash flood: drums hard short;
    Wandering hall: long wide wobble; Silk plate: bright soft; Glass chamber: dirty short;
    Prism cloud: strange wide; Dusk room: dark dirty warm; Steel room: bright short;
    At the falls: bright wide; From camera: calm soft; Left canyon: echo strange wide; Far wall: echo slap;
    Surface knock: dark strange; Stone chamber: bright hard long; Below the pool: dark deep`,
  'strip:BLKH0LE': `
    Default, Aurora: bright long wide; Rack · Midnight hall: long slow; Rack · Hollow bronze: bells warm;
    Wide · Ice shelf: bright long slow wide; Wide · Binary sun: strange wide wobble;
    Space · Reverse tide: strange wide; Space · Dub wash: dub echo; Red giant: deep drone long slow;
    Tidal reversal: strange wobble; Orbital glass: bright strange wobble; Distant choir: long slow voice;
    Photon ring: bright echo long; Event horizon: drone long strange; Glass pulsar: bells bright wobble;
    Deep lens: dark deep; Solar wind: long strange wide; Quasar choir: long voice;
    Last transmission: drone echo long strange; Dust chamber: dark room short`,
  'strip:MISTBANK': `
    Default, Slate chamber: calm warm; Drum booth: drums punch short; Across the gorge: echo long wide;
    Candle vault: dark long warm; Dotted spill: echo swing; Suspended rain: bright long slow wide;
    Brush booth: drums short; Lead in marble: clean voice; Lantern choir: hall long wide; After the bow: long soft;
    Window seat: room short; Rising shale: hall long; Silt after rain: dark room warm;
    Piano alcove: dark room; Snare gallery: bright drums hall`,
  'constellation:highmist': `
    Default, Neon summit: bright hall long wide; Sublevel: dark deep hall long;
    Linen closet: room short soft; Sky bridge: bright high wide`,

  // Filters and movement
  'strip:FUMAR0LE': `
    Default, Warm breath: warm wobble; Two voices: voice wide wobble; Hits open it: dark punch;
    Slow window: slow soft; Pressure steps: hard wobble; S950 · Band limit: clean dark;
    Z-Plane · Vowels: voice wobble; Ladder · Sub swell: bass dark deep; TB-303 · Snap: bass hard punch;
    MS-20 · Bite: dirty hard thin; Filterbank · Growl: dark dirty hard`,
  'strip:Comb': `
    Default: strange warm; Tin roof: bright high thin; Drainpipe: dark deep; Minor rain: dark long;
    Scrapyard: dirty strange wild; Fifth wire: deep long; Steel skank: bright dub`,
  'constellation:shoal': `
    Default: strange wide; Flying fish: fast wild; Kelp forest: dark slow; Amber glass: calm soft`,
  'constellation:millwheel': `
    Default, Hot rivets: dark straight; Brass whistle: bright hard triplet; Slag tide: slow soft;
    Spark shower: bright fast wild`,
  'strip:TURBULENCE': `
    Default, Mist approach: stutter warm; Stereo trails: stutter wide; Wake turbulence: dark hard stutter;
    Clear air: bright clean soft; Low flight: dirty stutter; Broken runway: crush dirty swing wild;
    Coastal fog: soft wide; Amber runway: stutter warm`,
  'strip:ROT0R': `
    Default, Reservoir light: slow soft warm; June projection: slow warm wobble;
    Relay tower: fast wide wobble; Last reel: dirty warm`,
  'constellation:ferry': `
    Default, Harbor lights: wide wobble; Bell buoy: straight wobble; Twin screws: fast wild;
    Night watch: calm slow`,
  'constellation:chophouse': `
    Default, Blue plate: straight stutter; Short stack: fast stutter triplet; Slow pour: dark slow soft;
    Counter seat: swing wide`,

  // Echoes
  'strip:Spectrum': 'Default: echo strange wide; Unbroken taps: clean echo straight',
  'strip:Trails': 'Default: clean wide',
  'strip:Dotted': 'Default: swing warm',
  'strip:SPACEDUB': `
    Default, Space dub · Radio return: long wobble; Deep space · 1968: dark long wild;
    Blue stairwell: echo short; Machine · Far beacon: dark wobble; Airlock: bright short thin; Solar flare: bright wild; Low orbit: dark deep wobble;
    Last transmission: long slow wild; Machine · Night flight: dark long; Machine · Ion wake: strange wobble;
    Machine · All engines: dark deep long wild; RE-201 · Dub throw: dirty warm wobble;
    SDE-3000 · Strata: clean wide; SDD-3000 · Copper: dirty warm; H3000 · Twin shift: clean short wide;
    Dimension D · Wide: clean soft wide; CE-2 · Liquid: soft warm wobble; Desk · Three heads: busy warm;
    Desk · Offbeat: swing wide; Desk · Last word: long slow; Desk · Triplet drift: dark long triplet wobble;
    201 · Short slap: short slap warm; 201 · Sound system: dirty warm; 201 · Spring tank: room warm;
    Tape · Rust and flutter: dirty long wobble; Tape · Slow reel: long slow warm; Reel · Crossing: warm wide;
    Reel · Distant bank: bright clean long; Reel · Amber slap: dirty slap warm;
    Phaser · Slow crossing: slow wide wobble; Phaser · Lockstep: punch wobble; Phaser · Low tide: dark slow wobble;
    Ribbon pair: soft wide`,
  'constellation:cavern': `
    Default, Test cavern 6: long strange; Oak landing: long warm; Bell foundry: bells dirty thin;
    Deep shaft: deep long wild`,
  'constellation:opalfall': `
    Default, Opal run: climbing echo fast; Glass stairs: echo slow wide; Tilt!: fast random wild;
    Coin return: clean echo`,
  'constellation:spillway': `
    Default, Double feature: echo straight stutter; Rewind alley: echo strange stutter;
    Midnight matinee: echo slow soft; Newsreel: fast short stutter`,
  'constellation:prismist': `
    Default, First light: echo soft; Descending steps: echo falling straight; Polar drift: long slow wide;
    Rain glass: bright short`,
  'constellation:bloomtap': `
    Default, Coral steps: bright echo; Glass wings: bright shimmer wide wobble; Low lanterns: dark dirty warm`,

  // Grains, stutters and slices
  'chain:stillroom': `
    Default, Pale Current: calm long soft; Prism Lock: long strange thin; Blue Hour: dark echo long slow;
    Ice Letters: bright strange stutter; Submerged: dark deep echo`,
  'chain:bufferbend': `
    Default, Redline: crush dirty hard wild; Suspended gears: long slow strange; Skipping stone: dark slow;
    Mirror cuts: bright fast strange thin; Hands only: clean fx; Copper relay: drums fast wild`,
  'chain:riffle': `
    Default: straight stutter; Passing trains: strange wide; Pocket roll: fast short stutter;
    After the rain: high strange stutter; Bell on a wire: freeze wide wobble`,
  'chain:slipgate': `
    Default, Underpass: fast straight; Rail switch: dirty falling; Wire taps: climbing fast thin;
    Negative space: dark falling room slow`,
  'chain:turnstile': `
    Default, Half ticket: strange stutter; Garden switch: dark slow stutter; Ash return: dark strange;
    Station glass: bright fast stutter; Late entry: clean slow`,
  'chain:frostmill': `
    Default, Blue moraine: slow soft; Copper sleet: bright random short thin;
    Night shelf: dark deep long slow; Hushed crossing: echo high soft`,
  'constellation:mangrove': `
    Default, Firefly ferry: calm echo random; Blue tide: long slow strange;
    Crab parade: fast short stutter thin`,
  'constellation:threeweirs': `
    Default, Trapeze: strange wide; Quick change: fast stutter wild; Moon parade: deep long slow`,
  'constellation:fourotters': `
    Default, Moon pool: soft strange; Soda stars: bright stutter; Deep orbit: deep long slow;
    Radio test: dirty strange`,
  'constellation:wildrice': `
    Default, Ginger steam: strange wobble; Puffed rice: bright fast random wild;
    Black sesame: dark slow strange; Sticky rice: straight stutter`,
  'constellation:sprayglass': `
    Default, Mirror pop: echo high shimmer; Velvet ropes: dark deep echo soft; Stiletto: fast short slap;
    Last dance: echo slow soft`,
  'constellation:frosthold': `
    Default, Pink ice: straight strange; Long winter: calm drone long slow; Crystal dust: fast random thin;
    Blue shelf: slow soft`,
  'constellation:rifflelive': `
    Default: busy stutter; Passing trains: strange wide; Pocket roll: fast short stutter;
    After the rain: high strange stutter; Bell on a wire: freeze wide wobble;
    Backspin: fast strange; Tidal drift: strange wide; Straight through: clean straight`,
  'constellation:sluice': `
    Default, Broken ladder: straight stutter; Half-light: slow soft straight; Ringing rail: random wild`,

  // Modulators and switches
  'constellation:eddyfield': `
    Default, Al dente: random wild; Arrabbiata: fast hard wild; Slow simmer: calm slow soft`,
  'constellation:compassrose': `
    Default: slow wobble; Four Winds: slow straight; Cross Deal: fast wild; Velvet Tide: calm slow soft`,
  'constellation:wavebuoys': `
    Default, Jetty lights: slow soft; Crab walk: hard straight; Glass tide: slow soft wobble`,
  'constellation:headwater': `
    Default, Blue dial: soft straight; Switchback: hard straight; Night ferry: slow soft; Relay: long slow`,
  'constellation:manymouths': `
    Default, Cherry fizz: fast straight; Night shift: long slow soft; Blue plate: hard straight`,
  'constellation:longrapids': `
    Default, Rubber stamp: slow straight; Taffy pull: soft swing; Ratchet: hard triplet;
    Four spools: busy fast long`,
  'constellation:bendbank': `
    Default, Glass bridge: climbing slow; Skip stones: hard wild; Hand fade: clean straight;
    Slow undertow: long slow`,
  'constellation:gyre': `
    Default, Three currents: slow wobble; Tide gates: hard stutter; Long drift: calm long slow;
    Pebble steps: fast random short`,
  'constellation:knobcreek': `
    Default, Brass runner: random straight; Stairwell: fast hard; Night watch: calm slow soft;
    Contact bounce: fast random wild`,
  'constellation:spincycle': `
    Default, Red Rinse: slow straight; Venus Reverse: slow strange; Io Laundrette: fast hard;
    Low Moon: calm long slow`,
  'constellation:cascade8': `
    Default, Honeycomb: soft straight; Cross current: long slow soft; Needle train: fast hard straight`,
  'constellation:wetheaven': `
    Default, Sky steps: climbing straight; Switchbacks: fast straight; Soft hail: random soft;
    Handrail: calm slow`,
  'constellation:loadeddice': `
    Default, High roller: short swing; Snake eyes: fast hard straight; Double down: hard straight;
    Neon drift: calm slow soft`,
  'constellation:spawning': `
    Default, Fireflies: slow soft; Rapid crossing: fast hard wild; Tidal gardens: calm slow soft`,
  'constellation:sounding': `
    Default, Flying fish: fast hard random; Deep trawl: slow strange; Minnows: busy fast;
    Night float: calm random slow`,
  'constellation:tracefossil': `
    Default, Amber strings: slow strings; Shell steps: hard straight; Deep time: long slow soft;
    Needle skip: fast wild`,
  'constellation:fourshores': `
    Default, Atoll: slow soft; Catamaran: fast wobble; Island hop: hard straight; Still bay: calm slow soft`,
  'constellation:cairn': `
    Default, Granite steps: soft straight; Loose shale: fast hard random wild;
    Drift lines: calm long slow soft`,
}

export type PresetTags = ReadonlyMap<string, readonly string[]>
const none: PresetTags = new Map()
const read = new Map<string, PresetTags>()

/** The tags of a device's factory presets by name. Empty for a device that has
 * none here. `strip:EQ+:tilt` is one unit of a device and has the presets of
 * `strip:EQ+`. */
export function presetTags(key: string): PresetTags {
  const known = read.get(key)
  if (known) return known
  const text = Object.hasOwn(presetSheet, key) ? presetSheet[key] : undefined
  if (text === undefined) {
    const unit = key.lastIndexOf(':')
    return unit > key.indexOf(':') ? presetTags(key.slice(0, unit)) : none
  }
  const tags = new Map<string, readonly string[]>()
  for (const row of text.trim().replace(/\n\s*/g, ' ').split('; ')) {
    const [names = '', words = ''] = row.split(': ')
    const list = words.split(' ')
    for (const name of names.split(', ')) tags.set(name, list)
  }
  read.set(key, tags)
  return tags
}
