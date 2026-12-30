# Signal desk

Follow the Studio setup in the WaterfallSim checkout’s `examples/README.md`. Open `http://127.0.0.1:8000/video.html` or choose **Apps → Signal desk** in the generated simulator. Use a WebGPU browser on localhost or HTTPS. You can try every effect with the camera off.

1. Press **Test pattern**. A dark bar moves across the colors. Choose **Clean**, then **Echo**. Watch **Mosaic** change from 0% to 40%.
2. Press **Freeze frame** and choose **Ink**. The picture loses its color. Toggle **Bypass effects** to see the original colors on the same frame, then toggle it off again.
3. Press **Save PNG** to download the processed frame as `signal-desk.png` at 960 × 540. Choose **Test pattern** to resume motion or **Stop** to return to **Standby**.

**Use camera** requests video only. **Freeze frame** turns the camera off and keeps the last input available for editing. If permission is denied, the test pattern returns.

In [main.ts](main.ts), `drawInput()` puts either source on the same canvas. `draw()` sends it through Studio’s `VideoEffects` pass. To change the initial look, replace `looks.Echo` with `looks.Prism` in the `values` initializer and rebuild.
