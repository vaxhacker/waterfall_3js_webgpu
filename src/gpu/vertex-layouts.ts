export const FLOAT: GPUTextureFormat = 'rgba16float'
export const DEPTH: GPUTextureFormat = 'depth32float'
/** Room for the numbers of one frame, the `Globals` of common.wgsl. */
export const frameRoom = 8192

export const geo: GPUVertexBufferLayout = {
  arrayStride: 32,
  attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x3' },
    { shaderLocation: 1, offset: 12, format: 'float32x3' },
    { shaderLocation: 2, offset: 24, format: 'float32x2' },
  ],
}

// Scans share one indexed vertex buffer. Each instance supplies a 3x4 affine
// transform and material data, for the sun, primary and reflection passes.
export const instanceLayout: GPUVertexBufferLayout = {
  arrayStride: 64,
  stepMode: 'instance',
  attributes: Array.from({ length: 4 }, (_, i) => ({
    shaderLocation: 3 + i,
    format: 'float32x4',
    offset: 16 * i,
  })),
}

/** Part, element and grid position, packed by poppy-mesh.ts. */
export const poppyLayout: GPUVertexBufferLayout = {
  arrayStride: 4,
  attributes: [{ shaderLocation: 0, format: 'uint32', offset: 0 }],
}

/** One number for each thing drawn: part, detail and which palm it belongs to. */
export const groveLayout: GPUVertexBufferLayout = {
  arrayStride: 4,
  stepMode: 'instance',
  attributes: [{ shaderLocation: 0, offset: 0, format: 'uint32' }],
}
