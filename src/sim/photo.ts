export const photoEdges = [0, 1920, 3840, 7680, 11520, 15360] as const
export const photoBounces = [1, 2, 3, 4, 6] as const
export const photoSamples = [1, 2, 4, 8, 16, 32, 64, 128] as const

export const shutterCurves = ['Even', 'Soft edges', 'Front sync', 'Rear sync', 'Strobe'] as const
type ShutterCurve = (typeof shutterCurves)[number]
export const photoShutters = {
  Frozen: 0,
  '1/125 s': 1 / 125,
  '1/60 s': 1 / 60,
  '1/30 s': 1 / 30,
  '1/15 s': 1 / 15,
  '1/8 s': 1 / 8,
  '1/4 s': 1 / 4,
  '1/2 s': 1 / 2,
  '1 s': 1,
  '2 s': 2,
} as const

/** Limit the number of pixels shaded in one submission independently of
 * the final size. All passes see the full scene, including both A/B worlds. */
export const photoBudgets = {
  Small: 1280 * 720,
  Normal: 2048 * 1152,
  Large: 3840 * 2160,
} as const

export type PhotoOptions = {
  edge: (typeof photoEdges)[number]
  samples: (typeof photoSamples)[number]
  budget: keyof typeof photoBudgets
  pathTracing?: boolean
  bounces?: (typeof photoBounces)[number]
  shutter?: keyof typeof photoShutters
  curve?: ShutterCurve
}

export interface PhotoPlan {
  readonly width: number
  readonly height: number
  readonly passWidth: number
  readonly passHeight: number
  readonly samples: number
  readonly stride: number
  readonly exposures: number
  readonly pathTracing?: boolean
  readonly bounces?: number
  readonly duration?: number
  readonly curve?: ShutterCurve
}

type AdapterLimits = Pick<
  GPUSupportedLimits,
  'maxTextureDimension2D' | 'maxStorageBufferBindingSize' | 'maxBufferSize'
>
export function photoPlan(
  sourceWidth: number,
  sourceHeight: number,
  options: PhotoOptions,
  limits?: AdapterLimits,
): PhotoPlan {
  if (
    ![sourceWidth, sourceHeight].every((x) => Number.isSafeInteger(x) && x > 0 && x <= 32768) ||
    (options.pathTracing !== undefined && typeof options.pathTracing !== 'boolean') ||
    !photoEdges.includes(options.edge) ||
    (options.bounces !== undefined && !photoBounces.includes(options.bounces)) ||
    !photoSamples.includes(options.samples) ||
    !Object.hasOwn(photoBudgets, options.budget) ||
    (options.shutter !== undefined && !Object.hasOwn(photoShutters, options.shutter)) ||
    (options.curve !== undefined && !shutterCurves.includes(options.curve))
  )
    throw Error('Invalid photo settings')
  const duration = options.pathTracing ? 0 : photoShutters[options.shutter ?? 'Frozen']
  // Integrate at least 32 instants per simulated second, and never
  // exceed the fixed-step budget in one submission. Ray counts stay
  // powers of two so the subpixel permutation remains uniform.
  const curve = options.curve ?? 'Even'
  const minimum = curve === 'Strobe' ? 16 : curve === 'Even' ? 2 : 4
  const samples = photoSamples.find(
    (n) => n >= (options.pathTracing ? Math.max(8, options.samples) : options.samples) && (!duration || n >= Math.max(minimum, duration * 32)),
  )!
  const longest = Math.max(sourceWidth, sourceHeight)
  const scale = (options.edge || Math.min(15360, longest)) / longest
  const width = Math.max(1, Math.round(sourceWidth * scale))
  const height = Math.max(1, Math.round(sourceHeight * scale))
  const budget = limits
    ? Math.min(
        photoBudgets[options.budget],
        Math.floor(Math.min(limits.maxStorageBufferBindingSize, limits.maxBufferSize) / 16),
      )
    : photoBudgets[options.budget]
  const side = limits?.maxTextureDimension2D ?? 8192
  if (!(budget >= 1 && side >= 1)) throw Error('The GPU cannot allocate the photo buffer')
  // A stride of two visits the four possible pairs of even and odd pixel coordinates in
  // four passes. Each pass spans the full image with roughly 1/stride² of its pixels.
  // With a four-pixel budget, 5 × 3 suggests stride 2 by area. Rounding both axes
  // up costs 3 × 2 pixels, so the loop raises the stride to 3.
  let stride = Math.max(
    1,
    Math.ceil(Math.sqrt((width * height) / budget)),
    Math.ceil(Math.max(width, height) / side),
  )
  while (Math.ceil(width / stride) * Math.ceil(height / stride) > budget) stride++
  if (stride > 32) throw Error('Select a smaller photo size for this adapter')
  return {
    width,
    height,
    stride,
    passWidth: Math.ceil(width / stride),
    passHeight: Math.ceil(height / stride),
    samples,
    exposures: samples * stride * stride,
    ...(options.pathTracing && { pathTracing: true, bounces: options.bounces ?? 3 }),
    ...(duration && { duration, curve }),
  }
}

