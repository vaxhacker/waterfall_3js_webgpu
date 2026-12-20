# <img src="public/icon-180.png" width="36" height="36" align="center" alt=""> Cascɐdè

**[Play in your browser](https://vaxhacker.github.io/waterfall_3js_webgpu/)** &nbsp;·&nbsp; [Watch a one-minute tour](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1j1a3hs) &nbsp;·&nbsp; [Browse 430 scenes](docs/CATALOG.md#scenes) &nbsp;·&nbsp; [Controls](docs/GUIDE.md#controls) &nbsp;·&nbsp; [AGPL v3](LICENSE)

<a href="https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cwmo43">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="renders/Sanctuary.webp">
    <img src="renders/Hidden-Sanctuary-motion.webp" width="960" alt="Sunlight glitters across the pool under a curtain of water in Hidden Sanctuary. Open this scene.">
  </picture>
</a>

**Throw a stone. Freeze the splash. Fly through it.** Cascɐdè is a real-time waterfall simulator and audiovisual instrument built with WebGPU, Three.js, TypeScript and Lit. The loop above comes from the running simulation. [Open the full still](renders/Sanctuary.webp) or [inspect the whole gallery](renders/Gallery.webp).

Use a desktop browser with WebGPU and hardware acceleration. Sound starts off. Some scenes use lightning, flashing patterns or fast camera moves.

**On a laptop?** [Start light](https://vaxhacker.github.io/waterfall_3js_webgpu/?lite=1) to limit the first frame to Low detail and at most 1280 pixels on the long edge. Click the resolution in the lower left, then **Keep these limits**. [Adjust this device](docs/GUIDE.md#device-limits) for a 24 FPS battery profile or a custom ceiling.

## A minute at the falls

1. **Press F** for a seven-shot show. Move with **← →** and return with **Esc**. The **Tours** menu also has [60 timed sequences](docs/CATALOG.md#tours), manual presentation and a shuffled slideshow.
2. **Press 4** for Skip. Drag across the pool. Open the arrow beside Skip to change the stone, spin and angle. Try **3** for a burst of water.
3. **Press B** in midair to freeze and orbit. Scroll to move closer. Advance one 1/120-second tick with **.** and resume with **Space**.
4. **Press J → Copy URL** to share your camera and settings. **C** saves a quick PNG with the scene inside it. [Photo](docs/GUIDE.md#print-a-frozen-frame) on **Shift+P** renders up to 16K. **Shift+C** copies just the image. Wait for **PNG copied**, then paste into chat.

## Play a waterfall

Open [Living Score](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=h2cw0q) and press **L → Enable audio**. Follow the first new patch of green on the rock. New growth triggers a low note. In the next scene, leaves pluck the melody.

[![Wet stone, growing leaves and drifting pigment across nine scenes](docs/media/score.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=h2cw0q)

[How the scene controls the sound](docs/LIVING-SCORE.md) · [The Rain Camera](docs/rain-camera.md)

## Chase a double rainbow

[![A sunlit spray bow, narrow interference colors and a pale fogbow above an icy pool](renders/After-rain.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1iw4ddd)

Start [After Rain](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1iw4ddd). The red edges of the two arcs face each other. In the second shot, change **Mist drop diameter** to spread the fine bands along the waterfall. Press **Shift+P** to try a [quarter-second exposure](docs/GUIDE.md#print-a-frozen-frame) or inspect a 16K print.

## Play a song through the falls

Play music in another tab. Choose **Quick → Open audio input & sidechain → Tab audio**, select the playing tab and enable **Share tab audio**. Press **Whole track**. Listen for an accent and watch the spray, flow, bloom and colour respond together. **Bass hits** sends the kick into the pool. **Cymbals** catches bright percussion. **Long swells** turns chords into mist and colour.

Use **Depth** for more or less motion. Auto sensitivity follows changes in volume without changing what you hear. [Music controls and examples](docs/GUIDE.md#play-music-from-another-tab) · [Open Hot Master](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1xqr6i)

## Get close to the water

[![A sheet at the brink, air trapped in maple syrup, a silver pour and two bows in spray](renders/Inside-the-drop.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=16c248b)

[Inside the Drop](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=16c248b) follows the curve over the lip at arm’s length. It moves into [honey](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=4077ro) and [mercury](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1uqy4qo), then pulls back to catch sunlight in the spray. For your own close shot, press **P**, pin a surface and choose **Macro here**. [Focus and light controls](docs/GUIDE.md#photograph-a-drop)

## Play eight controls at once

[**Play Macro Sessions**](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1vd71rc) to see two controls move together in each of 13 shots. Grab a moving fader and it stays yours for that shot. In **First Draw**, slow the syrup and tighten the coil. **Two Bodies, One Shadow** lets you stretch a pair of liquid lenses until their surfaces meet.

Open **Macros** beside **Tours** or press **K**. In Hidden Sanctuary, push **Discharge** up and move **Shred** slowly across the middle to break the sheet into streams. Try **Sun break** for a shaft of light. Each slider can move up to sixteen parameters. Hold a variation pad to try it, release to go back or tap to keep it. [See the fader pairings for every scene](docs/reviews/MACROS.md). [Edit a mapping](docs/GUIDE.md#scene-macros) or press **/** to blend two live scenes.

[![Scene macros for Hidden Sanctuary](renders/Scene-macros.png)](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cwmo43)

## Mix the soundtrack

[![Fifteen channels, two tape returns and the output EQ](renders/Mixer.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1vpbx2w)

Press **L** for the **Mixer**. Bring up the fire, solo the birds or put a narrow band of crickets in the distance. Turn a room send above a fader, then [pick a reflecting surface](docs/GUIDE.md#listen-to-the-banks) to hear its echo. Play [Dub at Low Water](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1vpbx2w) with sound on to hear the changes across five scenes. [Mixer guide](docs/GUIDE.md#mix-the-channels) · [Sound study](docs/audio/QA.md) · [Scene measurements](docs/audio/REVIEW.md) · [Tour transitions](docs/audio/TOURS.md)

Use [EQ](docs/audio/EQ.md) to isolate the sides of a stereo signal. Turn up a [tape send](docs/audio/TAPE.md) to hear it bend in pitch. Open [Grains](docs/audio/GRAINS.md) to cut short phrases from the waterfall you hear.

## Color the river

[![Three strands of bright dye turn at the lip and spread as they reach the pool](docs/dye/travel.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=10jiv4e)

Press **G** for [Color](docs/COLOR.md). Solo a band to see where it falls. Leave the rocks alone and push the sky toward blue. Press **P** to [sample the image](docs/PROBE.md). [Send ink down the river](docs/DYE.md) or [cycle the inks like an indexed paint program](docs/REVERSE-LABEL.md).

## Follow a drop

[![The river upstream, the translucent lip from the side and the mist where the water lands](renders/River-to-pool.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1aa6fur)

[The Last Bend](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=dx9o7b) → [Clear Over the Lip](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=p4ul1e) → [In the White Room](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1ca8sav) → [The Downstream Side](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=fhmmmj)

In **Fluid → Upstream river**, link the river to the fall or set its current independently. Under **Whitewater**, lower the aeration to see through the crest. Bring it back up and watch the strands separate into foam. **M** opens the equations behind the motion. **P** samples the image and the surface beneath the pointer.

## Pick a world

Select a screenshot to play its tour. Each caption opens the individual scene.

| [Headwaters](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1aa6fur) | [Moonfall](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1tiai4p) |
| --- | --- |
| [![A low view across sunlit ripples toward the falls](renders/Downstream.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1aa6fur) | [![A blue moon fills the sky over a distant wall of water](renders/Pale-flood.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1tiai4p) |
| [The Downstream Side](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=fhmmmj) · Look up through the mist. | [The Pale Flood](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=j5r04g) · Follow the folds in the sky. |
| **[The Grand Tour](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=prot2o)** | **[Cloud Terraces](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=129cgih)** |
| [![A blue planet rises over the canopy and a narrow waterfall](renders/Earth.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=prot2o) | [![A vine-covered gate frames a forest waterfall](renders/Orchid-gate.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=129cgih) |
| [Earth · The Blue Hour](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=speku7) · Eight planetary skies. | [Orchid Gate](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=v8nce9) · Mist catches the stepped stone. |
| **[Neon Runoff](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=efon7h)** | **[Second Shift](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=knkw0d)** |
| [![Green outfalls cross in a brightly lit city canal](renders/Rain-debt.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=efon7h) | [![Lamplit windows over a steel spillway in the mountains](renders/Flood-control.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=knkw0d) |
| [Rain Debt](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1drzqxk) · Tune the outfalls and barrel fires. | [Flood Control Room](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=l6hqt) · Set the windows against the rain. |

Prefer real landmarks? Visit [Niagara](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=ocj9xr), [Victoria Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1eppvb6) and [Multnomah Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1qbu8ls) on [Twenty falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=ltve3a). These are hand-built interpretations at simulator scale. The [Impossible atlas](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=q5wv1b) takes the same tools into the Grand Canyon and beyond.

## Change the liquid

[![Four connected columns of amber, maple syrup over the rim, honey strands and a single dark molasses thread](renders/Sugar-house.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=miaotl)

[Play Sugar House](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=miaotl) or start with [Maple After Rain](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1l4doxy). Change temperature, stretch, sheen and landing coils, then try the same pour with [honey](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=vfmdk9) or [molasses](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1xu5r64). The [syrup notes](docs/SYRUP.md) explain the optical and viscosity references. **Fluid → Liquid mixer** blends any two of 17 materials.

## Perform a scene

[![The A/B fader below two live falls with the editing panel on the right](renders/Crossfader.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=5bwk7j)

- **Press /** to mix two scenes. Pick the ends, drag between them, swap sides or loop a throw. Hold **Morph to** in the library to audition transition settings.
- **Search for a setting** in Simulation. Results show the path. Pin favorites or click a numeric readout to type an exact value.
- **Animate a slider** with any of four LFOs. Hold a routing letter for amount and range. Choose **Sound → Audio input & sidechain** for a playing tab, a microphone, a local track or water impacts.
- **For very quiet input try [Signal Check](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=10nt399)**. Start a track in another tab and choose **Tab audio**. Enable **Share tab audio** in the browser picker. For louder music, try **Loud playback**. [Six visualizer scenes](docs/GUIDE.md#pick-a-response) show what to look for.
- **Record the result** with **V** or arm replay with **U** before throwing. [Save, remix and export](docs/GUIDE.md#save-and-remix) covers scene links, JSON, PNG, WebM, GIF and animated PNG.

## Suspend the water

[![Eight views of liquid lenses from clear water to two red drops dividing over sandstone](renders/Weightless.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1nc6c3q)

[Weightless Records](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1nc6c3q) is a sequence of imaginary record covers. In [Two Bodies, One Shadow](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=ul9tef), watch the neck between the two lenses stretch and part. Open **Fluid → Suspended spheres** for placement, motion, surface tension and refraction. [Try the eight recipes](docs/GUIDE.md#suspend-a-liquid-lens)

## After dark

[![Julia spirals, Mandelbrot filaments and the Burning Ship distort five views of the falls](renders/Julia.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=pmtuxe)

[Julia After Rain](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=pmtuxe) uses the fractal controls directly. Start in [A Vein of Glass](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=gibyr), open **Render → Julia set**, and move the trap width, rotation and light. The demoscene selector can stay off.

[![An aquarium, a ringed planet, a city of lit windows, tesseracts, soap bubbles and interference patterns](renders/Idle-time.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=zngjj4)

[Idle Time](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=zngjj4) runs eight screensaver studies. [Worlds on a Wire](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=weotl3) visits the early 3D web. [Disk Two](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=140cx1i) goes back to adventure games, checkerboards and early CGI. Finish with the slow sound design of [Environments](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=avv74b) or the [Committees of Manitoba](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1q35x5v).

## Run locally

With Node.js 20 or newer, run the following from the repository root.

```sh
npm ci --ignore-scripts
npm run play
```

Open [127.0.0.1:5173](http://127.0.0.1:5173/). For the self-contained edition, run `npm run build` and open `dist/offline.html` in a WebGPU browser. No remote asset service or sign-in is required. The public build checks for updates while visible. **?** shows the running version.

## Inside the engine

A 120 Hz simulation drives contacts, droplets and transported flow. WebGPU compute evolves the pool height field. The renderer combines refracted light, Fresnel reflection, depth-dependent absorption, several scales of surface detail, and foam at the landing zone. Three.js supplies scene geometry and spatial math. Lit supplies reusable control panels.

The falling sheet is a parameterized flow model. The pool solves surface waves. [Fidelity limits](docs/FEATURES.md#fidelity-and-validation-limits) explain the approximations, including screen-space optics and what resets on replay.

| [Documentation](docs/README.md) | Find |
| --- | --- |
| [Illustrated guide](docs/GUIDE.md) | Tools, camera, sound, controls and how to extend the simulator |
| [Release plan](docs/release/ROADMAP.md) | Current work, what passed testing and what is live |
| [Studio checklist](docs/release/STUDIO-CHECKLIST.md) | Current priorities, visual review and pending verification |
| [All scenes and tours](docs/CATALOG.md) | Direct links, tour lengths and a viewing note for each shot |
| [Performance study](docs/PERFORMANCE.md) | Frame timing, browser diagnostics, GPU timestamps and the Waterfall Sim score |
| [Feature checklist](docs/FEATURES.md) · [Release checks](docs/release/RELEASE-CHECKLIST.md) | What shipped, what was tested and remaining hardware checks |
| [Test audit](docs/TEST-AUDIT.md) | Original edge cases, regression checks and remaining test gaps |
| [Architecture diagrams](docs/architecture/README.md) | Trace a stone skip, a control change, a tour handoff or an audio signal through the code |
| [Before and after](docs/reviews/SCENES.md) · [Scene scores](docs/reviews/JURY.md) · [Skycity study](reports/Building%20a%20living%20sky%20city.md) | Compare water, light, props and composition for the revision pass |
| [Art direction](docs/reviews/ART-DIRECTION.md) · [Attribution](public/THIRD-PARTY-NOTICES.txt) | Rendering techniques, measurements and asset credits |

Run `npm run check`, `npm run lint`, `npm test` and `npm run test:browser`. Browser checks use a fresh Chrome profile. Run `npm run catalog` after changing scenes or tours. [Verification instructions](docs/GUIDE.md#verification) list focused tests.

## License

Cascɐdè is licensed under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). Bundled libraries, recordings, textures and other third-party assets retain their own terms. See [third-party notices and credits](public/THIRD-PARTY-NOTICES.txt).
