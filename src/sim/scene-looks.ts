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
  'Steam in the Cedars': 'Champagne',
  'Yellowstone · Sky Vent': 'Champagne',
  'Hot Springs': 'Graphite',
  'First Draw': 'Champagne',
  'Red Maple Pass': 'Champagne',
  'The Last Ferryman': 'Champagne',
  'Sawgrass Wiretap': 'Graphite',
  'Inside the Plume': 'Graphite',
  'The Chanterelle Post': 'Graphite',
  'Niagara · Horseshoe Falls': 'Graphite',
  'Three Measures of Chalk': 'Graphite',

  // Rooms with controls of their own
  'Flood Control Room': 'Graphite',
  'The All-Night Substation': 'Graphite',
  'Turbine House': 'Graphite',
  'Copper Mine': 'Graphite',
  'The Drowned Forge': 'Graphite',
  'The Singing Spine': 'Graphite',
  'The Smith’s Hollow': 'Graphite',

  // Choirs, organs and bells
  'The Drowned Choir': 'Champagne',
  'Storm Organ': 'Champagne',
  'The Brine Organ': 'Champagne',
  'A Choir of Bells': 'Champagne',
  'Canticle for an Empty Roof': 'Champagne',
  'The Choir below the Dam': 'Champagne',
  'Jade Cathedral': 'Champagne',

  // The sky, from the ground and from a window
  'Escape Key Observatory': 'Crimson',
  'The Threadbare Sky': 'Crimson',
  'Runway beneath the Tide': 'Crimson',

  // Film, print and paper
  'Neon Negative': 'Graphite',
  'Silver Nitrate': 'Graphite',
  'Double Exposure': 'Graphite',
  'The White Cut': 'Graphite',
  'Liquid Negative': 'Graphite',
  'Bad Registration': 'Crimson',
  'Halftone Holiday': 'Crimson',
  'Postcard, Second Printing': 'Crimson',
  'Somebody Left the Lights On': 'Crimson',
  'Wireframe Island': 'Crimson',
  'Four Stacks': 'Crimson',
  'The Lacquer Garden': 'Graphite',
  'Three Lanterns': 'Graphite',
  'A Lantern in the Rain': 'Graphite',
  'The Carp That Swallowed Summer': 'Graphite',
  'Rain in Stillness': 'Graphite',

  // Water with a lifeguard
  'Swimming Lessons for Stones': 'Crimson',
  'The Sky Is in the Pool': 'Crimson',

  // Sun and stone
  'The Sand Clock': 'Champagne',

  // Screens, and rooms without daylight
  'C Drive': 'Graphite',
  'Mode 13h': 'Graphite',
  'Acid Test No. 5': 'Crimson',
  'Cubensis Cathedral': 'Crimson',

  // Palms, reefs and pools in the sun
  'Macaw Crossing': 'Tropical',
  'Scarlet Flyway': 'Tropical',
  'Macaws Hold Court': 'Tropical',
  'Scarlet in Profile': 'Tropical',
  'Bonus Lagoon': 'Tropical',
  'Parrot Patrol': 'Tropical',
  'Dial-Up Paradise': 'Tropical',
  'Trouble in Paradise': 'Tropical',
  'Wish You Were Here': 'Tropical',
  'Florida Electric': 'Tropical',
  'Iguazú Falls': 'Tropical',
  'The Birds Answer First': 'Tropical',
  'The Manta Garden': 'Tropical',
  'The Gilded Shoal': 'Tropical',
  'Symbiotic Sea': 'Tropical',
  'Coral Interval': 'Tropical',
  'A School of Lanterns': 'Tropical',
  'The Offshore Hours': 'Tropical',
  'The Oldest Jellyfish': 'Tropical',
  'Fish in the Monitor': 'Tropical',
  'Executive Aquarium': 'Tropical',
  'Shallow End, 3:17 AM': 'Tropical',
  'No Lifeguard on Duty': 'Tropical',

  // Other worlds, whatever they are filed under
  'The Great Red Spot': 'Space',
  'Valles Marineris': 'Space',
  'Valles Marineris · First Rain': 'Space',
  'The Low Ceiling of Morning': 'Space',

  // Deep winter
  'Ice Cathedral': 'Ice',
  'The River Stops': 'Ice',
  'Three Winters': 'Ice',
  'Exit Through Europa': 'Ice',
  'The Bell of Rime': 'Ice',
  'Thundersnow': 'Ice',
  'Ruby Narrows': 'Ice',
  'Altar of Ice': 'Ice',
  'Night Watch': 'Ice',
  'The Pale Choir': 'Ice',
  'The Frost Seal': 'Ice',
  'The Hailstone Stair': 'Ice',
  'Snow Above Stillwater': 'Ice',
  'Everest · The White Stair': 'Ice',
  'The Melt Line': 'Ice',
  'Ice in the Blue Hour': 'Ice',
  'A Signal in the Sleet': 'Ice',
  'The Thaw Hasn’t Decided': 'Ice',
  'What the Ice Was Keeping': 'Ice',
  'The Crossing on Nysa': 'Ice',
  'Red at a Distance': 'Ice',

  // Molten rock and hot ground
  'Kiln Run': 'Lava',
  'Furnace of Stars': 'Lava',
  'Keeper of the Coals': 'Lava',

  // Temples and pyramids
  'Giza · Nile Above the Stars': 'Ruins',
  'The Sunken Sun': 'Ruins',
  'Solar Disc': 'Ruins',
  'Dune Builder': 'Ruins',
  'Compass and Straightedge': 'Ruins',
  'Sunken Keep': 'Ruins',
  'Tithe of Gold': 'Ruins',
  'Temple of the Glowing Orb': 'Ruins',

  // Below street level
  'No Clocks Downstairs': 'Neon',

  // Filed under a place they do not look like
  'Silver Before Breakfast': 'Graphite',
  'Mycelium Engine': 'Crimson',
  'The Wrong Floor': 'Crimson',
  'Ninety-Nine Open Windows': 'Crimson',
  'Tunnel Vision': 'Graphite',
  'A Measure of Rain': 'Champagne',

  // Water that passes for something else
  'Zebra, Very Close': 'Graphite',
  'The River Practices Its Loops': 'Champagne',
  'The House Lights Go Down': 'Crimson',
  'The Pool Opens One Eye': 'Space',
  'Please Do Not Pull the Thread': 'Ruins',
  'Cream, No Sugar': 'Champagne',
  'Nine Minutes of Sun': 'Ruins',
  'Make a Wish': 'Ice',

  // Grand Marais · the cliff
  'Munising Falls · Winter': 'Ice',

  // Lost Property
  'Open All Winter': 'Ice',
  'Boat Hire Closes at Six': 'Lava',
  'None of Them Look Up': 'Tropical',
  'Do Not Shake the Lighthouse': 'Ice',
  'The Other Side of the Lilies': 'Tropical',
  'Down in Front': 'Crimson',
  'Nobody Told the Poppies': 'Ice',
  'The Ceiling Needs Watering': 'Neon',
  'On the Rocks': 'Lava',
  'The Tree Was Left On': 'Champagne',
  'The Five-Second Rule': 'Crimson',
  'Someone Is Keeping Count': 'Champagne',

  // Two Thousand Rings
  'Small Under Tall Trees': 'Ruins',
  'Sunlight, Cut to Length': 'Champagne',
  'Lights That Last Three Weeks': 'Graphite',
  'Snow Has a Long Way Down': 'Ice',

  // Walk Softly
  'First Down to the Water': 'Champagne',
  'Every Drop Takes the Long Way': 'Ruins',
  'Not One of Them Slouches': 'Tropical',
  'The Palms Bow First': 'Graphite',
  'Somebody Upholstered the Rocks': 'Graphite',
  'Still Deciding About You': 'Ice',

  // A Week in December
  'The Lights Stay On Tonight': 'Champagne',
  'The Train Is on Time': 'Crimson',
  'Candles for the Ice': 'Ice',
  'Nobody Lives Out Here': 'Ice',

  // Count Until It Lands
  'Nobody Planted the Poppies': 'Tropical',
  'It Brings Its Own Light': 'Ice',
  'Three Streams Before Dark': 'Lava',
  'Straight Down the Green Wall': 'Tropical',
  'The Sun Stays on the Rim': 'Crimson',
  'The Cliff Is Still Warm': 'Ruins',
  'The Swifts Sleep Behind It': 'Champagne',

  // Picked by the reviewer of each scene
  'Lantern Hollow': 'Graphite',
  'Hailstone': 'Graphite',
  'Skógafoss': 'Graphite',
  'Single Thread': 'Graphite',
  'Infinite Fold': 'Space',
  'Saddle of Stars': 'Space',
  'Cherry Rush': 'Crimson',
  'Lissajous Falls': 'Lava',
  'Hotline 2400': 'Lava',
  'π = 4': 'Champagne',
  'Glass Harmonica': 'Champagne',
  'Paper Canyon': 'Ruins',
  'River Glass': 'Ruins',
  'Near and Far': 'Ruins',
  'Negative Time': 'Neon',
  'Terminal Velocity': 'Neon',
  'Missing Macaws': 'Tropical',
  'A Quorum of Frogs': 'Tropical',

  // The Wrong Side of the Railing
  'Here It Comes': 'Ruins',
  'Nothing Is Holding It Up': 'Space',
  'Worth Its Weight': 'Champagne',
  'Hot Tap, Cold Tap': 'Graphite',
  'Full of Holes': 'Neon',
  'The Stone Says No': 'Graphite',
  'A Penny for the River': 'Champagne',
  'Still Polishing': 'Tropical',
  'Soft Landing': 'Crimson',
  'Do Not Look Up': 'Lava',
  'Step Back, Please': 'Ice',

  // Synesthesia
  'The Beacon Holds Its Breath': 'Space',
  'A Sliver of Cyan': 'Ice',
  'Bellows Below the Falls': 'Lava',
  'Through the Spokes': 'Champagne',
  'The Red Comes Back': 'Crimson',
  // Follow the Water
  'Check In at the Weir': 'Tropical',
  'Room With an Aqueduct': 'Champagne',
  'The Canal Goes Indoors': 'Ice',
  'Fluorescent Headwaters': 'Ruins',
  'Night Gate Seven': 'Space',
  'First Shift at the Baths': 'Crimson',
}
