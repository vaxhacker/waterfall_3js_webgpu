# PHiLTER

Open **Apps → Image → PHiLTER** to process the finished picture. Browse **Display format** with the mouse, arrow keys or by typing a name. Each option shows the same view of Hidden Sanctuary through the actual display shader. Click or press Enter to apply the format immediately. Escape keeps your current selection.

The large monitor shows the stage, including any existing film, lens effects and distortion. It follows the scene even while paused. The small test pattern illustrates how the selected format treats edges and colors. A passive Apps preview uses a labeled example instead of subscribing to the stage.

- **Filter** switches the selected display format on or off. With no format selected, turning it on starts CRT. Choose **None** to clear the selection.
- **Filter strength** blends the effect into the picture. At zero or with the filter off, the renderer skips the display pass.
- **Pixel block** sets the sampling scale. CRT also exposes **Raster height**. These dials accept pins, four LFOs and the sidechain.
- Power, format, dial values and mappings are stored in scenes. Older scenes retain their previous output.

## Combining effects

**Textures** controls surface shading. Its illustrated mode picker uses the same view for all 18 modes. **Darkroom** develops the film stock. **Glitch & Bash** adds distortion. **PHiLTER** processes their combined output, including PNG captures.

For compatibility, three settings still affect more than one process. Pixel block sets the base size of damaged tiles in Glitch & Bash, where Block scale controls their relative width. Bash seed shapes VHS jitter. With the PlayStation texture enabled, adjust Raster height in Textures, even when CRT is active.

## Rebuilding the illustrations

Run these commands from the project root with the native Dawn module available and ImageMagick on the path. The renderer writes one still per mode in settings order. The display samples use full strength, eight-pixel blocks and 120 raster lines for readability. The app loads the two local strips through the existing WebP asset pipeline. The offline build embeds both.

```sh
CASCADE_DAWN=.cache/dawn.node node tests/gallery-native.mjs --mode-samples --width=512 --tag=examples
convert .cache/review-examples/filter-{0..10}.png -append -quality 81 packages/waterfall-core/src/ui/samples/formats.webp
convert .cache/review-examples/look-{0..17}.png -resize 384 -append -quality 81 packages/waterfall-core/src/ui/samples/textures.webp
```

## Checks

```sh
npm run check
CASCADE_DAWN=.cache/dawn.node node --test tests/video-filters.test.mjs tests/bash.test.mjs tests/darkroom.test.mjs tests/textures.test.mjs
npm run play -- --test --background --interface
npm run play -- --test --background --smoke-only --bash
```

The browser check compares actual stage and monitor pixels before applying Game Boy, during bypass, after restoring power and after clearing the format. The command tests also verify that inactive display formats issue no extra draw.
