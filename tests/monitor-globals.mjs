// Several monitor stages can share one test. The renderer can also finish
// loading its own WebGPU flags while an async monitor test is running.
const doubles = {
  navigator: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } },
  GPUBufferUsage: { UNIFORM: 64, COPY_DST: 8, VERTEX: 32 },
  GPUTextureUsage: { TEXTURE_BINDING: 4, COPY_DST: 2, RENDER_ATTACHMENT: 16 },
  GPUShaderStage: { VERTEX: 1, FRAGMENT: 2 },
}

export function monitorGlobals(t) {
  for (const [name, value] of Object.entries(doubles)) {
    const was = Object.getOwnPropertyDescriptor(globalThis, name)
    if (was?.value === value) continue
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })
    t.after(() => {
      if (Object.getOwnPropertyDescriptor(globalThis, name)?.value !== value) return
      if (was) Object.defineProperty(globalThis, name, was)
      else delete globalThis[name]
    })
  }
}
