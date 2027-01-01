# Duet two-track mixer

For the workstation, see [WaterfallMusic](../../packages/waterfall-core/music/waterfallmusic/README.md), including
[recording credits](../../packages/waterfall-core/music/waterfallmusic/README.md#recording-credits) and
[Constellation audio effects](../../packages/waterfall-core/music/waterfallmusic/README.md#constellation-audio-effects).

In the WaterfallSuite checkout, run `npm run test:sdk` and open
`.cache/sdk/mixer.html`. In the generated Studio project, open `mixer.html`
on the local server or choose **Apps → Duet**. See `examples/README.md`
in the checkout for setup.

For separate **Mixer**, **Equalizer** and **History** windows, open the Studio
project’s `local/duet.html` or its standalone copy in the checkout at
`.cache/sdk/duet.html`. Click a track’s EQ graph to open its equalizer.

## Copy an EQ between tracks without loading audio

1. On **Track 1**, choose **Wide banks** and set **Trim** to −6 dB.
   The curve moves down. **Undo** and **Redo** affect only this track.
2. Choose **Save EQ**. On **Track 2**, use **Load EQ** to open
   `track-1.eq.json`. Look for **EQ loaded** and matching curves.
   The file holds the equalizer settings. Each track keeps its own level,
   pan and audio.
3. On **Track 2**, choose **Undo** to restore its original curve.

## Listen and export

Turn down your device volume. Use **Add audio** on each track to choose
two short local recordings. When both waveforms appear, press **Play**.
Switch **Solo** on for Track 1, then off to hear both again. Move **Pan**
left on one track and right on the other. Seeking pauses playback.
Press **Play** to continue from the cursor.

**Export WAV** saves `duet.wav` from the beginning through the end of the
longest clip, with the current mute and solo choices. If the mix clips,
lower **Level** on the tracks and export again.

[clips.ts](../../packages/waterfall-core/music/clips.ts) keeps an edit history per track.
[transport.ts](../../packages/waterfall-core/music/transport.ts) connects the same EQ, pan and gain stages for
playback and stereo WAV export. [desktop.ts](../../packages/waterfall-core/music/desktop.ts) pauses playback
when you close **Mixer** on the Duet desktop. Reopen it and press **Play**
to resume with the same recordings and settings.
