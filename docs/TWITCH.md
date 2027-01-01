# Go live inside WaterfallSim

**Apps → ON AIR** sends the waterfall to a Twitch channel from the browser. There is no OBS, no installer and no server of ours. The page calls Twitch directly.

## Stream

1. Open **Apps → ON AIR**.
2. Paste the stream key from your [Twitch dashboard](https://dashboard.twitch.tv/settings/stream).
3. Press **Stream**.

The stream uses the title and category the channel already has. Twitch does not let a stream key change them.

**Scene only** sends the picture without menus or windows. **With the UI** sends the whole tab, including the pointer. The browser asks permission to share the tab each time, and only Chrome and Edge offer it. Both views share one 16:9 picture, so switching keeps the stream up.

The stream carries the simulator’s stereo mix. It leaves out the microphone and other tabs.

### Speaker and stream volume

With ON AIR open or live, **hold the speaker button** or focus it and press **↓**. **Link stream volume** is on by default. Turn it off to get separate **Speakers** and **Stream** faders. The stream starts at the current speaker level, or zero if muted. You can drag either fader, use the arrow keys or click a percentage to type an exact level.

When you go live, **Stream** appears even while linked. Moving that fader unlinks it. Drag the wheel below Volume to replay up to two minutes of sound in your speakers. Viewers and recordings stay live. Tap the time to catch up.

You can also hold the speaker button and slide up or down. Lift your finger and hold again to adjust from the new level, even at 0%. With separate faders, this gesture changes only **Speakers**.

- While live and unlinked, tap the speaker to mute local playback and keep sending sound. Raising **Stream** from zero can start the waterfall with your speakers still muted. Switch away from microphone input first.
- **Mute stream** silences viewers only. It stays set when you link the faders again. The sound checkbox in ON AIR controls the same switch.
- Linking again follows the speakers, including a local mute. The mixer’s master power controls both outputs. Recordings use the speaker mix.
- These choices last for this visit. Reloading restores linked volume.

**Stream only** means a note can reach the stream while your speakers stay silent. Agate’s clock keeps moving. To stop a part on both outputs, mute its strip. The power switches on WF-33, WF-2080 and PAN•FORD work even at zero speaker volume.

### While live

The stream runs in the background. Close the ON AIR window, use another tab or minimize the browser, and it goes on. The light beside Apps pulses red while video goes out, turns amber during a restart or a connection problem, and shows a mark if the stream ends unexpectedly. Click it to open ON AIR. With the controls hidden, a small sign with **Stop stream** takes its place.

## If something goes wrong

- **Live without sound** means ON AIR detected a problem with the audio track. It tries a fresh track if the mix is playing but the outgoing audio stalls. The volume panel shows the browser’s outgoing level when available. Only playback on the receiving side can confirm what viewers hear.
- **Restoring graphics** means the simulator is rebuilding the picture. ON AIR keeps the call open and continues the mix. It repeats the last picture if the browser still has it. If the browser also lost the capture canvas, video waits for a fresh picture. The simulator tries twice, using lighter graphics for the second attempt or after a memory error. Your saved quality settings stay the same. If both attempts fail, the stream ends and **Try again** reloads the page.
- **Reconnecting** means the call dropped or video stopped getting through. Once a stream has sent video, ON AIR retries until it works or you press **Stop stream**. The clock includes those gaps. If the simulator’s sound disappears, ON AIR sends silence and tries to restore the mix.
- **Stop stream** works during either kind of restart. Closing or reloading the page also ends the stream. A browser crash ends the call. If the browser restores the tab and its session storage within 30 minutes, the last saved scene can return. Open ON AIR and start a new stream yourself.

## Send it to OBS

Twitch needs none of this. Use it to add the falls to a scene in OBS, to record them with ffmpeg or to reach another service that takes WHIP.

OBS cannot receive WHIP, so a small receiver stands in between. With [MediaMTX](https://github.com/bluenviron/mediamtx/releases):

1. Run `mediamtx` with its default settings.
2. In **ON AIR**, set **Send to** to **OBS or another server**. Keep the address `http://localhost:8889/live/whip` and press **Stream**. The browser may ask to reach this computer.
3. In OBS, add a **Media Source**. Turn off **Local File** and enter `rtsp://localhost:8554/live`.

`ffmpeg -rtsp_transport tcp -i rtsp://localhost:8554/live -c copy falls.mkv` records the same stream. With its default settings, MediaMTX also accepts other devices on your network. Addresses on other machines must use https. Changing the destination forgets the key.

## Privacy

Nothing goes to The Waterfall Co. The video and the key go from the browser to Twitch, or to the address you enter. The key stays in memory, is never stored, and is gone when the page closes or reloads.

While streaming or playing a tour, the tab keeps one [scene snapshot](../packages/waterfall-core/src/ui/crash-checkpoint.ts) in session storage. It omits the stream key and destination. The snapshot refreshes about every 15 seconds while streaming a single scene, more often during a tour. A tour can return at its saved cue with its hold time and pause state. Leaving the page normally, stopping both activities or restoring the snapshot clears it.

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

- [whip.ts](../packages/waterfall-core/src/ui/whip.ts) makes the call. Twitch’s WebRTC address takes the stream key as a bearer token and accepts pages from any site. Twitch does not advertise it, and could change it.
- [stream-picture.ts](../packages/waterfall-core/src/ui/stream-picture.ts) holds the outgoing picture. A window close to 16:9 is trimmed at the edges. Others get bars. A paused scene repeats its last picture. The [title of a tour](GUIDE.md#open-a-tour-with-a-title) is laid over the scene here. A shared tab has it already.
- Browsers stop drawing hidden pages, and slow a covered window to about one frame a second without saying so. While a stream runs, a [worker’s timer](../packages/waterfall-core/src/ui/broadcast.ts) [notices](../packages/waterfall-core/src/page-rest.ts) and moves the simulator on instead, and each picture goes to the call without waiting for the page to be painted.
- [broadcast.ts](../packages/waterfall-core/src/ui/broadcast.ts) owns the stream, its sound and its reconnects. A failed writer or ended track gets a fresh video track. Ten seconds without outgoing video, expected receiver reports or browser stats triggers a new call. Retry delays grow from one to 30 seconds. A choppy stream stays up. A stream that never gets video through, as with a wrong key, stops with its reason.
- [Lab](../packages/waterfall-core/src/lab.ts) watches for device errors and [unfinished frames](../packages/waterfall-core/src/gpu/graphics-watch.ts). It keeps the simulation, camera and both sides of a mix while replacing the renderer. ON AIR waits for a completed frame before taking the new picture.
- [on-air.ts](../packages/waterfall-core/src/ui/on-air.ts) is the window, [on-air-light.ts](../packages/waterfall-core/src/ui/on-air-light.ts) the light and [on-air-badge.ts](../packages/waterfall-core/src/ui/on-air-badge.ts) the sign.

WebRTC sends in real time. It repeats lost packets and lowers the bitrate on a weak upload instead of queueing seconds of video. Viewers have Twitch’s own buffer of a few seconds.

## Test

`node --test tests/on-air.test.mjs tests/on-air-recovery.test.mjs tests/graphics-recovery.test.mjs` checks the call and simulates failures without contacting a streaming service. The stream test advances 90 minutes by default. Set `CASCADE_STREAM_MINUTES=1440` for a full simulated day. With `CASCADE_DAWN` set to the native WebGPU binding, the graphics test also destroys a real device and reads pixels from its replacement.

`npm run play -- --test --on-air` streams to a second peer in the same page and checks the decoded picture, stereo sound, pauses, a graphics restart in a hidden tab, titles, both views, a night of failed reconnects, a connection without video and stopping.

To check just the outgoing mix, run `node tests/on-air-browser.mjs --case=audio` with Chrome installed. It disconnects the capture feed while the speakers keep playing, checks that audio returns on the same call and then exercises both faders. It uses a local receiver and the bundled waterfall recording. No stream key is needed. Use `--case=stream`, `--case=no-video` or `--case=reconnect` to run the other browser checks individually.

## Limits

- Running in a hidden tab needs Chrome or Edge. In other browsers a hidden tab shows viewers the last picture.
- A sleeping computer ends the stream. The app keeps the display awake while its tab is visible.
- The browser must be able to encode H.264.
- Loading wipes that the page draws over the canvas appear to viewers as cuts.
- The app reports that Twitch is receiving the call. It does not check what viewers see.
- Setting the title and category needs a Twitch sign-in, which is not built in.
