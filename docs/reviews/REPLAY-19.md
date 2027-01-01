# Hear the splash again

1. Enable sound in **Mixer**. Check that the Master meter moves. Choose **U → Enable replay** before you throw.
2. Drop a ball, skip a stone or play an instrument. Press **U** to stop and inspect the last few seconds.
3. Look for **WebM with simulator sound**. Choose **Unmute replay** to hear it. Slowing or muting the preview does not change the saved speed or audio.
4. Choose **Save replay** for the WebM. GIF, animated PNG and still images have no soundtrack. Enable replay again to catch another throw.

The rolling capture keeps up to six seconds. For longer takes, press **V** for the [video recorder](../GUIDE.md#catch-the-splash).

## What gets recorded

Replay uses a stereo tap after the simulator's Master output. Only sound already enabled at the time you arm replay can enter the clip. Switching sound on halfway through a silent capture leaves that capture silent. Turning a source down or muting it during an audible take changes the mix.

The recorder does not request the microphone, shared tab, desktop or a file from Input. A sidechain can still change a generated instrument that you hear. A browser that can encode VP8 video but lacks a usable audio track reader or Opus encoder can still save **Silent WebM**. The review tells you if requested sound was unavailable.

## Timing and limits

[The rolling buffer](../../packages/waterfall-core/src/sim/replay.ts) reserves room for [stereo samples](../../packages/waterfall-core/src/sim/replay-audio.ts) inside the existing 12 MiB media budget. At 48 kHz the ring uses 1,392,000 bytes. It covers the retained video window, a held frame and clock jitter. If the picture freezes for more than one second, the clock drops the same extra interval from sound and picture. Encoding starts when the clip ends, so turning on replay avoids continuous Opus encoding.

The [browser test](../../tests/replay-audio.mjs) uses the real Carrier instrument and distinct tones for each ear. The timing checks used headless Chrome 154. Longer test clips were independently decoded with FFmpeg.

| Capture | Video | Decoded sound | Observed cue mismatch |
| --- | ---: | ---: | ---: |
| 320 px review, 420 Hz left and 450 Hz right | 1.610 s | 1.610 s | 3 ms |
| Integrated build, same two tones | 1.609 s | 1.609 s | 0 ms at test resolution |
| 48 kHz, 10.4 s session with 2.45 s hold | 5.818 s | 5.818 s | ≤50 ms over 10 transitions |
| 44.1 kHz, 9.2 s session with 1.55 s hold | 5.508 s | 5.508 s | ≤38 ms over 10 transitions |

Tests covered missing encoders, a processor that accepts video only, encoder failure and silent capture. All six test taps stopped and detached exactly once. No input device was requested. These are measurements on one host. Test your target browser and hardware before a performance.
