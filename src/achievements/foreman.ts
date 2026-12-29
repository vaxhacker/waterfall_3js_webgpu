import { achievements, type Achievement } from '@waterfallsim/studio/achievements/catalog'

/** What the foreman says. He is a regional manager at a waterfall company:
 * pleased with the numbers and with himself, kind, and brief. A line is
 * something to call across a site. It has to fit beside his head, and what he
 * says about a secret must not help. He stands beside a beaker when there is
 * something to count and beside a check box when there is not, and only talks
 * about the one that is there. What he says beside both has the same place in
 * both lists, so that he never says it twice in a row. */
export const lines = {
  ready: ["Let's get started!", "Fill 'er up!", 'To the line, please!', "Let's talk volume!", "Rivers don't wait!", 'Big day ahead!'],
  going: ['Keep it flowing!', 'Good numbers!', 'I like this trend!', 'Right on schedule!', 'Steady stream!', "Now we're moving!"],
  close: ['Almost there!', 'So close!', 'Top it off!', 'Home stretch!', 'Watch that line!'],
  full: ['Nice job!', 'Right on the line!', 'Well done!', 'We did it!', "That's quality!", 'Textbook!'],
  empty: ["Let's get started!", 'One box to check!', 'Check that box!', "It's on my list!", 'Any day now!', 'Big day ahead!'],
  checked: ['Nice job!', 'Check!', 'Well done!', 'We did it!', 'Box checked!', 'By the book!'],
  grand: ['Wow!', 'Outstanding!', 'Record quarter!', 'Zero defects!', 'Call head office!', 'Frame that one!'],
  secret: ['No comment!', 'What box?', "That's classified!", 'Ask me later!', 'My lips are sealed!'],
} as const satisfies Record<string, readonly string[]>
export type Mood = keyof typeof lines

/** How things stand, as he sees it. A locked secret is never more than that,
 * however far along it is. */
export function moodOf({ secret, level }: Pick<Achievement, 'secret' | 'level'>, unlocked: boolean, done: number, goal: number): Mood {
  const counted = goal > 1
  if (unlocked) return level === 'Hard' || level === 'Expert' ? 'grand' : counted ? 'full' : 'checked'
  if (secret) return 'secret'
  if (!counted) return 'empty'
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
