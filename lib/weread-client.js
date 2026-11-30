/**
 * WeRead Agent API client. The key stays on the Host side; the browser only
 * talks to the local /api/weread routes.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const GATEWAY = 'https://i.weread.qq.com/api/agent/gateway'
const SKILL_VERSION = '1.0.6'

function text(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function num(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function normalizeBook(raw) {
  return {
    bookId: String(raw.bookId ?? ''),
    title: text(raw.title),
    author: text(raw.author),
    cover: text(raw.cover),
    category: text(raw.category),
    intro: text(raw.intro),
    publisher: text(raw.publisher),
    finishReading: num(raw.finishReading),
    isTop: Boolean(raw.isTop),
    secret: Boolean(raw.secret),
    readUpdateTime: num(raw.readUpdateTime),
    updateTime: num(raw.updateTime),
    readerLink: text(raw.readerLink),
    deepLink: text(raw.deepLink),
    kind: 'ebook',
  }
}

function normalizeAlbum(raw) {
  const info = raw.albumInfo ?? {}
  const extra = raw.albumInfoExtra ?? {}
  return {
    bookId: String(info.albumId ?? ''),
    title: text(info.name),
    author: text(info.authorName),
    cover: text(info.cover),
    category: '有声书',
    intro: text(info.intro),
    publisher: '',
    finishReading: num(info.finish) ? 1 : 0,
    isTop: Boolean(extra.isTop),
    secret: Boolean(extra.secret),
    readUpdateTime: num(extra.lectureReadUpdateTime),
    updateTime: num(info.updateTime),
    readerLink: text(info.readerLink),
    deepLink: text(info.deepLink),
    trackCount: num(info.trackCount),
    finishStatus: text(info.finishStatus),
    kind: 'album',
  }
}

/** One cached WeRead API facade. */
export class WeReadClient {
  constructor({ apiKey = '', apiKeyPath = '', cacheMinutes = 5, log = () => {} }) {
    this.apiKey = String(apiKey ?? '').trim()
    this.apiKeyPath = String(apiKeyPath ?? '').trim() || path.join(os.homedir(), '.dsh', 'weread-shelf', 'api-key.txt')
    this.ttlMs = Math.max(1, Number(cacheMinutes) || 5) * 60_000
    this.log = log
    this.cache = new Map()
  }

  /** Resolve the key from config, env, then the local credential file. */
  key() {
    if (this.apiKey) return this.apiKey
    if (process.env.WEREAD_API_KEY && process.env.WEREAD_API_KEY.trim()) return process.env.WEREAD_API_KEY.trim()
    try {
      const value = fs.readFileSync(this.apiKeyPath, 'utf8').replace(/^\uFEFF/, '').trim()
      if (value) return value
    } catch { /* handled below */ }
    throw new Error('微信读书 API Key 未配置：请设置 WEREAD_API_KEY，或写入 ~/.dsh/weread-shelf/api-key.txt')
  }

  hasKey() {
    try { this.key(); return true } catch { return false }
  }

