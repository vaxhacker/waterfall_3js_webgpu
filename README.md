# WaterfallSim desktop drag profiles

Open [the results for window motion and Mixer sends](First-round.md) or [the CSS and WebGPU investigation](Desktop-compositor.md). Each report links to screenshots, the measured samples, diagnostic Chrome traces and the associated checks. These are independent experiments with different CPU availability. The final code keeps shared glass stable. The WebGPU timing data documents a rejected change.

For an interactive comparison, extract the whole archive from the pull request and open Desktop-profile.html in a desktop browser. Keep the media beside it. Videos show the CSS fallback at captured speed. Timings come from separate unrecorded sessions.

| WaterfallScript | Mixer | Agate | Installed app |
|---|---|---|---|
| [![WaterfallScript](tool.webp)](tool.mp4) | [![Mixer](console.webp)](console.mp4) | [![Agate](agate.webp)](agate.mp4) | [![Installed app](app.webp)](app.mp4) |

## Reproduce the comparisons

Use separate clean project checkouts at the listed commits with the referenced Git history, a local Chrome installation, Node.js 24, project dependencies (npm ci --ignore-scripts) and Python 3. Use Linux for process CPU readings. Run from the project root. Restrict the first browser batch to one CPU and the second to two if comparing with these samples. Local contention and browser versions change absolute times.

### Window motion and Mixer sends

At 2e994854c, copy the .mjs and .py files inside round-one into a fresh .cache/recheck-125 folder. The scripts load 2bafb6303 for comparison.

    node .cache/recheck-125/mixed.mjs > .cache/recheck-125/samples2.jsonl
    node .cache/recheck-125/native.mjs base,next 6 agate,console,tool > .cache/recheck-125/native2.jsonl
    python3 .cache/recheck-125/stats2.py 2

### CSS fallback

At 6731306d9, copy bench.mjs and result.py from the archive root into a fresh .cache/profile-3 folder. The script loads 2e994854c for comparison. The subsequent 4009fa343 changes shared glass behavior and app focus. It has functional checks, with no new paired timing batch.

    node .cache/profile-3/bench.mjs base,next 6 tool,console,agate,app > .cache/profile-3/test.log
    python3 .cache/profile-3/result.py test

To inspect the supplied measurements without launching Chrome, run the following from the extracted archive. The summary scripts regenerate Markdown tables. The .json.gz files load in Chrome DevTools Performance.

    python3 round-one/stats2.py 2
    python3 round-one/phases.py light dial
    python3 result.py frames active
    python3 trace-results.py
