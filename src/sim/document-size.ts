// File controls also ship in SDK apps without the scene and tour catalogs.
export class SharingError extends Error {}
export const maxDocument = 8 * 1024 * 1024
export const tooLarge = () => new SharingError('This is larger than 8 MB. Shorten it and try again.')

export function checkSize(file: Blob) {
  if (file.size > maxDocument) throw tooLarge()
}

// Each UTF-16 code unit costs at most three UTF-8 bytes. Only measure
// borderline documents so small clipboard exports need no extra buffer.
export function fitsDocument(text: string) {
  return text.length * 3 <= maxDocument || (text.length <= maxDocument && new Blob([text]).size <= maxDocument)
}

export function checkedText(text: string) {
  if (!fitsDocument(text)) throw tooLarge()
  return text
}
