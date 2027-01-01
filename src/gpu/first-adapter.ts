/** Chrome that has only just started can answer the first request with nothing
 * and the next one with the graphics card. A link often opens such a Chrome. */
export async function firstAdapter(options?: GPURequestAdapterOptions) {
  const ask = () => navigator.gpu?.requestAdapter(options)
  return (await ask()) ?? (await ask())
}
