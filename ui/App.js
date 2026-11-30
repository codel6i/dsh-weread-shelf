import { computed, defineComponent, h, nextTick, onMounted, ref, watch } from 'vue'
import { ElButton, ElMessage, ElProgress, ElTag } from 'element-plus'
import {
  ArrowRight, ArrowUp, Check, Collection, CollectionTag, DataLine,
  Folder, FolderAdd, Headset, Loading, MagicStick,
  Notebook, Reading, Refresh, Search, Star,
} from '@element-plus/icons-vue'

const API = '/api/weread'

function status(book) {
  if (book.finishReading) return { text: '已读完', type: 'success' }
  if (book.readUpdateTime) return { text: '在读', type: 'primary' }
  return { text: '未开始', type: 'info' }
}

function text(value, fallback = '') { return String(value ?? '').trim() || fallback }

function duration(seconds, compact = false) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  if (compact) return hours ? `${hours}小时${minutes ? `${minutes}分` : ''}` : `${minutes}分钟`
  if (hours) return `${hours} 小时 ${minutes} 分钟`
  if (minutes) return `${minutes} 分钟`
  return `${total} 秒`
}

async function request(url, options) {
  const response = await fetch(url, options)
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || !payload.ok) throw new Error(payload.error?.message || `HTTP ${response.status}`)
  return payload.data
}

const Cover = defineComponent({
  props: { book: { type: Object, required: true }, size: { type: String, default: '' } },
  setup(props) {
    const failed = ref(false)
    watch(() => props.book.cover, () => { failed.value = false })
    return () => h('div', { class: ['book-cover', props.size], key: props.book.bookId },
      props.book.cover && !failed.value
        ? h('img', { src: props.book.cover, alt: props.book.title, loading: 'lazy', referrerPolicy: 'no-referrer', onError: () => { failed.value = true } })
        : h('div', { class: 'cover-fallback' }, [h('span', props.book.title || '未命名'), h('small', '微信读书')]))
  },
})

const Icon = defineComponent({
  props: { name: { type: String, required: true }, size: { type: Number, default: 17 } },
  setup(props) {
    const icons = { ArrowRight, ArrowUp, Check, Collection, CollectionTag, DataLine, Folder, FolderAdd, Headset, Loading, MagicStick, Notebook, Reading, Refresh, Search, Star }
    return () => h('span', { class: 'ui-icon', style: { width: `${props.size}px`, height: `${props.size}px` } }, [h(icons[props.name] || BookIcon, { style: { width: `${props.size}px`, height: `${props.size}px` } })])
  },
})

const BookIcon = Reading

