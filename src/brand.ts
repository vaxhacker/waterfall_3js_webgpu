import identity from './brand.json' with { type: 'json' }

/** Visible identity. Keep wire formats, storage keys and existing links stable. */
export const brand = Object.freeze(identity)

export function exportName(extension: string, label = '', time = Date.now()): string {
  return [brand.name, label, time].filter((part) => part !== '').join('-') + '.' + extension
}
