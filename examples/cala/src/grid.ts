/** Coordinates are zero based, clockwise quarter turns, row major. */
export const side = 4
export const columns = side * 3
export const rows = side * 2
export const copies = (columns * rows) / (side * side)
export function index(i: number, count: number) {
  if (!Number.isInteger(i) || i < 0 || i >= count) throw new RangeError('Outside the grid')
  return i
}
export function position(x: number, y: number) {
  return String.fromCharCode(65 + index(x, columns)) + (index(y, rows) + 1)
}
export function sourceCell(x: number, y: number) {
  return (index(y, rows) % side) * side + (index(x, columns) % side)
}
export function address(cell: number) {
  index(cell, side * side)
  return position(cell % side, Math.floor(cell / side))
}
export function placements(cell: number) {
  index(cell, side * side)
  return Array.from({ length: copies }, (_, i) =>
    position(
      ((i * side) % columns) + (cell % side),
      Math.floor((i * side) / columns) * side + Math.floor(cell / side),
    ),
  )
}
