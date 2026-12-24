# Campfire and the field guide

[Play WaterfallSim](https://thewaterfall.co/) · [Studio map](STUDIO-MAP.md) · [Controls](GUIDE.md)

## Make a fire

Open the waterfall beside **Input**, type **Campfire** and press Enter. Opening the app leaves the scene and sound alone. **Preview** means you can shape a flame while the fire is off. Switch on **Fire** to use your settings or pick a recipe to light it immediately.

![Bonfire at the campsite with its measured burn radius, height, fuel and draft](studio/campfire.webp)

1. Pick **Bonfire**. Drag the flame up and down for height. Pull it sideways for a local draft. Watch **Tip bend** as you reverse direction.
2. Try **Low coals**. Increase **Fuel load** and watch **To quench**. It estimates the water needed to absorb the heat of the burning fuel.
3. Select **Douse**. The indicator changes to **Doused**. **Relight** restarts the fire. Pouring water on the logs in the scene uses the same burn state.
4. For the sound of the logs, open **FireSound**. You can also leave the fire silent or play the sound in a scene without a fire.

The scouting illustration responds to settings and modulation. The main view shows the actual terrain, light and water. The full editor includes 50 numerical controls, the fire switch and the shelter choice. **Kindling**, **Low coals**, **Crosswind**, **Blue jet** and **Bonfire** use those same settings.

## Find an app

![WaterfallSim Apps with four columns of results, a live Agate faceplate and keywords below](reviews/studio-32/apps.webp)

Search the 69 apps by name or function. Add an exact keyword with `#` to narrow the results. Click a keyword below the preview to add it, then click it again to remove it.

| Search | Result |
| --- | --- |
| `#fire #light` | Campfire, the visible fire |
| `#fire #audio` | FireSound, the crackling audio source |
| `#water #stone` | Skip, the stone and its trajectory |
| `#water #dye` | Chroma Flow, dye in the current |
| `#euclidean` | Agate, rhythms on concentric rings |

On a desktop, hover or use the arrows to preview an app and read its short Waterfall Co. story. Press Enter to open the selected result. On touch screens the list leaves more room for names and stars.

Star a row to save the app. The star beside search filters the list. **Alt+S** toggles a keyboard selection while the search field has focus. Favorites stay in this browser, separately from starred scenes. If storage is blocked, they last only while the menu component is mounted.

## Use a tool and keep editing

<img src="studio/skip-editor.webp" alt="Skip editor showing the flight, spin, English, stone shapes and color" width="322" align="right">

| Gesture | Result |
| --- | --- |
| Tap **Skip** in the bottom bar | The next drag on water skips a stone. |
| Hold **Skip** for 440 ms | Select Skip and open its editor. |
| Focus **Skip** and press ↓ | Select Skip and open its editor with the keyboard. |
| Open **Apps → Skip** | Edit the stone while keeping the current tool. |

Try opening Skip from Apps while **Splash** is selected. Change the stone’s spin and drag on the water. You still get a splash. Tap Skip and drag again to try the stone. The window stays open until you close it. Double-click its title to fold it. Opening it again brings back the same window.

The same gesture works for **Orbit**, **Pour**, **Splash**, **Drop** and **Loupe**. **Time scale** adjusts speed directly.

<br clear="all">

## Browser checks

### Layout

Chrome cycled through 69 previews at each of four desktop sizes. It measured the faceplate after fonts and layout settled, compared its app ID with the caption, checked clipping and centering, and compared scene settings before and after the whole pass.

| Viewport | Campfire preview in CSS pixels | Menu movement | Caption overflow |
| --- | --- | --- | --- |
| 1600 × 900 | 629 × 350 | 0 px | 0 px |
| 1280 × 720 | 508 × 283 | 0 px | 0 px |
| 1024 × 660 | 403 × 224 | 0 px | 0 px |
| 820 × 560 | 342 × 153 | 0 px | 0 px |

The short layout brings the flame and the two drag axes together above the fold. Campfire skips the 44 controls hidden behind collapsed headings in its Apps thumbnail. The open editor still exposes them to search and modulation.

### Window cost

Both comparisons used Chrome 154 and SwiftShader on two logical CPUs at 1440 × 900. The same script drove a live clock, routed wind and Web Audio in both builds. It sampled 80 frame intervals per state with the waterfall renderer disconnected, so the times isolate the cost of the controls, previews and browser compositor. Preview 31 ran first. Each cell reads Preview 31 → Preview 32. Lower is better.

Each arrow reads Preview 31 → Preview 32. The old version opened the Skip editor on a tap. The new version waits for a hold or the down arrow.

| State | Main thread, ms per second | Median frame interval, ms | 95th percentile, ms |
| --- | ---: | ---: | ---: |
| No panels | 153 → 151 | 16.7 → 16.7 | 16.7 → 16.8 |
| Tap Skip | 178 → 155 | 16.7 → 16.7 | 16.7 → 16.7 |
| Skip editor | 181 → 162 | 16.7 → 16.7 | 16.8 → 16.8 |
| Waterfall Designer | 532 → 193 | 50.0 → 33.4 | 83.3 → 66.6 |
| Designer, Droplets, SunO))) | 442 → 137 | 66.7 → 66.6 | 100.0 → 100.0 |
| Add Mixer to those three | 186 → 174 | 50.0 → 66.6 | 66.7 → 83.3 |
| Mixer | 173 → 181 | 50.0 → 50.0 | 66.7 → 66.7 |
| SCENE.EXE and Mixer | 136 → 134 | 66.6 → 66.6 | 116.6 → 83.4 |
| After closing the stack | 147 → 157 | 16.7 → 16.7 | 16.7 → 16.7 |

