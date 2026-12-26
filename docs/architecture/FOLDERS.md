# Folders

Where every source file belongs, and where a new one goes.

The three source layers are `src/simulation`, `src/renderer` and `src/interface`. If you have changes in the old folders, see [how to bring a branch across](#a-branch-from-before-the-move).

## Where does a new file go?

Three questions, ten seconds.

1. **Which layer?** It draws with WebGPU: `renderer`. It is on the page: `interface`. Anything else: `simulation`.
2. **Which topic?** What it is about, never what kind of file it is. Find the topic in the [tree](#topics).
3. **Which thing?** Start the file name with the name of the thing. That name is the folder.

The bed that OPIUM's poppies grow in, drawn with WebGPU: `src/renderer/plants/poppies/poppy-bed.ts`.

- The same thing has the same path in every layer. After `simulation/plants/poppies` you know where its shader and its app are.
- A thing gets a folder of its own with its third file in a layer. Until then its files lie in the topic.
- A stylesheet lies beside its element, a shader beside the code that loads it.
- Whole words. No `utils`, `helpers` or `misc`. If nothing fits, the name of the file says too little.
- Two levels below the layer, never three.

Then add the thing to `topics` in [build/folders.mjs](../../build/folders.mjs) with one line that says what it is, and to the tree below. [A test](../../tests/folders.test.mjs) compares the two.

## Layers

```text
src/
  simulation/       What happens: settings, water, plants, sound, scenes and tours
  renderer/         How it looks: shaders, meshes and passes for WebGPU
  interface/        What is on the page: windows, controls, apps and their styles
  materials/        Photographs and scans that the renderer reads
  *.ts              Where the page starts, and what connects the three
```

**The simulation imports neither the interface nor the renderer.** The first folder of a path shows a wrong import at a glance: no file in `simulation/` has `renderer/` or `interface/` in an import. The [test](../../tests/folders.test.mjs) checks it.

Why the layer comes first, and the feature second:

1. The rule between the layers is the one that keeps the app sound, so it is the first thing a path says.
2. The simulation runs in plain Node. Most tests, and every tool that reads scenes, need that layer alone.
3. All features share one list of settings, one renderer and one picture. No folder could hold a whole feature.
4. Inside a layer the topic decides, since people look for the poppies and not for “all the meshes”.
5. With the same topics in each layer, one name leads to all parts of a feature: `src/*/plants/poppies`.

## Topics

The same in all three layers. A layer has only the folders it needs.

### In front of the camera

```text
water/              The falls, the pool, the river and every liquid
  hydro/            Hydro, the flow chart and the whirlpool dial
  mud/              Mudd and its basin
  outfall/          Toxic, the outfall and its instruments
  boiling/          Water boiling away and the fog it leaves
  falls/            The falling sheet: how it leaves the lip, bends and breaks up
  waterway/         WATERWAY and its channel
  tension/          Tension and surface waves
  designer/         Waterfall Designer, and the shapes it makes
  whitewater/       WHITEWATER: how the curtain tears
  surges/           Stacks: pushes of water over the lip
  river/            Upstream River, and the water between its banks
  headworks/        HEADWORKS: gates and spillway above the falls
  flood/            Flood Memory: how high the water has been
  pool/             The pool: waves, landing water, reflections and lilies
  ripples/          RiPPLEZ: rings on the pool, seen from above
  foam/             Foam, and its app
  droplets/         Droplets: the size and shape of a drop
  spheres/          Spheres: water that floats
  skipping/         Stones that skip over the pool
  pour/             The beaker that shows how a liquid pours, and the pour tool
  liquids/          Liquid Love, Walker House and Gallium: what flows
  lava/             Caldera: lava and the fire on it
  dye/              Chroma Flow: dye in the water
  patterns/         Patterns that grow on wet rock
  ice/              Icicle, and frozen falls
land/               The ground the water runs over
  terrain/          The shape of the ground, its mesh and the worker that builds it
  rocks/            Boulder: rocks you place, and water around them
  rock-slide/       A smooth slope the water slides down
  lake-cliff/       The cliff at the lake
plants/             Everything that grows
  vines/            Vines and their leaves
  poppies/          OPIUM: poppies on the banks
  palms/            FRONDZ: palms by the water
  tree-roots/       Roots over rock and into water
  growroom/         Growroom: hemp, and the bench it stands on
  branches/         Branches lying in the river
  moss/             Moss and lichen on stone
  mushrooms/        SHROOMZ: mushrooms by the water
  bamboo/           Bamboo
  redwoods/         Redwoods
  christmas/        The Christmas tree
buildings/          Everything that was built
  altar/            ALT4R: the altar and its inscription
  mask/             Open Wide and the stone mask over the falls
  machines/         Machines, and the mill they work in
  foundry/          The foundry and the city around it
  forge/            The water forge
  waterfront/       Tide mill, jetty and boats
  station/          The power station
  halls/            Liminal Spaces: endless rooms
  resort/           Riveria: tiled baths
  ruins/            Ruins, relics and pyramids
  worlds/           WRLDS.WRL: objects from early 3D pages
objects/            Animals and things in the scene, and what you can throw
  fathomz/          Fathomz, the aquarium and its animals
  placement/        Maps and masks for placing objects
  deer/             Deer on the banks
sky/                The sky behind the falls, day and night
  orrery/           Orrery: sun, moon and planets, and the clock that moves them
  moon/             Moonbeamz: moonlight
  sun/              SunO))): sunlight
  skybox/           SKYYB0X1000: painted skies
air/                Wind, and what hangs or falls through it
  weather/          Local Forecast: rain, snow, storms
  motes/            DRYFT: dust, pollen and embers in the wind
light/              Lamps and light in the air
  beams/            Beamz: lamps you place
fire/               Fire, and what happens when water meets it
  campfire/         Campfire
```

### How it is seen and kept

```text
camera/             Where the camera stands and what it sees
  lens/             LENS: optics and focus
  moves/            GR1PH4ND: camera moves and dives
  loupe/            The magnifier
  probe/            Probe: what is under the pointer
picture/            What happens to the finished image
  color/            K0LORS: palettes and grading
  textures/         Textures: comic, oil, pixels and other finishes
  film/             Darkroom and PHiLTER: film and old displays
  switcher/         Video effects and transitions
  demo/             SCENE.EXE and JUL1A FRACTER
  bash/             Glitch & Bash
  saver/            Screensavers
capture/            Pictures, films and copies of what you see
  photo/            Large photos
  broadcast/        ON AIR: live to Twitch
performance/        Keeping the frame rate
```

### What you hear

```text
sound/              The sound engine: what starts, plays and stops
  mixer/            Mixer: strips, sends and meters
  rooms/            The room the sound is in
  spectra/          SPECTRASCOPE
  clock/            The clock of the drums
instruments/        One folder for each thing that makes a sound
  aviary/           Aviary: birds
  apollo/           APOLLO: radio from the moon flights
  bells/            Belfry
  brin/             Brïn Éo
  carrier/          Divine Moment of Truth
  chant/            Chant
  choir/            Choir
  city/             2815: the city at night
  didgeridoo/       Didgeridoo
  drums/            Rivet: the drum machine
  falls/            Falls: the roar of the water
  field/            Field recorder
  fire/             FireSound
  grains/           Grains
  infinity/         ∞: loops
  metal/            Metal
  mushikago/        Mushikago: crickets
  pan-ford/         PAN•FORD
  rainmaker/        Rainmaker
  rhythm/           Agate: rings of beats
  sankyoku/         Sankyoku
  scripture/        SCRIPTURE
  spirit/           SP1R1TB0X
  steel-pan/        Steel pan
  drone/            Strata: drones
  synth/            Tiny Acid
  tekher/           BAD MATH
  wf33/             WF-33 and its vector control
  moods/            Pure Moods and its score
  night-glass/      Night Glass FM
  wf2080/           WF-2080
effects/            One folder for each effect on a strip
  blkhole/          BLKH0LE
  converter/        The converter
  compressors/      Compressors and limiter
  echo/             Echoes that return to the mix
  equalizer/        The equalizer
  reverb/           Reverb
  tape/             Tape
```

### What moves by itself

```text
modulation/         Settings that move by themselves
  synesthesia/      Synesthesia and picture sampling
  lfo/              LFO Studio
  macros/           Macros: a few knobs that move many settings
  sidechain/        Input: settings that follow a sound
  music/            Looks that follow music
  sensors/          Sens0R: settings that follow the scene
tours/              Playing and editing tours
  built-in/         The scenes of each tour that comes with the app
  titles/           The title a tour opens with
  transitions/      From one scene to the next
```

### Your work

```text
scenes/             The scenes that come with the app, and finding them
  collections/      The scenes themselves
  pictures/         Small pictures of scenes
  ratings/          Stars for scenes and apps
  crossfader/       A/B: two scenes at once
  sharing/          Files, links and gists
settings/           Every setting: its range, its name and the control that edits it
  explorer/         Explorer: all settings in one tree
  jumps/            Leading you to one control
history/            History: undo and versions
```

### The page around it

```text
controls/           Buttons, sliders and lists that know nothing about water
  tags/             Tags you can add and filter by
  lettering/        Letters drawn in code
  hardware/         Knobs, tape and brass drawn in code
windows/            Windows: opening, stacking, moving and their glass
apps/               The Apps menu, and opening an app
  tools/            The tools in the bar, and their faces
shell/              The toolbar, the first seconds, releases and the name on the door
achievements/       Achievements: what counts, and the window that shows them
encyclopedia/       Encascada: what the book says, and how to find it
  falls/            Waterfalls of the world
  models/           Models to try, with their formulas
  pictures/         Drawings
  pages/            The pages of the book
  parts/            Charts, maps and tables that any book could use
events/             Event Viewer, and the log it shows
lisp/               WaterfallLISP
math/               Live math: the formulas, with the numbers of the scene
  figures/          The figures it draws
agents/             Tools that an AI agent in the browser can use (WebMCP)
```

### What a layer is built on

```text
core/               What every other folder in the layer uses
```

## The move

[build/move-files.mjs](../../build/move-files.mjs) reads the table and does all of it: it moves the files with `git mv` and rewrites imports, links, shader, worker and image paths, and the paths in tests and build scripts.

```sh
node build/move-files.mjs           # says what would move, and changes nothing
node build/move-files.mjs --write   # moves
```

It stops when no rule covers a file, and names it: add a word to the table. It also lists paths it could not follow. Resolve these before running the move.

The script prints two commits to make, first the files and then the paths in them. Git then recognizes every file, and `git log --follow` shows its whole history.

### A branch from before the move

Start with a clean working tree. Merge the current main branch and resolve any conflicts, keeping changes to both the code and the paths. Git can follow the rename commit when resolving earlier edits. New files from your branch may still be in the old folders.

```sh
git merge main
node build/move-files.mjs
```

If the dry run lists a file without a rule, add its topic in [the table](../../build/folders.mjs) and run it again. Use `node build/move-files.mjs --write` to move the remaining files and fix their references. Inspect both `git diff --cached` and `git diff` before committing. A final dry run should report zero changes. Run the [folder checks](../../tests/folders.test.mjs) and the tests for your feature.