// The integrator divides by the combined weight. A constant picture
// therefore retains exactly the same brightness for every shutter profile.
export function shutterWeight(p: PhotoPlan, sample: number) {
  switch (p.curve) {
    case 'Soft edges':
      return Math.sin((Math.PI * (sample + 0.5)) / p.samples) ** 2
    // The flash adds n to one of n unit weights, so that endpoint gets (n+1)/(2n)
    // of the light. With one white frame followed by seven black ones, Front sync
    // gives 9/16, Even 1/8 and Rear sync 1/16. Those pack to sRGB bytes 198, 99
    // and 71.
    case 'Front sync':
      return 1 + (sample === 0 ? p.samples : 0)
    case 'Rear sync':
      return 1 + (sample === p.samples - 1 ? p.samples : 0)
    // At 16 samples the four pulses are 2, 6, 10 and 14. The remaining twelve add
    // .3 to their total weight of 4, leaving a faint trail between exposures.
    case 'Strobe':
      return sample % (p.samples / 4) === p.samples / 8 ? 1 : 0.025
    default:
      return 1
  }
}

// A batch identifies exposures of the same frozen pose. It never travels
// with a scene file or with a live camera.
export type FilmOffset = {
  x: number
  y: number
  pathSample?: number
  batch?: symbol
  motion?: { first: boolean; elapsed: number }
}
export type Exposure = { plan: PhotoPlan; offset: FilmOffset; detail: 'Current' | 'Ultra' }

/** One sample per stratum on each axis, using a coprime permutation.
 * Each pattern is centered exactly on the output pixel. */
export function photoSample(p: PhotoPlan, layer: number, sample: number): FilmOffset {
  if (
    !Number.isInteger(layer) ||
    !Number.isInteger(sample) ||
    layer < 0 ||
    layer >= p.stride * p.stride ||
    sample < 0 ||
    sample >= p.samples
  )
    throw RangeError('Invalid photo sample')
  const n = p.samples
  // A step of s visits n/gcd(s,n) rows. An odd s covers every row because n is a
  // power of two. With eight samples, step 5 visits 2,7,4,1,6,3,0,5. Step 4 would
  // just alternate between 2 and 6.
  const step = n >= 128 ? 79 : n >= 64 ? 39 : n >= 32 ? 13 : n >= 8 ? 5 : n === 4 ? 3 : 1
  const sx = (sample + 0.5) / n
  const sy = (((sample * step + Math.floor(n / 4)) % n) + 0.5) / n
  return {
    ...(p.pathTracing && { pathSample: sample }),
    x: (layer % p.stride) + sx - 0.5 * p.stride,
    y: Math.floor(layer / p.stride) + sy - 0.5 * p.stride,
    // The first advance is half a step so samples land at interval centres. An
    // eight-sample 1/4 s exposure visits 1/64, 3/64, …, 15/64 s in every layer.
    // Repeat exactly the same temporal strata for every spatial layer.
    ...(p.duration && { motion: { first: sample === 0, elapsed: (p.duration * (sample ? 1 : 0.5)) / n } }),
  }
}

/** Map normalized camera clip coordinates to a shifted sublattice.
 * For a pass pixel i + 0.5, the ray goes through (i + 0.5) * stride + offset
 * on the full film. This also crops padding along odd right/bottom edges. */
export function photoProjection(p: PhotoPlan, offset: FilmOffset) {
  const w = p.passWidth * p.stride,
    h = p.passHeight * p.stride
  return {
    scaleX: p.width / w,
    scaleY: p.height / h,
    translateX: (p.width - w - 2 * offset.x) / w,
    translateY: (h - p.height + 2 * offset.y) / h,
  }
}

/** The same map for a pass over a finished picture: scale and shift from the
 * uv of one tile to that of the whole photo. On screen both are the same. */
export function photoWindow(film?: { plan: PhotoPlan; offset: FilmOffset }) {
  if (!film) return [1, 1, 0, 0]
  const { plan: p, offset } = film
  return [
    (p.passWidth * p.stride) / p.width, (p.passHeight * p.stride) / p.height,
    offset.x / p.width, offset.y / p.height,
  ]
}

export type PhotoProgress = {
  phase: 'Preparing' | 'Rendering' | 'Encoding'
  done: number
  total: number
}
export type ProgressListener = (progress: PhotoProgress) => void
