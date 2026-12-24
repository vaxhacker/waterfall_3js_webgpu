# WaterfallSim 1.3.0 • Following a sound from source to output

**The first decision is whether a click will open an editor or change the mix.** The current interface gives both actions the same shape, pressed state and location. A person can open Chant, see the chant controls and still be unable to hear a note. A different click on the same screen can replace their EQ.

[Inspect the edits in the browser study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/audio-1.3.html) · [Measured levels](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/LEVELS-13.md) · [Audio tests](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/QA.md)

## What each control does today

| In the mixer | Role | What actually changes |
|---|---|---|
| Output EQ, Bus glue, Tape, Mixes, Water, Voices, Chant, Synth, Carrier, Rhythm, Reverb, Balances | Navigation | Opens the named editor. Click it again and that editor vanishes. No sound setting changes. |
| Clear solos in that same row | Command | Removes every source and return solo. Can bring several channels back at once. |
| Name or EQ at the top of a strip, or On, Silent or Muted at its foot | Navigation | All send the same selection event. Clicking an already-selected strip can return to Output EQ. |
| + In | Command | Sets the first source level to 20%. Gets replaced by a navigation button. Does not start playback, clear a mute or remove a solo. |
| M and S | Settings | M silences this channel and all its sends. S adds it to the solo group. A muted or empty solo can silence other channels without producing sound. |
| Dry, Pan, Room, Tape A and Tape B | Settings | Dry controls only the direct signal. Sends branch after EQ and pan, before Dry. For complete silence use M. |
| Mixes → Sessions, Carrier mixes, Studio, Environments | Sound presets | Each loads a collection of instrument, time, effect and EQ settings. Preserves strips, Master level, Glue and Tape. Does not load a landscape. |
| Balances → Wide valley, etc. | Balance presets | Change Dry, Pan and Room across the 15 source strips. Preserve sound sources and processing. |
| Chant → Gregorian line etc. | Instrument presets | Adjust the chant voice and its pattern. An instrument preset can raise a source level. |
| Voices → Pine logs | Sound preset | Changes three fire controls from Hidden Sanctuary. It does not light a fire. |
| Voices → Add three calling macaws | Combined command | Adds visible birds and changes call settings. The command disappears. This should require an explicit scene edit. |
| Tape → Master, Return A, Return B | Navigation | Selects one of three independent processors. No send, level or bypass change. |
| Tape → preset or either arrow | Device preset | Replaces the selected deck's sound. On Master this also sets mix to 100% and clears bypass. On returns it leaves existing sends and return levels in place. |
| Tape → Engage or Bypass | Master setting | Engage turns Tape on. Bypass means it is currently engaged. Zero Tape mix still produces a dry signal. |
| Tape return → small source name | Routing setting | Changes the same send as the strip knob and Source sends slider. Off writes −60 dB. Turning it back on writes −12 dB, even if it was previously −22.4 dB. |
| Tape → VU in or out | Display setting | Changes which signal the meter shows. Leaves audio intact. |
| Output EQ → Stereo, Mid/Side, Left/Right | Device setting | Changes processing for the whole output. Mid and Side below it choose which curve to edit. Solo monitors the chosen signal. |
| Output EQ → dropdown, arrows or preset drawer | Device preset | Three ways to apply the same bank of 16 presets. A preset writes both lanes including the one you cannot see. |
| Scale and Adaptive Q | EQ settings | Scale multiplies bell and shelf gains. Adaptive Q narrows a bell as the absolute gain increases. |
| Bus glue → Self or Input | Device setting | Chooses which signal drives compression. Self uses the mix. Input listens to the sidechain envelope. The detector low cut filters Self only. |

**Master** describes processing applied to all audible signals in this scene. A scene load may change the Master settings. **Source** can mean a sound generator feeding a channel or the signal a detector listens to. Use **instrument** for the former and **input** for the latter.

## What the Sound tab does today

