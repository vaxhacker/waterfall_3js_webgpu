# Let each slider follow independently

**The follower belongs to the sidechain on one destination.** Map Wind level to Spray and Mist density. Set a short release on Spray and a long one on Mist density. Both sliders see the same gust, but Mist density eases back more slowly. Each can still have its own direction, amount and endpoints. The existing source controls affect every listener, so leave those alone when shaping just one slider.

## Follow the reading before applying the destination range

An envelope follower responds to the level it receives. An envelope generator needs a trigger and runs its own shape. The distinction matters when a reading rises halfway and stays there. With enough time, the follower approaches that halfway value. There is no second envelope to start or sustain setting to choose. Ableton's devices illustrate separate rise and fall alongside destination scaling ([Live manual, Max for Live devices](https://www.ableton.com/en/live-manual/11/max-for-live-devices/)). WaterfallSim gives each connection its own time constants so a single reading can produce several different movements.

**One detector can serve many routes.** Audio detection already estimates a level. Peak detection and RMS measurement have different responses ([JUCE BallisticsFilter](https://docs.juce.com/develop/classjuce_1_1dsp_1_1BallisticsFilter.html)). Running a new detector per destination would duplicate that work. Water, picture and score lanes already provide control values too. [The playback engine](../../src/sim/modulation.ts) takes the selected level or pulse, factors out signed depth, follows the magnitude and restores depth. The existing [mapping calculation](../../src/sim/route-value.ts) applies the learned span, direction, curve, endpoints and amount. Relative mappings work without a range. A fast local response cannot recover detail removed by slower shared smoothing.

**Learn range measures what actually reaches the range.** A short peak can be 90% at the source and reach only 55% after a slow attack. Learning from the incoming peak would leave part of the slider travel unused. With the follower enabled, the range display measures the smoothed level. Changing the input or bypassing the follower cancels a measurement in progress. Relearn after changing the response if the endpoints no longer fit.

## One clock makes the timing predictable

[The envelope calculation](../../src/sim/route-envelope.ts) closes a fraction of the remaining gap each step. For elapsed time Δt and time setting τ in the same units, that fraction is `1 − exp(−Δt / τ)`. One time constant covers about **63.2%** of a step and three cover about 95% ([Web Audio specification](https://www.w3.org/TR/webaudio-1.1/#dom-audioparam-settargetattime)). Some implementations label the time to reach 99% instead ([MusicDSP comparison](https://www.musicdsp.org/en/latest/Analysis/136-envelope-follower-with-different-attack-and-release.html)). The fields here use the first convention. These are control signals sampled by the simulation, so the next available sample limits how soon a short setting can be observed.

Attack acts on rising levels. Hold delays a fall after the last rising or equal sample, borrowing the delay before release familiar from gate controls ([FabFilter Pro-G manual, page 10](https://www.fabfilter.com/downloads/pdf/help/ffprog-manual.pdf#page=10)). A step crossing the end of Hold spends only its remaining time on Release. Zero attack or release follows the next eligible sample immediately. The initial settings of 40, 0 and 280 ms are design choices. Each setting accepts whole milliseconds from 0 through 5000.

## Separate saved choices, playback and display

[The sparse tables](../../src/sim/route-tables.ts) group connection settings for migration, locks, reset, replacement and history. Each authored follower saves enabled, attack, hold and release. Bypass leaves the numbers in place. Disconnect keeps the assignment ready for reconnect. Existing scenes have an empty table, which is omitted from their files. [Validation](../../src/sim/config.ts) and live edits check the same bounds. Assignments still need an eligible target.

[Runtime state](../../src/sim/route-followers.ts) belongs to the playback owner and destination. A fresh connection, replacement device, changed lane, scene reload or rewind starts at the current reading. A normal edit copies the current tail into a separate state for the edited scene. A render frame and its control owner share the same state. Independent A/B scenes keep separate states. The simulation clock handles repeated reads, pause and the partial tick between drawing and simulation. Saving a feedback path reads the existing level. No live device, previous level or trace goes into a file or share link.

## One route on screen

The [Max for Live Essentials pack](https://www.ableton.com/en/packs/max-live-essentials/) lists a follower, a function generator and an LFO. In the Live 12 manual, [Envelope Follower](https://www.ableton.com/en/live-manual/12/max-for-live-devices/#envelope-follower) follows the incoming amplitude, [Envelope MIDI](https://www.ableton.com/en/live-manual/12/max-for-live-devices/#envelope-midi) starts its own envelope from a note, [LFO](https://www.ableton.com/en/live-manual/12/max-for-live-devices/#lfo) repeats a waveform and [Shaper](https://www.ableton.com/en/live-manual/12/max-for-live-devices/#shaper) lets the user draw one. The useful common interaction is that the graph gives its space to the assignment list.

[The Matrix](../../src/ui/input-targets.ts) opens on assignments. Selecting a destination swaps the list for one editor. Returning restores keyboard focus to the same row. The Signals and Input views keep their inline editing so switching readings stays quick. The quick Source picker in the separate mapping work remains a shortcut.

[SC and Matrix](../../src/ui/sidechain-fields.ts) share [one timing control](../../src/ui/route-follower.ts) and [one live trace](../../src/ui/follower-trace.ts). The solid line is the final published slider position, including other assignments, rounding and manual holds. The axis uses the same linear or logarithmic scale as the dial. Dashed marks show the authored endpoints. A fixed range draws both at one position. The plot keeps the full scale even when partial Amount or a second modulation source moves the result beyond the chosen span. Line patterns and labels remain distinguishable without hue ([W3C guidance on color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color)).

Only a visible scope keeps recent points, up to 120 over three seconds. Reads at the same simulation time update the last point. A rewind, gap over 300 ms or change of source clears the trace. Reduced motion keeps the numbers and hides the scrolling plot.

## New sources and new responses have different entry points

A new reading needs a stable source ID, eligibility rules, a label and a level provider. Existing destination timing then works automatically. A new response such as a rate limiter belongs beside the envelope calculation, with its own validated inputs and state. Add a discriminated response type when a second behavior exists. Keep the existing follower shape readable as the first version. A triggered generator would need a trigger contract and belongs at the source stage.

**The current identity supports one SC connection per destination.** Multiple independent SC inputs on one dial would require persisted connection IDs, a mixing rule and an upgrade path for the sparse tables. They would also change how the editor addresses Undo and how the level display selects a connection. [Engine tests](../../tests/sidechain.test.mjs) and [browser tests](../../tests/input-window.mjs) cover the present boundary.

## Conclusion

The useful next extension is a response with a different timing rule that can use the same source and range. The acceptance test is straightforward. Two simultaneous destinations should respond differently while the original detector, a neighboring oscillator and the saved base values stay unchanged. Closing both editors must leave that behavior intact.
