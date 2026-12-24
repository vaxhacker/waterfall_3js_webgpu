# Replay the last splash with sound

1. Enable sound in **Mixer**. Check that the Master meter moves. Choose **U → Enable replay** before you throw.
2. Drop a ball, skip a stone or play an instrument. Press **U** to stop and inspect the last few seconds.
3. Look for **WebM with simulator sound**. Choose **Unmute replay** to hear it. Slowing or muting the preview does not change the saved speed or audio.
4. Choose **Save replay** for the WebM. GIF, animated PNG and still images have no soundtrack. Enable replay again to catch another throw.

The rolling capture keeps up to six seconds. For longer takes, press **V** for the [video recorder](GUIDE.md#catch-the-splash).

## What gets recorded

Replay uses a stereo tap after the simulator's Master output. Only sound already enabled at the time you arm replay can enter the clip. Switching sound on halfway through a silent capture leaves that capture silent. Turning a source down or muting it during an audible take changes the mix.

The recorder does not request the microphone, shared tab, desktop or a file from Input. A sidechain can still change a generated instrument that you hear. A browser that can encode VP8 video but lacks a usable audio track reader or Opus encoder can still save **Silent WebM**. The review tells you if requested sound was unavailable.

## Timing and limits

[The rolling buffer](../src/sim/replay.ts) reserves room for [stereo samples](../src/sim/replay-audio.ts) inside the existing 12 MiB media budget. At 48 kHz the ring uses 1,392,000 bytes. It covers the retained video window, a held frame and clock jitter. If the picture freezes for more than one second, the clock drops the same extra interval from sound and picture. Encoding starts when the clip ends, so turning on replay avoids continuous Opus encoding.