| In Simulation → Sound | Role | Consequence |
|---|---|---|
| Connect mic or Use input | Capture action | Requests a device and mutes generated playback. Enabling playback disconnects a microphone. Replacing a source can stop the previous source even when the new request fails. |
| Tab audio | Capture action | Opens the browser picker. Share audio from the playing tab. The original tab plays normally. |
| Audio file | Capture action | Loops a local file silently for detection. |
| Mix | Detector source | Uses the simulator's sound before Glue. Requires playback. |
| Water impacts or Waterfall | Simulation source and setting | Reads simulation events or continuous sensor energy. Also changes pickup strength. Works in silence. |
| Kick or another Sidechain preset | Detector preset | Edits sensitivity, filters and envelope. With no connected destinations it can move a meter without moving any water. |
| Add visual routes | Command | Connects the proposed destinations that have no existing pink connection. Disappears once they are connected. An edit that breaks a preset match can also hide the proposal. |
| Animate the falls | Combined preset and command | Loads Voice and adds available Flow +74% and Spray +86% routes. Works even if no source is connected. |
| Test quiet audio | Combined preset and command | Sets trim to +38 dB, depth to 76%, changes the detector and adds available Flow +68%, Spray +90%, Water hue +43%, Bloom +30% routes. No test signal is generated. |
| Whole track, Bass hits, etc. | Response presets | Change detector and mappings. Existing hand-made connections are protected. |
| Afterimage, Julia glass, etc. | Audiovisual presets | Can change the picture, detector and mappings at once. Afterimage changed 43 top-level fields in the study. |
| Undo music response | Local recovery | Restored the previous state in the measured case. Leaving Sound and returning discarded the Undo control while the changes remained. |
| Reset detector / Restore previous | Limited recovery | Only detector settings are restored. A visual or sound mapping remains. |
| Disconnect input | Command | Stops the input. Saves the mappings and settings. Independent scene followers may still run. |
| Input EQ, input compressor and detector cuts | Detector processing | Shape what drives the animation or compressor key. Input EQ and cuts are skipped for water. External compression applies to mic, tab and file. These controls do not EQ the recorded output. |

**Three kinds of silence need different fixes.** No audible output calls for checking playback, global level, source, mutes and solos. No input meter calls for source and permission checks. A moving input meter with no visible motion calls for checking depth, pause, the mapped target and its range. Changing the compressor threshold is rarely the first useful step.

## Evidence and limitations

The reported two-hour attempt is qualitative evidence of a serious first-use problem. We have no representative participant sample or frequency telemetry. The following priorities rank the exposure and cost of mistakes. No percentages of users are inferred.

The study used the 1.3.0 source for [7e4e416](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/7e4e416), Chrome 154, a fresh isolated desktop profile, real Lit components, native control events and the real settings update function. The [checks](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/audio-1.3.html) include 77 recorded navigation, edit and recovery steps. A separate automated pass invoked 184 preset choices from 22 groups twice, including collapsed groups, using their DOM handlers from a reset Hidden Sanctuary base. Counts refer to different top-level settings. A mapping object can hold several connections. A patch can write an unchanged value. Results apply to the starting state indicated. The permission-free file case uses a locally generated 1 kHz WAV. No live user microphone, screen, account or listening session was used.

- At 1440 × 900 the initial Mixer had 151 button centers in view including individual strip switches, disabled controls, pinning and mapping. At 1366 × 768 there were 137. A phone-sized 390 × 844 viewport still presented 59. These are controls, not 151 different tasks. Screenshot evidence is in the report.
- At 278 × 640 the Sound tab had 470 px of scrolling space for 2,329 px of content. After file connection it had 2,789 px. The control labeled Test quiet audio could be cut off even on the initial screen.
- A custom Output EQ set to Mid/Side, width 122%, gain +5 dB and Side band B +4 dB was reset to Stereo, 100%, 0 dB and 0 dB by Sunken orchard. Wide valley left all four intact. Opening another device and returning removed the EQ history.
- A silent Chant solo, followed by + In, then On, then EQ changes the solo group, sets one source level, navigates to Chant and finally navigates away to Output EQ. The user can correctly read each individual word and still end up in the wrong editor.
- The controls for + In, Clear solos, Restore previous and Add visual routes lost keyboard focus to the document after the corresponding actions.
- A 20% source can still be inaudible while playback is off. A positive dry level can be silent under a mute. A zero dry fader can have an audible return. A single “On” flag cannot explain all three.
- Three independent expert passes judged task flow, device presentation and routing. Their individual heuristic scores were 6.0, 5.5 and 5.8 out of 10. The consistent criticism was missing ownership and feedback. These were AI reviews of the implementation and captures. They cannot substitute for observed first-time humans.

## Priority by task

