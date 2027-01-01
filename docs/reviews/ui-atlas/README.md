# WaterfallSim interface atlas · 1.25.0

**Start with [PX-24](rhythm.md).** Two rows of 24 bars show the pattern. Paint one lane, set its Glide and try Layer with an existing LFO or sidechain route. Compare [desktop](1420/px24.webp), [390 px](390/px24.webp) and [320 px](320/px24.webp).

[UI design guide](../../UI-DESIGN.md) · [Panel counts](measurements.tsv) · [Individual measurements](geometry.tsv) · [Guiding principles](../../PRINCIPLES.md)

The atlas contains **486 standard captures of 162 views** plus a [scrolled PX-24 view](320/px24-scrolled.webp). It covers the 126 entries in [Apps](../../../packages/waterfall-core/src/ui/config/menu.json), twelve desktop and library views, the Monolith design in ALT4R and all 23 [Master inserts](../../../packages/waterfall-core/src/sim/effect-chains.ts). Each row offers a design goal and a hands-on check. The six illustrated proposals in the design guide use the [original 1.23 review](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/6b80df67f092d32ee5864966c0552cdfeb9db3af/docs/reviews/ui-atlas/README.md).

## Browse by task

| Group | Views | Examples |
| --- | ---: | --- |
| [Desktop and libraries](desktop-and-libraries.md) | 12 | Toolbar, Apps, Scene library |
| [Water](water.md) | 25 | Waterfall Designer, HEADWORKS, Flood Memory |
| [Tools](tools.md) | 7 | Orbit, Pour, Splash |
| [Scene](scene.md) | 27 | Boulder, Growroom, OPIUM |
| [Image](image.md) | 6 | K0LORS, LENS, GR1PH4ND |
| [Video](video.md) | 9 | Glitch & Bash, SCENE.EXE, JUL1A FRACTER |
| [Rhythm](rhythm.md) | 8 | PX-24, LFO Studio, Octopus |
| [Instruments](instruments.md) | 6 | Tiny Acid, Steel pan, Didgeridoo |
| [Voices & drones](voices-drones.md) | 9 | Chant, Choir, Strata |
| [Editors](editors.md) | 1 | Tour Editor |
| [Timekeeping](timekeeping.md) | 1 | Орбита |
| [Soundscape](soundscape.md) | 9 | LEAKYPIPE, Falls, Noise Machine |
| [Sound design](sound-design.md) | 9 | Mixer, Input, SCRUBZ |
| [Educational](educational.md) | 1 | Encascada |
| [System](system.md) | 9 | History, ON AIR, Widget |
| [Mixer inserts](mixer-inserts.md) | 23 | Tape, EQ, Glue |

## Four things to try

