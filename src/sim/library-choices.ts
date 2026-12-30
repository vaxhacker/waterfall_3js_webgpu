/** Keep selections immutable so Lit can skip unchanged library views. */
export function toggleChoice<Id extends string>(selected: ReadonlySet<Id>, key: Id) {
  const next = new Set(selected)
  if (!next.delete(key)) next.add(key)
  return next
}

/** Keep names from other catalog versions on disk, even when this
 * version cannot show them. Resolve old spellings before any removal. */
export function choiceIds(data: string | null, aliases?: ReadonlyMap<string, string>) {
  const saved = new Set<string>()
  try {
    const items: unknown = JSON.parse(data ?? '[]')
    if (Array.isArray(items)) {
      for (const item of items) {
        if (typeof item !== 'string') continue
        saved.add(aliases?.get(item) ?? item)
      }
    }
  } catch {
    // A corrupted list cannot prevent the library from opening.
  }
  return saved
}

export function savedChoices<Id extends string>(
  data: string | null,
  known: ReadonlySet<Id>,
  aliases?: ReadonlyMap<string, Id>,
) {
  const saved = new Set<Id>()
  for (const id of choiceIds(data, aliases)) if (known.has(id as Id)) saved.add(id as Id)
  return saved
}
