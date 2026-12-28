# TIDEGLASS acceptance checklist

This is the working checklist for the [mastering EQ](TIDEGLASS.md). Keep it with the implementation. Check an item when the indicated behavior has been exercised. Leave device-dependent items open until there is a dated measurement for the target setup.

## Sound and signal path

- [x] Keep the existing playback and recording clock. Playback follows the device up to 48 kHz. Higher rates are offline design probes.
- [x] Preserve Classic defaults, historical strip addresses, saved scenes, macros, automation and links. Keep input detection separate.
- [x] Run the same EQ on source strips, both returns and the Master. Opening or closing a meter must leave playback unaffected.
- [x] Provide minimum phase, plus linear STD, High and Max with integer dry delays. At 48 kHz the linear filters have 4,096, 8,192 and 16,384 taps.
- [x] Offer internal 2× processing with band-limited conversion, including a longer transition filter on low-rate devices. Clamp the effective frequency below Nyquist without changing the saved frequency.
- [x] Preserve long resonances through short inputs. Exercise the native recursive fallback and the worklet after loading.
- [x] Compute the graph from the actual processing settings, including mix, trim, phase cancellation, finite resolution and both channels.
- [x] Route Stereo, Left/Right and Mid/Side. Preserve both curves when changing mode. Support width, global cuts, gain scale, adaptive Q, trim, mix and bypass.

## Editing and monitoring

- [x] Eight independently enabled bands per curve. Support bells, shelves, notch, band-pass and 12, 24 and 48 dB/octave cuts.
- [x] Offer 20–20,000 Hz, ±24 dB, 0.04 dB gain steps and exact entry. Preserve hundredths when changing a different parameter.
- [x] Limit shelf and 24 dB cut Q to 0.35–1.41, bell Q to 0.05–20 and fix Q for 12 dB cuts. Apply bounds consistently to dials, graph and numeric entry.
- [x] Show colored points, both response curves and the current filter readout. Auto-scale or zoom from ±3 to ±24 dB.
- [x] Compare whole-curve output at the active band center if linear phase differs from minimum phase by at least 0.25 dB. Offer an undoable switch for the entire EQ.
- [x] Edit by pointer, touch and keyboard. Double-click for exact entry, accept kHz shorthand, Shift-drag Q, wheel over a handle for Q, Alt to hold frequency.
- [x] Hunt a narrow region, snap through the ninth overtone, release or Escape to restore playback. Ignore a disabled hunt.
- [x] Select individual or combined filter solos, audition a frequency region and listen to a single channel.
- [x] Link only deliberate edits. Preserve the opposite mute when waking a band. Copy, swap, undo, redo, reset a band or row and disable all bands without losing values.
- [x] Show pre/post third-octave analysis, analyzer only, freeze and resettable stereo peaks. Use 31 positions, disabling bins beyond the host passband.
- [x] Offer second- or sixth-order analysis, RMS or peak, fixed and split speeds, timed or infinite hold, flat/A/C weighting, gain, width and four styles. Save zoom and preferences without gain.

## Portable settings

- [x] Include five factory examples. Recall, replace, rename and delete user presets across strips.
- [x] Validate JSON banks in full before a single storage write. Preserve existing names and leave live settings unchanged during import.
- [x] Exchange one complete editable curve as CSV, including the inactive lane and disabled bands. Reject invalid, ambiguous or incomplete files.
- [x] Export authored values from the active strip and apply a valid file through one undoable edit. Keep routes, unrelated inserts, host rate and library contents unchanged.
- [x] Respect a second selection while a file is loading. Discard reads when the editor closes or changes scenes. Resolve older fractional selectors as playback does.

## Timing, numerical accuracy and delivery

- [x] Align dry/wet paths and parallel sources with serial EQ, Glue and Converter delays. Check rapid reversals, stale taps, cold loads, interrupted changes and cleanup.
- [x] Keep a neutral delayed return silent. Preserve trim across live engine switches and reorders. Use sampled automation when aligning a two-deck dissolve.
- [x] Measure playback against the preview, including 96 mastering and 990 Classic frequency points, without using the plot to generate the test signal.
- [x] Compare 44.1, 48, 88.2, 96, 176.4 and 192 kHz designs. Report latency, memory per lane and frequency response.
- [x] Compare the 2× implementation against an independent direct reference. Check magnitude, phase and cancellation at the correct delay.
- [x] Measure sharp bass correction, pre-ringing and residual tails with synthetic signals. Distinguish finite-resolution effects from implementation errors.
- [x] Measure live edit cost and signal continuity against a bypass baseline in a muted browser. Record actual sample rate and mark missing counters explicitly.
- [x] Build replacement filters before fading out the current signal. Exercise interrupted edits and immediate bypass even when both paths report zero delay.
- [x] Check Mid/Side decoding against independent left and right sample values at both width limits, with a dry mix and trim. Exercise the long and short 2× filters.
- [x] Verify the last queued edit reaches playback after the UI stops updating. Closing the editor's processor during a handoff must cancel pending work.
- [x] Exercise a simultaneous Max to STD change and cold Converter startup in both rack orders. Simulate both success and failure while changing the shared delay.
- [x] Encode and decode a short burst through the clip capture connection. Verify the delayed and trimmed copy survives the source stopping and the previous capture detaching.

