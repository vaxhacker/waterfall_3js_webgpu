/** Library scenes in which the picture itself flickers: more than a quarter of a
 * third of the screen passes three flashes a second on an upright phone
 * (WCAG 2.3.1). They were measured, since no setting tells. A scene leaves the
 * list with the change that calms it. */
export const flickeringScenes: ReadonlySet<string> = new Set([
  'A Bow by Moonlight', 'A Quorum of Frogs', 'A Scale of Ice', 'After the Test Card', 'Bamboo Downpour',
  'Bass Fissure', 'Black on Chrome', 'Blue Hour at the Spill', 'Burning through the Glass', 'Carmine Returns',
  'Chromium Test Chamber', 'Clear Over the Lip', 'Cold Flow', 'Double Rainbow All the Way', 'Evensong on Salt',
  'Fernwater Falls', 'Fields of Perihelion', 'Gold at the Outcrop', 'Green Counterpoint', 'Ice in the Blue Hour',
  'In the White Room', 'Keeper of the Coals', 'Kiln Run', 'Liquid Mandala', 'Liquid Negative', 'Magnetic Coast',
  'Milkweed at Noon', 'Mirror Test', 'Nickel Orchard', 'Nine Tons on the One', 'One Step from the Edge',
  'Porcelain Eddy', 'Prism Tide', 'Rain Returning to the Sea', 'Rain at the Narrows', 'Rainforest A.M.',
  'Silver Nitrate', 'Static in the Fruit Bowl', 'Terminal Velocity', 'The Bell Foundry', 'The Bell in the Leaf',
  'The Blue Tributary', 'The Downstream Side', 'The Last Bend', 'The Mercurial Well', 'The Orchard Is Weightless',
  'The Singing Spine', 'The Sun at Your Back', 'The Sysop Breaks In', 'The Third Red Edge', 'The Third Shift',
  'The Violet Bank', 'Three Against Two', 'Twelve Places at Midnight', 'Two Days on Cinder', 'Unbroken Silver',
  'Under the Overhang', 'Venus · Sulfur Sky',
])
