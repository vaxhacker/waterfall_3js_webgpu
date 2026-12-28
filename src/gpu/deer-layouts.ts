// Shared by mesh writers and pipeline setup. The opening can prepare vertex
// inputs before loading any of the geometry or animation code.
/** Position; normal and breath; lie and length of the hair; four joints;
 * their shares; and skin, shade in creases, thinness, one spare. */
export const deerStride = 40
export const deerLayout: GPUVertexBufferLayout = {
  arrayStride: deerStride,
  attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x3' },
    { shaderLocation: 1, offset: 12, format: 'snorm16x4' },
    { shaderLocation: 2, offset: 20, format: 'snorm8x4' },
    { shaderLocation: 3, offset: 24, format: 'uint8x4' },
    { shaderLocation: 4, offset: 28, format: 'unorm8x4' },
    { shaderLocation: 5, offset: 32, format: 'unorm8x4' },
    { shaderLocation: 6, offset: 36, format: 'float32' },
  ],
}

/** One hair of the body: root; normal and bend; lie and length; four joints;
 * their shares; and shade in creases, dark and white markings, and how far
 * down from the spine it stands. */
export const furStride = 32
export const furLayout: GPUVertexBufferLayout = {
  arrayStride: furStride,
  stepMode: 'instance',
  attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x3' },
    { shaderLocation: 1, offset: 12, format: 'snorm8x4' },
    { shaderLocation: 2, offset: 16, format: 'snorm8x4' },
    { shaderLocation: 3, offset: 20, format: 'uint8x4' },
    { shaderLocation: 4, offset: 24, format: 'unorm8x4' },
    { shaderLocation: 5, offset: 28, format: 'unorm8x4' },
  ],
}

export const skinLayout: GPUVertexBufferLayout = {
  arrayStride: 48,
  attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x3' }, // metres
    { shaderLocation: 1, offset: 12, format: 'snorm16x4' }, // normal, open sky
    { shaderLocation: 2, offset: 20, format: 'snorm16x4' }, // direction of the fur, how much there is
    { shaderLocation: 3, offset: 28, format: 'uint8x4' }, // part, stuff, share of the joint
    { shaderLocation: 4, offset: 32, format: 'float32x2' }, // millimetres along and across the fur
    { shaderLocation: 5, offset: 40, format: 'unorm8x4' }, // summer coat
    { shaderLocation: 6, offset: 44, format: 'unorm8x4' }, // winter coat
  ],
}
export const hairLayout: GPUVertexBufferLayout = {
  arrayStride: 32,
  stepMode: 'instance',
  attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x3' }, // root in metres
    { shaderLocation: 1, offset: 12, format: 'snorm8x4' }, // normal, curl
    { shaderLocation: 2, offset: 16, format: 'snorm8x4' }, // direction, lift
    { shaderLocation: 3, offset: 20, format: 'uint8x4' }, // part, share of the joint, open sky, chance
    { shaderLocation: 4, offset: 24, format: 'unorm8x4' }, // summer coat, root of length / 100 mm
    { shaderLocation: 5, offset: 28, format: 'unorm8x4' }, // winter coat, width / 1 mm
  ],
}
