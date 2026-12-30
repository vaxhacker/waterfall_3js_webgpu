# One Wave verification

Run these from the repository root with project dependencies installed. The tests use synthetic signals. No external ports, downloads or private library are needed. Choose a fresh directory for the reports. Set CHROME to an installed Chromium executable if Playwright has no browser installed.

```sh
node --test --test-concurrency=1 tests/sdk-{music,midi-effects,one-wave,piano-review}.test.mjs
node tests/the-squirts/music.mjs --only onewave --focused --out .cache/one-wave
WAVE_REPORT=.cache/one-wave/gestures.json node tests/the-squirts/one-wave-browser.mjs
```

The browser starts with an isolated stereo fixture and the real channel, reader settings and instrument editor. The playing tests capture audition messages at the preview boundary. The signal tests separately exercise the audio reader. Full desk checks involving the local library are listed below for the installed edition.

## 1. Make a loop from one recording

| Step | Action | Required result |
| --- | --- | --- |
| 1 | Open Sample. Inspect the instrument and change modes twice. | Only the sound editor is present. The device has no project transport, performance strip, keys or file picker. MIDI Piano opens separately. |
| 2 | Toggle Gate, Snap, Reverse and Retrigger twice. Drag Start, End, Root and Calibrate. | Each action updates its own channel setting. The other end of a trim stays put. At least 1% remains playable. |
| 3 | Drag the two white edges inward. Try all time and level zoom values, then Stereo, Left and Right. | Zoom changes the view. The two channel outlines differ. Viewing edits no song parameters. |
| 4 | Visit Off, Preserve, Fit beats and Re-pitch. Switch between Tones, Texture and Beats. | Warp hides in Wavetable. Fit beats and Re-pitch expose beat entry. Grain and marker controls belong to Preserve and Fit beats. |
| 5 | Drag grain length and both time markers. Use Reset markers. Enter minimum and maximum beats, select each musical length, halve, double, fit and type a source tempo. | Reset centers both markers. Beat values quantize to 1/16 of a beat. The nominal output length follows the chosen clock. |
| 6 | Switch to Loop. Try Link start, Ping-pong and Play tail. Turn the first two off and edit both boundaries and Crossfade. | Link start replaces the first repeat control. Ping-pong replaces crossfade. The minimum repeat interval is 2%. |
| 7 | Drag both gold boundaries forward and again with Reverse on. Reset the program, Undo and Redo. | Reverse flips the mapping from horizontal motion to source position. History restores the complete patch, including the previous mode. |

## 2. Build a moving lead

| Step | Action | Required result |
| --- | --- | --- |
| 1 | Switch to Wavetable. Drag the gold source position. Change Keep attack, Position and Motion. | The frame control appears and Warp hides. The selected recording ID stays constant. The signal test checks all 32 frames. |
| 2 | Try all octaves, voice counts and unison sizes. Move transpose, fine pitch, bend range, glide, detune and width. | Pitch offsets remain independent. A width or detune edit can enable the second voice. |
| 3 | Switch the filter off and edit cutoff, resonance, drive, key tracking and filter velocity. Try the four filters and both slopes. | The edited filter activates. Other parameters remain unchanged except the documented enabling switch. |
| 4 | Enable FM. Try every waveform. Turn depth and fine tuning, then swap Ratio and Fixed Hz and turn each dial. | Only the applicable tuning dial appears. The stored values survive the switch. |
| 5 | Drag each of the four handles on each envelope. Enter both limits of every stage. Edit curves, signed depths and pitch Initial, Peak, End and Loop. | Decay can change sustain as well. The graphs and numeric fields share the same values. Filter and pitch depths can enable their envelopes. |
| 6 | Open LFOs and matrix. Select both oscillators’ shapes, free rates, sync divisions, depths, fades and retrigger switches. | Free rate and musical division alternate with Sync. Edits on one oscillator leave the other unchanged. |
| 7 | Select each source and target on all six rows. Move every depth and the global amount. Edit key scale, velocity response, level and pan. | Only the selected row changes. Every field has an action in the browser report and an independent measurable signal test. |

