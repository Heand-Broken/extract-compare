import type { AppCtx } from '../app';
import { esc } from '../app';
import type { PageData } from '../reader';
import { parseProduct, type ProductSpec } from '../lib/product-parser';
import {
  getList, addProduct, setSelected, setAllSelected, updateProduct, removeProduct, clearList,
  type ProductEntry, type ListState,
} from '../lib/store';
import { allRows, toCsv, toMarkdown, toText } from '../lib/compare';
import { pickAd, dismissAd, trackImpression, trackClick, type AdCreative } from '../lib/ads';

type View = 'list' | 'compare';

interface State {
  captured: ProductSpec | null;
  capturedHost: string;
  showSpecs: boolean;
  capturing: boolean;
  error: string;
  list: ListState;
  view: View;
}

const state: State = {
  captured: null,
  capturedHost: '',
  showSpecs: false,
  capturing: false,
  error: '',
  list: { products: [], updatedAt: 0 },
  view: 'list',
};

async function readPage(): Promise<{ data: PageData | null; error: string }> {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id || !tab.url || !/^https?:\/\//.test(tab.url)) {
    return { data: null, error: 'need-tab' };
  }
  const g = globalThis as unknown as { __MOCK_READ__?: () => unknown };
  if (g.__MOCK_READ__) return { data: g.__MOCK_READ__() as PageData, error: '' };

  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['reader.js'] });
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => (window as unknown as { __EXTRACT_READER__?: unknown }).__EXTRACT_READER__,
    });
    const data = result?.[0]?.result as PageData | undefined;
    if (!data?.ok) return { data: null, error: data?.error || 'read-failed' };
    return { data, error: '' };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : String(err) };
  }
}

function sourceLabel(src: ProductSpec['source'], t: AppCtx['t']): string {
  if (src === 'jsonld') return t('jobs.source.jsonld');
  if (src === 'microdata') return t('jobs.source.jsonld');
  if (src === 'og') return t('jobs.source.og');
  if (src === 'dom') return t('jobs.source.dom');
  return t('jobs.source.manual');
}

function adHtml(ad: AdCreative | null, t: AppCtx['t']): string {
  if (!ad) return '';
  return `<div class="ad-card" data-ad-id="${esc(ad.id)}">
    <button class="ad-close" type="button" data-act="ad-dismiss" title="×">×</button>
    <div class="ad-sponsor">${esc(ad.sponsor)} · ${esc(t('ad.pro.title'))}</div>
    <div class="ad-body">${esc(t('ad.pro.body'))}</div>
    <a class="ad-cta" href="${esc(ad.url)}" target="_blank" rel="noopener">${esc(t('ad.pro.cta'))} →</a>
  </div>`;
}

function capturedCardHtml(ctx: AppCtx): string {
  const t = ctx.t;
  const p = state.captured;
  if (!p) return '';
  const rows = [
    ['jobs.field.company', p.brand],
    ['jobs.field.location', p.price],
    ['jobs.field.salary', p.availability],
  ].map(([k, v]) => `<div class="job-fact"><span class="job-fact-k">${esc(t(k as Parameters<typeof t>[0]))}</span><span class="job-fact-v">${esc(v || t('jobs.field.unknown'))}</span></div>`).join('');
  const inList = state.list.products.some((x) => x.url === p.url && x.name === p.name);
  const specSummary = t('list.specs', { n: p.specs.length });
  return `<div class="job-card">
    <div class="job-head">
      <div class="job-title">${esc(p.name)}</div>
      <div class="job-meta">${esc(state.capturedHost)} · ${esc(sourceLabel(p.source, t))} · ${esc(specSummary)}</div>
    </div>
    <div class="job-facts">${rows}</div>
    ${p.specs.length ? `<button class="steps-toggle" type="button" data-act="toggle-specs">${esc(t(state.showSpecs ? 'jobs.hideSpecs' : 'jobs.showSpecs'))}</button>${state.showSpecs ? `<div class="job-desc">${p.specs.map((s) => `${esc(s.key)}: ${esc(s.value)}`).join('\n')}</div>` : ''}` : ''}
    <button class="add-btn" type="button" data-act="add" ${inList ? 'disabled' : ''}>${esc(inList ? t('jobs.added') : t('jobs.addToList'))}</button>
  </div>`;
}

