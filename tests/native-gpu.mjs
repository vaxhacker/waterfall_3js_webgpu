import { createRequire } from 'node:module'
import { resolve } from 'node:path'

// Dawn ends the process when its GPU object is collected, even while a
// device made from it is still working. So each one is kept until the end.
const kept = []

/** The GPU object and constants of the native WebGPU binding. */
export function nativeGpu(options = [], binding = process.env.CASCADE_DAWN) {
  const { create, globals } =
    typeof binding === 'string' ? createRequire(import.meta.url)(resolve(binding)) : binding
  const gpu = create(options)
  kept.push(gpu)
  return { gpu, globals }
}
