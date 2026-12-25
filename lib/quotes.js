// 金句馆的数据层：内置名句 + 本机收藏（JSON 文件）。不联网、不调模型、不碰凭据。
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dshHome = () => process.env.DSH_HOME || join(homedir(), '.dsh')
// 用户数据放在 $DSH_HOME/dsh-go 下，插件包更新/重装不会碰到收藏。
const DATA_DIR = join(dshHome(), 'dsh-go')
const DATA_FILE = join(DATA_DIR, 'dsh-go-quote-shelf.state.json')
// 旧版本留下的收藏：插件包内 data/，以及旧的 local-quotes 本地安装。
const LEGACY_FILES = [
  join(ROOT, 'data', 'quotes.json'),
  join(dshHome(), 'dsh-go', 'plugins', 'local-quotes', 'data', 'quotes.json'),
]

export const MAX_TEXT = 1000
export const MAX_AUTHOR = 80
export const TAGS = ['诗词', '名言', '现代', '自留']
export const CATS = [
  ['诗词', 'libShici'],
  ['名言', 'libMing'],
  ['现代', 'libModern'],
]

// 内置名句。出处采用常见标注，仅供随手取用。
export const LIBRARY = [
  // ── 古诗词 ──
  { id: 'p01', cat: '诗词', text: '路漫漫其修远兮，吾将上下而求索。', author: '屈原《离骚》' },
  { id: 'p02', cat: '诗词', text: '人生若只如初见，何事秋风悲画扇。', author: '纳兰性德《木兰花·拟古决绝词柬友》' },
  { id: 'p03', cat: '诗词', text: '但愿人长久，千里共婵娟。', author: '苏轼《水调歌头》' },
  { id: 'p04', cat: '诗词', text: '长风破浪会有时，直挂云帆济沧海。', author: '李白《行路难·其一》' },
  { id: 'p05', cat: '诗词', text: '会当凌绝顶，一览众山小。', author: '杜甫《望岳》' },
  { id: 'p06', cat: '诗词', text: '落红不是无情物，化作春泥更护花。', author: '龚自珍《己亥杂诗·其五》' },
  { id: 'p07', cat: '诗词', text: '山重水复疑无路，柳暗花明又一村。', author: '陆游《游山西村》' },
  { id: 'p08', cat: '诗词', text: '沉舟侧畔千帆过，病树前头万木春。', author: '刘禹锡《酬乐天扬州初逢席上见赠》' },
  { id: 'p09', cat: '诗词', text: '问渠那得清如许？为有源头活水来。', author: '朱熹《观书有感·其一》' },
  { id: 'p10', cat: '诗词', text: '非淡泊无以明志，非宁静无以致远。', author: '诸葛亮《诫子书》' },
  { id: 'p11', cat: '诗词', text: '众里寻他千百度，蓦然回首，那人却在，灯火阑珊处。', author: '辛弃疾《青玉案·元夕》' },
  { id: 'p12', cat: '诗词', text: '春蚕到死丝方尽，蜡炬成灰泪始干。', author: '李商隐《无题》' },
  { id: 'p13', cat: '诗词', text: '野火烧不尽，春风吹又生。', author: '白居易《赋得古原草送别》' },
  { id: 'p14', cat: '诗词', text: '欲穷千里目，更上一层楼。', author: '王之涣《登鹳雀楼》' },
  { id: 'p15', cat: '诗词', text: '天生我材必有用，千金散尽还复来。', author: '李白《将进酒》' },
  { id: 'p16', cat: '诗词', text: '人生自古谁无死？留取丹心照汗青。', author: '文天祥《过零丁洋》' },
  { id: 'p17', cat: '诗词', text: '莫愁前路无知己，天下谁人不识君。', author: '高适《别董大》' },
  { id: 'p18', cat: '诗词', text: '竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生。', author: '苏轼《定风波》' },
  { id: 'p19', cat: '诗词', text: '行到水穷处，坐看云起时。', author: '王维《终南别业》' },
  { id: 'p20', cat: '诗词', text: '此心安处是吾乡。', author: '苏轼《定风波·南海归赠王定国侍人寓娘》' },
  { id: 'p21', cat: '诗词', text: '海上生明月，天涯共此时。', author: '张九龄《望月怀远》' },
  { id: 'p22', cat: '诗词', text: '春江潮水连海平，海上明月共潮生。', author: '张若虚《春江花月夜》' },
  { id: 'p23', cat: '诗词', text: '山无陵，江水为竭，冬雷震震，夏雨雪，天地合，乃敢与君绝。', author: '汉乐府《上邪》' },
  { id: 'p24', cat: '诗词', text: '执子之手，与子偕老。', author: '《诗经·邶风·击鼓》' },
  { id: 'p25', cat: '诗词', text: '桃之夭夭，灼灼其华。', author: '《诗经·周南·桃夭》' },
  { id: 'p26', cat: '诗词', text: '此情可待成追忆，只是当时已惘然。', author: '李商隐《锦瑟》' },
  { id: 'p27', cat: '诗词', text: '何须浅碧深红色，自是花中第一流。', author: '李清照《鹧鸪天·桂花》' },
  { id: 'p28', cat: '诗词', text: '安能摧眉折腰事权贵，使我不得开心颜。', author: '李白《梦游天姥吟留别》' },
  { id: 'p29', cat: '诗词', text: '两岸猿声啼不住，轻舟已过万重山。', author: '李白《早发白帝城》' },
  { id: 'p30', cat: '诗词', text: '我寄愁心与明月，随君直到夜郎西。', author: '李白《闻王昌龄左迁龙标遥有此寄》' },

  // ── 名人名言 ──
  { id: 'm01', cat: '名言', text: '天行健，君子以自强不息。', author: '《周易·乾·象》' },
  { id: 'm02', cat: '名言', text: '不积跬步，无以至千里；不积小流，无以成江海。', author: '荀子《劝学》' },
  { id: 'm03', cat: '名言', text: '海纳百川，有容乃大；壁立千仞，无欲则刚。', author: '林则徐' },
  { id: 'm04', cat: '名言', text: '为天地立心，为生民立命，为往圣继绝学，为万世开太平。', author: '张载' },
  { id: 'm05', cat: '名言', text: '有志者，事竟成。', author: '《后汉书·耿弇传》' },
  { id: 'm06', cat: '名言', text: '我们唯一恐惧的，就是恐惧本身。', author: '富兰克林·罗斯福' },
  { id: 'm07', cat: '名言', text: '我思故我在。', author: '笛卡尔' },
  { id: 'm08', cat: '名言', text: '世界上最宽阔的是海洋，比海洋更宽阔的是天空，比天空更宽阔的是人的心灵。', author: '雨果' },
  { id: 'm09', cat: '名言', text: '不要问国家能为你做什么，要问你能为国家做什么。', author: '约翰·肯尼迪' },
  { id: 'm10', cat: '名言', text: '凡是过去，皆为序章。', author: '莎士比亚《暴风雨》' },
  { id: 'm11', cat: '名言', text: '人不能两次踏进同一条河流。', author: '赫拉克利特' },
  { id: 'm12', cat: '名言', text: '认识你自己。', author: '德尔斐神庙箴言' },
  { id: 'm13', cat: '名言', text: '如果你因失去了太阳而流泪，那么你也将失去群星了。', author: '泰戈尔《飞鸟集》' },
  { id: 'm14', cat: '名言', text: '世界上只有一种真正的英雄主义，那就是认识生活的真相后依然热爱它。', author: '罗曼·罗兰' },
  { id: 'm15', cat: '名言', text: '一个人的价值，应当看他贡献什么，而不应当看他取得什么。', author: '爱因斯坦' },

  // ── 现代诗文 ──
  { id: 'n01', cat: '现代', text: '生命诚可贵，爱情价更高；若为自由故，二者皆可抛。', author: '裴多菲（殷夫译）' },
  { id: 'n02', cat: '现代', text: '冬天来了，春天还会远吗？', author: '雪莱《西风颂》' },
  { id: 'n03', cat: '现代', text: '黑夜给了我黑色的眼睛，我却用它寻找光明。', author: '顾城《一代人》' },
  { id: 'n04', cat: '现代', text: '你站在桥上看风景，看风景人在楼上看你。', author: '卞之琳《断章》' },
  { id: 'n05', cat: '现代', text: '轻轻的我走了，正如我轻轻的来。', author: '徐志摩《再别康桥》' },
  { id: 'n06', cat: '现代', text: '面朝大海，春暖花开。', author: '海子《面朝大海，春暖花开》' },
  { id: 'n07', cat: '现代', text: '世界以痛吻我，要我报之以歌。', author: '泰戈尔《飞鸟集》' },
  { id: 'n08', cat: '现代', text: '生如夏花之绚烂，死如秋叶之静美。', author: '泰戈尔《飞鸟集》' },
  { id: 'n09', cat: '现代', text: '愿你有一个灿烂的前程，愿你有情人终成眷属，愿你在尘世获得幸福。', author: '海子《面朝大海，春暖花开》' },
  { id: 'n10', cat: '现代', text: '我们一路奋战，不是为了改变世界，而是为了不让世界改变我们。', author: '电影《熔炉》' },
]

