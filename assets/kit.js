// Shared helpers for the tool pages (ES module): DOM, files, downloads, drag-to-sort, pdf.js.
// Everything runs in the browser; files never leave the machine.

export const $ = (selector, root = document) => root.querySelector(selector);
export const esc = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Let the browser paint (progress messages) between heavy steps. */
export const tick = () => new Promise(resolve => setTimeout(resolve, 0));

export function fmtSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

/** File name without its extension, safe as a download name. */
export function baseName(name, fallback = 'tai-lieu') {
  const base = String(name || '').replace(/\.[^.]+$/, '').trim().replace(/[\\/:*?"<>|]+/g, '-');
  return base || fallback;
}

const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/**
 * Save a generated file. On iPhone/iPad a blob link often ends in "no app found"
 * (in-app browsers, Chrome iOS), so open the share sheet instead (Save to Files, Print, Zalo…).
 * Sharing needs a fresh tap after a long export, so if the tap has expired show a button for it.
 */
export async function download(name, blob) {
  if (IOS && navigator.canShare) {
    const file = new File([blob], name, { type: blob.type || 'application/octet-stream' });
    if (navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; }
      catch (error) {
        if (error.name === 'AbortError') return;
        if (error.name === 'NotAllowedError') { shareSheet(file); return; }
      }
    }
  }
  saveLink(name, blob);
}

function shareSheet(file) {
  document.querySelector('.kit-share')?.remove();
  const box = document.createElement('div');
  box.className = 'kit-share';
  box.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.45);display:flex;align-items:flex-end;justify-content:center;padding:16px';
  box.innerHTML = `<div style="background:#fff;color:#0f172a;border-radius:16px;padding:18px;width:100%;max-width:420px;font:15px/1.45 system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.25)">
    <div style="font-weight:600;margin-bottom:4px">File đã sẵn sàng</div>
    <div style="color:#475569;margin-bottom:14px;word-break:break-all">${esc(file.name)}</div>
    <button type="button" data-go style="width:100%;padding:13px;border:0;border-radius:10px;background:#0e7490;color:#fff;font:600 16px system-ui,sans-serif">Lưu / In file</button>
    <button type="button" data-close style="width:100%;padding:11px;margin-top:8px;border:0;border-radius:10px;background:#f1f5f9;color:#334155;font:15px system-ui,sans-serif">Đóng</button>
  </div>`;
  box.querySelector('[data-go]').onclick = async () => {
    try { await navigator.share({ files: [file] }); box.remove(); }
    catch (error) { if (error.name !== 'AbortError') { box.remove(); saveLink(file.name, file); } }
  };
  box.querySelector('[data-close]').onclick = () => box.remove();
  document.body.append(box);
}

