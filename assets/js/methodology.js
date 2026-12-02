/* ==========================================================================
   Sanjay Gupta — "My Methodology" handbook interactions (vanilla JS, no deps)
   Theme menu · mobile menu · TOC + scroll spy · search · code copy/highlight
   · collapsible sections · persistent checklists · back-to-top · stats
   ========================================================================== */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mqDrawer = window.matchMedia('(max-width: 1023px)');
  const idxLabel = (sec) => { const v = (sec && sec.dataset.idx) || ''; return /^\d+$/.test(v) ? v.padStart(2, '0') : v; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICON = {
    link: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1 1"/><path d="M14 10a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1-1"/></svg>',
    copy: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
    check: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
    chev: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    down: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    left: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    x: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    ext: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  };

  const main = $('#doc-main');
  if (!main) return;

  /* ---------------------------------------------------------------- Storage (per-viewer convenience only) */
  const local = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
  };

  /* ---------------------------------------------------------------- Toast */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch { /* fall through */ }
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }

  /* ---------------------------------------------------------------- Colour theme (same palettes as the homepage) */
  const THEMES = { blood: 'Blood.exe', cyber: 'Cyber.exe', matrix: 'Matrix.exe' };
  function setTheme(id, animate) {
    if (!THEMES[id]) return;
    if (animate && !reduceMotion) {
      root.classList.add('theme-switching');
      setTimeout(() => root.classList.remove('theme-switching'), 520);
    }
    root.dataset.theme = id;
    const name = $('#theme-name'); if (name) name.textContent = THEMES[id];
    const btn = $('#theme-btn'); if (btn) btn.setAttribute('aria-label', `Colour theme: ${THEMES[id]}. Change theme`);
    $$('[data-theme-opt]').forEach((o) => o.setAttribute('aria-checked', String(o.dataset.themeOpt === id)));
  }
  setTheme(THEMES[root.dataset.theme] ? root.dataset.theme : 'cyber', false);
  (() => {
    const btn = $('#theme-btn'), menu = $('#theme-menu');
    if (!btn || !menu) return;
    const opts = $$('[data-theme-opt]', menu);
    const open = () => { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); (opts.find((o) => o.getAttribute('aria-checked') === 'true') || opts[0]).focus(); };
    const close = (focusBtn = true) => { if (menu.hidden) return; menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focusBtn) btn.focus(); };
    btn.addEventListener('click', () => (menu.hidden ? open() : close()));
    opts.forEach((o) => o.addEventListener('click', () => { setTheme(o.dataset.themeOpt, true); close(); toast(`theme → ${THEMES[o.dataset.themeOpt]}`); }));
    menu.addEventListener('keydown', (e) => {
      const i = opts.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); opts[(i + 1) % opts.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); opts[(i - 1 + opts.length) % opts.length].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') close(false);
    });
    document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('#theme')) close(false); });
  })();

  /* ---------------------------------------------------------------- Mobile site menu */
  (() => {
    const burger = $('#burger'), menu = $('#mobile-menu');
    if (!burger || !menu) return;
    const links = $$('a', menu);
    links.forEach((a, i) => a.style.setProperty('--i', i));
    let isOpen = false;
    const open = () => {
      isOpen = true; menu.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open')));
      burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Close menu');
      document.body.classList.add('is-locked');
      setTimeout(() => links[0] && links[0].focus(), 60);
    };
    const close = (restore = true) => {
      if (!isOpen) return;
      isOpen = false; menu.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu');
      document.body.classList.remove('is-locked');
      setTimeout(() => { if (!isOpen) menu.hidden = true; }, 300);
      if (restore) burger.focus();
    };
    burger.addEventListener('click', () => (isOpen ? close() : open()));
    links.forEach((a) => a.addEventListener('click', () => close(false)));
    document.addEventListener('keydown', (e) => { if (isOpen && e.key === 'Escape') close(); });
    window.addEventListener('resize', () => { if (isOpen && window.innerWidth > 1279) close(false); });
  })();

  /* ---------------------------------------------------------------- Syntax highlighting (small, dependency-free) */
  const span = (cls, s) => `<span class="t-${cls}">${esc(s)}</span>`;
  const BASH_KW = new Set(['for', 'while', 'until', 'do', 'done', 'if', 'then', 'else', 'elif', 'fi', 'in', 'case', 'esac', 'function', 'export', 'set', 'read', 'exit', 'local', 'return']);
  const BASH_KW_NEXT_CMD = new Set(['do', 'then', 'else', 'elif']);

  function hlBash(src) {
    let out = '', i = 0, cmdNext = true, cont = false;
    const n = src.length;
    while (i < n) {
      const c = src[i];
      const prev = i ? src[i - 1] : '\n';
      if (c === '\n') { out += '\n'; i++; cmdNext = !cont; cont = false; continue; }
      if (c === '#' && /\s/.test(prev)) {
        const j = src.indexOf('\n', i); const e = j < 0 ? n : j;
        out += span('c', src.slice(i, e)); i = e; continue;
      }
      if (c === "'") {
        const j = src.indexOf("'", i + 1); const e = j < 0 ? n : j + 1;
        out += span('s', src.slice(i, e)); i = e; cmdNext = false; continue;
      }
      if (c === '"') {
        let j = i + 1;
        while (j < n && src[j] !== '"') { if (src[j] === '\\') j++; j++; }
        const e = Math.min(n, j + 1);
        out += span('s', src.slice(i, e)); i = e; cmdNext = false; continue;
      }
      if (c === '$') {
        const m = /^\$(\{[^}\n]*\}|\(|[A-Za-z_]\w*|\d)/.exec(src.slice(i, i + 64));
        if (m) { out += span('v', m[0]); i += m[0].length; cmdNext = m[1] === '('; continue; }
      }
      if (c === ' ' || c === '\t') { const m = /^[ \t]+/.exec(src.slice(i, i + 200)); out += m[0]; i += m[0].length; continue; }
      if (c === '\\' && src[i + 1] === '\n') { out += span('o', '\\'); i++; cont = true; continue; }
      if (c === '|' || c === '&' || c === ';') {
        const m = /^[|&;]+/.exec(src.slice(i, i + 4)); out += span('o', m[0]); i += m[0].length; cmdNext = true; continue;
      }
      const m = /^[^\s|&;'"$]+/.exec(src.slice(i));
      const w = m ? m[0] : c;
      if (cmdNext && BASH_KW.has(w)) { out += span('k', w); cmdNext = BASH_KW_NEXT_CMD.has(w); }
      else if (cmdNext && /^[A-Za-z_.\/~][\w.\/~+-]*$/.test(w) && !/=/.test(w)) { out += span('f', w); cmdNext = false; }
      else if (/^--?[A-Za-z]/.test(w) && /\s/.test(prev)) { out += span('p', w); }
      else { out += esc(w); cmdNext = cmdNext && /^[A-Za-z_]\w*=/.test(w); }   // `VAR=x cmd` keeps the command slot
      i += w.length;
    }
    return out;
  }

  function hlJSON(src) {
    return src.replace(/("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\b\d+(?:\.\d+)?\b)|([^"\w-]+|[\w-]+)/g,
      (all, str, colon, kw, num, other) => {
        if (str) return colon ? span('p', str) + esc(colon) : span('s', str);
        if (kw) return span('k', kw);
        if (num) return span('n', num);
        return esc(other || all);
      });
  }

  function hlHTTP(src) {
    const lines = src.split('\n');
    let body = false;
    return lines.map((line, idx) => {
      if (body) return /^\s*[{[]/.test(line) ? hlJSON(line) : (/^\s*["}\]]/.test(line) ? hlJSON(line) : esc(line));
      if (idx === 0 || /^HTTP\/\d/.test(line)) {
        const m = /^(\S+)(\s+)(\S+)?(.*)$/.exec(line);
        if (!m) return esc(line);
        return span('h', m[1]) + m[2] + (m[3] ? span('v', m[3]) : '') + esc(m[4] || '');
      }
      if (line.trim() === '') { body = true; return ''; }
      const h = /^([\w-]+)(:)(.*)$/.exec(line);
      if (h) return span('p', h[1]) + span('o', h[2]) + esc(h[3]);
      if (/^\s*[{[]/.test(line)) { body = true; return hlJSON(line); }
      return esc(line);
    }).join('\n');
  }

  function hlMarkdown(src) {
    let fence = false;
    return src.split('\n').map((line) => {
      if (/^```/.test(line)) { fence = !fence; return span('c', line); }
      if (fence) return esc(line);
      if (/^#{1,6}\s/.test(line)) return span('h', line);
      let out = esc(line);
      out = out.replace(/^(\s*)([-*]|\d+\.)(\s)/, (a, s, mk, sp) => `${s}<span class="t-o">${mk}</span>${sp}`);
      out = out.replace(/\[([^\]]+)\]/g, '<span class="t-v">[$1]</span>');
      out = out.replace(/`([^`]+)`/g, '<span class="t-s">`$1`</span>');
      return out;
    }).join('\n');
  }

  function hlText(src) {
    return src.split('\n').map((line) => (/^\s*#/.test(line) ? span('c', line) : esc(line))).join('\n');
  }

  const HL = { bash: hlBash, sh: hlBash, shell: hlBash, json: hlJSON, http: hlHTTP, markdown: hlMarkdown, md: hlMarkdown, text: hlText };

  /* ---------------------------------------------------------------- Code blocks: toolbar, copy, highlight */
  let codeCount = 0;
  $$('pre[data-lang]', main).forEach((pre) => {
    codeCount++;
    const lang = (pre.dataset.lang || 'text').toLowerCase();
    const code = pre.querySelector('code') || pre;
    const raw = code.textContent.replace(/^\n/, '').replace(/\s+$/, '');
    const fn = HL[lang];
    if (fn) { try { code.innerHTML = fn(raw); } catch { code.textContent = raw; } }
    const wrap = document.createElement('div');
    wrap.className = 'code';
    wrap.dataset.lang = lang;
    const label = { bash: 'bash', sh: 'sh', http: 'http', json: 'json', markdown: 'markdown', text: 'text' }[lang] || lang;
    const title = pre.dataset.title ? `<span class="code__title">${esc(pre.dataset.title)}</span>` : '';
    wrap.innerHTML = `<div class="code__bar"><span class="code__lang">${label}${title}</span><button type="button" class="code__copy" aria-label="Copy ${label} code to clipboard">${ICON.copy}<span>copy</span></button></div>`;
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);
    const btn = $('.code__copy', wrap);
    btn.addEventListener('click', async () => {
      const ok = await copyText(raw);
      const lbl = $('span', btn);
      if (ok) {
        btn.classList.add('is-copied'); btn.innerHTML = `${ICON.check}<span>copied</span>`;
        toast('copied to clipboard');
        setTimeout(() => { btn.classList.remove('is-copied'); btn.innerHTML = `${ICON.copy}<span>copy</span>`; }, 1800);
      } else if (lbl) {
        toast('copy failed — select the text manually');
      }
    });
  });

  /* ---------------------------------------------------------------- Heading anchors */
  $$('.doc-sec h2[id], .doc-sec h3[id], .doc-sec h4[id]', main).forEach((h) => {
    const a = document.createElement('a');
    a.className = 'anchor';
    a.href = `#${h.id}`;
    a.setAttribute('aria-label', `Copy link to “${h.textContent.trim()}”`);
    a.innerHTML = ICON.link;
    a.addEventListener('click', async (e) => {
      e.preventDefault();
      history.replaceState(null, '', `#${h.id}`);
      goTo(h.id, false);
      const ok = await copyText(location.href);
      toast(ok ? 'section link copied' : 'link updated in address bar');
    });
    h.appendChild(a);
  });

  /* ---------------------------------------------------------------- Collapsible sections */
  const sections = $$('.doc-sec', main);
  sections.forEach((sec) => {
    const head = $('.doc-sec__head', sec);
    const h2 = $('h2', sec);
    const body = $('.doc-sec__body', sec);
    if (!head || !h2 || !body) return;
    if (!body.id) body.id = `${sec.id}-body`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'doc-sec__toggle';
    btn.setAttribute('aria-controls', body.id);
    btn.setAttribute('aria-expanded', 'true');
    btn.innerHTML = `${ICON.down}<span>collapse</span>`;
    btn.addEventListener('click', () => setCollapsed(sec, !sec.classList.contains('is-collapsed')));
    h2.insertAdjacentElement('afterend', btn);
    const note = document.createElement('p');
    note.className = 'doc-sec__collapsed-note mono';
    note.textContent = '// section collapsed — expand to read';
    head.insertAdjacentElement('afterend', note);
  });
  function setCollapsed(sec, collapsed) {
    sec.classList.toggle('is-collapsed', collapsed);
    const btn = $('.doc-sec__toggle', sec);
    if (btn) {
      btn.setAttribute('aria-expanded', String(!collapsed));
      $('span', btn).textContent = collapsed ? 'expand' : 'collapse';
    }
    measure();
  }
  const expandAll = $('#expand-all'), collapseAll = $('#collapse-all');
  if (expandAll) expandAll.addEventListener('click', () => { sections.forEach((s) => setCollapsed(s, false)); toast('all sections expanded'); });
  if (collapseAll) collapseAll.addEventListener('click', () => { sections.forEach((s) => setCollapsed(s, true)); toast('all sections collapsed'); window.scrollTo({ top: main.getBoundingClientRect().top + window.scrollY - 140, behavior: 'auto' }); });

  /* ---------------------------------------------------------------- Checklists (progress saved in this browser only) */
  const CHECK_KEY = 'sg-methodology-checks-v1';
  const checkState = local.get(CHECK_KEY, {});
  let checkCount = 0;
  $$('ul.checklist', main).forEach((ul, listIdx) => {
    const key = ul.dataset.key || `list-${listIdx}`;
    const items = $$(':scope > li', ul);
    checkCount += items.length;
    const saved = new Set(checkState[key] || []);
    items.forEach((li, i) => {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = saved.has(i);
      const text = document.createElement('span');
      while (li.firstChild) text.appendChild(li.firstChild);
      label.append(box, text);
      li.appendChild(label);
      box.addEventListener('change', () => {
        const cur = new Set(checkState[key] || []);
        box.checked ? cur.add(i) : cur.delete(i);
        checkState[key] = Array.from(cur);
        local.set(CHECK_KEY, checkState);
        update();
      });
    });
    ul.classList.add('is-ready');
    const box = document.createElement('div');
    box.className = 'checks';
    const head = document.createElement('div');
    head.className = 'checks__head';
    head.innerHTML = `<span class="checks__title">${esc(ul.dataset.title || 'checklist')}</span><span class="checks__right"><span class="checks__count"></span> <button type="button" class="checks__reset">reset</button></span>`;
    ul.parentNode.insertBefore(box, ul);
    box.append(head, ul);
    const count = $('.checks__count', head);
    function update() {
      const done = items.filter((li) => $('input', li).checked).length;
      count.innerHTML = `<b>${done}</b>/${items.length}`;
    }
    $('.checks__reset', head).addEventListener('click', () => {
      items.forEach((li) => { $('input', li).checked = false; });
      delete checkState[key];
      local.set(CHECK_KEY, checkState);
      update();
      toast('checklist reset');
    });
    update();
  });

  /* ---------------------------------------------------------------- Tool tables: done checkboxes + detail popup */
  // Rows marked <tr data-tool="id"> get a done checkbox (left) and a "More details" button (right).
  // The matching <div class="tool-detail" id="id"> (hidden below the table) is shown in one shared popup card.
  const TOOL_KEY = 'sg-methodology-tools-v1';
  const toolState = local.get(TOOL_KEY, {});      // { tableKey: [toolId, ...] }
  const tools = new Map();                         // id -> tool record
  const cellText = (el) => el.textContent.replace(/\s+/g, ' ').trim();
  function headingFor(el) {
    let n = el.previousElementSibling;
    while (n && n.tagName !== 'H3') n = n.previousElementSibling;
    if (!n) return { num: '', label: '' };
    const num = $('.n', n);
    const label = Array.from(n.childNodes).filter((c) => !(c.nodeType === 1 && (c.classList.contains('anchor') || c.classList.contains('n')))).map((c) => c.textContent).join('').trim();
    return { num: num ? num.textContent.trim() : '', label };
  }

  $$('.tbl[data-tools]', main).forEach((wrap) => {
    const table = $('table', wrap);
    const rows = $$('tbody tr[data-tool]', table);
    if (!rows.length) return;
    const key = wrap.dataset.tools;
    const labels = $$('thead th', table).map(cellText);
    const where = headingFor(wrap);
    const headRow = $('thead tr', table);
    headRow.insertAdjacentHTML('afterbegin', '<th class="tbl__chk"><span class="sr-only">Done</span></th>');
    headRow.insertAdjacentHTML('beforeend', '<th class="tbl__more"><span class="sr-only">Details</span></th>');
    const saved = new Set(toolState[key] || []);
    const group = { key, list: [], update: null };

    rows.forEach((tr) => {
      const id = tr.dataset.tool;
      const detail = document.getElementById(id);
      const cells = Array.from(tr.cells);
      const nameCell = cells[0];
      nameCell.classList.add('tbl__name');
      const name = cellText(nameCell);
      const t = {
        id, key, name, row: tr, detail, group, where,
        home: detail ? detail.parentElement : null,
        links: $$('a[href]', nameCell).map((a) => ({ href: a.href, text: cellText(a) })),
        facts: cells.slice(1).map((td, i) => ({ label: labels[i + 1] || '', html: td.innerHTML, text: cellText(td) })).filter((f) => f.text),
      };
      if (detail) { detail.dataset.name = name; if (t.home) t.home.hidden = true; }

      const tdChk = document.createElement('td');
      tdChk.className = 'tbl__chk';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.className = 'chk';
      box.checked = saved.has(id);
      box.setAttribute('aria-label', `Mark ${name} as done`);
      tdChk.appendChild(box);
      tr.insertBefore(tdChk, nameCell);
      t.box = box;
      tr.classList.toggle('is-done', box.checked);
      box.addEventListener('change', () => setToolDone(t, box.checked));

      const tdMore = document.createElement('td');
      tdMore.className = 'tbl__more';
      if (detail) {
        tdMore.innerHTML = `<button type="button" class="tool-more" aria-haspopup="dialog" aria-label="More details: ${esc(name)}"><span>More details</span>${ICON.chev}</button>`;
        $('button', tdMore).addEventListener('click', (e) => openTool(id, e.currentTarget));
        tr.classList.add('has-detail');
        tr.addEventListener('click', (e) => {
          if (e.target.closest('a, button, input, label')) return;
          if (String(window.getSelection?.() || '').trim()) return;   // let people select text in the row
          openTool(id, $('.tool-more', tr));
        });
      }
      tr.appendChild(tdMore);
      group.list.push(t);
      tools.set(id, t);
    });

    // Progress bar above the table, styled like the checklists
    const box = document.createElement('div');
    box.className = 'checks tbl-tools';
    box.innerHTML = `<div class="checks__head"><span class="checks__title">${esc(wrap.dataset.title || 'tools')}</span><span class="checks__right"><span class="checks__count"></span> <button type="button" class="checks__reset">reset</button></span></div>`;
    wrap.parentNode.insertBefore(box, wrap);
    box.appendChild(wrap);
    const count = $('.checks__count', box);
    group.update = () => { count.innerHTML = `<b>${group.list.filter((t) => t.box.checked).length}</b>/${group.list.length}`; };
    $('.checks__reset', box).addEventListener('click', () => {
      group.list.forEach((t) => { t.box.checked = false; t.row.classList.remove('is-done'); });
      delete toolState[key];
      local.set(TOOL_KEY, toolState);
      group.update();
      if (cur && cur.group === group) popDone.checked = false;
      toast('tool checklist reset');
    });
    group.update();
    checkCount += group.list.length;
  });

  function setToolDone(t, on) {
    t.box.checked = on;
    t.row.classList.toggle('is-done', on);
    const set = new Set(toolState[t.key] || []);
    on ? set.add(t.id) : set.delete(t.id);
    if (set.size) toolState[t.key] = Array.from(set); else delete toolState[t.key];
    local.set(TOOL_KEY, toolState);
    t.group.update();
    if (cur === t) popDone.checked = on;
  }

  // The popup card (one shared <dialog>; tool content is moved in and back out)
  const pop = document.createElement('dialog');
  pop.className = 'tpop';
  pop.setAttribute('aria-labelledby', 'tpop-title');
  pop.innerHTML = `<div class="tpop__card">
    <header class="tpop__head">
      <div class="tpop__heading"><p class="tpop__eyebrow"></p><h2 class="tpop__title" id="tpop-title"></h2><p class="tpop__links"></p></div>
      <button type="button" class="tpop__close" aria-label="Close details">${ICON.x}</button>
    </header>
    <div class="tpop__body"><dl class="tpop__facts"></dl><div class="tpop__content"></div></div>
    <footer class="tpop__foot">
      <label class="tpop__done"><input type="checkbox" class="chk"><span>Mark as done</span></label>
      <div class="tpop__nav">
        <button type="button" class="tpop__step" data-step="-1">${ICON.left}<span></span></button>
        <span class="tpop__pos"></span>
        <button type="button" class="tpop__step" data-step="1"><span></span>${ICON.chev}</button>
      </div>
    </footer>
  </div>`;
  document.body.appendChild(pop);
  const popEyebrow = $('.tpop__eyebrow', pop), popTitle = $('.tpop__title', pop), popLinks = $('.tpop__links', pop);
  const popBody = $('.tpop__body', pop), popFacts = $('.tpop__facts', pop), popContent = $('.tpop__content', pop);
  const popDone = $('.tpop__done input', pop), popPos = $('.tpop__pos', pop);
  const [popPrev, popNext] = $$('.tpop__step', pop);
  let cur = null, lastTrigger = null, closeTimer = 0;

  function showTool(t) {
    if (cur && cur.detail && cur.home) cur.home.appendChild(cur.detail);
    cur = t;
    popEyebrow.innerHTML = `${t.where.num ? `<b>${esc(t.where.num)}</b>` : ''}${esc(t.where.label)}`;
    popTitle.textContent = t.name;
    popLinks.innerHTML = t.links.map((l) => `<a href="${esc(l.href)}" target="_blank" rel="noopener noreferrer">${esc(l.text)}${ICON.ext}</a>`).join('');
    popLinks.hidden = !t.links.length;
    popFacts.innerHTML = t.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${f.html}</dd></div>`).join('');
    popContent.replaceChildren();
    if (t.detail) popContent.appendChild(t.detail);
    popDone.checked = t.box.checked;
    const list = t.group.list, i = list.indexOf(t);
    const prev = list[i - 1], next = list[i + 1];
    popPos.textContent = `${i + 1} / ${list.length}`;
    [[popPrev, prev, 'Previous'], [popNext, next, 'Next']].forEach(([btn, tool, word]) => {
      btn.disabled = !tool;
      $('span', btn).textContent = tool ? tool.name : '';
      btn.setAttribute('aria-label', tool ? `${word} tool: ${tool.name}` : `No ${word.toLowerCase()} tool`);
    });
    popBody.scrollTop = 0;
  }

  function openTool(id, trigger) {
    const t = tools.get(id);
    if (!t || !t.detail) return false;
    clearTimeout(closeTimer);
    if (trigger) lastTrigger = trigger;
    showTool(t);
    if (!pop.open) {
      if (typeof pop.showModal === 'function') pop.showModal(); else pop.setAttribute('open', '');
    }
    document.body.classList.add('is-locked');
    requestAnimationFrame(() => requestAnimationFrame(() => pop.classList.add('is-open')));
    $('.tpop__close', pop).focus({ preventScroll: true });
    return true;
  }

  function stepTool(d) {
    if (!cur) return;
    const list = cur.group.list, next = list[list.indexOf(cur) + d];
    if (!next) return;
    showTool(next);
    lastTrigger = $('.tool-more', next.row);
    if (!reduceMotion) { popBody.classList.remove('is-swap'); void popBody.offsetWidth; popBody.classList.add('is-swap'); }
  }

  function closeTool(restore = true) {
    if (!pop.open) return;
    pop.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      if (typeof pop.close === 'function') pop.close(); else pop.removeAttribute('open');
      if (cur && cur.detail && cur.home) cur.home.appendChild(cur.detail);
      const row = cur && cur.row;
      cur = null;
      if (!restore) return;
      if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
      if (row) { const r = row.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight) row.scrollIntoView({ block: 'center' }); }
    }, reduceMotion ? 0 : 280);
  }

  $('.tpop__close', pop).addEventListener('click', () => closeTool());
  pop.addEventListener('cancel', (e) => { e.preventDefault(); closeTool(); });   // Esc
  pop.addEventListener('mousedown', (e) => { pop.downOnScrim = e.target === pop; });
  pop.addEventListener('click', (e) => { if (e.target === pop && pop.downOnScrim) closeTool(); });   // click outside the card
  popPrev.addEventListener('click', () => stepTool(-1));
  popNext.addEventListener('click', () => stepTool(1));
  popDone.addEventListener('change', () => { if (cur) setToolDone(cur, popDone.checked); });
  pop.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); stepTool(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stepTool(-1); }
  });
  // In-page links inside the popup (e.g. "see 2.7") close it before navigating
  popBody.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a && !document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)))?.classList.contains('tool-detail')) closeTool(false);
  }, true);

  /* ---------------------------------------------------------------- Hero stats (counted from the page, never hard-coded) */
  const setStat = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
  setStat('stat-phases', sections.filter((s) => /^\d+$/.test(s.dataset.idx || '')).length);
  setStat('stat-vulns', $$('.vuln', main).length);
  setStat('stat-checks', checkCount);
  setStat('stat-code', codeCount);
  setStat('stat-tech', $$('#tech .card', main).length);

  /* ---------------------------------------------------------------- Table of contents */
  const toc = $('#toc');
  const tocLinks = new Map();      // id -> <a>
  const groups = [];
  sections.forEach((sec) => {
    const h2 = $('h2', sec);
    if (!h2 || !sec.id) return;
    const li = document.createElement('li');
    li.className = 'toc__group';
    const idx = idxLabel(sec);
    const subs = $$('h3[id]', sec);
    li.innerHTML = `<div class="toc__row"><a href="#${sec.id}"><span class="n">${esc(idx)}</span><span>${esc(sec.dataset.short || h2.firstChild.textContent.trim())}</span></a>${subs.length ? `<button type="button" class="toc__twist" aria-label="Show subsections" aria-expanded="false">${ICON.chev}</button>` : ''}</div>`;
    tocLinks.set(sec.id, $('a', li));
    if (subs.length) {
      const ol = document.createElement('ol');
      ol.className = 'toc__sub';
      subs.forEach((h3) => {
        const sli = document.createElement('li');
        const label = h3.dataset.short || Array.from(h3.childNodes).filter((n) => !(n.nodeType === 1 && (n.classList.contains('anchor') || n.classList.contains('n')))).map((n) => n.textContent).join('').trim();
        const num = $('.n', h3);
        sli.innerHTML = `<a href="#${h3.id}">${num ? esc(num.textContent.trim()) + ' ' : ''}${esc(label)}</a>`;
        tocLinks.set(h3.id, $('a', sli));
        ol.appendChild(sli);
      });
      li.appendChild(ol);
      const twist = $('.toc__twist', li);
      twist.addEventListener('click', () => {
        const openNow = !li.classList.contains('is-open');
        li.classList.toggle('is-open', openNow);
        li.dataset.pinned = openNow ? '1' : '0';
        twist.setAttribute('aria-expanded', String(openNow));
      });
    }
    groups.push({ sec, li });
    toc.appendChild(li);
  });

  /* ---------------------------------------------------------------- Navigation helpers */
  const side = $('#side');
  const scrim = $('#scrim');
  function openDrawer() {
    if (!mqDrawer.matches) return;
    side.classList.add('is-open');
    scrim.hidden = false;
    requestAnimationFrame(() => scrim.classList.add('is-on'));
    document.body.classList.add('is-locked');
    $('#toc-toggle')?.setAttribute('aria-expanded', 'true');
    const act = $('.toc a.is-active');
    setTimeout(() => { (act || $('#search-input')).focus({ preventScroll: true }); scrollTocTo(act); }, 80);
  }
  function closeDrawer(restore = false) {
    if (!side.classList.contains('is-open')) return;
    side.classList.remove('is-open');
    scrim.classList.remove('is-on');
    document.body.classList.remove('is-locked');
    $('#toc-toggle')?.setAttribute('aria-expanded', 'false');
    setTimeout(() => { if (!side.classList.contains('is-open')) scrim.hidden = true; }, 300);
    if (restore) $('#toc-toggle')?.focus();
  }
  $('#toc-toggle')?.addEventListener('click', () => (side.classList.contains('is-open') ? closeDrawer(true) : openDrawer()));
  $('#side-close')?.addEventListener('click', () => closeDrawer(true));
  scrim?.addEventListener('click', () => closeDrawer());
  mqDrawer.addEventListener?.('change', () => { if (!mqDrawer.matches) closeDrawer(); });

  function flash(el) {
    if (!el || reduceMotion) return;
    el.classList.remove('is-flash');
    void el.offsetWidth;
    el.classList.add('is-flash');
    setTimeout(() => el.classList.remove('is-flash'), 1700);
  }

  function goTo(id, smooth = true) {
    const el = document.getElementById(id);
    if (!el) return false;
    if (el.classList.contains('tool-detail') && tools.has(id)) {   // a tool: show its row, open its popup
      const t = tools.get(id);
      const tsec = t.row.closest('.doc-sec');
      if (tsec && tsec.classList.contains('is-collapsed')) setCollapsed(tsec, false);
      closeDrawer();
      t.row.scrollIntoView({ block: 'center', behavior: 'auto' });
      openTool(id, $('.tool-more', t.row));
      return true;
    }
    const sec = el.closest('.doc-sec');
    if (sec && sec.classList.contains('is-collapsed') && el !== sec) setCollapsed(sec, false);
    closeDrawer();
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: smooth && !reduceMotion ? 'smooth' : 'auto', block: 'start' });
      const target = el.matches('.vuln, h2, h3, h4') ? el : (el.querySelector('h2') || el);
      flash(target.matches('.doc-sec') ? $('h2', target) : target);
    });
    return true;
  }

  // Intercept in-page links so collapsed sections open and the drawer closes
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('anchor') || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = decodeURIComponent(a.getAttribute('href').slice(1));
    if (!id || !document.getElementById(id)) return;
    e.preventDefault();
    history.pushState(null, '', `#${id}`);
    goTo(id);
  });
  window.addEventListener('popstate', () => { const id = location.hash.slice(1); if (id) goTo(decodeURIComponent(id), false); });

  /* ---------------------------------------------------------------- Scroll spy + progress */
  let heads = [];
  function measure() {
    heads = $$('.doc-sec h2[id], .doc-sec h3[id], .doc-sec', main)
      .filter((el) => el.offsetParent !== null && (el.matches('.doc-sec') || tocLinks.has(el.id)))
      .map((el) => ({ id: el.id, el, sec: el.closest('.doc-sec') }));   // document order; positions are read live (web fonts shift layout)
    onScroll();
  }
  let activeId = null;
  const curLabel = $('#doc-cur');
  const progressBar = $('#progress span');
  const sideProg = $('#side-progress b');
  const sideProgTxt = $('#side-progress-txt');
  const totop = $('#totop');

  function scrollTocTo(a) {
    if (!a) return;
    const box = toc;
    const r = a.getBoundingClientRect(), br = box.getBoundingClientRect();
    if (r.top < br.top + 40 || r.bottom > br.bottom - 40) box.scrollTop += r.top - br.top - br.height / 3;
  }

  function setActive(id, secEl) {
    if (id === activeId) return;
    activeId = id;
    tocLinks.forEach((a) => a.classList.remove('is-active'));
    const a = tocLinks.get(id);
    if (a) a.classList.add('is-active');
    groups.forEach(({ sec, li }) => {
      const on = sec === secEl;
      li.classList.toggle('is-active', on);
      if (li.dataset.pinned !== '1' && li.dataset.pinned !== '0') li.classList.toggle('is-open', on);
      else if (on && li.dataset.pinned !== '0') li.classList.add('is-open');
      const tw = $('.toc__twist', li);
      if (tw) tw.setAttribute('aria-expanded', String(li.classList.contains('is-open')));
    });
    if (secEl) {
      const secLink = tocLinks.get(secEl.id);
      if (secLink && id !== secEl.id) secLink.classList.add('is-active');
    }
    if (curLabel && secEl) {
      const h2 = $('h2', secEl);
      curLabel.innerHTML = `<b>${esc(idxLabel(secEl))}</b>${esc(secEl.dataset.short || (h2 ? h2.firstChild.textContent.trim() : ''))}`;
    }
    if (!side.classList.contains('is-open')) scrollTocTo(a);
  }

  let ticking = false;
  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const offset = (parseFloat(getComputedStyle(root).getPropertyValue('--nav-h')) || 68) + (mqDrawer.matches ? 52 : 0) + Math.min(160, window.innerHeight * 0.2);
    let cur = null;
    for (const h of heads) { if (h.el.getBoundingClientRect().top - offset <= 0) cur = h; else break; }
    if (cur) setActive(cur.id, cur.sec); else if (heads[0]) setActive(null, null);
    const mainTop = main.getBoundingClientRect().top + y;
    const total = Math.max(1, main.offsetHeight - window.innerHeight * 0.6);
    const p = Math.min(1, Math.max(0, (y - mainTop + window.innerHeight * 0.3) / total));
    if (progressBar) progressBar.style.transform = `scaleX(${p})`;
    if (sideProg) sideProg.style.width = `${Math.round(p * 100)}%`;
    if (sideProgTxt) sideProgTxt.textContent = `${Math.round(p * 100)}%`;
    if (totop) totop.classList.toggle('is-on', y > window.innerHeight * 1.2);
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', () => { clearTimeout(measure.t); measure.t = setTimeout(measure, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  if ('ResizeObserver' in window) new ResizeObserver(() => { cancelAnimationFrame(measure.r); measure.r = requestAnimationFrame(onScroll); }).observe(main);
  window.addEventListener('load', measure);
  measure();

  const nav = $('#nav');
  if (nav) nav.classList.add('is-scrolled');

  totop?.addEventListener('click', () => { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); $('.nav__logo')?.focus({ preventScroll: true }); });
  $('#back-to-top')?.addEventListener('click', () => { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); $('.nav__logo')?.focus({ preventScroll: true }); });
  const year = $('#year'); if (year) year.textContent = String(new Date().getFullYear());

  /* ---------------------------------------------------------------- Search */
  const input = $('#search-input');
  const results = $('#results');
  const searchWrap = $('#search');
  let index = null;

  function sectionLabel(el) {
    const sec = el.closest('.doc-sec');
    if (!sec) return '';
    return `${idxLabel(sec)} · ${sec.dataset.short || $('h2', sec).firstChild.textContent.trim()}`;
  }
  function headingText(h) {
    return Array.from(h.childNodes).filter((n) => !(n.nodeType === 1 && n.classList.contains('anchor'))).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
  }
  function buildIndex() {
    // Each heading owns the text between it and the next heading (any level).
    const hs = $$('.doc-sec h2[id], .doc-sec h3[id], .doc-sec h4', main);
    const entries = [];
    hs.forEach((h, i) => {
      const id = h.id || (h.closest('.vuln, .card, [id]') || {}).id;
      if (!id) return;
      const range = document.createRange();
      range.setStartAfter(h);
      if (hs[i + 1]) range.setEndBefore(hs[i + 1]); else range.setEndAfter(main.lastChild);
      const text = range.toString().replace(/\s+/g, ' ').trim();
      const title = headingText(h).replace(/^(\d+(\.\d+)*)\s*/, '$1 ');
      entries.push({ id, title, path: sectionLabel(h), text, lt: title.toLowerCase(), lx: text.toLowerCase(), level: h.tagName });
    });
    // One entry per tool popup, so a search for a tool opens its details directly
    tools.forEach((t) => {
      if (!t.detail) return;
      const text = `${t.facts.map((f) => f.text).join(' · ')} ${t.detail.textContent}`.replace(/\s+/g, ' ').trim();
      const title = `${t.name} — tool details`;
      entries.push({ id: t.id, title, path: sectionLabel(t.row), text, lt: title.toLowerCase(), lx: text.toLowerCase(), level: 'TOOL' });
    });
    return entries;
  }
  function snippet(text, lx, terms) {
    let pos = -1;
    for (const t of terms) { const p = lx.indexOf(t); if (p >= 0 && (pos < 0 || p < pos)) pos = p; }
    if (pos < 0) return esc(text.slice(0, 140)) + (text.length > 140 ? '…' : '');
    const start = Math.max(0, pos - 50);
    const end = Math.min(text.length, pos + 110);
    let s = esc(text.slice(start, end));
    terms.forEach((t) => {
      const re = new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      s = s.replace(re, '<mark>$1</mark>');
    });
    return (start > 0 ? '…' : '') + s + (end < text.length ? '…' : '');
  }
  function markTitle(title, terms) {
    let s = esc(title);
    terms.forEach((t) => { s = s.replace(new RegExp(`(${esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>'); });
    return s;
  }
  let sel = -1;
  function runSearch(q) {
    const query = q.trim().toLowerCase();
    searchWrap.classList.toggle('has-query', !!query);
    side.classList.toggle('is-searching', !!query);
    sel = -1;
    if (!query) { results.innerHTML = ''; return; }
    if (!index) index = buildIndex();
    const terms = query.split(/\s+/).filter(Boolean).slice(0, 6);
    const scored = [];
    for (const e of index) {
      let score = 0, ok = true;
      for (const t of terms) {
        const inT = e.lt.includes(t);
        const inX = e.lx.includes(t);
        if (!inT && !inX) { ok = false; break; }
        if (inT) score += e.lt.startsWith(t) ? 14 : 10;
        if (inX) score += Math.min(6, e.lx.split(t).length - 1);
      }
      if (!ok) continue;
      if (e.lt.includes(query)) score += 12;
      if (e.level === 'H4') score += 2;
      if (e.level === 'TOOL') score += 3;
      scored.push({ e, score });
    }
    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, 40);
    if (!top.length) {
      results.innerHTML = `<p class="results__empty">No matches for “${esc(q.trim())}”. Try a tool name (e.g. <code>httpx</code>), a vulnerability (e.g. <code>ssrf</code>) or a concept (e.g. <code>wildcard</code>).</p>`;
      return;
    }
    results.innerHTML = `<p class="results__meta mono">${scored.length} match${scored.length === 1 ? '' : 'es'}${scored.length > top.length ? ` · showing ${top.length}` : ''} · ↑↓ to move, enter to open</p><ol>${top.map(({ e }) => `<li><a href="#${esc(e.id)}" data-result><span class="r-path">${esc(e.path)}</span><span class="r-title">${markTitle(e.title, terms)}</span><span class="r-snip">${snippet(e.text, e.lx, terms)}</span></a></li>`).join('')}</ol>`;
  }
  function moveSel(d) {
    const items = $$('[data-result]', results);
    if (!items.length) return;
    sel = (sel + d + items.length) % items.length;
    items.forEach((a, i) => a.classList.toggle('is-sel', i === sel));
    items[sel].scrollIntoView({ block: 'nearest' });
  }
  if (input && results) {
    let t;
    input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => runSearch(input.value), 90); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveSel(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveSel(-1); }
      else if (e.key === 'Enter') {
        const items = $$('[data-result]', results);
        const a = items[sel >= 0 ? sel : 0];
        if (a) { e.preventDefault(); a.click(); }
      } else if (e.key === 'Escape') {
        if (input.value) { input.value = ''; runSearch(''); } else { input.blur(); closeDrawer(true); }
      }
    });
    $('#search-clear')?.addEventListener('click', () => { input.value = ''; runSearch(''); input.focus(); });
    document.addEventListener('keydown', (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        if (mqDrawer.matches) openDrawer();
        setTimeout(() => { input.focus(); input.select(); }, mqDrawer.matches ? 90 : 0);
      }
    });
    $('#doc-search-btn')?.addEventListener('click', () => { openDrawer(); setTimeout(() => input.focus(), 90); });
  }

  /* ---------------------------------------------------------------- Initial hash */
  if (location.hash.length > 1) {
    const id = decodeURIComponent(location.hash.slice(1));
    if (document.getElementById(id)) setTimeout(() => goTo(id, false), 60);
  }
})();
