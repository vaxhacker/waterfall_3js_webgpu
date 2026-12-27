import { Vector3 } from 'three'
import type { CameraRig } from '../sim/camera'
import type { FilmOffset, PhotoPlan, ProgressListener } from '../sim/photo'
import { PhotoProof } from '../sim/photo-proof'
import { webm } from '../sim/replay'
import { withPhotoFrames } from './photo'

export const moves = ['Hold', 'Push in', 'Arc left', 'Arc right', 'Crane up'] as const
export const movieRates = [24, 30, 60] as const
export type Movie = {
  edge: 1920 | 3840 | 7680
  fps: typeof movieRates[number]
  seconds: 1 | 3 | 5 | 10
  move: typeof moves[number]
}

// Quintic easing has zero velocity and acceleration at both ends. Work
// from the held lens every time, so expensive frames cannot alter the path.
export function moviePose(origin: CameraRig, move: Movie['move'], t: number) {
  const pose = origin.fork()
  const { camera, target } = pose
  const u = t * t * t * (10 + t * (-15 + 6 * t))
  const up = new Vector3(0, 1, 0)
  const turn = move === 'Arc left' ? -.42 : move === 'Arc right' ? .42 : 0
  if (turn) {
    camera.position.sub(target).applyAxisAngle(up, turn * u).add(target)
    camera.rotateOnWorldAxis(up, turn * u)
  }
  if (move === 'Push in') camera.position.lerp(target, .24 * u)
  if (move === 'Crane up') {
    const lift = Math.min(4, camera.position.distanceTo(target) * .25) * u
    camera.position.y += lift
    target.y += lift
  }
  camera.aspect = 16 / 9
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  pose.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  pose.inverse.copy(pose.vp).invert()
  pose.reflected.copy(pose.vp).scale(new Vector3(1, -1, 1))
  return pose
}

export async function renderMovie(device: GPUDevice, plan: PhotoPlan, origin: CameraRig, movie: Movie,
  signal: AbortSignal, report: ProgressListener,
  draw: (image: GPUTexture, offset: FilmOffset, pose: CameraRig) => void) {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined')
    throw Error('Offline video requires WebCodecs. Use a supported browser on HTTPS or localhost.')
  const { width, height } = plan
  const { fps, seconds, move } = movie
  // 8K at 60 frames per second exceeds the VP9 level 6.0 sample rate.
  const level = width <= 3840 ? '51' : fps === 60 ? '61' : '60'
  const bitrate = width > 3840 ? 80_000_000 : width > 1920 ? 36_000_000 : 12_000_000
  const config: VideoEncoderConfig = {
    codec: `vp09.00.${level}.08`,
    width, height, framerate: fps, latencyMode: 'quality',
    bitrate: fps === 60 ? bitrate * 1.5 : bitrate,
  }
  if (!(await VideoEncoder.isConfigSupported(config)).supported)
    throw Error('This device cannot encode the selected VP9 format. Try a lower frame rate or a smaller size.')
  signal.throwIfAborted()
  const groups: EncodedVideoChunk[][] = []
  let failure: Error | undefined
  let bytes = 0, written = 0
  const frames = fps * seconds
  const encoder = new VideoEncoder({
    output(chunk) {
      if (failure) return
      if (chunk.type === 'key') groups.push([])
      const group = groups.at(-1)
      bytes += chunk.byteLength
      if (!group || bytes > 240 * 1024 ** 2) {
        failure = Error('Cannot assemble this clip. Try a shorter duration.')
        return
      }
      group.push(chunk)
      written++
    },
    error(error) { failure = error },
  })
  try {
    encoder.configure(config)
    const pixels = new Uint8Array(width * height * 4)
    await withPhotoFrames(device, plan, signal, async expose => {
      for (let i = 0; i < frames; i++) {
        signal.throwIfAborted()
        if (failure) throw failure
        const pose = moviePose(origin, move, i / (frames - 1))
        let advance = true
        const layers = await expose((image, offset) => {
          // Only the first sample of each frame advances the private solver.
          const motion = { first: advance && !i, elapsed: advance && i ? 1 / fps : 0 }
          draw(image, { ...offset, motion }, pose)
          advance = false
        })
        const proof = new PhotoProof(plan, layers)
        // Deinterleave in bands so even an 8K frame stays within the crop limit.
        for (let top = 0; top < height; top += 512) {
          const band = await proof.detail({ top, left: 0, width, height: Math.min(512, height - top) }, signal)
          pixels.set(band.pixels, top * width * 4)
        }
        if (encoder.encodeQueueSize > 2) await encoder.flush()
        signal.throwIfAborted()
        if (failure) throw failure
        const frame = new VideoFrame(pixels, {
          format: 'RGBA', codedWidth: width, codedHeight: height, timestamp: Math.round(i * 1e6 / fps),
        })
        try { encoder.encode(frame, { keyFrame: i % fps === 0 }) } finally { frame.close() }
        report({ phase: 'Rendering', done: i + 1, total: frames })
      }
    })
    await encoder.flush()
    signal.throwIfAborted()
    if (failure) throw failure
    if (written !== frames) throw Error('Encoder dropped frames. Try a smaller clip.')
    return webm(groups, seconds * 1000, width, height, undefined, 'V_VP9', fps)
  } finally {
    if (encoder.state !== 'closed') encoder.close()
  }
}
