import { askShelf } from './assistant.js'

/** Register the small tool family exposed to the Agent. */
export function registerTools(ctx, { client, llm, selection, version }) {
  const text = value => JSON.stringify(value, null, 2)

  ctx.effect(() => ctx.tools.register({
    name: 'weread_shelf',
    description: 'Read the user’s WeRead shelf: ebooks, audiobooks/albums and article-collection entry, with counts and reading timestamps. Use weread_book for a selected book’s details.',
    parameters: { type: 'object', additionalProperties: false, properties: { refresh: { type: 'boolean', description: 'Bypass the five-minute host cache.' } } },
    output: { schema: { type: 'string' }, render: (_args, value) => text(value) },
    async execute(args, exec) {
      exec.signal?.throwIfAborted()
      return text(await client.shelf({ refresh: Boolean(args.refresh) }))
    },
  }), 'weread-shelf: tool shelf')

  ctx.effect(() => ctx.tools.register({
    name: 'weread_book',
    description: 'Read one WeRead book by bookId: metadata, reading progress, chapter count, personal highlights and reviews. Use weread_shelf first to obtain a bookId.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['book_id'],
      properties: { book_id: { type: 'string', description: 'WeRead bookId from weread_shelf or weread_search.' } },
    },
    output: { schema: { type: 'string' }, render: (_args, value) => text(value) },
    async execute(args, exec) {
      exec.signal?.throwIfAborted()
      return text(await client.book(args.book_id))
    },
  }), 'weread-shelf: tool book')

  ctx.effect(() => ctx.tools.register({
    name: 'weread_search',
    description: 'Search the WeRead store for ebooks by keyword and return bookId, title, author, cover, rating and reader links.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['keyword'],
      properties: { keyword: { type: 'string', description: 'Book title, author or topic.' } },
    },
    output: { schema: { type: 'string' }, render: (_args, value) => text(value) },
    async execute(args, exec) {
      exec.signal?.throwIfAborted()
      return text(await client.search(args.keyword))
    },
  }), 'weread-shelf: tool search')

  ctx.effect(() => ctx.tools.register({
    name: 'weread_stats',
    description: 'Read personal WeRead reading statistics: total reading/listening time, reading days, daily average, top books and category preferences. Modes: weekly, monthly, annually, overall.',
    parameters: {
      type: 'object', additionalProperties: false,
      properties: { mode: { type: 'string', enum: ['weekly', 'monthly', 'annually', 'overall'], description: 'Natural period. Defaults to monthly.' } },
    },
    output: { schema: { type: 'string' }, render: (_args, value) => text(value) },
    async execute(args, exec) {
      exec.signal?.throwIfAborted()
      return text(await client.readStats(args.mode || 'monthly'))
    },
  }), 'weread-shelf: tool stats')

  ctx.effect(() => ctx.tools.register({
    name: 'weread_ask',
    description: 'Ask the shelf assistant a question grounded in the user’s WeRead shelf and, optionally, one selected book. Returns a concise Chinese answer without invented books.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['question'],
      properties: {
        question: { type: 'string', description: 'Question about the shelf, reading choices or a selected book.' },
        book_id: { type: 'string', description: 'Optional bookId for book-specific context.' },
      },
    },
    output: { schema: { type: 'string' }, render: (_args, value) => text(value) },
    async execute(args, exec) {
      exec.signal?.throwIfAborted()
      const shelf = await client.shelf()
      const detail = args.book_id ? await client.book(args.book_id).catch(() => null) : null
      return await askShelf({ llm, model: selection(), shelf, detail, question: args.question })
    },
  }), 'weread-shelf: tool ask')
}
