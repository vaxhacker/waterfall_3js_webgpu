const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

/** A number below 4096 as two letters that need no escape in a link. */
export const writeLetters = (n: number) => alphabet[n >> 6]! + alphabet[n & 63]!
/** The number at a letter of a text. Past its end every number is 0. */
export const readLetters = (text: string, at: number) =>
  alphabet.indexOf(text[at] ?? 'A') << 6 | alphabet.indexOf(text[at + 1] ?? 'A')