function productRowHtml(p: ProductEntry, ctx: AppCtx): string {
  const t = ctx.t;
  return `<div class="job-row ${p.selected ? 'is-selected' : ''}" data-id="${esc(p.id)}">
    <button class="g-check" type="button" data-act="check" title="${esc(t('list.selectAll'))}">${p.selected ? '✓' : ''}</button>
    <div class="job-row-body">
      <div class="job-row-title">${esc(p.name)}</div>
      <div class="job-row-sub">${esc([p.brand, p.price].filter(Boolean).join(' · ') || t('jobs.field.unknown'))} · ${esc(t('list.specs', { n: p.specs.length }))}</div>
    </div>
    <button class="job-edit" type="button" data-act="edit" title="${esc(t('list.edit'))}">✎</button>
    <button class="g-remove" type="button" data-act="remove" title="${esc(t('list.remove'))}">×</button>
  </div>`;
}

function editRowHtml(p: ProductEntry, ctx: AppCtx): string {
  const t = ctx.t;
  const fields = ['name', 'brand', 'price', 'availability', 'note'] as const;
  const labels: Record<string, string> = {
    name: t('jobs.field.title'), brand: t('jobs.field.company'), price: t('jobs.field.location'),
    availability: t('jobs.field.salary'), note: t('list.edit'),
  };
  return `<div class="job-row is-editing" data-id="${esc(p.id)}">
    <div class="edit-grid">
      ${fields.map((f) => `<label class="edit-field"><span>${esc(labels[f])}</span><input type="text" data-field="${f}" value="${esc(p[f])}" /></label>`).join('')}
    </div>
    <div class="edit-actions">
      <button class="primary-btn" type="button" data-act="save">${esc(t('list.save'))}</button>
      <button class="ghost-btn" type="button" data-act="cancel">${esc(t('list.cancel'))}</button>
    </div>
  </div>`;
}

let editingId: string | null = null;

function listBodyHtml(ctx: AppCtx): string {
  const t = ctx.t;
  const selected = state.list.products.filter((x) => x.selected);
  if (!state.list.products.length) {
    return `<div class="idle"><div class="idle-title">${esc(t('list.empty'))}</div><div class="idle-hint">${esc(t('list.emptyHint'))}</div></div>`;
  }
  const rows = state.list.products.map((p) => (editingId === p.id ? editRowHtml(p, ctx) : productRowHtml(p, ctx))).join('');
  return `<div class="list-head">
      <div class="list-title">${esc(t('list.title'))}</div>
      <div class="list-sub">${esc(t('list.fromJobs', { n: state.list.products.length }))}</div>
    </div>
    <div class="job-list">${rows}</div>
    <div class="list-actions">
      <div class="action-row">
        <button class="ghost-btn" type="button" data-act="select-all">${esc(t('list.selectAll'))}</button>
        <button class="ghost-btn" type="button" data-act="deselect-all">${esc(t('list.deselectAll'))}</button>
        <button class="ghost-btn danger" type="button" data-act="clear">${esc(t('list.clear'))}</button>
      </div>
      <div class="action-row">
        <button class="primary-btn" type="button" data-act="compare" ${selected.length < 2 ? 'disabled' : ''}>${esc(t('list.compare', { n: selected.length }))}</button>
      </div>
      ${ctx.settings.manualEntry ? `<div class="manual-row">
        <input id="manual-input" type="text" placeholder="${esc(t('list.manualPlaceholder'))}" />
        <button class="ghost-btn" type="button" data-act="manual-add">${esc(t('list.manualAdd'))}</button>
      </div>` : ''}
    </div>`;
}

