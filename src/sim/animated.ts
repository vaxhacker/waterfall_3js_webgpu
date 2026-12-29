import { apngEncoder } from '@waterfallsim/studio/scene/apng'
import { gifEncoder } from '@waterfallsim/studio/scene/gif'

export interface AnimationOptions {
  format: 'gif' | 'apng'
  width: number
  fps: number
  start: number
  seconds: number
}

export interface ClipSize {
  width: number
  height: number
  seconds: number
}

export const loopWidths = [240, 320, 480, 640] as const
export const loopRates = [6, 10, 12, 15] as const
export const maxLoopSeconds = 6
export const minLoopSeconds = 0.04
// Match the WebCodecs timestamp unit before subtracting two decimal times.
const micros = (seconds: number) => Math.round(seconds * 1e6)
export function latestLoopStart(seconds: number) {
  return Math.max(0, Math.floor((micros(seconds) - micros(minLoopSeconds)) / 100_000) / 10)
}

export function animationPlan(source: ClipSize, options: AnimationOptions) {
  const { start, fps, width, seconds } = options
  if (
    ![source.width, source.height, source.seconds, width, fps, seconds].every(
      (value) => Number.isFinite(value) && value > 0,
    ) ||
    !Number.isFinite(start) ||
    start < 0 ||
    fps > Math.max(...loopRates) ||
    seconds > maxLoopSeconds
  )
    throw Error('Check the animation settings.')
  const duration = Math.min(seconds, (micros(source.seconds) - micros(start)) / 1e6)
  if (duration < minLoopSeconds) throw Error('Choose an earlier start or a longer clip.')
  const frames = Math.max(2, Math.round(duration * fps))
  // Keep the source aspect ratio, never upscale and limit the total work
  // even for portrait video. At most 24 million RGB pixels before deflate.
  const side = Math.max(...loopWidths)
  const scale = Math.min(
    1,
    Math.min(side, width) / source.width,
    side / source.height,
    // Both dimensions shrink by scale. Take the square root of the pixel budget ratio
    // because total work varies with scale squared.
    Math.sqrt(24_000_000 / (source.width * source.height * frames)),
  )
  return {
    width: Math.max(1, Math.floor(source.width * scale)),
    height: Math.max(1, Math.floor(source.height * scale)),
    seconds: duration,
    frames,
  }
}

type FrameReader = (time: number, width: number, height: number) => Promise<Uint8ClampedArray>

// Pull one frame at a time and retain only the compressed Blobs. The reader
// owns the video decoder and may reuse the same backing store on each call.
export async function encodeAnimation(
  source: ClipSize,
  options: AnimationOptions,
  read: FrameReader,
  signal: AbortSignal,
  progress: (done: number, frames: number) => void,
) {
  const plan = animationPlan(source, options)
  const { width, height, seconds, frames } = plan
  const encoder = options.format === 'gif' ? gifEncoder(width, height) : apngEncoder(width, height, frames)
  const parts = [encoder.header]
  // Round the cumulative time so 12 fps GIFs alternate 8 and 9 centiseconds
  // without accumulating drift. APNG uses the same rule in milliseconds.
  // The delays telescope to tick(frames) − tick(0). In a one-second 12 fps file,
  // GIF writes 8,9,8 four times and APNG writes 83,84,83 four times. Rounding each
  // GIF delay independently would lose 40 ms per loop.
  const tick = (i: number) => Math.round((i * seconds * encoder.ticksPerSecond) / frames)
  for (let i = 0; i < frames; i++) {
    signal.throwIfAborted()
    // A two-second clip at 10 fps needs pictures at 0 through 1.9 seconds. The 2.0
    // second boundary sets the final delay and can lie past the last decodable
    // picture.
    const pixels = await read(options.start + (seconds * i) / frames, width, height)
    signal.throwIfAborted()
    if (pixels.length !== width * height * 4) throw Error('Could not read the whole video frame.')
    parts.push(await encoder.frame(pixels, tick(i + 1) - tick(i)))
    signal.throwIfAborted()
    progress(i + 1, frames)
  }
  return { ...plan, file: new Blob([...parts, encoder.end], { type: encoder.type }) }
}
