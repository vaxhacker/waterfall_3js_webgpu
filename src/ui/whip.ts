/** Twitch's WebRTC ingest. It accepts pages from any address and takes the
 * stream key as a bearer token. Twitch does not advertise it. */
export const twitchIngest = 'https://g.webrtc.live-video.net:4443/v2/offer'

/** The service said no to this key. A first start ends with it. A stream that
 * was up tries again, for the service can be wrong for a while. */
export class IngestRefusal extends Error {}

export interface Uplink {
  peer: RTCPeerConnection
  video: RTCRtpSender
  audio: RTCRtpSender
}

export interface UplinkRequest {
  url: string
  /** Who receives the stream, as messages name it. */
  service: string
  key: string
  video: MediaStreamTrack
  audio: MediaStreamTrack
  /** Bits per second for the picture. */
  bitrate: number
  fps: number
  signal: AbortSignal
}

/** Start near the chosen rate and keep the mix in stereo. Browsers read both
 * from the answer, and otherwise open with a blurred picture and mono sound. */
export function tuneAnswer(sdp: string, bitrate: number) {
  const names = new Map([...sdp.matchAll(/^a=rtpmap:(\d+) ([^/\r\n]+)/gm)].map(([, id, name]) => [id, name!.toLowerCase()]))
  const extras: Record<string, string> = {
    h264: `x-google-start-bitrate=${Math.round(bitrate * .7 / 1000)}`,
    opus: 'stereo=1;sprop-stereo=1;maxaveragebitrate=160000',
  }
  return sdp.replace(/^a=fmtp:(\d+) ([^\r\n]*)/gm, (line, id: string) => {
    const extra = extras[names.get(id) ?? '']
    return extra ? `${line};${extra}` : line
  })
}

function pictureCodecs() {
  const all = RTCRtpSender.getCapabilities('video')?.codecs ?? []
  const h264 = all.filter(codec => codec.mimeType === 'video/H264' && !/packetization-mode=0/.test(codec.sdpFmtpLine ?? ''))
  if (!h264.length) throw new Error('This browser cannot encode H.264, which the stream needs. Try Chrome or Edge.')
  const baseline = (codec: { sdpFmtpLine?: string }) => +/profile-level-id=42/i.test(codec.sdpFmtpLine ?? '')
  return [...h264.sort((a, b) => baseline(b) - baseline(a)), ...all.filter(codec => codec.mimeType === 'video/rtx')]
}

/** The offer goes out whole, so give the browser a moment to list its addresses. */
function gathered(peer: RTCPeerConnection) {
  if (peer.iceGatheringState === 'complete') return Promise.resolve()
  return new Promise<void>(resolve => {
    const done = () => {
      clearTimeout(limit)
      peer.removeEventListener('icegatheringstatechange', check)
      resolve()
    }
    const check = () => { if (peer.iceGatheringState === 'complete') done() }
    const limit = setTimeout(done, 1000)
    peer.addEventListener('icegatheringstatechange', check)
  })
}

/** Resolves when the peer connects. Rejects if it fails, stalls or is stopped. */
function connected(peer: RTCPeerConnection, service: string, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const settle = (error?: Error) => {
      clearTimeout(limit)
      peer.removeEventListener('connectionstatechange', check)
      signal.removeEventListener('abort', stop)
      if (error) reject(error)
      else resolve()
    }
    const stop = () => settle(new Error('Stopped'))
    const check = () => {
      if (peer.connectionState === 'connected') settle()
      else if (peer.connectionState === 'failed' || peer.connectionState === 'closed')
        settle(new Error(`${service} answered, but the video connection failed. A firewall or VPN may be blocking it.`))
    }
    const limit = setTimeout(() => settle(new Error(`${service} answered, but the video connection timed out. A firewall or VPN may be blocking it.`)), 15_000)
    peer.addEventListener('connectionstatechange', check)
    signal.addEventListener('abort', stop)
    if (signal.aborted) stop()
    else check()
  })
}

/** Publish two tracks over WHIP and wait until they are flowing. */
export async function publish({ url, service, key, video, audio, bitrate, fps, signal }: UplinkRequest): Promise<Uplink> {
  const codecs = pictureCodecs()
  const peer = new RTCPeerConnection({ bundlePolicy: 'max-bundle' })
  try {
    const stream = new MediaStream([video, audio])
    const picture = peer.addTransceiver(video, {
      direction: 'sendonly', streams: [stream], sendEncodings: [{ maxBitrate: bitrate, maxFramerate: fps }],
    })
    picture.setCodecPreferences?.(codecs)
    const sound = peer.addTransceiver(audio, { direction: 'sendonly', streams: [stream] })
    await peer.setLocalDescription()
    await gathered(peer)
    let response: Response
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/sdp', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
        body: peer.localDescription!.sdp,
        signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      })
    } catch {
      throw new Error(`${service} could not be reached. Check the connection.`)
    }
    if (response.status === 401 || response.status === 403)
      throw new IngestRefusal(`${service} refused this stream key. Copy it again.`)
    if (!response.ok) throw new Error(`${service} could not start the stream (error ${response.status}).`)
    await peer.setRemoteDescription({ type: 'answer', sdp: tuneAnswer(await response.text(), bitrate) })
    // Viewers keep one picture size. Give up frames before pixels.
    const settings = picture.sender.getParameters()
    settings.degradationPreference = 'maintain-resolution'
    await picture.sender.setParameters(settings).catch(() => {})
    await connected(peer, service, signal)
    return { peer, video: picture.sender, audio: sound.sender }
  } catch (error) {
    peer.close()
    throw error
  }
}

/** Resolves once a connected peer is lost. Short gaps repair themselves. */
export function lost(peer: RTCPeerConnection, signal: AbortSignal, patience = 5000) {
  return new Promise<void>(resolve => {
    let limit: ReturnType<typeof setTimeout> | undefined
    const done = () => {
      clearTimeout(limit)
      peer.removeEventListener('connectionstatechange', check)
      signal.removeEventListener('abort', done)
      resolve()
    }
    const check = () => {
      clearTimeout(limit)
      if (peer.connectionState === 'failed' || peer.connectionState === 'closed') done()
      else if (peer.connectionState !== 'connected') limit = setTimeout(done, patience)
    }
    peer.addEventListener('connectionstatechange', check)
    signal.addEventListener('abort', done)
    if (signal.aborted) done()
    else check()
  })
}