For each range the browser uses a pointer drag, Home, a right arrow, End and restoration. Numeric entries commit on Enter. Every discrete menu option and both switch states are exercised. The test fails on an unexpected second edit, a mismatched displayed value or an unvisited patch key. The selected recording occupies two numeric ID fields and is excluded from the 114 settings.

## 3. Try to leave a note stuck

Start with audition off. Send a note, arm the input, then send a note on the wrong channel. Neither should sound. Send a note on the correct channel, hold CC64 and release with a velocity-zero note. Verify that the note ends on pedal release. Repeat with CC120 and CC123, including wrong-channel messages. Neither panic should leave a pedal latched.

Hold a hardware bend while typing a bracket into a search field. Its release must leave the bend untouched. Hold both bracket shortcuts and release them in reverse order. The earlier shortcut and then the hardware bend must return. Send CC1 and pressure together. Hold the same note on the computer keyboard and the test port, release them separately, replace the input and check that a new input requires a fresh opt-in. See the MIDI section in the gesture report.

## 4. Read the evidence

- In `gestures.json`, each entry under `rows` names the action, prior value and new value. The summary counts settings, switches, menus, sliders, rotary dials, number fields and marker drags separately.
- In `onewave.json`, `focused.effects` contains a control-specific before/after comparison. Two identical baseline renders must match exactly. A single changed value must give finite stereo RMS difference above 0.0000001. Bend range uses a live wheel. A nonzero difference confirms a signal path and says nothing about musical preference.
- `focused.grid.fields` records the tick count and values used for every pair. Every legal tick is checked for acceptance and exact storage. Each of 6,441 unordered control pairs uses every value on axes with up to 11 ticks, otherwise low, middle and high. Impossible edge pairs must be rejected. The grid uses short stereo reader blocks followed by a stop and silence check. Muted settings and very slow attacks may be silent.
- Additional full products exercise sample switches with Warp modes and styles, loop switches with Warp modes and styles, all 101 wavetable positions with reverse, snap, unison, voices and retrigger, both LFOs’ shape, sync, division and retrigger settings, the filter/FM switches and types in all modes, and each routing row’s 11 sources × 8 targets × 201 depths. These are independent groups. They do not exhaust the joint space of every control.
- The full stored patch count is exact per fixed recording, including inactive settings. Region pairs use a triangular index so invalid edge crossings consume no slots. `--grid FIRST:COUNT` selects a zero-based slice instead of pair and group testing. It never converts the full index to a floating point number. Keep the same code revision and record the range for reproduction.

```sh
node tests/the-squirts/music.mjs --only onewave --focused --quick --grid 82337:7 --out .cache/one-wave-replay
```

## 5. Installed desk and human checks

1. Search the six banks, page through all results and filter by pack and favorites. Preview a sound and cancel. The saved song must match byte for byte. Load a sound and save a non-default patch. Reopen the project in a fresh desk. Verify its recording and controls. Delay an earlier selection, load another sound and check the late result cannot win.
2. Hold a key and close the editor while MIDI Piano is open. Play a chord there, change channel with sustain held and release. Check that the previous channel receives note-offs. The song and WAV export must exclude audition notes. Check bypass, mute, blur and the desktop stop action separately.
3. Fit the same recording to four beats at 90, 120 and 180 BPM. Compare duration and pitch at the root and one octave above. Repeat in Preserve and Re-pitch. Listen for smeared attacks, clicks at loop boundaries, high-register aliasing and changes in stereo level. Record listening observations separately from automated checks.
4. Repeat sustain, unplug, channel changes, disarm and bend recentering on a connected physical controller and receiver before closing the hardware checks. A simulated port cannot verify the cable, driver or receiver.
