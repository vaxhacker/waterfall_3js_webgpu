import type { AgentTool } from './host'
import { limit, number, object, query, reads, text } from './input'

/** The book is large. It loads when someone reads it. */
const book = () => import('./book')

export const bookTools: readonly AgentTool[] = [
  {
    name: 'find_articles',
    title: 'Search Encascada',
    description: 'Search Encascada, the encyclopedia of waterfalls in this page: real falls, how falls work and how they form. Use it to answer questions about waterfalls.',
    inputSchema: object({ query: query('A fall, place, river or subject, for example “Iceland” or “foam”. Leave it out to list from A.'), limit }),
    annotations: reads,
    run: async (_host, args) => (await book()).search(text(args, 'query'), Math.round(number(args, 'limit', 1, 50) ?? 10)),
  },
  {
    name: 'read_article',
    title: 'Read an article',
    description: 'One article of Encascada with its figures, sources and related articles. Its scenes can be loaded with load_scene.',
    inputSchema: object({
      id: { type: 'string', description: 'An id from find_articles.' },
      technical: { type: 'boolean', default: false, description: 'Add the technical notes: equations, units and worked examples.' },
    }, ['id']),
    annotations: reads,
    async run(_host, args) {
      const { technical = false } = args
      if (typeof technical !== 'boolean') throw Error('technical must be true or false.')
      return (await book()).article(text(args, 'id'), technical)
    },
  },
]
