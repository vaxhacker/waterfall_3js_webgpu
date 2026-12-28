// The screen picker must open directly from the user's gesture. Chromium
// treats these as preferences, so also verify the surface after selection.
class TabError extends Error {}
export async function tabAudio(devices: MediaDevices) {
  const preferences = {
    video: { displaySurface: 'browser' },
    audio: { suppressLocalAudioPlayback: false, echoCancellation: false },
    selfBrowserSurface: 'exclude',
    systemAudio: 'exclude',
    monitorTypeSurfaces: 'exclude',
    surfaceSwitching: 'exclude',
  } as const
  const selection = await devices.getDisplayMedia(preferences)
  let keep: MediaStreamTrack | undefined
  try {
    const [picture] = selection.getVideoTracks()
    const surface = picture?.getSettings().displaySurface
    if (surface && surface !== 'browser')
      throw new TabError(
        'Choose a browser tab and enable Share tab audio. Windows and screens are disconnected.',
      )
    const [audio] = selection.getAudioTracks()
    if (!audio || audio.readyState === 'ended')
      throw new TabError('No tab audio was shared. Choose a playing tab and enable Share tab audio.')
    // The new stream refers to the original track. Stopping that track through the
    // selection would silence the detector too. Assign keep only after
    // construction succeeds so a failed handoff releases every track.
    const stream = new MediaStream([audio])
    keep = audio
    return stream
  } finally {
    // The browser requires a video track to open its sharing picker.
    // Drop it immediately. Only the selected audio enters the detector.
    for (const track of selection.getTracks()) if (track !== keep) track.stop()
  }
}

export function tabFailure(error: unknown) {
  if (error instanceof TabError) return error.message
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'AbortError':
      case 'NotAllowedError':
        return 'Tab sharing was cancelled or blocked. Choose Tab audio to try again.'
      case 'InvalidStateError':
        return 'Bring this page to the foreground and press Tab audio.'
    }
  }
  return 'Could not share tab audio. Try a desktop browser with tab sharing, or choose a loopback input.'
}
