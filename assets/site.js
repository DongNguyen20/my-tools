// Shared chrome for every page. A tool only needs, in its <head>:
//   <script src="/assets/site.js" defer></script>
// and gets the top bar (back to home, current tool, tool menu, GitHub) and the favicon.
// The home page renders its cards from TOOLS too, so a new tool = one entry below.
(() => {
  const REPO = 'https://github.com/DongNguyen20/my-tools';

  const TOOLS = [
    {
      slug: 'ghep-anh',
      name: 'Ghép ảnh in giấy',
      short: 'Xếp ảnh lên giấy, xuất PDF / Word',
      desc: 'Xếp nhiều ảnh lên một tờ A4, A3…, tự xoay cho hình to nhất, kéo thả để đổi thứ tự rồi xuất PDF hoặc Word để in và cắt.',
      tags: ['Ảnh', 'PDF', 'Word', 'In ấn'],
      color: '#0f4c5c',
      icon: '<rect x="4" y="3" width="16" height="18" rx="2"/><rect x="7" y="6" width="4.5" height="5" rx=".8"/><rect x="12.5" y="6" width="4.5" height="5" rx=".8"/><rect x="7" y="13" width="4.5" height="5" rx=".8"/><rect x="12.5" y="13" width="4.5" height="5" rx=".8"/>',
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
  const GITHUB = '<svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';

  const slug = location.pathname.split('/').filter(Boolean)[0] || '';
  const current = TOOLS.find(tool => tool.slug === slug);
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
.tk-gh{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:10px;color:var(--tk-mute)}
.tk-gh:hover{background:var(--tk-hover);color:var(--tk-ink)}
.tk-bar a:focus-visible,.tk-bar button:focus-visible{outline:3px solid #ff6b4a;outline-offset:2px}
.tk-pop{position:absolute;right:0;top:calc(100% + 8px);width:min(340px,calc(100vw - 32px));padding:8px;background:var(--tk-bg);color:var(--tk-ink);border:1px solid var(--tk-line);border-radius:16px;box-shadow:0 18px 48px rgba(10,30,35,.2)}
.tk-pop[hidden]{display:none}
.tk-pop-h{margin:6px 10px;font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--tk-mute)}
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
@media (prefers-reduced-motion:reduce){.tk-btn .tk-caret{transition:none}}`;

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
    const items = TOOLS.map(tool => `<li><a href="/${tool.slug}/"${tool === current ? ' aria-current="page"' : ''}>
        <span class="tk-ico" style="background:${tool.color}">${svg(tool.icon, 20)}</span>
        <span><b>${tool.name}</b><small>${tool.short}</small></span>
        ${tool === current ? '<span class="tk-now">Đang mở</span>' : ''}</a></li>`).join('');
    nav.innerHTML = `
      <a class="tk-home" href="/"${current ? ' aria-label="Về trang chủ Tools"' : ''}>
        ${current ? svg(ICON.back, 20, 'tk-chev') : ''}${LOGO}<span class="tk-name">Tools</span></a>
      ${current ? `<span class="tk-sep" aria-hidden="true">/</span><span class="tk-cur" aria-current="page">${current.name}</span>` : ''}
      <span class="tk-fill"></span>
      <div class="tk-menu">
        <button type="button" class="tk-btn" aria-expanded="false" aria-controls="tk-pop">${svg(ICON.grid, 18)}<span class="tk-btn-t">Công cụ</span>${svg(ICON.caret, 16, 'tk-caret')}</button>
        <div class="tk-pop" id="tk-pop" hidden>
          <p class="tk-pop-h">Công cụ</p>
          <ul>${items}</ul>
          <a class="tk-all" href="/">Xem tất cả công cụ ${svg(ICON.arrow, 16)}</a>
        </div>
      </div>
      <a class="tk-gh" href="${REPO}" target="_blank" rel="noopener" aria-label="Mã nguồn trên GitHub">${GITHUB}</a>`;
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
      <span class="card-ico">${svg(tool.icon, 26)}</span>
      <span class="card-name">${tool.name}</span>
      <span class="card-desc">${tool.desc}</span>
      <span class="card-tags">${tool.tags.map(tag => `<span>${tag}</span>`).join('')}</span>
      <span class="card-go">Mở công cụ ${svg(ICON.arrow, 18)}</span></a></li>`;
  }

  function home() {
    const list = document.getElementById('tool-list');
    if (!list) return;
    const input = document.getElementById('tool-search');
    const count = document.getElementById('tool-count');
    const empty = document.getElementById('tool-empty');
    const soon = list.innerHTML; // the "more coming" card written in the page
    const index = TOOLS.map(tool => ({ tool, key: fold([tool.name, tool.desc, ...tool.tags].join(' ')) }));

    const draw = () => {
      const query = fold(input.value.trim());
      const hits = index.filter(item => !query || query.split(/\s+/).every(word => item.key.includes(word)));
      list.innerHTML = hits.map(item => card(item.tool)).join('') + (query ? '' : soon);
      count.textContent = query ? `${hits.length} / ${TOOLS.length} công cụ` : `${TOOLS.length} công cụ`;
      empty.hidden = hits.length > 0;
      empty.querySelector('q').textContent = input.value.trim();
    };
    input.addEventListener('input', draw);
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
