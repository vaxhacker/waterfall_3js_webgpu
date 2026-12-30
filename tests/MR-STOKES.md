# Mr. Stokes

Open **Apps → Water → Mr. Stokes** or search for **Navier**. Try Five tides on a flowing waterfall, then recall Original. The four recipes replace only the six controls in this panel. They preserve the camera, exposure, water supply, dye and terrain. The chart traces the instantaneous impact current. A line shows the direction of the field at this instant.

## What to look for

| Control | Where to look |
| --- | --- |
| Eddy motion | Follow the two return currents beside the landing. Choose 0 for the original cycle, 1 for seeded drift or 2 for five interacting modes. |
| Shallow dye | Feed dye onto a hard floor. Landed pigment samples the water depth and discharge, waits on dry cells and resumes as they refill. |
| Rock wake | Place a boulder in an open pool with a current. A pair of local turns bends the flow behind the first rock if it crosses the waterline and spans at least four terrain cells. |
| Mist roll | Watch the impact plume rise and turn. This changes fine detail in the plume and leaves heavy spray alone. |
| Traveling whitewater | Follow a bright patch between folds of the photorealistic sheet. Its influence fades near the lip and the pool. |
| Wake light | Use a dark scene with moving foam. Cold fire sets the light to 15%. The fast edges glow and the quiet water stays dark. |

The five-mode driver integrates two coupled wave triads on a periodic square with forcing and viscosity. It samples a bounded signal for each shoulder of the waterfall and interpolates between samples. The signal is deterministic under replay and scrubbing. This is a reduced model of two-dimensional flow. The waterfall retains its existing free surface, jets and spray. The rock wake is a local approximation without vortex history.

## Six scenes you can touch

From the project root after installing dependencies, run

    node tests/lab-live.mjs

Open `.cache/Mr. Stokes.html` in a WebGPU browser. The silent page contains six fully staged studies. These include their own framing, dye, terrain and lighting. A study and an app recipe can have different supporting settings even when their names match.

* In Lapis Pool or Coral tide, pause, drag through the pigment, then undo. Tap to spin a patch or hold Shift and tap to reverse the spin. Save PNG exports the paused frame.
* In Ember run, compare the shape of the red band with the experiment off and on. Reset between trials to start with an empty pool.
* In Cold fire, reduce Wake light to zero while paused to compare identical water. Try Rock garden for the boulder and Silver veil for the plume.

## Twelve matched comparisons

The native studies need a local Dawn binding in `CASCADE_DAWN`, ImageMagick's `convert`, and FFmpeg with libx264 for movies. Use the project's [GPU test setup](../docs/GUIDE.md#verification). The review command requires a new output folder.

    node tests/lab-review.mjs .cache/stokes

Open `.cache/stokes/Big AB.html`. The first six comparisons toggle each full study. The next six isolate light, eddies, sheet, shallow dye, wake and mist in that order. Both sides share a simulation clock and camera. Each decoded video frame contains both views. At 1× the player presents 60 simulation frames per second. Still frame opens the first lossless PNG capture of each pair.

Use Wipe, Side by side, the single views and 2× detail to inspect differences. Blind test hides study names and effect labels and randomizes order and sides. It records a personal preference, including ties. Save votes keeps a local JSON file with the mapping and presentation order. The twelve comparisons reuse subjects and do not represent twelve independent observers.

For a muted automated pass, give the browser check a Chrome executable in `CHROME` and an existing scratch folder for screenshots.

    node tests/lab-compare-browser.mjs .cache/stokes .cache

## Reproduce the checks

    node --test --test-concurrency=1 tests/lab-*.test.mjs tests/foam.test.mjs tests/hard-floor.test.mjs
    node tests/lab-lapis.mjs

The CPU tests work without Git history. To compare the five affected simulation modules with a local base revision, set `STOKES_REFERENCE` to its commit hash. The shader tests include native readback when Dawn is available. The minute-long CPU replay counts requested Lapis curls before truncation, without terrain or GPU filtering. It guards against exhausting the 240 entries or entering the last 40 where opacity falls. The Lapis study also disables bed occlusion to remove a stationary seam. These choices apply only to that study.

Run timing passes separately from movie generation. Each pass alternates the draw order of the two variants. The second starts in the opposite order and reverses the scenes.

    node tests/lab-capture.mjs --out=.cache/stokes-a --case=cold,lagoon,coral,ember,shoal,veil --width=1920 --warm=24 --frames=120 --burst=0 --poster
    node tests/lab-capture.mjs --out=.cache/stokes-b --case=veil,shoal,ember,coral,lagoon,cold --width=1920 --warm=24 --frames=120 --burst=0 --order=on,off
    node tests/lab-capture-stats.mjs .cache/stokes-a .cache/stokes-b

For an identical-settings control add `--same`. For one control per scene add `--isolate`. Read the paired GPU deltas alongside the median absolute deviation and p95. Timestamp queries measure GPU work where supported. Elapsed time includes CPU preparation and waiting for queue completion, and excludes readback and encoding. These serialized measurements do not predict a specific browser frame rate.
