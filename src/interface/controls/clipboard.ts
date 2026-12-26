// A compressed link can take longer to prepare than a subsequent copy action.
// Let the latest user gesture own the clipboard, even if encoding finishes late.
let generation = 0
export function beginCopy() {
  const token = ++generation
  return () => token === generation
}
