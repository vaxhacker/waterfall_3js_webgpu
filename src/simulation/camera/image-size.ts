// A paste target can re-encode the pixels. Keep even an uncompressed, noisy
// RGBA frame near 8 MB and preserve the source aspect ratio in either direction.
export function pasteSize(width: number, height: number) {
  const scale = Math.min(1, Math.sqrt((1920 * 1080) / (width * height)), 4096 / Math.max(width, height))
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
  }
}
