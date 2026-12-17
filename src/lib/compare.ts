/** 对比矩阵生成与导出。产品为列，字段（含动态规格）为行。零依赖、纯函数。 */
import type { ProductEntry } from './store';
import { normKey } from './product-parser';

export interface Row {
  key: string;      // 归一化键
  label: string;    // 显示标签
  kind: 'base' | 'spec';
}

const BASE_ROWS = [
  { key: 'brand', en: 'Brand', zh: '品牌' },
  { key: 'price', en: 'Price', zh: '价格' },
  { key: 'availability', en: 'Availability', zh: '供货' },
];

const DASH = '—';

function baseValue(p: ProductEntry, key: string): string {
  const v = (p as unknown as Record<string, unknown>)[key];
  return typeof v === 'string' && v.trim() ? v.trim().replace(/\s+/g, ' ') : '';
}

/** 收集所有选中产品的规格键并集，按首次出现顺序。只做字面归一化对齐，不判同义。 */
export function collectSpecRows(products: ProductEntry[]): Row[] {
  const seen = new Map<string, string>();
  for (const p of products) {
    for (const s of p.specs) {
      const k = normKey(s.key);
      if (k && !seen.has(k)) seen.set(k, s.key.trim());
    }
  }
  return Array.from(seen.entries()).map(([key, label]) => ({ key, label, kind: 'spec' as const }));
}

export function allRows(products: ProductEntry[], lang: 'zh' | 'en'): Row[] {
  const base: Row[] = BASE_ROWS.map((b) => ({ key: b.key, label: lang === 'zh' ? b.zh : b.en, kind: 'base' as const }));
  return [...base, ...collectSpecRows(products)];
}

function cellFor(p: ProductEntry, row: Row): string {
  if (row.kind === 'base') return baseValue(p, row.key) || DASH;
  for (const s of p.specs) {
    if (normKey(s.key) === row.key && s.value.trim()) return s.value.trim().replace(/\s+/g, ' ');
  }
  return DASH;
}

function csvCell(v: string): string {
  if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

function heads(products: ProductEntry[], lang: 'zh' | 'en'): string[] {
  return products.map((p, i) => p.name || `${lang === 'zh' ? '产品' : 'Product'} ${i + 1}`);
}

export function toCsv(products: ProductEntry[], lang: 'zh' | 'en'): string {
  const rows = allRows(products, lang);
  const header = [lang === 'zh' ? '字段' : 'Field', ...heads(products, lang)];
  const body = rows.map((r) => [r.label, ...products.map((p) => cellFor(p, r))]);
  return [header, ...body].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export function toMarkdown(products: ProductEntry[], lang: 'zh' | 'en'): string {
  const rows = allRows(products, lang);
  const line = (cells: string[]) => `| ${cells.join(' | ')} |`;
  const out: string[] = [];
  out.push(line([lang === 'zh' ? '字段' : 'Field', ...heads(products, lang)]));
  out.push(line(['---', ...products.map(() => '---')]));
  for (const r of rows) out.push(line([r.label, ...products.map((p) => cellFor(p, r))]));
  out.push('');
  out.push(lang === 'zh' ? '## 来源' : '## Sources');
  products.forEach((p, i) => {
    if (p.url) out.push(`${i + 1}. ${p.name} — ${p.url}`);
  });
  return out.join('\n') + '\n';
}

export function toText(products: ProductEntry[], lang: 'zh' | 'en'): string {
  const rows = allRows(products, lang);
  const out: string[] = [lang === 'zh' ? '产品规格对比' : 'Product comparison', ''];
  products.forEach((p, i) => out.push(`${i + 1}. ${p.name}${p.brand ? ' — ' + p.brand : ''}${p.price ? ' · ' + p.price : ''}`));
  out.push('');
  for (const r of rows) {
    const cells = products.map((p) => cellFor(p, r));
    if (cells.every((c) => c === DASH)) continue; // 全空的规格行不输出
    out.push(`${r.label}: ${products.map((p, i) => `${p.name}=${cells[i]}`).join(' | ')}`);
  }
  out.push('');
  out.push(lang === 'zh' ? '来源' : 'Sources');
  products.forEach((p) => { if (p.url) out.push(`  ${p.url}`); });
  return out.join('\n');
}
