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
  ];

  const TOOLS = [
    {
      slug: 'ghep-anh',
      cat: 'image',
      name: 'Ghép ảnh in giấy',
      short: 'Xếp ảnh lên giấy, xuất PDF / Word',
      desc: 'Xếp nhiều ảnh lên một tờ A4, A3…, tự xoay cho hình to nhất, kéo thả để đổi thứ tự rồi xuất PDF hoặc Word để in và cắt.',
      tags: ['Ảnh', 'PDF', 'Word', 'In ấn'],
      color: '#0f4c5c',
      icon: '<rect x="4" y="3" width="16" height="18" rx="2"/><rect x="7" y="6" width="4.5" height="5" rx=".8"/><rect x="12.5" y="6" width="4.5" height="5" rx=".8"/><rect x="7" y="13" width="4.5" height="5" rx=".8"/><rect x="12.5" y="13" width="4.5" height="5" rx=".8"/>',
    },
    {
      slug: 'word-sang-pdf',
      cat: 'convert',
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
      name: 'Gộp / tách PDF',
      short: 'Gộp, sắp xếp, xoay, tách trang',
      desc: 'Gộp nhiều file PDF, kéo thả sắp xếp lại trang, xoay hoặc xoá trang, tách ra từng trang hay theo khoảng trang.',
      tags: ['PDF', 'Gộp', 'Tách'],
      color: '#c2410c',
      icon: '<rect x="8" y="3" width="12" height="15" rx="2"/><path d="M16 21H6a2 2 0 0 1-2-2V7"/><path d="M11.5 8h5M11.5 12h5"/>',
    },
  ];

  const svg = (inner, size = 24, cls = '') =>
    `<svg class="${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const ICON = {
    back: '<path d="m15 18-6-6 6-6"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
    caret: '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  };
  const LOGO = '<svg class="tk-logo" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0f4c5c"/><rect x="8" y="8" width="7" height="7" rx="2" fill="#fff"/><rect x="17" y="8" width="7" height="7" rx="2" fill="#ff6b4a"/><rect x="8" y="17" width="7" height="7" rx="2" fill="#fff" opacity=".55"/><rect x="17" y="17" width="7" height="7" rx="2" fill="#fff"/></svg>';

  const slug = location.pathname.split('/').filter(Boolean)[0] || '';
  const current = TOOLS.find(tool => tool.slug === slug);
  /** Categories with their tools, empty ones left out. */
  const grouped = (tools = TOOLS) => CATS
    .map(cat => ({ cat, tools: tools.filter(tool => tool.cat === cat.id) }))
    .filter(group => group.tools.length);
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
    return `<li><a class="card" href="/${tool.slug}/" style="--c:${tool.color}">
      <span class="card-top"><span class="card-ico">${svg(tool.icon, 22)}</span><span class="card-arrow">${svg(ICON.arrow, 18)}</span></span>
      <span class="card-name">${tool.name}</span>
      <span class="card-desc">${tool.desc}</span>
      <span class="card-short">${tool.short}</span></a></li>`;
  }

  function home() {
    const list = document.getElementById('tool-list');
    if (!list) return;
    const input = document.getElementById('tool-search');
    const count = document.getElementById('tool-count');
    const empty = document.getElementById('tool-empty');
    const cats = document.getElementById('tool-cats');
    const catName = Object.fromEntries(CATS.map(cat => [cat.id, cat.name]));
    const index = TOOLS.map(tool => ({ tool, key: fold([tool.name, tool.desc, catName[tool.cat], ...tool.tags].join(' ')) }));
    let only = ''; // selected category, '' = all
    if (input.dataset.short && matchMedia('(max-width: 600px)').matches) input.placeholder = input.dataset.short;

    cats.innerHTML = [{ id: '', name: 'Tất cả', n: TOOLS.length, icon: ICON.grid }, ...grouped().map(({ cat, tools }) => ({ ...cat, n: tools.length }))]
      .map(cat => `<button type="button" data-cat="${cat.id}" aria-pressed="${cat.id === only}"${cat.color ? ` style="--c:${cat.color}"` : ''}>
        ${svg(cat.icon, 18)}<span>${cat.name}</span><span class="n">${cat.n}</span></button>`).join('');
    cats.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      only = button.dataset.cat;
      cats.querySelectorAll('button').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
      draw();
      // scrolled past the list? bring its top back under the sticky bars
      if (list.getBoundingClientRect().top < 0) list.parentElement.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });

    const draw = () => {
      const text = input.value.trim();
      const query = fold(text);
      const hits = index
        .filter(item => !query || query.split(/\s+/).every(word => item.key.includes(word)))
        .map(item => item.tool)
        .filter(tool => !only || tool.cat === only);
      list.innerHTML = grouped(hits).map(({ cat, tools }) => `
        <section class="group" aria-labelledby="g-${cat.id}" style="--c:${cat.color}">
          <div class="group-h"><h2 id="g-${cat.id}">${svg(cat.icon, 20)}${cat.name}</h2><p>${cat.desc}</p></div>
          <ul class="grid">${tools.map(card).join('')}</ul>
        </section>`).join('');
      count.hidden = !text || !hits.length;
      count.textContent = `${hits.length} kết quả cho “${text}”${only ? ` trong ${catName[only]}` : ''}`;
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

  injectHead();
  bar();
  home();
})();
