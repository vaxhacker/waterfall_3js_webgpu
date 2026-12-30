# Cabinet measurements

Bastian Karschewski of Jester Dyne Productions recorded the five loudspeaker and microphone combinations in [captures.ts](captures.ts). Page 3 of each original handbook gives the 2022 [CC0 public domain dedication](https://creativecommons.org/publicdomain/zero/1.0/). Pages 5 and 6 identify the speakers, microphones and recording chains. The two packs use a Steinberg UR816C interface.

- [Brutal IR Pack 1.0](https://www.jester-dyne-productions.com/brutal-ir-pack/) uses the upper positions of a modified, oversized Behringer BG412S in a semi-live room. The handbook lists ART Pro Channel and Golden Age Project PRE73 MKIII preamps without assigning one to each track.
- [Emerald IR Pack 1.0](https://www.jester-dyne-productions.com/emerald-ir-pack/) uses a 1998 Marshall 1960AX in a dry studio with a Golden Age Project PRE73 MKIII preamp. Both selected tracks use the upper-left Celestion Greenback G12-M 25 W.

| Capture | Pack    | File in `Impulses/48kHz/`  | Speaker                             | Microphone      |
| ------- | ------- | -------------------------- | ----------------------------------- | --------------- |
| 1       | Brutal  | `1_Cookie_Monster.wav`     | Celestion Vintage 30                | Shure SM57      |
| 2       | Brutal  | `2_Darth_Genocider.wav`    | Eminence DV-77                      | Shure SM57      |
| 3       | Brutal  | `3_Kitten_Slayer.wav`      | Celestion Rockdriver Junior G12F-60 | Sennheiser e606 |
| 4       | Emerald | `1_Nacho_Guacamole_48.wav` | Celestion Greenback                 | Shure SM57      |
| 5       | Emerald | `4_Pesto_Paladin_48.wav`   | Celestion Greenback                 | Sennheiser e606 |

Each response includes the original recording chain. Numbers 4 and 5 let you compare two captures of the same speaker. Mic placement may differ. The handbooks omit angles or distances. Each file represents one fixed linear response. Drive-dependent changes come from separate processing.

## Reproducing the stored samples

Check the SHA-256 of each source archive before extracting the 48 kHz WAV files.

| Archive                                                                                               | SHA-256                                                            |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [Brutal 1.0](https://www.jester-dyne-productions.com/content/files/2023/04/JestersBrutalPack_1.0.zip) | `299dc053f01ebd1e980459adc48f9c6b8a8c7af91917b4f946512eefdbb311ea` |
| [Emerald 1.0](https://www.jester-dyne-productions.com/content/files/2023/04/Emerald-Pack-1.0.zip)     | `a5b3eeea4816bf94d85182341877b42876dfa0cd6c2c570cf6761933b0c79d70` |

The Music edition retains 2,048 taps per measurement, or 42.67 ms at 48 kHz. Prepending up to three zeros aligns the largest excursions at sample 9, counting from 0. This preserves the recorded attack but changes relative arrival times. A half-cosine fade shortens the room tail. A Hann-shaped correction cancels residual DC. Scaling sets peak frequency response to 1.6 on a 1 Hz grid before quantization. The resulting loudness depends on the source. Rounding the cumulative sum preserves zero DC after conversion to signed 16-bit taps. The convolver divides by 32,768.

The Python function below returns the exact integer sequence for each source file. Conversion used NumPy 1.26.4.

```python
import wave
import numpy as np

def taps(filename):
    with wave.open(filename, 'rb') as wav:
        assert (wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) == (1, 3, 48000)
        raw = wav.readframes(wav.getnframes())
    x = np.array([int.from_bytes(raw[i:i+3], 'little', signed=True)
                  for i in range(0, len(raw), 3)], dtype=np.float64) / 8388608
    h = np.pad(x, (9 - int(np.argmax(np.abs(x))), 0))[:2048]
    h[-256:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, 256))
    w = np.hanning(2048)
    h -= w * (h.sum() / w.sum())
    h *= 1.6 / np.abs(np.fft.rfft(h, 48000)).max()
    return np.diff(np.rint(np.cumsum(h) * 32768), prepend=0).astype('<i2')
```
