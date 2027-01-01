# Moving water during editor startup

A hosted desktop visit with exactly `?lite=1` or `?lite=ultra`, Auto loading and no scene hash can show the default ravine while the editor loads. A small WebGPU renderer borrows the editor's device and reads a compressed, precomputed bank. The bank in the measured fixture was 102,517 bytes and the renderer was 9,320 bytes before HTTP compression. The terrain worker starts building the full bank while the scan download is in flight.

The launch screen owns the temporary picture. It cannot change the selected scene or respond to camera gestures. The editor supplies the controls. The page keeps the same URL and document. Submission of the large shader batches can wait up to 800 ms after device acquisition. The fourth completed opening frame, cancellation or an asset failure releases that wait sooner. The timeout cannot preempt a busy main thread.

Reduced motion, scene links, extra query options, explicit loading choices, handheld and offline launches keep their existing paths. The separate interactive player remains a build option documented in LIGHT-PLAYER.md.

## Reproduce

Build the hosted site with `node build.mjs`. With hardware WebGPU available, run the following for Firefox. The Linux virtual display tests additionally used `--readback`. For installed Chrome or Opera use `--chrome` or `--opera` with CHROME_BIN or OPERA_BIN set.

```sh
node tests/firefox.mjs --headed --enable-webgpu --laptop --progressive \
  --viewport 3440x1280 --viewport 5120x1440 --mbps 24 --interact --watch-ms 1200
```

Use `--ultra-light` for the other budget. An optional `--max-progressive-ms 2999` checks the fourth visible moving opening frame, falling back to completed editor motion if the opening retired early. Use `--max-motion-ms 2999` to require the full editor within that limit. GPU completion and visibility are browser measurements. They do not measure a physical monitor's presentation time.

## Vast pilot on January 1, 2027

One cold and one repeat visit per row and browser. All 24 visits verified editor motion, pause and resume, one device, no extra navigation and no leftover opening canvas. Each cell gives cold / repeat time in milliseconds. The opening column tracks the fourth completed, advancing, visible opening frame. A dash means the editor took over before four such frames. The remaining columns track full editor motion after reveal.

| GPU | Viewport | Firefox opening | Firefox editor | Chrome editor | Opera editor |
| --- | --- | ---: | ---: | ---: | ---: |
| RTX 2060 | 3440×1280 | 1198 / 2060 | 6787 / 2584 | 7978 / 4933 | 7947 / 5379 |
| RTX 2060 | 5120×1440 | 1074 / 1953 | 3624 / 2304 | 7386 / 6999 | 5677 / 5842 |
| RTX 3080 Ti | 3440×1280 | 1085 / — | 4932 / 1595 | 7581 / 5215 | 7492 / 5167 |
| RTX 3080 Ti | 5120×1440 | 1025 / 1468 | 3071 / 1726 | 8398 / 7479 | 5851 / 6713 |

Firefox showed motion within three seconds on 8 of 8 visits. Only its four repeat visits reached full editor motion within three seconds. Neither Chrome nor Opera completed four visible opening frames within three seconds in this pass. Loading the module inline and copying GPU pixels to a 2D canvas on Chromium did not reliably solve the delay.

These were Laptop profile fixtures on Linux virtual displays at 24 Mbit/s. Firefox used a compatibility preference. The RTX 2060 host used a Xeon E5-2673 v3 and the RTX 3080 Ti used a Ryzen 5 PRO 4650G. Driver caches can persist between viewports. The timing builds preceded the final shader formatting and gallery metadata update and omitted offline and audio packaging. Repeat the measurements on a release build and physical displays before making a performance guarantee.
