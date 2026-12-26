const steps: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }

/** The place in a radio group that a key leads to. The arrows go around its
 * ends. Nothing for any other key. */
export function radioPlace({ key, ctrlKey, altKey, metaKey }: KeyboardEvent, at: number, count: number) {
  if (ctrlKey || altKey || metaKey) return
  const step = steps[key]
  return key === 'Home' ? 0 : key === 'End' ? count - 1 : step && (at + step + count) % count
}
