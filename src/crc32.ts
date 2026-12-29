// Animated files also checksum every compressed frame. Do the polynomial
// division once per possible byte instead of eight iterations per pixel byte.
const remainders = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let i = 0; i < 8; i++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0)
  return value
})
export function crc32(bytes: Uint8Array) {
  let value = 0xffffffff
  for (const byte of bytes) value = (value >>> 8) ^ (remainders[(value ^ byte) & 255] ?? 0)
  return (value ^ 0xffffffff) >>> 0
}
