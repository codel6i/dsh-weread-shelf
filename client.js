/**
 * WeRead Shelf — browser half.
 *
 * A dedicated DSH main-panel page with a cover grid, shelf filters and a
 * book-aware assistant panel. The Host owns the WeRead key and API calls.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-weread-shelf',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useState } = React
    const NS = 'wereadShelf'

    const zh = {
      panel: '书架',
      subtitle: '微信读书 · 书架、进度与笔记',
      title: '我的书架',
      'count.total': '{count} 个条目',
      'count.books': '{count} 本电子书',
      'count.albums': '{count} 个专辑',
      'count.articles': '{count} 个文章收藏',
      'count.groups': '{count} 个分组',
      'groups.all': '全部分组',
      'groups.ungrouped': '未分组',
      'groups.books': '{count} 本',
      'groups.tab': '分组',
      'groups.add': '新建分组',
      'groups.addHint': '请在微信读书中管理书架分组',
      scan: '扫描书架',
      scanning: '同步中…',
      all: '全部书籍',
      reading: '在读',
      audio: '有声书',
      searchPlaceholder: '搜索书名、作者或分类…',
      loading: '正在读取书架…',
      empty: '书架还是空的',
      emptyHint: '在微信读书中添加书籍后，回到这里点击「扫描书架」。',
      noMatch: '没有匹配的书',
      noMatchHint: '换一个书名、作者或分类试试。',
      noAudio: '暂无有声书',
      noAudioHint: '微信读书中的专辑/有声书会显示在这里。',
      error: '书架暂时没拉到',
      retry: '重试',
      untitled: '未命名',
      unknownAuthor: '未知作者',
      progress: '阅读进度',
      finished: '已读完',
      readingNow: '在读',
      unread: '未开始',
      chapters: '章节',
      notes: '笔记',
      rating: '评分',
      open: '打开阅读',
      details: '查看详情',
      assistant: '书架助手',
      assistantSub: '基于你的微信读书书架',
      chat: '对话',
      episodes: '{count} 集',
      assistantDone: '书架已同步',
      assistantGreeting: '你的书架共有 {total} 个条目：{books} 本电子书、{albums} 个专辑、{articles} 个文章收藏。最近阅读《{recent}》。选中一本书，我可以继续看它的进度、简介和笔记。',
      assistantTip: '可以问我：接下来读哪本？这本书我读到哪了？有什么笔记？',
      assistantEmpty: '书架同步后，我可以基于书架和书籍详情回答问题。',
      askPlaceholder: '问问书架助手…',
      send: '发送',
      thinking: '思考中…',
      bookDetail: '书籍详情',
      recent: '最近阅读',
      noNotes: '这本书还没有可导出的笔记。',
      highlights: '划线',
      reviews: '想法',
      top: '置顶',
      articles: '文章收藏',
      errorKey: '微信读书 API Key 未配置，请先在 DSH 中配置 weread skill。',
      noSelection: '从左边选一本书，查看详情和笔记。',
      powered: '数据来自微信读书 · 只读',
    }

    const en = {
      panel: 'Shelf',
      subtitle: 'WeRead · shelf, progress and notes',
      title: 'My shelf',
      'count.total': '{count} entries',
      'count.books': '{count} ebooks',
      'count.albums': '{count} albums',
      'count.articles': '{count} article collections',
      'count.groups': '{count} groups',
      'groups.all': 'All groups',
      'groups.ungrouped': 'Ungrouped',
      'groups.books': '{count} books',
      'groups.tab': 'Groups',
      'groups.add': 'New group',
      'groups.addHint': 'Manage shelf groups in WeRead',
      scan: 'Scan shelf',
      scanning: 'Syncing…',
      all: 'All books',
      reading: 'Reading',
      audio: 'Audiobooks',
      searchPlaceholder: 'Search title, author or category…',
      loading: 'Loading shelf…',
      empty: 'Your shelf is empty',
      emptyHint: 'Add books in WeRead, then come back and scan the shelf.',
      noMatch: 'No matching book',
      noMatchHint: 'Try another title, author or category.',
      noAudio: 'No audiobooks',
      noAudioHint: 'Albums and audiobooks from WeRead appear here.',
      error: 'Shelf is unavailable',
      retry: 'Retry',
      untitled: 'Untitled',
      unknownAuthor: 'Unknown author',
      progress: 'Progress',
      finished: 'Finished',
      readingNow: 'Reading',
      unread: 'Not started',
      chapters: 'Chapters',
      notes: 'Notes',
      rating: 'Rating',
      open: 'Open reader',
      details: 'Details',
      assistant: 'Shelf assistant',
      assistantSub: 'Grounded in your WeRead shelf',
      chat: 'Chat',
      episodes: '{count} episodes',
      assistantDone: 'Shelf synced',
      assistantGreeting: 'Your shelf has {total} entries: {books} ebooks, {albums} albums and {articles} article collections. Recently read “{recent}”. Pick a book and I can look at its progress, intro and notes.',
      assistantTip: 'Try: what should I read next? How far am I in this book? Show my notes.',
      assistantEmpty: 'Once the shelf is synced, I can answer from your books and details.',
      askPlaceholder: 'Ask the shelf assistant…',
      send: 'Send',
      thinking: 'Thinking…',
      bookDetail: 'Book details',
      recent: 'Recently read',
      noNotes: 'No exportable notes for this book yet.',
      highlights: 'Highlights',
      reviews: 'Thoughts',
      top: 'Pinned',
      articles: 'Article collection',
      errorKey: 'WeRead API key is not configured. Configure the weread skill in DSH first.',
      noSelection: 'Pick a book on the left to see details and notes.',
      powered: 'Read-only data from WeRead',
    }

    const STYLE = `
.wrs-page{display:flex;flex-direction:column;height:100%;min-height:0;padding:20px 24px 18px;box-sizing:border-box;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base)}
.wrs-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex:none}
.wrs-title-row{display:flex;align-items:center;gap:10px;min-width:0}
.wrs-title{margin:0;font-size:27px;font-weight:600;letter-spacing:-.03em;line-height:34px}
.wrs-count{display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:5px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:10px;font-weight:500;white-space:nowrap}
.wrs-sub{margin:4px 0 0;color:var(--dsw-alias-label-secondary);font-size:11px;opacity:.8}
.wrs-head-actions{display:flex;align-items:center;gap:8px;flex:none}
.wrs-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:30px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;cursor:pointer;white-space:nowrap}
.wrs-btn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.wrs-btn-primary{background:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base)}
.wrs-btn-primary:hover{opacity:.9;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base)}
.wrs-btn:disabled{opacity:.45;cursor:default}
.wrs-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex:none;margin:17px 0 16px}
.wrs-tabs{display:flex;align-items:center;gap:4px}
.wrs-tab{height:27px;padding:0 10px;border:0.5px solid transparent;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;cursor:pointer}
.wrs-tab:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.wrs-tab-active{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary);font-weight:500}
.wrs-search{display:flex;align-items:center;gap:7px;width:250px;max-width:42%;height:29px;padding:0 9px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary)}
.wrs-search input{flex:1;min-width:0;height:100%;border:0;outline:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:11px}
.wrs-search input::placeholder{color:var(--dsw-alias-label-secondary);opacity:.7}
.wrs-body{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:16px;flex:1;min-height:0}
.wrs-shelf{min-width:0;min-height:0;overflow:auto;padding:2px 4px 20px 0;scrollbar-gutter:stable}
.wrs-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px 16px}
.wrs-book{display:flex;flex-direction:column;min-width:0;padding:0;border:0;background:transparent;color:inherit;text-align:left;font:inherit;cursor:pointer;border-radius:8px}
.wrs-book:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:3px}
.wrs-cover{position:relative;width:100%;aspect-ratio:3/4;overflow:hidden;border-radius:8px;background:var(--dsw-alias-bg-layer-2);box-shadow:0 5px 13px color-mix(in srgb,var(--dsw-alias-label-primary) 13%,transparent),0 1px 2px color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);transition:transform .16s ease,box-shadow .16s ease}
.wrs-book:hover .wrs-cover{transform:translateY(-3px);box-shadow:0 9px 20px color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent),0 2px 4px color-mix(in srgb,var(--dsw-alias-label-primary) 9%,transparent)}
.wrs-book-active .wrs-cover{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.wrs-cover img{display:block;width:100%;height:100%;object-fit:cover}
.wrs-cover-fallback{display:flex;align-items:center;justify-content:center;width:100%;height:100%;padding:16px;box-sizing:border-box;background:linear-gradient(145deg,color-mix(in srgb,var(--dsw-alias-brand-primary) 20%,var(--dsw-alias-bg-layer-2)),var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-primary);font-size:13px;font-weight:600;line-height:1.35;text-align:center;word-break:break-word}
.wrs-book-title{margin:8px 0 0;overflow:hidden;color:var(--dsw-alias-label-primary);font-size:12px;font-weight:500;line-height:17px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.wrs-book-author{margin:3px 0 0;overflow:hidden;color:var(--dsw-alias-label-secondary);font-size:10px;line-height:14px;white-space:nowrap;text-overflow:ellipsis;opacity:.75}
.wrs-book-foot{display:flex;align-items:center;gap:5px;margin-top:4px;min-height:13px;color:var(--dsw-alias-label-secondary);font-size:9px;opacity:.75}
.wrs-pill{display:inline-flex;align-items:center;height:15px;padding:0 4px;border-radius:3px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:8px;white-space:nowrap}
.wrs-pill-top{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}
.wrs-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:280px;padding:40px 20px;text-align:center;color:var(--dsw-alias-label-secondary)}
.wrs-empty-icon{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:12px;background:var(--dsw-alias-bg-layer-2);margin-bottom:9px;color:var(--dsw-alias-label-secondary)}
.wrs-empty-title{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.wrs-empty-hint{max-width:320px;margin-top:4px;font-size:11px;line-height:18px}
.wrs-skeleton{height:235px;border-radius:8px;background:linear-gradient(90deg,var(--dsw-alias-bg-layer-2) 25%,var(--dsw-alias-bg-layer-1) 37%,var(--dsw-alias-bg-layer-2) 63%);background-size:400% 100%;animation:wrs-shimmer 1.4s ease infinite}
@keyframes wrs-shimmer{0%{background-position:100% 50%}100%{background-position:0 50%}}
.wrs-error{display:flex;align-items:center;gap:8px;margin:8px 0 14px;padding:8px 10px;border:0.5px solid var(--dsw-alias-state-error-primary);border-radius:7px;color:var(--dsw-alias-state-error-primary);font-size:11px}
.wrs-error button{margin-left:auto;border:0;background:transparent;color:inherit;font:inherit;font-size:11px;cursor:pointer;text-decoration:underline}
.wrs-assistant{display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden;border:0.5px solid var(--dsw-alias-border-l1);border-radius:11px;background:var(--dsw-alias-bg-layer-1)}
.wrs-assistant-head{display:flex;align-items:center;gap:8px;flex:none;padding:12px 13px 10px;border-bottom:0.5px solid var(--dsw-alias-border-l1)}
.wrs-avatar{display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:7px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 15%,transparent);color:var(--dsw-alias-brand-primary);flex:none}
.wrs-assistant-name{font-size:12px;font-weight:600;line-height:16px}
.wrs-assistant-sub{margin-top:1px;color:var(--dsw-alias-label-secondary);font-size:9px;opacity:.75}
.wrs-assistant-tools{margin-left:auto;display:flex;gap:4px}
.wrs-assistant-tab{border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:9px;cursor:pointer;padding:2px 3px}
.wrs-assistant-tab-active{color:var(--dsw-alias-label-primary);font-weight:500}
.wrs-assistant-scroll{flex:1;min-height:0;overflow:auto;padding:12px 12px 6px;scrollbar-gutter:stable}
.wrs-msg{display:flex;flex-direction:column;gap:4px;margin-bottom:10px}
.wrs-msg-user{align-items:flex-end}
.wrs-bubble{max-width:92%;padding:8px 10px;border-radius:8px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:17px;white-space:pre-wrap;word-break:break-word}
.wrs-bubble-assistant{background:var(--dsw-alias-bg-layer-2);border-bottom-left-radius:3px}
.wrs-bubble-user{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);border-bottom-right-radius:3px}
.wrs-msg-meta{color:var(--dsw-alias-label-secondary);font-size:8px;opacity:.65}
.wrs-detail{margin:3px 0 12px;padding:8px 9px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base)}
.wrs-detail-top{display:flex;gap:8px;align-items:flex-start}
.wrs-detail-cover{width:43px;height:57px;flex:none;border-radius:4px;overflow:hidden;background:var(--dsw-alias-bg-layer-2)}
.wrs-detail-cover img{width:100%;height:100%;object-fit:cover}
.wrs-detail-title{font-size:11px;font-weight:600;line-height:15px}
.wrs-detail-author{margin-top:2px;color:var(--dsw-alias-label-secondary);font-size:9px;line-height:13px}
.wrs-detail-meta{display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;color:var(--dsw-alias-label-secondary);font-size:8px;opacity:.8}
.wrs-progress{margin-top:9px}
.wrs-progress-label{display:flex;justify-content:space-between;color:var(--dsw-alias-label-secondary);font-size:8px}
.wrs-progress-track{height:4px;margin-top:3px;border-radius:2px;overflow:hidden;background:var(--dsw-alias-bg-layer-2)}
.wrs-progress-fill{height:100%;background:var(--dsw-alias-brand-primary);border-radius:2px}
.wrs-detail-intro{margin-top:7px;color:var(--dsw-alias-label-secondary);font-size:9px;line-height:14px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.wrs-detail-actions{display:flex;gap:5px;margin-top:8px}
.wrs-detail-actions .wrs-btn{height:24px;padding:0 7px;font-size:9px}
.wrs-notes{margin-top:8px;border-top:0.5px solid var(--dsw-alias-border-l1);padding-top:7px}
.wrs-note{display:flex;flex-direction:column;gap:2px;margin:5px 0;color:var(--dsw-alias-label-secondary);font-size:9px;line-height:13px}
.wrs-note-text{border-left:2px solid var(--dsw-alias-border-l2);padding-left:6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.wrs-composer{flex:none;padding:8px 10px 10px;border-top:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.wrs-composer-box{display:flex;align-items:flex-end;gap:6px;padding:4px 4px 4px 8px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base)}
.wrs-composer textarea{flex:1;min-width:0;min-height:24px;max-height:70px;padding:4px 0;border:0;outline:0;resize:none;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:10px;line-height:16px}
.wrs-composer textarea::placeholder{color:var(--dsw-alias-label-secondary);opacity:.65}
.wrs-send{display:flex;align-items:center;justify-content:center;width:24px;height:24px;border:0;border-radius:6px;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);cursor:pointer;flex:none}
.wrs-send:disabled{opacity:.35;cursor:default}
.wrs-composer-hint{margin-top:5px;color:var(--dsw-alias-label-secondary);font-size:8px;line-height:13px;opacity:.65}
.wrs-source{flex:none;padding:0 2px 2px;color:var(--dsw-alias-label-secondary);font-size:8px;text-align:right;opacity:.55}
@media (max-width:1050px){.wrs-body{grid-template-columns:minmax(0,1fr) 320px}.wrs-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:780px){.wrs-page{padding:16px 16px 12px}.wrs-body{grid-template-columns:minmax(0,1fr)}.wrs-assistant{min-height:360px;max-height:48vh}.wrs-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.wrs-toolbar{align-items:flex-start;flex-direction:column}.wrs-search{width:100%;max-width:none}.wrs-title{font-size:24px}}
@media (max-width:520px){.wrs-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.wrs-head{align-items:flex-start;flex-direction:column}.wrs-head-actions{width:100%}}
/* Typography follows the DSH content font-size setting; covers stay compact. */
.wrs-page{font-size:var(--dsh-content-font-size,14px)}
.wrs-btn{font-size:.86em}
.wrs-title{font-size:1.9em;line-height:1.3em}
.wrs-count{font-size:.8em}
.wrs-sub{font-size:.85em;line-height:1.4em}
.wrs-tab{font-size:.92em}
.wrs-search input{font-size:.9em}
.wrs-book-title{font-size:1em;line-height:1.35em}
.wrs-book-author{font-size:.86em;line-height:1.3em}
.wrs-book-foot{font-size:.74em}
.wrs-pill{font-size:.68em}
.wrs-assistant-name{font-size:1em}
.wrs-assistant-sub{font-size:.76em}
.wrs-assistant-tab{font-size:.76em}
.wrs-bubble{font-size:.94em;line-height:1.55em}
.wrs-msg-meta{font-size:.66em}
.wrs-detail-title{font-size:1em;line-height:1.3em}
.wrs-detail-author{font-size:.82em}
.wrs-detail-meta{font-size:.68em}
.wrs-progress-label{font-size:.68em}
.wrs-detail-intro{font-size:.82em;line-height:1.5em}
.wrs-detail-actions .wrs-btn{font-size:.72em}
.wrs-note{font-size:.72em;line-height:1.35em}
.wrs-composer textarea{font-size:.9em;line-height:1.5em}
.wrs-composer-hint{font-size:.66em;line-height:1.45em}
.wrs-source{font-size:.64em}
.wrs-empty-title{font-size:1em}
.wrs-empty-hint{font-size:.84em;line-height:1.55em}
.wrs-error{font-size:.84em}
.wrs-error button{font-size:1em}
.wrs-cover-fallback{font-size:.92em;line-height:1.35em}
.wrs-body{grid-template-columns:minmax(0,1fr) 500px}
.wrs-group-cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:22px 18px;max-width:1100px;padding:7px 4px 22px}
.wrs-group-card{display:flex;flex-direction:column;min-width:0;padding:0;border:0;background:transparent;color:inherit;text-align:left;font:inherit;cursor:pointer;border-radius:8px}
.wrs-group-card:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:3px}
.wrs-group-collage{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:3px;width:100%;aspect-ratio:3/4;padding:7px;box-sizing:border-box;overflow:hidden;border-radius:8px;background:var(--dsw-alias-bg-layer-2);box-shadow:0 5px 13px color-mix(in srgb,var(--dsw-alias-label-primary) 12%,transparent),0 1px 2px color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent);transition:transform .16s ease,box-shadow .16s ease}
.wrs-group-card:hover .wrs-group-collage{transform:translateY(-3px);box-shadow:0 9px 20px color-mix(in srgb,var(--dsw-alias-label-primary) 17%,transparent),0 2px 4px color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent)}
.wrs-group-collage-single{display:flex;padding:0}
.wrs-group-collage-single .wrs-collage-cell{flex:1;width:100%;height:100%}
.wrs-collage-cell{min-width:0;min-height:0;overflow:hidden;border-radius:2px;background:var(--dsw-alias-bg-layer-1)}
.wrs-collage-cover{width:100%;height:100%;aspect-ratio:auto!important;border-radius:2px!important;box-shadow:none!important}
.wrs-collage-cover .wrs-cover-fallback{padding:7px;font-size:.78em;line-height:1.3em}
.wrs-group-card-label{margin:9px 0 0;overflow:hidden;color:var(--dsw-alias-label-primary);font-size:1em;font-weight:500;line-height:1.4em;white-space:nowrap;text-overflow:ellipsis}
.wrs-group-card-count{margin:3px 0 0;color:var(--dsw-alias-label-secondary);font-size:.78em;line-height:1.3em;opacity:.75}
.wrs-group-add{cursor:default}
.wrs-group-add-box{display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:3/4;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 65%,transparent);color:var(--dsw-alias-label-secondary);box-sizing:border-box}
.wrs-group-add .wrs-group-card-label{color:var(--dsw-alias-label-secondary);font-weight:400}
.wrs-groupbar{display:flex;align-items:center;gap:6px;flex:none;overflow:auto;margin:-5px 0 13px;padding:0 1px 2px;scrollbar-width:thin}
.wrs-groupchip{display:inline-flex;align-items:center;gap:5px;flex:none;height:26px;padding:0 9px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:.8em;cursor:pointer;white-space:nowrap}
.wrs-groupchip:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.wrs-groupchip-active{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent);font-weight:500}
.wrs-groupchip-count{color:var(--dsw-alias-label-secondary);font-size:.8em;opacity:.7}
.wrs-groupchip-active .wrs-groupchip-count{color:var(--dsw-alias-brand-primary);opacity:.8}
.wrs-sections{display:flex;flex-direction:column;gap:18px}
.wrs-group-head{display:flex;align-items:baseline;gap:7px;margin:0 0 9px}
.wrs-group-title{margin:0;color:var(--dsw-alias-label-primary);font-size:.96em;font-weight:600;line-height:1.35em}
.wrs-group-count{color:var(--dsw-alias-label-secondary);font-size:.76em;opacity:.7}
.wrs-grid{grid-template-columns:repeat(6,minmax(0,1fr))}
@media (max-width:1500px){.wrs-body{grid-template-columns:minmax(0,1fr) 440px}.wrs-grid{grid-template-columns:repeat(5,minmax(0,1fr))}}
@media (max-width:1200px){.wrs-body{grid-template-columns:minmax(0,1fr) 360px}.wrs-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.wrs-group-cards{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media (max-width:900px){.wrs-body{grid-template-columns:minmax(0,1fr)}.wrs-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.wrs-group-cards{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:600px){.wrs-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.wrs-group-cards{grid-template-columns:repeat(2,minmax(0,1fr))}}
`

    function fill(template, params) {
      return String(template).replace(/\{(\w+)\}/g, (match, key) => params[key] === undefined ? match : String(params[key]))
    }

    function fmtRating(value) {
      const n = Number(value) || 0
      if (n <= 0) return '—'
      return (n / 10).toFixed(1)
    }

    function statusText(book, t) {
      if (book.finishReading) return t('finished')
      if (book.readUpdateTime) return t('readingNow')
      return t('unread')
    }

    function Icon({ name, size = 15 }) {
      const paths = {
        book: [h('path', { key: 'a', d: 'M4 5.5h9.5L18 10v8.5H4v-13Z' }), h('path', { key: 'b', d: 'M13.5 5.5V10H18M7 12.5h7M7 15.5h5' })],
        search: [h('circle', { key: 'a', cx: 11, cy: 11, r: 6.5 }), h('path', { key: 'b', d: 'm16 16 4.5 4.5' })],
        refresh: [h('path', { key: 'a', d: 'M20 11a8 8 0 1 0-2.3 5.7' }), h('path', { key: 'b', d: 'M20 4v7h-7' })],
        send: [h('path', { key: 'a', d: 'm4 12 16-8-5 16-3.5-6.5L4 12Z' })],
        close: [h('path', { key: 'a', d: 'm6 6 12 12M18 6 6 18' })],
        external: [h('path', { key: 'a', d: 'M14 4h6v6M20 4l-9 9' }), h('path', { key: 'b', d: 'M18 14v5H5V6h5' })],
        spark: [h('path', { key: 'a', d: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z' })],
        plus: [h('path', { key: 'a', d: 'M12 5v14M5 12h14' })],
      }
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { display: 'block', flex: 'none' } }, paths[name] ?? paths.book)
    }

    function PanelIcon({ size = 18 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h('path', { d: 'M4 5.5c0-.8.7-1.5 1.5-1.5h5.2c.7 0 1.4.3 1.9.8L14 6h4.5c.8 0 1.5.7 1.5 1.5v10c0 .8-.7 1.5-1.5 1.5h-13C4.7 19 4 18.3 4 17.5v-12Z', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round' }),
        h('path', { d: 'M7 10.5h10M7 13.5h7', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }))
    }

    function Button({ children, primary, icon, onClick, disabled, title }) {
      return h('button', { type: 'button', className: `wrs-btn${primary ? ' wrs-btn-primary' : ''}`, onClick, disabled, title, 'aria-label': typeof children === 'string' ? children : title },
        icon ? h(Icon, { name: icon, size: 12 }) : null, children ? h('span', null, children) : null)
    }

    function Cover({ book, className = '' }) {
      return h('div', { className: `wrs-cover ${className}` },
        book.cover
          ? h('img', { src: book.cover, alt: book.title || '', loading: 'lazy', referrerPolicy: 'no-referrer' })
          : h('div', { className: 'wrs-cover-fallback' }, book.title || '?'))
    }

    function BookCard({ book, active, onClick, t }) {
      return h('button', { type: 'button', className: `wrs-book${active ? ' wrs-book-active' : ''}`, onClick },
        h(Cover, { book }),
        h('div', { className: 'wrs-book-title' }, book.title || t('untitled')),
        h('div', { className: 'wrs-book-author' }, book.author || t('unknownAuthor')),
        h('div', { className: 'wrs-book-foot' },
          book.isTop ? h('span', { className: 'wrs-pill wrs-pill-top' }, t('top')) : null,
          h('span', null, statusText(book, t)),
          book.trackCount ? h('span', { className: 'wrs-pill' }, fill(t('episodes'), { count: book.trackCount })) : null))
    }

    function GroupCard({ group, onClick, t }) {
      const covers = group.items.slice(0, 4)
      return h('button', { type: 'button', className: 'wrs-group-card', onClick },
        h('div', { className: `wrs-group-collage${covers.length === 1 ? ' wrs-group-collage-single' : ''}` },
          covers.map(book => h('div', { key: book.bookId, className: 'wrs-collage-cell' }, h(Cover, { book, className: 'wrs-collage-cover' })))),
        h('div', { className: 'wrs-group-card-label' }, group.label),
        h('div', { className: 'wrs-group-card-count' }, fill(t('groups.books'), { count: group.count })))
    }

    function GroupAddCard({ t }) {
      return h('div', { className: 'wrs-group-card wrs-group-add', title: t('groups.addHint'), 'aria-label': t('groups.add') },
        h('div', { className: 'wrs-group-add-box' }, h(Icon, { name: 'plus', size: 26 })),
        h('div', { className: 'wrs-group-card-label' }, t('groups.add')))
    }

    function SkeletonGrid() {
      return h('div', { className: 'wrs-grid' }, [0, 1, 2, 3, 4, 5, 6, 7].map(index => h('div', { key: index, className: 'wrs-skeleton' })))
    }

    function Empty({ icon = 'book', title, hint }) {
      return h('div', { className: 'wrs-empty' },
        h('div', { className: 'wrs-empty-icon' }, h(Icon, { name: icon, size: 22 })),
        h('div', { className: 'wrs-empty-title' }, title),
        hint ? h('div', { className: 'wrs-empty-hint' }, hint) : null)
    }

    function AssistantPanel({ t, shelf, selected, detail, detailLoading, messages, question, onQuestion, onAsk, asking }) {
      const recent = [...(shelf?.books ?? [])].sort((a, b) => b.readUpdateTime - a.readUpdateTime)[0]
      const greeting = shelf ? fill(t('assistantGreeting'), {
        total: shelf.counts?.total ?? 0,
        books: shelf.counts?.books ?? 0,
        albums: shelf.counts?.albums ?? 0,
        articles: shelf.counts?.articles ?? 0,
        recent: recent?.title ?? '—',
      }) : ''
      return h('aside', { className: 'wrs-assistant', 'aria-label': t('assistant') },
        h('div', { className: 'wrs-assistant-head' },
          h('div', { className: 'wrs-avatar' }, h(Icon, { name: 'spark', size: 14 })),
          h('div', null, h('div', { className: 'wrs-assistant-name' }, t('assistant')), h('div', { className: 'wrs-assistant-sub' }, t('assistantSub'))),
          h('div', { className: 'wrs-assistant-tools' }, h('span', { className: 'wrs-assistant-tab wrs-assistant-tab-active' }, t('chat')))),
        h('div', { className: 'wrs-assistant-scroll' },
          shelf ? h('div', { className: 'wrs-msg' },
            h('div', { className: 'wrs-bubble wrs-bubble-assistant' }, greeting),
            h('div', { className: 'wrs-msg-meta' }, t('assistantDone'))) : h('div', { className: 'wrs-msg' }, h('div', { className: 'wrs-bubble wrs-bubble-assistant' }, t('assistantEmpty'))),
          selected ? h('div', { className: 'wrs-detail' },
            h('div', { className: 'wrs-detail-top' },
              h(SelectedCover, { book: selected }),
              h('div', null,
                h('div', { className: 'wrs-detail-title' }, detail?.title || selected.title || t('untitled')),
                h('div', { className: 'wrs-detail-author' }, detail?.author || selected.author || t('unknownAuthor')),
                h('div', { className: 'wrs-detail-meta' },
                  detail?.category ? h('span', { className: 'wrs-pill' }, detail.category) : null,
                  detail?.rating ? h('span', null, `${t('rating')} ${fmtRating(detail.rating)}`) : null,
                  detail?.chapters?.count ? h('span', null, `${detail.chapters.count} ${t('chapters')}`) : null))),
            detailLoading ? h('div', { className: 'wrs-detail-intro' }, t('loading'))
              : detail ? h('div', null,
                  h('div', { className: 'wrs-progress' },
                    h('div', { className: 'wrs-progress-label' }, h('span', null, t('progress')), h('span', null, `${detail.progress?.percent ?? 0}%`)),
                    h('div', { className: 'wrs-progress-track' }, h('div', { className: 'wrs-progress-fill', style: { width: `${Math.max(0, Math.min(100, detail.progress?.percent ?? 0))}%` } }))),
                  h('div', { className: 'wrs-detail-intro' }, detail.intro || t('noSelection')),
                  h('div', { className: 'wrs-detail-actions' },
                    detail.readerLink || detail.deepLink ? h(Button, { primary: true, icon: 'external', onClick: () => window.open(detail.readerLink || detail.deepLink, '_blank', 'noopener') }, t('open')) : null),
                  detail.notes?.highlights?.length ? h('div', { className: 'wrs-notes' },
                    h('div', { className: 'wrs-msg-meta' }, `${t('highlights')} ${detail.notes.highlightTotal ?? 0} · ${t('reviews')} ${detail.notes.reviewTotal ?? 0}`),
                    detail.notes.highlights.slice(0, 2).map((note, index) => h('div', { key: index, className: 'wrs-note' }, h('div', { className: 'wrs-note-text' }, note.text)))) : null)
              : null) : h('div', { className: 'wrs-msg' }, h('div', { className: 'wrs-bubble wrs-bubble-assistant' }, t('noSelection'))),
          messages.map((message, index) => h('div', { key: index, className: `wrs-msg${message.role === 'user' ? ' wrs-msg-user' : ''}` },
            h('div', { className: `wrs-bubble ${message.role === 'user' ? 'wrs-bubble-user' : 'wrs-bubble-assistant'}` }, message.text))),
          asking ? h('div', { className: 'wrs-msg' }, h('div', { className: 'wrs-bubble wrs-bubble-assistant' }, t('thinking'))) : null),
        h('div', { className: 'wrs-composer' },
          h('div', { className: 'wrs-composer-box' },
            h('textarea', {
              value: question, placeholder: t('askPlaceholder'), 'aria-label': t('askPlaceholder'), rows: 1,
              onChange: event => onQuestion(event.target.value),
              onKeyDown: event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); onAsk() } },
            }),
            h('button', { type: 'button', className: 'wrs-send', onClick: () => onAsk(), disabled: asking || !question.trim(), 'aria-label': t('send'), title: t('send') }, h(Icon, { name: 'send', size: 13 }))),
          h('div', { className: 'wrs-composer-hint' }, t('assistantTip'))),
        h('div', { className: 'wrs-source' }, t('powered')))
    }

    function SelectedCover({ book }) {
      return h('div', { className: 'wrs-detail-cover' }, book.cover ? h('img', { src: book.cover, alt: book.title || '', loading: 'lazy', referrerPolicy: 'no-referrer' }) : h('div', { className: 'wrs-cover-fallback' }, book.title || '?'))
    }

    function ShelfPage({ t }) {
      const [shelf, setShelf] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [tab, setTab] = useState('groups')
      const [groupFilter, setGroupFilter] = useState('all')
      const [query, setQuery] = useState('')
      const [selectedId, setSelectedId] = useState('')
      const [detail, setDetail] = useState(null)
      const [detailLoading, setDetailLoading] = useState(false)
      const [messages, setMessages] = useState([])
      const [question, setQuestion] = useState('')
      const [asking, setAsking] = useState(false)

      const loadShelf = useCallback(async (refresh = false) => {
        setLoading(true)
        setError('')
        try {
          const response = await fetch(`/api/weread/shelf${refresh ? '?refresh=1' : ''}`)
          const payload = await response.json()
          if (!payload.ok) throw new Error(payload.error?.message || 'shelf unavailable')
          setShelf(payload.data)
          setSelectedId(prev => prev || payload.data.books?.[0]?.bookId || payload.data.albums?.[0]?.bookId || '')
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : String(cause))
        } finally { setLoading(false) }
      }, [])

      useEffect(() => { void loadShelf(false) }, [loadShelf])

      useEffect(() => {
        if (!selectedId) return undefined
        let active = true
        setDetail(null)
        setDetailLoading(true)
        fetch(`/api/weread/book/${encodeURIComponent(selectedId)}`)
          .then(response => response.json())
          .then(payload => { if (active && payload.ok) setDetail(payload.data) })
          .catch(() => {})
          .finally(() => { if (active) setDetailLoading(false) })
        return () => { active = false }
      }, [selectedId])

      const sections = useMemo(() => {
        if (!shelf || tab === 'groups') return []
        const needle = query.trim().toLowerCase()
        const visible = book => !needle || `${book.title} ${book.author} ${book.category}`.toLowerCase().includes(needle)
        const reading = book => tab !== 'reading' || !book.finishReading
        const filtered = book => visible(book) && reading(book)
        const byId = new Map([...(shelf.books ?? []), ...(shelf.albums ?? [])].map(book => [book.bookId, book]))
        if (tab === 'audio') {
          const items = (shelf.albums ?? []).filter(filtered)
          return items.length > 0 ? [{ key: 'audio', label: t('audio'), items }] : []
        }
        const groups = shelf.groups ?? []
        if (groups.length === 0) {
          const items = (shelf.books ?? []).filter(filtered)
          return items.length > 0 ? [{ key: 'all', label: t('all'), items }] : []
        }
        const sourceGroups = groupFilter === 'all'
          ? groups
          : groupFilter === 'ungrouped' ? [] : groups.filter(group => group.name === groupFilter)
        const result = sourceGroups.map(group => ({
          key: group.name,
          label: group.name,
          items: [...group.bookIds, ...group.albumIds].map(id => byId.get(id)).filter(Boolean).filter(filtered),
        })).filter(group => group.items.length > 0)
        if (groupFilter === 'all' || groupFilter === 'ungrouped') {
          const ungrouped = (shelf.ungrouped ?? []).filter(filtered)
          if (ungrouped.length > 0) result.push({ key: 'ungrouped', label: t('groups.ungrouped'), items: ungrouped })
        }
        return result
      }, [shelf, tab, query, groupFilter, t])
      const allBooks = sections.flatMap(section => section.items)

      const groupCards = useMemo(() => {
        if (!shelf) return []
        const byId = new Map([...(shelf.books ?? []), ...(shelf.albums ?? [])].map(book => [book.bookId, book]))
        const cards = (shelf.groups ?? []).map(group => ({
          key: group.name,
          label: group.name,
          count: group.count,
          items: [...group.bookIds, ...group.albumIds].map(id => byId.get(id)).filter(Boolean),
        }))
        const ungrouped = shelf.ungrouped ?? []
        if (ungrouped.length > 0) {
          cards.push({
            key: 'ungrouped',
            label: ungrouped.length === 1 ? ungrouped[0].title : t('groups.ungrouped'),
            count: ungrouped.length,
            items: ungrouped,
          })
        }
        return cards
      }, [shelf, t])

      const selected = useMemo(() => {
        if (!shelf) return null
        return [...(shelf.books ?? []), ...(shelf.albums ?? [])].find(book => book.bookId === selectedId) ?? null
      }, [shelf, selectedId])

      const ask = useCallback(async (preset) => {
        const text = String(preset ?? question).trim()
        if (!text || asking) return
        setQuestion('')
        setMessages(prev => [...prev, { role: 'user', text }])
        setAsking(true)
        try {
          const response = await fetch('/api/weread/ask', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: text, bookId: selectedId || undefined }),
          })
          const payload = await response.json()
          if (!payload.ok) throw new Error(payload.error?.message || 'assistant unavailable')
          setMessages(prev => [...prev, { role: 'assistant', text: payload.data.answer }])
        } catch (cause) {
          setMessages(prev => [...prev, { role: 'assistant', text: `${t('error')}：${cause instanceof Error ? cause.message : cause}` }])
        } finally { setAsking(false) }
      }, [asking, question, selectedId, t])

      const counts = shelf?.counts ?? { books: 0, albums: 0, articles: 0, total: 0 }
      return h('section', { className: 'wrs-page', 'aria-label': t('title') },
        h('style', null, STYLE),
        h('header', { className: 'wrs-head' },
          h('div', null,
            h('div', { className: 'wrs-title-row' }, h('h1', { className: 'wrs-title' }, t('title')), h('span', { className: 'wrs-count' }, fill(t('count.total'), { count: counts.total }))),
            h('p', { className: 'wrs-sub' }, shelf
              ? `${fill(t('count.books'), { count: counts.books })} · ${fill(t('count.albums'), { count: counts.albums })} · ${fill(t('count.articles'), { count: counts.articles })} · ${fill(t('count.groups'), { count: counts.groups ?? 0 })}`
              : t('subtitle'))),
          h('div', { className: 'wrs-head-actions' },
            h(Button, { primary: true, icon: 'refresh', onClick: () => { void loadShelf(true) }, disabled: loading }, loading ? t('scanning') : t('scan')))),
        error ? h('div', { className: 'wrs-error' }, h(Icon, { name: 'book', size: 13 }), h('span', null, /API Key/.test(error) ? t('errorKey') : error), h('button', { type: 'button', onClick: () => { void loadShelf(false) } }, t('retry'))) : null,
        h('div', { className: 'wrs-toolbar' },
          h('div', { className: 'wrs-tabs', role: 'tablist' },
            [['groups', t('groups.tab')], ['all', t('all')], ['reading', t('reading')], ['audio', t('audio')]].map(([value, label]) => h('button', {
              key: value, type: 'button', role: 'tab', 'aria-selected': tab === value,
              className: `wrs-tab${tab === value ? ' wrs-tab-active' : ''}`, onClick: () => setTab(value),
            }, label))),
          h('label', { className: 'wrs-search' }, h(Icon, { name: 'search', size: 13 }), h('input', {
            type: 'search', value: query, placeholder: t('searchPlaceholder'), 'aria-label': t('searchPlaceholder'),
            onChange: event => setQuery(event.target.value),
          }))),
        shelf && tab !== 'audio' && tab !== 'groups' && (shelf.groups?.length || shelf.ungrouped?.length) ? h('div', { className: 'wrs-groupbar', role: 'group', 'aria-label': t('groups.all') },
          [
            { id: 'all', label: t('groups.all'), count: (shelf.books?.length ?? 0) + (shelf.albums?.length ?? 0) },
            ...(shelf.groups ?? []).map(group => ({ id: group.name, label: group.name, count: group.count })),
            ...((shelf.ungrouped?.length ?? 0) > 0 ? [{ id: 'ungrouped', label: t('groups.ungrouped'), count: shelf.ungrouped.length }] : []),
          ].map(group => h('button', {
            key: group.id, type: 'button', className: `wrs-groupchip${groupFilter === group.id ? ' wrs-groupchip-active' : ''}`,
            'aria-pressed': groupFilter === group.id, onClick: () => setGroupFilter(group.id),
          }, h('span', null, group.label), h('span', { className: 'wrs-groupchip-count' }, fill(t('groups.books'), { count: group.count }))))) : null,
        h('div', { className: 'wrs-body' },
          h('div', { className: 'wrs-shelf' },
            loading ? h(SkeletonGrid, null)
              : !shelf ? h(Empty, { icon: 'book', title: t('error'), hint: t('emptyHint') })
                : tab === 'groups' ? (groupCards.length === 0
                    ? h(Empty, { icon: 'book', title: t('empty'), hint: t('emptyHint') })
                    : h('div', { className: 'wrs-group-cards' },
                        groupCards.map(group => h(GroupCard, {
                          key: group.key, group, t,
                          onClick: () => { setGroupFilter(group.key); setTab('all') },
                        })),
                        h(GroupAddCard, { t })))
                : allBooks.length === 0 ? h(Empty, {
                    icon: 'book',
                    title: tab === 'audio' ? t('noAudio') : query ? t('noMatch') : t('empty'),
                    hint: tab === 'audio' ? t('noAudioHint') : query ? t('noMatchHint') : t('emptyHint'),
                  })
                : h('div', { className: 'wrs-sections' }, sections.map(section => h('section', { key: section.key, className: 'wrs-group' },
                    h('div', { className: 'wrs-group-head' },
                      h('h2', { className: 'wrs-group-title' }, section.label),
                      h('span', { className: 'wrs-group-count' }, fill(t('groups.books'), { count: section.items.length }))),
                    h('div', { className: 'wrs-grid' }, section.items.map(book => h(BookCard, { key: book.bookId, book, active: book.bookId === selectedId, onClick: () => setSelectedId(book.bookId), t }))))))),
          h(AssistantPanel, {
            t, shelf, selected, detail, detailLoading, messages, question,
            onQuestion: setQuestion, onAsk: ask, asking,
          })))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'weread-shelf: locale')
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: 'weread-shelf',
          inject: () => ({ t: ctx.locale.bind(NS) }),
        }, ShelfPage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: 'weread-shelf', order: 30,
          label: () => ctx.locale.bind(NS)('panel'),
        }, PanelIcon))
      },
    }
  },
})