  async call(apiName, params = {}) {
    const key = this.key()
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(new Error('微信读书请求超时')), 25_000)
    try {
      const response = await fetch(GATEWAY, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ api_name: apiName, ...params, skill_version: SKILL_VERSION }),
        signal: controller.signal,
      })
      const raw = await response.text()
      let payload
      try { payload = JSON.parse(raw) } catch { throw new Error(`微信读书返回非 JSON：${raw.slice(0, 180)}`) }
      if (!response.ok) throw new Error(`微信读书 HTTP ${response.status}`)
      if (payload?.upgrade_info?.message) {
        // 服务端说明本次回包依然有效，仅提示版本落后；不抛错，避免整页书架变成"暂时没拉到"
        console.warn(`[dsh-weread-shelf] 微信读书 Skill 版本提示：${payload.upgrade_info.message}`)
      }
      if (payload?.errcode !== undefined && Number(payload.errcode) !== 0) {
        throw new Error(payload.errmsg || payload.error || `微信读书接口错误 ${payload.errcode}`)
      }
      return payload
    } finally {
      clearTimeout(timer)
    }
  }

  #cached(key, ttl = this.ttlMs) {
    const hit = this.cache.get(key)
    if (!hit) return null
    if (Date.now() - hit.at > ttl) { this.cache.delete(key); return null }
    return hit.value
  }

  /** Normalized personal shelf. */
  async shelf({ refresh = false } = {}) {
    if (!refresh) {
      const hit = this.#cached('shelf')
      if (hit) return { ...hit, cached: true }
    }
    const payload = await this.call('/shelf/sync')
    const books = Array.isArray(payload.books) ? payload.books.map(normalizeBook).filter(book => book.bookId && book.title) : []
    const albums = Array.isArray(payload.albums) ? payload.albums.map(normalizeAlbum).filter(book => book.bookId && book.title) : []
    const mp = payload.mp?.book ? { ...normalizeBook(payload.mp.book), kind: 'articles', author: '微信读书' } : null
    const sorted = [...books].sort((a, b) => Number(b.isTop) - Number(a.isTop) || b.readUpdateTime - a.readUpdateTime)
    const byId = new Map([...books, ...albums].map(book => [book.bookId, book]))
    const groups = (Array.isArray(payload.archive) ? payload.archive : [])
      .map(group => {
        const ebookIds = Array.isArray(group.bookIds) ? group.bookIds.map(String) : []
        const albumIds = Array.isArray(group.albumIds) ? group.albumIds.map(String) : []
        const presentBookIds = ebookIds.filter(id => byId.has(id))
        const presentAlbumIds = albumIds.filter(id => byId.has(id))
        return {
          name: text(group.name),
          bookIds: presentBookIds,
          albumIds: presentAlbumIds,
          count: presentBookIds.length + presentAlbumIds.length,
        }
      })
      .filter(group => group.name && group.count > 0)
    const groupedIds = new Set(groups.flatMap(group => [...group.bookIds, ...group.albumIds]))
    const ungrouped = [...books, ...albums].filter(book => !groupedIds.has(book.bookId))
    const result = {
      books: sorted,
      albums,
      mp,
      groups,
      ungrouped,
      archive: groups.map(group => group.name),
      counts: {
        books: books.length,
        albums: albums.length,
        articles: mp ? 1 : 0,
        total: books.length + albums.length + (mp ? 1 : 0),
        groups: groups.length,
      },
      updatedAt: new Date().toISOString(),
      cached: false,
    }
    this.cache.set('shelf', { at: Date.now(), value: result })
    return result
  }

  /** Book details plus progress, chapter count, highlights and reviews. */
  async book(bookId) {
    const id = String(bookId ?? '').trim()
    if (!id) throw new Error('缺少 bookId')
    const hit = this.#cached(`book:${id}`, 2 * 60_000)
    if (hit) return { ...hit, cached: true }
    const [infoResult, progressResult, chapterResult, markResult, reviewResult] = await Promise.allSettled([
      this.call('/book/info', { bookId: id }),
      this.call('/book/getprogress', { bookId: id }),
      this.call('/book/chapterinfo', { bookId: id }),
      this.call('/book/bookmarklist', { bookId: id }),
      this.call('/review/list/mine', { bookid: id, count: 20 }),
    ])
    if (infoResult.status !== 'fulfilled') throw infoResult.reason
    const info = infoResult.value ?? {}
    const progress = progressResult.status === 'fulfilled' ? progressResult.value : {}
    const chapters = chapterResult.status === 'fulfilled' ? (chapterResult.value.chapters ?? []) : []
    const marks = markResult.status === 'fulfilled' ? (markResult.value.updated ?? []) : []
    const chapterMap = new Map((markResult.status === 'fulfilled' ? (markResult.value.chapters ?? []) : []).map(chapter => [String(chapter.chapterUid), text(chapter.title)]))
    const reviews = reviewResult.status === 'fulfilled' ? (reviewResult.value.reviews ?? []) : []
    const progressBook = progress?.book ?? {}
    const currentChapter = chapters.find(chapter => String(chapter.chapterUid) === String(progressBook.chapterUid))
    const result = {
      bookId: id,
      title: text(info.title),
      author: text(info.author),
      translator: text(info.translator),
      cover: text(info.cover),
      intro: text(info.intro),
      category: text(info.category),
      publisher: text(info.publisher),
      publishTime: text(info.publishTime),
      isbn: text(info.isbn),
      wordCount: num(info.wordCount),
      rating: num(info.newRating),
      ratingCount: num(info.newRatingCount),
      readerLink: text(info.readerLink),
      deepLink: text(info.deepLink),
      progress: {
        percent: Math.max(0, Math.min(100, num(progressBook.progress))),
        readingSeconds: num(progressBook.readingTime) || num(progressBook.recordReadingTime),
        listeningSeconds: num(progressBook.ttsTime),
        updateTime: num(progressBook.updateTime),
        currentChapter: text(currentChapter?.title),
        isStarted: Boolean(progressBook.isStartReading),
        isFinished: num(progressBook.progress) === 100,
      },
      chapters: {
        count: chapters.length,
        current: text(currentChapter?.title),
      },
      notes: {
        highlights: marks.slice(0, 6).map(mark => ({
          text: text(mark.markText),
          chapter: chapterMap.get(String(mark.chapterUid)) ?? '',
          createTime: num(mark.createTime),
        })).filter(mark => mark.text),
        reviews: reviews.slice(0, 4).map(item => {
          const review = item.review ?? {}
          return {
            content: text(review.content),
            abstract: text(review.abstract),
            chapter: text(review.chapterName),
            createTime: num(review.createTime),
          }
        }).filter(review => review.content),
        reviewTotal: reviewResult.status === 'fulfilled' ? num(reviewResult.value.totalCount) : 0,
        highlightTotal: marks.length,
      },
      cached: false,
    }
    this.cache.set(`book:${id}`, { at: Date.now(), value: result })
    return result
  }

  /** Personal reading statistics for a natural period. */
  async readStats(mode = 'monthly') {
    const allowed = new Set(['weekly', 'monthly', 'annually', 'overall'])
    const period = allowed.has(mode) ? mode : 'monthly'
    const cacheKey = `stats:${period}`
    const hit = this.#cached(cacheKey)
    if (hit) return { ...hit, cached: true }
    const payload = await this.call('/readdata/detail', { mode: period })
    const readLongest = (Array.isArray(payload.readLongest) ? payload.readLongest : [])
      .map(row => {
        const book = row.book ?? {}
        const album = row.albumInfo ?? {}
        return {
          title: text(book.title || album.name),
          author: text(book.author || album.authorName),
          cover: text(book.cover || album.cover),
          bookId: String(book.bookId || album.albumId || ''),
          readTime: num(row.readTime),
          tags: Array.isArray(row.tags) ? row.tags.map(text).filter(Boolean) : [],
          kind: book.bookId ? 'ebook' : 'album',
        }
      })
      .filter(item => item.title && item.readTime > 0)
    const result = {
      mode: period,
      baseTime: num(payload.baseTime),
      totalReadTime: num(payload.totalReadTime),
      readDays: num(payload.readDays),
      dayAverageReadTime: num(payload.dayAverageReadTime),
      compare: typeof payload.compare === 'number' ? payload.compare : null,
      readTimes: payload.readTimes && typeof payload.readTimes === 'object' ? payload.readTimes : {},
      readStat: (Array.isArray(payload.readStat) ? payload.readStat : [])
        .map(item => ({ stat: text(item.stat), counts: text(item.counts) }))
        .filter(item => item.stat),
      readLongest,
      preferCategory: (Array.isArray(payload.preferCategory) ? payload.preferCategory : [])
        .map(item => ({ title: text(item.categoryTitle), readingTime: num(item.readingTime) }))
        .filter(item => item.title && item.readingTime > 0),
      preferTime: Array.isArray(payload.preferTime) ? payload.preferTime.map(num) : [],
      cached: false,
    }
    this.cache.set(cacheKey, { at: Date.now(), value: result })
    return result
  }

  /** Store search, normalized to a flat book list. */
  async search(keyword) {
    const query = String(keyword ?? '').trim()
    if (!query) return { query, items: [] }
    const payload = await this.call('/store/search', { keyword: query, scope: 10, count: 12 })
    const items = []
    const seen = new Set()
    for (const group of Array.isArray(payload.results) ? payload.results : []) {
      for (const row of Array.isArray(group.books) ? group.books : []) {
        const info = row.bookInfo ?? row
        const book = normalizeBook(info)
        if (!book.bookId || !book.title || seen.has(book.bookId)) continue
        seen.add(book.bookId)
        book.readingCount = num(row.readingCount)
        book.rating = num(row.newRating)
        book.ratingCount = num(row.newRatingCount)
        items.push(book)
      }
    }
    return { query, items: items.slice(0, 12) }
  }
}
