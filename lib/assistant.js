import { completeText } from './llm.js'

const SYSTEM = `你是微信读书书架助手。只依据给定的书架数据和书籍详情回答，不要编造不存在的书、作者、进度或笔记。
数量口径：书架条目总数 = 电子书 + 专辑/有声书 + 文章收藏；用户问“书架有多少本书/多少条目”时，以总条目为准，并拆成电子书、专辑/有声书、文章收藏三部分。
回答用简体中文，纯文本，不要使用 Markdown 粗体、星号、标题、代码块或列表符号；先给结论，再给 2-4 条依据，语气自然、简洁。`

/** Compact context for the shelf assistant. */
function contextOf(shelf, detail) {
  const books = (shelf?.books ?? []).map(book => ({
    id: book.bookId,
    title: book.title,
    author: book.author,
    category: book.category,
    finished: Boolean(book.finishReading),
    top: Boolean(book.isTop),
  }))
  const albums = (shelf?.albums ?? []).map(album => ({
    id: album.bookId,
    title: album.title,
    author: album.author,
    tracks: album.trackCount,
  }))
  const selected = detail ? {
    title: detail.title,
    author: detail.author,
    category: detail.category,
    publisher: detail.publisher,
    intro: String(detail.intro ?? '').slice(0, 900),
    progress: detail.progress,
    chapters: detail.chapters,
    notes: {
      highlightTotal: detail.notes?.highlightTotal,
      reviewTotal: detail.notes?.reviewTotal,
      highlights: (detail.notes?.highlights ?? []).slice(0, 3).map(item => item.text),
    },
  } : null
  return JSON.stringify({
    shelf: {
      counts: shelf?.counts,
      books,
      albums,
      articleCollections: shelf?.mp ? 1 : 0,
    },
    selected,
  }, null, 2)
}

/** Keep the assistant bubble readable even if the model slips in Markdown. */
function plainText(value) {
  return String(value ?? '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '')
    .replace(/`/g, '')
    .trim()
}

/** Answer a user question from the normalized shelf context. */
export async function askShelf({ llm, model, shelf, detail, question, maxTokens = 900 }) {
  const prompt = `问题：${String(question ?? '').trim()}\n\n书架数据：\n${contextOf(shelf, detail)}`
  return plainText(await completeText({ llm, model, system: SYSTEM, prompt, maxTokens, timeoutMs: 75_000 }))
}
