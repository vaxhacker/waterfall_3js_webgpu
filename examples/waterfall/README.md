# Waterfall viewer

Follow the Studio setup in the WaterfallSim checkout’s `examples/README.md`. Open `http://127.0.0.1:8000/waterfall.html` to see one scene at a time. Live water needs WebGPU.

1. Wait for **Live**, then use the arrows or the **Scene** menu to pick a waterfall.
2. Press **Step**. The viewer advances one frame and stays **Paused**. Watch the edge of the spray as you step a few more times.
3. Press **Save PNG**. Look for **PNG saved**, then press **Play** to resume.

If the viewer says **Gallery**, read the message below the picture. You can still browse the scene previews with the same arrows and menu. To restore playback, serve the whole `local/` folder so the terrain worker and pictures are available, then reload in a WebGPU browser on localhost or HTTPS.

In [main.ts](main.ts), `choose()` loads the selected preset into the running `Lab` or calls `preview()` for a still. The preview checks the current selection again after the picture loads, so a slow response cannot replace a newer choice.