function compareBodyHtml(ctx: AppCtx): string {
  const t = ctx.t;
  const products = state.list.products.filter((x) => x.selected);
  const heads = products.map((p, i) => p.name || `${t('jobs.field.title')} ${i + 1}`);
  const line = (cells: string[]) => `<tr>${cells.map((c, i) => i === 0 ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`).join('')}</tr>`;
  const rows = allRows(products, ctx.lang).map((r) => {
    const label = r.kind === 'spec' ? `${t('list.specRow')} · ${r.label}` : r.label;
    const cells = products.map((p) => {
      if (r.kind === 'base') {
        const v = (p as unknown as Record<string, unknown>)[r.key];
        return typeof v === 'string' && v.trim() ? v : '—';
      }
      const s = p.specs.find((x) => x.key.toLowerCase().replace(/[\s:_：·・\-–—/\\()（）]/g, '') === r.key);
      return s?.value?.trim() || '—';
    });
    return line([label, ...cells]);
  }).join('');
  return `<div class="list-head">
      <div class="list-title">${esc(t('list.title'))}</div>
      <div class="list-sub">${esc(t('list.fromJobs', { n: products.length }))}</div>
    </div>
    <div class="compare-scroll"><table class="compare-table"><thead>${line([ctx.lang === 'zh' ? '字段' : 'Field', ...heads])}</thead><tbody>${rows}</tbody></table></div>
    <div class="list-actions">
      <div class="action-row">
        <button class="ghost-btn" type="button" data-act="back">← ${esc(t('nav.list'))}</button>
      </div>
      <div class="action-row">
        <button class="primary-btn" type="button" data-act="copy">${esc(t('list.copy'))}</button>
        <button class="ghost-btn" type="button" data-act="download-csv">${esc(t('list.downloadCsv'))}</button>
        <button class="ghost-btn" type="button" data-act="download-md">${esc(t('list.downloadMd'))}</button>
        <button class="ghost-btn" type="button" data-act="print">${esc(t('list.print'))}</button>
      </div>
    </div>`;
}

function selectedProducts(): ProductEntry[] {
  return state.list.products.filter((x) => x.selected);
}

async function download(text: string, filename: string): Promise<void> {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  await chrome.downloads.download({ url, filename, conflictAction: 'uniquify' });
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function mountList(root: HTMLElement, ctx: AppCtx): Promise<void> {
  const t = ctx.t;
  state.list = await getList();
  state.view = 'list';
  editingId = null;

  root.innerHTML = `
    <div class="grocery-toolbar">
      <button class="scan-btn" id="read-btn" type="button">${esc(t('jobs.capture'))}</button>
      <div class="tool-badges">
        <span class="tool-badge">${esc(t('jobs.badge.structured'))}</span>
        <span class="tool-badge">${esc(t('jobs.badge.local'))}</span>
      </div>
    </div>
    <div class="grocery-scroll" id="grocery-scroll">
      <div id="job-slot"></div>
      <div id="list-slot"></div>
      <div id="ad-slot"></div>
    </div>
  `;

  const jobSlot = root.querySelector<HTMLElement>('#job-slot')!;
  const listSlot = root.querySelector<HTMLElement>('#list-slot')!;
  const adSlot = root.querySelector<HTMLElement>('#ad-slot')!;
  const readBtn = root.querySelector<HTMLButtonElement>('#read-btn')!;
  const scroll = root.querySelector<HTMLElement>('#grocery-scroll')!;
  readBtn.style.display = '';

  function renderCaptured() { jobSlot.innerHTML = state.captured ? capturedCardHtml(ctx) : ''; }
  function renderList() {
    listSlot.innerHTML = state.view === 'compare' ? compareBodyHtml(ctx) : listBodyHtml(ctx);
    readBtn.style.display = state.view === 'compare' ? 'none' : '';
  }

  function noProductHtml() {
    return `<div class="no-job"><div class="idle-title">${esc(t('jobs.noJob'))}</div><div class="idle-hint">${esc(t('jobs.noJobHint'))}</div></div>`;
  }

  async function loadAd() {
    const ad = await pickAd('list-footer', ctx.settings.showAds);
    adSlot.innerHTML = adHtml(ad, t);
    if (ad) trackImpression(ad.id).catch(() => {});
  }
  await loadAd();
  renderCaptured();
  renderList();

  readBtn.addEventListener('click', async () => {
    if (state.capturing) return;
    state.capturing = true;
    readBtn.disabled = true;
    readBtn.textContent = t('jobs.capturing');
    const { data, error } = await readPage();
    readBtn.disabled = false;
    readBtn.textContent = t('jobs.recapture');
    state.capturing = false;
    if (!data) {
      state.error = error;
      state.captured = null;
      jobSlot.innerHTML = noProductHtml();
      return;
    }
    const product = parseProduct(
      data.jsonLd, data.microdataHtml, data.og, data.domCandidates, data.title, data.url,
    );
    state.capturedHost = data.host;
    if (!product) {
      state.captured = null;
      jobSlot.innerHTML = noProductHtml();
      return;
    }
    state.captured = product;
    state.showSpecs = false;
    renderCaptured();
    scroll.scrollTop = 0;
  });

  scroll.addEventListener('click', async (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!target) return;
    const act = target.dataset.act;

    if (act === 'toggle-specs') {
      state.showSpecs = !state.showSpecs;
      renderCaptured();
      return;
    }
    if (act === 'add') {
      if (!state.captured) return;
      const { state: next, added } = await addProduct(state.captured);
      state.list = next;
      renderList();
      renderCaptured();
      ctx.toast(t(added ? 'jobs.added' : 'list.dupHint'));
      return;
    }
    if (act === 'check') {
      const id = target.closest<HTMLElement>('[data-id]')?.dataset.id;
      if (!id) return;
      const p = state.list.products.find((x) => x.id === id);
      if (!p) return;
      state.list = await setSelected(id, !p.selected);
      renderList();
      return;
    }
    if (act === 'select-all' || act === 'deselect-all') {
      state.list = await setAllSelected(act === 'select-all');
      renderList();
      return;
    }
    if (act === 'remove') {
      const id = target.closest<HTMLElement>('[data-id]')?.dataset.id;
      if (!id) return;
      state.list = await removeProduct(id);
      renderList();
      return;
    }
    if (act === 'edit') {
      editingId = target.closest<HTMLElement>('[data-id]')?.dataset.id || null;
      renderList();
      return;
    }
    if (act === 'cancel') {
      editingId = null;
      renderList();
      return;
    }
    if (act === 'save') {
      const row = target.closest<HTMLElement>('[data-id]');
      const id = row?.dataset.id;
      if (!id) return;
      const patch: Record<string, string> = {};
      row?.querySelectorAll<HTMLInputElement>('input[data-field]').forEach((inp) => {
        patch[inp.dataset.field || ''] = inp.value;
      });
      state.list = await updateProduct(id, patch as Parameters<typeof updateProduct>[1]);
      editingId = null;
      renderList();
      return;
    }
    if (act === 'clear') {
      if (!window.confirm(t('list.clearConfirm'))) return;
      await clearList();
      state.list = { products: [], updatedAt: 0 };
      editingId = null;
      renderList();
      return;
    }
    if (act === 'manual-add') {
      const input = root.querySelector<HTMLInputElement>('#manual-input');
      const raw = input?.value.trim() || '';
      if (!raw) return;
      const parts = raw.split(/\s*[—–|｜]\s*/).map((s) => s.trim()).filter(Boolean);
      const manual: ProductSpec = {
        name: parts[0] || raw,
        brand: parts[1] || '',
        price: parts[2] || '',
        availability: '',
        specs: [],
        url: '',
        source: 'manual',
      };
      const { state: next, added } = await addProduct(manual);
      state.list = next;
      input!.value = '';
      renderList();
      ctx.toast(t(added ? 'jobs.added' : 'list.dupHint'));
      return;
    }
    if (act === 'compare') {
      if (selectedProducts().length < 2) {
        ctx.toast(t('list.compareEmpty'));
        return;
      }
      state.view = 'compare';
      renderList();
      scroll.scrollTop = 0;
      return;
    }
    if (act === 'back') {
      state.view = 'list';
      renderList();
      return;
    }
    if (act === 'copy') {
      const products = selectedProducts();
      if (products.length < 2) return;
      const text = toText(products, ctx.lang);
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      ctx.toast(t('list.copied'));
      return;
    }
    if (act === 'download-csv' || act === 'download-md') {
      const products = selectedProducts();
      if (products.length < 2) return;
      const isCsv = act === 'download-csv';
      const text = isCsv ? toCsv(products, ctx.lang) : toMarkdown(products, ctx.lang);
      await download(text, `Extract Compare/comparison.${isCsv ? 'csv' : 'md'}`);
      ctx.toast(t('list.downloaded'));
      return;
    }
    if (act === 'print') {
      const products = selectedProducts();
      if (products.length < 2) return;
      const text = toText(products, ctx.lang).replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const w = window.open('', '_blank');
      if (w) {
        w.document.write(`<html><head><title>${esc(t('list.title'))}</title></head><body><pre style="font:14px/1.6 system-ui;white-space:pre-wrap">${text}</pre></body></html>`);
        w.document.close();
        w.print();
      }
      return;
    }
    if (act === 'ad-dismiss') {
      const card = target.closest<HTMLElement>('[data-ad-id]');
      if (card?.dataset.adId) {
        await dismissAd(card.dataset.adId);
        card.remove();
        const ad = await pickAd('list-footer', ctx.settings.showAds);
        if (ad) trackClick(ad.id).catch(() => {});
      }
      return;
    }
    if (act === 'ad-cta') {
      const card = target.closest<HTMLElement>('[data-ad-id]');
      if (card?.dataset.adId) trackClick(card.dataset.adId).catch(() => {});
    }
  });

  (ctx as unknown as { _rerun?: () => void })._rerun = () => {
    renderList();
  };
}
