import type { SchemeName } from './macro-schemes'

/** Panels chosen by hand, by scene name. Every other scene gets one from its
 * collection and colours. Someone's own choice comes before both. */
export const sceneLooks: Readonly<Record<string, SchemeName>> = {
  // The first scene most people meet.
  'Hidden Sanctuary': 'Graphite',
  'Signal Check': 'Graphite',
  'Before the Plunge': 'Graphite',
  'Last Raster': 'Graphite',

  // On the road, on record and on air
  'Twelve Places at Midnight': 'Graphite',
  'Last Flight Out': 'Graphite',
  'Hot Master': 'Graphite',
  'Runout Groove': 'Champagne',
  'Black on Chrome': 'Champagne',
  'Nickel Orchard': 'Champagne',
  'Motor Oil Mirage': 'Champagne',
  'Mercury Loop': 'Champagne',
  'Mirror Test': 'Champagne',
  'Bees in the Amp': 'Champagne',
  'The Diner at Light Speed': 'Champagne',
  'Radio at the Narrows': 'Champagne',
  'Coast Road FM': 'Champagne',
  'Mint Condition': 'Graphite',

  // Woods, weather and people who measure them
  'First Draw': 'Champagne',
  'Red Maple Pass': 'Champagne',
  'The Last Ferryman': 'Champagne',
  'Sawgrass Wiretap': 'Graphite',
  'Inside the Plume': 'Graphite',
  'The Chanterelle Post': 'Graphite',
  'Niagara · Horseshoe Falls': 'Graphite',
  'Three Measures of Chalk': 'Graphite',
  'The River Stops': 'Graphite',
  'The Bell of Rime': 'Graphite',

  // Rooms with controls of their own
  'Flood Control Room': 'Graphite',
  'The All-Night Substation': 'Graphite',
  'Turbine House': 'Graphite',
  'Florida Electric': 'Graphite',
  'Copper Mine': 'Graphite',
  'The Drowned Forge': 'Graphite',
  'The Singing Spine': 'Graphite',
  'The Smith’s Hollow': 'Graphite',
  'Spare Parts for the Sun': 'Graphite',

  // Choirs, organs and bells
  'The Drowned Choir': 'Champagne',
  'Storm Organ': 'Champagne',
  'The Brine Organ': 'Champagne',
  'A Choir of Bells': 'Champagne',
  'Canticle for an Empty Roof': 'Champagne',
  'The Choir below the Dam': 'Champagne',
  'Jade Cathedral': 'Champagne',
  'Ice Cathedral': 'Champagne',

  // The sky, from the ground and from a window
  'Two Bodies, One Shadow': 'Crimson',
  'Escape Key Observatory': 'Crimson',
  'The Threadbare Sky': 'Crimson',
  'A Wizard’s Palace': 'Crimson',
  'The Missing Astronomer': 'Crimson',
  'Winter Orrery': 'Crimson',
  'The Bronze Meridian': 'Crimson',
  'Exit Through Europa': 'Crimson',
  'Runway beneath the Tide': 'Crimson',
  'Three Winters': 'Crimson',

  // Film, print and paper
  'Neon Negative': 'Graphite',
  'Silver Nitrate': 'Graphite',
  'Double Exposure': 'Graphite',
  'The White Cut': 'Graphite',
  'Liquid Negative': 'Graphite',
  'Bad Registration': 'Crimson',
  'Halftone Holiday': 'Crimson',
  'Paper Canyon': 'Crimson',
  'Postcard, Second Printing': 'Crimson',
  'Wish You Were Here': 'Crimson',
  'Somebody Left the Lights On': 'Crimson',
  'Compass and Straightedge': 'Crimson',
  'Wireframe Island': 'Crimson',
  'Four Stacks': 'Crimson',
  'The Lacquer Garden': 'Graphite',
  'Three Lanterns': 'Graphite',
  'A Lantern in the Rain': 'Graphite',
  'The Carp That Swallowed Summer': 'Graphite',
  'Rain in Stillness': 'Graphite',

  // Water with a lifeguard
  'Shallow End, 3:17 AM': 'Crimson',
  'Swimming Lessons for Stones': 'Crimson',
  'No Lifeguard on Duty': 'Crimson',
  'The Sky Is in the Pool': 'Crimson',
  'Executive Aquarium': 'Crimson',
  'Trouble in Paradise': 'Crimson',

  // Sun and stone
  'Giza · Nile Above the Stars': 'Champagne',
  'The Sand Clock': 'Champagne',
  'Dune Builder': 'Champagne',
  'The Sunken Sun': 'Champagne',
  'Solar Disc': 'Champagne',

  // Screens, and rooms without daylight
  'C Drive': 'Graphite',
  'Mode 13h': 'Graphite',
  'Acid Test No. 5': 'Crimson',
  'Neon Mycelium': 'Crimson',
  'Cubensis Cathedral': 'Crimson',
}
