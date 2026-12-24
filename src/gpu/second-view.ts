/** Where the shaders keep each number that a second camera changes. */
export const frameAt = {
  vp: 0, inverse: 16, eye: 48, sun: 52, sky: 69, detail: 80, screen: 92, day: 111, focus: 152, bars: 154, air: 271, blend: 299,
  hazeOfGame: 303, hazeOfVideo: 860, hazeOfRealm: 869, hall: 1828,
} as const
/** The near and far planes of the scene's camera, which its shaders know. */
export const nearest = .07, farthest = 160
/** Values of the frame that a second camera takes over. */
export const frameValues = () => new Float32Array(4096)

/** A picture that one pass draws and the next one reads. */
export const windowPicture = (device: GPUDevice, label: string, format: GPUTextureFormat, width: number, height: number, part = 1) =>
  device.createTexture({
    label, format, size: [Math.ceil(width / part), Math.ceil(height / part)],
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
  })
export const windowCamera = (device: GPUDevice, label: string) =>
  device.createBuffer({ label, size: 4 * frameValues().length, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
