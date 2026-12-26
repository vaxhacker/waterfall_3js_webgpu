# Settings walkthrough · 1.3

Search **Explorer** by setting, section or option. Edit a result directly or follow a path marked **↗** by click, tap or Enter. The destination opens with the control focused. A path without an arrow gives the location or a prerequisite.

| Search | Where to start |
| --- | --- |
| `print curve`, `color mask`, `palette` | Color opens Tone, Mask or Palette. The first mask result sets the minimum height. |
| `scene macros` | Macros opens the first fader. Its hint names the sliders it moves. Search also accepts a fader’s scene-specific name. |
| `grain` | Mixer opens Water › Granular synth. Hear the sound on Grains. |
| `flow prints`, `branches`, `wet patterns` | Fluid opens Dye & flow prints. World opens Growth & vines or Wet patterns. |
| `audio file`, `loopback` | Open audio input & sidechain expands Other inputs. Choosing the shortcut leaves the source unchanged. |

Use the wave button beside a slider. Tap A–D to connect or disconnect an oscillator. Hold a letter or press ↓ to edit its amount and range. Open SC, change the source and close without connecting. The old scene must stay intact. Reopen SC and select Connect to use the new settings. Negative amounts reverse the response. Disconnect should leave A–D unchanged. When the simulation is paused, Sound explains how to resume input response.

## Checks

The [search tests](../tests/parameters.test.mjs) check labels, complete paths, aliases and river prerequisites. The [interface tests](../tests/studio-discovery.mjs) exercise focus, retained values, the paused notice, changing LFO channel and a 320 px macro window. Run `node tests/parameters.test.mjs` and `npm run play -- --test --background --interface`.

An additional Chrome 154 walkthrough used the production Lit controls with renderer and thumbnail startup disabled. It covered mouse input at 1280 × 640 and emulated touch at 390 × 760, 320 × 568 and 568 × 320. Nine edits per viewport survived leaving and reopening the destination. The first search result moved fully into view in the 157 px landscape inspector. Its bottom edge moved from 197 px below the top to 146 px.

The section sweep opened a search link in each of 95 expandable groups, then checked focus through the same reveal helper for 1,650 controls with the river linked and 1,653 unlinked. Across 132 combinations of studio section, viewport and routing state, all windows fit the viewport and none of 1,176 expanded source selectors covered Map range. These checks measured controls and in-memory settings. They did not assess rendered images, audio quality or physical touch devices.
