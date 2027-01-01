# WaterfallSuite in pictures

The two [product manifests](../../../products/) choose the experience. [WaterfallCore](../../../packages/waterfall-core/README.md) contains the executable code. Use the [hands-on guide](README.md) for copyable JSON and commands.

## What moved

Read the right column relative to `packages/waterfall-core/`. For example, the original `public/audio/` is now `packages/waterfall-core/public/audio/`. The two manifests sit alongside each other under `products/`.

![Original paths and corresponding locations inside WaterfallCore](migration.png)

![The current repository tree with the purpose of each directory](tree.png)

Git recognized 5,178 moves into Core in the migration from `d651c3b19`. The total includes renames with edits. Newly written modules, documentation and the two new product manifests are outside that count.

![File counts by original and destination directory](moves.png)

## How the products look

The drawing identifies the three main areas of each desktop. A product can show multiple app windows. The scene and the transport belong to the product session and remain available when a window closes.

![WaterfallSim has a scene toolbar, app windows and simulation controls. WaterfallMusic has shortcuts, app windows and a single transport.](desktops.png)

The pictures below are reference screenshots from the repository. The desktop diagram is a schematic. Window contents and arrangement vary with the saved session.

| WaterfallSim | WaterfallMusic |
| --- | --- |
| ![Scene toolbar and simulation tools around Hidden Sanctuary](../../postcards/pool.webp) | ![MIDI Mixer window with the shared transport underneath](../sdk-examples/waterfallmusic-midi.png) |
| ![Tour selection on a phone](../../../renders/Mobile-player.webp) | ![PX-24M and the transport on a phone](../sdk-examples/waterfallmusic-phone.png) |

## What a manifest controls

Read [WaterfallSim](../../../products/waterfallsim/product.json) and [WaterfallMusic](../../../products/waterfallmusic/product.json) side by side. The values shown here are examples of settings you can change. A saved simulator session or a shared scene URL can override the defaults.

![Eight example settings paired with their effects](fields.png)

## How to try a change

Start with a copy of either document named `product.json`. A custom product can use its own title and starting state without a site route. See [the full worked examples](README.md#try-a-different-starting-state) to preview a paused river or a blank workstation.

![Copy the manifest, edit it, preview, build and serve](authoring.png)

![Development commands, hosted paths, offline files and redirects](hosting.png)

## Follow the workflows

![Scene to photo and track to exported audio](journeys.png)

| Step | WaterfallSim | WaterfallMusic |
| --- | --- | --- |
| Choose | ![Choose a scene in live tiles](../../../renders/Live-tiles.webp) | ![Choose a pattern in the sequencer](../sdk-examples/waterfallmusic-px24m.png) |
| Edit | ![Change the waterfall shape and flow](../../studio/waterfall-designer.webp) | ![Configure the MIDI effects chain](../sdk-examples/waterfallmusic-midi-effects.png) |
| Mix | ![Open the simulator mixer](../../studio/mixer.webp) | ![Adjust the workstation mixer](../sdk-examples/waterfallmusic-mixer.png) |

## Where the examples fit

The sample pages call the same library exports as other consumers. The music workstation uses Phosphor for visualization. The separate Phosphor demonstration remains under `examples/`.

![Example folders mapped to library paths and npm names](extensions.png)

| [Map](../../../examples/map/README.md) | [Cala](../../../examples/cala/README.md) |
| --- | --- |
| ![Map atlas](../sdk-examples/mapsimulator-atlas.png) | ![Ceramic patterns](../sdk-examples/cala/desktop-after.png) |
| [Calculator](../../../examples/calculator/README.md) | [Donut](../../../examples/donut/README.md) |
| ![Calculator graph](../sdk-examples/calculator/graph-1366.png) | ![Donut desktop](../sdk-examples/donut/desktop-after.jpg) |
| [Phosphor](../../../examples/phosphor/README.md) | [Duet](../../../examples/mixer/README.md) |
| ![Phosphor visualization](../sdk-examples/phosphor/desktop-after.jpg) | ![Two-track desktop](../sdk-examples/duet-hosted.png) |
