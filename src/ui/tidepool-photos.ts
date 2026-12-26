// Photo files stay separate on the web. The offline build inlines them.
// Attribution and source details are also in THIRD-PARTY-NOTICES.txt.
import habitats1 from './tidepool/sea-stars-at-the-waterline.webp'
import habitats2 from './tidepool/cabrillo-at-sunset.webp'
import habitats3 from './tidepool/low-tide-in-bandon.webp'
import habitats4 from './tidepool/second-beach-la-push.webp'
import habitats5 from './tidepool/camouflaged-tidepool-fish.webp'
import habitats6 from './tidepool/ruby-beach.webp'
import habitats7 from './tidepool/yachats-tide-pool.webp'
import habitats8 from './tidepool/san-simeon-point.webp'
import habitats9 from './tidepool/santa-cruz-tide-pool.webp'
import habitats10 from './tidepool/crying-lady-rock.webp'
import habitats11 from './tidepool/snowy-egret-at-rancho-palos-verdes.webp'
import habitats12 from './tidepool/northern-california-anemone.webp'
import habitats13 from './tidepool/waves-over-the-shelf.webp'
import habitats14 from './tidepool/kalaloch-shallows.webp'
import habitats15 from './tidepool/asilomar-state-beach.webp'
import habitats16 from './tidepool/yaquina-head-basalt.webp'
import habitats17 from './tidepool/sea-stars-on-second-beach.webp'
import habitats18 from './tidepool/mackerricher-state-park.webp'
import habitats19 from './tidepool/urchin-under-a-ledge.webp'
import habitats20 from './tidepool/santa-cruz-rock-wall.webp'
import habitats21 from './tidepool/twilight-on-wet-sand.webp'
import macro1 from './tidepool/opalescent-nudibranch.webp'
import macro2 from './tidepool/hermit-crab.webp'
import macro3 from './tidepool/lined-chiton.webp'
import macro4 from './tidepool/green-sea-anemone.webp'
import macro5 from './tidepool/california-two-spot-octopus.webp'
import macro6 from './tidepool/woolly-sculpin.webp'
import macro7 from './tidepool/ochre-sea-stars.webp'
import macro8 from './tidepool/gooseneck-barnacles.webp'
import macro9 from './tidepool/spanish-shawl.webp'
import macro10 from './tidepool/purple-sea-urchins.webp'
import macro11 from './tidepool/purple-shore-crab.webp'
import macro12 from './tidepool/bat-star.webp'
import macro13 from './tidepool/stout-coastal-shrimp.webp'
import macro14 from './tidepool/starburst-anemone.webp'
import macro15 from './tidepool/tidepool-sculpin.webp'
import macro16 from './tidepool/owl-limpet.webp'
import macro17 from './tidepool/blueband-hermit-crab.webp'
import macro18 from './tidepool/black-turban-snail.webp'
import macro19 from './tidepool/gooseneck-barnacle.webp'
import macro20 from './tidepool/bat-star-and-urchins.webp'
import macro21 from './tidepool/purple-ochre-sea-star.webp'
import macro22 from './tidepool/giant-nudibranch.webp'
import presets1 from './tidepool/pink-water-lily.webp'
import presets2 from './tidepool/sao-paulo-water-garden.webp'
import presets3 from './tidepool/sheltered-lily-pads.webp'
import presets4 from './tidepool/marsh-frog.webp'
import presets5 from './tidepool/frog-among-duckweed.webp'
import presets6 from './tidepool/schoolmaster-snappers.webp'
import presets7 from './tidepool/manta-point-komodo.webp'
import presets8 from './tidepool/moon-jellies.webp'

interface FieldPhoto {
  image: string
  title: string
  focus: string
  habitat?: string
  note: string
  author: string
  source: string
  license: string
  licenseUrl: string
}

