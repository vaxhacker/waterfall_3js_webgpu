# The tools on the water

Orbit, Pour, Splash, Skip, Drop and Loupe sit in the bottom bar.

## Use a tool and keep editing

<img src="studio/skip-editor.webp" alt="Skip editor showing the flight, spin, English, stone shapes and color" width="322" align="right">

| Gesture | Result |
| --- | --- |
| Tap **Skip** in the bottom bar | The next drag on water skips a stone. |
| Hold **Skip** for 440 ms | Select Skip and open its editor. |
| Focus **Skip** and press ↓ | Select Skip and open its editor with the keyboard. |
| Open **Apps → Tools → Skip** | Select Skip and open its editor. |

Closing the editor leaves the tool active. While the editor is open you can still drag on the water. Double-click its title to fold it. Opening it again brings back the same window.

The same gestures work for **Orbit**, **Pour**, **Splash**, **Drop** and **Loupe**. **Time scale** adjusts speed directly.

<br clear="all">

## What each tool does

Each tool has its own instrument. Turn the dials or drag the graph. Close the panel to keep the tool ready, or go straight to the water. Numbers select tools without opening a panel.

| Tool | Across the graph | Up the graph | What to try |
| --- | --- | --- | --- |
| **1 · Orbit** | Azimuth | Elevation | Drag the orange camera, then change distance. |
| **2 · Pour** | Cone angle | Nozzle height | Pick **Lotus** and drag to place a fountain. |
| **3 · Splash** | Fan width | Vertical lift | Turn **Spray arc** down and rotate the burst with **Spray bearing**. |
| **4 · Skip** | English | Spin | Pick **Disc**, add spin and drag sideways to turn the wake. |
| **5 · Drop** | Object radius | Release height | Choose **Rubber duck**, then flick it across the pool. **Stick** has separate controls for heat and steam. |

| Pour | Splash |
| --- | --- |
| ![Lotus jets from the adjustable Pour nozzle](studio/tool-pour.webp) | ![A ring of jets and its spray bearing in Splash](studio/tool-splash.webp) |
| **Skip** | **Drop** |
| ![Stone flight over a level pool with right English](studio/tool-skip.webp) | ![A rubber duck and an elapsed time plot in Drop](studio/tool-drop.webp) |

**Loupe** controls the viewing lens and reference frame. Press **7** to toggle the lens. The speed readout opens **Time scale**. Pause and single step work directly.

### Reading the instruments

The nozzle and splash displays sample the simulation’s launch velocities and droplet radii with their own random state. Each plot shows a sample of the spray. The scene continues to simulate wind, viscosity, irregular water and collisions. Skip uses the stone’s lift, spin and steering on a level pool. Drop shows the gravity-only time to fall through the release height, √(2h/g), with points every 100 ms. The diagrams never throw objects, add water or advance the simulation clock.
