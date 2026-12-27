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
  acceptsSound: boolean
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
  // The payload number links each fmtp line to its rtpmap. The two lines can be
  // far apart or appear in either order. An RTX entry may mention the H.264 number
  // in apt, but has a different payload number of its own.
  const names = new Map([...sdp.matchAll(/^a=rtpmap:(\d+) ([^/\r\n]+)/gm)].map(([, id, name]) => [id, name!.toLowerCase()]))
  // The sender limit is in bit/s. The H.264 start hint takes 70% of it in kbit/s,
  // so 5,600,000 becomes 3920. The Opus average rate stays in bit/s.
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
  // A 42 prefix is enough to prefer the Baseline entries. The remaining digits can
  // differ, so sorting keeps several choices available.
  const baseline = (codec: { sdpFmtpLine?: string }) => +/profile-level-id=42/i.test(codec.sdpFmtpLine ?? '')
  return [...h264.sort((a, b) => baseline(b) - baseline(a)), ...all.filter(codec => codec.mimeType === 'video/rtx')]
}

/** The offer goes out whole, so give the browser a moment to list its addresses. */
function gathered(peer: RTCPeerConnection, signal: AbortSignal) {
  if (peer.iceGatheringState === 'complete') return Promise.resolve()
  return new Promise<void>(resolve => {
    const done = () => {
      clearTimeout(limit)
      peer.removeEventListener('icegatheringstatechange', check)
      signal.removeEventListener('abort', done)
      resolve()
    }
    const check = () => { if (peer.iceGatheringState === 'complete') done() }
    const limit = setTimeout(done, 1000)
    peer.addEventListener('icegatheringstatechange', check)
    signal.addEventListener('abort', done)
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
export async function publish({ url, service, key, video, audio, bitrate, fps, signal: run }: UplinkRequest): Promise<Uplink> {
  run.throwIfAborted()
  const codecs = pictureCodecs()
  const peer = new RTCPeerConnection({ bundlePolicy: 'max-bundle' })
  // A browser can leave an offer, the answer body or an encoder change
  // pending forever. Stop and the setup deadline must close that peer too.
  const deadline = new AbortController()
  const signal = AbortSignal.any([run, deadline.signal])
  const limit = setTimeout(() => deadline.abort(new Error(`${service} took too long to start the stream.`)), 30_000)
  let stop!: () => void
  const stopped = new Promise<never>((_, reject) => {
    stop = () => reject(signal.reason)
    signal.addEventListener('abort', stop)
  })
  const connect = async () => {
    // Keep other WHIP destinations on their existing video-first offer.
    const twitch = url === twitchIngest
    const stream = new MediaStream(twitch ? [audio, video] : [video, audio])
    const addSound = () => peer.addTransceiver(audio, { direction: 'sendonly', streams: [stream] })
    const first = twitch ? addSound() : undefined
    const picture = peer.addTransceiver(video, {
      direction: 'sendonly', streams: [stream], sendEncodings: [{ maxBitrate: bitrate, maxFramerate: fps }],
    })
    picture.setCodecPreferences?.(codecs)
    const sound = first ?? addSound()
    if (twitch) {
      const opus = RTCRtpSender.getCapabilities('audio')?.codecs.filter(c => c.mimeType.toLowerCase() === 'audio/opus')
      if (opus?.length) sound.setCodecPreferences?.(opus)
    }
    await peer.setLocalDescription()
    signal.throwIfAborted()
    await gathered(peer, signal)
    signal.throwIfAborted()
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
    const answer = await response.text()
    signal.throwIfAborted()
    await peer.setRemoteDescription({ type: 'answer', sdp: tuneAnswer(answer, bitrate) })
    signal.throwIfAborted()
    // Viewers keep one picture size. Give up frames before pixels.
    const settings = picture.sender.getParameters()
    settings.degradationPreference = 'maintain-resolution'
    await picture.sender.setParameters(settings).catch(() => {})
    await connected(peer, service, signal)
    const direction = sound.currentDirection
    const acceptsSound = direction === undefined || direction === 'sendonly' || direction === 'sendrecv'
    return { peer, video: picture.sender, audio: sound.sender, acceptsSound }
  }
  try {
    return await Promise.race([connect(), stopped])
  } catch (error) {
    peer.close()
    throw error
  } finally {
    clearTimeout(limit)
    signal.removeEventListener('abort', stop)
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
      // Measure one continuous wait from the latest state change. Two 4 s gaps
      // separated by recovery never use up a 5 s allowance together.
      if (peer.connectionState === 'failed' || peer.connectionState === 'closed') done()
      else if (peer.connectionState !== 'connected') limit = setTimeout(() => {
        // A busy page may run this timer before the queued recovery event.
        if (peer.connectionState !== 'connected') done()
      }, patience)
    }
    peer.addEventListener('connectionstatechange', check)
    signal.addEventListener('abort', done)
    if (signal.aborted) done()
    else check()
  })
}
