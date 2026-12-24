/** Library scenes in which the picture itself flickers: more than a quarter of a
 * third of the screen passes three flashes a second on an upright phone or a
 * wide screen (WCAG 2.3.1). They were measured, since no setting tells. A scene leaves the
 * list with the change that calms it. */
export const flickeringScenes: ReadonlySet<string> = new Set([
  'A Quorum of Frogs', 'After the Test Card', 'Black on Chrome', 'Carmine Returns', 'Chromium Test Chamber',
  'Cold Flow', 'Evensong on Salt', 'Gold at the Outcrop', 'Green Counterpoint', 'Liquid Mandala',
  'Liquid Negative', 'Magnetic Coast', 'Milkweed at Noon', 'Mirror Test', 'Nickel Orchard',
  'Nine Tons on the One', 'One Step from the Edge', 'Porcelain Eddy', 'Silver Nitrate',
  'Static in the Fruit Bowl', 'Terminal Velocity', 'The Bell in the Leaf', 'The Mercurial Well',
  'The Singing Spine', 'The Third Red Edge', 'The Third Shift', 'The Violet Bank', 'Three Against Two',
  'Twelve Places at Midnight', 'Unbroken Silver', 'Weld Light',
])
