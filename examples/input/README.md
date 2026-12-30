# Pad Check

In the WaterfallSim checkout, run `npm run test:sdk` and open `.cache/sdk/input.html`. In the generated Studio project, open `input.html` on the local server or choose **Apps → Pad Check**. See `examples/README.md` in the checkout for setup.

## Filter a drifting stick without a gamepad

1. Choose **Try 12% drift**. **Physical** reads `X 0.12`. With **Dead zone** at its default 16%, **To the app** stays **Idle**.
2. Lower **Dead zone** to 11%. A small movement gets through. Raise it to 12% and the right side returns to **Idle**. The app ignores movement on or inside the dashed circle.
3. Choose **Stop test**. Drag the stick in **Physical** past the circle and let go. Both dots return to center.
4. Click beside the **Pad Check** heading to move focus off the slider and buttons. Hold **↑** and **→** together. Both panels read `X 0.71 Y -0.71` because diagonal travel is capped. Press **Space** to light both **A** indicators.

## Check a controller

Choose **Use gamepad**, then press and release a button. If you held a button during connection, **Physical** can show it while **To the app** stays **Idle**. Release it and press again. **Step through demo** reproduces this connection sequence without hardware.

With one standard gamepad connected, choose **Measure drift** and leave the left stick untouched for two seconds. A peak of 12.5% offers **Use 13%**. Switching tabs pauses input. Choose **Use gamepad** again to resume.

In [main.ts](main.ts), `show()` sends the same readings to two `GamepadSampler` instances. The left panel shows `unfiltered.physical`. The right shows `reading.levels` after the dead zone and the check for held controls.
