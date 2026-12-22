import type { SchemeName } from './macro-schemes'

/** Panels chosen by hand, by scene name. Every other scene gets one from its
 * collection and colours. Someone's own choice comes before both. */
export const sceneLooks: Readonly<Record<string, SchemeName>> = {
  // The first scene most people meet.
  'Hidden Sanctuary': 'Taped desk',
  'Signal Check': 'Taped desk',
  'Before the Plunge': 'Taped desk',
  'Last Raster': 'Taped desk',

  // On the road, on record and on air
  'Twelve Places at Midnight': 'Road case',
  'Last Flight Out': 'Road case',
  'Hot Master': 'Road case',
  'Runout Groove': 'Hi-fi',
  'Black on Chrome': 'Hi-fi',
  'Nickel Orchard': 'Hi-fi',
  'Motor Oil Mirage': 'Hi-fi',
  'Mercury Loop': 'Hi-fi',
  'Mirror Test': 'Hi-fi',
  'Bees in the Amp': 'Valve amp',
  'The Diner at Light Speed': 'Valve amp',
  'Radio at the Narrows': 'Valve amp',
  'Coast Road FM': 'Valve amp',
  'Mint Condition': 'Road case',

  // Woods, weather and people who measure them
  'First Draw': 'Walnut synth',
  'Red Maple Pass': 'Walnut synth',
  'The Last Ferryman': 'Walnut synth',
  'Sawgrass Wiretap': 'Field kit',
  'Inside the Plume': 'Field kit',
  'The Chanterelle Post': 'Field kit',
  'Niagara · Horseshoe Falls': 'Wet slate',
  'Three Measures of Chalk': 'Wet slate',
  'The River Stops': 'Wet slate',
  'The Bell of Rime': 'Wet slate',

  // Rooms with controls of their own
  'Flood Control Room': 'Dam board',
  'The All-Night Substation': 'Dam board',
  'Turbine House': 'Dam board',
  'Florida Electric': 'Dam board',
  'Copper Mine': 'Pump house',
  'The Drowned Forge': 'Pump house',
  'The Singing Spine': 'Pump house',
  'The Smith’s Hollow': 'Pump house',
  'Spare Parts for the Sun': 'Pump house',

  // Choirs, organs and bells
  'The Drowned Choir': 'Organ loft',
  'Storm Organ': 'Organ loft',
  'The Brine Organ': 'Organ loft',
  'A Choir of Bells': 'Organ loft',
  'Canticle for an Empty Roof': 'Organ loft',
  'The Choir below the Dam': 'Organ loft',
  'Jade Cathedral': 'Organ loft',
  'Ice Cathedral': 'Organ loft',

  // The sky, from the ground and from a window
  'Two Bodies, One Shadow': 'Star chart',
  'Escape Key Observatory': 'Star chart',
  'The Threadbare Sky': 'Star chart',
  'A Wizard’s Palace': 'Star chart',
  'The Missing Astronomer': 'Star chart',
  'Winter Orrery': 'Star chart',
  'The Bronze Meridian': 'Star chart',
  'Exit Through Europa': 'Capsule',
  'Runway beneath the Tide': 'Capsule',
  'Three Winters': 'Capsule',

  // Film, print and paper
  'Neon Negative': 'Darkroom',
  'Silver Nitrate': 'Darkroom',
  'Double Exposure': 'Darkroom',
  'The White Cut': 'Darkroom',
  'Liquid Negative': 'Darkroom',
  'Bad Registration': 'Comic page',
  'Halftone Holiday': 'Comic page',
  'Paper Canyon': 'Cardboard box',
  'Postcard, Second Printing': 'Cardboard box',
  'Wish You Were Here': 'Cardboard box',
  'Somebody Left the Lights On': 'Cardboard box',
  'Compass and Straightedge': 'Drawing office',
  'Wireframe Island': 'Drawing office',
  'Four Stacks': 'Drawing office',
  'The Lacquer Garden': 'Lacquer box',
  'Three Lanterns': 'Lacquer box',
  'A Lantern in the Rain': 'Lacquer box',
  'The Carp That Swallowed Summer': 'Lacquer box',
  'Rain in Stillness': 'Lacquer box',

  // Water with a lifeguard
  'Shallow End, 3:17 AM': 'Swimming pool',
  'Swimming Lessons for Stones': 'Swimming pool',
  'No Lifeguard on Duty': 'Swimming pool',
  'The Sky Is in the Pool': 'Swimming pool',
  'Executive Aquarium': 'Swimming pool',
  'Trouble in Paradise': 'Swimming pool',

  // Sun and stone
  'Giza · Nile Above the Stars': 'Sun temple',
  'The Sand Clock': 'Sun temple',
  'Dune Builder': 'Sun temple',
  'The Sunken Sun': 'Sun temple',
  'Solar Disc': 'Sun temple',

  // Screens, and rooms without daylight
  'C Drive': 'Dial box',
  'Mode 13h': 'Dial box',
  'Acid Test No. 5': 'Blacklight',
  'Neon Mycelium': 'Blacklight',
  'Cubensis Cathedral': 'Blacklight',
}
