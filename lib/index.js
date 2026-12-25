// 金句馆：输入框「记金句 / 随机一句」、长按回复「收藏金句」、
// 输入框上方每日一句、面板「金句馆」、模型工具 quote_shelf。
// 收藏保存在 $DSH_HOME/dsh-go/dsh-go-quote-shelf.state.json，导出到手机下载目录。
import { createRequire } from 'node:module'
import {
  CATS, LIBRARY, MAX_TEXT, addQuote, dayLabel, exportQuotes, findQuote, formatQuote,
  fromMessage, loadQuotes, pickDaily, randomOf, removeQuote, searchQuotes, undoRemove,
} from './quotes.js'

export const name = 'dsh-go-quote-shelf'

// 宿主包（@deepseek-ai/dsh-tools）要从引擎安装目录里解析，插件目录没有 node_modules。
async function loadHostPackage(spec) {
  const anchors = [process.argv[1], '/opt/dsh/node_modules/@deepseek-ai/dsh/lib/bin.js']
    .filter((x) => typeof x === 'string' && x !== '')
  for (const anchor of anchors) {
    try {
      return await import(createRequire(anchor).resolve(spec))
    } catch { /* 换下一个锚点 */ }
  }
  return null
}

const zhOf = (locale) => !String(locale ?? '').startsWith('en')
const tFor = (zh) => (zh ? (a) => a : (_a, b) => b)

function fit(text, max) {
  const chars = [...String(text ?? '')]
  if (chars.length <= max) return chars.join('')
  if (max <= 1) return chars.slice(0, Math.max(max, 0)).join('')
  return `${chars.slice(0, max - 1).join('')}…`
}

const TAG_EN = { 诗词: 'Poetry', 名言: 'Quotes', 现代: 'Modern', 自留: 'Mine' }
const tagLabel = (tag, zh) => (zh ? tag : (TAG_EN[tag] ?? tag))
const oneLine = (text) => String(text ?? '').replace(/\s+/g, ' ').trim()
const SHOW = 20

// 面板分页状态。只在引擎进程内记住，按对话隔离；重启后回到「我的收藏」。
const PANEL_TABS = ['saved', 'shelf', 'manage']
const panelTabs = new Map()
const tabKeyOf = (scope) => (typeof scope?.sessionId === 'string' && scope.sessionId !== '' ? scope.sessionId : '_')
const currentTab = (scope) => {
  const tab = panelTabs.get(tabKeyOf(scope))
  return PANEL_TABS.includes(tab) ? tab : 'saved'
}

function subtitleOf(q, zh) {
  const parts = []
  if (q.author) parts.push(`—— ${q.author}`)
  parts.push(tagLabel(q.tag, zh))
  parts.push(dayLabel(q.at))
  return parts.join(' · ')
}

function panelData(caps) {
  const zh = zhOf(caps?.locale)
  const t = tFor(zh)
  const quotes = loadQuotes().sort((a, b) => b.at - a.at)
  const daily = pickDaily()
  const dailyLine = daily.author ? `${daily.text} —— ${daily.author}` : daily.text

  const savedItems = quotes.length > 0
    ? quotes.slice(0, SHOW).map((q) => ({
      title: fit(oneLine(q.text), 60),
      subtitle: subtitleOf(q, zh),
      trailing: t('插入'),
      icon: 'quote',
      action: { id: 'pick', args: { id: q.id } },
    }))
    : [{
      title: t('还没有收藏', 'Nothing saved yet'),
      subtitle: t('在输入框写一句，点上方「记金句」', 'Write a line, then tap Save quote above'),
      icon: 'quote',
    }]

  const manageItems = quotes.length > 0
    ? quotes.slice(0, SHOW).map((q) => ({
      title: fit(oneLine(q.text), 30),
      subtitle: subtitleOf(q, zh),
      trailing: t('删除'),
      icon: 'delete',
      action: { id: 'remove', args: { id: q.id } },
    }))
    : [{ title: t('没有可管理的条目', 'Nothing to manage'), icon: 'quote' }]

  let savedHint
  if (quotes.length === 0) {
    savedHint = t('在输入框写一句，点上方「记金句」；或长按一条回复选「收藏金句」。')
  } else if (quotes.length > SHOW) {
    savedHint = t(`共 ${quotes.length} 句，这里显示最近 ${SHOW} 句；点一条插入输入框。`, `${quotes.length} saved — showing latest ${SHOW}. Tap one to insert.`)
  } else {
    savedHint = t(`共 ${quotes.length} 句，点一条插入输入框。`, `${quotes.length} saved — tap one to insert.`)
  }

  const libData = {}
  for (const [cat, key] of CATS) {
    libData[key] = LIBRARY.filter((item) => item.cat === cat).map((item) => ({
      title: item.text,
      subtitle: item.author,
      trailing: t('收藏'),
      icon: 'bookmark',
      action: { id: 'save-shelf', args: { id: item.id } },
    }))
  }

  return {
    savedCount: quotes.length,
    savedCaption: quotes.length > 0 ? t(`最近 ${dayLabel(quotes[0].at)}`, `latest ${dayLabel(quotes[0].at)}`) : t('还没有', 'empty'),
    dailyLine,
    savedHint,
    savedItems,
    manageItems,
    ...libData,
  }
}