The second run used the opposite launch order, starting with Preview 32 to check whether the result depended on which build ran first. The columns keep the same order.

| State | Main thread, ms per second | Median frame interval, ms | 95th percentile, ms |
| --- | ---: | ---: | ---: |
| No panels | 191 → 162 | 16.7 → 16.7 | 16.7 → 16.8 |
| Tap Skip | 216 → 171 | 16.7 → 16.7 | 33.3 → 16.8 |
| Skip editor | 219 → 162 | 16.7 → 16.7 | 16.7 → 33.4 |
| Waterfall Designer | 563 → 188 | 50.0 → 50.0 | 83.3 → 66.7 |
| Designer, Droplets, SunO))) | 386 → 135 | 83.3 → 66.6 | 133.3 → 116.6 |
| Add Mixer to those three | 190 → 188 | 66.7 → 50.0 | 133.3 → 66.7 |
| Mixer | 146 → 177 | 66.7 → 49.9 | 116.7 → 66.7 |
| SCENE.EXE and Mixer | 111 → 124 | 100.0 → 66.7 | 166.7 → 116.5 |
| After closing the stack | 155 → 157 | 16.7 → 16.7 | 66.6 → 16.7 |

Waterfall Designer projects the sheet on the main thread and can draw its filaments on a worker. Only one frame can be in flight. If a worker is unavailable the original drawing path stays usable. Droplets and SunO))) also skip changes unrelated to their displays.

Across both pairs, the main thread spent **64–67% less time with Designer open** and **65–69% less with all three editors**. Adding Mixer reduced the savings to 1–7%. With SCENE.EXE and Mixer together, main-thread time went down 2% in the first pair and up 12% in the second.

The four-window median went in opposite directions across runs. Even the 95th percentile after closing all windows reached 66.6 ms in the second Preview 31 sample. Treat the timing as variable. Compositing still matters under software rendering, and these measurements cannot predict FPS on an RTX card or MacBook.

### Shared glass

Open Simulation, Mixer and SCENE.EXE with a frosted theme. Simulation can now reuse the scene sample behind the Apps windows. Closing or folding the last app returns Simulation to the browser’s own blur. Clear and opaque windows can skip the shared pass. Sampling dye or a color in the scene also releases it, so the pickup sees the scene.

When a panel covers another, the window manager checks which parts of the lower display can still be seen. A covered meter can stop drawing while its audio channel continues to run. Changing the order, dragging a panel away or folding it exposes the display again.

With SCENE.EXE’s Tunnel over Mixer, Chrome displayed a moving WebGPU test pattern and played Web Audio. The same build ran four times with the browser’s blur and the shared sample in alternating order. Browser blur measured 6.01 and 3.60 frames per second. The shared sample measured 8.77 and 9.01. The software renderer was still slow with either method. This comparison isolates the blur method within Preview 32. Preview 31 already shared the Apps surface.

A separate cross-version run tried to measure the extra cost of Simulation. Its control case, with Simulation closed, went from 163 to 967 ms per frame. Even the last Preview 31 control had a 95th percentile of 1,183 ms. That much variation rules out attributing the difference to Simulation. Repeat on hardware with GPU timing before drawing a conclusion about that change.

### Repeat the checks

```sh
npm run play -- --test --background --two-cores --window-performance --tool-windows
npm run play -- --test --background --two-cores --window-performance
WATERFALL_APP_LAYOUTS=1 npm run play -- --test --background --two-cores --toolbar
```

The tool sweep writes frame samples to `.cache/tool-windows.json`. The layout sweep writes `.cache/preview-report.json` plus screenshots. See [the earlier window study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/WINDOWS-18.md) for the distinction between JavaScript work and display time.