export default defineComponent({
  name: 'WeReadShelf',
  components: { Cover, Icon },
  setup() {
    const shelf = ref(null)
    const loading = ref(true)
    const syncing = ref(false)
    const error = ref('')
    const activeTab = ref('all')
    const groupFilter = ref('all')
    const query = ref('')
    const selectedId = ref('')
    const detail = ref(null)
    const detailLoading = ref(false)
    const detailOpen = ref(false)
    const assistantOpen = ref(true)
    const question = ref('')
    const asking = ref(false)
    const messages = ref([])
    const chatBody = ref(null)
    const stats = ref(null)
    const statsOpen = ref(false)
    const statsMode = ref('monthly')
    const statsLoading = ref(false)
    const statsError = ref('')

    const allBooks = computed(() => [...(shelf.value?.books || []), ...(shelf.value?.albums || [])])
    const selected = computed(() => allBooks.value.find(book => book.bookId === selectedId.value) || null)
    const counts = computed(() => shelf.value?.counts || { total: 0, books: 0, albums: 0, articles: 0, groups: 0 })
    const bookMap = computed(() => new Map(allBooks.value.map(book => [book.bookId, book])))
    const groupCards = computed(() => {
      const cards = (shelf.value?.groups || []).map(group => ({
        key: group.name, label: group.name, count: group.count,
        items: [...group.bookIds, ...group.albumIds].map(id => bookMap.value.get(id)).filter(Boolean),
      }))
      const ungrouped = shelf.value?.ungrouped || []
      if (ungrouped.length) cards.push({ key: 'ungrouped', label: '未分组', count: ungrouped.length, items: ungrouped })
      return cards
    })
    const visibleGroupCards = computed(() => {
      const needle = query.value.trim().toLowerCase()
      if (!needle) return groupCards.value
      return groupCards.value.filter(group =>
        String(group.label || '').toLowerCase().includes(needle)
        || group.items.some(book => `${book.title || ''} ${book.author || ''}`.toLowerCase().includes(needle)))
    })
    const sections = computed(() => {
      if (!shelf.value || activeTab.value === 'groups') return []
      const needle = query.value.trim().toLowerCase()
      const filter = book => {
        if (needle && !`${book.title} ${book.author} ${book.category}`.toLowerCase().includes(needle)) return false
        if (activeTab.value === 'reading' && book.finishReading) return false
        if (activeTab.value === 'audio' && !book.trackCount && !(shelf.value.albums || []).some(album => album.bookId === book.bookId)) return false
        return true
      }
      if (activeTab.value === 'audio') {
        const items = (shelf.value.albums || []).filter(filter)
        return items.length ? [{ key: 'audio', label: '有声书与专辑', items }] : []
      }
      let items
      let label = activeTab.value === 'reading' ? '正在阅读' : '全部书籍'
      if (groupFilter.value === 'ungrouped') {
        items = (shelf.value.ungrouped || []).filter(filter)
        label = '未分组'
      } else if (groupFilter.value !== 'all') {
        const group = (shelf.value.groups || []).find(item => item.name === groupFilter.value)
        items = group ? [...group.bookIds, ...group.albumIds].map(id => bookMap.value.get(id)).filter(Boolean).filter(filter) : []
        label = group?.name || '书籍'
      } else {
        items = allBooks.value.filter(filter)
      }
      items = [...items].sort((a, b) => (b.readUpdateTime || 0) - (a.readUpdateTime || 0))
      return items.length ? [{ key: groupFilter.value, label, items }] : []
    })
    const recentBooks = computed(() => [...allBooks.value].sort((a, b) => (b.readUpdateTime || 0) - (a.readUpdateTime || 0)).slice(0, 3))
    const readingBooks = computed(() => allBooks.value.filter(book => !book.finishReading && book.readUpdateTime).length)

    async function load(refresh = false) {
      error.value = ''
      if (refresh) syncing.value = true
      else loading.value = true
      try {
        const data = await request(`${API}/shelf${refresh ? '?refresh=1' : ''}`)
        shelf.value = data
        selectedId.value = selectedId.value || data.books?.[0]?.bookId || data.albums?.[0]?.bookId || ''
        if (refresh) ElMessage.success('书架已同步，最新阅读进度已更新')
      } catch (cause) {
        error.value = cause instanceof Error ? cause.message : String(cause)
      } finally {
        loading.value = false
        syncing.value = false
      }
    }

    async function loadStats(mode = statsMode.value) {
      statsMode.value = mode
      statsLoading.value = true
      statsError.value = ''
      try {
        const data = await request(`${API}/stats?mode=${encodeURIComponent(mode)}`)
        stats.value = data.stats
      } catch (cause) {
        statsError.value = cause instanceof Error ? cause.message : String(cause)
      } finally {
        statsLoading.value = false
      }
    }

    function openStats() {
      detailOpen.value = false
      statsOpen.value = true
      if (!stats.value || stats.value.mode !== statsMode.value) loadStats(statsMode.value)
    }

    async function choose(book, open = true) {
      selectedId.value = book.bookId
      if (open) detailOpen.value = true
    }

    watch(selectedId, async id => {
      detail.value = null
      if (!id) return
      detailLoading.value = true
      try {
        const data = await request(`${API}/book/${encodeURIComponent(id)}`)
        if (selectedId.value === id) detail.value = data
      } catch (cause) {
        if (selectedId.value === id) error.value = cause instanceof Error ? cause.message : String(cause)
      } finally {
        if (selectedId.value === id) detailLoading.value = false
      }
    }, { immediate: true })

    function openBook() {
      const url = detail.value?.readerLink || detail.value?.deepLink
      if (url) window.open(url, '_blank', 'noopener')
    }

    function openGroup(key) { groupFilter.value = key; activeTab.value = 'all' }
    function clearFilters() { activeTab.value = 'all'; groupFilter.value = 'all'; query.value = '' }

    async function ask() {
      const content = question.value.trim()
      if (!content || asking.value) return
      question.value = ''
      messages.value.push({ role: 'user', text: content })
      asking.value = true
      await nextTick()
      chatBody.value?.scrollTo({ top: chatBody.value.scrollHeight, behavior: 'smooth' })
      try {
        const response = await request(`${API}/ask`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: content, bookId: selectedId.value || undefined }),
        })
        messages.value.push({ role: 'assistant', text: response.answer })
      } catch (cause) {
        messages.value.push({ role: 'assistant', text: `暂时无法回答：${cause instanceof Error ? cause.message : String(cause)}` })
      } finally {
        asking.value = false
        await nextTick()
        chatBody.value?.scrollTo({ top: chatBody.value.scrollHeight, behavior: 'smooth' })
      }
    }

    function renderBook(book) {
      return h('article', { class: ['book-card', { selected: selectedId.value === book.bookId }], key: book.bookId, onClick: () => choose(book) },
        h('div', { class: 'book-cover-wrap' }, [
          h(Cover, { book }),
          book.isTop ? h('span', { class: 'book-pin' }, [h(Icon, { name: 'Star', size: 11 }), '置顶']) : null,
          h('div', { class: 'book-hover' }, [h('span', '查看书籍'), h(Icon, { name: 'ArrowRight', size: 15 })]),
        ]),
        h('div', { class: 'book-info' }, [
          h('h3', { title: book.title }, text(book.title, '未命名')),
          h('p', { class: 'book-author' }, text(book.author, '未知作者')),
          h('div', { class: 'book-meta' }, [
            h('span', { class: ['status-dot', `status-${status(book).type}`] }),
            h(ElTag, { size: 'small', type: status(book).type, effect: 'plain' }, () => status(book).text),
            book.trackCount ? h('span', { class: 'track-count' }, `${book.trackCount} 集`) : null,
          ]),
        ]))
    }

    function renderGroup(group) {
      const books = group.items.slice(0, 4)
      return h('button', { class: 'group-card', key: group.key, onClick: () => openGroup(group.key) }, [
        h('div', { class: ['group-collage', { single: books.length === 1 }] }, books.map(book => h(Cover, { book, key: book.bookId }))),
        h('div', { class: 'group-card-title' }, [h('span', group.label), h(Icon, { name: 'ArrowRight', size: 15 })]),
        h('span', { class: 'group-card-count' }, `${group.count} 本书`),
      ])
    }

    function renderDetail() {
      const book = selected.value
      const data = detail.value
      if (!book) return h('div', { class: 'detail-empty' }, [h(Icon, { name: 'Notebook', size: 30 }), h('p', '选一本书，查看阅读进度和笔记')])
      return h('div', { class: 'detail-inner' }, [
        h('div', { class: 'detail-top' }, [h(Cover, { book, size: 'detail-cover' }), h('div', { class: 'detail-title' }, [h('h2', data?.title || book.title), h('p', data?.author || book.author), h('div', { class: 'detail-tags' }, [h('span', data?.category || book.category || '微信读书'), data?.rating ? h('span', `评分 ${(Number(data.rating) / 10).toFixed(1)}`) : null])])]),
        detailLoading.value ? h('div', { class: 'detail-loading' }, [h(Icon, { name: 'Loading', size: 20 }), '正在读取书籍详情…']) : h('div', [
          h('div', { class: 'progress-heading' }, [h('span', '阅读进度'), h('strong', `${data?.progress?.percent || 0}%`)]),
          h(ElProgress, { percentage: Math.min(100, data?.progress?.percent || 0), showText: false, strokeWidth: 5, color: 'var(--wrs-accent)' }),
          h('div', { class: 'detail-stats' }, [
            h('div', [h('strong', data?.chapters?.count || '—'), h('span', '章节')]),
            data?.progress?.readingSeconds ? h('div', [h('strong', duration(data.progress.readingSeconds, true)), h('span', '阅读时长')]) : null,
            h('div', [h('strong', data?.notes?.highlightTotal || 0), h('span', '划线')]),
            h('div', [h('strong', data?.notes?.reviewTotal || 0), h('span', '想法')]),
          ]),
          h('p', { class: 'detail-intro' }, data?.intro || '这本书暂时没有简介。'),
          (data?.readerLink || data?.deepLink) ? h(ElButton, { class: 'primary-button wide', type: 'primary', onClick: openBook }, () => ['继续阅读', h(Icon, { name: 'ArrowRight', size: 15 })]) : null,
          data?.notes?.highlights?.length ? h('div', { class: 'notes-block' }, [h('h3', '最近划线'), ...data.notes.highlights.slice(0, 3).map((note, index) => h('blockquote', { key: index }, note.text))]) : null,
        ]),
      ])
    }

    function renderStats() {
      const data = stats.value
      const modes = [['weekly', '本周'], ['monthly', '本月'], ['annually', '今年'], ['overall', '全部']]
      const modeLabel = modes.find(([value]) => value === statsMode.value)?.[1] || '本月'
      const metric = (value, label) => h('div', { class: 'stats-metric', key: label }, [h('strong', value), h('span', label)])
      const statMap = new Map((data?.readStat || []).map(item => [item.stat, item.counts]))
      const trend = Object.entries(data?.readTimes || {})
        .sort(([left], [right]) => Number(left) - Number(right))
        .slice(-14)
      const trendMax = Math.max(1, ...trend.map(([, seconds]) => Number(seconds) || 0))
      const showInitialLoading = statsLoading.value && !data
      return h('div', { class: 'stats-inner' }, [
        h('div', { class: 'stats-heading' }, [
          h('div', { class: 'eyebrow' }, [h('span', { class: 'eyebrow-dot' }), 'READING STATS']),
          h('h2', '阅读统计'),
          h('p', '你的阅读时间与偏好'),
        ]),
        h('div', { class: 'stats-tabs', role: 'tablist' }, [
          ...modes.map(([value, label]) =>
            h('button', {
              key: value,
              type: 'button',
              class: ['stats-tab', { active: statsMode.value === value }],
              role: 'tab',
              onClick: event => { event.preventDefault(); event.stopPropagation(); loadStats(value) },
            }, label)),
          statsLoading.value && data ? h('span', { class: 'stats-tab-status' }, '更新中…') : null,
        ]),
        showInitialLoading
          ? h('div', { class: 'stats-loading' }, [h(Icon, { name: 'Loading', size: 20 }), '正在读取阅读统计…'])
          : statsError.value && !data
            ? h('div', { class: 'stats-error' }, [h('span', statsError.value), h('button', { type: 'button', onClick: () => loadStats(statsMode.value) }, '重试')])
            : data
              ? [
                h('div', { class: 'stats-total' }, [
                  h('div', { class: 'stats-total-copy' }, [h('span', { class: 'stats-label' }, `${modeLabel}阅读时长`), h('strong', duration(data.totalReadTime))]),
                  data.compare !== null ? h('span', { class: ['stats-compare', { up: data.compare >= 0 }] }, `${data.compare >= 0 ? '+' : ''}${Math.round(data.compare * 100)}%`) : null,
                  h('p', `阅读 ${data.readDays} 天 · 自然日均 ${duration(data.dayAverageReadTime)}`),
                ]),
                h('div', { class: 'stats-metrics' }, [
                  metric(data.readDays, '阅读天数'),
                  metric(statMap.get('读过') || '—', '读过'),
                  metric(statMap.get('读完') || '—', '读完'),
                  metric(statMap.get('笔记') || '—', '笔记'),
                ]),
                trend.length ? h('div', { class: 'stats-section' }, [
                  h('h3', '阅读趋势'),
                  h('div', { class: 'stats-chart' }, trend.map(([timestamp, seconds]) => h('i', {
                    key: timestamp,
                    class: Number(seconds) ? '' : 'empty',
                    style: { height: `${Math.max(5, Math.round((Number(seconds) / trendMax) * 100))}%` },
                    title: `${new Date(Number(timestamp) * 1000).toLocaleDateString('zh-CN')} · ${duration(seconds)}`,
                  }))),
                ]) : null,
                data.readLongest.length ? h('div', { class: 'stats-section' }, [
                  h('h3', '读得最多'),
                  h('div', { class: 'stats-book-list' }, data.readLongest.slice(0, 3).map(row => h('div', { class: 'stats-book', key: `${row.kind}-${row.bookId}-${row.title}` }, [
                    h(Cover, { book: { ...row, cover: row.cover }, size: 'stats-cover' }),
                    h('div', { class: 'stats-book-copy' }, [h('strong', row.title), h('span', row.author || '未知作者'), h('small', row.tags.length ? row.tags.join(' · ') : (row.kind === 'album' ? '有声书' : '电子书'))]),
                    h('b', duration(row.readTime, true)),
                  ]))),
                ]) : null,
                data.preferCategory.length ? h('div', { class: 'stats-section' }, [
                  h('h3', '阅读偏好'),
                  h('div', { class: 'stats-preferences' }, data.preferCategory.slice(0, 5).map(item => h('div', { class: 'stats-preference', key: item.title }, [
                    h('span', item.title),
                    h('i', [h('em', { style: { width: `${Math.max(8, Math.round((item.readingTime / data.preferCategory[0].readingTime) * 100))}%` } })]),
                    h('small', duration(item.readingTime, true)),
                  ]))),
                ]) : null,
                statsError.value ? h('div', { class: 'stats-inline-error' }, statsError.value) : null,
              ]
              : h('div', { class: 'stats-loading' }, '暂无阅读数据'),
      ])
    }

    function renderAssistant() {
      const recent = recentBooks.value[0]
      return h('aside', { class: 'assistant-panel' }, [
        h('div', { class: 'assistant-head' }, [
          h('div', { class: 'assistant-avatar' }, [h(Icon, { name: 'MagicStick', size: 18 })]),
          h('div', [h('h2', '书架助手'), h('p', '了解你的每一本收藏')]),
          h('button', { class: 'icon-button close-assistant', title: '收起助手', onClick: () => { assistantOpen.value = false } }, '×'),
        ]),
        h('div', { class: 'chat-body', ref: chatBody }, [
          h('div', { class: 'assistant-message intro' }, [h('p', `你好，我是你的阅读伙伴。书架里有 ${counts.value.total} 个条目，${readingBooks.value} 本正在阅读。`), recent ? h('p', ['最近在读 ', h('strong', `《${recent.title}》`), '，想让我帮你安排接下来的阅读吗？']) : null]),
          messages.value.map((message, index) => h('div', { class: ['chat-row', message.role], key: index }, [
            message.role === 'assistant' ? h('span', { class: 'chat-avatar' }, [h(Icon, { name: 'MagicStick', size: 12 })]) : null,
            h('div', { class: ['chat-message', message.role] }, message.text),
          ])),
          asking.value ? h('div', { class: 'chat-message assistant thinking' }, [h('i'), h('i'), h('i')]) : null,
        ]),
        h('div', { class: 'assistant-prompts' }, ['接下来读哪本？', '整理这本书的笔记'].map(prompt => h('button', { key: prompt, onClick: () => { question.value = prompt; ask() } }, prompt))),
        h('div', { class: 'assistant-composer' }, [
          h('textarea', { value: question.value, rows: 1, placeholder: '问问你的书架…', onInput: event => { question.value = event.target.value }, onKeydown: event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); ask() } } }),
          h('button', { class: 'send-button', disabled: asking.value || !question.value.trim(), title: '发送', onClick: ask }, [h(Icon, { name: 'ArrowUp', size: 16 })]),
        ]),
        h('p', { class: 'assistant-footnote' }, '回答基于你的微信读书书架与笔记'),
      ])
    }

    onMounted(() => { load(); loadStats() })
    return () => h('section', { class: 'wrs-page' }, [
      h('header', { class: 'page-header' }, [
        h('div', { class: 'header-copy' }, [
          h('div', { class: 'eyebrow' }, [h('span', { class: 'eyebrow-dot' }), 'WEREAD LIBRARY']),
          h('h1', ['我的书架', h('span', { class: 'header-book-icon' }, [h(Icon, { name: 'Collection', size: 22 })])]),
          h('p', '把阅读，留在此刻。'),
        ]),
        h('div', { class: 'header-actions' }, [
          h(ElButton, { class: 'outline-button', onClick: openStats }, () => [h(Icon, { name: 'DataLine', size: 15 }), '阅读统计']),
          h(ElButton, { class: 'outline-button', loading: syncing.value, onClick: () => load(true) }, () => [h(Icon, { name: 'Refresh', size: 15 }), syncing.value ? '同步中' : '同步书架']),
          h(ElButton, { class: ['assistant-toggle', { active: assistantOpen.value }], onClick: () => { assistantOpen.value = !assistantOpen.value } }, () => [h(Icon, { name: 'MagicStick', size: 16 }), '书架助手']),
        ]),
      ]),
      h('div', { class: 'library-stats' }, [
        h('div', { class: 'stat-item' }, [h('span', { class: 'stat-icon books' }, [h(Icon, { name: 'Collection', size: 18 })]), h('div', [h('strong', counts.value.total), h('span', '全部藏书')])]),
        h('div', { class: 'stat-divider' }),
        h('div', { class: 'stat-item' }, [h('span', { class: 'stat-icon reading' }, [h(Icon, { name: 'Reading', size: 18 })]), h('div', [h('strong', readingBooks.value), h('span', '正在阅读')])]),
        h('div', { class: 'stat-divider' }),
        h('div', { class: 'stat-item stat-clickable', title: '查看阅读统计', onClick: openStats }, [
          h('span', { class: 'stat-icon stats' }, [h(Icon, { name: 'DataLine', size: 18 })]),
          h('div', [h('strong', stats.value ? duration(stats.value.totalReadTime, true) : '—'), h('span', '本月阅读')]),
        ]),
        h('div', { class: 'stat-divider' }),
        h('div', { class: 'stat-item' }, [h('span', { class: 'stat-icon albums' }, [h(Icon, { name: 'Headset', size: 18 })]), h('div', [h('strong', counts.value.albums), h('span', '有声专辑')])]),
        h('div', { class: 'stat-divider' }),
        h('div', { class: 'stat-item' }, [h('span', { class: 'stat-icon groups' }, [h(Icon, { name: 'CollectionTag', size: 18 })]), h('div', [h('strong', counts.value.groups), h('span', '书籍分组')])]),
        h('div', { class: 'library-note' }, [h(Icon, { name: 'Check', size: 13 }), '阅读数据已与微信读书同步']),
      ]),
      h('div', { class: 'library-toolbar' }, [
        h('div', { class: 'tabs', role: 'tablist' }, [
          ['all', '全部书籍', 'Collection'], ['groups', '分组', 'Folder'], ['reading', '在读', 'Reading'], ['audio', '有声书', 'Headset'],
        ].map(([value, label, icon]) => h('button', { class: ['tab', { active: activeTab.value === value }], role: 'tab', onClick: () => { activeTab.value = value; groupFilter.value = 'all' } }, [h(Icon, { name: icon, size: 15 }), label]))),
        h('label', { class: 'search-box' }, [h(Icon, { name: 'Search', size: 16 }), h('input', { type: 'search', value: query.value, placeholder: '搜索书名、作者或分类', onInput: event => { query.value = event.target.value } }), query.value ? h('button', { onClick: () => { query.value = '' } }, '×') : null]),
      ]),
      error.value ? h('div', { class: 'error-banner' }, [h('span', error.value), h('button', { onClick: () => load() }, '重试')]) : null,
      h('div', { class: ['content-layout', { 'assistant-closed': !assistantOpen.value }] }, [
        h('main', { class: 'library-content' }, [
          loading.value ? h('div', { class: 'book-grid' }, Array.from({ length: 12 }, (_, index) => h('div', { class: 'book-skeleton', key: index }, [h('div'), h('span'), h('small')])) )
            : activeTab.value === 'groups' ? h('div', { class: 'groups-view' }, [
              h('div', { class: 'section-heading' }, [h('div', [h('h2', '按分组整理阅读'), h('p', '把每一类兴趣，放在一起')]), h('span', `${visibleGroupCards.value.length} 个分组`)]),
              visibleGroupCards.value.length ? h('div', { class: 'group-grid' }, [...visibleGroupCards.value.map(renderGroup), h('button', { class: 'group-add', title: '请在微信读书中管理书架分组' }, [h('span', [h(Icon, { name: 'FolderAdd', size: 25 })]), h('strong', '新建分组'), h('small', '在微信读书中管理')])]) : h('div', { class: 'empty-state' }, [h(Icon, { name: 'Folder', size: 35 }), h('h3', query.value ? '没有找到相关分组' : '还没有书籍分组'), h('p', query.value ? '换个关键词，或清空搜索后再看看。' : '在微信读书中创建分组后，这里会自动同步。')]),
            ])
              : sections.value.length ? h('div', { class: 'book-sections' }, sections.value.map(section => h('section', { key: section.key }, [h('div', { class: 'section-heading' }, [
                h('div', [h('h2', section.label), h('p', `${section.items.length} 本书`)]),
                groupFilter.value !== 'all' ? h('button', { class: 'text-button', onClick: () => { groupFilter.value = 'all'; query.value = '' } }, ['返回全部书籍', h(Icon, { name: 'ArrowRight', size: 13 })]) : h('span', { class: 'section-count' }, '按最近阅读排序'),
              ]), h('div', { class: 'book-grid' }, section.items.map(renderBook))])))
                : h('div', { class: 'empty-state' }, [
                  h(Icon, { name: 'Search', size: 35 }),
                  h('h3', query.value ? '没有找到相关书籍' : groupFilter.value !== 'all' ? '这个分组还没有书籍' : '书架还是空的'),
                  h('p', query.value ? '换个关键词，或清空筛选后再看看。' : groupFilter.value !== 'all' ? '清空筛选后可以回到全部书籍。' : '在微信读书中添加书籍后，点击「同步书架」。'),
                  (query.value || groupFilter.value !== 'all') ? h('button', { class: 'outline-button', onClick: clearFilters }, '清空筛选') : null,
                ]),
        ]),
        assistantOpen.value ? renderAssistant() : null,
      ]),
      h('footer', { class: 'page-footer' }, [h('span', [h(Icon, { name: 'Notebook', size: 13 }), '数据来自微信读书 · 只读']), h('span', `${allBooks.value.length} 本藏书，陪你慢慢读`)]),
      h('div', { class: ['detail-backdrop', { open: detailOpen.value }], onClick: () => { detailOpen.value = false } }),
      h('aside', { class: ['detail-drawer', { open: detailOpen.value }] }, [h('button', { class: 'drawer-close', title: '关闭详情', onClick: () => { detailOpen.value = false } }, '×'), renderDetail()]),
      h('div', { class: ['detail-backdrop', 'stats-backdrop', { open: statsOpen.value }], onClick: () => { statsOpen.value = false } }),
      h('aside', { class: ['detail-drawer', 'stats-drawer', { open: statsOpen.value }] }, [h('button', { class: 'drawer-close', title: '关闭阅读统计', onClick: () => { statsOpen.value = false } }, '×'), renderStats()]),
    ])
  },
})