export const albums: Record<'Tide pools' | 'Macro' | 'Pond & sea', readonly FieldPhoto[]> = {
  'Tide pools': [
    {
      image: habitats1, title: "Sea stars at the waterline", focus: "42% 24%",
      note: "Orange and purple sea stars follow the curve of a ledge and cast faint reflections on the pool.",
      author: "Jason Hollinger",
      source: "https://commons.wikimedia.org/wiki/File:Starfish_All_in_a_Row_(909118076).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    },
    {
      image: habitats2, title: "Cabrillo at sunset", focus: "50% 46%",
      note: "The pool on the near ledge catches the same pink light as the open water beyond it.",
      author: "National Park Service",
      source: "https://commons.wikimedia.org/wiki/File:Cabrillo_National_Monument_(12cbbe29-4032-4398-b54d-1e70a6ddfd5e).jpg",
      license: "Public domain",
      licenseUrl: "https://commons.wikimedia.org/wiki/File:Cabrillo_National_Monument_(12cbbe29-4032-4398-b54d-1e70a6ddfd5e).jpg",
    },
    {
      image: habitats3, title: "Low tide in Bandon", focus: "46% 38%",
      note: "Long kelp blades hang beside sea stars and tightly closed green anemones.",
      author: "Joe Mabel (I, Jmabel)",
      source: "https://commons.wikimedia.org/wiki/File:Starfish_etc._-_low_tide_in_Bandon_Oregon.jpg",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    {
      image: habitats4, title: "Second Beach, La Push", focus: "42% 54%",
      note: "A shallow pool in the sand mirrors the trees on the sea stack beyond the breakers.",
      author: "ThomasLendt",
      source: "https://commons.wikimedia.org/wiki/File:K%C3%BCste_beim_Second_Beach_von_La_Push.jpg",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    },
    {
      image: habitats5, title: "Camouflaged tidepool fish", focus: "44% 58%",
      note: "A row of dark spots gives away the fish tucked between pale branches of algae.",
      author: "incidencematrix",
      source: "https://commons.wikimedia.org/wiki/File:Tidepool_Fish_(22243790924).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    },
    {
      image: habitats6, title: "Ruby Beach", focus: "54% 55%",
      note: "A still pool reflects the pale sky between two dark rocks.",
      author: "R. McKenna / Olympic National Park, NPS",
      source: "https://commons.wikimedia.org/wiki/File:Tidepool_scenic_sunset_ruby_beach_coast_r_mckenna_march_04_2015_(17313558615).jpg",
      license: "Public domain",
      licenseUrl: "https://commons.wikimedia.org/wiki/File:Tidepool_scenic_sunset_ruby_beach_coast_r_mckenna_march_04_2015_(17313558615).jpg",
    },
    {
      image: habitats7, title: "Yachats tide pool", focus: "60% 80%",
      note: "A green anemone spreads its tentacles beside finely branched pink algae.",
      author: "Little Mountain 5",
      source: "https://commons.wikimedia.org/wiki/File:Tide_Pool_near_Yachats,_Oregon.JPG",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    },
    {
      image: habitats8, title: "San Simeon Point", focus: "56% 70%",
      note: "A patch of white foam breaks up beside green anemones and a purple sea star.",
      author: "Robert Schwemmer / NOAA ONMS, NOAA Photo Library",
      source: "https://commons.wikimedia.org/wiki/File:Tidal_pool_at_San_Simeon_Point_with_purple_starfish_and_green_sea_anemones_(19590418240).jpg",
      license: "Public domain",
      licenseUrl: "https://commons.wikimedia.org/wiki/File:Tidal_pool_at_San_Simeon_Point_with_purple_starfish_and_green_sea_anemones_(19590418240).jpg",
    },
    {
      image: habitats9, title: "Santa Cruz tide pool", focus: "45% 52%",
      note: "Turquoise anemones spread open above dark mussel shells.",
      author: "Brocken Inaglory",
      source: "https://commons.wikimedia.org/wiki/File:Sea_anemone_and_starfished_in_tide_pool.jpg",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    },
    {
      image: habitats10, title: "Crying Lady Rock", focus: "60% 53%",
      note: "A thin line of surf separates two stacks from their reflections on the wet beach.",
      author: "Ron Clausen",
      source: "https://commons.wikimedia.org/wiki/File:Cakesosta_and_Crying_Lady_Rock_at_Second_Beach,_Olympic_National_Park.jpg",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    },
    {
      image: habitats11, title: "Snowy egret at Rancho Palos Verdes", focus: "56% 51%",
      note: "The egret leans over the water with its yellow toes spread across the rock.",
      author: "Richard Cabrera",
      source: "https://commons.wikimedia.org/wiki/File:Snowy_Egret_Looking_into_the_Tidepool.jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    },
    {
      image: habitats12, title: "Northern California anemone", focus: "50% 48%",
      note: "Pale tentacles curl above a sandy pool floor dotted with dark shells.",
      author: "Brocken Inaglory",
      source: "https://commons.wikimedia.org/wiki/File:Sea_anemone_in_tidepools.jpg",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    },
    {
      image: habitats13, title: "Waves over the shelf", focus: "50% 56%",
      note: "White water spills between the rocks while patches of still water reflect the gold sky.",
      author: "Jason Jacobs",
      source: "https://commons.wikimedia.org/wiki/File:On_Stranger_Tides_(36868400530).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    },
    {
      image: habitats14, title: "Kalaloch shallows", focus: "48% 19%",
      note: "Pale tentacles form rings beneath the sweeping arms of an orange sea star.",
      author: "JOHN LLOYD",
      source: "https://commons.wikimedia.org/wiki/File:Tide_Pool_(2622155259).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    },
    {
      image: habitats15, title: "Asilomar State Beach", focus: "62% 54%",
      note: "The setting sun picks out narrow channels of water between black rock ledges.",
      author: "Lianguanlun",
      source: "https://commons.wikimedia.org/wiki/File:Sunset_tidepools_Asilomar_State_Beach_Monterey_County.jpg",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0",
    },
    {
      image: habitats16, title: "Yaquina Head basalt", focus: "56% 49%",
      note: "A single orange sea star stands out against a dark ridge of mussels.",
      author: "James St. John",
      source: "https://commons.wikimedia.org/wiki/File:Pisaster_ochraceus_(ochre_starfish)_(Yaquina_Head,_Oregon,_USA).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    },
    {
      image: habitats17, title: "Sea stars on Second Beach", focus: "50% 93%",
      note: "Orange and purple sea stars cling to rocks alongside a sheltered pool.",
      author: "B. Baccus / Olympic National Park, NPS",
      source: "https://commons.wikimedia.org/wiki/File:Scenic_seastars_seastack_ocean_tidepool_second_beach_BBaccus_(17313738335).jpg",
      license: "Public domain",
      licenseUrl: "https://commons.wikimedia.org/wiki/File:Scenic_seastars_seastack_ocean_tidepool_second_beach_BBaccus_(17313738335).jpg",
    },
    {
      image: habitats18, title: "MacKerricher State Park", focus: "50% 51%",
      note: "From the shore, the low rock shelf looks like a chain of islands separated by strips of blue water.",
      author: "Sharon Mollerus",
      source: "https://commons.wikimedia.org/wiki/File:18_-mendocino_-pacificcoast_-tidepools.jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    },
    {
      image: habitats19, title: "Urchin under a ledge", focus: "41% 56%",
      note: "Sunlight catches the purple spines of an urchin tucked under a low rock ledge.",
      author: "National Park Service",
      source: "https://commons.wikimedia.org/wiki/File:Urchins_are_hard_to_find_in_the_tidepools._(025cf62d-a9f4-4dfa-84ed-7f12f1b60587).jpeg",
      license: "Public domain",
      licenseUrl: "https://commons.wikimedia.org/wiki/File:Urchins_are_hard_to_find_in_the_tidepools._(025cf62d-a9f4-4dfa-84ed-7f12f1b60587).jpeg",
    },
    {
      image: habitats20, title: "Santa Cruz rock wall", focus: "50% 44%",
      note: "Strands of seaweed hang across a shaded wall of anemones and sea stars.",
      author: "Brocken Inaglory",
      source: "https://commons.wikimedia.org/wiki/File:Tidepools_in_Santa_Cruz_California.jpg",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    },
    {
      image: habitats21, title: "Twilight on wet sand", focus: "45% 57%",
      note: "A long exposure softens the water around the rocks and leaves a band of peach light across the sand.",
      author: "PattayaPatrol",
      source: "https://commons.wikimedia.org/wiki/File:DFC_3893_Gentle_waves_wash_over_rocky_tidepools_as_pastel_light_from_the_setting_sun_paints_the_calm_sea_and_shoreline.jpg",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    },
  ],
  'Macro': [
    {
      image: macro1, title: "Opalescent nudibranch", focus: "51% 40%",
      note: "Two electric blue stripes run between clusters of orange-tipped cerata.",
      author: "Cricket Raspet",
      source: "https://commons.wikimedia.org/wiki/File:Hermissenda_opalescens_284749894.jpg",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
    {
      image: macro2, title: "Hermit crab", focus: "47% 59%",
      note: "Long orange antennae stretch out from under the lip of a turban shell.",
      author: "Jerry Kirkhart",
      source: "https://commons.wikimedia.org/wiki/File:Hermit_Crab_(Pagurus_samuelis)_(3108615732).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    },
    {
      image: macro3, title: "Lined chiton", focus: "51% 51%",
      note: "Fine, wavy lines repeat across eight overlapping shell plates.",
      author: "Allison Gong",
      source: "https://www.inaturalist.org/photos/281922131",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
    {
      image: macro4, title: "Green sea anemone", focus: "50% 50%",
      note: "Blue-green tentacles curl in toward a bright green central disc.",
      author: "Jerry Kirkhart",
      source: "https://commons.wikimedia.org/wiki/File:Anthopleura_sola_-_(Giant_Green_Anemone)_(6497660529).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    },
    {
      image: macro5, title: "California two-spot octopus", focus: "53% 47%",
      note: "A narrow pupil sits above mottled skin and a flash of blue.",
      author: "Gavin Skeen",
      source: "https://www.inaturalist.org/photos/747199745",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
    {
      image: macro6, title: "Woolly sculpin", focus: "60% 49%",
      note: "The spines of the dorsal fin stand out against the pale rocks.",
      author: "Lisa Biasillo",
      source: "https://commons.wikimedia.org/wiki/File:Clinocottus_analis_-_Lisa_Biasillo_-_489059975.jpeg",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
    {
      image: macro7, title: "Ochre sea stars", focus: "47% 45%",
      note: "Orange and purple arms overlap beneath a mesh of pale spines.",
      author: "Lee Cain",
      source: "https://www.inaturalist.org/photos/6172915",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
    {
      image: macro8, title: "Gooseneck barnacles", focus: "50% 49%",
      note: "Pale plates meet at a red seam above a finely textured stalk.",
      author: "Amelia Tauber",
      source: "https://www.inaturalist.org/photos/119080551",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
    {
      image: macro9, title: "Spanish shawl", focus: "57% 48%",
      note: "Golden tips fringe a deep violet body.",
      author: "Ed Bierman",
      source: "https://commons.wikimedia.org/wiki/File:Flabellina_iodinea_6.jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    },
    {
      image: macro10, title: "Purple sea urchins", focus: "49% 50%",
      note: "Purple spines fill round hollows in the rock.",
      author: "Sage Sharp",
      source: "https://www.inaturalist.org/photos/222611342",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
    {
      image: macro11, title: "Purple shore crab", focus: "49% 46%",
      note: "Red-brown claws fold beneath the smooth shell on a bed of green algae.",
      author: "LJ Moore-McClelland",
      source: "https://www.inaturalist.org/photos/59314291",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
    {
      image: macro12, title: "Bat star", focus: "49% 53%",
      note: "Rows of tiny bumps spread down five broad, webbed arms.",
      author: "Jerry Kirkhart",
      source: "https://commons.wikimedia.org/wiki/File:Asterina_miniata_(2132219927).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    },
    {
      image: macro13, title: "Stout coastal shrimp", focus: "46% 55%",
      note: "Dark bands cross a pale abdomen, and thin antennae reach past the kelp.",
      author: "Simone Littledale",
      source: "https://www.inaturalist.org/photos/463488609",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
    {
      image: macro14, title: "Starburst anemone", focus: "50% 50%",
      note: "Dark spokes radiate out to a ring of pale, purple-tipped tentacles.",
      author: "Jerry Kirkhart",
      source: "https://commons.wikimedia.org/wiki/File:Anthopleura_sola_in_Low_light_(6501613835).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    },
    {
      image: macro15, title: "Tidepool sculpin", focus: "58% 49%",
      note: "A mottled green head and a fan-shaped fin blend into the blades below.",
      author: "Jerry Kirkhart (jkirkhart35)",
      source: "https://commons.wikimedia.org/wiki/File:Oligocottusmaculosus.jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    },
    {
      image: macro16, title: "Owl limpet", focus: "48% 51%",
      note: "A worn, pale peak rises above the darker rim of the shell.",
      author: "Jerry Kirkhart",
      source: "https://commons.wikimedia.org/wiki/File:Lottia_gigantea_2.jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    },
    {
      image: macro17, title: "Blueband hermit crab", focus: "51% 39%",
      note: "Blue bands mark the legs just below two raised eyes.",
      author: "Mark Fischer",
      source: "https://www.inaturalist.org/photos/644280311",
      license: "CC0 1.0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    },
    {
      image: macro18, title: "Black turban snail", focus: "53% 49%",
      note: "The worn tip of the spiral exposes a patch of pale shell.",
      author: "Sharon Mollerus",
      source: "https://commons.wikimedia.org/wiki/File:18_-pacificocean_-tidepool.jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    },
    {
      image: macro19, title: "Gooseneck barnacle", focus: "49% 50%",
      note: "A pair of pointed plates projects from a crack in the rock.",
      author: "Björn S...",
      source: "https://commons.wikimedia.org/wiki/File:Gooseneck_Barnacle_-_Pollicipes_polymerus_(28256339157).jpg",
      license: "CC BY-SA 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
    },
    {
      image: macro20, title: "Bat star and urchins", focus: "54% 52%",
      note: "A purple and gold bat star stretches between dark clusters of spines.",
      author: "Ed Bierman",
      source: "https://commons.wikimedia.org/wiki/File:Bat_Star_%26_Urchins_(9398872328).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    },
    {
      image: macro21, title: "Purple ochre sea star", focus: "50% 48%",
      note: "Folded arms form a deep crease in this purple sea star.",
      author: "Giselle Blythe",
      source: "https://www.inaturalist.org/photos/82685040",
      license: "CC0 1.0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    },
    {
      image: macro22, title: "Giant nudibranch", focus: "51% 48%",
      note: "White tips catch the light along the edges of a translucent body.",
      author: "Cricket Raspet",
      source: "https://commons.wikimedia.org/wiki/File:Dendronotus_iris_164048018.jpg",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
  ],
  'Pond & sea': [
    {
      image: presets1, title: "Pink water lily", focus: "50% 60%",
      habitat: "Sunlit shallows",
      note: "A close view of the ridges where the pink petals fold toward the center.",
      author: "Ventrovert",
      source: "https://commons.wikimedia.org/wiki/File:Pink_water_lily_%28Nymphaea_genus%29.jpg",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
    {
      image: presets2, title: "São Paulo water garden", focus: "50% 46%",
      habitat: "Water garden",
      note: "A single pink bloom rises over a broad, dark pad in the botanical garden.",
      author: "Wilfredo Rodríguez (Wilfredor)",
      source: "https://commons.wikimedia.org/wiki/File:Waterlily_in_Botanical_Garden_of_S%C3%A3o_Paulo.jpg",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
    {
      image: presets3, title: "Sheltered lily pads", focus: "50% 51%",
      habitat: "Shaded inlet",
      note: "A young leaf curls over the flower while the older pads lie flat against the water.",
      author: "Milelemadia",
      source: "https://commons.wikimedia.org/wiki/File:Nymphaea_%28Nymphaeaceae%29_Water_Lilies.jpg",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
    {
      image: presets4, title: "Marsh frog", focus: "50% 40%",
      habitat: "Frog pond",
      note: "Tiny green duckweed leaves cling to the frog’s back and folded hind legs.",
      author: "Alexis Jazz",
      source: "https://commons.wikimedia.org/wiki/File:Marsh_frog_%28Pelophylax_ridibundus%29_covered_with_duckweed_in_the_Netherlands%2C_side.jpg",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
    {
      image: presets5, title: "Frog among duckweed", focus: "50% 48%",
      habitat: "Duckweed rafts",
      note: "The eyes and snout break the surface between floating green leaves.",
      author: "Aleksei Belta",
      source: "https://commons.wikimedia.org/wiki/File:Green_Frog_In_The_Pond_%28242017781%29.jpeg",
      license: "CC BY 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
    },
    {
      image: presets6, title: "Schoolmaster snappers", focus: "50% 48%",
      habitat: "Ribbon reef",
      note: "Yellow fins overlap above the rock at Davy Crocker Reef in the Florida Keys.",
      author: "Jstuby",
      source: "https://commons.wikimedia.org/wiki/File:Schoolmaster_Snappers_Davy_Crocker_Reef_20230715.jpg",
      license: "CC0 1.0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    },
    {
      image: presets7, title: "Manta Point, Komodo", focus: "50% 62%",
      habitat: "Manta pass",
      note: "A manta tilts into the current. A narrow band of light picks out the underside of each wing.",
      author: "Siharaditia",
      source: "https://commons.wikimedia.org/wiki/File:A_Flying_Manta_ray.jpg",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
    {
      image: presets8, title: "Moon jellies", focus: "50% 46%",
      habitat: "Moon nursery",
      note: "Four pale loops stand out through the transparent bell of the nearest jelly.",
      author: "Cliff from Arlington, Virginia, USA",
      source: "https://commons.wikimedia.org/wiki/File:Moon_Jellies_%28Aurelia_aurita%29_%287153396279%29.jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    },
  ],
}
