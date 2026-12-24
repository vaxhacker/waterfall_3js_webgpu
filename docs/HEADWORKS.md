# HEADWORKS

A gate at the top of the fall. Use it to share the water between the fall and a bypass, or to hold it back and let it go in one surge.

## Split the water

Open [Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43), choose **Apps → HEADWORKS** and move the orange handle. The first gate edit turns the model on. Watch the **Measured** position catch up to the **Target**. Release changes first. The pool keeps receiving the water already in the air.

![HEADWORKS with a flow divider, target, measured gate, release, downstream arrival and bypass](studio/headworks.webp)

**Flow divider** splits the metered water between the falls and a bypass. The gate travels 2.20 m. With the spillway closed, halfway routes half of the metered feed over the lip. Bypassed water leaves the simulated basin. The bypass has a meter in the diagram and no separate 3D channel.

| Closed | Quarter | Half | Three quarters | Full |
|---|---|---|---|---|
| ![Bare rock face](studio/gate-closed.webp) | ![Separate ribbons of water](studio/gate-quarter.webp) | ![The curtain widens](studio/gate-half.webp) | ![Streamers join across the cliff](studio/gate-three-quarters.webp) | ![Full curtain and impact spray](studio/gate-full.webp) |
| 0.00 m | 0.55 m | 1.10 m | 1.65 m | 2.20 m |
| 0.00 m³/s | 3.40 m³/s | 6.80 m³/s | 10.20 m³/s | 13.60 m³/s |

These frames come from one WebGPU run with a fixed camera and 13.6 m³/s supply. The gate closed for 19 seconds, then advanced every four seconds. The readout is rounded to two decimals. On a phone the gate [fits the same window](studio/headworks-phone.webp).

## Close a waterfall

**Sluice gate** stores water upstream. Select **Rotterdam · isolation**. As the gate descends, watch the top of the curtain tear away. The pool still receives the water in the air. Wait for **Arrival** to reach zero, then choose **IJssel · flood release**. A new front drops through empty air before the pool rises.

Drag the orange handle or use the arrow keys to move the target. The solid gate takes time to catch up. **Supply** changes the existing river feed. **Gate travel** sets the actuator speed. **Spillway width** opens a second path over the crest and keeps water flowing once it reaches that height. **Outlet width** changes how quickly the receiving pool drains. With a hard floor, the arriving volume feeds the floor instead.

These six frames show the same uninterrupted run with a fast gate, no spillway and a 50 m² reservoir. **Release** measures the lip, **arrival** the impact. Both are in cubic metres per second.

| Open | Closing | Storing |
| --- | --- | --- |
| ![Running at normal supply](studio/sluice-open.webp) | ![The last water separates from the crest](studio/sluice-closing.webp) | ![Bare rock behind a drained curtain](studio/sluice-stored.webp) |
| 10.93 release · 10.39 arrival | 0 release · 10.71 arrival | 0 release · 0 arrival |
| **Reopening** | **Surge** | **Draining** |
| ![A new front starts to descend](studio/sluice-release.webp) | ![Water strikes the pool again](studio/sluice-surge.webp) | ![Full pool continuing to drain](studio/sluice-draining.webp) |
| 24 release · 0 arrival | 23.75 release · 24 arrival | 15.13 release · 15.98 arrival |

## Where the water goes

The two stores follow **change in volume = inflow − outflow** over each simulation step. The lip passes up to 24 m³/s. The upstream bypass activates at 2.20 m and excess pool water drains over the bank at 1.40 m. Reducing either area keeps the stored volume and releases any excess. See the [level-pool equations](https://www.hec.usace.army.mil/confluence/hmsdocs/hmstrm/reservoir-modeling/reservoir-modeling-concepts-and-equations) and [sluice-gate reference](https://www.hec.usace.army.mil/confluence/rasdocs/ras1dtechref/6.2/modeling-gated-spillways-weirs-and-drop-structures/hydraulic-computations-through-gated-spillways/sluice-gate).

For opening *a*, width *b*, head *H* and gravity *g*, the [gate calculation](../src/sim/headworks-design.ts) limits the contracted jet *Cd b a √(2gH)* by the free crest *b √g (2H/3)³ᐟ²*. The simulator smooths the transition within 8% of equal capacity and eases entrance losses as a low-coefficient gate clears the water. This keeps increasing lift from reducing flow at fixed head. Sixteen [transit stations](../src/sim/transit-tube.ts) carry the release history through the fall. The pool keeps a separate outlet.

The meter tracks bulk water before artistic pulsation, spray, ice, evaporation and surface animation. A tide offsets the visible waterline. Holding or reversing the fall suspends forward metering. **Save JSON** and **Copy URL** preserve both stores, actuator position and water in flight. The station names evoke Dutch water management. The model uses simplified geometry and has no site calibration.