function buildView(caps, tab) {
  const zh = zhOf(caps?.locale)
  const tabNames = {
    saved: zh ? '我的收藏' : 'Saved',
    shelf: zh ? '名句馆' : 'Library',
    manage: zh ? '管理' : 'Manage',
  }
  const catNames = { 诗词: zh ? '诗词' : 'Poetry', 名言: zh ? '名言' : 'Quotes', 现代: zh ? '现代' : 'Modern' }
  const children = [
    {
      type: 'row',
      children: [
        { type: 'metric', label: zh ? '我的收藏' : 'Saved', value: { $: 'data.savedCount' }, caption: { $: 'data.savedCaption' } },
        { type: 'metric', label: zh ? '名句馆' : 'Library', value: LIBRARY.length, caption: zh ? '可一键收藏' : 'one tap to keep' },
      ],
    },
    {
      type: 'list',
      items: [{
        title: zh ? '今日一句' : 'Quote of the day',
        subtitle: { $: 'data.dailyLine' },
        icon: 'today',
        trailing: zh ? '收藏' : 'Save',
        action: 'save-daily',
      }],
    },
    {
      type: 'callout',
      text: zh
        ? '在输入框写下句子，点上方「记金句」；长按一条回复选「收藏金句」。带「—— 作者」的句子会自动拆出出处。'
        : 'Write a line, then tap Save quote above; long-press a reply to save it. A trailing "—— author" is split off automatically.',
    },
    {
      type: 'options',
      id: 'tab',
      options: PANEL_TABS.map((value) => ({ label: tabNames[value], value })),
      selected: tab,
    },
  ]

  if (tab === 'saved') {
    children.push(
      { type: 'text', text: { $: 'data.savedHint' }, tone: 'muted' },
      { type: 'list', items: { $: 'data.savedItems' } },
      {
        type: 'actions',
        items: [
          { label: zh ? '随机一句' : 'Random', action: 'random', icon: 'quote' },
          { label: zh ? '导出' : 'Export', action: 'export', icon: 'download' },
        ],
      },
    )
  } else if (tab === 'shelf') {
    children.push({ type: 'text', text: zh ? '点右侧「收藏」收进我的金句。' : 'Tap Save to keep one.', tone: 'muted' })
    for (const [cat, key] of CATS) {
      children.push({ type: 'text', text: catNames[cat] })
      children.push({ type: 'list', items: { $: `data.${key}` } })
    }
  } else {
    children.push(
      {
        type: 'text',
        text: zh ? '点右侧「删除」移除一句；删错了可用下方「撤销删除」找回。' : 'Tap Delete to remove one; Undo below restores it.',
        tone: 'muted',
      },
      { type: 'list', items: { $: 'data.manageItems' } },
      {
        type: 'actions',
        items: [
          { label: zh ? '撤销删除' : 'Undo', action: 'undo', icon: 'refresh' },
          { label: zh ? '导出' : 'Export', action: 'export', icon: 'download' },
        ],
      },
    )
  }

  return {
    v: 1,
    type: 'stack',
    title: zh ? '金句馆' : 'Quote shelf',
    children,
  }
}

