export type Lang = 'zh' | 'en';

const DICT = {
  'app.name': { zh: '拾比 Extract', en: 'Extract Compare' },
  'nav.list': { zh: '产品', en: 'Products' },
  'nav.settings': { zh: '设置', en: 'Settings' },

  'jobs.capture': { zh: '从当前页抓取产品', en: 'Capture product from this page' },
  'jobs.capturing': { zh: '抓取中…', en: 'Capturing…' },
  'jobs.recapture': { zh: '重新抓取', en: 'Capture again' },
  'jobs.badge.structured': { zh: '结构化数据解析', en: 'Structured data' },
  'jobs.badge.local': { zh: '无需账号', en: 'No account' },
  'jobs.idle': { zh: '把看过的产品，变成一张对比表', en: 'Turn product pages into one comparison' },
  'jobs.idleHint': { zh: '打开产品页，点上面的按钮。只读取页面里的结构化数据与规格表，不上传、不猜测。', en: 'Open a product page and hit the button above. Reads only structured data and spec tables — no uploads, no guessing.' },
  'jobs.foundHead': { zh: '识别到的产品', en: 'Product found' },
  'jobs.addToList': { zh: '加入产品清单', en: 'Add to product list' },
  'jobs.added': { zh: '已加入清单', en: 'Added to list' },
  'jobs.field.title': { zh: '产品名', en: 'Name' },
  'jobs.field.company': { zh: '品牌', en: 'Brand' },
  'jobs.field.location': { zh: '价格', en: 'Price' },
  'jobs.field.salary': { zh: '供货', en: 'Availability' },
  'jobs.field.type': { zh: '类型', en: 'Type' },
  'jobs.field.date': { zh: '发布', en: 'Posted' },
  'jobs.field.unknown': { zh: '未提供', en: 'Not provided' },
  'jobs.noJob': { zh: '这个页面没有可识别的产品', en: 'No product found on this page' },
  'jobs.noJobHint': { zh: '电商与厂商页通常带有 Product 结构化数据或规格表。也可用手动添加补齐。', en: 'Retail and vendor pages usually include Product structured data or spec tables. You can also add manually.' },
  'jobs.source.jsonld': { zh: '结构化数据', en: 'Structured data' },
  'jobs.source.og': { zh: '页面元信息', en: 'Page metadata' },
  'jobs.source.dom': { zh: '规格表识别', en: 'Spec table' },
  'jobs.source.manual': { zh: '手动添加', en: 'Manual' },
  'jobs.desc': { zh: '规格明细', en: 'Specifications' },
  'jobs.showSpecs': { zh: '查看规格', en: 'Show specs' },
  'jobs.hideSpecs': { zh: '收起规格', en: 'Hide specs' },
  'jobs.open': { zh: '打开原页', en: 'Open original' },

  'list.title': { zh: '产品清单', en: 'Product list' },
  'list.fromJobs': { zh: '{n} 个产品', en: '{n} products' },
  'list.empty': { zh: '清单还是空的', en: 'Your product list is empty' },
  'list.emptyHint': { zh: '抓取一个产品，或手动添加。可从多个页面累积，重复链接会自动去重。', en: 'Capture a product or add one manually. Accumulate across sites — duplicate URLs are merged.' },
  'list.selectAll': { zh: '全选', en: 'Select all' },
  'list.deselectAll': { zh: '全不选', en: 'Deselect all' },
  'list.compare': { zh: '对比选中 ({n})', en: 'Compare selected ({n})' },
  'list.copy': { zh: '复制对比表', en: 'Copy comparison' },
  'list.downloadCsv': { zh: '下载 CSV', en: 'Download CSV' },
  'list.downloadMd': { zh: '下载 Markdown', en: 'Download Markdown' },
  'list.print': { zh: '打印', en: 'Print' },
  'list.clear': { zh: '清空', en: 'Clear' },
  'list.clearConfirm': { zh: '确定清空整个产品清单？此操作不可撤销。', en: 'Clear the whole product list? This cannot be undone.' },
  'list.copied': { zh: '对比表已复制', en: 'Comparison copied' },
  'list.downloaded': { zh: '已下载', en: 'Downloaded' },
  'list.manual': { zh: '手动添加产品', en: 'Add product manually' },
  'list.manualPlaceholder': { zh: '产品名 — 品牌 — 价格', en: 'Name — Brand — Price' },
  'list.manualAdd': { zh: '添加', en: 'Add' },
  'list.manualOff': { zh: '手动输入已在设置里关闭', en: 'Manual entry is off in Settings' },
  'list.remove': { zh: '移除', en: 'Remove' },
  'list.edit': { zh: '编辑', en: 'Edit' },
  'list.save': { zh: '保存', en: 'Save' },
  'list.cancel': { zh: '取消', en: 'Cancel' },
  'list.compareEmpty': { zh: '至少选中两个产品才能对比', en: 'Select at least two products to compare' },
  'list.dupHint': { zh: '重复产品已自动去重', en: 'Duplicate products merged automatically' },
  'list.specs': { zh: '{n} 项规格', en: '{n} specs' },
  'list.specRow': { zh: '规格', en: 'Spec' },

  'settings.appearance': { zh: '外观', en: 'Appearance' },
  'settings.theme': { zh: '主题', en: 'Theme' },
  'settings.theme.auto': { zh: '跟随系统', en: 'Follow system' },
  'settings.theme.light': { zh: '浅色', en: 'Light' },
  'settings.theme.sepia': { zh: '米黄', en: 'Sepia' },
  'settings.theme.dark': { zh: '深色', en: 'Dark' },
  'settings.language': { zh: '语言', en: 'Language' },
  'settings.behavior': { zh: '行为', en: 'Behavior' },
  'settings.manual': { zh: '允许手动添加产品', en: 'Allow manual product entry' },
  'settings.manual.hint': { zh: '在没有结构化数据的网页上，可手动把产品加进清单。', en: 'Add products by hand on pages without structured data.' },
  'settings.ads': { zh: '广告与赞助', en: 'Ads & sponsorship' },
  'settings.ads.show': { zh: '显示赞助内容', en: 'Show sponsored content' },
  'settings.ads.hint': { zh: '关掉之后功能完全不变。赞助位只出现在扩展界面内。', en: 'Turning this off changes nothing else. Sponsored slots appear only inside the extension.' },
  'settings.about': { zh: '关于', en: 'About' },
  'settings.about.body': { zh: '拾比在你自己的浏览器里完成全部解析与对比。没有服务器，没有账号，没有统计；产品数据只存在本机。缺失字段会留空，系统不猜测、不生成内容。', en: 'Extract Compare does every parse and comparison inside your own browser. No server, no account, no tracking; your data stays on this device. Missing fields stay blank — nothing is guessed or generated.' },
  'settings.shortcut': { zh: '快捷键', en: 'Shortcut' },

  'ad.pro.title': { zh: 'Extract Pro 计划中', en: 'Extract Pro is planned' },
  'ad.pro.body': { zh: '整站批量抓取、规格差异高亮、历史价格记录。尚未开放购买。', en: 'Site-wide batches, spec-diff highlights, price history. Not for sale yet.' },
  'ad.pro.cta': { zh: '查看方案', en: 'See the plan' },
  'empty.title': { zh: '这里还空着', en: 'Nothing here yet' },
} as const;

export type TKey = keyof typeof DICT;

export function detectLang(pref: string): Lang {
  if (pref === 'zh' || pref === 'en') return pref;
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export function translator(lang: Lang) {
  return (key: TKey): string => DICT[key]?.[lang] ?? key;
}
