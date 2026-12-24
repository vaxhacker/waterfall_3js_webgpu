# WaterfallSim field guide

[Play](https://thewaterfall.co/) · [Browse scenes and tours](CATALOG.md) · [Run locally](GUIDE.md#run-locally) · [Project home](../README.md)

## Make something

| I want to… | Start here |
| --- | --- |
| Shape a waterfall | [First changes](GUIDE.md#shaping-the-water) · [Waterfall designer](GUIDE.md#design-your-own-fall) · [Droplets](DROPLETS.md) · [Foam](WHITEWATER.md) · [Fog, mist and embers](DRYFT.md) · [Hanging orbs](SPHERES.md) |
| Change the picture | [Video devices](VIDEO.md) · [Color](COLOR.md) · [Eyedropper](PROBE.md) · [Light and motion](LIGHTS-AND-MOTION.md) · [Moonbeamz](MOONBEAMZ.md) |
| Put on a show | [Tour builder](GUIDE.md#build-a-tour) · [Titles](GUIDE.md#open-a-tour-with-a-title) · [Scene macros](GUIDE.md#scene-macros) · [Mix two scenes](GUIDE.md#mix-two-scenes-by-hand) · [Match cuts](MATCH-CUTS.md) |
| Stream it | [ON AIR](TWITCH.md) |
| Make music | [Sound](GUIDE.md#score-a-scene) · [Instrument windows](STUDIO-MAP.md) · [Mixer](GUIDE.md#mix-the-channels) · [Audio input](audio/INPUT.md) |
| Animate a setting | [Modulation](GUIDE.md#move-a-slider-automatically) · [Impact and audio routing](GUIDE.md#route-audio-and-water-impacts) |
| Find a setting or reset an edit | [Explorer](PARAMETERS.md#explorer) · [Try the rainbow example](ENCASCADA.md#move-the-sun-from-the-book-to-the-scene) |
| Type commands or write your own | [WaterfallLISP](LISP.md) |
| Let an AI agent in the browser work the simulator | [WebMCP](WEBMCP.md) |
| Undo, or go back to an earlier version | [History](HISTORY.md) |
| See what you have unlocked | [Achievements](ACHIEVEMENTS.md) |
| Read about waterfalls | [Encascada](ENCASCADA.md) · [World falls](GUIDE.md#world-falls) |
| See what went wrong | [Event Viewer](EVENTS.md) |
| Share a result | [URLs, images and video](GUIDE.md#save-and-remix) · [All controls](GUIDE.md#controls) |

## Look under the hood

- [Architecture](architecture/README.md) follows a frame, a scene change, a saved file and an audio signal through the code, with diagrams.
- [Add a feature](architecture/EXTENDING.md) lists every place to edit for a setting, an app, an instrument or an object in the scene.
- [What to improve](architecture/LIBRARIES.md) says what slows new features down, and which parts could become libraries.
- [Feature checklist](FEATURES.md) covers what's implemented and where the physics uses approximations.
- [Performance](PERFORMANCE.md) and [scene handoffs](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/SCENE-PERFORMANCE.md) describe the measurements and their limits.
- [Design principles](UX-PRINCIPLES.md) and [finding controls](PARAMETERS.md) explain where settings belong.
- [Art direction](reviews/ART-DIRECTION.md), [opening shots](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/JURY.md) and [scene comparisons](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/SCENES.md) document visual changes. [See asset credits](../public/THIRD-PARTY-NOTICES.txt).

## Follow the release

[Roadmap](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/ROADMAP.md) · [Studio checklist](release/STUDIO-CHECKLIST.md) · [Scene-by-scene review](reviews/CATALOG-14.md) · [Test audit](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/TEST-AUDIT-14.md) · [Release checks](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/RELEASE-CHECKLIST.md) · [Run the tests](GUIDE.md#verification)
