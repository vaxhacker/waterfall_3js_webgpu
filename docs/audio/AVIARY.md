# Aviary field guide

In Apps → Aviary, open **Bird phrase** under Songbirds. The first five options
are the original synthesized voices. Below them are four regions and a synth
mix. Picking a recording brings up an idle Song control unless it has a route.
A manual level, the Birds strip mute and the transport stay as you left them.

Try **Kiskadee** with Answer at 100% and Spread at 90%. The two banks trade
different cuts of the same bird recording. Turn Answer down to zero to hear
each cut on its own. The graph previews the seeded opening phrase. Gold shows
the reply. Speed changes the gaps for recorded birds, while Pitch changes the
playback rate. Leave Pitch at zero for the original pitch. Distance softens and darkens
the songbirds. Mushikago has its own Distance and Seed for crickets.

## Selecting recordings

We looked for complete calls with a little space on either side. Each field
source is an iNaturalist [research-grade observation](https://help.inaturalist.org/en/support/solutions/articles/151000169936-what-is-the-data-quality-assessment-and-how-do-i-use-it)
with a [CC0](https://creativecommons.org/publicdomain/zero/1.0/) license on
the **sound itself**. Community identification applies to the observation.
Other animals can be audible behind the featured bird. The stereo conversation
is arranged by Aviary. These are two excerpts, with no claim that two different
individuals were recorded.

The table gives source times in seconds. Compare the [kiskadee’s accented calls](https://www.allaboutbirds.org/guide/Great_Kiskadee/sounds),
the [koel’s rising call](https://avs.nparks.gov.sg/wildlife/encountering-wildlife/other-birds/asian-koels/),
the [cardinal’s slurred whistles](https://www.allaboutbirds.org/guide/Northern_Cardinal/sounds)
and the [barred owl’s hoots](https://www.allaboutbirds.org/guide/Barred_Owl/sounds).
The [Australian Museum’s golden whistler account](https://australian.museum/learn/animals/birds/golden-whistler/)
gives more context for the Australian canopy voice.

| Field recording | Region | Take A | Take B |
| --- | --- | --- | --- |
| [Keel-billed Toucan](https://www.inaturalist.org/observations/18077130) | Costa Rica | 0.18–1.77 | 6.99–8.98 |
| [White-throated Toucan](https://www.inaturalist.org/observations/419847355) | Brazil | 1.55–3.45 | 8.98–10.88 |
| [Great Kiskadee](https://www.inaturalist.org/observations/146422053) | Brazil | 4.26–6.88 | 14.87–16.56 |
| [Long-billed Hermit](https://www.inaturalist.org/observations/201760921) | Panama | 0.94–2.22 | 8.69–10.10 |
| [Montezuma Oropendola](https://www.inaturalist.org/observations/192666629) | Costa Rica | 0.28–2.00 | 7.09–8.83 |
| [Asian Koel](https://www.inaturalist.org/observations/343458880) | Hong Kong | 2.96–3.93 | 10.08–11.22 |
| [Oriental Magpie-Robin](https://www.inaturalist.org/observations/85593620) | Singapore | 2.05–4.05 | 7.02–9.61 |
| [Australian Golden Whistler](https://www.inaturalist.org/observations/421361243) | Australia | 2.08–4.11 | 10.76–13.75 |
| [Green Catbird](https://www.inaturalist.org/observations/92325131) | Australia | 0.88–2.21 | 2.23–3.46 |
| [Superb Lyrebird](https://www.inaturalist.org/observations/163192107) | Australia | 10.45–13.04 | 14.54–17.07 |
| [Wood Thrush](https://www.inaturalist.org/observations/220492782) | USA | 0.83–2.64 | 6.12–7.99 |
| [Northern Cardinal](https://www.inaturalist.org/observations/71577658) | USA | 0.64–1.92 | 3.43–5.72 |
| [Barred Owl](https://www.inaturalist.org/observations/110923370) | Canada | 3.13–6.96 | 8.18–11.25 |

**Neon Canopy** is a fictional bird. Two short effects mixes layer pitch
sweeps, staggered attacks and delayed reflections using [Legowelt’s synth packs](https://www.legowelt.org/samples/).
The voices combine Alpha Juno FX Bird, Jupiter-8 LittleFllupperingBirds,
Electribe ER-1 Birdzzz and Mono/Poly MarshBirds. Keep the original WAVs outside
the app. The field recordings' CC0 dedication does not apply to this mix.

## Editing and playback

Spectrograms guided cut points and per-source frequency filtering. The cuts
use 35 ms fades in and 95 ms fades out, with an RMS target of 0.168 and a
peak ceiling of 0.72 before encoding. Each 44.1 kHz mono MP3 at 160 kbps holds
two regions separated by 140 ms of silence. The 52 peaks per region come from
the edited PCM. See the [credits and sound IDs](../../packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt)
and [playback offsets](../../packages/waterfall-core/src/sim/aviary-recordings.json).

Keep catalog order stable for old saves. Both decks share a two-recording
cache. The hosted version requests an active voice on demand. The single-file
version reads the same bytes from a matching embedded script tag. If decoding
fails, the pair uses the reed whistle until another selection or restart.
