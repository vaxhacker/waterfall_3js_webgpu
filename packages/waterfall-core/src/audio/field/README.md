# Rain in four corners

*The rain is coming from inside the headphones. The headphones are coming from inside the rain.*

[![The microphone desk in Field Recorder over Multnomah Falls](../../../../../docs/postcards/mics.webp)](../../../../../docs/postcards/mics.webp)

[Open Multnomah Falls](https://thewaterfall.co/#p=1qbu8ls) · [Microphones · full size](../../../../../docs/postcards/mics.webp)

Choose **Glass rain**, center a **Long shotgun** and rotate Aim from +45° to +135°. Watch the strongest mint bar move from front right to rear right. Those bars show pickup sensitivity. The orange meter shows the selected stand’s peak before Room.

[pickup.ts](pickup.ts) · [room-processor.ts](room-processor.ts) · [Field recorder](../../../../../docs/field-recorder/README.md) · [field-room.test.mjs](../../../../../tests/field-room.test.mjs)

## What the four bars mean

| **Field Recorder** | **Tape library** |
| --- | --- |
| [![The Field Recorder and its recording controls over Multnomah Falls](../../../../../docs/postcards/field.webp)](../../../../../docs/postcards/field.webp) | [![Field Recorder with a list of recordings open](../../../../../docs/reviews/studio-26/field-takes.png)](../../../../../docs/reviews/studio-26/field-takes.png) |

The weights are shared by the preview and the worklet. In the packed array the quad rows occupy slots 0–7 and the stereo rows occupy 8–11. Both rows describe contributions to the two output ears. Never infer capsule polarity from bar length.

---

[↑ audio](../README.md) · [Postcards](../../../../../docs/postcards/README.md) · [WaterfallSim](../../../../../README.md)
