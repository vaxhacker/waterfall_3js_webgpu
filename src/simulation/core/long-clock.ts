/** Scenes stay open for days. The shader has 32-bit numbers, and those count a
 * week of falling water in steps longer than a picture: the falls first stutter
 * and then turn to grain. Each clock of the falls therefore goes over in two
 * parts, the whole blocks of 512 and what is over them. Everything the shader
 * draws with them comes round again within a block, see `clockWithin` in
 * fall-clock.wgsl. The clocks themselves stay in double precision. */
export const clockBlock = 512

/** What is over the whole blocks, and the blocks. Both carry the sign of the
 * clock, so up to the first block nothing changes in either direction. */
export function inBlocks(clock: number): [over: number, blocks: number] {
  const over = clock % clockBlock
  return [over, (clock - over) / clockBlock]
}
