import { achievements, type Achievement } from './catalog'

/** What the foreman says. He is a regional manager at a waterfall company:
 * pleased with the numbers and with himself, kind, and brief. A line is
 * something to call across a site. It has to fit beside his head, and what he
 * says about a secret must not help. */
export const lines = {
  ready: ["Let's get started!", "Fill 'er up!", 'To the line, please!', "Let's talk volume!", "Rivers don't wait!", 'Big day ahead!'],
  going: ['Keep it flowing!', 'Good numbers!', 'I like this trend!', 'Right on schedule!', 'Steady stream!', "Now we're moving!"],
  close: ['Almost there!', 'So close!', 'Top it off!', 'Home stretch!', 'Watch that line!'],
  done: ['Nice job!', 'Well done!', 'We did it!', 'Right on the line!', "That's quality!", 'Textbook!'],
  grand: ['Wow!', 'Outstanding!', 'Record quarter!', 'Zero defects!', 'Call head office!', 'Frame that one!'],
  secret: ['No comment!', 'What beaker?', "That's classified!", 'Ask me later!', 'My lips are sealed!'],
} as const satisfies Record<string, readonly string[]>
export type Mood = keyof typeof lines

/** How things stand, as he sees it. A locked secret is never more than that,
 * however far along it is. */
export function moodOf({ secret, size }: Pick<Achievement, 'secret' | 'size'>, unlocked: boolean, done: number, goal: number): Mood {
  if (unlocked) return size === 'Torrent' || size === 'Cataract' ? 'grand' : 'done'
  if (secret) return 'secret'
  if (!done) return 'ready'
  return done / goal < 2 / 3 ? 'going' : 'close'
}

const places = new Map(achievements.map(({ id }, place) => [id, place]))

/** His line for one achievement. It is the same every time, so it stays put
 * while someone reads, and the next one in the catalog has another. Each turn
 * goes one further. */
export function lineFor(id: string, mood: Mood, turn = 0): string {
  const some = lines[mood]
  return some[((places.get(id) ?? 0) + turn) % some.length] ?? some[0]
}