function saveLink(name, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** A status line: say('text') or say('text', true) for an error. */
export function statusLine(element) {
  return (text, bad = false) => { element.textContent = text; element.classList.toggle('bad', bad); };
}

/**
 * Drop zone + hidden <input type=file>: click / Enter opens the picker, files can be dropped.
 * accept(file) filters; onFiles(files) gets the accepted ones; onReject() runs when none passed.
 */
export function setupDrop({ drop, input, accept = () => true, onFiles, onReject = () => {} }) {
  const take = list => {
    const files = [...list].filter(accept);
    if (files.length) onFiles(files); else if (list.length) onReject();
  };
  drop.addEventListener('click', () => input.click());
  drop.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); input.click(); }
  });
  input.addEventListener('change', () => { take(input.files); input.value = ''; });
  drop.addEventListener('dragover', event => { event.preventDefault(); drop.classList.add('on'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('on'));
  drop.addEventListener('drop', event => { event.preventDefault(); drop.classList.remove('on'); take(event.dataTransfer.files); });
}

export const isPdf = file => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

/** Classic (UMD) script, loaded once. */
const scripts = new Map();
export function loadScript(src) {
  if (!scripts.has(src)) {
    scripts.set(src, new Promise((resolve, reject) => {
      const element = document.createElement('script');
      element.src = src;
      element.onload = resolve;
      element.onerror = () => reject(new Error(`Không tải được ${src}`));
      document.head.append(element);
    }));
  }
  return scripts.get(src);
}
export const loadJSZip = () => loadScript('/assets/vendor/jszip/jszip.min.js').then(() => window.JSZip);
export const loadPdfLib = () => import('/assets/vendor/pdf-lib/pdf-lib.esm.min.js');

/* ---------------- pdf.js ---------------- */
const PDFJS = '/assets/vendor/pdfjs/';
let pdfjsReady;
export function pdfjs() {
  pdfjsReady ||= import(`${PDFJS}pdf.min.mjs`).then(lib => {
    lib.GlobalWorkerOptions.workerSrc = `${PDFJS}pdf.worker.min.mjs`;
    return lib;
  });
  return pdfjsReady;
}

/**
 * Open a PDF (Uint8Array) with pdf.js; asks for the password of a protected file. The bytes are copied.
 * fontNames: keep the real font names (needed to spot bold / italic when extracting text).
 */
export async function openPdf(bytes, { fontNames = false } = {}) {
  const lib = await pdfjs();
  const task = lib.getDocument({
    data: bytes.slice(0),
    fontExtraProperties: fontNames,
    cMapUrl: `${PDFJS}cmaps/`, cMapPacked: true,
    standardFontDataUrl: `${PDFJS}standard_fonts/`, wasmUrl: `${PDFJS}wasm/`, iccUrl: `${PDFJS}iccs/`,
    isEvalSupported: false, enableScripting: false,
  });
  task.onPassword = (update, reason) => {
    const again = reason === lib.PasswordResponses.INCORRECT_PASSWORD;
    const password = prompt(again ? 'Sai mật khẩu, nhập lại:' : 'File PDF này có mật khẩu. Nhập mật khẩu để mở:');
    if (password === null) task.destroy(); else update(password);
  };
  return task.promise;
}

/** Render one page to a white-backed canvas. `extraRotation` is added to the page's own rotation. */
export async function renderPage(page, scale, extraRotation = 0) {
  const viewport = page.getViewport({ scale, rotation: (page.rotate + extraRotation) % 360 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(viewport.width));
  canvas.height = Math.max(1, Math.ceil(viewport.height));
  await page.render({ canvas, viewport, background: '#ffffff' }).promise;
  return canvas;
}

/** Plain-language message for a pdf.js / pdf-lib error. */
export function pdfError(error) {
  const name = error && error.name;
  if (name === 'PasswordException') return 'File có mật khẩu và chưa được mở khoá.';
  if (name === 'InvalidPDFException') return 'File này không phải PDF hợp lệ hoặc đã bị hỏng.';
  if (/encrypt/i.test(error && error.message)) return 'File PDF bị khoá (mã hoá) nên không chỉnh được.';
  return `Không xử lý được file: ${(error && error.message) || error}`;
}

export function canvasToBlob(canvas, type = 'image/jpeg', quality = 0.92) {
  return new Promise(resolve => canvas.toBlob(resolve, type, quality));
}
export async function canvasBytes(canvas, type, quality) {
  return new Uint8Array(await (await canvasToBlob(canvas, type, quality)).arrayBuffer());
}

/* ---------------- drag to sort ---------------- */
/**
 * Make the direct children of `list` (each with data-id) sortable: mouse / pen drag at once, touch after a
 * long press, keyboard ←/→ on a focused item. Elements with class `n` inside items are renumbered live.
 * onEnd(ids) receives the new order; the caller re-renders. Returns { busy() } (true while dragging).
 */
export function makeSortable(list, { onEnd }) {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let drag = null;

  const renumber = () => [...list.children].forEach((item, i) => { const n = item.querySelector('.n'); if (n) n.textContent = i + 1; });
  const order = () => [...list.children].map(item => item.dataset.id);

  list.addEventListener('contextmenu', event => { if (event.target.closest('[data-id]')) event.preventDefault(); });
  list.addEventListener('pointerdown', event => {
    const item = event.target.closest('[data-id]');
    if (!item || item.parentElement !== list || event.target.closest('button,input,select,a') || event.button !== 0 || list.children.length < 2) return;
    drag = { item, pid: event.pointerId, x0: event.clientX, y0: event.clientY, x: event.clientX, y: event.clientY, active: false, touch: event.pointerType === 'touch' };
    if (drag.touch) drag.timer = setTimeout(() => { if (drag && !drag.active) start(); }, 280);
  });
  addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pid) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (!drag.active) {
      if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < (drag.touch ? 10 : 5)) return;
      if (drag.touch) { end(); return; } // moved before the long press: a scroll
      start();
    }
    follow();
  });
  addEventListener('pointerup', event => { if (drag && event.pointerId === drag.pid) end(); });
  addEventListener('pointercancel', event => { if (drag && event.pointerId === drag.pid) end(); });
  list.addEventListener('touchmove', event => { if (drag && drag.active) event.preventDefault(); }, { passive: false });

  function start() {
    const d = drag;
    const rect = d.item.getBoundingClientRect();
    d.active = true;
    d.ox = d.x - rect.left;
    d.oy = d.y - rect.top;
    const ghost = d.item.cloneNode(true);
    // canvases do not clone their pixels: copy them so the floating card shows the page
    d.item.querySelectorAll('canvas').forEach((canvas, i) => {
      const copy = ghost.querySelectorAll('canvas')[i];
      copy.width = canvas.width; copy.height = canvas.height;
      copy.getContext('2d').drawImage(canvas, 0, 0);
    });
    ghost.classList.add('th-float');
    ghost.removeAttribute('tabindex');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    document.body.append(ghost);
    d.ghost = ghost;
    d.item.classList.add('th-hole');
    document.body.classList.add('th-dragging');
    if (d.touch && navigator.vibrate) navigator.vibrate(12);
    follow();
    d.raf = requestAnimationFrame(autoScroll);
  }

  function follow() {
    const d = drag;
    d.ghost.style.transform = `translate(${d.x - d.ox}px,${d.y - d.oy}px) rotate(-2deg) scale(1.05)`;
    const items = [...list.children];
    const from = items.indexOf(d.item);
    const over = items.find(item => {
      if (item === d.item || item.getAnimations().some(a => a.playState === 'running')) return false;
      const r = item.getBoundingClientRect();
      return d.x >= r.left && d.x <= r.right && d.y >= r.top && d.y <= r.bottom;
    });
    if (!over) return;
    const before = new Map(items.map(item => [item, item.getBoundingClientRect()]));
    if (items.indexOf(over) > from) over.after(d.item); else over.before(d.item);
    renumber();
    if (reduceMotion.matches) return;
    for (const item of items) {
      if (item === d.item) continue;
      const a = before.get(item);
      const b = item.getBoundingClientRect();
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      if (dx || dy) item.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,.7,.3,1)' });
    }
  }

  function autoScroll() {
    const d = drag;
    if (!d || !d.active) return;
    const edge = 70;
    const bottom = innerHeight - (document.querySelector('.dock')?.offsetHeight || 0);
    let v = 0;
    if (d.y < edge) v = -(edge - d.y) / 4;
    else if (d.y > bottom - edge) v = (d.y - (bottom - edge)) / 4;
    if (v) { scrollBy(0, Math.max(-18, Math.min(18, v))); follow(); }
    d.raf = requestAnimationFrame(autoScroll);
  }

  function end() {
    const d = drag;
    drag = null;
    if (!d) return;
    clearTimeout(d.timer);
    cancelAnimationFrame(d.raf);
    if (!d.active) return;
    d.ghost.remove();
    d.item.classList.remove('th-hole');
    document.body.classList.remove('th-dragging');
    onEnd(order());
  }

  list.addEventListener('keydown', event => {
    const item = event.target;
    if (item.parentElement !== list || !item.dataset.id) return;
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const ids = order();
    const i = ids.indexOf(item.dataset.id);
    const j = i + step;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    onEnd(ids);
    list.querySelector(`[data-id="${CSS.escape(item.dataset.id)}"]`)?.focus();
  });

  return { busy: () => Boolean(drag && drag.active) };
}

