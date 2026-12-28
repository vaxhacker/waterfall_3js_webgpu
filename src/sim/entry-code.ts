// Stable identifiers for published titles, independent of catalog and folder order.
export function entryCode(name: string) {
  let n = 2166136261
  for (let i = 0; i < name.length; i++) n = Math.imul(n ^ name.charCodeAt(i), 16777619)
  return (n >>> 0).toString(36)
}
