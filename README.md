# WaterfallMusic · Device guides

[94-device bank](bank/README.md) · [66-device rack](rack/README.md) · [Twelve channel devices](channel/README.md)

Each collection has its own starting point. The same device can appear at different stages of development. The individual drafts preserve the panel and behavior for that version.

## Audio, MIDI and controllers

| Review | Panel | Feature finding |
|---|---|---|
| [#738](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/738) | [Haptics return](slates/738.jpg) | The return controls feedback from every contributing source. The source send changes just its own contribution. |
| [#739](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/739) | [Controller feedback](slates/739.jpg) | The stronger request wins. A single motor also takes the larger of strong and fine vibration. |
| [#773](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/773) | [Input chain](slates/773.jpg) | Incoming shows the original signal. Reduction shows the gain removed, while After chain includes makeup gain. |
| [#788](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/788) | [Gate](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/c5e347a07042dbc5c8884d610b907e5941a78c23/gate/callouts.jpg) | Expand reduces the level gradually according to ratio and knee. The static curve shows the transfer before attack, hold and release. |
| [#789](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/789) | [Device hosts](bank/README.md) | Preview leaves the stored sequence intact. Layer retains the original steps and Replace writes a new sequence. |
| [#810](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/810) | [Waterfall Avenue](slates/810.jpg) | The peak needles respond to the transient. The VU needles show the average level. Phase approaches +1 for identical sides. |
| [#846](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/846) | [MIDI Mixer](slates/846.jpg) | Incoming activity still appears on the mint meter. The amber meter follows outgoing activity independently. |
| [#862](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/862) | [Soundings](slates/862.jpg) | All three voices change together. Gate positions and the wash pattern stay in place. |
| [#863](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/863) | [Pad kits](slates/863.jpg) | The kick stays on the lower-left pad. All three kits use the same sixteen-note range. |
| [#864](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/864) | [One Wave](slates/864.jpg) · [MIDI Piano](slates/864b.jpg) | The region supplies 32 frames. Motion and modulation can move the reader away from the selected frame. |
| [#865](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/865) | [MIDI channel strips](slates/865.jpg) | The listener changes independently of the devices that remain on the strip. |
| [#866](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/866) | [UNDERTOW](slates/866.jpg) | The split changes the frequency boundary. The handle sets that band’s contribution to the final mix. |
| [#867](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/867) | [Millrace](slates/867.jpg) | The held chord, notes and rests stay in place. The other sections can change. |
| [#869](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/869) | [PX-24XXL](slates/869.jpg) | The selected pattern changes in the editor while the playing pattern stays active. With Follow on, selection also changes playback. |
| [#874](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/874) | [Pedal](slates/874.jpg) · [Amp](slates/874b.jpg) · [Cabinet](slates/874c.jpg) | The Mid control acts on a different part of the spectrum. Focus and Width shape the input to the drive stage. |
| [#945](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/945) | [Spectra Veil](slates/945.jpg) | Each captured note has thirteen slices. The six new tables follow the six earlier ones, preserving saved selections. |
| [#946](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/946) | [Overtone Mill](slates/946.jpg) | The pinned level holds while the other bands follow their paths more slowly. Odd, even and inharmonic groups have independent lanes. |
| [#948](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/948) | [MIDI ports](slates/948.jpg) | A dispatched note from the first port is absent from the remaining queue. Only pending events continue. |
