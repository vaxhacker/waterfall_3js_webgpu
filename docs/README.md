# WaterfallSim field guide

*You can spend five minutes crossing the bridge or two hours adjusting the mist under it. Both count as a walk.*

[Play](https://thewaterfall.co/) · [Browse scenes and tours](CATALOG.md) · [Run locally](GUIDE.md#run-locally) · [Project home](../README.md)

[![Benson Bridge over the lower fall in the autumn gorge at Multnomah](postcards/bridge.webp)](https://thewaterfall.co/#p=1qbu8ls)

Open [Multnomah Falls](https://thewaterfall.co/#p=1qbu8ls) and look for the bridge between the two drops. In [Explorer](PARAMETERS.md#explorer), search for **Footbridge**. Choose **None** to see the pool behind the arch. [Save a link to that view](GUIDE.md#save-and-remix), then choose **Concrete arch** to put the bridge back.

| Try an example | Where to start |
| --- | --- |
| Open a file in WaterfallSim | [Scene and tour files](examples/README.md) let you change the season or inspect the bridge supports. |
| Run a small app locally | [SDK examples](../examples/README.md#sdk-examples) include a gradient editor, a notebook, a controller tester and a mixer. |
| Build with the simulator | [Studio examples](../examples/README.md#studio-examples) show how to draw a waterfall, process video and add tools to Apps. |

## Pick a window

| **Waterfall Designer** | **Encascada** |
| --- | --- |
| [![The moving grid and handles of Waterfall Designer](studio/waterfall-designer.webp)](studio/waterfall-designer.webp) | [![The Multnomah Falls entry open in Encascada](media/multnomah/encascada.webp)](media/multnomah/encascada.webp) |

**Explore** &nbsp; [architecture](architecture/README.md) · [audio](audio/README.md) · [dye](dye/README.md) · [scene files](examples/README.md) · [field-recorder](field-recorder/README.md) · [forge](forge/README.md) · [media](media/README.md) · [notes](notes/README.md) · [postcards](postcards/README.md) · [release](release/README.md) · [reviews](reviews/README.md) · [studio](studio/README.md)

## Make something

| I want to… | Start here |
| --- | --- |
| Shape a waterfall | [First changes](GUIDE.md#shaping-the-water) · [Waterfall designer](GUIDE.md#design-your-own-fall) · [Droplets](DROPLETS.md) · [Surface tension](TENSION.md) · [Foam](WHITEWATER.md) · [Fog, mist and embers](DRYFT.md) · [Hanging orbs](SPHERES.md) |
| Place deer, trees, mushrooms and spheres | [PLACER maps and controls](PLACER.md) |
| Change the picture | [Video devices](VIDEO.md) · [Color](COLOR.md) · [Eyedropper](PROBE.md) · [Light and motion](LIGHTS-AND-MOTION.md) · [Moonbeamz](MOONBEAMZ.md) |
| Put on a show | [Tour builder](GUIDE.md#build-a-tour) · [Titles](GUIDE.md#open-a-tour-with-a-title) · [Scene macros](GUIDE.md#scene-macros) · [Mix two scenes](GUIDE.md#mix-two-scenes-by-hand) · [Match cuts](MATCH-CUTS.md) |
| Stream it | [ON AIR](TWITCH.md) |
| Make music | [Sound](GUIDE.md#score-a-scene) · [Instrument windows](STUDIO-MAP.md) · [Mixer](GUIDE.md#mix-the-channels) · [Audio input](audio/INPUT.md) |
| Animate a setting | [Modulation](GUIDE.md#move-a-slider-automatically) · [Impact and audio routing](GUIDE.md#route-audio-and-water-impacts) |
| Find a setting or reset an edit | [Explorer](PARAMETERS.md#explorer) · [Try the rainbow example](ENCASCADA.md#move-the-sun-from-the-book-to-the-scene) |
| Type commands or write your own | [WaterfallScript](WATERFALLSCRIPT.md) |
| Let an AI agent in the browser work the simulator | [WebMCP](WEBMCP.md) |
| Undo, or go back to an earlier version | [History](HISTORY.md) |
| See what you have unlocked | [Achievements](ACHIEVEMENTS.md) |
| Read about waterfalls | [Encascada](ENCASCADA.md) · [Encascada calculator](WATERFALL-CALCULATOR.md) · [World falls](GUIDE.md#world-falls) |
| See what went wrong | [Event Viewer](EVENTS.md) |
| Share a result | [URLs, images and video](GUIDE.md#save-and-remix) · [All controls](GUIDE.md#controls) |

## Look under the hood

- [Guiding principles](PRINCIPLES.md) explain how to make a waterfall you can play, from the first gesture to the audio and graphics engines.
- [Audio code map](../packages/waterfall-core/src/audio/README.md) lists the files and focused tests for each sound task.
- [Architecture](architecture/README.md) follows a frame, a scene change, a saved file and an audio signal through the code, with diagrams.
- [Add a feature](architecture/EXTENDING.md) lists every place to edit for a setting, an app, an instrument or an object in the scene.
- [What to improve](architecture/LIBRARIES.md) says what slows new features down, and which parts could become libraries.
- [Feature checklist](FEATURES.md) covers what's implemented and where the physics uses approximations.
- [Performance](PERFORMANCE.md) and [scene handoffs](reviews/SCENE-PERFORMANCE.md) describe the measurements and their limits.
- [UI design guide](UI-DESIGN.md) shows how to lay out an instrument, with measured examples and a [visual review of every Apps entry](reviews/ui-atlas/README.md).
- [UX principles](UX-PRINCIPLES.md) and [finding controls](PARAMETERS.md) explain where settings belong.
- [Art direction](reviews/ART-DIRECTION.md), [opening shots](reviews/JURY.md) and [scene comparisons](reviews/SCENES.md) document visual changes. [See asset credits](../packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt).

## Follow the release

[Roadmap](release/ROADMAP.md) · [Studio checklist](release/STUDIO-CHECKLIST.md) · [Scene-by-scene review](reviews/CATALOG-14.md) · [Test audit](reviews/TEST-AUDIT-14.md) · [Release checks](release/RELEASE-CHECKLIST.md) · [Run the tests](GUIDE.md#verification)

---

[Postcards](postcards/README.md) · [WaterfallSim](../README.md)