export function apply(ctx) {
  const stripTicks = new Set()
  const refreshStrip = () => {
    for (const tick of stripTicks) {
      try { tick() } catch { /* 状态条画不出来不影响收藏 */ }
    }
  }

  ctx.inject(['dshGo'], (ctx) => {
    // ── 输入框胶囊：记金句（优先输入框，其次剪贴板）──
    ctx.dshGo.on('save-draft', (scope, event) => {
      const zh = zhOf(event?.locale)
      const t = tFor(zh)
      const draft = String(scope?.draft ?? '').trim()
      const clipboard = String(scope?.clipboard ?? '').trim()
      const raw = draft || clipboard
      if (raw === '') return { toast: t('先在输入框写一句，或复制一句') }
      let result
      try {
        result = addQuote({ text: raw })
      } catch {
        return { toast: t('读写金句文件失败了') }
      }
      if (!result.ok) {
        return { toast: result.reason === 'long' ? t(`太长了，最多 ${MAX_TEXT} 字`) : t('没读到句子') }
      }
      refreshStrip()
      if (result.duplicate) return { toast: t('这句已经在金句库里了'), refresh: 'library' }
      const tag = tagLabel(result.quote.tag, zh)
      return { toast: t(`已收藏 · ${tag}`, `Saved · ${tag}`), refresh: 'library' }
    })

    // ── 输入框胶囊：随机一句（优先收藏，空了就从名句馆拿）──
    ctx.dshGo.on('random-quote', (scope, event) => {
      const zh = zhOf(event?.locale)
      const t = tFor(zh)
      const mine = loadQuotes()
      const pick = mine.length > 0 ? randomOf(mine) : randomOf(LIBRARY)
      if (!pick) return { toast: t('金句库还是空的') }
      return {
        insert: formatQuote(pick),
        toast: mine.length > 0 ? t('从收藏里随机一句') : t('收藏还空着，先来句名句'),
      }
    })

    // ── 长按回复：收藏金句 ──
    ctx.dshGo.on('save-message', (scope, event) => {
      const zh = zhOf(event?.locale)
      const t = tFor(zh)
      const message = String(scope?.message ?? '')
      const picked = fromMessage(message)
      if (picked === '') return { toast: t('这条回复里没找到句子') }
      let result
      try {
        result = addQuote({ text: picked })
      } catch {
        return { toast: t('读写金句文件失败了') }
      }
      if (!result.ok) return { toast: result.reason === 'long' ? t(`太长了，最多 ${MAX_TEXT} 字`) : t('这条回复里没找到句子') }
      refreshStrip()
      if (result.duplicate) return { toast: t('这句已经在金句库里了'), refresh: 'library' }
      const tag = tagLabel(result.quote.tag, zh)
      return { toast: t(`已收藏 · ${tag}`, `Saved · ${tag}`), refresh: 'library' }
    })

    // ── 输入框上方：收藏数 + 每日一句 ──
    ctx.dshGo.strip('daily', (scope, emit, caps) => {
      const zh = zhOf(caps?.locale)
      const tick = () => {
        let count = 0
        try { count = loadQuotes().length } catch {}
        const daily = pickDaily()
        const prefix = zh ? `收藏 ${count} · ` : `${count} saved · `
        const room = 24 - [...prefix].length
        const text = room >= 4 ? prefix + fit(daily.text, room) : fit(prefix.trim(), 24)
        emit({ text, icon: 'quote' })
      }
      stripTicks.add(tick)
      tick()
      const timer = setInterval(tick, 60_000)
      return () => {
        stripTicks.delete(tick)
        clearInterval(timer)
      }
    })

    // ── 面板：金句馆 ──
    ctx.dshGo.panel('library', {
      view: (scope, caps) => buildView(caps, currentTab(scope)),
      data: (scope, emit, caps) => {
        try {
          emit(panelData(caps))
        } catch {
          emit({
            savedCount: 0, savedCaption: '', dailyLine: '', savedHint: '',
            savedItems: [], manageItems: [], libShici: [], libMing: [], libModern: [],
          })
        }
        return () => {}
      },
      actions: {
        refresh: () => ({ refresh: true }),

        // 分页切换：只改视图，不碰收藏。
        tab: (scope, event) => {
          const raw = event?.value ?? {}
          let value
          if (raw && typeof raw === 'object') {
            value = Array.isArray(raw.values) ? raw.values[0] : raw.value
          } else {
            value = raw
          }
          panelTabs.set(tabKeyOf(scope), PANEL_TABS.includes(value) ? value : 'saved')
          return { refresh: true }
        },

        pick: (scope, event) => {
          const zh = zhOf(event?.locale)
          const t = tFor(zh)
          const q = findQuote(String(event?.value?.id ?? ''))
          if (!q) return { toast: t('这条已经不在了'), refresh: true }
          return { insert: formatQuote(q), toast: t('已插入输入框') }
        },

        remove: (scope, event) => {
          const zh = zhOf(event?.locale)
          const t = tFor(zh)
          try {
            const gone = removeQuote(String(event?.value?.id ?? ''))
            if (!gone) return { toast: t('这条已经不在了'), refresh: true }
            refreshStrip()
            return { toast: t('已删除，可点「撤销删除」'), refresh: true }
          } catch {
            return { toast: t('删除没成功，读写文件出错') }
          }
        },

        undo: (scope, event) => {
          const zh = zhOf(event?.locale)
          const t = tFor(zh)
          try {
            const back = undoRemove()
            if (!back) return { toast: t('没有可撤销的删除'), refresh: true }
            refreshStrip()
            return { toast: t('已恢复一句'), refresh: true }
          } catch {
            return { toast: t('恢复没成功，读写文件出错') }
          }
        },

        random: (scope, event) => {
          const zh = zhOf(event?.locale)
          const t = tFor(zh)
          const pick = randomOf(LIBRARY)
          return { insert: formatQuote(pick), toast: t('已插入一句名句') }
        },

        export: (scope, event) => {
          const zh = zhOf(event?.locale)
          const t = tFor(zh)
          try {
            const file = exportQuotes()
            if (file === '') return { toast: t('导出失败：没有可写的目录') }
            const shown = file.startsWith('/sdcard/') ? file.slice('/sdcard/'.length) : file
            return { toast: t(`已导出：${fit(shown, 28)}`, `Exported: ${fit(shown, 28)}`) }
          } catch {
            return { toast: t('导出失败：写文件出错') }
          }
        },

        'save-daily': (scope, event) => {
          const zh = zhOf(event?.locale)
          const t = tFor(zh)
          const daily = pickDaily()
          try {
            const result = addQuote({ text: daily.text, author: daily.author, tag: daily.cat })
            if (!result.ok) return { toast: t('没读到这里') }
            if (result.duplicate) return { toast: t('这句已经收过了'), refresh: true }
            refreshStrip()
            return { toast: t(`已收藏 · ${tagLabel(daily.cat, zh)}`, `Saved · ${tagLabel(daily.cat, zh)}`), refresh: true }
          } catch {
            return { toast: t('读写金句文件失败了') }
          }
        },

        'save-shelf': (scope, event) => {
          const zh = zhOf(event?.locale)
          const t = tFor(zh)
          const item = LIBRARY.find((x) => x.id === String(event?.value?.id ?? ''))
          if (!item) return { toast: t('这句不在名句馆里了'), refresh: true }
          try {
            const result = addQuote({ text: item.text, author: item.author, tag: item.cat })
            if (!result.ok) return { toast: t('没读到这里') }
            if (result.duplicate) return { toast: t('这句已经收过了'), refresh: true }
            refreshStrip()
            return { toast: t(`已收藏 · ${tagLabel(item.cat, zh)}`, `Saved · ${tagLabel(item.cat, zh)}`), refresh: true }
          } catch {
            return { toast: t('读写金句文件失败了') }
          }
        },
      },
    })
  })

  // ── 模型工具：对话里也能存取金句 ──
  ctx.inject(['tools'], async (ctx) => {
    const pkg = await loadHostPackage('@deepseek-ai/dsh-tools')
    const defineTool = pkg?.defineTool
    if (typeof defineTool !== 'function') return
    ctx.tools.register(defineTool({
      name: 'quote_shelf',
      description: '管理本机「金句馆」收藏（名人名言、古诗词、用户喜欢的句子）。用户说「把这句话收进金句库」「记下这句」「找找之前收的那句」「随机来一句」「删掉那条」时使用。收藏保存在本机，不联网。remove 只在用户明确要求删除时调用，且 id 必须来自 list/search 的结果。',
      parameters: {
        action: { type: 'string', required: true, enum: ['add', 'list', 'search', 'remove', 'random'], description: 'add 收藏一句；list 列最近收藏；search 按关键词找；remove 按 id 删除；random 随机一句。' },
        text: { type: 'string', description: 'add 必填：句子正文，不要带「」和末尾出处；出处放到 author。' },
        author: { type: 'string', description: 'add 可选：作者或出处，例如「苏轼《水调歌头》」。' },
        tag: { type: 'string', enum: ['诗词', '名言', '现代', '自留'], description: 'add 可选：分类，拿不准用「自留」。' },
        query: { type: 'string', description: 'search 必填：要搜的词。' },
        id: { type: 'string', description: 'remove 必填：list/search 返回的 id。' },
        limit: { type: 'integer', description: 'list/search 返回条数，默认 10，最多 30。' },
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: String(value) }],
      },
      timeoutMs: 15000,
      isConcurrencySafe: (args) => ['list', 'search', 'random'].includes(String(args?.action ?? '')),
      execute: async (args) => {
        const action = String(args?.action ?? '')
        const limit = Math.min(Math.max(Number.isInteger(args?.limit) ? args.limit : 10, 1), 30)

        if (action === 'add') {
          if (String(args?.text ?? '').trim() === '') return '没收藏：text 不能为空。'
          let result
          try {
            result = addQuote({ text: args.text, author: args.author, tag: args.tag })
          } catch {
            return '没收藏：读写金句文件出错。'
          }
          if (!result.ok) return result.reason === 'long' ? `没收藏：句子太长（最多 ${MAX_TEXT} 字）。` : '没收藏：句子是空的。'
          if (result.duplicate) return `这句已经在金句库里了（id: ${result.quote.id}）。`
          refreshStrip()
          const q = result.quote
          return `已收藏（id: ${q.id}，分类：${q.tag}）：${q.text}${q.author ? ` —— ${q.author}` : ''}`
        }

        if (action === 'list') {
          const list = loadQuotes().sort((a, b) => b.at - a.at).slice(0, limit)
          if (list.length === 0) return '金句库还是空的。可以用 action=add 收藏一句。'
          const total = loadQuotes().length
          return `共 ${total} 句，最近 ${list.length} 句：\n` + list.map((q, i) => `${i + 1}. [${q.id}] ${q.text}${q.author ? ` —— ${q.author}` : ''} · ${q.tag}`).join('\n')
        }

        if (action === 'search') {
          const query = String(args?.query ?? '').trim()
          if (query === '') return 'search 需要 query。'
          const hits = searchQuotes(query).slice(0, limit)
          if (hits.length === 0) return `金句库里没有找到含「${query}」的句子。`
          return `找到 ${hits.length} 句：\n` + hits.map((q, i) => `${i + 1}. [${q.id}] ${q.text}${q.author ? ` —— ${q.author}` : ''} · ${q.tag}`).join('\n')
        }

        if (action === 'remove') {
          const id = String(args?.id ?? '').trim()
          if (id === '') return 'remove 需要 id，先用 list 或 search 查。'
          let gone
          try {
            gone = removeQuote(id)
          } catch {
            return '没删成：读写金句文件出错。'
          }
          if (!gone) return `没有找到 id=${id} 的金句，先用 list/search 确认。`
          refreshStrip()
          return `已删除（id: ${id}）：${gone.text}`
        }

        if (action === 'random') {
          const mine = loadQuotes()
          const pick = mine.length > 0 ? randomOf(mine) : randomOf(LIBRARY)
          if (!pick) return '金句库和名句馆都空了。'
          return `${pick.text}${pick.author ? ` —— ${pick.author}` : ''}${mine.length > 0 ? '' : '\n（收藏还是空的，这是名句馆里的一句）'}`
        }

        return '不认识的 action：请用 add / list / search / remove / random。'
      },
    }))
  })
}
