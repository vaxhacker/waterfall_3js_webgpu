# Go live inside WaterfallSim

**Apps → ON AIR** sends the waterfall to a Twitch channel from the browser. There is no OBS, no installer and no server of ours. The page calls Twitch directly.

## Stream

1. Open **Apps → ON AIR**.
2. Paste the stream key from your [Twitch dashboard](https://dashboard.twitch.tv/settings/stream).
3. Press **Stream**.

The stream uses the title and category the channel already has. Twitch does not let a stream key change them.

**Scene only** sends the picture without menus or windows. **With the UI** sends the whole tab, including the pointer. The browser asks permission to share the tab each time, and only Chrome and Edge offer it. Both views share one 16:9 picture, so switching keeps the stream up.

The sound is the simulator’s own stereo mix. No microphone and no other tab is included. The stream runs in the background, and after a drop it reconnects by itself for as long as it takes, until you press **Stop stream**. Close the ON AIR window, use another tab or minimize the browser, and it goes on. A light beside the Apps orb shows it: red and pulsing while video goes out, amber while none is getting through, and a mark after a stream that failed. Click it to open ON AIR and stop. With the controls hidden, a small sign with **Stop stream** takes its place. Reloading the page ends the stream and never starts one.

## Send it to OBS

Twitch needs none of this. Use it to add the falls to a scene in OBS, to record them with ffmpeg or to reach another service that takes WHIP.

OBS cannot receive WHIP, so a small receiver stands in between. With [MediaMTX](https://github.com/bluenviron/mediamtx/releases):

1. Run `mediamtx` with its default settings.
2. In **ON AIR**, set **Send to** to **OBS or another server**. Keep the address `http://localhost:8889/live/whip` and press **Stream**. The browser may ask to reach this computer.
3. In OBS, add a **Media Source**. Turn off **Local File** and enter `rtsp://localhost:8554/live`.

`ffmpeg -rtsp_transport tcp -i rtsp://localhost:8554/live -c copy falls.mkv` records the same stream. With its default settings, MediaMTX also accepts other devices on your network. Addresses on other machines must use https. Changing the destination forgets the key.

## Privacy

Nothing goes to The Waterfall Co. The video and the key go from the browser to Twitch, or to the address you enter. The key stays in memory, is never stored, and is gone when the page closes or reloads.

## How it works

```mermaid
flowchart LR
  subgraph Browser
    Scene["Scene canvas"] --> Frame["16:9 picture"]
    Tab["Shared tab"] --> Frame
    Mix["Simulator mix"] --> Call["WebRTC"]
    Frame --> Call
  end
  Call -->|"H.264 and Opus"| Ingest["Twitch ingest"]
```

- [whip.ts](../src/interface/capture/broadcast/whip.ts) makes the call. Twitch’s WebRTC address takes the stream key as a bearer token and accepts pages from any site. Twitch does not advertise it, and could change it.
- [stream-picture.ts](../src/interface/capture/broadcast/stream-picture.ts) holds the outgoing picture. A window close to 16:9 is trimmed at the edges. Others get bars. A paused scene repeats its last picture. The [title of a tour](GUIDE.md#open-a-tour-with-a-title) is laid over the scene here. A shared tab has it already.
- Browsers stop drawing hidden pages, and slow a covered window to about one frame a second without saying so. While a stream runs, a [worker’s timer](../src/interface/capture/broadcast/broadcast.ts) [notices](../src/page-rest.ts) and moves the simulator on instead, and each picture goes to the call without waiting for the page to be painted.
- [broadcast.ts](../src/interface/capture/broadcast/broadcast.ts) owns the stream, its sound and its reconnects. Once video has got through, it calls again after every drop until you press Stop: at once, then after longer and longer waits, then every 30 seconds all night. A stream that never got any video through, as with a wrong key, stops with its reason. So does one whose graphics stopped. An open connection is not enough: when no video at all leaves for ten seconds, or the other end stops reporting on it, it calls again. A choppy stream stays up, and the window says so. **Time** counts from the first connection, gaps included.
- [on-air.ts](../src/interface/capture/broadcast/on-air.ts) is the window, [on-air-light.ts](../src/interface/capture/broadcast/on-air-light.ts) the light and [on-air-badge.ts](../src/interface/capture/broadcast/on-air-badge.ts) the sign.

WebRTC sends in real time. It repeats lost packets and lowers the bitrate on a weak upload instead of queueing seconds of video. Viewers have Twitch’s own buffer of a few seconds.

## Test

`node --test tests/on-air.test.mjs` checks the call and the picture. `npm run play -- --test --on-air` streams to a second peer in the same page and checks the decoded picture, stereo sound, pauses, a hidden tab, titles, both views, a night of failed reconnects, a connection without video and stopping.

## Limits

- Running in a hidden tab needs Chrome or Edge. In other browsers a hidden tab shows viewers the last picture.
- A sleeping computer ends the stream. The app keeps the display awake while its tab is visible.
- The browser must be able to encode H.264.
- Loading wipes that the page draws over the canvas appear to viewers as cuts.
- The app reports that Twitch is receiving the call. It does not check what viewers see.
- Setting the title and category needs a Twitch sign-in, which is not built in.
