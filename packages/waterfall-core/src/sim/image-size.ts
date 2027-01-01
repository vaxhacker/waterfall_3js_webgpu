// A paste target can re-encode the pixels. Keep even an uncompressed, noisy
// RGBA frame near 8 MB and preserve the source aspect ratio in either direction.
export function pasteSize(width: number, height: number) {
  // Scaling both dimensions by s changes area by s². The square root limits the
  // pixel count. The separate edge limit catches panoramas such as 24000 × 1000,
  // which fits at 4096 × 170 after rounding down.
  const scale = Math.min(1, Math.sqrt((1920 * 1080) / (width * height)), 4096 / Math.max(width, height))
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
  }
}