/* ---------------- tiny DOCX writer (used by PDF → Word) ---------------- */
const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
export const xmlText = text => esc(String(text).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, ''));

/**
 * Build a .docx Blob. body = WordprocessingML for <w:body> minus sectPr; page = {w,h} in pt; margin in pt;
 * media = [{name, bytes}] placed in word/media and referenced as rId{index+1}.
 */
export async function buildDocx({ body, page, margin = 72, media = [], font = 'Times New Roman', fontSize = 12 }) {
  const JSZip = await loadJSZip();
  const tw = pt => Math.round(pt * 20);
  const zip = new JSZip();
  zip.file('[Content_Types].xml', `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`);
  zip.file('_rels/.rels', `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  const rels = media.map((item, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${item.name}"/>`);
  rels.push(`<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`);
  zip.file('word/_rels/document.xml.rels', `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>`);
  zip.file('word/styles.xml', `${XML_HEAD}<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}" w:cs="${font}"/><w:sz w:val="${fontSize * 2}"/><w:szCs w:val="${fontSize * 2}"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`);
  media.forEach(item => zip.file(`word/media/${item.name}`, item.bytes));
  const landscape = page.w > page.h;
  zip.file('word/document.xml', `${XML_HEAD}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="${tw(page.w)}" w:h="${tw(page.h)}"${landscape ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${tw(margin)}" w:right="${tw(margin)}" w:bottom="${tw(margin)}" w:left="${tw(margin)}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' });
}

/** A floating picture anchored to the page at (x, y) pt with size w×h pt; rId = relationship id. */
export function docxAnchor(rId, id, { x, y, w, h }) {
  const EMU = 12700; // per pt
  const cx = Math.round(w * EMU);
  const cy = Math.round(h * EMU);
  return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${id}" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${Math.round(x * EMU)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${Math.round(y * EMU)}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="Trang ${id}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="Trang ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`;
}