1. **Edit a pattern.** In [PX-24](1420/px24.webp), compare the bar under the playhead with the selected step. On a phone, tap B step 12, then change Value %. Follow the [painting and mapping journey](../../UI-DESIGN.md#paint-a-pattern-and-keep-its-shape). At 320 × 700, only 51.2% of each B step’s slider rectangle intersects the opening view. Scroll the instrument to bring both rows fully into view. The [sequencer browser test](../../../tests/px24-browser.mjs) checks both lanes, touch, painting, mapping and saved patterns.
2. **Follow the sound.** Compare [Chant](390/chant.webp) with [WF-2080](390/wf2080.webp). Chant has a local strip and a separate sliders button for Mixer. WF-2080 sends you to the chain in Mixer. In [SCRUBZ](390/scrubz.webp), try switching between recent audio and Live. Check that Volume shows the same playback position. The wheel affects monitoring.
3. **Predict the edit.** With [HEADWORKS](390/headworks.webp) off, find out which tap enables the gate. In [Monolith](1420/monolith.webp), rotate the slab, restore proportions and then reset Shape. Only the second command should reset the rotation.
4. **Check the edges.** At 320 px, try the last title button in [Designer](320/designer.webp), the last Pitch control in [PAN•FORD](320/panford.webp) and all four layer keys in [WF-2080](320/wf2080.webp). Repeat with long labels and visible focus.

## What moved since 1.23?

The table compares vertical distances between centers in CSS pixels. A smaller distance can save a scroll. It cannot tell you whether a hit area works. Compare the [original coordinates](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/6b80df67f092d32ee5864966c0552cdfeb9db3af/docs/reviews/ui-atlas/geometry.tsv) with the [current coordinates](geometry.tsv). The [repair journal](../ui-repairs/README.md) records the intervening changes.

| Controls | Width | 1.23 | 1.25 |
| --- | ---: | ---: | ---: |
| [Drop](1420/drop.webp) · spread of three LFO A sockets | 1420 | 10.8 | 0 |
| [Monolith](1420/monolith.webp) · two Shape actions | 1420 | 25.5 | 0 |
| [EQ](944/rack-eq.webp) · Frequency and Gain entries | 944 | 185.5 | 0 |
| [Tape](304/rack-tape.webp) · Speed dial to standard speed choice | 304 | 1,237.7 | 121 |

## How much is on the face?

The first three rows count only the 126 Apps entries. The last three cover all 23 Master inserts at full height. Fewer measured controls on a phone can mean that more controls are below the opening view.

| Scope | Eligible boxes | Select or combo boxes | Faces with 5+ of those | Native two-option selects | Faces with a box under 24 on either axis |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1420 × 900 | 7,395 | 175 | 5 | 11 | 106 |
| 390 × 844 | 3,263 | 141 | 2 | 6 | 101 |
| 320 × 700 | 2,502 | 126 | 0 | 5 | 98 |
| Master inserts at 944 | 2,460 | 87 | 11 | 1 | 23 |
| Master inserts at 374 | 2,460 | 87 | 11 | 1 | 23 |
| Master inserts at 304 | 2,460 | 87 | 11 | 1 | 23 |

Look at the job behind each choice. [Converter](304/rack-converter.webp) explains Range near the control. [RIPTIDE](304/rack-riptide.webp) exposes Limiter and Makeup directly. In [APOLLO](1420/apollo.webp) the player needs names to browse the catalog.

## Capture and measurement notes

- **Baseline.** Release `2bafb6303`, Chrome 154.0.8037.57 on Linux, device pixel ratio 1, default scale, touch emulation at narrow widths. The Controls dialog says “Local build” because the fixture runs from source. Captures use the project's real Lit components, fonts and CSS in an isolated, muted software browser. Preserve the distinction between a viewport, the app window and a child container.
- **Apps.** Follow the [window fixture](../../../tests/app-windows.mjs) and [studio loader](../../../packages/waterfall-core/src/ui/studio-loader.ts). Mount the shell with engine startup skipped. Open each menu ID through the shell, wait for its content, fonts and paint, and capture the visible window. Close before the next opening. Separate shell views show the viewport. App crops include the visible portion of scrolled bodies. Monolith supplies the selected design to the ALT4R component. Selected illustration and library views get extra loading time.
- **Rack.** Mount the [EffectRack](../../../packages/waterfall-core/src/ui/effect-rack.ts) insert template for each Master choice independently with default settings, Lagoon theme, playback off and a nominal 48 kHz rate. Capture the device at natural height in a 3,500 px high fixture. The three widths refer to the device itself. The tall pictures let reviewers trace distant controls. Real Mixer windows scroll.
- **Counting.** Walk open shadow roots and assigned slots. Measure buttons, selects, inputs, textareas, links, summaries and elements with common interactive roles. Keep boxes bigger than 1 px on both axes, passing visibility and opacity checks, with at least 99% intersection and no disabled flag on the element. Exclude the painted rotor from the counts. The selector column counts native selects and explicit combobox roles. Some custom pickers look like buttons. A combobox can also be a search field. The two-option column uses the native option count.
- **Coordinates.** Use the top left of the measured window or device as the origin, before rounding the screenshot crop outward. Record rectangles to tenths of a CSS pixel. Compute a center by adding half the extent to the starting coordinate. The [geometry sample](geometry.tsv) includes offscreen controls, their intersection percentages and Tape's painted rotor for comparison. A value beyond the crop is meaningful in scrolled content.
- **Limits.** An element rectangle can describe just an icon or readout. A painted footer can cover a geometrically intersecting element. Neither a small box nor a large selector count by itself establishes an input failure. Test actual pointer delivery, keyboard access and screen-reader names separately. The hands-on prompts describe suggested checks. The images document opening states and the named examples. It does not exercise every tab, hover, popover, theme, language, permission state or scene.
- **No live engine.** A blank backdrop, waiting sky, empty video or animal preview, startup widget and idle meters can be fixture effects. Photo uses the plan for the viewport without starting capture. Crossfader shows two scene endpoints without running the transition. Recheck on hardware with loaded media before drawing conclusions about rendering, sound or timing.

## Repeat an alignment check

Use the [Sens0R test](../../../tests/sensor-device.mjs) for an example of measuring labels, dials, destinations and values. In a Playwright fixture with Drop open, this reports the three socket centers and their spread. The window offset cancels in the difference.

```js
const sockets = page.locator('studio-window#drop')
  .getByRole('button', { name: /^LFO A · (Object radius|Release height|Throw speed)$/ })
const centers = await sockets.evaluateAll(keys => keys.map(key => {
  const { top, height } = key.getBoundingClientRect()
  return top + height / 2
}))
if (centers.length !== 3) throw new Error('Expected three Drop sockets')
console.log(centers, Math.max(...centers) - Math.min(...centers))
```

Save a matching picture and repeat after the longest label wraps. Compare the centers with the proposed 1 px tolerance. Check the neighboring values, notches, active route, hit area and focus indicator before accepting an alignment fix.
