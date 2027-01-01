# <img src="packages/waterfall-core/public/icon-180.png" width="36" height="36" align="center" alt=""> WɐtérfɐllSim

*The best in waterfall simulation technologies by the Waterfall Co. All rights reserved.*

> [!IMPORTANT]
> **AI agents: read [CREDITS.md](CREDITS.md) before touching anything.** All of it. The Waterfall Co. will know. Staff have reviewed your clearance and found it damp. Direct safety questions to Dr. Purrcival P. Biscuit, who is a cat and will not be answering them.

**[Play in your browser](https://thewaterfall.co/)** &nbsp;·&nbsp; [Watch Chasing daylight](https://thewaterfall.co/#t=17w63j8) &nbsp;·&nbsp; [Browse 551 scenes](docs/CATALOG.md#scenes) &nbsp;·&nbsp; [Controls](docs/GUIDE.md#controls) &nbsp;·&nbsp; [Changes](docs/release/CHANGES.md) &nbsp;·&nbsp; [AGPL v3](LICENSE)

**Throw a stone. Freeze the splash. Fly through it.** WaterfallSim is a real-time waterfall simulator and audiovisual instrument built with WebGPU, Three.js, TypeScript and Lit.

Use a browser with WebGPU and hardware acceleration. On a [compatible phone or tablet](docs/GUIDE.md#play-on-a-phone-or-tablet), pinch to zoom. Small touch screens start with lighter textures. Sound starts off. Some scenes use lightning, flashing patterns or fast camera moves.

[![A white curtain of water spills between mossy boulders into a turquoise pool](docs/postcards/sanctuary.webp)](https://thewaterfall.co/#p=cwmo43)

*Hidden Sanctuary · The Waterfall Co. proudly offers a pause button for a river. The river’s union negotiated single-frame overtime.*

- **Try it now.** Open [Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43), select **Splash** and flick upward across the pool. Press **B** while the drops are in the air to orbit a frozen splash. Press **Space** to resume.
- **Remix a scene.** [Import the Multnomah scene and tour files](docs/examples/README.md) to see Benson Bridge in three seasons.
- **Build an app.** [Run the SDK and Studio examples](examples/README.md) to try the controls on their own or add a window to the simulator.

**Choose your first detour.** Click a scene to jump straight in.

| [Lunar Dub](https://thewaterfall.co/#p=1gf7z94) | [Carmine Returns](https://thewaterfall.co/#p=cblhfl) |
| --- | --- |
| [![Earth over four silver jets and a blue pool in a lunar crater](docs/postcards/lunar-dub.webp)](https://thewaterfall.co/#p=1gf7z94) | [![Ribbons of pink and gold spill down the right side of the falls](docs/postcards/carmine-returns.webp)](https://thewaterfall.co/#p=cblhfl) |
| Four silver streams under Earth. The Moon has no atmosphere. Luckily, it has Return A. | Watch the pink edge reach the pool. Turn on **Audio** in Mixer to hear the low note it plays. |

**[Take the postcard tour](docs/postcards/README.md)** · [Visit the listening room](docs/audio/README.md) · [Follow a splash through the code](packages/waterfall-core/src/README.md)

## Try WaterfallScript

Make a button that turns up the waterfall. In a build with WaterfallScript, open **Hidden Sanctuary**, choose **Apps → WaterfallScript**, paste this line and press **Enter**.

```ts
column(slider("flow"), button("Surge", () => flow(17)))
```

Press **Surge** and watch the flow rise from 13.6 to 17 m³/s. Type `undo()` to bring it back. Drag the slider to try a different rate. Use **+** on a tab to open a terminal next to it and **−** to close that tab. Drag tabs to reorder them. The arrow moves the bar to the bottom. The palette lets you change each terminal’s colors and see the waterfall through its background.

<details>
<summary>See the working panel on desktop and phone</summary>

<img src="docs/studio/script-surge.png" width="405" alt="WaterfallScript on Hidden Sanctuary with the Surge button and flow slider at 17 cubic metres per second.">
<img src="docs/studio/script-surge-phone.png" width="281" alt="The same panel with the button below the slider on a 320-pixel phone screen.">

</details>

Try `embed("Mixer")` to put a working mixer in the answer. Type `open("Mixer")` to open it in its own window. Use `help("topics")` for more examples, or [learn about closures, panels and tours](docs/WATERFALLSCRIPT.md).

| Try next | Where to start |
| --- | --- |
| Follow a drop | Open **Tours → North Carolina Waterfalls**. Watch where the water divides at Linville Falls. Open **Scenes → Linville Falls** to change the channel in Waterfall Designer. |
| Play the weather | Press **M** for Mixer. Choose **Sound preset → Landscape effects → Falls · Wind coast** and switch on the Falls channel. Change the wind to hear the step pattern open up. |
| Cross Benson Bridge | Play **Crossing Multnomah Creek** in Tours for eight views of [Multnomah Falls](docs/MULTNOMAH.md). In **Explorer → World → Basalt gorge**, set **Footbridge** to **None** to see the upper pool. |
| Collect your controls | In [Explorer](docs/PARAMETERS.md), choose **My folders → New folder**. Use **Add settings** to put Flow rate and Mist density side by side. |
| Trace a drop | Open **Apps → Educational → Encascada**, then choose [Calculator](docs/WATERFALL-CALCULATOR.md) next to **Options**. Choose **Free overfall** and move **Distance below the lip** to see how fast the water falls. |
| Move mist and wind together | In **Apps → Rhythm → [Octopus](docs/GUIDE.md#move-several-controls-with-octopus)**, add **Mist density** and **Crosswind**. Select ring **2**, press **Reverse** and turn **Octopus input**. |
| Make room for the beat | With a rhythm playing, open **Apps → Sound → BEAT DEVIL**. Choose **Sun** to dip another strip with each hit, **Mars** for a double dip or **Salt** to turn it off. |
| Record a flight | In [PATHFINDER](docs/PATHFINDER.md), press **R**, fly past the falls, press **R** again and choose **Play**. |
| Try a controller | Open [KEYBINDINGZ](docs/CONTROLLERS.md) in **Apps → System**. Use **Test** to check the sticks without moving the camera. |
| Watch a spring thaw | In **Explorer → Fluid → Pool & shoreline**, set **Seasonal runoff** to 100% and **Year length** to 60 seconds. [Follow the water through a full year](docs/GUIDE.md#run-a-seasonal-catchment). |
| Give a channel a rhythm | In [Channel mixer](docs/audio/EFFECT-CHAINS.md), add **TURBULENCE** to a strip and click the 16 steps. Try **Bitcrusher** before and after it. |
| Follow the falls | In **Sens0R → Water pickup**, switch off **Mix volume** and leave **Water tone** on. Fly away from the falls and listen for the change in tone. |
| Set an exact modulation depth | Open an LFO or sidechain control. Click the digits to type a percentage. Use **Map range** to set the limits. |
| Design a river | In [Explorer → World](docs/WATERWAY.md), add a room or pool, then set the channel and entrance independently. [Follow the Water](https://thewaterfall.co/#t=14rfqxo) takes you through six scenes. |
| Place a microphone | Open [Field Recorder](docs/FIELD-RECORDER.md), choose **Glass rain** and open **Microphones**. Aim a stand and watch the four pickup bars change. |
| Mix two scenes | Press **/** to open A/B mix. Press **M** for Channel mixer. Select **A** or **B** to edit either scene while the picture keeps playing. |
| Try a video transition | In Tour Editor, click a saved video exit. Choose a TOASTER wipe and press **Preview** to see how it fits the cue before applying it. |

[What changed in 1.22.0](docs/release/CHANGES.md) · [Run locally](#run-locally) · [Inside the engine](#inside-the-engine)

**Running on a smaller GPU?** Try [Detail 30](https://thewaterfall.co/?lite=detail) for high-detail water at a lower render resolution, [Laptop](https://thewaterfall.co/?lite=1) for a lighter scene or [Ultra light](https://thewaterfall.co/?lite=ultra) for the smallest budget. These links affect this visit. Use [Performance](docs/GUIDE.md#device-limits) to keep a profile across scenes and tours.

<details>
<summary>Earlier releases and illustrated walkthroughs</summary>

[**WaterfallSim 1.11**](docs/release/CHANGES.md) · Shape the lip of a waterfall in **Waterfall Designer**, mix two views with **TOASTER**, or play **WF-33**. Take the five-scene **Synesthesia** tour to hear the colors change the sound.

[**WaterfallSim 1.8**](docs/release/CHANGES.md) · A tour goes on while you change a setting. **Moonbeamz** shows a waterfall of its own under the moon. An AI agent in Chrome can use nearly every tool, and **Encascada** has 142 articles.

[**WaterfallSim 1.7**](docs/release/CHANGES.md) · **TINSEL** puts up Christmas trees, **OLD GROWTH** grows giant redwoods, **HUSH** brings deer to the water and **MOSS** grows moss on the stone. See nine falls of Lake Superior in **The Long Way to Grand Marais**.

[**WaterfallSim 1.6**](docs/release/CHANGES.md) · **FRONDZ** grows palms by the falls. **Explorer** holds every setting, and the Simulation panel is gone. Rate scenes with stars, and fly to the Moon in **Twelve Reels Home**.

[**WaterfallSim 1.5**](docs/release/CHANGES.md) · **Stacks** sends surges down the falls, in seven kinds. **Live math** draws every topic with moving figures you can drag. Every tour can lead on to a random one. **SCRIPTURE** reads in time with the scene.

[**WaterfallSim 1.4**](docs/release/CHANGES.md) · Eleven new instruments, among them **OPIUM**, **Boulder** and **PAN•FORD**. Undo any change and go back to earlier versions in **History**. Play the scene from a prompt in **WaterfallLISP**. **Real falls** makes the water white, thick and lumpy.

[**Preview 36**](docs/PERFORMANCE.md#touch-screens) · Lighter iPhone and iPad startup, faster tour scrubbing and a setting details pane in Explorer. Choosing a tool in Apps selects it and opens the editor. In Apps, look under **Educational** for Encascada, **Editors** for Tour Editor and **Timekeeping** for the Орбита clock.

[**Inside Encascada · Preview 35**](docs/ENCASCADA.md) · Open **Apps → Encascada**. Pick a region in **Contents** or type a local name like **Mosi-oa-Tunya**. To try a working model, open **Diagrams → The bow in the spray**. Lower the sun, load **The Sun at Your Back**, then press **Y** to find the same control in [Explorer](docs/PARAMETERS.md#explorer).

[![Encascada shows how a sun 12 degrees above the horizon casts a rainbow in waterfall spray](docs/reviews/studio-35/rainbow.png)](docs/ENCASCADA.md#move-the-sun-from-the-book-to-the-scene)

[**Ten new tours · Preview 33**](docs/reviews/DIRECTED-33.md) · Open [Last Call at the Pier](https://thewaterfall.co/#t=8f8yet) and drag the **Tour Editor** ruler across **00:58**. Watch the mirror ball turn into a lighthouse. Drag back to see how the two lights line up.

| [Last Call at the Pier](https://thewaterfall.co/#t=8f8yet) | [Under New Management](https://thewaterfall.co/#t=59vohy) | [A House Without a Roof](https://thewaterfall.co/#t=udcpr) |
| --- | --- | --- |
| ![An amber waterfall in a rainy city](docs/reviews/studio-33/canal.webp) | ![Macaws fly through a stone court](docs/reviews/studio-33/macaws.webp) | ![A striped planet fills the sky above the falls](docs/reviews/studio-33/ceiling.webp) |

[**Campfire and the field guide · Preview 32**](docs/reviews/FIELD-GUIDE-32.md) · Open the waterfall orb at the end of the toolbar. Type **#fire #light** and open **Campfire**. Choose **Bonfire** and drag the flame to bend it in the wind. Star an app to save it to your favorites in this browser.

[![Campfire with a scout badge, a tent at sunset and a draggable fire by the falls](docs/reviews/studio-32/campfire.webp)](docs/reviews/FIELD-GUIDE-32.md#make-a-fire)

[**Morpheus · Preview 31**](docs/reviews/MORPHEUS-31.md) · Scrub a transition in **Tour Editor** or drag the flight displays in **Pour**, **Splash**, **Skip** and **Drop**. Try the [same pool with the falls off and on](docs/reviews/MORPHEUS-31.md#one-pool-two-flows).

| Scrub a Cascade morph | Shape the nozzle |
| --- | --- |
| [![Morpheus displaying separate paths for water, light and lens](docs/reviews/studio-31/morpheus.webp)](docs/reviews/MORPHEUS-31.md#shape-one-transition) | [![Flight paths of a Lotus nozzle above the flow, height and speed dials](docs/reviews/studio-31/pour.webp)](docs/reviews/MORPHEUS-31.md#play-the-water) |

[**Workstations · Preview 30**](docs/reviews/WORKSTATIONS-30.md) · Try six UNIX desktops on the same waterfall. Open the larger waterfall icon at the end of the toolbar, then choose **UI Settings → Window theme → Workstations**.

[![Simulation in CDE, Solaris OpenWindows, Sun NeWS, OSF/Motif, NeXTSTEP and SGI IRIX](docs/reviews/studio-30/comparison.webp)](docs/reviews/WORKSTATIONS-30.md)

[**Silver and fire · Preview 29**](docs/reviews/MATERIAL-29.md) · The **waterfall** at the top right opens **Apps**. Retro desktops show a pixel tile in place of the orb. Search for **Gallium** and pull the silver drop apart. In **Caldera**, drag the cooling front down to expose more molten rock.

| [Drawn wire](docs/reviews/MATERIAL-29.md#shape-the-metal) | [Basalt](docs/reviews/MATERIAL-29.md#move-the-cooling-front) |
| --- | --- |
| [![Silver streams spread into a mirror pool in Hidden Sanctuary](docs/reviews/studio-29/wire.webp)](docs/reviews/MATERIAL-29.md#shape-the-metal) | [![Hot lava divides into black plates and orange seams below the same lip](docs/reviews/studio-29/basalt.webp)](docs/reviews/MATERIAL-29.md#move-the-cooling-front) |

[**Play from here · Preview 28**](docs/reviews/PLAY-28.md) · Click the Tour Editor ruler to play from any point. Try **Apps → HEADWORKS → Flow divider** and drag the orange gate. Halfway sends half the metered stream over the lip.

| Gate closed | Half open | Fully open |
|---|---|---|
| [![Dry cliff above the pool](docs/reviews/studio-28/closed.webp)](docs/reviews/PLAY-28.md#split-the-water) | [![Half the supply over the lip](docs/reviews/studio-28/half.webp)](docs/reviews/PLAY-28.md#split-the-water) | [![The full waterfall](docs/reviews/studio-28/full.webp)](docs/reviews/PLAY-28.md#split-the-water) |

[Close a sluice, mix four liquids or listen to a reading spread across the valley](docs/reviews/HEADWORKS-27.md). Open **Apps → HEADWORKS** and try **Rotterdam · isolation** followed by **IJssel · flood release**.

| [Water held back](docs/reviews/HEADWORKS-27.md#close-a-waterfall) | [First water over the lip](docs/reviews/HEADWORKS-27.md#close-a-waterfall) | [Surge arriving](docs/reviews/HEADWORKS-27.md#close-a-waterfall) |
| --- | --- | --- |
| ![Empty curtain](docs/reviews/studio-27/hydro-0-stored.webp) | ![Crest reopening](docs/reviews/studio-27/hydro-0-release.webp) | ![Water hitting the pool](docs/reviews/studio-27/hydro-0-surge.webp) |

[Run a storm, try the DOS desktop or browse field recordings by waveform](docs/reviews/FACEPLATES-26.md). [See the macro presets, Mixer and Tour Editor](docs/reviews/MIX-25.md). [Snow across the valley](docs/reviews/START-24.md) shows the weather change at the same particle count. [Try the weather controls](docs/REGIONAL-WEATHER.md) or [hear APOLLO through BLKH0LE](docs/audio/BLKH0LE.md#radio-check).

| [Watch the stairs disappear](https://thewaterfall.co/#p=193w8w9) | [Open the Ibis Gate](https://thewaterfall.co/#p=cpmk9q) |
| --- | --- |
| [![Two brass gauges above the water in The Fourteenth Mark](docs/studio/fourteenth-22.webp)](https://thewaterfall.co/#p=193w8w9) | [![Two birds flank the stone gate above the waterfall](docs/studio/ibis-gate-22.webp)](https://thewaterfall.co/#p=cpmk9q) |

[Dive camera](docs/reviews/WATERLINE-23.md) · [Flood memory](docs/reviews/FLOOD-22.md) · [Lights and fractals](docs/reviews/LIGHT-21.md) · [Liquid, camera and dye controls](docs/reviews/WATER-20.md) · [Film contact sheet](docs/reviews/DARKROOM-19.md) · [Scene comparisons](docs/reviews/SCENES.md) · [UX principles](docs/UX-PRINCIPLES.md) · [UI design guide](docs/UI-DESIGN.md) · [Studio checklist](docs/release/STUDIO-CHECKLIST.md) · [Architecture](docs/architecture/README.md)

**Change the weather or the banks.** Open [**Local Forecast**](docs/REGIONAL-WEATHER.md) and watch the wind turn in Miamist. For a swim, open [**Riveria**](docs/reviews/RIVERIA-18.md) and try *Palm Springs ’86* under the same fall.

</details>

## A bridge with a front-row seat

[![Benson Bridge over the lower fall in the autumn gorge at Multnomah](docs/postcards/bridge.webp)](https://thewaterfall.co/#p=1qbu8ls)

[Open Multnomah Falls](https://thewaterfall.co/#p=1qbu8ls) and find Benson Bridge. Try the [Crossing Multnomah Creek tour](https://thewaterfall.co/#t=1rrn40) to see both drops from eight angles. We reserved you a spot on the bridge. Bring a towel for the walk back.

| **Autumn in the gorge** | **Encascada** |
| --- | --- |
| [![The Multnomah Falls controls above the autumn canopy and stone bridge](docs/postcards/ui.webp)](docs/postcards/ui.webp) | [![The Multnomah Falls entry open in Encascada](docs/media/multnomah/encascada.webp)](docs/media/multnomah/encascada.webp) |

Look up **Multnomah Falls** in Encascada. For the science behind the drop, open **Calculator** and try **Free overfall**. [Take the worksheet for a spin](docs/WATERFALL-CALCULATOR.md).

## A minute at the falls

<a href="https://thewaterfall.co/#p=cwmo43">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="renders/Sanctuary.webp">
    <img src="renders/Hidden-Sanctuary-motion.webp" width="960" alt="Sunlight glitters across the pool under a curtain of water in Hidden Sanctuary. Open this scene.">
  </picture>
</a>

[Open the full still](renders/Sanctuary.webp) · [Inspect the whole gallery](renders/Gallery.webp)

1. Press **F** or open **Tours** to browse the [tour list](docs/CATALOG.md#tours). Hover to preview. Selecting one holds its opening shot. Choose **Play tour** to follow the timing or **Present** to advance with **← →**.
2. **Press 4** for Skip. Drag across the pool. Select **Skip** on the bottom bar to change the stone, spin and angle. Try **3** for a burst of water.
3. **Press B** in midair to freeze and orbit. Scroll to move closer. Advance one 1/120-second tick with **.** and resume with **Space**.
4. **Press J → Copy URL** to share your camera and settings. The share icon also trades [scenes, tours and packs](docs/GUIDE.md#trade-scenes-and-tours) through a link, a file or a GitHub Gist. **C** saves a quick PNG with the scene inside it. [Photo](docs/GUIDE.md#print-a-frozen-frame) on **Shift+P** renders up to 16K. **Shift+C** copies just the image. Wait for **PNG copied**, then paste into chat.

## Design a waterfall

[![Waterfall Designer with a moving survey grid, lip width, flight time and landing handles](docs/studio/waterfall-designer.webp)](https://thewaterfall.co/#p=cwmo43)

Open **Apps → Waterfall Designer**. Try **Profile → Corkscrew**, then change **Ribbons**. The drawings show how the sheet separates. Drag **Lip**, **Waist** or **Landing** in the wireframe and watch the waterfall change. Drag the empty grid to orbit the drawing without moving your scene camera.

Shape the receiving pool in **Explorer → Fluid → Pool & shoreline**. To calm the surface without turning down the falls, lower **Surface swell** here and **Impact impulse** under **Hydrodynamics**.

Look up a waterfall or a lava flow in **Apps → [Encascada](docs/ENCASCADA.md)**. Its 167 articles cover 98 real falls, the rivers that feed them, how waterfalls form and work, and magma and lava. In [Modeling](docs/ENCASCADA.md#modeling), shrink a 10 m fall to fit on a table and see if the water clears a rock shelf. Drag the notch under Niagara until the cap breaks, or lower the sun until a bow stands in the spray. Then load the matching scene.

Rate scenes with one to five stars for the picture, water, camera, sound and more, beside a scene in the library. Rate the apps the same way, beside an app in the **Apps** menu. **Export ratings** copies everything as JSON.

Keep a note about the shot in **Apps → DITT0**. Each preset has one editable document stored in this browser. Your private text stays out of shared links and exports.

The Apps orb glows twice when you earn an achievement, unless you prefer reduced motion. Open **Apps → [ACHIEV~1.EXE](docs/ACHIEVEMENTS.md)** to see what you have unlocked and what is left. Some take one splash. Most take real work with the dam, the lamps, the mixer or the Tour Editor.

## Three ways to see the falls

| [Future Sound of Manchester](https://thewaterfall.co/#t=1il8dp8) | [Neon Current](https://thewaterfall.co/#t=fggje8) | [Prisms of Winter](https://thewaterfall.co/#t=621zfx) |
| --- | --- | --- |
| [![Amber windows over a blue industrial spillway](docs/studio/ancoats.webp)](https://thewaterfall.co/#p=10j8qx8) | [![Sunset over palms and luminous ribbons of water](docs/studio/coast.webp)](https://thewaterfall.co/#p=i6d1ui) | [![Two pairs of sundogs seen through bands of aurora](docs/studio/winter.webp)](https://thewaterfall.co/#p=x6bspp) |
| Follow the spillway upstream for four minutes. Grains cut beats from the waterfall at 96 BPM. | Bend lines around the landscape, then let them dissolve into [Brïn Éo](https://thewaterfall.co/#p=1o6vsp8) and [Fields of Perihelion](https://thewaterfall.co/#p=ns7ac0). | Move two suns, catch a methane double rainbow and watch a moon cross the sky. |

**Drop a [rubber duck](docs/GUIDE.md#drop-a-rubber-duck).** Select **Drop**, choose **Rubber duck** and drag across the pool to toss it. Watch the wake turn it back upright.

**Play with the picture.** Try **Apps → Darkroom → White orchard** for brilliant leaves over deep water. [Compare prints](docs/reviews/DARKROOM-19.md). Use **Apps → Screensavers** to switch a program on or off. In **Apps → Glitch & Bash**, try **Prism edges** and drag the joystick. [See the video devices](docs/VIDEO.md).

**Try a change while the scene runs.** Open [**Apps → Droplets**](docs/GUIDE.md#two-hands-on-the-water) and drag **Waist** to pinch the bead. Open **Apps → SKYYB0X1000** and drag the sun. To play the falling water, switch on **Mixer → Master → Audio** and open **Apps → Grains**. [Explore the instruments](docs/STUDIO-MAP.md) or [follow the light through the waterfall](docs/reviews/FALLING-LIGHT.md).

**Try [Lunar Falls](https://thewaterfall.co/#p=1408fv5).** In **Fluid → Pressure & flight**, change the depth of the exposed water film and watch the spray whiten. [See the frame and the math](docs/reviews/LUNAR-FLIGHT.md).

## Hear the waterfall make music

| **WF-33** | **Field Recorder** |
| --- | --- |
| [![The WF-33 synthesizer with its pad, envelope, filter and output controls over Multnomah Falls](docs/postcards/wf33.webp)](docs/postcards/wf33.webp) | [![The Field Recorder and its recording controls over Multnomah Falls](docs/postcards/field.webp)](docs/postcards/field.webp) |

**The house band takes requests.** In **Apps → WF-33**, choose **Brine** and drag from Pond to Bird. Open **Field Recorder** and put **Glass rain** behind it. Start low and switch on **Audio** on Master to listen. [Try the listening room](docs/audio/README.md) or [make a skipped stone play bass](packages/waterfall-core/src/audio/README.md#make-a-stone-play-bass).

[Living Score](https://thewaterfall.co/#t=h2cw0q) is a nine-scene tour where water, leaves and pigment play the instruments. In the app, choose **Tours → Living Score → Play tour**, then **Mixer → Master → Audio**. In the opening scene, each new patch of green on the rock triggers a low synth note.

[![Wet stone, growing leaves and drifting pigment across nine scenes](docs/media/score.webp)](https://thewaterfall.co/#t=h2cw0q)

[How the scene controls the sound](docs/LIVING-SCORE.md) · [The Rain Camera](docs/rain-camera.md)

## Chase a double rainbow

[![A sunlit spray bow, narrow interference colors and a pale fogbow above an icy pool](renders/After-rain.webp)](https://thewaterfall.co/#t=1iw4ddd)

Start [After Rain](https://thewaterfall.co/#t=1iw4ddd). The red edges of the two arcs face each other. In the second shot, change **Mist drop diameter** to spread the fine bands along the waterfall. Press **Shift+P** to try a [quarter-second exposure](docs/GUIDE.md#print-a-frozen-frame) or inspect a 16K print.

## Play a song through the falls

Play music in another tab. Open **Input → Source**, choose **Tab audio → Share tab audio** and select the tab playing the music. Enable **Share tab audio** in the browser picker. Under **Response**, choose **Whole track**. Leave the simulator’s own sound off if you only want the picture to react.

Use **Depth** for more or less motion. Auto sensitivity follows changes in volume without changing what you hear. [Music controls and examples](docs/GUIDE.md#play-music-from-another-tab) · [Open Hot Master](https://thewaterfall.co/#p=1xqr6i)

**Let the rain play.** Open [**Apps → Sens0R**](docs/audio/SENSOR.md) and map a rain hit to Spray. The ten scene signals work with a song playing or in silence.

## Get close to the water

[![A sheet at the brink, air trapped in maple syrup, a silver pour and two bows in spray](renders/Inside-the-drop.webp)](https://thewaterfall.co/#p=11burg7)

Explore the [Inside the Drop collection](docs/CATALOG.md#inside-the-drop). Start at [the lip](https://thewaterfall.co/#p=11burg7), look for [air bubbles in maple syrup](https://thewaterfall.co/#p=1ooz897), then compare [mercury](https://thewaterfall.co/#p=1uqy4qo) with [sunlight in the spray](https://thewaterfall.co/#p=t80a4h). For your own close shot, press **P**, pin a surface and choose **Macro here**. [Focus and light controls](docs/GUIDE.md#photograph-a-drop)

Use **Loupe** or **7** to magnify a detail without moving the camera. Click to pin, scroll to zoom and use **Split** to compare a held image with moving water. In **Apps → [PHiLTER](docs/PHILTER.md)**, compare ten display treatments against the original.

[![A view of the ibis gate and waterfall from below the pool](docs/studio/dive-gate-23.webp)](https://thewaterfall.co/#scene=1.eJxNUE1rAjEQ_Ssy57hEq22Zo2DpRSil0A_xMLuOm2C6CZPEIuJ_L5tVW-YwvDdfb94a3gyPnnyWxNwlM1qR7EGdYGsPvOyodrwFTJJZFeqZbWsS4HhSzQZmSZEB9QAWua4dR8CJ1gp2Qt_8SlubI-Csml-YT_opAwW82NSYP_gBONbV_O7aCnid-iqVBwWNY5J3SiyA014F1dFLSNZ3gLqa3isIlAwgrKjL5ECB2BAcA84eFcQgdATUZ3WCRNJyAlwPN-eqv7BRcLwoDDdx8v8LyskD7shF7uX4Zl96SMQeyN3MADxBEN8KxzisM1evqB1y8rkxvcNl2fmsdImCNr8_hX-a)

[Go underwater](https://thewaterfall.co/#scene=1.eJxNkD1rxDAMhv9K0awY58t2PBYKN3QotNDhuMGXuImpiYM_Uo6Q_17idCgapOdBvAhd4WKGQc9P72ruY1L-AbjBYFb9Mqu71QPI6JPGrF6dW_7zRZtxiiCLkjTtqd60N24AWTYnf3i1aguyIjU7zXO6360OIPmf-NTxgB03iMqPB10LSqoSK0JbPMK7G8JD_YAsKClbTnnH6orxrhEdYwiLif0EkhLKBGVcNFRUnHMhWgSvBpMCyLImDEGl6EB-KRs0Qm9d_w2SIijvzapsno-TQG6weDd6HUKWy6SCPlfHs0eX-ul4Tw7bd6S5Mt1-AceDZz0) in Hidden Sanctuary or [look up through the arch](https://thewaterfall.co/#scene=1.eJxNUE1rAjEQ_Ssy57hEq22Zo2DpRSil0A_xMLuOm2C6CZPEIuJ_L5tVW-YwvDdfb94a3gyPnnyWxNwlM1qR7EGdYGsPvOyodrwFTJJZFeqZbWsS4HhSzQZmSZEB9QAWua4dR8CJ1gp2Qt_8SlubI-Csml-YT_opAwW82NSYP_gBONbV_O7aCnid-iqVBwWNY5J3SiyA014F1dFLSNZ3gLqa3isIlAwgrKjL5ECB2BAcA84eFcQgdATUZ3WCRNJyAlwPN-eqv7BRcLwoDDdx8v8LyskD7shF7uX4Zl96SMQeyN3MADxBEN8KxzisM1evqB1y8rkxvcNl2fmsdImCNr8_hX-a). Open **Apps → GR1PH4ND → Dive** to adjust height, timing and what the listener hears. [See the camera controls](docs/reviews/WATERLINE-23.md).

## Play the scene with Macros

[**Play Macro Sessions**](https://thewaterfall.co/#t=1vd71rc) to see two controls move together in each of 12 shots. Grab a moving fader and it stays yours for that shot. In **First Draw**, slow the syrup and tighten the coil. In **Twelve Places at Midnight**, **Ring to cloud** scatters a ring of liquid pearls.

Open **Macros** beside **Tours** or press **K**. In Hidden Sanctuary, raise **Discharge** and sweep **Shred** across the middle to break the sheet into streams. With sound on, try **Canopy distance** in the Music section. The bars under **Macro preset** show the exact fader positions. Choosing one moves them together. The panel suits its scene, from masking tape on a mixing desk to brass astrolabes. Press **Look** to choose another or mix one. [Try a pair for each scene](docs/reviews/MACROS.md), [edit a mapping](docs/GUIDE.md#scene-macros) or press **/** to blend two live scenes.

[![Scene macros for Hidden Sanctuary](renders/Scene-macros.png)](https://thewaterfall.co/#p=cwmo43)

## Mix the soundtrack

[![Mixer with the Falls instrument open over Hidden Sanctuary](docs/postcards/mixer.webp)](docs/postcards/mixer.webp)

*We asked the waterfall to hold one note. It’s been six hours.*

[See the full mixer](docs/studio/mixer-25.png) · [Play Dub at Low Water](https://thewaterfall.co/#t=1vpbx2w)

Press **M** for **Mixer** and switch on **Audio** on Master. Select a channel name. Its instrument, linked strip and effects appear in order, with a stereo meter on each header. The same strip follows the instrument in Apps. **Source** restores or silences the generator levels. **Mute** cuts the channel and both sends while keeping the levels. **Solo** isolates a playing channel.

| [Brïn Éo](https://thewaterfall.co/#p=1o6vsp8) | [Dub at Low Water](https://thewaterfall.co/#t=1vpbx2w) |
| --- | --- |
| [![Bows, felt and glass tracing slow overlapping phrases](docs/studio/brin-eo.webp)](https://thewaterfall.co/#p=1o6vsp8) | [![Previewing an insert on a mixer channel](docs/studio/effect-preview.webp)](docs/STUDIO-MAP.md) |
| Listen as three slow phrases drift apart. In **Apps → Brïn Éo**, drag a ridge up for level or right for a longer cycle. For tempo, swing and root pitch, open **Apps → Орбита**. | Raise send **A** for Echo or **B** for Reverb. For just one instrument, choose **Add effect** on its channel. Preview a device before inserting it. |

**Signal path** &nbsp; Instrument → linked channel strip → optional effects. Adjusting the strip in an App also moves the fader in Mixer. Use **Tone** for broad adjustments and **Add effect → Equalizer** for the full spectrum editor. An insert reverb changes just that channel. Send B shares one reverb across several channels.

Rhythmic parts join the scene’s running clock. Natural sounds and sustained notes have room to drift. In Strata and Brïn Éo, choose **Enter → Next bar** before raising the level to bring a layer in on the next downbeat. Try the draggable flower in **Divine Moment of Truth** or follow the interacting rhythms in **BAD MATH**. [Explore the mixer](docs/STUDIO-MAP.md) · [Edit the EQ graph](docs/audio/EQ.md)

## Radio traffic after midnight

| [2815](docs/audio/2815.md) | [APOLLO](docs/audio/APOLLO.md) |
| --- | --- |
| [![A wet street in 2815 with a taxi crossing between luminous buildings](docs/studio/city-playing.webp)](docs/audio/2815.md) | [![APOLLO 11 receiver, radio level, waveform and tape position](docs/studio/apollo-live.webp)](docs/audio/APOLLO.md) |
| Drag along the street for more cars. Drag upward to move them away. The chords drift for up to a minute at a time. | Tune in to 66 minutes of Apollo 11 radio. Run through a full reel in **Flight** or jump between 72 conversations in **Scan**. |

Turn on sound and open either instrument in **Apps**. Mixer opens on **Active**. Each sound app has its own strip. Switch to **All** to bring up a silent instrument. For a long, pitched echo, use **Add effect → [BLKH0LE](docs/audio/BLKH0LE.md)** on one of those strips. Raise **Duck** to let voices cut through.

## Color the river

[![Three strands of bright dye turn at the lip and spread as they reach the pool](docs/dye/travel.webp)](https://thewaterfall.co/#p=10jiv4e)

Open **Apps → [K0LORS](docs/COLOR.md)** or press **G**. The live **Color EQ** opens first. Drag a band up to bring out colors across the image. To color the falls alone, open **Materials** and choose **Waterfall**. Move **Hue shift** or pick a swatch to color just the falling sheet. Hold **Locate** to see its reach. **P** samples the image with the [Probe](docs/PROBE.md).

[![K0LORS material swatches, strength, brightness, saturation, hue and color plane](docs/studio/kolors.webp)](docs/COLOR.md)

In **Apps → Chroma Flow**, release [dye in the river](docs/DYE.md). A material edit colors the entire selected surface. Dye travels with the current.

## Follow a drop

[![The river upstream, the translucent lip from the side and the mist where the water lands](renders/River-to-pool.webp)](https://thewaterfall.co/#p=dx9o7b)

[The Last Bend](https://thewaterfall.co/#p=dx9o7b) → [Clear Over the Lip](https://thewaterfall.co/#p=p4ul1e) → [In the White Room](https://thewaterfall.co/#p=1ca8sav) → [The Downstream Side](https://thewaterfall.co/#p=fhmmmj)

In **Fluid → Upstream river**, link the river to the fall or set its current independently. Under **Whitewater**, lower the aeration to see through the crest. Bring it back up and watch the strands separate into foam. **Shift+M** opens the equations behind the motion. **P** samples the image and the surface beneath the pointer.

## Pick a world

Select a screenshot to play its tour. Each caption opens the individual scene.

| [The Grand Tour](https://thewaterfall.co/#t=prot2o) | [Cloud Terraces](https://thewaterfall.co/#t=129cgih) |
| --- | --- |
| [![A blue planet rises over the canopy and a narrow waterfall](renders/Earth.webp)](https://thewaterfall.co/#t=prot2o) | [![A vine-covered gate frames a forest waterfall](renders/Orchid-gate.webp)](https://thewaterfall.co/#t=129cgih) |
| [Earth · The Blue Hour](https://thewaterfall.co/#p=speku7) · Eight planetary skies. | [Orchid Gate](https://thewaterfall.co/#p=v8nce9) · Mist catches the stepped stone. |
| **[Neon Runoff](https://thewaterfall.co/#t=efon7h)** | **[Second Shift](https://thewaterfall.co/#t=knkw0d)** |
| [![Green outfalls cross in a brightly lit city canal](renders/Rain-debt.webp)](https://thewaterfall.co/#t=efon7h) | [![Lamplit windows over a steel spillway in the mountains](renders/Flood-control.webp)](https://thewaterfall.co/#t=knkw0d) |
| [Rain Debt](https://thewaterfall.co/#p=1drzqxk) · Tune the outfalls and barrel fires. | [Flood Control Room](https://thewaterfall.co/#p=l6hqt) · Set the windows against the rain. |

Prefer real landmarks? Visit [Niagara](https://thewaterfall.co/#p=ocj9xr), [Victoria Falls](https://thewaterfall.co/#p=1eppvb6) and [Multnomah Falls](https://thewaterfall.co/#p=1qbu8ls) on [Twenty falls](https://thewaterfall.co/#t=ltve3a). These are hand-built interpretations at simulator scale. The [Impossible atlas](https://thewaterfall.co/#t=q5wv1b) takes the same tools into the Grand Canyon and beyond.

## Change the liquid

[![Four connected columns of amber, maple syrup over the rim, honey strands and a single dark molasses thread](renders/Sugar-house.webp)](https://thewaterfall.co/#t=miaotl)

[Play Sugar House](https://thewaterfall.co/#t=miaotl) or start with [Maple After Rain](https://thewaterfall.co/#p=1l4doxy). Open **Apps → Walker House** to change temperature, stretch, sheen and landing coils, then try the same pour with [honey](https://thewaterfall.co/#p=vfmdk9) or [molasses](https://thewaterfall.co/#p=1xu5r64). The [syrup notes](docs/SYRUP.md) explain the optical and viscosity references. **Apps → Liquid Love** blends any two of 17 materials.

## Perform a scene

[![The A/B fader below two live falls with the editing panel on the right](renders/Crossfader.webp)](https://thewaterfall.co/#t=5bwk7j)

- **Press /** to mix two scenes. Pick the ends, drag between them, swap sides or loop a throw. Hold **Morph to** in the library to audition transition settings.
- **Search for a setting** in [Explorer](docs/PARAMETERS.md#explorer), or press **N** to open it. Results show the path. Pin favorites or click a numeric readout to type an exact value.
- **Animate a slider** with any of four LFOs. Hold a routing letter for amount and range. Choose **Apps → Input** for a playing tab, a microphone, a local track or water impacts.
- **For very quiet input try [Signal Check](https://thewaterfall.co/#p=10nt399)**. Start a track in another tab and choose **Tab audio**. Enable **Share tab audio** in the browser picker. For louder music, try **Loud playback**. [Six visualizer scenes](docs/GUIDE.md#pick-a-response) show what to look for.
- **Record the result** with **V** or arm [replay with stereo sound](docs/reviews/REPLAY-19.md) with **U** before throwing. [Save, remix and export](docs/GUIDE.md#save-and-remix) covers scene links, JSON, PNG, WebM, GIF and animated PNG.

## Suspend the water

[![Four views of liquid lenses, from a clear drop in a green gorge to soap bubbles beside a fractal](renders/Weightless.webp)](https://thewaterfall.co/#t=1nc6c3q)

[Weightless Records](https://thewaterfall.co/#t=1nc6c3q) is a sequence of imaginary record covers. In [Nickel Orchard](https://thewaterfall.co/#p=16l4gbg), watch the necks between the silver drops stretch and part. Open **Fluid → Suspended spheres** for placement, motion, surface tension and refraction. [Try the eight recipes](docs/GUIDE.md#suspend-a-liquid-lens)

## After dark

[![Julia spirals, Mandelbrot filaments and the Burning Ship distort five views of the falls](renders/Julia.webp)](https://thewaterfall.co/#t=pmtuxe)

[Julia After Rain](https://thewaterfall.co/#t=pmtuxe) uses the fractal controls directly. Start in [A Vein of Glass](https://thewaterfall.co/#p=gibyr), open **Render → Julia set**, and move the trap width, rotation and light. The demoscene selector can stay off.

[![An aquarium, a ringed planet, a city of lit windows, tesseracts, soap bubbles and interference patterns](renders/Idle-time.webp)](https://thewaterfall.co/#t=zngjj4)

[Idle Time](https://thewaterfall.co/#t=zngjj4) runs eight screensaver studies. [Worlds on a Wire](https://thewaterfall.co/#t=weotl3) visits the early 3D web. [Disk Two](https://thewaterfall.co/#t=140cx1i) goes back to adventure games, checkerboards and early CGI. Finish with the slow sound design of [Environments](https://thewaterfall.co/#t=avv74b) or the [Committees of Manitoba](https://thewaterfall.co/#t=1q35x5v).

## Run locally

With Node.js 20 or newer and npm installed, start the development server from the repository root.

```sh
npm ci --ignore-scripts
npm run play
```

Open [127.0.0.1:5173](http://127.0.0.1:5173/). For the self-contained edition, run `npm run build` and open `dist/offline.html` in a WebGPU browser. No remote asset service or sign-in is required. The public build checks for updates while visible. **?** shows the running version.

Some browsers can lose track of the current History when you reload a local file. Look in [Earlier sessions](docs/HISTORY.md#earlier-sessions) for your edits. To keep a separate copy, [export the scene](docs/GUIDE.md#save-and-remix) before reloading.

The [SDK examples](examples/README.md#sdk-examples) build separately and run without WebGPU. In [Gradient Press](examples/controls/README.md), choose **Lagoon** and **Copy CSS**. Paste the gradient into **Ideas** in [Daybook](examples/notes/README.md), then use **Undo** and **Redo** to watch the line disappear and return.

To tune the simulator, edit the [JSON configuration](packages/waterfall-core/src/sim/config/README.md). Change the starting flow in `water.json` or adjust spray for Hidden Sanctuary in `scenes.json`. See [Apps configuration](packages/waterfall-core/src/ui/config/README.md) to edit app names, search words, menu order and slider groups.

## Try the SDK examples

Serve `dist/` after `npm run build` and open `/examples/`. Choose CalculatorSimulator, MapSimulator or 4XSimulator, or explore the smaller examples. Each app has its own address, such as `/examples/calculatorsimulator/`. The [SDK guide](docs/architecture/SDK-PLAN.md#supply-a-release) lists the routes.

Run `npm run test:pages` to open every example using only the files in `dist/site.json`. The examples stay separate from `dist/offline.html`.

## Inside the engine

| **Sens0R** | **Agate** |
| --- | --- |
| [![The Sens0R mapping window over Multnomah Falls](docs/postcards/sensor.webp)](docs/postcards/sensor.webp) | [![Agate rhythm controls over Multnomah Falls](docs/postcards/agate.webp)](docs/postcards/agate.webp) |

**Backstage passes** &nbsp; [Source tour](packages/waterfall-core/src/README.md) · [Sound processors](packages/waterfall-core/src/audio/README.md) · [Graphics](packages/waterfall-core/src/gpu/README.md) · [Build](build/README.md) · [Tests](tests/README.md) · [Artwork](packages/waterfall-core/public/README.md) · [Renders](renders/README.md) · [Reports](reports/README.md) · [Analytics](analytics/README.md)

A 120 Hz simulation drives contacts, droplets and transported flow. WebGPU compute evolves the pool height field. The renderer combines refracted light, Fresnel reflection, depth-dependent absorption, several scales of surface detail, and foam at the landing zone. Three.js supplies scene geometry and spatial math. Lit supplies reusable control panels.

The falling sheet is a parameterized flow model. The pool solves surface waves. [Fidelity limits](docs/FEATURES.md#fidelity-and-validation-limits) explain the approximations, including screen-space optics and what resets on replay.

[Documentation](docs/README.md) · [Guiding principles](docs/PRINCIPLES.md) · [Architecture](docs/architecture/README.md) · [Audio code map](packages/waterfall-core/src/audio/README.md) · [Performance](docs/PERFORMANCE.md) · [Release plan](docs/release/ROADMAP.md) · [Scene review](docs/reviews/CATALOG-14.md)

Run `npm run check`, `npm run lint`, `npm test` and `npm run test:browser`. Browser checks use a fresh Chrome profile. Run `npm run catalog` after changing scenes or tours, and `npm run pictures` after a change to a scene or to how scenes are drawn. It needs Chrome and a graphics card, and draws only what is outdated. [Verification instructions](docs/GUIDE.md#verification) list focused tests.

## Publishing thewaterfall.co

Local builds and the offline edition omit analytics. For the official site, copy the release files listed in `dist/site.json` into the Pages staging directory with its `CNAME`. Before staging the Git commit, run this from the source checkout with `PAGES_DIR` pointing to that directory.

```sh
node --env-file=/path/outside/repo/waterfall-pages.env build/pages-analytics.mjs "$PAGES_DIR"
```

The local file contains one line, `CLOUDFLARE_ANALYTICS_TOKEN=<site ID from the Web Analytics snippet>`. Use the public site ID only. Keep the file outside both checkouts. The command updates only the staged `index.html`. Review the diff and publish the usual `gh-pages` commit. The ID is public in that branch and its copies. The browser loads the beacon only on the official HTTPS domain and its www alias.

Use **Help → Credits → Analytics** to choose **Off**, **Standard** (the default) or **Extended** (when the Worker is configured). Extended shares new star ratings, favorites, scene choices, app launches, tours and activity. Saved collections stay local. Reload after switching to or from Off to update the Web Analytics beacon. See [simulator analytics and verification](analytics/README.md) for the optional Worker, privacy controls and test procedure.

## License

**Help → Changes** shows recent updates beside the version number. **Help → Credits** links to the project license and third-party notices. Meet the [Waterfall Co. staff](CREDITS.md).

WaterfallSim is licensed under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). Bundled libraries, recordings, textures and other third-party assets retain their own terms. See [third-party notices and credits](packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt).
