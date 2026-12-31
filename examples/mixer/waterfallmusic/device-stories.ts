/** The Waterfall Co. mail-order catalog: one small story per device.
 *
 * The device picker prints the story under the picture. The help says what
 * to press. The story says what it is like to own one. It is for reading only,
 * so the search does not look in here.
 *
 * Every story is keyed by the catalog key and stands in the order of the
 * picker: kind first, then folder. To add one, look up the key in
 * track-devices.ts and keep to the house rules.
 * - It is true. Somebody who reads only the story knows what the device does
 *   or sounds like, and what to use it for. The aunts may be invented.
 * - 30 to 60 words. The test allows 25 to 65.
 * - Somebody was there, somewhere in particular, and a small thing went wrong
 *   with great dignity. Deadpan, kind, and no exclamation marks.
 * - No two open alike. The staff of CREDITS.md visit one story in ten at most. */
export const deviceStories: Readonly<Record<string, string>> = {
  // ── MIDI · Pattern makers ───────────────────────────────────────────────
  px: 'My predecessor at the harbour office recorded every arrival by hand, one square per boat, with a second row underneath for remarks. I have kept the method. You write the notes step by step and draw the automation beside them. Nothing arrives by itself. Some of us find this restful.',
  'generator:catchwater':
    'Nothing on the first cast. On the second, a small tune in D, which we put back. Each of the four lures is a pitch with a weight on it, and the rhythm is baited the same way. By evening we had one worth keeping. Lower Memory a little at a time and strangers will join the shoal.',
  'generator:oxbow':
    'The river at Nether Loop forgets where it is going, comes back, and tries the same bend an octave higher. I timed it for a week. This writes a melody on a short tape, and on each pass a note may be repeated, lifted or drawn anew. Catch the loop before it wanders.',
  'generator:foamreader':
    '“Read the foam,” said the lockkeeper, and left for lunch. I drew one straight line across the noise and got a rhythm, crowded where the foam was bright and sparse where it was not. Magnify finds smaller rhythms inside. That was in March. I have since been given the keys to the lock.',
  'generator:sunbreak':
    'At the Sunbreak you may keep your room, but housekeeping redecorates everything around it. Pin the steps you love with the numbered lights, then reroll the rest. By the fourth morning I had the same three notes, entirely new neighbours, and a melody I would have been too shy to write.',
  'generator:splitcurrent':
    'Two bands were booked into one basement, and the manager gave each of them half the pads. Put a note or a trigger on every one, then slide the start until the phrases interlock. Catch holds a setup in reserve and Swap brings it on. Nobody dancing asked which band they were hearing.',
  'generator:forklight':
    'The fairground at Long Strand owns four wheels and no electrician. Each turns at its own rhythm and plays its own note. Drag one up or down to tune it by hand, or let Note Jam choose. From the far end of the beach, at dusk, it was all one melody, and we followed it to the car park.',
  'generator:floodgate':
    'Night shift to day shift: all lamps lit except nine, which I put out because it sounded better. Two banks are set, and the brass switch chooses between them. Leave it alone and it changes by itself, on the schedule pinned beside the kettle. The valley was dancing when I left. Please do not correct it.',
  'generator:springheads':
    'Four soda fountains stood behind the counter at Pell’s, and on hot days they poured in time. Each gives one drum its own pulse. Shift makes it late, More adds halfway hits, Less takes some back. Store the four together when they agree. They do not agree often, which is the rhythm.',
  'generator:onedrop':
    'I run a shop that sells one drop at a time. The tall ones are loud. The faint ones may not turn up at all, and we tell customers so. Tap a drop, set its strength and its chance, and let Hold carry a note across the gaps. Twelve years, and no two receipts alike.',
  'generator:patchcreek':
    'Eight lines met at Patch Creek, and every one of them could throw a signal at another. Rows marked T send triggers. Rows marked V shape the notes. Connect a few, step back onto the platform, and wait. The 4:10 set off the 4:12, and the 4:12 set off most of the county.',
  'generator:lockstep':
    'Guests at the Lodge are woken by number. Room one gets three knocks. Room two is held, gently, for five. Room six is left to rest. Each stage of the bass line has its own note, its own count and its own manners. I stayed a week and have been punctual ever since.',
  'generator:pebblegrid':
    'Sixteen rows, one for each drum, and squares you fill in with a fingertip. I have seen a retired judge go quiet over it. Give a row its own rate when it wants to hurry, and choose Roll to make one hit into several. We stock it in a single colour, which is all of them.',
  'generator:negspace':
    'The sign said No Vacancy, but it was the empty rooms that made the place. Paint the scale on the violet keys, shuffle the notes, then look at what has been left out. Sixteenths soften under the kick. Tap a hollow gate and its guest returns, a little surprised to have been missed.',
  'generator:braided':
    'Five barbers at the Bay shared one chord and disagreed about when to sing it. Choose the chord, then give every pitch a rhythm of its own. Some lanes run longer than others, so the harmony keeps arriving in a new order. I went in for a trim and left at closing time.',
  'generator:fishladder':
    'Salmon go up, the timetable comes down, and they meet every so often on the printed poster. Draw a melody in one lane and its gates in the other, each with a loop of its own length. They will part company at once. The poster says when they are expected back.',
  'generator:millrace':
    'Dear Mill, please find enclosed four chords. Kindly return them as a bass, a melody and the rest by Friday. We liked bars two and three and ask that you hold those. The others may vary. Could the ending be different each time, without telling us how? Yours, a satisfied but nervous customer.',
  'generator:rill':
    '“Which wave decides when?” asked the inspector. The first, we said. “And how high?” The second. “And these sixteen bands?” One tune. The inspector stood at the mouth of the rill for some time with the form in one hand, and when the tide turned and the melody came round again, wrote: adequate, lovely.',
  'generator:ricochet':
    'Sir Wilbur threw a stone on a Tuesday and it has not quite stopped. Every wall it meets is a note. The angle, the moment and the force of the blow become the pitch, the rhythm and the strength. Tilt the walls, choose a scale, stand well back. It plays like a melody with somewhere to be.',
  'generator:fourfalls':
    'Four walkers set out behind the falls reading from the same sheet of music, one sheet, four paces. By the second terrace they had become a canon. Write the phrase once, then move the playheads apart. All of them play the same instrument, and all of them claim to have been first down.',
  'generator:ebb':
    'Hold a chord. Above it hang the pendulums, as many as sixteen, and each strikes its note at a different point in the swing. They drift out of step, cross, and for a moment they line up. The clockmaker who sold them to us described that moment as worth the rent.',
  'generator:mistcell':
    'Fog came over the parade ground and the drummers lost sight of one another. Nobody stopped. When two layers collide here, one of them changes its stride and carries on, and quiet ghost notes fill the space between. It begins as a pattern. Some minutes later it is weather, and people are marching to it.',
  'generator:acidrain':
    'It has rained on the gasworks since Tuesday and the gutters have developed a bass line. Small, rubbery, in a hurry. A new seed brings new rain, and you may change the pulse, the pitches, the accents or the ties without disturbing the rest. The night watch has asked for it in writing.',
  'generator:tributary':
    'The Department of Small Streams would like it known that there are eight, that each is a drum, and that each has been given its own chance of flowing and its own view of the beat. Most nights they keep to the main level. When a fill is expected, residents are asked to move their chairs.',
  'generator:meander':
    'To cross the square at Little Ambling you may take any of three paths. One decides the pitch. One decides when you say nothing. One decides how loudly you say the rest. I walked all three at once, which the council does not advise, and had composed something by the fountain.',
  'generator:pitchpool':
    'End-of-term report, seven swimmers, one for each note of the scale. The more weight you give them, the more often they come up. Fourth rests too much. Sixth leaps an octave without asking. Seventh holds its breath for an unreasonable time. Between them they have made a melody. Recommended for the deep end.',
  'generator:roadbook':
    'Postcard from Foxglove Glen: lovely phrase here, one voice rather shy. Postcard from the lake: drove towards another and it changed, have locked it so that it stays. Every card remembers the notes and the voices of the place, so you can go back without turning the camper round. The map is still folded.',
  'generator:spinrack':
    '“It only turns when somebody knocks it,” they told me at the station kiosk. Each card on the rack is a pitch, so the melody moves on by one whenever a step lands, and waits politely when none does. Give the rows their hits, accents and rests. I missed two trains and left with a chorus.',
  'generator:luckycrate':
    'Lot 40, one crate, contents unknown, sold as heard. Pick a pad, say whether you would like a kick or something stranger, and draw. Keep the good ones under a lock while the others go back in the straw. I paid eleven for mine and have had four hundred drum kits out of it.',
  'generator:hexaflow':
    'Arrived safely with all six lanes, stop. Each goes its own way, but they share four patterns of gates, and the weights decide who gets which, stop. Riffs all morning, arpeggios after dark, stop. Tuner came up to correct it and has asked for a room, stop. Send socks.',
  'generator:rainradar':
    'Good evening. Kicks are expected along the bright edges tonight, with rolls wherever the foam is thick. Snares will arrive a little late in the valleys, owing to the flow. Four drums are reading the waterfall as I speak, line by line. Outlook for the weekend: louder where it shines.',
  'generator:junglegym':
    'The frame was bolted down in four places and everything else on it was children. That is how it works. Anchors keep the backbeat where it belongs, Density adds strokes between them, and a fill comes swinging in at the end of the phrase. Adults may use it after six.',
  'generator:notemotel':
    'You check in as a plain row of notes. The motel has four night managers: one moves your pitch, one trims your length, one underlines you, one politely asks you to be silent. Their shifts are of different lengths. By checkout you are much more interesting. Arrive with nothing and a steady pulse is provided.',
  'chain:orbitloom':
    'I was winding the observatory clock when the smallest planet crossed the top mark and a note came out. Each of them plays as it passes. Drag a ring to choose where it begins, and use Depth to lean them all towards the beat. Eleven planets later there was a chord, and supper was cold.',
  'chain:orbitrain':
    'I have only once seen rain form a queue. The drops went round in a ring, nicely spaced, and each played its note as it crossed a gold line. Three of them made a figure. Eight made a shimmer. You turn the wheel to set the distances, and a row of accents keeps repeating underneath. Nobody pushed.',
  'chain:springbox':
    'Notice inside the lid: contains up to eight springs, unsupervised. Whenever one is free it picks a key, a length and a strength, and lets go. Narrow the range and they hold a conversation. Pin a single pitch and it is somebody knocking. We ship them tied down. Cut the string outdoors.',
  'chain:contourbay':
    'The surveyor at Contour Bay had dropped the theodolite in the sea, and drew the headland from memory, in one line. We played it. Where the cliff rose, the melody rose. Draw your own, choose a scale for it to stand on, and let the ties hold where the beach is long.',
  'chain:pillarchord':
    'A viaduct is mostly a way of holding chords up. Each arch carries one, and a wide arch carries it for longer. You choose the root, the inversion and how soon it lets go. The 6:52 crosses ours every morning, minor, minor seventh, open fifth, and people put down their newspapers for it.',
  'chain:millwheel':
    'Oak has seven paddles, Pine has five, and neither has ever apologised. Each wheel spreads its hits evenly around the turn, and you may rotate one until it falls in the gaps of another. That is the whole secret of the grain trade, and also of most dancing.',
  'chain:jetsteps':
    'One key, repeated, at considerable altitude. The captain asked us to count the accents, and every fifth one was heavier, and we all felt better. Set how many hits fit the span and where they sit. Good for a hi-hat, a bass that will not let go, or a long runway.',

  // ── MIDI · Note tools ───────────────────────────────────────────────────
  'chain:pitch':
    'My uncle moved house by lifting it. Same rooms, same curtains, same argument in the kitchen, seven steps further up the hill. Everything you play goes along in just that way, up or down by semitones, and nothing is broken in the move. The view of the estuary is much improved.',
  'chain:range':
    'Two ropes across a pier. Notes between them may board. The rest are thanked for coming. Set a lowest key and a highest key, and the left hand can have one instrument while the right hand has another. In nineteen seasons we have never had to raise our voices.',
  'chain:velocity':
    'Miss Aldous taught piano with one hand on the lid. “Softer,” she would say, and lower it. “Firmer,” and up it went. This does the same for every note that passes, without changing when it comes or what it is. I still sit up straight when I use it.',
  'chain:length':
    'The telegram office charged by how long you leaned on the key, so our family speaks in short bursts to this day. Turn it down and the notes come out clipped and brisk. Turn it up and they run together, like a cousin with an unlimited budget. The tune itself is untouched.',
  'chain:timing':
    'I have been four minutes late for twenty years, and it is now considered a style. Nudge the notes a little behind the beat and they relax. Nudge them ahead and they lean, like people who have seen their bus. Small amounts are best. Nuknuk, who runs the office clocks, denies that this is possible.',
  'chain:stitchpool':
    'There was a hole between the second note and the third, and my grandmother does not tolerate a hole. She puts small stitches across it, none of them far from the last. Set the reach, the scale and the stitch length. What was a gap is now the best part of the jumper.',
  'chain:driftwood':
    'Nothing on this beach jumps. A note that wants to be another note floats there, turning slightly, and arrives in its own time. Choose when it departs and how it curves. If your instrument cannot bend, Keys walks it over in separate steps, which is how I go down to the water now.',
  'chain:baylight':
    'From the window of room 9 you can see the lighthouse do one thing, over and over, and never tire of it. Here each note gets a small curve of its own: a wobble in pitch, a swell of pressure, a slow slide. Choose Steps and the light comes down the stairs, one key at a time.',
  'chain:irisdrop':
    'Before the Baroness spoke there was always a small cough, and in the end we came for the cough. This puts little notes just ahead of the real one, above it, below it or the same, and can add a flam to a drum. The main note ends where it always did. Only the entrance has improved.',
  'chain:plumbline':
    'We hired somebody with a string and a weight to look at my playing. The notes that hung near a line were drawn towards it, some slightly, some all the way. You may straighten the starts, the ends or both. I asked for half. There is a limit to how upright I wish to sound.',
  'chain:rucksack':
    'Halfway up we tipped every rucksack onto the grass and repacked them by lot. My pitches are in your rhythm now, and your lengths are in mine. Deal again if you mind. Nothing was added and nothing was left on the mountain, except the order, which we had been carrying for no reason.',
  'chain:tidegate':
    'The old gate at Saltreach has three settings. Join, and each chord lasts until the next one touches it. Keep, and it is left as found. Short, for when the inspector comes. You can also lean all the releases earlier or later, or scatter them, so that the tide seems to have thought about it.',
  'chain:fingerpier':
    'One wave, six jetties, and because they are not the same length it takes the wave a moment to greet them all. That moment is a strum. Play a chord and it opens from the bass up. Two brass stops say how early the first voice is and how late the last. Single notes pass without a ripple.',
  'chain:sandclock':
    'Somebody had squeezed the hourglass. The sand ran quickly through the morning, thickened around lunch and then fell all at once. Drag a bead and the notes in that stretch speed up or slow down. With Fit on, it still finishes on the hour, which is how nobody at the office found out.',
  'chain:airbrush':
    'They repainted the pier without moving a single plank. Every note stays precisely where you put it. Only the strength changes, light here, heavy there, along a shape you draw with a few points. Rotate it and the accents come later. I have had mine in Wild Lilac since the spring.',
  'chain:skyladder':
    'I held three keys, and the chord went up a step, and then another, and came back, and went up again because I had asked for scale degrees, and then I let go, and with Latch on it did not mind, and when they called me down for the evening it was still climbing, with my hat.',
  'chain:conduit':
    'At the pumping station one lever was marked STEP NINE. Nobody remembered why, but at step nine it moved, and a whole row of dials jumped to where they should be. Take a snapshot of your controllers, choose its moment, and have it repeat if you like. We have since labelled the other levers.',
  'chain:reedgate':
    'The instrument at the far end of the marsh sounds when you take your finger away. It startled the mayor. Start a note on the release, give it a length of its own, or latch it so that it waits for the next. For tails, for replies, and for anyone who has thought of something on the stairs.',
  'chain:cliffshift':
    'Everybody on the path moves up two ledges. Those who would have gone over the edge are folded back by an octave and given tea. That is the complete safety plan. Shift by semitones or by steps of a scale, then set the lowest key and the width of what is allowed.',
  'chain:dicefall':
    'Notice at the gorge: any note crossing may be asked to roll. On a miss it goes on as it was. On a hit it is moved, up or down, by one of so many steps, inside the scale. Begin with a small chance. I set mine high, and a perfectly sensible bass line has moved abroad.',
  'chain:basinmap':
    'They gave me a map of twelve basins and a red pencil. Water arriving at one can be sent to any other, or nowhere. “That is a scale,” said the ranger. Play whatever you please and each note runs to where the map says. Only F sharp was upset, and F sharp has been rerouted.',
  'chain:hammerfelt':
    'The felt had worn through on one side, so the piano shouted at visitors and whispered to the family. Put it back here by hand. Shape how a soft touch sounds and how a hard one does, scatter the strength a little, or drop the strikes that are too timid to have meant it.',
  'chain:windsock':
    'Five ribbons on one pole, at the end of a runway nobody uses. When the wind turns they all turn, though each is tied to something different. Drag the knee of the curve and five controllers follow it. Give them velocity, pressure or pure chance to blow about in. There is talk of a flight.',
  'chain:ribbonbend':
    'For players whose fingers do more than go down. Press, slide and bend arrive note by note, and leave stretched, softened or measured from wherever you first touched. I had the elastic put into mine by a saddler in Overbrook, who tested it once and asked for a chair.',
  'chain:foamcurve':
    'The clerk asked for my signature and got a small wave with a loop at the end. Draw yours once. Every time a note strikes, that line is written out again and sent to a controller, so a filter can open the same way each time, or go round while you hold. The bank now accepts mine as weather.',
  'chain:stairwell':
    'The lift has been out since the hotel was built, and the guests have become musical. Hold a chord and it takes the stairs one note at a time, up, down, or outside in. Each extra flight begins a stride higher. By the fifth floor it is still in key, though nobody is talking.',
  'chain:cleave':
    'One long note, the knife, and a steady hand. I ask the customer how many pieces and whether some should be left out. Sixteen is usual. It makes a stutter out of a drone and a rhythm out of a lazy chord. Each piece is weighed. The gaps are free of charge.',
  'chain:canyonchoir':
    'Call one note into the canyon at Echo Rest and several people answer, each at an interval agreed beforehand. You decide the intervals, how strong each voice is, and whether it always turns up. Strum lets them answer in order. I asked the time and was given a minor ninth.',
  'chain:rockecho':
    'I told the mountain my name. It said it back seven times, each one fainter, each one a step lower, and skipped the fourth. These are notes repeating notes, so any instrument you own can be the mountain. The spacing is yours, and so is the fall. It still has my name, incidentally.',
  'chain:tideglass':
    'Eight threads are tied to the float in the harbour master’s tide glass, and I have traced seven. A note lands, the level rises, waits and sinks, and the threads pull a filter open, lift a volume, lean on a pan. Tap the curve to say how fast it fills. The eighth goes out under the door.',

  // ── MIDI · Monitors ─────────────────────────────────────────────────────
  'chain:lightlog':
    'Night porter’s book. 23:41, middle C, firm. 23:41, the same, released. 23:43, somebody leaned on the wheel. It writes down each note and controller that passes this point in the chain, and changes none of them. When the sound is wrong and everyone is innocent, read back a few lines.',

  // ── Instruments · Drums ─────────────────────────────────────────────────
  'chain:pulseforge':
    'The foundry at Coldwater had one hammer and six clerks dividing it. Every second blow, every fifth, every seventh was sent down its own wire to a kick, a snare, a clap or something that rings. Nobody ever wrote a rhythm there. They did arithmetic, and by nine the whole street was moving.',
  'chain:etchbox':
    'A smell of hot dust, two rings etched in aluminium, and a workbench that would not be parted from it. The kick goes round the outside and the hat round the inside, and where they meet something gives. One row of pitches drives the drum and the acid line together, so they take corners as a pair. Workbench included.',
  'chain:rushcut':
    'The sewing machine at the sailmaker’s ran away with itself and put fourteen stitches in one place before I found the pedal. It sounded marvellous. This fires short bursts of drums as fast as you dare, with ghosts and accents cut into the run. Carry lets each burst go on where the last broke off.',
  'chain:ionbath':
    'Lower the drum into the bath. Count to three. It comes out with bells on it, or bubbles, or a brief electrical opinion. There are 128 sounds in the tank. Draw one at random for every hit, pin the ones you love in gold, and record the effects as you stir.',
  'chain:cellarium':
    'We left a drum pattern in the cellar over the winter, and by March it had grown. Draw a seed, then let it out one generation at a time. Some cells become kicks, some become echoes, and one corner has gone quite still. Capture the generation you like before it has children.',
  'chain:strataforge':
    'Under the car park they found eight layers: slate, tin, somebody’s gong. Struck from above, the lot sounded as a single drum. Stack eight sounds on one key and give each its own start, pitch, length and place in the room. Other keys bring up other scenes. Parking has been suspended.',
  'chain:cracklebank':
    'This is a bank in the sense that people queue. It holds 128 deposits, each made of modelled drums, plucked strings and a burst of something electrical. Withdraw the pattern, the sounds or both. The teller did not look up. “Deep bore or static raft?” I said surprise me, and signed.',
  'chain:sluicebeat':
    'The wheel had nine good spokes and a bad one, and people came for the bad one. Wherever a spoke makes contact there is a kick or a hat. A second row gives the drum its notes, so it slides and ties like a bass. I was told to oil it weekly. I have not, and nobody has complained.',
  'chain:rivetroll':
    'I was the second riveter on the bridge at Marrow Sound. The first struck once, and I replied, very fast, nine times. One note here gives you a whole roll, beginning on the drum you choose and travelling to the next. For fills, for nerves, for the last bar before anything important.',
  'chain:stonejar':
    'Contents of the jar: slate, maple, glass, hide, clay, bronze. Shake it and you have percussion that was never near a drum shop. Set an anchor and that strike keeps its material, while Scatter lets the loose ones change. Draw a contour for how long they ring. Do not store near windows.',
  'chain:chalkline':
    'Someone had chalked a path on the playground, with numbers, and the whole school hopped it in perfect time. Hold a note and it hops across slices of sound, stopping on some of them to repeat. Draw the route in one stroke. Rain takes it away outdoors, but not in here.',
  'chain:talus':
    'A rockfall is three sounds, the geologist explained, standing rather close to one. There is the edge, there is the body, and there is whatever comes rattling after. Every note here strikes all three. Pin the layer you trust and vary the others. Use it where a drum would sound too much like a drum.',
  'chain:inkreef':
    'When two divers signal at once, the one on the anchor line is answered. The rule is painted on the boat. Here the deep sound always gets its space, and the reply waits underneath and fills whatever is left. Two percussive voices, no collisions, and very good manners at eleven fathoms.',
  'chain:crossferry':
    'Halfway over, the two boats pass, and both drummers pretend not to look. At the end of each crossing they meet, and that is where the fill goes. Choose a shell or a pad for either side, mark the amber steps, and store the route. Passengers rarely notice. They do arrive in time.',
  'chain:rainweir':
    'Minutes of the Weir Committee, item four. The kick shall go round one ring and the snare round the other. Carried. Either may be turned, so that its accents fall elsewhere. Carried. Split shall bring replies, in claps or in small bells. Discussed at length, as the bells were already playing. The committee rose in time.',
  'chain:mossgrid':
    'Gardening notes. Week one, nothing. Week two, a green square by the drain, ticking. Leaves seed eight small percussion voices, and the pattern spreads from there. Print keeps the first eight pulses so that you can prune the accents. Week five, the drain has a solo. It seems to prefer the north wall.',
  'constellation:slatequarry':
    'Bedrock is sold by the ton and delivered as a beat. Pick a pad, tap the steps, and something square and heavy falls where you pointed. The cams nudge other settings as they turn, and the silo swallows the last of the drums and gives them back crushed. Please lift with the knees.',
  'constellation:stackshack':
    'I ordered the snare, four layers high, with the filter on the side. They build every drum that way at the Shack, and one strike goes through the whole stack. Reverse a layer, delay another, pitch the bottom one down. If you only want to change the pickle, the matrix lets you.',
  'constellation:rainradarbox':
    'The small model, for people who liked the forecast but not the paperwork. Four drums scan a painted waterfall and strike wherever the bright water is. It brings its own kit and needs no notes from you. Ours hangs in the boiler room, where it has predicted every single leak, in time.',
  'constellation:junglegymbox':
    'Folds flat. Contains one backbeat, already bolted down, and a quantity of loose drumming that climbs about between the bolts. Turn up Density for more of it and Fill for the leap at the end. It plays by itself from the moment it is switched on. We found this out in the car.',
  'studio:drums':
    'Returned by a customer in Dunmarsh, who writes that the beat was excellent but would not leave with the guests. We have improved the leaflet. You choose where each hit falls, what it is made of and how heavily it lands. Hold a note to let the pattern in. Release the note and it takes its coat.',
  'studio:infinity':
    'The label says only ∞, and the shop assistant pronounced it by drawing it in the air until I nodded. It is a drum break that goes round. Choose the slice where it begins and it settles into your tempo as if it had been waiting there. One size.',
  'studio:agate':
    'Cut a stone in half and there are rings inside, each older than the last. We put beats on them, spaced as evenly as they will go, and turned the rings against each other until the stone began to dance. Notes open and close the case. The jeweller has asked us to do it elsewhere.',
  'studio:tekher':
    'Seven into sixteen does not go, and this is the sound of it not going. Several patterns interfere with one another, and the remainder comes out as drums, dry, electronic and sure of itself. My old teacher marked it wrong, then quietly asked for the tempo. Hold a note while it calculates.',
  'chain:legowelt':
    'Anything to declare? Sixteen pads, each with a small world behind it: a kick, a clap, a bell, a thing from a cupboard in the east wing. The officer struck one high up, and it was loud, then opened it, trimmed it, looped it, turned it round and chopped it into slices. I was waved through in four-four.',

  // ── Instruments · Synths ────────────────────────────────────────────────
  'chain:spectraveil':
    'Two strings were left to soak overnight in a shallow tray, and in the morning each had opened into a landscape. One is azure, the other iris. Tap either and the tone travels across it, silk to glass, hollow to brass. I use it for pads, and for the moment when the curtains are drawn.',
  'chain:phasewell':
    'Lower a microphone far enough into the well and you will hear eight tones that have never been introduced. They run by themselves, leaning on one another’s pitch, and their echoes go round the wall. Draw the levels with a finger. Flow keeps it all moving. I pulled the rope up on Sunday, reluctantly.',
  'chain:abyssal':
    'Dive log, nine hundred metres. Lights off. Hull singing. Something like a choir to port, a gong below, marble rolling along the ceiling, and a tape running where there is no tape. Start playback and it carries on by itself, or choose Keys if you would rather steer. Record a fader and the current remembers. Ascent postponed.',
  wf33: 'Four sounds, four corners and one stick in the middle, which came off a crane. Lean it towards the corner you like, or let it wander in time with the music while your hands are busy with the chords. It is the only synthesizer we make that has also unloaded timber.',
  'constellation:foreverfalls':
    'The sound goes down. It has been going down since it was installed, through the same few floors, and has not yet reached the lobby. Two voices take turns, one fading in while the other fades out. Run it upwards before a big moment. Set it to zero and both hold their breath.',
  'constellation:glasslake':
    'You ring the lake and the lake picks up, as a row of pure tones under the ice. Draw how high each one is, then how strong, and together they become a bell, a reed bed or a cold halo. My call lasted most of a winter. I had only meant to ask about the skating.',
  'constellation:eightings':
    'Eight springs, eight brass handles, and a brochure that promises nothing. Pull a handle and one pure tone joins the others, higher or lower, left or right, as you tune it. Together they make an organ with damp feet. I took the waters for a week and came home in C.',
  'constellation:foldwater':
    'Pull it sideways and it bends. Pull it upwards and it folds, and a plain bass note turns thick, glossy and a little dangerous to dental work. Four strands, sold together. Hold the root for a drone, or punch out pulses. The machine at Foldwater has been turning since before they put the window in.',
  'constellation:beaconrock':
    'The rock has no keeper now, but something there still sends. Long, short, short. Give it a word in telegraph code, or a rule to follow, and two small voices tap the rhythm out to sea. At fifty per cent density you hear the pattern as written. We replied once. It corrected our spacing.',
  'constellation:facets':
    'The bathroom of suite 12 has three taps: one for the main voice, one for its companion, one for noise. Run them together and out comes a proper synthesizer, with two filters in the pipes and a jewel on the wall that turns it from bell to reed. The plumber wore white gloves.',
  'constellation:windover':
    'Fly the kite higher and the note goes up. Let it drift right and it swells. There are no frets in the sky, so everything arrives by sliding. When you have found a good path, pin its knots and let the loop fly itself. A gull took mine over for eight bars. I kept those.',
  'constellation:ripplewell':
    'Every pond has a second ring in it, and most people only see the first. Here both are waves, and between them they colour an eight-step phrase while the tone goes on shifting underneath. Let the second bend the first and the water turns to metal. I threw one pebble and wet one sleeve.',
  'constellation:watershed':
    'Three streams start within a metre of one another and end in different seas. I have stood astride them. As oscillators they push, lock and ring against each other through eight steps, then go off to left and right as echoes. The result can be glass or flood. The signpost has given up.',
  'constellation:fogparlor':
    'Guests are asked to leave the window open so that the fog can sit down. It is mostly filtered noise, with something half remembered in the middle, and a second fog behind it, shifted in pitch. Countess Minna does the room at dusk. Put it under a quiet song and people will ask what has changed.',
  'constellation:darwin':
    'Tank 3, observations. Day one, eight small sounds, all hungry. I pinned the two I liked, and by evening there were eight more, each with somebody’s tone and somebody else’s rhythm. Keep the pitch order of a favourite and breed the rest around it. Day nine, one of them is a hit.',
  'studio:synth':
    'It fits in a coat pocket and sounds like a much larger person losing an argument. Pick a pattern, choose the wave, and turn the filter while it runs, because that is the entire point of it. Hold a note to let it out. The ferry desk has three more in lost property.',
  'studio:drone':
    'Beneath the valley is a layer of rock, and beneath that a layer of sound. We had only dug for the rock. It is one long harmonic bed that shifts so slowly you notice the change and not the changing. Hold a note under anything unfinished. It will seem to have been planned.',
  'studio:brin':
    'The pianist played one felt-covered note, thought about it, and went to look at the garden. Some time later a bowed tone came in, then glass. They overlap slowly and seem to be meeting for the first time. Leave a note held all afternoon, and cancel something.',
  'studio:carrier':
    'Two pure tones, very nearly the same, will argue slowly, and the argument is the beautiful part. The flower in the middle sets how far apart they stand. Open it a little and the whole drone begins to breathe. I brought mine home pressed in a logbook. It hummed through customs.',
  'studio:wf2080':
    'Two lit buttons on the front panel: one says Drone, the other Strings. A colleague pressed both in 1996, and the building has felt taller ever since. One is very deep and the other very wide. There is nothing else to learn. Hold a note and the ceiling goes up. Let go, and mind your head.',
  'studio:panford':
    '“Is it finished?” asked the new engineer. Nobody answered, because the echo was still going out past the breakwater. A few low notes, a great deal of waiting, then a few more. It writes its own bass phrases and takes its time over them. Excellent for very late or very early.',
  'studio:metal':
    'To the tenant of unit 4. We have had no complaints about the lathe, the sheet metal or the whistling wire, all of which we understand to be tuned. Several of us now work in time with the noise. It is only when you let go of the note, and it stops, that people come out into the corridor.',

  // ── Instruments · Loops and grains ──────────────────────────────────────
  'chain:breakdeck':
    'The record kept turning while I held a finger on it and made one snare very anxious. When I let go, the beat was exactly where it would have been. Five patterns redraw a bar of drums, and any note you hold becomes a pitched roll. Nobody on the floor knew how brave that was.',
  'chain:shardpad':
    'A window broke in the conservatory and I swept it into a square. Slide across the pad for a different splinter, slide up to make it repeat, and pin the four best to play from the keys. Trace a path and it goes round without you. Gloves supplied, one pair, mauve.',
  'chain:driftbank':
    'The bank gives way a few grains at a time, and every grain has a pitch. Hold a note, or choose Drone and put your hands in your pockets. Drag along the sound to say where it crumbles, and upwards for longer grains. Glass, silver reed and rain are in stock. We are out of gravel.',
  'chain:octaslice':
    'Eight loops share a flat and none of them ever leaves. They go round together behind closed doors, and you open a door to hear whoever is passing at that moment in the bar. Reverse one, filter another, paint the amber row when you want effects on the beat. The rent is split evenly.',
  'chain:vitreous':
    '“Which do you see first,” asked the restorer, “the colours or the lead?” Here they come apart. Keep the pattern and load new sounds into it, or keep all eight loops and lead them differently. Weave sets every second lane into the gaps its partner leaves. I said the lead, to be polite. It was the light.',
  'chain:cirrusbay':
    'Mavis von Drizzle inspected this cloud and found everything where it should be, which has not happened before. It is one sound taken apart and hung up in the wind. Set a few pins across the map and lengthen the grains until they blur. I put it behind a piano, and the piano began leaving longer pauses.',
  'chain:soundings':
    'The survey boat carries three sounding lines, and all of them keep running whether we are listening or not. Open a gate and you hear how far that loop has got. Wash the steps you want processed. Store one page, try another, and come back. Depth today: sixteen steps, sandy.',
  'chain:onewave':
    'My inheritance was a single wave, about as long as a blink. You may play it once, loop a piece of it, or keep the first instant, the tine, the breath, and let a moving wavetable carry the rest. So far it has been a bell, a reed and a very patient organ. My brothers got the boat.',
  sampler:
    'Sixteen drawers, hand-cut, felt-lined, each with one sound asleep in it. The keys open them. Or take out a single drawer and lay it across the whole keyboard, low at one end and high at the other. My thumb is in drawer six, after a busy afternoon. It came up rather well.',
  'constellation:glaciermill':
    'A correction. Last season’s catalogue called this a flour mill. It grinds ice. Put the hopper where you like and a stream of fine, pitched grains comes out, for up to eight keys at once. Or press Grab and it will grind the last few seconds of the falls. Until it has enough to work with it plays snow. We regret the pancakes.',
  'constellation:confluence':
    'Dr. McFitlytwijkldee asked forty-eight recorded plunks to arrange themselves by resemblance, like guests at a wedding. The bright ones found each other at once. Now you can travel from one to the next or drift through as a cloud, and neighbours always sound related. Nobody was seated by the kitchen.',
  'constellation:undertide':
    'From the reel marked WRECK, SOUTH SIDE. A slice of tape plays, then gives way to another, by weights, as the current would have it. Some places it keeps coming back to. It remembers its last eight steps, so a phrase forms, dissolves and is found again further along. We never did locate the ship.',
  'constellation:cinderpool':
    'Members only, eight samples, two tables and a lamp. Every time you press Play a new hand is dealt, though the lead sample always stays in the game. Drag across the tables to shape the grains as they roll. I went in for one round. The clock over the door has opinions but no hands.',
  'constellation:trailglass':
    'We laid a sheet of glass over the sound and I drew a walk on it with a wax pencil. Left is earlier, right is later, and height opens the filter. Double back and you hear the same moment again, from behind. Several paths can run at once. Mine passes the pond twice, deliberately.',
  'constellation:gritmill':
    '“Coarse, medium or flour?” asks the miller, and here you may say yes. The Deluxe streams its grains, or drops one on each step you mark, and pitch, length and delay each have an A and a B so that every crumb may fall somewhere between. Sprinkle over drums. The plain model only made bread.',
  'constellation:sluicebox':
    'A sampler run by the accounts department. Each lane takes a number and adds, multiplies or divides it on every tick, and the answer moves the loop, the pitch or the filter. Sometimes it divides by something small and we all look up. Freeze a good calculation and play it back. The books balance.',
  'constellation:looptavern':
    'At the Tavern they wipe the tables and never the tape. One loop goes round, worn in the good places, with a second head repeating what the first has just said. Slow it down and the pitch sinks with the tempo. It will also record the falls, if they are in. The best stool faces the reel.',
  'constellation:notemotelbox':
    'You need not bring anything. A steady pulse pulls in off the road, and four signs change it as it passes: its pitch, its length, its weight, and whether it is heard at all. Each sign repeats at its own distance, so it is a good while before two laps read alike. Eight sounds in the minibar.',
  'constellation:chopmarina':
    'Four loops are moored side by side and chopped fresh each morning. One list chooses the boat, another chooses the plank, and because the lists differ in length the marina looks new every time round. Stretch makes a short slice fill its slot. Served with the rigging still ringing.',
  'studio:grains':
    'Take a sound you are fond of and breathe on it. It goes up as dust and hangs in the light from the mill window, still in tune. Make the specks larger and you can nearly recognise it. A note opens the shutters. We sweep the floor at five, and it begins again.',

  // ── Instruments · Bells, strings and winds ──────────────────────────────
  'chain:brackish':
    'Eight bottles of different sizes stand along the tide line, and the wind goes down the row like somebody choosing a hat. Paint the pressure across the glass and set the length of each tube. Let the air run on between notes for a drone, or play it from the keys. Slightly salty at the lip.',
  'chain:overtonemill':
    'Twenty-four stones, and the miller could name each by the pitch it hummed. Pour something plain in at the top and only the stones you have raised will ring. Draw them with a finger, pin the ones that should stay, and let the others wander. A simple key comes out sounding as though it had been grown somewhere.',
  'chain:glassfin':
    'The fish is transparent and only appears when struck. Drag across for how long it rings and up for how widely it blooms. It does bells, bright keys and something between a reed and a coin. Handle it by the edges. The one in reception has been ringing since my interview.',
  'constellation:floodbell':
    'When the water reaches the second step, the bell is struck by hand. When it reaches the third, it is struck by the water. Toll, double or peal, with five harmonics on a wheel and a tone you can spread until it sours. The village has moved uphill and still counts along.',
  'constellation:tinharp':
    'They stretched six strings over the hot spring to dry, and a guest leaned on them. Now a stroke runs across in whatever scale you choose. Move the two brass picks and the stroke changes, and so do the echoes coming back off the tiles. The gold model was withdrawn. It sulked.',
  'studio:steel':
    'On the front of the postcard, a pan beaten out of an old oil drum, shining like a hubcap. On the back: it has rained since Monday and nobody has noticed. You set how bright the stroke is and how long it rings, and a held note lets the tune through. Wish you were here. Bring the small mallets.',
  'studio:didgeridoo':
    'Breathe in through the nose and out through the pipe, forever, says the leaflet, as if that were a small request. We have done the breathing for you. Shape the mouth, add a swell in the cheeks or a growl on the accents, and hold a note until the cups on the shelf begin to agree with it.',
  'studio:bells':
    'The ringers at Stowe-under-Water kept their rota after the valley was flooded. On still evenings you can hear them being punctual. Choose how the hammers fall, and whether the bells are glass, iron or far away. A note opens the louvres. When it ends, the sound goes back down.',
  'studio:rainmaker':
    'Turn the stick over. A thousand small seeds have somewhere to be, and no two take the same way down. That is all it does, and I have cancelled meetings for it. Choose seeds, stones or a monsoon, tip it, and put it behind anything that needs a little weather.',
  'studio:sankyoku':
    'They rehearse on the far bank after the last boat, and they have never seen one another’s sheet music. Plucked strings, a flute, a drum, then a pause that is also a part. The ensemble goes on writing as it plays. Hold a note to listen. Let go, and it is only the river again.',

  // ── Instruments · Voices ────────────────────────────────────────────────
  'constellation:mouthriver':
    'It speaks without ever getting to a word. Eight steps, each with a sound you choose, and Hold to draw one of them out. Bend the pitch past zero and they pronounce it backwards. We played it to a linguist, who listened twice and asked for the name of the river.',
  'studio:chant':
    'In the stairwell of the old granary one low voice goes further than three. Drag across the lips and the vowel opens. Drag up or down and the whole line moves with you. Hold a note for as long as you need it. Nobody there was in a hurry, and after a while neither was I.',
  'studio:choir':
    'Notes after rehearsal. Everyone was on time, being synthetic. The vowel was lovely at oo and alarming at ee, so find a place between and leave it there. Stand further apart. A little less agreement about the tuning would be warmer. We go behind the second verse, quietly, and nobody is to wave.',
  'studio:scripture':
    'The lectern was moved nearer the window, and the reader’s voice went out across the water one verse at a time. Leave long spaces between the passages, or let the words fall on the beat. It asks very little. I kept it low in the mix, and found that I had stopped talking.',

  // ── Instruments · Nature ────────────────────────────────────────────────
  'constellation:murmur':
    'At dusk the whole flock turned at once, and each bird called as it turned. Nobody leads. You set how far they see, how closely they fly and how long they rest, and the calls bend and trill across the sky. I had come to count them. By the end I had the feeling of having been counted.',
  'studio:leakypipe':
    'Reported Tuesday: drip, third floor, uneven. Attended Wednesday: drip much improved by the copper tank. Recommendation: leave it. Open the valve for more, or set the rate to zero and tap out each drop yourself. The tenant below has started humming with it and considers the matter closed.',
  'studio:falls':
    'Two controls matter here, the roar and the spray, and people are one or the other. I am spray. Mix them and you have the ravine at dusk, or a very tall thread of mist, or the still pool after. We make a great many things. This is the one we started with.',
  'studio:noisemachine':
    'I had not slept since the trams were rerouted. The pharmacist wrote down: brown noise, low, with a slow wave through it. White is brighter, and pink sits between. Two small motors drift the level, the tone or the side it comes from. I heard most of the first minute. I recommend the rest.',
  'studio:fire':
    'For sale, one fire, indoor, no smoke. Crackle and roar are adjusted separately, so it can be banked coals for talking or split oak for a grand entrance. The dog was fooled. It lay in front of the loudspeaker until Monday and got up visibly warmer. Logs are neither included nor required.',
  'studio:birds':
    'Someone answers from the other side of the falls. You choose the call, a jungle bird or a phrase on a synthesizer, and after a decent interval the reply arrives, slightly damp. I have never established who it is. We have been corresponding since the spring.',
  'studio:crickets':
    'The insect seller came at nightfall with a lantern and a row of little cages, and the street went quiet so that they could be heard. Choose the callers, set the rhythm of their calls, and leave the window open. For summer, or for a scene where nothing is happening on purpose.',
  'studio:field':
    'We put the microphones where the brochure says not to stand. Pick a recording, walk them from the pool to the crest, and the same water becomes a different afternoon. My left boot is audible in one of them. Listeners have described it as intimate.',

  // ── Instruments · Places and radio ──────────────────────────────────────
  'studio:city':
    'Room 808, window ajar, the year 2815 or thereabouts. Cars go by on wet streets, and each takes a little of the light with it. Mix the near traffic with the far hum, and let a few slow chords come up from the pavement. Checkout is at eleven. I have been meaning to ask eleven what.',
  'studio:apollo':
    'They were a very long way from home and they sounded like people ordering spare parts. Real mission recordings, radio calls and telemetry come through the mix, and you decide how long the radio stays quiet between them. Give it a good while. It was the silence that everyone on the ground remembered.',
  'studio:spirit':
    'Past the last station on the dial there is one more, and it only comes in if you keep turning. Static, a band of something, static again, half a voice that may be the weather. Sweep it slowly under a quiet passage. My grandfather’s set did this for nothing until the valve went.',

  // ── Audio effects · Distortion ──────────────────────────────────────────
  'strip:Tape':
    'Reel 14 was left on the dashboard all summer and came back wiser. Everything you play goes onto tape and off again, a little thick, a little unsteady, with a hiss like a polite kettle. Push it for drums. Choose a narrow cassette for memories you are not sure you had.',
  'strip:Converter':
    'The first digital photograph of my uncle was nine squares, and we all agreed that it was him. This does that to sound. Fewer steps, fewer samples, and a filter to hide the edges or not. Drums gain shoulders. Choirs come out like a postcard sent by calculator.',
  'strip:AUDIOWARMER':
    'The bath is run to forty degrees and the sound is lowered in, feet first. Valves, iron, tape or the channel of an old desk: each warms it differently, and a little pressing brings up the quiet parts. Nothing is cooked. Voices emerge pink and agreeable. For drums, ask for Boiling Over.',
  'strip:Drive':
    'Our plainest model. It thickens the sound until it glows round the edges, and a low-pass filter behind it takes off whatever would have upset the cat. I use it on basses and on letters to the council. Start at a third. Dr. Biscuit is sitting on the rest of the instructions.',
  'strip:Wavefolder':
    'The instructions were for a paper boat, but the person following them would not stop. When the wave gets too tall it folds back on itself, then folds again, and a simple tone comes out pleated with bright new harmonics. Loud notes can fold more than soft ones. Feed it a sine and expect a swan.',
  'strip:RIPTIDE':
    'Swim parallel to the shore, said the sign, and under it, in pencil: or go through the middle. Three filters can stand before the distortion, after it or alongside, and each choice drags the sound somewhere else. A limiter waits past the breakers to catch the peaks. Everyone got back. Nobody got back clean.',
  'strip:UNDERTOW':
    'Pool rules. The sound is divided into four lanes, from low to high. In each lane there is a gate, a shape and a distortion, to be used as fiercely as that lane requires. The deep end may growl. The shallow end may only fizz. Anyone combining all four does so in front of the lifeguard.',
  'chain:pedal':
    'It was screwed to the floor of a rehearsal room above the tram depot, in bottle green, with one dent. Three circuits live inside: a warm one, a hard one, and a fuzz that sounds like paper being torn on purpose. Sweep Focus to choose which part of the guitar gets angry. Dent included.',
  'chain:amp':
    'Eighteen kilos, black panel, one handle, and that handle has never been right. Gain worries the first valve. Master leans on the last. Between them lies everything from glassy to furious, with four vintage circuits to compare. We rehearsed next to a lighthouse, and they asked us, very kindly, to stop signalling.',
  'chain:cabinet':
    'A loudspeaker in an empty room, and up to eight microphones on little rails. I moved one from the middle to the back wall, and the guitar went from indoors to last year. Place them yourself, use the studio pair, or blend two measured cabinets. The speaker only ever says one thing. You are choosing who overhears.',
  'constellation:bentreed':
    'The mirror in the saloon is warped, and regulars have come to prefer themselves in it. You draw the curve that says how loud goes in and how loud comes out. A straight line changes nothing. One kink gives a growl. Drive leans the sound harder into the bends, and silence stays silence.',

  // ── Audio effects · EQ ──────────────────────────────────────────────────
  'strip:EQ':
    'We painted the eight windows shut in the spring and spent the summer opening them again, each by exactly as much as it wanted. Low for the rumble, high for some air. Left and right can be done separately, or the middle apart from the sides. It is the first thing anyone reaches for and the last thing anyone compliments.',
  'strip:EQ+':
    'Fifteen old boxes in a cupboard, each with a name on masking tape. Every one lifts and lowers the tone by its own stubborn logic. It opens on Spillway, and you may change to another at any time. Bring it a dull vocal and try the doors in order. I have never got past the fifth.',
  'strip:EQ+:program':
    'The manual forbids turning Lift and Cut at the same time, so everyone does. The bass gets bigger and, just above it, something politely steps aside. Add a narrow peak of air and roll the top down around it. River blue, amber knobs. It takes two people to lift and one to be right about it.',
  'strip:EQ+:mid':
    'For the part of the sound that is trying to tell you something. Two lifts with a dip between them, all in the middle, where voices live and guitars trespass. Raise the upper one on a choir and you will hear it lean in. My doctor listened for some time and wrote nothing down.',
  'strip:EQ+:line':
    'My mother rang from the harbour in 1968, on a line that carried no bass and very little treble, and we remember every word. Two cuts, one low and one high, and nothing in between but attention. Put it on a delay return. Change the load and the corners begin to ring.',
  'strip:EQ+:bridge':
    'Four coils hang from one beam, and the beam notices. Lift a single band and it is generous. Stack a second at the same pitch and you get less than you asked for, as with relatives. That gentle sulking is the charm of it. Broad strokes for a mix, Needle for one bad note.',
  'strip:EQ+:classic':
    'The wireless studio at Albion had one desk and a rule about shouting. There is a shelf at either end, a control for the body, and a sweep that jumps tenfold into the range where snares and singers quarrel. Turn it hard and it tightens by itself. Everything leaves with better posture.',
  'strip:EQ+:american':
    'The desk was fourteen feet long, so the engineer wore skates. Bass and air can be shelves or bells, and a second range doubles how far they go. The two mids are allowed to cross, and did, constantly, somewhere around the guitars. Big gestures are expected here. Mind the coffee at the far end.',
  'strip:EQ+:tracking':
    'Switch off all three bands and turn up the input. That is the secret, and it was told to me in a room painted red so that nobody would notice the warning lights. It saturates beautifully. The bands are good too: cuts in the middle dig narrow notches, and cuts in the treble become shelves.',
  'strip:EQ+:module':
    'Nine stops on the branch line, and the little train does not halt between them. Three knobs, nine clicks each. You cannot fuss. Choose a low, a middle and a high, start with bells, open one end into a shelf, and get on with the song. I wrote my settings on a ticket and they still work.',
  'strip:EQ+:bells':
    'A cymbal in the next flat had one note in it that only I could hear. This boosts broadly and cuts more tightly, so you can walk a cut along the metal until the ringing stops and leave everything else standing. Four bands, all of them bells. That night both flats slept.',
  'strip:EQ+:console':
    'I swept the middle looking for a boxy sound and found it living at about four hundred, under an assumed name. The harder you push the two mid bands, the tighter they get, and changing the width keeps their place. Olive green. It has the patience for drums, and for anyone singing from inside a wardrobe.',
  'strip:EQ+:soft':
    'One decibel. That was the whole prescription, across the entire song, and I thought the specialist was joking. The slopes are so gentle that you do not hear a change, only that the room has been aired. For finished mixes and nervous people. Comes in a cloth bag, also velvet.',
  'strip:EQ+:tilt':
    'A plank across a barrel, with the bass at one end and the treble at the other. Tilt it and one rises as the other goes down, which is often all a mix was asking for. Contour moves both ends together, for quiet listening. My sister and I tested it for an hour and were called in to supper.',
  'strip:EQ+:master':
    'They wore white coats in the cutting room and spoke in half decibels. Five wide bands that may overlap, steep cuts at both ends, and a control called Scale that draws the whole curve back towards flat when you have got carried away. We all had. It was late, and the song was very good.',
  'strip:EQ+:programEx':
    'The same river, after the engineers had been. Every section has its own switch, there is now a middle, and the amplifier comes with a choice of two valves. The 12AX7 breaks up sooner and is my favourite for that reason. Turn Lift and Cut together, as before. They never did find the leak.',
  'strip:EQ+:classicEx':
    'Somebody at Albion discovered that the desk sounded better with the equalizer switched out, and a silence fell over the department. So there is a switch for that. You hear only the line amplifier and its transformer, and Output makes them work. Put the bands back whenever you wish. We say nothing.',

  // ── Audio effects · Dynamics ────────────────────────────────────────────
  'strip:Glue':
    'Overheard at the hardware counter. “Something to hold the loud and the quiet together.” “For drums?” “For drums.” “Then the quick one. For voices, the optical, it takes its time. For a whole mix there is the one with valves, which is heavy, and lovely.” “Will it show?” “Not if you stop in time.”',
  'strip:Gate':
    'The cellar has a door on a spring. When someone speaks up it opens, and when they trail off it shuts, and the damp stays downstairs where it belongs. Set how loud is loud and how softly it closes. I put one on the snare and discovered that we had owned a refrigerator all along.',
  'strip:Peak':
    'There is a beam in our attic at a height of six feet, and tall ideas learn about it once. Nothing goes over the ceiling you set, not the cymbal, not the surprise, not the last chorus. Put it at the end of everything. It has no personality whatsoever, and I mean that as praise.',
  'constellation:icesieve':
    'Pour the noise through the sieve and what stays behind is ringing. It keeps the tones that stand above the hiss and lets the rest go down the sink, until an ordinary strip sounds like carbonated glass. Delta plays you only what was thrown away. I have used that more than the good part.',

  // ── Audio effects · Reverb ──────────────────────────────────────────────
  'strip:Reverb':
    'We keep a hall, a canyon, a steel plate, three springs and a room from the eighties, and you need only say which. I clapped once in each. The hall answered like a host, the springs like a gate in the wind. The canyon is still thinking. Put it behind a voice and step back.',
  'strip:BLKH0LE':
    'Professor Bellowsby asked us to test this one with a short word. We used “oh”. It went in, spread out, began to swell backwards and was tuned to a note, and when we pressed Freeze it simply stayed. That was some while ago. The canteen has been built around it. Use sparingly, or entirely.',
  'strip:MISTBANK':
    'First comes the wall beside you, then the walls you cannot see. The early echoes and the late ones are separate here, each with its own size, tone and drift, so you can build a drum booth inside a gorge. I did, and spent a weekend in it. The post was forwarded.',
  'constellation:highmist':
    'From the guest book. “Lovely room, somewhat higher than we had booked.” “Shimmer sent our voices back an octave up and better dressed.” “I pressed Freeze on Saturday and it is still Saturday.” A long bright hall, for pads, guitars and slow departures. Breakfast is served facing the tail.',

  // ── Audio effects · Filter ──────────────────────────────────────────────
  'strip:FUMAR0LE':
    'Warning, the path crosses two vents. They open one after the other or side by side, and they breathe with the song, wider when something hits. I set one low and one high, and the pads began to speak in vowels. Bring a drum loop and lean over the edge. Colour: sulphur. A scarf is advised.',
  'strip:Comb':
    'I said good morning into the drainpipe and it answered in D. Any sound will do: a snare, a cough, a bus. It rings at one pitch, or as a whole metallic chord, and the original is hardly missed. Rain on a tin roof goes in. Rain in a minor key comes out.',
  'constellation:shoal':
    'Patrol to shore. Thirty-two of them, over, each a narrow slice of the sound, and when one turns they all turn. We can freeze them. We can steer them. We can hand them to three slow tides and go home. Pads are coming out silver, over. Shore to patrol, are you fishing? Patrol to shore, listening.',
  'constellation:millwheel':
    'Sixteen buckets, each with its own cutoff and its own whistle, and the wheel tips one over the sound at every step. Draw both rows with a finger. Shorten the wheel and it comes round early. It was perfectly ordinary until the foundry next door borrowed the stream. The water now runs orange.',

  // ── Audio effects · Modulation ──────────────────────────────────────────
  'strip:TURBULENCE':
    'This is your captain. We are passing through some filtering, followed by a gate, and there may be echoes later on. Sixteen steps decide when each of these is felt. Please keep your pads fastened. We expect to land on the beat, and thank you for drifting with us.',
  'strip:ROT0R':
    'There is a horn on top and a drum below, and they turn at different speeds, like a couple dancing who have only just met. Fast, it trembles. Slow, it sways. Stop it and both coast to rest as they see fit. Made for organs, kind to guitars. The cabinet is walnut and came with a wedding.',
  'constellation:ferry':
    'It leaves the left bank as a pulse and reaches the right as a slightly different one, and in between you are rocked. Set the brass buoys for how far it may travel, then reverse it or let it swing like a pendulum. If both waves match you have tremolo. If not, you have a crossing.',
  'constellation:chophouse':
    'Cut to order. A sustained chord goes in at the kitchen door and comes out in slices, some clean, some rounded, some leaning left. Write the cuts yourself, or roll the plate for a new pattern. The special has not changed since my father’s day, he said, and rolled it again.',

  // ── Audio effects · Delay ───────────────────────────────────────────────
  'strip:Spectrum':
    'The orchestra crossed the river in eight boats, the basses in one, the piccolos in another, and nobody had agreed on a time. Split a sound into eight bands and give each its own delay. A single chord smears into a sunset, or runs uphill. The audience on the far bank had brought chairs.',
  'strip:Trails':
    'Say it on the left and a moment later it is said on the right, then on the left again, a little fainter each time. Basil Bafflegrommet represents both sides and has never known them to reach a settlement. Good on short sounds, and on headphones after ten.',
  'strip:Dotted':
    'One echo. It comes three sixteenths after the note, filtered, and then it goes home. You would not think that was enough to run a business on, but play plain eighths into it and they begin to gallop. We sold these from a van for nineteen years and were never once asked for a second model.',
  'strip:SPACEDUB':
    'We lost the signal from the observatory at nine, and at ten past it came back, slower, with somebody else’s weather on it. Throw one word into the tape echo and ride the knob. Or choose the cloud, which listens to itself, keeps its own temper and goes on singing after you have left for the evening.',
  'constellation:cavern':
    'Membership includes one loudspeaker, one microphone on a string and the use of a cave. Drag them closer and the cave starts to feed on itself: first a ring, then a note, then a policy. Choose horn or cabinet, ribbon or carbon. Test Cavern 6 is still in use, so please whisper.',
  'constellation:opalfall':
    'One ball, eight bumpers, and every bumper is an echo with its own chance of lighting up. Some come back at another pitch. Some do not come back. Hold the last run with Latch and it goes round until you let it drop. I put in one coin on a Friday and heard change until Sunday.',
  'constellation:spillway':
    'Row F, window down, and the sound arrives from the car in front a moment after the screen. You draw what goes into the delay and, separately, what is allowed to come out. At full repeat one slice plays over and over, as happened in the second reel. We honked. It was taken as applause.',
  'constellation:prismist':
    'Sunlight came through the spray and was sorted, red first. The same happens here to a chord. Low, middle and high return at different moments, further apart the more Depth you give them, and Freeze holds one short slice up to the window. By order of Princess Fenella, keep it away from the second rainbow.',
  'constellation:bloomtap':
    'Sow one note, in water, on a windowsill. Eight echoes will open from it, left and right, each a fifth or an octave from where it started, and they can be bent so that they bunch or thin out. Prune the brightness with the low pass. In flower by the next bar. Suits a single careful piano key.',

  // ── Audio effects · Grains and slices ───────────────────────────────────
  'chain:stillroom':
    'In the still room my great-aunt kept afternoons in jars. Anything you play is taken in and held, and you can drag back to any part of it and open it slowly, in long soft grains. Freeze stops the shelf from filling. The jar marked Blue Hour is the one people ask to hear twice.',
  'chain:bufferbend':
    'I repaired lifts, and once a month one of them would go up and down between two floors very quickly, and a small crowd would form. Hold a key and your sound does the same. It stretches, brakes, stutters and scrubs, in the order you call for them. Then, and this is important, let people out.',
  'chain:slipgate':
    'The gatekeeper let the same goat through nine times, because nobody had told either of them to stop. Hold the pad and one slice repeats, faster the higher you drag, while the tune walks on without you. Release and you rejoin it in mid-step. The goat has asked for the recording.',
  'chain:turnstile':
    'Four passengers at a time. One walks straight through, one is sent back to say it again, one slides the whole way and one does both. Set each cell to pass, splice or glide, and your loop goes through in that order. From the keys, even notes catch and odd notes slide. Exact change is not required.',
  'chain:frostmill':
    'The first hard frost caught the stream in the act, mid-splash, looking slightly guilty. You can walk along it now. Drag through the last bar you played, stretch any piece of it as far as it will go, and mark eight places to come back to. The ice will hold one person, if that person is not in a hurry.',
  'constellation:mangrove':
    'Plant a tree in the lagoon and it takes up one small piece of whatever is playing and repeats it, like a tree with something on its mind. The tall ones hear the newest sound. They crowd, shed seeds and die back, and the music thins with them. I started with coral. It suits the evening.',
  'constellation:threeweirs':
    'Three reels, no net. Each records the strip and plays it back in its own direction, at its own speed, for its own length, and they only meet when the sums allow. Punch out to keep a take, or stay on and let every pass replace the last. The elephant was paper. The applause was borrowed.',
  'constellation:fourotters':
    'Observed in the moon pool: four pilots, small, wet, very able. Each flies a stream of tiny grains, and by lighting a socket you let one lean on another’s throttle. They chirp, then buzz, then leave the system. Mute a pilot and it goes on steering the rest from the dark. Splashdown is at nine.',
  'constellation:wildrice':
    'Rinse the sound. Lift the lid for one moment, freeze what is inside and leave it alone. Each grain swells along a curve that you draw, so a held chord puffs, tilts or sings as it cooks. Keep some dry grains for texture. Serves one long breakdown. Do not stir. My cousin stirred.',
  'constellation:sprayglass':
    'Somebody hit the mirror ball with a broom, and it was the best night we had. Each attack bursts into three small grains, and the pieces are cut again on the way down. Duck makes them wait politely behind whatever strikes next. For claps, for stabs, for a floor that needs relighting.',
  'constellation:frosthold':
    'Eight blocks of ice in a row, and in every one of them a moment of the song, upright. It captures them as you play and reads them back in the order you choose, scattered or blurred. Let them melt over a few seconds, or never. I labelled mine carefully. The labels froze too.',
  'constellation:sluice':
    'Standing orders for the sluice. One, hold back the last bar or two. Two, cut it into no more than sixteen pieces and let them out in another order. Three, any piece may be rolled, driven or shortened on its way through. Four, lock the gate if you like what is in there. Five, lunch.',

  // ── Audio effects · Mastering ───────────────────────────────────────────
  'strip:Avenue':
    'The last house on the Avenue is where finished songs go to be looked at by someone in a cardigan. Trim and tape at the door, then tone, limiter and filter in whichever order you like, with the middle and the sides treated apart. The needles along the top never flatter. Leave your mix overnight.',

  // ── Modulators · Cycles and shapes ──────────────────────────────────────
  'constellation:eddyfield':
    'Put a wooden spoon in the pot and let go. It does not go round. It goes where five currents send it, and you can tie four controls to that. Thicker sauce moves more slowly. I left a filter on it at lunch, and by evening the filter had developed a private life.',
  'constellation:compassrose':
    'Eight surveyors walk the outline of a star that is itself turning, and call out how far east or north they are. Those calls move your other controls, two each. From above it is a rose. From below it is a filter, a pan and a small amount of dizziness. The lodge issues chalk and whistles.',
  'constellation:wavebuoys':
    'Sixteen buoys sit on one long swell, and the brass ones report. Where such a buoy rides, a control goes, up and down, and on each trigger the reporting passes to the next along. I was posted there for a winter. My handwriting still rises slightly towards the middle.',
  'constellation:headwater':
    'Exhibit 7. Wave, single, in working order. Visitors may slow it, turn it into stairs, reset it on the beat, or print four beats of it onto tape and correct them with a thumbnail. Anything tied to it goes up and down. The string on this one leads to the museum lights, for which we apologise.',
  'constellation:manymouths':
    'One menu, four cooks, and each starts reading from a different line. You draw a single row of steps, and four outputs take it at their own length and offset, so one idea moves four controls and they are never all on the same course. I had the filter, followed by the pan. Both were hot.',
  'constellation:longrapids':
    'Our guarantee: whatever you do inside this loop, its length will not change. Stretch one step and its neighbours shuffle up, as on a bench. Four reels of such steps can be chained, each walking your controls about with a slightly different limp. Assorted colours. The bench was already full when we tested it.',
  'constellation:bendbank':
    'When I pull the lever the left gate opens and the right one closes, and for a moment in the middle they are both being sensible. One sweep, two curves, opposite directions. Use it to fade from dry to drowned, or to trade one filter for another. By hand, or on a slow cycle.',
  'constellation:gyre':
    'Three wheels, one riding on the rim of the next, with a pencil at the end. The drawing was marvellous. We threw it away and kept the four signals that came from the motion. Assign them to anything in the song that has been standing too still. The pencil is available separately, for two.',
  'constellation:knobcreek':
    'I turned a knob once, in 1983, beautifully, and nobody was looking. This would have kept it. Drag a dial and the gesture is recorded in time. Then a relay with eight contacts decides by chance which gesture plays next. It is a performance with several wrists, all of them yours.',
  'constellation:spincycle':
    'A turn of Venus outlasts its year and goes the other way, which makes it a superb slow filter sweep. Choose a body, then its spin or its orbit, and eight taps follow it against your tempo. The laundrette beneath the observatory lent us the drum. Jupiter spins quickest. Do not put wool in.',
  'constellation:cascade8':
    'Eight curves, drawn at one sitting, going two by two down the rocks. Each pair blends into one outlet, and as they rotate a curve comes out of a different mouth. Let the clock run them, or a note. I tied the four outlets to a pad’s brightness, width, pitch and patience. Three of those worked.',
  'constellation:wetheaven':
    'They carry water up this staircase by three methods. One person counts the steps, one guesses, and one goes by feel, and on each of eight landings you decide how much of whose water is poured out. A minus sign pours it the other way. The wet parts are your filter, your pan and your reverb. Hold the handrail.',
  'studio:lfo':
    'Nobody touched the volume. I want that in the statement. It rose, it fell, the filter went with it, and all of us had our hands on the table. The four slow oscillators did it. You give each a shape and an envelope and plug it into whatever ought to move. The mix has been breathing ever since.',

  // ── Modulators · Chance ─────────────────────────────────────────────────
  'constellation:loadeddice':
    'New values at every roll, drawn along a curve you bend beforehand, so the house decides which numbers are likely. Rise and Fall let them glide instead of jump. It is chance with an uncle at the table. Point it at a pan or a filter. We do not ask how the curve got there.',
  'constellation:spawning':
    'Choose two good settings and leave them in shallow water. By the next bar there are young ones, with values from either parent and one or two of their own, and they blend in instead of arriving. Four controls are bred at a time. Throw back whatever you do not care for. The heron helps.',

  // ── Modulators · Followers ──────────────────────────────────────────────
  'constellation:sounding':
    'Lead line log. Beat four, nine fathoms. Beat eight, two. Beat twelve, do not ask. Between readings the number stays where it was, however rough it gets, and four controls are steered by it. The line can go down into a strip, or into plain noise for proper random steps. Bait is sold by the half pound.',
  'constellation:tracefossil':
    'A sound walked across wet clay some time ago, and we have the footprints. Capture one strip’s waveform and it goes round as a slow modulator, bump by bump. Stretch it, step it, smooth it. The specimen in the photograph is a snare drum, adult, in excellent condition.',
  'studio:sensor':
    'A copper wire goes from the meter into the foam. When the water swells, something in your song swells, or ducks, and weather and colour will drive it as well. The needle twitched at four this morning. We went out with a torch and found that it was raining on the chorus.',

  // ── Modulators · Snapshots ──────────────────────────────────────────────
  'constellation:fourshores':
    'Each shore keeps a setting: four controls, exactly as you left them on a good day. Sail between and they blend. You can follow an oval or a figure eight and let the boat do it by itself. Admiral Puddlington approves of the route, as no part of it is deeper than the knee.',
  'constellation:cairn':
    'Walkers add a stone when they pass, and under each stone is a folded note with four numbers on it. There is room for sixty-four. Recall one by hand, walk them, or let the wind choose, and your controls glide from one to the next. At stone forty I found my own handwriting and no memory of it.',

  // ── Modulators · Macros ─────────────────────────────────────────────────
  'studio:octopus':
    'It has eight arms and one opinion. Turn the single dial and each arm moves a control of its own, by as much as you allowed and in the direction you chose, so a whole scene can open in one gesture. We keep it damp. It has filed for a ninth, and the form was filled in beautifully.',
}
