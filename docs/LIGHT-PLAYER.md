# Light player and editor startup

## Try the light player

Run `npm run preview:player` in the project checkout and open the printed loopback address in a browser with WebGPU. Drag the view or use the arrow keys, zoom with the wheel or plus and minus, use Space to pause, and press Home to reset the camera. Reduced motion starts paused.

The standalone build contains one interactive scene, Cedar ravine. It has no sound, editing tools, saved scenes, tours or export. It uses the same camera starting point, mean flight path, water tint, sky axis and terrain generator as the opening landscape. Its simpler surface shader does not reproduce all the lighting, plants, particles or water effects of the simulator. The scene continues to run until you leave the page.

For a hosted build with both choices, pass `--with-player` to `node build.mjs`. This adds `player.html` to the hosted manifest, fingerprints the player with the release and includes an **Open editor** link to the Laptop startup. Opening the editor starts a new navigation. It does not transfer camera edits or add editor downloads to the player. Normal builds omit the player. The separate `npm run build:player` target writes only the player and its manifest to `.cache/player/dist`.

| Page | Behavior |
| --- | --- |
| `player.html` | Renders up to 1280 pixels on the long edge, targeting 30 frames per second. |
| `player.html?pixels=native` | Matches the viewport in CSS pixels up to the device limit and an area of 3840 × 2160. |
| `player.html?present=copy` | Renders offscreen and copies the GPU image into a 2D canvas for displays that cannot present WebGPU directly. |
| `player.html?pixels=native&present=copy` | Combines the two options. The extra pixel transfer can affect frame rate. |
| `./?lite=1` | Starts the full editor in Laptop mode with lighter shaders. |
| `./?lite=ultra` | Starts the editor with a smaller texture atlas and a 640-pixel render limit. |
| `./?lite=detail` | Keeps the detailed opening shaders with a 30 FPS budget. |

If the first player frame is still pending 2.6 seconds after graphics and landscape setup, a compatibility link appears. This is a manual choice. It leaves browser preferences alone. All four player paths require hardware acceleration for the performance tests.

## What loads

At build time, the WebAssembly version of meshoptimizer reduces the actual bank to an indexed triangle mesh. Position, normal and material values are quantized before compression. The asset includes the initial camera, lighting, water sheet and pool. At runtime a streamed gzip response is decompressed in parallel with device acquisition and one render pipeline. GPU upload waits for the complete mesh. The editor, materials library and WASM compiler are outside that request path. Serve the precompressed binary as an opaque file. Do not label the stored bytes with a gzip content encoding unless adding a separate transport compression layer.

The full editor shares the mesh response between GPU upload and a terrain worker on eligible light starts. An early mesh can be used only when the requested scene key matches. Changed selections, handheld budgets and unavailable stream transfers use the regular worker path. Optional rain shaders compile on demand. See [Firefox startup](FIREFOX-QUICK.md) for the shader choices and full simulator test options.

## Reproduce a sweep

Set `FIREFOX_BIN`, `CHROME_BIN` or `OPERA_BIN` to the corresponding installed executable. The runners use fresh browser profiles and require a hardware adapter. For headless checks remove `--headed`. Under a virtual X server use a screen at least as large as the largest requested viewport, with room for browser chrome.

```sh
npm run build:player
npm run test:player -- --wide --headed --enable-webgpu --mbps 24 --max-interactive-ms 2999
npm run test:player -- --wide --headed --enable-webgpu --mbps 24 --copy --max-interactive-ms 2999
npm run test:player -- --wide --headed --enable-webgpu --mbps 24 --chrome --max-interactive-ms 2999
npm run test:player -- --wide --headed --enable-webgpu --mbps 24 --opera --max-interactive-ms 2999
```

The default `--wide` list includes 1920 × 1080, 2560 × 1440, 3440 × 1280, 3440 × 1440, 5120 × 1440 and 3840 × 2160. The integer time limit of 2999 ms makes a result of exactly three seconds fail. Run the extra laptop and ultrawide set with the same browser options. For example, use this command for Firefox compatibility.

```sh
npm run test:player -- --headed --enable-webgpu --native --copy --mbps 24 --max-interactive-ms 2999 \
  --viewport 5120x1600 --viewport 3840x1600 --viewport 3840x1080 \
  --viewport 2560x1080 --viewport 2560x1600 --viewport 1366x768
```

Add `--native` to require every canvas pixel to match the requested viewport. Use `--viewport 3440x1280` for one size, or supply several viewport flags. Override the test folder with `node tests/player.mjs --root dist` for a combined hosted build. The Firefox-only `--readback` flag changes presentation in the test profile. Record it separately from unmodified Firefox and the player's own `--copy` option.

The timer starts at page navigation in an already launched browser. Four completed GPU submissions with increasing water time and visible controls establish motion. The test then pauses, waits for a completed frame with the clock paused and resumes. The first completed advancing frame after resume establishes interaction. Turning, zooming and resetting the camera must also pass. The report includes their later timestamps. OS display scanout, browser process launch, real internet latency and driver cache state are outside this measurement. A cold visit uses a new browser profile. A repeat visit uses that same browser and cache.

See [the hardware results](LIGHT-RESULTS.md) for the hardware, display modes, timing distribution and exceptions.
