/** Keep selections immutable so Lit can skip unchanged library views. */
export function toggleChoice<Id extends string>(selected: ReadonlySet<Id>, key: Id) {
  const next = new Set(selected)
  if (!next.delete(key)) next.add(key)
  return next
}

export function savedChoices<Id extends string>(
  data: string | null,
  known: ReadonlySet<Id>,
  aliases?: ReadonlyMap<string, Id>,
) {
  const saved = new Set<Id>()
  try {
    const items: unknown = JSON.parse(data ?? '[]')
    if (Array.isArray(items)) {
      for (const item of items) {
        if (typeof item !== 'string') continue
        const id = (aliases?.get(item) ?? item) as Id
        if (known.has(id)) saved.add(id)
      }
    }
  } catch {
    // A corrupted list cannot prevent the library from opening.
  }
  return saved
}