| First question someone has | Expected exposure | Consequence of a wrong click | Success criterion |
|---|---|---|---|
| Can I listen, make Chant audible and turn it back off? | Very high, reported and always exposed | Silence, unexpected levels or muting the entire output | One stable channel, explicit playback, independent source level, persistent mute and an explanation when another solo blocks it |
| Will this load a sound, change the picture or just open a panel? | Very high, reported in both workspaces | Loss of a custom mix or image | User can predict scope without a tooltip and can undo from another editor |
| Can I get my music to move the water? | High for performers, directly reported | A full-scale meter, no motion, feedback concerns | Input → test → choose a response → visible connections. Each step has a clear state and a way back |
| How do I hear tape on all sounds or on just one? | High among people opening Tape | Accidentally processing the whole scene or twice feeding a return | Selected destination stays named with its bypass state and a meter. A send has one editing location |
| Can I EQ only the sides of a single channel? | High for experienced mixers | Changes the whole mix or wrong curve | Scope, mode and edit lane remain visible together, with a selected-band frequency |
| Can I modulate a return or compress from an external signal? | Specialist and recurring | User thinks a second copy of a control is required | Automation attaches to the original control, with a readable source, amount, range and reset |
| Can I move among devices and come back safely? | High across any longer session | Lost edit context or undo | Selection, focus and history survive navigation. A preset is one reversible gesture |

## Precedents and decisions

