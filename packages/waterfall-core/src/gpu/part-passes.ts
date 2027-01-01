/**
 * What the Christmas trees and the redwoods share: each is made of parts, and
 * a part is drawn in one or more passes whose instances are rows of numbers.
 */

/** Every pass of these parts, named "part pass". */
export const namedPasses = <Pass>(
  parts: Readonly<Record<string, { readonly passes: Readonly<Record<string, Pass>> }>>,
) =>
  new Map(
    Object.entries(parts).flatMap(([name, { passes }]) =>
      Object.entries(passes).map(([pass, spec]): [string, Pass] => [`${name} ${pass}`, spec]),
    ),
  )

export function partPass<Pass>(passes: ReadonlyMap<string, Pass>, key: string) {
  const spec = passes.get(key)
  if (spec === undefined) throw new Error(`Unknown part pass "${key}"`)
  return spec
}

/** An instance of so many rows of four numbers, at @location(0) and on. */
export const rowLayout = (rows: number): GPUVertexBufferLayout => ({
  arrayStride: 16 * rows,
  stepMode: 'instance',
  attributes: Array.from({ length: rows }, (_, i) => ({
    shaderLocation: i,
    format: 'float32x4',
    offset: 16 * i,
  })),
})
