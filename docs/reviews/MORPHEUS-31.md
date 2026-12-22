# Morpheus and the bottom toolbar

[Play WaterfallSim](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Tour Editor](../GUIDE.md#build-a-tour) · [Studio map](../STUDIO-MAP.md)

## Shape one transition

Open **Tours → Living Score → Edit tour**. Select the outgoing scene and set its transition to **Cascade morph**. Try **Prism rush**, turn **Warp** down a step and increase **Lens delay**. The name changes to **Custom** as soon as you edit the preset.

![Morpheus set to a four-second cascade with a late lens and a bright ripple field](studio-31/morpheus.webp)

- Drag across the graph to set the editor’s playhead. **Play tour** starts there. Dragging by itself leaves the saved cue unchanged.
- The horizontal axis spans **Out + In**. The orange mark is the handoff. Adjust **Balance** to move it while keeping the total time fixed.
- The solid lines show how far each group of controls has moved toward its destination. In Cascade morph, water leads, light follows and the lens moves last. **Soft morph** moves them together.
- The fine lines show a reference waterfall. **Blend bias** moves the join earlier or later. **Feather** changes the overlap. **Water reveal** brings bright spray in ahead of the banks. The live renderer uses the actual scene materials and luminance.
- Selecting a shape changes only this cue’s blend. Its duration, delay, volume and camera move stay put. **↺** restores the shape controls, including the delay. Use **Save** for the browser shelf or **JSON** for an external copy.

A final cue in a non-looping tour has no destination. Its scope says **Exit off**. Add another scene or enable **Loop** to connect the exit.

## Play the water

From Preview 32, hold a bottom tool to select it and open its instrument. A tap selects it. Turn the dials or drag the graph. Close the panel to keep the tool ready, or go straight to the water. Numbers select tools without opening a panel.

| Tool | Across the graph | Up the graph | What to try |
| --- | --- | --- | --- |
| **1 · Orbit** | Azimuth | Elevation | Drag the orange camera, then change distance. |
| **2 · Pour** | Cone angle | Nozzle height | Pick **Lotus** and drag to place a fountain. |
| **3 · Splash** | Fan width | Vertical lift | Turn **Spray arc** down and rotate the burst with **Spray bearing**. |
| **4 · Skip** | English | Spin | Pick **Disc**, add spin and drag sideways to turn the wake. |
| **5 · Drop** | Object radius | Release height | Choose **Rubber duck**, then flick it across the pool. **Stick** has separate controls for heat and steam. |

| Pour | Splash |
| --- | --- |
| ![Lotus jets from the adjustable Pour nozzle](studio-31/pour.webp) | ![A ring of jets and its spray bearing in Splash](studio-31/splash.webp) |
| **Skip** | **Drop** |
| ![Stone flight over a level pool with right English](studio-31/skip.webp) | ![A rubber duck and an elapsed time plot in Drop](studio-31/drop.webp) |

**Loupe** controls the viewing lens and reference frame. Press **7** to toggle the lens. The speed readout opens **Time scale**. Pause and single step work directly.

### Reading the instruments

The nozzle and splash displays sample the simulation’s launch velocities and droplet radii with their own random state. Each plot shows a sample of the spray. The scene continues to simulate wind, viscosity, irregular water and collisions. Skip uses the stone’s lift, spin and steering on a level pool. Drop shows the gravity-only time to fall through the release height, √(2h/g), with points every 100 ms. The diagrams never throw objects, add water or advance the simulation clock.

## One pool, two flows

Open either image in WaterfallSim. Both use the same camera and 42 m pool. Only **Flow rate** changes.

| 0 m³/s · Basin alone | 13 m³/s · Falls running |
| --- | --- |
| [![Still basin below a mossy ledge](studio-31/basin.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJw1jsFugzAYg19lsnb8iZIACfxPsHuPVQ8ZpG3ULKAQxqpq7z6BNPlk-bPlMz7COPr0dnJpKKvLT9AL71_hB6wIc1zTzYOlUJrw6ZaQwI0mTLNPId3AmjD6udzBtWh3JD1OxeUCVkITls3HuPdlSxjWnH0q__Yapw0sf-mF4vLNF_C5kkIr0nteKdH0F8LTbeBKCtVaaXtTa2P7puuNIcyhDPdjznTS2K6RnbbWdl1LyG4M6wJWtTAEt5YJfHVx8YQhTsMDLAku5_Dt4vFCHjqQyx86bE8g) | [![Water breaks into mist at the same pool](studio-31/falls.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJw1js2OgyAcxF9lM9njXwKogDzB3ntsemCVWlKKBnHdpum7bzTZzGmS33yc8RWGwaePk0t9WV1-gl74fIRfWEGY45pGD8uZkIRvt4QE20jCNPsU0ggrCYOfyw22Zu2OpPupuFxgBZOEZfMx7nneEvo1Z5_Kv73GaYMV9ZteKC6PvsCeK86kILkDlWBNdyE83QZbcSZazXWnaql015hOKcIcSn87-pThSpuGG6m1NqYlZDeEddkHmCK4tUywVxcXT-jj1N9hOcHlHH7c_vBN_NCBXP4Af-5PVA) |

1. Keep **Hard floor** and **HEADWORKS** off for this comparison. Open **Simulation → Fluid → Pool & shoreline**.
2. Set **Pool span** to 42 m, **Bank opening** to 2×, **Start of widening** to 1.2 m and **Basin depth** to 3.5 m.
3. For a calm foreground, set **Surface swell** to 0.05× and **Current** to 0.05 m/s. In **Fluid → Hydrodynamics**, set **Impact impulse** to 0.12×.
4. In **Apps → Waterfall Designer**, move **Flow rate** between 0 and 13 m³/s. Let the spray settle before judging the result.

**K0LORS → Materials** lets you tint **Waterfall** and **Pool & river** separately. The two parts still share liquid properties and gravity. The pool still receives impacts.

## Find Sun

The larger waterfall orb opens Apps. Search for **SunO)))**. The face and three arcs also appear in the menu row and live preview.

![Sun device with the same face on the title bar and faceplate](studio-31/sun.webp)
