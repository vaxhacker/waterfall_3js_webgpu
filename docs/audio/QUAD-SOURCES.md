# A listening map for four channels

Try the onset of a storm, then turn toward the same rain as it shifts in front of you. For a stranger take on water, compare real drops to bubbles patched on a modular synth.

These are links to originals the recordists mark [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Sign in to Freesound for the original files. The web previews lose the rear pair. Keep the source page with each take so you can check the microphone order later.

## Four speakers in one WAV

BlueDelta gives the order on each of these pages as front left, front right, rear left, rear right. The recordings use a four-mic IRT cross. Start quietly, especially with the first two.

| Start with | Original | Listen for |
| --- | --- | --- |
| [A strike before the rain](https://freesound.org/people/BlueDelta/sounds/446753/) | 1:02 · 48 kHz · 24 bit | The uncompressed attack, followed by the space around it. Leave headroom. |
| [Low thunder and rain](https://freesound.org/people/BlueDelta/sounds/367222/) | 2:02 · 48 kHz · 24 bit | The author slowed this take to 70%. From 1:20 to 1:41 the rain moves to the front. Try a 30-second slice starting at 1:15. |
| [Nightingales, full night take](https://freesound.org/people/BlueDelta/sounds/446212/) | 30:29 · 44.1 kHz · 24 bit | Two villages answer each other with bells at the start. Around 12:46 a roe deer calls. Follow the changing echoes at 13:29 and 17:14. |
| [Two jets crossing overhead](https://freesound.org/people/BlueDelta/sounds/447632/) | 1:03 · 48 kHz · 24 bit | A routing check. The flight should pass from front left toward rear right. |

## Two synthesizer takes

Both are one-minute, four-channel, 96 kHz, 24-bit originals by cabled_mess. The pages give the channel count but leave speaker order unspecified. Check the file layout and confirm orientation before relying on a particular direction.

- [Synthetic watery bubbles](https://freesound.org/people/cabled_mess/sounds/756471/) uses an analog modular patch. Try a tight loop with a sparse natural bed. The original is FLAC. To unpack its four channels without mixing them, run `ffmpeg -i bubbles.flac -c:a pcm_s24le bubbles.wav`.
- [Transmission, layer 3](https://freesound.org/people/cabled_mess/sounds/757446/) is a Doepfer Eurorack signal recorded as WAV. Listen to the gaps between the little bursts before turning up the room.

## A river on one side, a hill on the other

For a longer outdoor take, inchadney recorded the River Tay and Drummond Hill on the same recorder in May 2012. Download both [front](https://freesound.org/people/inchadney/sounds/162879/) and [back](https://freesound.org/people/inchadney/sounds/162881/) files. Each is 36:46.159 at 48 kHz and 24 bits. Keep the same starting sample on both. With the originals named `front.wav` and `back.wav`, make a 30-second test:

```sh
ffmpeg -i front.wav -i back.wav -filter_complex \
  '[0:a][1:a]join=inputs=2:channel_layout=quad:map=0.0-FL|0.1-FR|1.0-BL|1.1-BR[out]' \
  -map '[out]' -t 30 -c:a pcm_s24le tay-quad.wav
ffprobe -v error -show_entries stream=codec_name,channels,channel_layout,sample_rate tay-quad.wav
```

Expect `pcm_s24le`, `48000`, `4` and `quad`. In FFmpeg, BL and BR mean rear left and rear right. A four-channel Ambisonic recording needs a speaker decoder first. Relabelling its channels cannot place its sounds at the four corners.

## For a stereo sampler

[Richard Devine’s Morphagene reel](https://freesound.org/people/makenoisemusic/sounds/411077/) was published by Make Noise under CC0. It is a stereo, 48 kHz, 32-bit WAV. Cut a short sound from the reel for a sampler. Keep the two channels together.
