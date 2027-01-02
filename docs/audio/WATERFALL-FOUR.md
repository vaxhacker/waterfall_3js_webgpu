# Waterfall Four

Four records up to four live inputs from **Audio Mixer**. Start with a single strip, then add parts on the same tape. Each of the four cassettes holds two minutes of audio for this session. Use **Export WAV** before closing the page.

[Try the routing guide offline](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/05926c00df3b726e5d0e3dbb39fafbc17c5949ab/Four-live-guide.zip) · [See the desktop and phone walkthrough in PR 977](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/977#issuecomment-8288849495)

Extract the ZIP and open `index.html`. The practice panel lets you patch inputs and arm tracks without running the mixer. The archive includes 33 screenshots and three measured layouts of the recorder, mixer and waveform editor.

## Play a controller into Four

1. Add **Glassfin** to a MIDI track. Open **KEYBINDINGZ** with K. Choose **Play into → Selected track** and check the instrument name. Try a pad, keyboard shortcut or mapped MIDI note. The strip and Main should meter the sound.
2. In **Audio Mixer**, find **Main**. **Audio Out** chooses the speaker when the browser allows it. **Tape To** sends an independent copy to Four. Choose **Tracks 1/2**. In Explorer, searching **Tape Out** leads to this same menu.
3. Open **Four**. Look for **Main L** and **Main R**. Arm either one. To perform without starting the song, press **Record live** and wait for **Live input**. To play along with the song, use **Record** and start mixer playback.
4. Play a phrase and press **Stop** on Four. Select **Tape** and play the cassette to hear the take.

**WF-33 preview** bypasses the mixer and tape. To record WF-33, add it as the track instrument and choose that track. A USB controller speaker monitors audio independently of the tape patch. Tape assignments stay in this desk session and do not enter song history, presets or Explorer resets.

## Record a single strip

1. In **Audio Mixer**, open **Tape To** on the strip you want to record. Choose **Track 1**. Check that the strip is audible.
2. Open **Four**. Look for the strip name above the first waveform. Arm track 1 and press **Record**. If Four says it is waiting, press **Play** in the mixer.
3. After a few bars, press **Stop** on Four to keep the take. Choose **Tape** and press the deck’s **Play** to hear it.
4. To add another part, disarm track 1. Patch another strip to track 2 and arm only track 2. Rewind, choose **Both** and latch **Mixer Sync**. With the mixer stopped, press **Record** on Four, then start the mixer. Track 1 plays while track 2 records.

**Stop** on Four parks a moving tape. **Stop → 0** rewinds a parked tape. **Cancel** discards the pending recording. To change sources between takes, stop on Four first. Repatching an input that is still being recorded cancels that take. Once Four is finishing a stopped take, you can change the patch safely.

## Choose what goes on tape

| Goal | Tape To in Audio Mixer | Arm on Four |
| --- | --- | --- |
| Keep drums, bass, keys and voice separate | Assign one strip each to 1, 2, 3 and 4 | Arm any subset. Each input records one mono track. |
| Capture the stereo mix | Choose **Tracks 1/2** on **Main** | Press either arm key to light both. Left goes to 1 and right to 2. |
| Keep the mix and two parts you might want to edit | Patch Main to 1/2 and two strips to 3 and 4 | Arm the pair, then arm 3 and 4 separately. |
| Keep a take exactly as it is | Leave its tracks unarmed | Play or scrub them while working on other tracks. |

Inputs start **Off**. A strip can feed one input. An occupied input shows its owner. Set that owner to **Off** to release the input. Main needs both 1 and 2 free. Refusing a busy input keeps the existing routes intact.

Main already contains any strips that feed it. If you recorded a copy of those parts on 3 or 4, bring those tracks down when checking the original stereo balance. Playing all four together can double the parts.

## Listen and move

**Song** plays the mixer, **Tape** plays Four and **Both** lets you hear them together. These buttons control listening only. You can monitor just the old tape while recording a new mixer input. Four plays directly to the speakers. There is no separate tape return strip or route back into its own inputs.

**Mixer Sync** follows mixer Play and Stop in one direction. Switch it off to run the deck independently. Tape speed, playback offsets and scrubbing stay local. Drag one waveform to move just that track while the other three continue. **Master Scrub** moves all four.

## Edit the recording

| Action | What changes |
| --- | --- |
| Record live | Starts the armed inputs immediately while the mixer clock stays stopped. |
| Record | Writes armed inputs from the tape head. At the end it appends up to the two-minute limit. Rewind to start from zero. |
| Select → Punch | Drag across a waveform and adjust **IN** and **OUT**. Arm its source. Punch replaces only that track inside the mark, even for one side of Main. |
| Overdub | Adds the input to the existing sound. A mark isolates one track. Without a mark it layers the armed tracks from the tape head to the end. Rewind if already at the end. |
| Select → Copy → Paste | Copy a range. Choose a point or a long enough range on a recorded track, even on another cassette. A clip that would overrun OUT or the tape stays on the clipboard. |
| Undo | Reverses the most recent edit on that cassette, including an extension. Undoing a stereo take restores the prior pan in both sound banks unless you moved the pan afterward. |
| Export WAV | Opens the shared export dialog for the current stereo tape mix with its effects and head offsets. The WAV does not save an editable four-track project. |

A silent independent input leaves its old tape intact. Main is one stereo source. Hard panning a new take to one side records silence on the opposite side too. A marked punch protects the unmarked side.

## Follow the signal

```mermaid
flowchart LR
  K[Controller, keyboard or MIDI] --> P[Play into]
  P -->|track| I[Instrument and MIDI chain]
  P -->|explicit preview| V[WF-33 audition]
  I -->|Audio To| S[Strip after fader and pan]
  D[DRUMWELT pad] --> S
  S -->|mono| A[Armed inputs]
  S -->|mixer path| M[Stereo Main after limiter]
  M -->|optional pair 1 and 2| A
  A --> W[One recorder worklet]
  W -->|sample pages| T[Four tracks at 48 kHz]
  T --> H[Independent playback heads]
  H --> F[Four effects and stereo mix]
  F --> X[Shared WAV export]
  F --> L[Song / Both / Tape]
  M --> L
  L -->|Audio Out| O[Speakers]
  V --> U[Preview speaker]
```

```mermaid
flowchart TD
  P[Choose Tape To] --> F{Input free?}
  F -->|No| B[Show owner and keep current routes]
  B --> P
  F -->|Yes| A[Arm selected tracks on Four]
  A --> R[Press Record]
  A -->|Record live while stopped| C
  R --> M{Mixer playing?}
  M -->|No| W[Wait for mixer Play]
  W -->|Play| C[Record live inputs]
  W -->|Cancel| K[Keep existing tape]
  M -->|Yes| C
  C -->|Cancel or recording input disconnected| K
  C -->|Stop or tape full| D{Any signal?}
  D -->|No| K
  D -->|Yes| E[Keep the take]
  E --> L[Listen, edit or export]
```

<details>
<summary>Layout measurements from the 1.31 walkthrough</summary>

[![Four with the recording controls, waveform area and listening buttons measured](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/05926c00df3b726e5d0e3dbb39fafbc17c5949ab/slate-01.webp)](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/05926c00df3b726e5d0e3dbb39fafbc17c5949ab/slate-01.webp)

[![Measured mixer dropdown showing which tape inputs are available](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/05926c00df3b726e5d0e3dbb39fafbc17c5949ab/slate-02.webp)](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/05926c00df3b726e5d0e3dbb39fafbc17c5949ab/slate-02.webp)

[![The waveform selection and tape edit controls measured](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/05926c00df3b726e5d0e3dbb39fafbc17c5949ab/slate-03.webp)](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/05926c00df3b726e5d0e3dbb39fafbc17c5949ab/slate-03.webp)

</details>

## Repeat the checks

On a provisioned test host with the project dependencies and Chrome, run these commands from the repository root, one at a time.

```sh
FOUR_STRESS=1 node --test --test-concurrency=1 tests/sdk-music-four.test.mjs tests/sdk-music-export.test.mjs tests/sdk-music-export-files.test.mjs
CHECKS='Controller to Four' node tests/sdk-music-export-browser.mjs
node --test --test-name-pattern='Four|Tape To|cassette' tests/sdk-music-device-windows.test.mjs
FOUR_STRESS=1 CHECKS='Four ' node tests/sdk-music-export-browser.mjs
```

The stress flag enables the exhaustive routing test and the full two-minute browser take. Omit it for the shorter checks. The browser tests inspect recorded samples with speaker output muted.

| Exercise | What to check |
| --- | --- |
| Exclusive routing | Across 59,430 layouts, all 4,844,000 routing attempts keep the one-owner rule, including blocked stereo pairs. |
| Clock and channel order | At 44.1, 48 and 96 kHz, each of 45 input combinations lands on the correct tracks. A 3,871-frame punch reaches its exact end at every rate. A disconnected render block advances the recorder clock with silence. |
| Controls under load | Reverse the faders, send 4,224 more input events across 11 controls and try 1,920 conflicting routes during capture. Exercise 384 scrub keys. Cancel by disconnecting an active input and check the prior take sample for sample. |
| Full cassette | Switch monitors 24 times during a stereo Main plus two-strip take. Expect 5,760,000 samples per lane with finite signal in every ten-second window. |
| Stopped deck | After the effect tail ends, 500 fader changes should process zero strips. Resume with the last setting. |
| Editing | Check a marked punch, Undo, a stereo take with different pan settings in the two banks, a stopped take still converting, and the boundary at the last frame. Verify stereo WAV export. |

The [PR walkthrough](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/977#issuecomment-8288849495) identifies which build produced each measurement. A phone viewport checks layout. Use a physical device to judge touch latency and sound.
