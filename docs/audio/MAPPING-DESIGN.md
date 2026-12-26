# Map Sens0R readings directly to dials

WaterfallSim should put **Map** beside every live reading in one Sens0R matrix, including Synesthesia. Press Map, switch to any app and click the dial that should respond. That click should create one sidechain (SC) route and reveal its details beside the dial, without a destination search or dropdown. Keep the dial’s base value editable and show how far the signal moves it. The matrix gives the full picture, while the dial answers the immediate question of what is moving it.

## What ships in the companion change

The [Sens0R guide](SENSOR.md) describes the implemented controls. Select a reading and use the single Map button next to its live value. Each matrix row represents one connection. Open SC at the dial for the same amount and range controls, a reading and envelope readout, and a bar showing the base, travel and live value. Use a zero amount to silence a route or Disconnect to remove it. Timing is shared within each detector group.

The sections below describe the design references and further ideas, including grouping the rows, adding a bypass switch and overlaying traces.

## One Map action should capture one dial

Live’s Max for Live Envelope Follower pairs Map with a target click and preserves manual adjustment in Modulation mode ([Ableton Live 12 manual, §34.2.2](https://www.ableton.com/en/live-manual/12/max-for-live-devices/)). Zebra 3 shows modulation depth at the focused target and leaves a small wave icon when focus moves away ([Zebra 3 guide, pp. 77–78](https://u-he.com/downloads/manuals/plugins/zebra3/Zebra3%20user%20guide.pdf#page=77)). Combine those ideas in WaterfallSim by giving each numeric reading a name, live value and Map button. For color, pair the swatch with labeled channel readings so the user knows which number will drive the dial.

While armed, keep **Mapping Light level · Click a dial or slider in any app.** and **Cancel** visible across app changes. Outline eligible controls and mark occupied ones with an SC badge. Accept a click, tap or keyboard activation without starting a value edit. Scrolling or dragging away should leave the choice pending. Escape or Cancel should discard it. After a successful pick, exit mapping and leave focus at the dial. Press Map again to drive another control from the same reading.

## The matrix and SC badge should edit the same route

**Current engine.** Each control accepts one SC route independently of its A–D LFOs. Scene and color share envelope timing, while input has separate timing. Signed amount, curve and range belong to each route.

**Proposed editor.** Group routes under each reading. Show the destination app and dial, signed amount and a link to reveal the dial. Open the same route from its matrix row or local SC badge. Put a zero-centered **Amount** slider, curve, range, bypass and Unmap beside the dial. Label timing controls **Shared · Scene and color** or **Shared · Input** and show how many routes an edit affects. Bitwig provides a precedent for editing a connection from either endpoint ([Bitwig Studio guide](https://www.bitwig.com/userguide/latest/the_unified_modulation_system/)).

Selecting the same pair again should reopen it. If another source already occupies the dial, offer **Replace** with both names visible and preserve the old connection until confirmed. Replacing or removing SC should leave every LFO assignment intact.

## Show the reading, envelope, amount and slider together

In the expanded SC view, draw **Reading → Envelope → Amount → Slider** left to right. Plot the raw reading and smoothed envelope on one time axis with distinct line styles. Show the route’s signed depth and actual contribution after curve and range processing. Keep the base handle still, shade the modulation span and mark the live result in the slider’s units. Use the engine’s final value so the marker includes LFO motion and any limits. Label missing input, zero reading, bypass and zero amount separately.

## Conclusion

Test the design with one brightness pulse driving two sliders in different apps at opposite amounts. With LFOs off and room to move, the sliders should travel in opposite directions on the same envelope and settle back to their bases. Then enable an LFO on one slider and unmap its SC. **Only the LFO should keep moving that slider**, and the other route should still respond to the next pulse.