/** 比对用：去掉空白和标点，避免同一句因全半角/标点不同重复收藏。 */
export function norm(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[，。！？、；：""''「」『』《》〈〉（）()·,.!?;:"'\-—–…]/g, '')
}

/** 去掉代码围栏、引用符号（>），压掉多余空行。 */
export function cleanText(raw) {
  let s = String(raw ?? '').replace(/\r\n?/g, '\n').trim()
  s = s.replace(/```[^\n]*\n?([\s\S]*?)```/g, '$1')
  s = s
    .split('\n')
    .map((line) => line.replace(/^\s{0,3}>\s?/, '').replace(/\s+$/, ''))
    .join('\n')
  return s.replace(/\n{3,}/g, '\n\n').trim()
}

/** 把末尾的「—— 作者/出处」拆出来；不是出处就原样保留。 */
export function splitAttribution(raw) {
  const text = cleanText(raw)
  const m = /(?:[—–]{2,}|--+)\s*([^\n]{1,80})\s*$/.exec(text)
  if (m && m.index > 0) {
    const author = m[1].trim().replace(/^[—–\-\s]+/, '')
    if (author !== '' && !/[。！？!?]$/.test(author)) {
      return { text: text.slice(0, m.index).trim(), author: author.slice(0, MAX_AUTHOR) }
    }
  }
  return { text, author: '' }
}


/** 从一条回复里挑出最像「金句」的部分：引用块 > 带引号的整行 > 带出处的句子 > 全文。 */
export function fromMessage(raw, max = MAX_TEXT) {
  const original = String(raw ?? '').replace(/\r\n?/g, '\n')
  const quoteLines = original.split('\n').filter((line) => /^\s{0,3}>/.test(line))
  let picked = ''
  if (quoteLines.length > 0) {
    picked = quoteLines.map((line) => line.replace(/^\s{0,3}>\s?/, '').trim()).filter(Boolean).join('\n')
  }
  if (picked === '') {
    const lines = cleanText(original).split('\n').map((line) => line.trim()).filter(Boolean)
    const withQuote = []
    for (let i = 0; i < lines.length; i += 1) {
      let line = lines[i].replace(/^(?:[-*•]|\d+[.、)])\s+/, '')
      const at = line.search(/[「『“"]/)
      if (at !== -1) {
        line = line.slice(at)
        if (i + 1 < lines.length && /^[—–-]{2}/.test(lines[i + 1])) line += `\n${lines[i + 1]}`
        withQuote.push(line)
      }
    }
    if (withQuote.length > 0) picked = withQuote.join('\n')
  }
  if (picked === '') {
    const lines = cleanText(original).split('\n').map((line) => line.trim()).filter(Boolean)
    const withDash = lines.filter((line) => /(?:[—–]{2,}|--+)/.test(line) && line.length <= 300)
    if (withDash.length > 0) picked = withDash.join('\n')
  }
  if (picked === '') picked = cleanText(original)
  const chars = [...picked]
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : picked
}

function newId() {
  return `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function sanitize(q) {
  if (!q || typeof q !== 'object') return null
  const text = typeof q.text === 'string' ? q.text.trim() : ''
  if (text === '') return null
  return {
    id: typeof q.id === 'string' && q.id !== '' ? q.id : newId(),
    text: [...text].slice(0, MAX_TEXT).join(''),
    author: typeof q.author === 'string' ? [...q.author.trim()].slice(0, MAX_AUTHOR).join('') : '',
    tag: TAGS.includes(q.tag) ? q.tag : '自留',
    at: Number.isFinite(q.at) ? q.at : Date.now(),
  }
}

function readList(file) {
  const raw = JSON.parse(readFileSync(file, 'utf8'))
  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.quotes) ? raw.quotes : []
  return list.map(sanitize).filter(Boolean)
}

export function loadQuotes() {
  if (existsSync(DATA_FILE)) {
    try {
      return readList(DATA_FILE)
    } catch {
      // 文件坏了先留一份，别让下一次收藏把旧内容覆盖掉。
      try { renameSync(DATA_FILE, `${DATA_FILE}.bad-${Date.now()}`) } catch {}
    }
  }
  for (const legacy of LEGACY_FILES) {
    if (!existsSync(legacy)) continue
    try {
      const list = readList(legacy)
      try { saveQuotes(list) } catch { /* 迁移写失败也先把读到的内容用上 */ }
      return list
    } catch { /* 旧文件坏了就跳过 */ }
  }
  return []
}

export function saveQuotes(list) {
  mkdirSync(DATA_DIR, { recursive: true })
  const tmp = `${DATA_FILE}.tmp`
  writeFileSync(tmp, `${JSON.stringify({ v: 1, quotes: list }, null, 2)}\n`, 'utf8')
  renameSync(tmp, DATA_FILE)
}

function findLibrary(text) {
  const key = norm(text)
  if (key === '') return undefined
  return LIBRARY.find((item) => norm(item.text) === key)
}

/**
 * 收藏一句。text 可以带末尾出处，会自动拆开；重复只返回已有那条。
 * 返回 { ok, reason?, duplicate?, quote? }。
 */
export function addQuote(input) {
  const raw = String(input?.text ?? '')
  const cleaned = cleanText(raw)
  if (cleaned === '') return { ok: false, reason: 'empty' }
  const parts = splitAttribution(cleaned)
  const body = parts.text
  if (body === '') return { ok: false, reason: 'empty' }
  if ([...body].length > MAX_TEXT) return { ok: false, reason: 'long' }

  const givenTag = TAGS.includes(input?.tag) ? input.tag : ''
  const givenAuthor = String(input?.author ?? '').trim().replace(/^[—–\-\s]+/, '')
  const lib = findLibrary(body)
  const list = loadQuotes()
  const dup = list.find((q) => norm(q.text) === norm(body))
  if (dup) return { ok: true, duplicate: true, quote: dup }

  const quote = {
    id: newId(),
    text: body,
    author: [...(givenAuthor || parts.author || lib?.author || '')].slice(0, MAX_AUTHOR).join(''),
    tag: givenTag || lib?.cat || '自留',
    at: Date.now(),
  }
  list.unshift(quote)
  saveQuotes(list)
  return { ok: true, quote }
}

export function findQuote(id) {
  return loadQuotes().find((q) => q.id === id)
}

const undoStack = []
export function removeQuote(id) {
  const list = loadQuotes()
  const index = list.findIndex((q) => q.id === id)
  if (index === -1) return null
  const [gone] = list.splice(index, 1)
  saveQuotes(list)
  undoStack.push(gone)
  if (undoStack.length > 5) undoStack.shift()
  return gone
}

export function undoRemove() {
  const back = undoStack.pop()
  if (!back) return null
  const list = loadQuotes()
  if (list.some((q) => q.id === back.id || norm(q.text) === norm(back.text))) return null
  list.unshift(back)
  saveQuotes(list)
  return back
}

export function searchQuotes(query) {
  const tokens = String(query ?? '').toLowerCase().split(/\s+/).filter(Boolean)
  const list = loadQuotes().sort((a, b) => b.at - a.at)
  if (tokens.length === 0) return list
  return list.filter((q) => {
    const hay = `${q.text}\n${q.author}\n${q.tag}`.toLowerCase()
    return tokens.every((token) => hay.includes(token))
  })
}

export function randomOf(list) {
  if (!Array.isArray(list) || list.length === 0) return undefined
  return list[Math.floor(Math.random() * list.length)]
}

/** 按本地日期轮换，同一天始终是同一句。 */
export function pickDaily(now = new Date()) {
  const days = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000)
  const index = ((days % LIBRARY.length) + LIBRARY.length) % LIBRARY.length
  return LIBRARY[index]
}

export function formatQuote(q) {
  if (!q) return ''
  return q.author ? `${q.text}\n—— ${q.author}` : q.text
}

const two = (n) => String(n).padStart(2, '0')
export function dayLabel(at) {
  const d = new Date(at)
  const now = new Date()
  const sameYear = d.getFullYear() === now.getFullYear()
  return `${sameYear ? '' : `${d.getFullYear()}-`}${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

export function renderMarkdown(list) {
  const d = new Date()
  const stamp = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`
  const out = ['# 我的金句', '', `> 共 ${list.length} 句 · 导出于 ${stamp}`, '']
  if (list.length === 0) {
    out.push('还没有收藏。')
    return `${out.join('\n')}\n`
  }
  for (const q of list.slice().sort((a, b) => b.at - a.at)) {
    out.push(`> ${q.text.split('\n').join('\n> ')}`, '')
    const meta = [q.author ? `—— ${q.author}` : '', q.tag, dayLabel(q.at)].filter(Boolean).join(' · ')
    out.push(meta, '')
  }
  return `${out.join('\n')}\n`
}

/** 导出到手机下载目录；不是手机环境就退到 $DSH_HOME/dsh-go/exports。 */
export function exportQuotes() {
  const body = renderMarkdown(loadQuotes())
  const dirs = ['/sdcard/Download/DSH-Go', join(dshHome(), 'dsh-go', 'exports')]
  for (const dir of dirs) {
    try {
      mkdirSync(dir, { recursive: true })
      const file = join(dir, '金句收藏.md')
      writeFileSync(file, body, 'utf8')
      return file
    } catch { /* 换下一个目录 */ }
  }
  return ''
}
