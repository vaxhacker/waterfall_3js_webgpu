# WaterfallSim interface atlas · 1.23.0

**Start with [Drop](tools.md), [Tape](mixer-inserts.md) and [Waterfall Designer](water.md).** One extra line under a label moves a bank of keys. Two speed controls edit the same setting a screen apart. A window that fits its artwork can still lose its title.

[UI design guide](../../UI-DESIGN.md) · [Panel counts](measurements.tsv) · [Individual measurements](geometry.tsv) · [Guiding principles](../../PRINCIPLES.md)

This review pairs observations with concrete things to try. It covers the 125 entries in [Apps](../../../src/ui/config/menu.json), twelve desktop and library views, an additional ALT4R Monolith state and all 23 [Master insert choices](../../../src/sim/effect-chains.ts). Each has three captures, **483 screenshots** in total. The six illustrated studies are separate.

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
| [Sound design](sound-design.md) | 8 | Mixer, Input, SPECTRASCOPE |
| [Educational](educational.md) | 1 | Encascada |
| [System](system.md) | 9 | History, ON AIR, Widget |
| [Mixer inserts](mixer-inserts.md) | 23 | Tape, EQ, Glue |

## Where to start a revision

| Priority | Evidence | First check |
| --- | --- | --- |
| Can the player reach the intended target? | [Designer, PAN•FORD and WF-2080 at 320](plates/compact.webp) | Shorten the title before controls overlap. Scroll the last field clear of the footer. WF-2080 layer key widths go from 44 to 33.5 to 16. Return to a two-by-two bank before losing the hit area. |
| Can the player predict the write? | [HEADWORKS journey](plates/headworks.webp) and [EQ study](plates/equalizer.webp) | Warn that changing gate type also engages the circuit. On EQ separate selection, processing mode and audible Solo. At 944, the flat Stereo Gain and Frequency entries have centers 757 px apart horizontally. |
| Can the player make a fine edit without hunting? | [Tape reach study](plates/tape.webp) | Gather stops, exact entry and Speed. Vertical separation between the menu and knob centers increases from 639.6 to 1,070.1 to 1,237.7 px across the three widths. |
| Do the controls read as a group? | [Drop and rotary construction](plates/geometry.webp) and [ALT4R actions](plates/altar.webp) | Align equivalent rows. Drop's first socket centers have a 10.8 px spread on desktop and zero spread at both phone widths. ALT4R's two reset centers are 25.5 px apart vertically on desktop. |
| What should stay? | [River](390/river.webp), [RiPPLEZ](390/ripplez.webp), [toolbar](1420/toolbar.webp) | Keep the numbered cutaway, the playable pad and the steady scene controls. The previous, current and next centers share y 53.8 at rest. Retest hover and long titles. |

## How much is on the face?

The first three rows cover just the 125 Apps entries. The other rows cover full rack devices. The sets have different viewing conditions. Counts are leads for review. A lower count on a phone can mean that controls have moved out of view.

| Scope | Eligible boxes | Select or combo boxes | Faces with 5+ of those | Native two-option selects | Faces with a box under 24 on either axis |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1420 × 900 | 7,745 | 225 | 9 | 12 | 106 |
| 390 × 844 | 3,202 | 145 | 3 | 6 | 101 |
| 320 × 700 | 2,382 | 128 | 1 | 5 | 94 |
| Master inserts at each of 944, 374 and 304 wide | 2,598 | 93 | 11 | 3 | 23 |

**Read the exceptions.** [FELIS](1420/felis.webp) has eight selectors, including choices of camera focus, study and pigment. Their jobs differ. [Converter](304/rack-converter.webp) and [RIPTIDE](304/rack-riptide.webp) each have eleven, but the most useful changes differ too. Converter needs the Range instruction near Range. RIPTIDE can show Limiter and Makeup states directly. Retain diagrams that help players distinguish filter responses and routing.

## Capture and measurement notes

- **Baseline.** Commit `543d3fdc4`, Chrome 154.0.8037.57 on Linux, device pixel ratio 1, default scale, touch emulation at narrow widths. Captures use the project's real Lit components, fonts and CSS in an isolated, muted software browser. Preserve the distinction between a viewport, the app window and a child container.
- **Apps.** Follow the [window fixture](../../../tests/app-windows.mjs) and [studio loader](../../../src/ui/studio-loader.ts). Mount the shell with engine startup skipped. Open each menu ID through the shell, wait for its content, fonts and paint, and capture the visible window. Close before the next opening. Separate shell views show the viewport. App crops include the visible portion of scrolled bodies. Monolith supplies the selected design to the ALT4R component. Some delayed illustrations and gallery thumbnails were captured again after loading.
- **Rack.** Mount the [EffectRack](../../../src/ui/effect-rack.ts) insert template for each Master choice independently with default settings, Lagoon theme, playback off and a nominal 48 kHz rate. Capture the device at natural height in a 3,500 px high fixture. The three widths refer to the device itself. The tall pictures let reviewers trace distant controls. Real Mixer windows scroll.
- **Counting.** Walk open shadow roots and assigned slots. Measure buttons, selects, inputs, textareas, links, summaries and elements with common interactive roles. Keep boxes bigger than 1 px on both axes, passing visibility and opacity checks, with at least 99% intersection and no disabled flag on the element. The selector column counts native selects and explicit combobox roles. Some custom pickers look like buttons. A combobox can also be a search field. The two-option column uses the native option count.
- **Coordinates.** Use the top left of the measured window or device as the origin, before rounding the screenshot crop outward. Record rectangles to tenths of a CSS pixel. Compute a center by adding half the extent to the starting coordinate. The [geometry sample](geometry.tsv) includes offscreen controls, their intersection percentages and Tape's painted rotor for comparison. A value beyond the crop is meaningful in scrolled content.
- **Limits.** An element rectangle can describe just an icon or readout. A painted footer can cover a geometrically intersecting element. Neither a small box nor a large selector count by itself establishes an input failure. Test actual pointer delivery, keyboard access and screen-reader names separately. The evidence covers opening states and the named examples. It does not exercise every tab, hover, popover, theme, language, permission state or scene.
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
