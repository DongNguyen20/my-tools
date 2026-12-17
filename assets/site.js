// Shared chrome for every page. A tool only needs, in its <head>:
//   <script src="/assets/site.js" defer></script>
// and gets the top bar (back to home, current tool, tool menu) and the favicon.
// The home page renders its cards from TOOLS too, so a new tool = one entry below.
(() => {

  // Groups shown in the menu and on the home page, in this order. A tool joins a group with `cat: '<id>'`.
  // `desc` describes the whole group (not today's tools), so new tools fit without rewording it.
  const CATS = [
    {
      id: 'convert', name: 'Chuyển đổi file', color: '#1d4ed8',
      desc: 'Đổi file từ định dạng này sang định dạng khác',
      icon: '<path d="M4 8h14l-4-4"/><path d="M20 16H6l4 4"/>',
    },
    {
      id: 'pdf', name: 'Chỉnh sửa PDF', color: '#c2410c',
      desc: 'Sắp xếp, gộp, tách và sửa trang trong file PDF',
      icon: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    },
    {
      id: 'image', name: 'Ảnh & in ấn', color: '#0f4c5c',
      desc: 'Ghép, chỉnh và chuẩn bị ảnh để in',
      icon: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-9 9"/>',
    },
    {
      id: 'device', name: 'Máy tính', color: '#4338ca',
      desc: 'Theo dõi và điều khiển chính máy đang dùng (cần cài thêm một phần nhỏ chạy trên máy)',
      icon: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    },
  ];

  // `input` (optional) lets the home page suggest the tool for dropped files and hand them over:
  //   kind: a key of KINDS · many: takes several files at once · does(n): what it will do with n such files.
  // The tool page must read its files from <input type="file" id="file"> (change event).
  const TOOLS = [
    {
      slug: 'ghep-anh',
      cat: 'image',
      input: { kind: 'image', many: true, does: n => (n > 1 ? `Xếp ${n} ảnh lên giấy để in` : 'Đặt ảnh lên giấy để in') },
      name: 'Ghép ảnh in giấy',
      short: 'Xếp ảnh lên giấy, xuất PDF / Word',
      desc: 'Xếp nhiều ảnh lên một tờ A4, A3…, tự xoay cho hình to nhất, kéo thả để đổi thứ tự rồi xuất PDF hoặc Word để in và cắt.',
      tags: ['Ảnh', 'PDF', 'Word', 'In ấn'],
      color: '#0f4c5c',
      icon: '<rect x="4" y="3" width="16" height="18" rx="2"/><rect x="7" y="6" width="4.5" height="5" rx=".8"/><rect x="12.5" y="6" width="4.5" height="5" rx=".8"/><rect x="7" y="13" width="4.5" height="5" rx=".8"/><rect x="12.5" y="13" width="4.5" height="5" rx=".8"/>',
    },
    {
      slug: 'anh-the',
      cat: 'image',
      input: { kind: 'image', many: true, does: n => (n > 1 ? `Cắt ${n} ảnh thẻ 3×4,6 cm rồi xếp lên giấy in` : 'Cắt ảnh thẻ 3×4,6 cm rồi xếp lên giấy in') },
      name: 'Ảnh thẻ in giấy',
      short: 'Cắt ảnh 3×4,6 cm, xếp lên giấy in',
      desc: 'Căn khuôn mặt vào giữa khung ảnh thẻ 3×4,6 cm (hoặc 3×4, 4×6…), rồi tự xếp nhiều bản lên A4 hay giấy ảnh 10×15, xuất PDF hoặc JPG để in và cắt.',
      tags: ['Ảnh', 'Ảnh thẻ', 'PDF', 'In ấn'],
      color: '#0e7490',
      icon: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7.5 18.5c.8-2.4 2.5-3.5 4.5-3.5s3.7 1.1 4.5 3.5"/>',
    },
    {
      slug: 'word-sang-pdf',
      cat: 'convert',
      input: { kind: 'docx', does: () => 'Lưu file Word thành PDF' },
      name: 'Word sang PDF',
      short: 'File .docx thành PDF',
      desc: 'Mở file Word (.docx), xem trước từng trang rồi lưu thành PDF, chữ vẫn bôi đen và tìm kiếm được.',
      tags: ['Word', 'PDF'],
      color: '#1d4ed8',
      icon: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5"/><path d="M13 3v5h5v3"/><path d="M8 13h4M8 17h2"/><path d="M15 18h6m-2.5-2.5L21 18l-2.5 2.5"/>',
    },
    {
      slug: 'pdf-sang-word',
      cat: 'convert',
      input: { kind: 'pdf', does: () => 'Chuyển PDF sang Word để sửa chữ' },
      name: 'PDF sang Word',
      short: 'PDF thành file .docx sửa được',
      desc: 'Lấy chữ trong PDF ra file Word để sửa (giữ đậm, nghiêng, cỡ chữ, căn lề), hoặc giữ nguyên hình từng trang.',
      tags: ['PDF', 'Word'],
      color: '#b42318',
      icon: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"/><path d="M13 3v5h5v2"/><path d="M8 13h5M8 17h2"/><path d="m14.5 21 .8-3.3 4.4-4.4 2.5 2.5-4.4 4.4z"/>',
    },
    {
      slug: 'gop-tach-pdf',
      cat: 'pdf',
      input: { kind: 'pdf', many: true, does: n => (n > 1 ? `Gộp ${n} file PDF thành một` : 'Tách, xoay, xoá hoặc sắp xếp lại trang') },
      name: 'Gộp / tách PDF',
      short: 'Gộp, sắp xếp, xoay, tách trang',
      desc: 'Gộp nhiều file PDF, kéo thả sắp xếp lại trang, xoay hoặc xoá trang, tách ra từng trang hay theo khoảng trang.',
      tags: ['PDF', 'Gộp', 'Tách'],
      color: '#c2410c',
      icon: '<rect x="8" y="3" width="12" height="15" rx="2"/><path d="M16 21H6a2 2 0 0 1-2-2V7"/><path d="M11.5 8h5M11.5 12h5"/>',
    },
    {
      slug: 'port-hub',
      cat: 'device',
      name: 'Port Hub',
      short: 'Cổng & tiến trình chạy ngầm',
      desc: 'Xem cổng nào đang mở, app dev nào chạy ngầm trên máy, tắt/bật bằng một nút. Cần cài một agent nhỏ (Windows, macOS).',
      tags: ['Dev', 'Windows', 'macOS'],
      color: '#4338ca',
      icon: '<rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"/>',
    },
  ];

  const svg = (inner, size = 24, cls = '') =>
    `<svg class="${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const ICON = {
    back: '<path d="m15 18-6-6 6-6"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
    caret: '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    upload: '<path d="M12 15V4m-4.5 4.5L12 4l4.5 4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
  };
  const LOGO = '<svg class="tk-logo" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0f4c5c"/><rect x="8" y="8" width="7" height="7" rx="2" fill="#fff"/><rect x="17" y="8" width="7" height="7" rx="2" fill="#ff6b4a"/><rect x="8" y="17" width="7" height="7" rx="2" fill="#fff" opacity=".55"/><rect x="17" y="17" width="7" height="7" rx="2" fill="#fff"/></svg>';

  const slug = location.pathname.split('/').filter(Boolean)[0] || '';
  const current = TOOLS.find(tool => tool.slug === slug);
  /** Categories with their tools, empty ones left out. */
  const grouped = (tools = TOOLS) => CATS
    .map(cat => ({ cat, tools: tools.filter(tool => tool.cat === cat.id) }))
    .filter(group => group.tools.length);

  /* ---------------- file kinds, handing files from the home page to a tool ---------------- */
  const KINDS = {
    pdf: { name: 'PDF', test: f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name) },
    docx: { name: 'Word', test: f => /\.docx$/i.test(f.name) || f.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
    doc: { name: 'Word cũ (.doc)', test: f => /\.doc$/i.test(f.name) || f.type === 'application/msword' },
    image: { name: 'ảnh', test: f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(f.name) },
  };
  const kindOf = file => Object.keys(KINDS).find(kind => KINDS[kind].test(file)) || '';
  const fmtSize = bytes => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`);
  const esc = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // Files are parked in IndexedDB (they never leave the device) and picked up by the tool page.
  const HANDOFF = 'mo';
  function store(mode, work) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open('tools', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('handoff');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction('handoff', mode);
        const request = work(tx.objectStore('handoff'));
        tx.oncomplete = () => { db.close(); resolve(request && request.result); };
        tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
      };
    });
  }
  const parkFiles = files => store('readwrite', s => s.put({ files, at: Date.now() }, 'files'));
  const takeFiles = () => store('readwrite', s => { const get = s.get('files'); s.delete('files'); return get; });

  /** On a tool page opened as /<tool>/?mo: feed the parked files to its file input. */
  async function receive() {
    const params = new URLSearchParams(location.search);
    if (!current || !params.has(HANDOFF)) return;
    params.delete(HANDOFF);
    history.replaceState(history.state, '', location.pathname + (String(params) ? `?${params}` : '') + location.hash);
    let record;
    try { record = await takeFiles(); } catch { return; }
    const input = document.getElementById('file');
    if (!record || !input || Date.now() - record.at > 30 * 60 * 1000) return;
    try {
      const transfer = new DataTransfer();
      for (const f of record.files) transfer.items.add(f instanceof File ? f : new File([f], f.name || 'file', { type: f.type }));
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    } catch { /* very old browser: the user picks the file again */ }
  }

  const fold = text => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

  const CSS = `
.tk-bar,.tk-pop{--tk-bg:#fff;--tk-ink:#132023;--tk-mute:#5b6b6e;--tk-line:#e0e7e8;--tk-hover:#eef4f4;--tk-brand:#0f4c5c}
@media (prefers-color-scheme:dark){.tk-bar,.tk-pop{--tk-bg:#121a1c;--tk-ink:#e7eeee;--tk-mute:#98a9ab;--tk-line:#263235;--tk-hover:#1d292c;--tk-brand:#6fc2d2}}
.tk-bar{position:relative;z-index:40;display:flex;align-items:center;gap:6px;height:60px;padding:0 max(4vw,16px);background:var(--tk-bg);color:var(--tk-ink);border-bottom:1px solid var(--tk-line);font:500 15px/1.3 "Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",sans-serif;box-sizing:border-box}
.tk-bar *,.tk-bar *::before,.tk-bar *::after{box-sizing:border-box}
.tk-sticky{position:sticky;top:0;background:color-mix(in srgb,var(--tk-bg) 80%,transparent);-webkit-backdrop-filter:saturate(1.4) blur(12px);backdrop-filter:saturate(1.4) blur(12px)}
.tk-home{display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 10px 0 6px;margin-left:-6px;border-radius:12px;color:inherit;text-decoration:none;font-weight:700;font-size:17px;letter-spacing:-.01em;white-space:nowrap}
.tk-home:hover{background:var(--tk-hover)}
.tk-home .tk-chev{color:var(--tk-mute);margin-right:-2px}
.tk-logo{flex:none;display:block}
.tk-sep{color:var(--tk-line);font-size:22px;font-weight:300;margin:0 2px}
.tk-cur{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--tk-mute)}
.tk-fill{flex:1}
.tk-menu{position:relative}
.tk-btn{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 12px;border:1px solid var(--tk-line);border-radius:10px;background:transparent;color:inherit;font:inherit;cursor:pointer;white-space:nowrap}
.tk-btn:hover,.tk-btn[aria-expanded=true]{background:var(--tk-hover)}
.tk-btn .tk-caret{transition:transform .15s}
.tk-btn[aria-expanded=true] .tk-caret{transform:rotate(180deg)}
.tk-bar a:focus-visible,.tk-bar button:focus-visible{outline:3px solid #ff6b4a;outline-offset:2px}
.tk-pop{position:absolute;right:0;top:calc(100% + 8px);width:min(340px,calc(100vw - 32px));max-height:calc(100dvh - 84px);overflow-y:auto;overscroll-behavior:contain;padding:8px;background:var(--tk-bg);color:var(--tk-ink);border:1px solid var(--tk-line);border-radius:16px;box-shadow:0 18px 48px rgba(10,30,35,.2)}
.tk-pop[hidden]{display:none}
.tk-pop .tk-pop-h:first-child{margin-top:6px}
.tk-pop ul+.tk-pop-h{padding-top:12px;border-top:1px solid var(--tk-line)}
.tk-pop-h{display:flex;align-items:center;gap:8px;margin:14px 10px 4px;font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--tk-mute)}
.tk-pop-h svg{flex:none;color:var(--tk-c)}
@media (prefers-color-scheme:dark){.tk-pop-h svg{color:color-mix(in srgb,var(--tk-c) 45%,#fff)}}
.tk-pop-h span{margin-left:auto;font-weight:500;letter-spacing:0}
.tk-pop li+li{margin-top:2px}
.tk-pop ul{list-style:none;margin:0;padding:0}
.tk-pop li a{display:flex;align-items:center;gap:12px;padding:10px;border-radius:12px;color:inherit;text-decoration:none}
.tk-pop li a:hover,.tk-pop li a[aria-current=page]{background:var(--tk-hover)}
.tk-ico{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:10px;color:#fff;flex:none}
.tk-pop b{display:block;font-weight:600;font-size:15px}
.tk-pop small{display:block;color:var(--tk-mute);font-size:13px;font-weight:400}
.tk-now{margin-left:auto;padding-left:8px;font-size:12px;font-weight:600;color:var(--tk-brand);white-space:nowrap}
.tk-all{display:flex;align-items:center;justify-content:space-between;margin-top:6px;padding:12px 10px 6px;border-top:1px solid var(--tk-line);color:var(--tk-brand);text-decoration:none;font-weight:600;font-size:14px}
.tk-all:hover{text-decoration:underline}
@media (max-width:560px){.tk-in-tool .tk-name,.tk-btn-t{display:none}.tk-btn{padding:0 10px}}
@media (prefers-reduced-motion:reduce){.tk-btn .tk-caret{transition:none}}
@media print{.tk-bar{display:none!important}}`;

  function injectHead() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.append(style);
    if (!document.querySelector('link[rel~="icon"]')) {
      const link = document.createElement('link');
      link.rel = 'icon';
      link.type = 'image/svg+xml';
      link.href = '/favicon.svg';
      document.head.append(link);
    }
  }

  function bar() {
    const nav = document.createElement('header');
    nav.className = 'tk-bar' + (current ? ' tk-in-tool' : '') + (document.body.dataset.bar === 'sticky' ? ' tk-sticky' : '');
    const item = tool => `<li><a href="/${tool.slug}/"${tool === current ? ' aria-current="page"' : ''}>
        <span class="tk-ico" style="background:${tool.color}">${svg(tool.icon, 20)}</span>
        <span><b>${tool.name}</b><small>${tool.short}</small></span>
        ${tool === current ? '<span class="tk-now">Đang mở</span>' : ''}</a></li>`;
    const groups = grouped().map(({ cat, tools }) =>
      `<p class="tk-pop-h" id="tk-g-${cat.id}" style="--tk-c:${cat.color}">${svg(cat.icon, 16)}${cat.name}<span>${tools.length}</span></p><ul aria-labelledby="tk-g-${cat.id}">${tools.map(item).join('')}</ul>`).join('');
    nav.innerHTML = `
      <a class="tk-home" href="/"${current ? ' aria-label="Về trang chủ Tools"' : ''}>
        ${current ? svg(ICON.back, 20, 'tk-chev') : ''}${LOGO}<span class="tk-name">Tools</span></a>
      ${current ? `<span class="tk-sep" aria-hidden="true">/</span><span class="tk-cur" aria-current="page">${current.name}</span>` : ''}
      <span class="tk-fill"></span>
      <div class="tk-menu">
        <button type="button" class="tk-btn" aria-expanded="false" aria-controls="tk-pop">${svg(ICON.grid, 18)}<span class="tk-btn-t">Công cụ</span>${svg(ICON.caret, 16, 'tk-caret')}</button>
        <div class="tk-pop" id="tk-pop" hidden>
          ${groups}
          <a class="tk-all" href="/">Xem tất cả công cụ ${svg(ICON.arrow, 16)}</a>
        </div>
      </div>`;
    document.body.prepend(nav);

    const button = nav.querySelector('.tk-btn');
    const pop = nav.querySelector('.tk-pop');
    const open = value => { pop.hidden = !value; button.setAttribute('aria-expanded', String(value)); };
    button.addEventListener('click', () => open(pop.hidden));
    document.addEventListener('click', event => { if (!pop.hidden && !event.target.closest('.tk-menu')) open(false); });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !pop.hidden) { open(false); button.focus(); }
    });
  }

  function card(tool) {
    return `<li><a class="card" href="/${tool.slug}/" title="${esc(tool.desc)}" style="--c:${tool.color}">
      <span class="card-top"><span class="card-ico">${svg(tool.icon, 22)}</span><span class="card-arrow">${svg(ICON.arrow, 18)}</span></span>
      <span class="card-name">${tool.name}</span>
      <span class="card-desc">${tool.desc}</span>
      <span class="card-short">${tool.short}</span></a></li>`;
  }

  /** Home page: one tab per group, a search across all groups. The open tab is kept in the URL hash (#pdf…). */
  function home() {
    const list = document.getElementById('tool-list');
    if (!list) return;
    const input = document.getElementById('tool-search');
    const empty = document.getElementById('tool-empty');
    const tabs = document.getElementById('tool-tabs');
    const groups = grouped();
    const catName = Object.fromEntries(CATS.map(cat => [cat.id, cat.name]));
    // words without accents; a query word must be the start of one of them ("anh" finds "ảnh", not "thành")
    const words = text => fold(text).split(/[^a-z0-9]+/).filter(Boolean);
    const index = TOOLS.map(tool => ({ tool, words: words([tool.name, tool.short, tool.desc, catName[tool.cat], ...tool.tags].join(' ')) }));
    const matches = (item, query) => query.every(q => item.words.some(word => word.startsWith(q)));
    const ALL = 'all'; // the "Tất cả" tab, the default; it has no hash
    const fromHash = () => groups.find(group => `#${group.cat.id}` === location.hash)?.cat.id || ALL;
    let chosen = fromHash(); // tab picked by the user
    let active = chosen;

    tabs.innerHTML = [{ cat: { id: ALL, name: 'Tất cả', icon: ICON.grid, color: '' }, tools: TOOLS }, ...groups].map(({ cat, tools }) => `<button type="button" role="tab" id="tab-${cat.id}" data-cat="${cat.id}" aria-controls="tool-list"${cat.color ? ` style="--c:${cat.color}"` : ''}>
        ${svg(cat.icon, 18)}<span>${cat.name}</span><span class="n">${tools.length}</span></button>`).join('');
    const buttons = [...tabs.querySelectorAll('[role=tab]')];

    const select = (id, { focus = false, remember = true } = {}) => {
      chosen = id;
      if (remember) history.replaceState(history.state, '', `${location.pathname}${location.search}${id === ALL ? '' : `#${id}`}`);
      draw();
      const button = buttons.find(b => b.dataset.cat === id);
      button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (focus) button.focus();
    };
    tabs.addEventListener('click', event => {
      const button = event.target.closest('[role=tab]');
      if (!button) return;
      input.value = ''; // picking a tab leaves the search
      select(button.dataset.cat);
    });
    tabs.addEventListener('keydown', event => {
      const i = buttons.findIndex(b => b.dataset.cat === active);
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: buttons.length - 1 }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      select(buttons[(to + buttons.length) % buttons.length].dataset.cat, { focus: true });
    });
    addEventListener('hashchange', () => { const id = fromHash(); if (id !== chosen) select(id, { remember: false }); });

    const draw = () => {
      const text = input.value.trim();
      const query = words(text);
      const searching = query.length > 0;
      const hits = index.filter(item => !searching || matches(item, query)).map(item => item.tool);
      const per = Object.fromEntries(groups.map(({ cat }) => [cat.id, hits.filter(tool => tool.cat === cat.id)]));
      per[ALL] = hits;
      active = searching ? ALL : chosen; // search results always cover every group
      for (const button of buttons) {
        const id = button.dataset.cat;
        const on = id === active;
        button.setAttribute('aria-selected', String(on));
        button.tabIndex = on ? 0 : -1;
        button.querySelector('.n').textContent = per[id].length;
        button.classList.toggle('none', !per[id].length);
      }
      list.setAttribute('aria-labelledby', `tab-${active}`);
      list.hidden = !hits.length;
      if (searching || active === ALL) {
        // "Tất cả" and search results: one list, A to Z (Vietnamese order)
        const head = searching ? `${hits.length} kết quả cho “${esc(text)}”` : 'Sắp xếp theo tên, A → Z';
        const sorted = [...hits].sort((x, y) => x.name.localeCompare(y.name, 'vi', { sensitivity: 'base' }));
        list.innerHTML = `
          <p class="tab-desc"><span>${head}</span><span>${hits.length} công cụ</span></p>
          <ul class="grid">${sorted.map(card).join('')}</ul>`;
      } else {
        const cat = CATS.find(c => c.id === active);
        list.innerHTML = `
          <p class="tab-desc"><span>${cat.desc}</span><span>${per[active].length} công cụ</span></p>
          <ul class="grid">${per[active].map(card).join('')}</ul>`;
      }
      empty.hidden = hits.length > 0;
      empty.querySelector('q').textContent = text;
    };
    input.addEventListener('input', draw);
    input.addEventListener('keydown', event => { if (event.key === 'Escape' && input.value) { input.value = ''; draw(); } });
    document.getElementById('tool-reset').addEventListener('click', () => { input.value = ''; draw(); input.focus(); });
    document.addEventListener('keydown', event => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey) { event.preventDefault(); input.focus(); }
    });
    draw();
  }

  /** Home page: drop files anywhere on the page (or pick them) and get the tools that can take them. */
  function finder() {
    const zone = document.getElementById('dz');
    if (!zone) return;
    const idle = document.getElementById('dz-idle');
    const result = document.getElementById('dz-result');
    const input = document.getElementById('dz-file');
    let picks = [];

    idle.addEventListener('click', () => input.click());
    idle.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); input.click(); }
    });
    input.addEventListener('change', () => { if (input.files.length) show([...input.files]); input.value = ''; });

    let depth = 0;
    const hasFiles = event => [...((event.dataTransfer && event.dataTransfer.types) || [])].includes('Files');
    const dragging = on => { document.body.classList.toggle('dz-dragging', on); if (!on) depth = 0; };
    document.addEventListener('dragenter', event => { if (hasFiles(event)) { event.preventDefault(); if (depth++ === 0) dragging(true); } });
    document.addEventListener('dragleave', event => { if (hasFiles(event) && --depth <= 0) dragging(false); });
    document.addEventListener('dragover', event => { if (hasFiles(event)) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; } });
    document.addEventListener('drop', event => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragging(false);
      if (event.dataTransfer.files.length) show([...event.dataTransfer.files]);
    });

    /** Tools that can take some of the files, the ones using the most files first, then in TOOLS order. */
    function suggest(files) {
      const byKind = {};
      for (const file of files) (byKind[kindOf(file)] ||= []).push(file);
      const found = TOOLS
        .filter(tool => tool.input && byKind[tool.input.kind])
        .map((tool, order) => {
          const matched = byKind[tool.input.kind];
          const use = tool.input.many ? matched : matched.slice(0, 1);
          return { tool, use, skipped: matched.length - use.length, order };
        })
        .sort((a, b) => b.use.length - a.use.length || a.order - b.order);
      return { byKind, found };
    }

    function show(files) {
      const { byKind, found } = suggest(files);
      picks = found;
      const usable = new Set(found.map(pick => pick.tool.input.kind));
      const mixed = Object.keys(byKind).length > 1;
      const counts = Object.entries(byKind).map(([kind, list]) => `${list.length} ${kind ? KINDS[kind].name : 'file khác'}`).join(', ');
      const title = files.length === 1 ? files[0].name : `${files.length} file`;
      const subtitle = files.length === 1 ? `${KINDS[kindOf(files[0])]?.name || 'Không rõ loại'} · ${fmtSize(files[0].size)}` : counts;
      const chips = files.length > 1
        ? `<ul class="dz-files">${files.slice(0, 6).map(file => `<li>${svg(ICON.file, 14)}<span>${esc(file.name)}</span></li>`).join('')}${files.length > 6 ? `<li class="more">+${files.length - 6}</li>` : ''}</ul>`
        : '';
      const notes = [];
      if (byKind.doc) notes.push('File .doc đời cũ: mở bằng Word, chọn Lưu thành .docx rồi thả lại vào đây.');
      const orphans = files.filter(file => { const kind = kindOf(file); return kind !== 'doc' && !usable.has(kind); });
      if (orphans.length) notes.push(`Chưa có công cụ cho: ${orphans.slice(0, 3).map(file => `<b>${esc(file.name)}</b>`).join(', ')}${orphans.length > 3 ? ` và ${orphans.length - 3} file khác` : ''}.`);

      const list = found.map((pick, i) => {
        const kind = KINDS[pick.tool.input.kind].name;
        const extra = [pick.tool.name];
        if (mixed) extra.push(`dùng ${pick.use.length} ${kind}`);
        if (pick.skipped) extra.push('chỉ dùng file đầu tiên');
        return `<li><a class="sg" href="/${pick.tool.slug}/" data-i="${i}" style="--c:${pick.tool.color}">
          <span class="sg-ico">${svg(pick.tool.icon, 20)}</span>
          <span class="sg-t"><b>${pick.tool.input.does(pick.use.length)}</b><small>${extra.join(' · ')}</small></span>
          ${i === 0 && found.length > 1 ? '<span class="sg-best">Phù hợp nhất</span>' : ''}
          <span class="sg-go">${svg(ICON.arrow, 18)}</span></a></li>`;
      }).join('');

      result.innerHTML = `
        <div class="dz-head">
          <span class="dz-badge">${svg(ICON.file, 20)}</span>
          <div class="dz-name"><b title="${esc(title)}">${esc(title)}</b><small>${subtitle}</small></div>
          <button type="button" class="dz-reset">${svg(ICON.x, 16)}<span>Chọn file khác</span></button>
        </div>
        ${chips}
        ${found.length ? `<p class="dz-label" id="dz-label">${found.length > 1 ? 'Bạn muốn làm gì với file này?' : 'Công cụ phù hợp'}</p><ol class="sg-list" aria-labelledby="dz-label">${list}</ol>` : ''}
        ${notes.map(note => `<p class="dz-note">${note}</p>`).join('')}
        ${found.length ? '' : '<p class="dz-note">Bạn có thể xem danh sách công cụ bên dưới.</p>'}`;
      if (files.length > 1 && found.length > 1) result.querySelector('.dz-label').textContent = 'Bạn muốn làm gì với các file này?';
      idle.hidden = true;
      result.hidden = false;
      zone.classList.add('has-result');
      result.focus({ preventScroll: true }); // screen readers start at the suggestions
    }

    result.addEventListener('click', async event => {
      if (event.target.closest('.dz-reset')) {
        picks = [];
        result.hidden = true;
        result.innerHTML = '';
        idle.hidden = false;
        zone.classList.remove('has-result');
        idle.focus();
        return;
      }
      const link = event.target.closest('a.sg');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      const pick = picks[link.dataset.i];
      link.classList.add('busy');
      try {
        await parkFiles(pick.use);
        location.href = `/${pick.tool.slug}/?${HANDOFF}`;
      } catch {
        location.href = `/${pick.tool.slug}/`; // storage blocked (private mode…): open the tool, pick the file there
      }
    });
  }

  injectHead();
  bar();
  home();
  finder();
  // tool scripts (deferred / modules) have attached their listeners by DOMContentLoaded
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', receive); else receive();
})();
