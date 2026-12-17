/** 产品清单的本地持久化。所有数据留在本机 chrome.storage.local。 */
import type { ProductSpec } from './product-parser';

export interface ProductEntry extends ProductSpec {
  id: string;
  selected: boolean;
  note: string;
  addedAt: number;
}

export interface ListState {
  products: ProductEntry[];
  updatedAt: number;
}

const KEY = 'compare-products';
const EMPTY: ListState = { products: [], updatedAt: 0 };

export async function getList(): Promise<ListState> {
  const got = await chrome.storage.local.get(KEY);
  const raw = got[KEY] as ListState | undefined;
  if (!raw || !Array.isArray(raw.products)) return { ...EMPTY, products: [] };
  return raw;
}

export async function saveList(state: ListState): Promise<void> {
  await chrome.storage.local.set({ [KEY]: { ...state, updatedAt: Date.now() } });
}

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** URL 归一化去重：去 hash / 常见追踪参数 / 尾斜杠。 */
function normalizeUrl(url: string): string {
  if (!url) return '';
  try {
    const u = new URL(url);
    u.hash = '';
    for (const k of Array.from(u.searchParams.keys())) {
      if (/^(utm_|fbclid|gclid|ref$|source$|tracking$)/i.test(k)) u.searchParams.delete(k);
    }
    u.searchParams.sort();
    return `${u.origin}${u.pathname.replace(/\/$/, '')}${u.search}`;
  } catch {
    return url.replace(/#.*$/, '').replace(/\/$/, '');
  }
}

/** 并入一个产品；按归一化 URL 去重。已存在则保留，不覆盖用户编辑。 */
export async function addProduct(product: ProductSpec): Promise<{ state: ListState; added: boolean }> {
  const cur = await getList();
  const key = normalizeUrl(product.url) || `${product.name}|${product.brand}`.toLowerCase();
  const dup = cur.products.find((x) => (normalizeUrl(x.url) || `${x.name}|${x.brand}`.toLowerCase()) === key);
  if (dup) return { state: cur, added: false };
  const entry: ProductEntry = {
    ...product,
    id: makeId(),
    selected: cur.products.length < 2,
    note: '',
    addedAt: Date.now(),
  };
  const next: ListState = { products: [...cur.products, entry], updatedAt: Date.now() };
  await saveList(next);
  return { state: next, added: true };
}

export async function setSelected(id: string, selected: boolean): Promise<ListState> {
  const cur = await getList();
  const next = { ...cur, products: cur.products.map((x) => (x.id === id ? { ...x, selected } : x)) };
  await saveList(next);
  return next;
}

export async function setAllSelected(selected: boolean): Promise<ListState> {
  const cur = await getList();
  const next = { ...cur, products: cur.products.map((x) => ({ ...x, selected })) };
  await saveList(next);
  return next;
}

export async function updateProduct(id: string, patch: Partial<ProductSpec> & { note?: string }): Promise<ListState> {
  const cur = await getList();
  const next = { ...cur, products: cur.products.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
  await saveList(next);
  return next;
}

export async function removeProduct(id: string): Promise<ListState> {
  const cur = await getList();
  const next = { ...cur, products: cur.products.filter((x) => x.id !== id) };
  await saveList(next);
  return next;
}

export async function clearList(): Promise<void> {
  await saveList({ products: [], updatedAt: 0 });
}
