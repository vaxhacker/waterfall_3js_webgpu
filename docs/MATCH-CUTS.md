# Follow the water

[Watch In One Breath](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=u843s) for a short tour of the camera moves. On a fresh visit the tour takes over after Hidden Sanctuary draws its first frame and ends in the meadow. Drag or scroll to take the camera, pick another scene or press **Esc** to leave. Sound and external inputs stay off until you choose them.

The automatic opening plays once. A link, a restored session, laptop mode, reduced motion, existing device settings or interaction during startup skips it. If the browser denies local storage, play it manually from **Tours**. Manual playback has the same loop option as all other tours.

## Keep a detail still across a cut

![Two frames of a hard Match edit, with the waterfall crest at the same height in a sunlit forest and beneath an aurora](media/match.webp)

These are consecutive sides of a cut between **Milkweed at Noon** and **Blue Until Morning**. The shot on the right has a wider view. Scale lock brings its crest closer as the frame shifts to the same meeting point.

1. Start with [Milkweed at Noon](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1mcirii). Open **A/B mix** with **/**. Put [Blue Until Morning](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=iwilm5) on B.
2. In **Settings → Blend** select **Match**, then open **Match controls**. **Horizon** lines up the crests. **Splash cut** targets their landings. **Mist to mist** holds the falling water in place for a longer dissolve.
3. With **Dissolve** at zero, drag slowly through 50%. Raise it to 35% for a soft exchange. Try moving **Meet Y** to place the crest just above the upper third. **Lock time** sets how long the subjects stay together while the world changes.
4. For a custom pair, pin a detail with **Probe**. Choose **Use probe** beside the corresponding landmark. Repeat for the other scene. The saved mark is a fixed point in the world. For a moving stream, **Impact** follows the pressure band as discharge, frost and wind change it.

**Swap** mirrors the fader. It preserves the running simulations and keeps both marks attached to their worlds. **Copy URL** stores the mix, the marks, the settings on both sides and the fader position.

## Direct a camera move

In **Tours → Edit tour**, select a cue and open **Camera move**. A move takes place during that cue’s hold. The transition underneath sets the edit *out* of the cue. To try both, give the shot a six-second hold, set **Into the spray** with **Finish** at 80% and choose **Match → Springboard**. The camera has 1.2 seconds to sit at the spray before the edit lifts into a new lip.

The controls can guide the aim along the width of the curtain, approach or pull away, swing to either side and change elevation. The move layers on top of a scene’s camera motion. Set the scene path to **Manual** to hear and see the tour’s motion alone. Steering still works. An early exit leaves the move where it is. Continuous transitions with zero hold have no time to move.

## Cut on a beat without waiting

Play music in a tab, connect that tab through **Sidechain** and include its audio in the browser picker. Try [Music in Three Colours](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=ylgday). Its cues listen over the final 0.85 seconds. To use this in another tour or a gallery slideshow, enable **Hold the drop** and adjust **Listen**.

A fresh attack can start the exit a little early. A held note, a silent or disconnected input and a missed beat leave the original deadline in place. The feature never requests access. **Wait for presenter** and **T** remain explicit manual holds. They do wait until you advance or resume.

## What the lens solves

For each landmark the [projection solver](../src/sim/match-cut.ts) measures the image position and the apparent height of one metre. It fits both views to the same point with a bounded optical shift and up to 1.5× zoom. The world-space camera positions stay intact. Picking, reflection and film projection use the corrected matrices. Both endpoints use the original lenses.

**Max travel** limits the correction for an extreme close-up. A missing or off-screen subject, reduced motion or a blocked sight line softens the edit to a plain dissolve. The occlusion check samples the collision height field. Leaves, overhangs and moving objects can cross the mark. The crest and landing estimates follow the mean surface, so individual droplets and transient wave peaks can still move during a cut.
