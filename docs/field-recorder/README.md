# Field Recorder microphones

**The listening post** · *Four directions of rain and one perfectly dry pair of headphones.*

[![The microphone desk in Field Recorder over Multnomah Falls](../postcards/mics.webp)](../postcards/mics.webp)

[Open Multnomah Falls](https://thewaterfall.co/#p=1qbu8ls) · [Microphones · full size](../postcards/mics.webp)

Pick a stand, turn it a quarter turn and watch which corner lights up. Try the same move with the original take selected.

[Audio code](../../packages/waterfall-core/src/audio/field/README.md) · [QUAD-SOURCES.md](../audio/QUAD-SOURCES.md)

[Studio response and pickup measurements](STUDIO.md) · [Blind listening sheet](LISTENING.md) · [Physical reference procedure](CALIBRATION.md)

[Measured AKG comparisons](REFERENCES.md) · [Control the microphone rack with WebMCP](WEBMCP.md)

[Run the Cabinet and rear pickup listening study](STUDY.md)

[Open the five-page guide](Microphones.pdf) · [Recorder controls](../FIELD-RECORDER.md) · [Routing checks and findings](../reviews/ROUTING-UX.md)

A stand samples the selected recording. Moving and aiming the stand changes how much of each recorded channel reaches each ear. Stereo offers two channels. Glass rain and five outdoor takes, including Tay at dawn, offer four horizontal directions. Height, distance and reflections are modeled. The picture does not imply a spatial recording of the entire waterfall scene.

![Recording through Original and the mic array, then Room, Blend and the stereo mixer](signal-path.svg)

## Try the display

Choose Glass rain. In the app, press **Front right** and **Rear right** under the map to try a Long shotgun. In the standalone example, choose a centered Long shotgun and turn Aim from +45° to +135°. The strongest mint bar should move from the front to the rear on the right. Switch to Original and the geometry stays visible while the orange meter reads Bypass. Press Mics and mute the selected stand to see Muted.

![The desk with the front right channel emphasized](quad-desk.png)

[Phone layout](quad-phone.png). These screenshots use a fixed test input for the orange meter. In the app it reads the selected stand’s pre-room peak. The mint bars represent sensitivity at nominal trim, combining the magnitudes sent to both ears. They do not measure channel loudness or show the polarity of a figure-eight capsule.

In a narrow standalone window, use [Channel & FX](channel-shortcut.png) to reach the [Recording strip](channel-controls.png). Instruments that have their own console, such as [WF-33](wf33-shortcut.png), open their strip in Mixer.

## Run the standalone example

Use Node 24, the project dependencies and installed Chrome. From the repository root run

```sh
node docs/field-recorder/build.mjs --audit
node docs/field-recorder/verify.mjs
```

Open `.cache/microphones/Microphones.html` locally. Drag the stand, use the arrow keys, switch between stereo and quad, and try different capsules. The offline example is silent. The build also produces a PDF and an SVG. The HTML source in this folder is a template. The audit counts local TypeScript inputs reached by each entry point and checks that the example avoids the global settings registry. The verifier exercises the components in Chrome and separately checks the audio worklet with isolated channel pulses.

## Reuse the controls

[host.js](host.js) shows how a second app can own the mix and use the same Lit elements.

- Set `mix` and the one-based `selected` stand on `field-stand-map` and `field-stand-controls`. Apply each `tune` event’s partial mix to a new object and pass it back. Handle `choose-mic` and `remove-mic` with their stand number.
- The host owns the inspector page and cabinet. Respond to `stand-page` and `toggle-cabinet` and supply `page`, `cabinet` and the optional `routeKey`.
- Give `field-pickup` a stand number, two or four weights, a linear peak as `level`, and an empty `state` for live metering. A status string replaces the live reading. Use `pickupWeights(standMic(mix, selected), channels)` for the same geometry as the worklet.
- Keep preset handling, audio device access, mapping and mixer routing in the host. The full WaterfallSim desk and recorder still pull in the app settings registry.

---

[↑ docs](../README.md) · [Postcards](../postcards/README.md) · [WaterfallSim](../../README.md)