- [Logic channel strip controls](https://support.apple.com/guide/logicpro/channel-strip-controls-lgcpbc219210/mac) put processing and sends on strips. Its [linked plug-in windows](https://support.apple.com/guide/logicpro/work-in-the-plug-in-window-lgcpbc21a1fd/mac) give the selected effect a consistent home. Use one editor. Keep the graphical device and automation together. Logic distinguishes [output and master strips](https://support.apple.com/guide/logicpro/channel-strip-types-lgcpbc2192ea/mac). This simulator has one stereo output, so one pinned Master can represent it.
- [Live’s mixer](https://www.ableton.com/en/live-manual/12/the-mixer/) separates track activation, solo and sends. [Device View](https://www.ableton.com/en/live-manual/12/working-with-instruments-and-effects/) associates devices with the selection. [EQ Eight and Glue Compressor](https://www.ableton.com/en/live-manual/12/live-audio-effect-reference/) keep a graph or meter next to the controls. EQ Eight distinguishes processing mode and the curve being edited. Use two clearly labeled choices, an overlay for the other curve and an explicit monitoring state.
- [Discord’s microphone test](https://support.discord.com/hc/en-us/articles/360020641332-Mic-Testing) is a discrete start and stop test. For this app the first check should be silent, temporary and reversible. [Resolume’s audio animation](https://resolume.com/support/en/parameter-animation) and [Live’s Envelope Follower](https://www.ableton.com/en/live-manual/12/max-for-live-devices/#envelope-follower) make the distinction between measuring a source and assigning a target useful. Show both ends and the amount.
- [W3C button semantics](https://www.w3.org/WAI/ARIA/apg/patterns/button/) distinguish one-shot actions and toggles. Use native selection controls for preset banks, explicit switches with stable names for states, and tab semantics only for navigation. A switch should never transform into navigation under the pointer.

## Three layouts considered

| Approach | First-use clarity | Editing speed | Narrow screens | Compatibility and tradeoff |
|---|---|---|---|---|
| Tidy the existing horizontal navigation | Small improvement | Same split between channel and instrument | Continued wrapping and scroll | Minimal work, leaves duplicate ownership and scope errors |
| Strips, pinned Master and one linked device editor | One visible owner | One click to a device, short route to neighboring channels | Scroll strips independently with Master retained, device below | Recommended. Requires channel-aware audio and explicit mapping of historic controls |
| Floating plug-in windows for every device | Familiar for some studio users | Fast comparison with enough screen space | Overlaps scene, harder focus recovery | Many analyzers and window states. Unnecessary for the primary tasks |

## Proposed interaction contract

**Mixer.** Start with a compact playback state, a clearly named sound preset selector and the channel strips. One stationary Master owns master level, final L/R peaks, final processing and output status. Selecting a strip only selects. Opening its instrument or EQ shows the existing value and never plays audio. A device switch has a stable name and a separate On/Off indication. Keep global transport and tempo clearly outside of instrument presets. Mute leaves levels intact. Clearing solos belongs with solo status. A silent channel states the reason. An audio preset describes its scope before applying, then offers one Undo that survives navigation.

**Channel.** Source controls belong to their own instrument. A strip owns pan, level, mute, solo, Room, A and B. Dry remains pre-existing direct gain. Keep an explicit explanation that sends are independent. A return cannot send to itself. Keep one control for each number, with typing, reset, pinning and mapping attached. The editor header always identifies the owner and device, such as “Chant / EQ” or “Master / Tape”. A fixed order of known devices is easier to understand than an unrestricted graph. Idle processors should consume no worklet or analyzer time.

**EQ.** One preset selector, one mode selector and one selected curve. Show both curves in dual mode. Use band numbers and actual frequencies, with filter shape in a menu. Put adaptive Q beside bandwidth and scale beside output gain. Hide or disable inapplicable parameters with a reason. Use one temporary audition state that clears on Escape and navigation. Reset affects this EQ only. Never use numeric sliders as duplicate mode menus.

**Glue.** Give the detector a single source menu, default Self. Put threshold, ratio, attack, release, range, makeup and blend around gain reduction with a visible bypass state. Show the external signal status when selected. Keep the detector low cut explicitly scoped to detection. One preset selector. No second set of timing controls below it.

**Tape.** Keep the face, needles and reels. Open the Master device or the tape return directly from its strip. The device edits tape color and motion. Keep sends on sources and pan, level, room and mute on returns. Show input and output as meter views. Put A B C D SC underneath the knob with no grid expansion. Preserve continuous speed, appropriate reference marks and precise entry.

**Input.** Give it its own window, accessible from the main workspace and from a mapping. A single source selector is followed by a permission action only when needed. State whether the signal is heard, captured, or only measured. Provide “Test input” with an input meter and peak hold, a temporary response preview on a small isolated display and “Stop test”. Never write the scene or start audible monitoring during this test. Offer a local example signal when disconnected, clearly distinguished from the selected device. Preserve an active source on cancellation when possible. Explain any microphone/playback conflict before switching. Keep detector tuning and input processing in the same window. Separate response presets from source selection. Preview exactly which settings, image edits and routes are included, then apply atomically. Preserve manual connections. Keep a visible list of targets and one undo through navigation. Distinguish “No signal”, “Below threshold”, “No targets”, “Depth zero”, “Paused” and “Moving N targets”.

## Test the plan before shipping

Use [moderated task observation](https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing). Give a fresh profile and the goal in ordinary words, with no control names. Recruit first-time listeners, people sharing a music tab, and experienced mixers. Participation is voluntary. Do not ask the original testers to repeat a frustrating session. Capture first choice, prediction, completion without help, wrong-scope changes, recovery, time and confidence. Use one build per first-use task to avoid teaching the next attempt. Compare recordings only with permission.

1. “Keep this picture. Add a chant, hear it alone, then bring the other sounds back and remove the chant.” Verify the other levels, room, pan, solo and image.
2. “Put tape on the falling water alone. Make it more unstable without changing the dry volume. Then remove the effect.” Verify untouched Master and other sends.
3. “Make the sides brighter and leave the center alone. Listen to the difference. Return to the previous sound.” Test stereo, mono and anti-phase fixtures.
4. “Try another sound. Keep your EQ. Go to another instrument and return to the original sound.” Verify an exact before/after diff and focus.
5. “Check a quiet input without changing the scene. Now make just the spray react. Stop the signal.” Verify no changed fields during testing, no leaked audio and a single visible destination after mapping.
6. “Cancel sharing, try again, pause, resume, switch inputs and remove the connection.” Test permission denial, a missing audio track, ended tracks, source replacement, zero depth and a silent source.
7. “Use a kick to compress a different sound. Turn off the kick and describe what the meter says.” Check missing signal, a self detector, an external key and recoverable bypass.
8. Repeat on a narrow window, at 200% zoom, with keyboard only and with a long custom theme font. No hidden focus, inaccessible selector, unannounced destructive action or persistent solo is acceptable.

**Proposed release gates.** No unintended scene or channel changes in the scripted suite. Every preset can be undone after navigating away. Reference, offline and browser measurements agree on channel isolation, timing and bypass. No layout movement on normal routing edits. At least four of five new testers in each relevant task group can finish each core task unaided and correctly predict its scope. A destructive wrong-scope mistake blocks release regardless of average. These are proposed targets. Human validation is still outstanding.
