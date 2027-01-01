// Build-time only. Load the in-memory ESM produced by esbuild for Node.
// No filenames, module specifiers or source come from a product document.
export function importGenerated(code) {
  return import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
}
