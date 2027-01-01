/** Floats of one point of a shape: its place on the part, then how far out it lies and the part. */
export const formFloats = 6
/** 32-bit words of one piece of a vine. */
export const pieceWords = 13

// The pipelines need only these tables. The vines themselves bring the weather and the river along.
const stride = 4 * pieceWords
export const vineLayout: GPUVertexBufferLayout[] = [
  {
    arrayStride: 4 * formFloats,
    attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x4' },
      { shaderLocation: 1, offset: 16, format: 'float32x2' },
    ],
  },
  {
    arrayStride: stride,
    stepMode: 'instance',
    attributes: [
      { shaderLocation: 2, offset: 0, format: 'float32x4' },
      { shaderLocation: 3, offset: 16, format: 'float32x4' },
      { shaderLocation: 4, offset: 32, format: 'snorm16x4' },
      { shaderLocation: 5, offset: 40, format: 'unorm8x4' },
      { shaderLocation: 6, offset: 44, format: 'unorm8x4' },
      { shaderLocation: 7, offset: 48, format: 'uint32' },
    ],
  },
]
export const leeLayout: GPUVertexBufferLayout = {
  arrayStride: stride,
  stepMode: 'instance',
  attributes: [
    ...[0, 1, 2, 3].map(
      (i): GPUVertexAttribute => ({ shaderLocation: i, offset: 12 * i, format: 'float32x3' }),
    ),
    { shaderLocation: 4, offset: 48, format: 'uint32' },
  ],
}
