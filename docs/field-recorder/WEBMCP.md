# Turn a virtual microphone with WebMCP

A browser agent can already change Field Recorder through the simulator’s [settings tools](../WEBMCP.md). The rack has six settings, plus twelve per stand for eight stands. These are virtual microphones. Choosing a recording device, granting capture access and judging a listening trial stay with the person.

## Try the existing tools

Start in a scene you can edit. Use `get_status` to check for a pending load, tour, morph, mix or moving settings. Wait for a quiet editing window. Open Field Recorder, choose a stereo loop and set a comfortable volume yourself. Use a compatible browser and agent or the Model Context Tool Inspector described in the [browser setup](../WEBMCP.md#browsers).

> Remember my current mic settings. Solo the first stand with Studio condenser and Studio response, full blend and no room. Start at −45° and turn to +45° over four seconds. Read the final aim, then restore the settings you changed.

1. Use `find_settings` with `{"query":"Studio response"}`. Confirm that the scene key is `audioFieldRigResponse`. Save the `key` and `value` pairs from this `get_settings` request. Inspect every row for errors or active automation before editing. Use the stored value even if a moving value is also visible. Preserve fractional values when restoring.

```json
{
  "keys": [
    "audioFieldRigEnable", "audioFieldRigResponse", "audioFieldRigListen",
    "audioFieldRigMix", "audioFieldRigWet", "audioFieldMic1Model",
    "audioFieldMic1Rail", "audioFieldMic1Across", "audioFieldMic1Depth",
    "audioFieldMic1Height", "audioFieldMic1Aim", "audioFieldMic1Tilt",
    "audioFieldMic1Mute", "audioFieldMic1Level", "audioFieldMic1Pan", "audioFieldMic1Width"
  ]
}
```

2. Submit one `change_settings` request. The [stand definitions](../../packages/waterfall-core/src/sim/field-mic-design.ts) map model 5 to Studio condenser and rail 1 to Pool. If a key is unknown, the dispatcher rejects the batch. Inspect `notApplied`, `automated` and the returned values. A settings reply cannot tell you whether the audio processor is ready.

```json
{
  "settings": {
    "audioFieldRigEnable": 1,
    "audioFieldRigResponse": 1,
    "audioFieldRigListen": 1,
    "audioFieldRigMix": 100,
    "audioFieldRigWet": 0,
    "audioFieldMic1Model": 5,
    "audioFieldMic1Rail": 1,
    "audioFieldMic1Across": 50,
    "audioFieldMic1Depth": -36,
    "audioFieldMic1Height": 185,
    "audioFieldMic1Aim": -45,
    "audioFieldMic1Tilt": 0,
    "audioFieldMic1Mute": 0,
    "audioFieldMic1Level": 0,
    "audioFieldMic1Pan": 0,
    "audioFieldMic1Width": 100
  }
}
```

3. Run `change_settings` again with `{"settings":{"audioFieldMic1Aim":45},"seconds":4}`. The initial reply gives the start value and a target under `moving`. Wait for `audioFieldMic1Aim` to leave `get_status`’s `moving` list. Verify the final value is +45° before assuming the turn completed. A manual edit can interrupt it. Aim is the direction of the stand. Only with the centered front-left source in the [pickup study](STUDIO.md) does this turn approximate a move from 0° to 90° relative to that source. An ordinary stereo loop includes both inputs.
4. Restore the saved values in one `change_settings` call, with the original keys and values under `settings` and no `seconds`. Check for intervening edits first so you avoid overwriting someone’s changes. Read back the result. If interrupted, keep the saved values available for recovery.

**Quad takes.** Solo isolates the stand. Other installed mics can still change the [headroom](../../packages/waterfall-core/src/audio/field/pickup.ts) used for a directional capsule. Check the other seven model slots before comparing a quad level with a one-stand reading.

## Check Cabinet separately

WaterfallMusic stores [its own settings](../../packages/waterfall-core/music/waterfallmusic/guitar/design.ts). A Cabinet can remember Studio response while using a different mic setup.

1. Use `music_get_status` to identify the MIDI channel. Call `music_devices` on that channel and find the intended `chain:cabinet` instance. Use its channel and UID together on every call.
2. Call `music_get_device` with `search` set to one key at a time. Check that the device is active, `audioCabBypass` is zero, `audioCabMix` is positive and at least one stand is audible. Leave deliberate bypass and mute settings in place.
3. Save `audioCabCapture` and `audioCabResponse`. Find the zero-based index of **Field Recorder** in the capture parameter’s `choices`. Use `music_set_device_parameter` to select that setup, then set the response to 1. Check both values on the same device. Each call makes a separate edit.
4. After listening, restore the response and then the setup if the same instance and expected values are still present. Restore any successful edit even if a later call failed.

## What a complete mic workflow would add

The [browser entry point](../../packages/waterfall-core/src/webmcp/register.ts) uses the [shared SDK registrar](../../packages/waterfall-core/sdk/webmcp.ts). The registrar supports the tool manager and both document and navigator model contexts. It passes cancellation through to the dispatcher and retires registrations with the host. The agent can inspect settings and request changes. It cannot certify the output of a physical mic or run the [measurement comparison](REFERENCES.md) from this interface.

- **Repeatable setup.** First exercise the example through the existing dispatcher and check the live desk, invalid-key rollback, history, cancellation and restore. Test with and without WebMCP and reopen the app to check for duplicate registrations. Cover Cabinet separately. The [simulator](../../tests/webmcp-browser.mjs) and [music](../../tests/music-webmcp-browser.mjs) browser checks are starting points.
- **Discovery.** Check registration from a real browser agent on initial load and again when a desk opens. The browser checks use `document.modelContext`. The [SDK tests](../../tests/sdk-automation.test.mjs) also use stand-ins for other registries. If an async mount misses first discovery, feature-detect the [browser readiness hook](https://developer.chrome.com/docs/ai/webmcp/updates) around that registration promise.
- **Measurement.** For a future analysis tool, run a built-in low-level test impulse on a separate offline graph. Validate the model, geometry and sample rate. Bound the work and honor cancellation. Return the settings, units, relative levels and a noise-floor flag. Keep live inputs, user recordings, browser permissions and blind answers outside the tool. Compare the result to the existing JS and WebAssembly readings before advertising it.

[Field Recorder](README.md) · [Blind listening sheet](LISTENING.md)
