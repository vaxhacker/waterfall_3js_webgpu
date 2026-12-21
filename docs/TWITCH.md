# Go live inside WaterfallSim

The [1.6 release plan](release/ROADMAP.md#16) covers Twitch and social sharing. This document describes the proposed broadcast workflow. No account, broadcast service or streaming permission is required to play. No broadcasting code is enabled.

## What the broadcaster would see

1. Choose **Connect Twitch** beside Record. Save the scene and tour locally and open Twitch consent in the same tab. Return to the same shot even on cancel. Linking alone never starts a broadcast.
2. Check the clean preview, destination channel and **Include simulator sound**. Sound starts off. Only the scene and the optional stereo mix go out. Toolbars, cursor, desktop, incoming microphone and other tabs stay private.
3. Choose **Go Live**. Keep the app interactive. Show Connecting, Sending, then Live and elapsed time once both the relay and [Twitch](https://dev.twitch.tv/docs/api/reference/streams/) confirm the broadcast. Stop remains visible in all viewing modes. Warn when another broadcast is already active.
4. **Stop** ends the outgoing tracks immediately and requests closure downstream. Report a missing acknowledgment. Reload, reconnect and returning from authorization must never start a new broadcast. **Disconnect** also [revokes the grant](https://dev.twitch.tv/docs/authentication/revoke-tokens/).

## Where the work runs

```mermaid
flowchart LR
  subgraph App["WaterfallSim"]
    Scene["Final GPU image"] --> Capture["Clean video"]
    Master["Stereo master"] --> OptIn["Optional audio"]
  end
  Capture -->|WebRTC| Relay
  OptIn -->|WebRTC| Relay
  Relay["Publisher service"] -->|RTMPS| Twitch
  App -->|Connect and Stop| Control["Session service"]
  Control -->|Short publishing lease| Relay
  Control -->|OAuth and channel status| Twitch
```

[Twitch’s public ingest reference](https://dev.twitch.tv/docs/video-broadcast/reference/ingest/) lists RTMP and RTMPS. Ordinary web pages lack [raw TCP sockets](https://developer.chrome.com/docs/iwa/direct-sockets). [GitHub Pages hosts static files](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). A small service would handle account linking and relay WebRTC to Twitch. The user would stay inside one app with no installer, screen capture prompt or stream key to paste.

**Check direct ingest first.** [AWS’s 2024 demo](https://builder.aws.com/content/2dxJMoWFSQ8LpxwfAET17ejyOM7/live-streaming-from-unity-broadcasting-to-twitch-part-9) describes an earlier browser publishing experiment. Confirm current third-party access, supported authorization, origin permissions, audio, quotas and stop guarantees with Twitch before relying on direct [WHIP](https://www.rfc-editor.org/rfc/rfc9725.html). A supported route could remove the media relay.

### Capture and performance

Reuse the [recording source](../src/ui/recorder.ts) and [audio capture tap](../src/sim/sound.ts). Feed [canvas capture](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/captureStream) a fixed 16∶9 SDR image with the same framing and transitions as the main scene. Include any CSS-only wipes in the output pass. Keep menus outside it. The audio leg carries [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/createMediaStreamDestination) stereo after fades and limiting. Negotiate a silent track for later unmute. Verify actual left/right separation, mute and isolation from analysis inputs.

Start at [720p30](https://help.twitch.tv/s/article/broadcasting-guidelines?language=en_US) with 3 Mbps H.264 CBR, two-second keyframes and 96 kbps AAC-LC. That takes about 1.39 GB per hour of relay egress before overhead. Keep the user’s device ceiling, even at 24 fps. Monitor [sender statistics](https://developer.mozilla.org/en-US/docs/Web/API/RTCOutboundRtpStreamStats), dropped video and upload congestion. Lower internal resolution before lowering frame rate. Prevent simultaneous heavy recording, replay export, benchmarking or release reload. Warn on [hidden-page stalls](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) and end abandoned sessions.

### Consent and service boundaries

Use [server-side authorization code flow](https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/) with a registered HTTPS callback and one-use state. Request only [channel:read:stream_key](https://dev.twitch.tv/docs/api/reference/streams/) for the broadcaster. Keep grants server-side, [validate](https://dev.twitch.tv/docs/authentication/validate-tokens/) as required and end revoked sessions. Keep the stream key ephemeral. Exclude secrets from browser storage, URLs shared with users, scenes, diagnostics and logs. Issue one short-lived publish lease per linked channel. Expire it when heartbeats stop. Terminate both transports and detach all tracks on Stop.

## What to prove before shipping

- [ ] Test success, cancel, revocation, missing channel access, double-click, timeout, concurrent broadcaster and reconnect against local fakes.
- [ ] Inspect the encoded result during tours, morphs, window resizing, portrait layout, HUD changes, HDR conversion and paused camera moves. Check live audio isolation and long-run sync.
- [ ] Measure relay cost and latency, packet loss, GPU loss, tab hiding, connection loss, server lease expiry, repeated start/stop and leak recovery.
- [ ] Get separate approval for any actual Twitch test. A [bandwidth test](https://dev.twitch.tv/docs/video-broadcast/) cannot verify viewer playback.
