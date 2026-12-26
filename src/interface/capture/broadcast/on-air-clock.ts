/** Time since a moment, as 0:07 or 1:02:33. */
export function clock(since: number, now = Date.now()) {
  const all = Math.max(0, Math.floor((now - since) / 1000))
  const hours = Math.floor(all / 3600), minutes = Math.floor(all / 60) % 60
  const two = (n: number) => String(n).padStart(2, '0')
  return `${hours ? `${hours}:${two(minutes)}` : minutes}:${two(all % 60)}`
}
