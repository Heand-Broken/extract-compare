(function () {
  const q = new URLSearchParams(location.search);
  const theme = q.get('theme') || 'light';
  const lang = q.get('lang') || 'en';
  const view = q.get('view') || 'list';

  chrome.storage.local.set({ settings: {
    theme, showAds: q.get('ads') !== '0', locale: lang, manualEntry: true,
  }});

  // 两份真实的 Product JSON-LD（schema.org 标准），含不同规格维度，测试对齐
  const productA = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'ThinkPad X1 Carbon Gen 12',
    brand: { '@type': 'Brand', name: 'Lenovo' },
    sku: 'X1C-G12',
    offers: {
      '@type': 'Offer',
      price: 1899,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: 'https://shop.example.com/thinkpad-x1-carbon-g12',
    },
    additionalProperty: [
      { '@type': 'PropertyValue', name: 'Processor', value: 'Intel Core Ultra 7 155H' },
      { '@type': 'PropertyValue', name: 'RAM', value: '32 GB' },
      { '@type': 'PropertyValue', name: 'Storage', value: '1 TB SSD' },
      { '@type': 'PropertyValue', name: 'Screen', value: '14 inch 2880x1800' },
      { '@type': 'PropertyValue', name: 'Weight', value: '1.09 kg' },
    ],
  };
  const productB = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'MacBook Air 13 M3',
    brand: { '@type': 'Brand', name: 'Apple' },
    sku: 'MBA-M3-13',
    offers: {
      '@type': 'AggregateOffer',
      lowPrice: 1099,
      highPrice: 1499,
      priceCurrency: 'USD',
      availability: 'https://schema.org/PreOrder',
      url: 'https://shop.example.org/macbook-air-m3?id=42&utm_source=feed',
    },
    additionalProperty: [
      { '@type': 'PropertyValue', name: 'Processor', value: 'Apple M3' },
      { '@type': 'PropertyValue', name: 'RAM', value: '16 GB' },
      { '@type': 'PropertyValue', name: 'Storage', value: '512 GB SSD' },
      { '@type': 'PropertyValue', name: 'Battery life', value: '18 hours' },
    ],
  };

  let toggle = 0;
  window.__MOCK_READ__ = () => {
    const isA = toggle++ % 2 === 0;
    return {
      ok: true,
      jsonLd: [JSON.stringify(isA ? productA : productB)],
      microdataHtml: '',
      og: {},
      domCandidates: [],
      host: isA ? 'shop.example.com' : 'shop.example.org',
      title: isA ? productA.name : productB.name,
      url: isA ? productA.offers.url : productB.offers.url,
      at: Date.now(),
    };
  };

  const waitFor = (fn, cb, tries = 100) => {
    let n = 0;
    const timer = setInterval(() => {
      const hit = fn();
      if (hit) { clearInterval(timer); cb(hit); }
      else if (++n > tries) { clearInterval(timer); document.body.dataset.ready = 'timeout'; }
    }, 100);
  };

  waitFor(() => document.querySelector('.tab[data-view]'), () => {
    document.documentElement.dataset.theme = theme;
    if (view === 'settings') {
      const btn = document.querySelector('.tab[data-view="settings"]');
      if (btn) btn.click();
      document.body.dataset.ready = '1';
      return;
    }
    if (view === 'compare') {
      waitFor(() => document.querySelector('#read-btn'), () => {
        const clickAndAdd = () => {
          const readBtn = document.querySelector('#read-btn');
          if (!readBtn) return;
          readBtn.click();
          waitFor(() => document.querySelector('.add-btn:not([disabled])'), () => {
            document.querySelector('.add-btn').click();
          }, 30);
        };
        clickAndAdd();
        waitFor(() => document.querySelectorAll('.job-row').length >= 1, () => {
          clickAndAdd();
          waitFor(() => document.querySelectorAll('.job-row').length >= 2, () => {
            const selAll = Array.from(document.querySelectorAll('[data-act="select-all"]'))[0];
            if (selAll) selAll.click();
            waitFor(() => document.querySelector('[data-act="compare"]:not([disabled])'), () => {
              document.querySelector('[data-act="compare"]').click();
              waitFor(() => document.querySelector('.compare-table'), () => {
                document.body.dataset.ready = '1';
              }, 30);
            }, 30);
          }, 30);
        }, 30);
      }, 40);
      return;
    }
    // 默认：抓取 + 加入清单
    const readBtn = document.querySelector('#read-btn');
    if (readBtn) readBtn.click();
    waitFor(() => document.querySelector('.job-card'), () => {
      const addBtn = document.querySelector('.add-btn');
      if (addBtn) addBtn.click();
      waitFor(() => document.querySelectorAll('.job-row').length >= 1, () => {
        document.body.dataset.ready = '1';
      }, 40);
    }, 40);
  });
})();