## Open checks before release

Keep each result with the tested revision, date, browser, CPU, output device, configured device rate and actual context rate. Record the failure and reproduction steps if a check fails.

- [ ] Run `node tests/mastering-delivery.mjs --device` on an idle system, then under sustained load. Capture base latency, command and timer percentiles, channel checks, elapsed audio time, underrun events and lost milliseconds. Require valid counters, zero underruns and zero lost time.
- [ ] On a low-powered device, repeat with both curves active in a full rack. Exercise simultaneous automation and rapid changes among bypass, Minimum and Max. Check for missing audio and measure whether edits stall the UI.
- [ ] Record an impulse and a sustained tone with dry and parallel return paths. Verify first-sample alignment, recording start, stop and remaining decay against the declared delays.
- [ ] On hardware, cold-load Converter while simultaneously reducing another processor's intrinsic delay. Check parallel channels stay aligned during loading and after the handoff. Repeat with a failed load. The [scheduling tests](../../tests/mastering-timing.test.mjs) cover the control path independently.
- [ ] Rehearse integration with the pending mixer and settings changes. Preserve released control indices. Replay legacy scenes and banks on the combined tree. Compare against the [setting order tests](../../tests/mastering-settings.test.mjs).
- [ ] Run combined release suites and check desktop, phone, device routing, touch editing and recording with the integrated build. Before any future host rate change, also measure two decks, reverb scheduling, decoded audio, recorded duration and replay sync.

## Recorded measurements

These checks compare Waterfall playback, equations and editor predictions. They establish how this implementation behaves. Keep measurements from different rates and test curves separate.

| Test | Evidence |
| --- | --- |
| [Independent rate conversion](../../tests/mastering-reference.test.mjs) | Compare native two-phase processing with explicit zero insertion, high-rate biquads, a separately calculated window and decimation. Exercise all seven filter types, an impulse and three tones at 16, 32, 44.1, 48 and 96 kHz. Require exact flat delay and errors below 0.0001 dB and 0.00001 radians at those tones. |
| [Worklet](../../tests/mastering-worklet.test.mjs) | Check both phases, unequal block sizes, independent channels, a missing and returning right channel and a 20 Hz tail. |
| [Filter stability](../../tests/mastering.test.mjs) | Verify 280 combinations of shape, gain, Q, frequency and rate. Compare cached previews against direct tap sums across ten designs on a single reused automation frame. |
| [Analyzer](../../tests/third-octave.test.mjs) | Check both orders at 16, 32, 44.1 and 48 kHz. Require 26, 29, 30 and 31 usable bands respectively. Test the same signal in whole and uneven blocks. |
| [Rate and bass study](../../tests/mastering-rates.mjs) | At 48 kHz, 2×, 20 Hz and Q 20, a +24 dB bell measures +2.91, +5.07 and +9.41 dB in STD, High and Max. A notch measures −0.51, −1.09 and −1.32 dB. Linear filters ring symmetrically around the delayed attack. |
| [Offline renders](../../tests/mastering-render.mjs) | On the same bell, native minimum phase reached +23.997 dB and the worklet +23.999 dB. Both notches exceeded 126 dB depth. Worst preview error across the mastering sweep was below 0.000002 dB. |
| [Stereo and automation](../../tests/mastering-render.mjs) | Check 64 channel impulses with 60% mix, −6 dB trim and 0% or 160% width across four rates and four engines. After 24 edits in 115 ms, compare the last 100 ms of each channel to the calculated RMS level. |
| [Recording](../../tests/mastering-capture.mjs) | Three muted Chrome recordings at 44.1 kHz on 28 Dec 2026 UTC measured 185.735 ms between copies of a 65 ms burst and −5.997 dB of trim. Targets were 185.760 ms and −6 dB. The same-track reference cancels encoder startup delay. A physical recording with a parallel return remains open. |
| [Automated racks](../../tests/mastering-timing.test.mjs) | Check 480 control updates at four rates against independent source, return and Master delays. Cancel a queued rebuild after 32 rapid edits and verify the retired paths disconnect. |
| [Muted live graph](../../tests/mastering-delivery.mjs) | On 28 Dec 2026 UTC, Chrome at 44.1 kHz initially reported 12 silent channel blocks during Minimum 2× edits. After fixing the handoff, two 1.5 s runs per mode found zero missing or invalid blocks. Both channels responded to −6 dB trim within 0.01 dB. Software runs have no device counters. |
| [File and editor tests](../../tests/eq-panel.mjs) | Transfer a Master file to Return A and restore the saved return curve with automation masking a saved gain. Check the legacy address, both curves, undo, redo, invalid files, overlapping reads and scene changes. [Codec tests](../../tests/mastering-exchange.test.mjs) exercise all 91 settings. [Strip tests](../../tests/mastering-settings.test.mjs) round-trip them through every strip, including the dormant lane and legacy aliases. |

The last muted sweep used two logical CPUs. Its 95th-percentile timer intervals were 16.3 ms in bypass, 16.9 ms in Minimum 2× and 36.2 ms in Max 2×. The immediate update call took at most 0.2 ms at that percentile. A longer timer interval can include a deferred filter build. These short observations do not establish device performance.
