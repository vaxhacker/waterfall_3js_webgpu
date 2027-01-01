# Sweet wine and high water

[Play](https://thewaterfall.co/) · [Studio map](../STUDIO-MAP.md) · [Listen to Sweet wine through Cathedral](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/main/docs/audio/sweet-wine-cathedral.mp3) · [Release checklist](../release/STUDIO-CHECKLIST.md)

## Close a waterfall

Open [Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43) and choose **Apps → HEADWORKS**. Select **Rotterdam · isolation**. As the gate descends, watch the top of the curtain tear away. The pool still receives the water in the air. Wait for **Arrival** to reach zero, then choose **IJssel · flood release**. A new front drops through empty air before the pool rises.

![HEADWORKS gate section, storage and discharge history](studio-27/headworks-900.png)

Drag the orange handle or use the arrow keys to move the target. The solid gate takes time to catch up. **Supply** changes the existing river feed. **Gate travel** sets the actuator speed. **Spillway width** opens a second path over the crest. **Outlet width** changes how quickly the receiving pool drains. With a hard floor, the arriving volume feeds the floor instead.

These six frames show the same uninterrupted run with a fast gate, no spillway and a 50 m² reservoir. **Release** measures the lip, **arrival** the impact. Both are in cubic metres per second.

| Open | Closing | Storing |
| --- | --- | --- |
| ![Running at normal supply](studio-27/hydro-0-open.webp) | ![The last water separates from the crest](studio-27/hydro-0-closing.webp) | ![Bare rock behind a drained curtain](studio-27/hydro-0-stored.webp) |
| 10.93 release · 10.39 arrival | 0 release · 10.71 arrival | 0 release · 0 arrival |
| **Reopening** | **Surge** | **Draining** |
| ![A new front starts to descend](studio-27/hydro-0-release.webp) | ![Water strikes the pool again](studio-27/hydro-0-surge.webp) | ![Full pool continuing to drain](studio-27/hydro-0-high.webp) |
| 24 release · 0 arrival | 23.75 release · 24 arrival | 15.13 release · 15.98 arrival |

### Where the water goes

The two stores follow **change in volume = inflow − outflow** over each simulation step. The lip passes up to 24 m³/s. The upstream bypass activates at 2.20 m and excess pool water drains over the bank at 1.40 m. Reducing either area keeps the stored volume and releases any excess. See the [level-pool equations](https://www.hec.usace.army.mil/confluence/hmsdocs/hmstrm/reservoir-modeling/reservoir-modeling-concepts-and-equations) and [sluice-gate reference](https://www.hec.usace.army.mil/confluence/rasdocs/ras1dtechref/6.2/modeling-gated-spillways-weirs-and-drop-structures/hydraulic-computations-through-gated-spillways/sluice-gate).

For opening *a*, width *b*, head *H* and gravity *g*, the [gate calculation](../../packages/waterfall-core/src/sim/headworks-design.ts) limits the contracted jet *Cd b a √(2gH)* by the free crest *b √g (2H/3)³ᐟ²*. The simulator smooths the transition within 8% of equal capacity and eases entrance losses as a low-coefficient gate clears the water. This keeps increasing lift from reducing flow at fixed head. Sixteen [transit stations](../../packages/waterfall-core/src/sim/transit-tube.ts) carry the release history through the fall. The pool keeps a separate outlet.

The meter tracks bulk water before artistic pulsation, spray, ice, evaporation and surface animation. A tide offsets the visible waterline. Holding or reversing the fall suspends forward metering. **Save JSON** and **Copy URL** preserve both stores, actuator position and water in flight. The station names evoke Dutch water management. The model uses simplified geometry and has no site calibration.

## Mix four liquids

Open **Apps → Liquid Love** and select **Prism tide**. Drag across the beaker to change the proportion of B. Drag vertically for marbling. The outer rails add C and D. The inlet readings show millilitres and each ingredient’s share of the whole batch. Adjust **Viscosity** under **Liquid A** and watch the blended viscosity below the glass.

![Prism tide with Liquid A and Flow & blend controls directly below the beaker and four inlets](studio-27/prism-tide-900.png)

| Prism tide | Maple cream | Ember glass |
| --- | --- | --- |
| ![Water, Plasma, Oil and Kool-Aid](studio-27/scene-0-prism.webp) | ![Maple syrup, Honey, Water and glue](studio-27/scene-0-maple.webp) | ![Magma, Liquid metal, Oil and Plasma](studio-27/scene-0-ember.webp) |

The base always totals 100 mL. Each extra inlet can add up to 200 mL. The model uses volume-weighted density, log viscosity and a Lorentz–Lorenz approximation for refractive index. The extra drag and cohesion terms respond to pairs of **different** ingredients. Splitting the same ingredient between wells creates no extra interface. **Live equations** shows the fractions and contact factor. The beaker illustrates the current recipe. It does not model chemical reactions or fluid compatibility.

## Hear a phrase across the valley

Enable audio and open **Apps → SCRIPTURE**. Choose **Single**, **Sweet wine** and **Cathedral**. Raise **Level** to hear the next phrase. The voice stays close as the delay ducks beneath each word. **Bloom** and **Tail** let the returns rise and fade when the reader stops. The two delay times can be set independently.

[Original recording](../../packages/waterfall-core/public/audio/scripture/sweet-wine.mp3) · [12-second stereo render](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/main/docs/audio/sweet-wine-cathedral.mp3) · [Cut sheet and reader credits](../audio/SCRIPTURE.md)

![The source clock highlights the word drop in both the letter grid and caption](studio-27/scripture-reading.png)

**APOLLO** has a separate [Apollo 8 · Genesis](../audio/APOLLO.md#apollo-8--christmas-eve-1968) recording with six cues. Apollo 11 keeps its existing rotation.

## On the desk

The two keycaps on **∞** switch between Slipstream and Night Swim. The 32-step ruler follows the existing swing and half, normal or double speed. The original decals are a racing loop and a waterfall at sunset.

![The infinity break looper with two keys and the running waveform](studio-27/infinity-900.png)

In **2815**, water falls from the rooftop garden into the avenue and reflects on the wet road. The background is painted once. The traffic stays on its own moving layer.

![Current 2815 view with a stepped waterfall on the avenue](../studio/city-playing.webp)

The Mixer reuses the Waterfall Co. seal from Credits. The brass plate shrinks to the seal and finally disappears if space runs out. The tape, meters and faders keep their positions.

![Mixer with the maker’s plate and falling water engravings](studio-27/mixer-after-desktop.png)

## What we checked

- [Hydraulics](../../tests/headworks.test.mjs) covers an hour of changing conditions at 120 steps per second, with the bulk balance within one millilitre. Other cases include a full pool at 187 m², zero crossings under modulation, changing gravity, hard-floor transfer, photos and resuming a saved surge.
- [Liquid Love](../../tests/liquid-studio.test.mjs) checks ingredient splits and the viscosity response. [Shader readbacks](../../tests/liquid-phases.test.mjs) sample the actual mixture functions at 1,024 points. In two earlier water and Water/Honey runs with C and D off, 336 intermediate and final texture comparisons matched the previous path byte for byte.
- On Mesa llvmpipe 25.2.8 with two worker threads, Hidden Sanctuary at 480 × 270 took about 1% longer with the extra inlets empty in the warm comparison. In a separate moving-camera sweep, median frame time rose from 819 ms with Water and Honey to 923 ms with Oil and Magma added. These are software measurements. Different materials also change the shading and geometry. They do not predict frame rate on a laptop or discrete GPU.
- Chrome exercised all 24 captions at 11 widths, including reduced motion and the spoken highlight. The [recording tests](../../tests/scripture-render.mjs) decode the actual audio. Changing ∞ from a search result keeps keyboard focus on the selected key. The desk retained control positions in 200 before-and-after comparisons. Physical touch and GPU checks remain open.
