/* NS³ Inventions — Shared Folio Runtime & Multi-Invention Navigation
 * Preserves 7 WCAG 2.2 AA themes, Control Panel, 12-col Grid Overlay,
 * Tooltip, Pager, Rotated Signature Bars, and Cloudflare Tunnel ?api= state across all 5 dossiers.
 */
window.NS3Folio = (() => {
  'use strict';

  const INVENTIONS = [
    { id: 'canon', num: '01', short: 'Canon', title: 'NS³ Canon', subtitle: 'Bit-Exact Checkpoint Storage', release: '0.3.0 / 0.4', href: 'index.html' },
    { id: 'lineage', num: '02', short: 'Lineage', title: 'NS³ Lineage', subtitle: 'Weight Provenance & Forensics', release: '0.3.0', href: 'lineage.html' },
    { id: 'shield-kv', num: '03', short: 'Shield KV', title: 'NS³ Shield KV', subtitle: 'Live KV-Cache Integrity', release: '0.2.0', href: 'shield-kv.html' },
    { id: 'mind', num: '04', short: 'Mind', title: 'NS³ Mind', subtitle: 'State-Space & World Models', release: '1.2 / 1.3', href: 'mind.html' },
    { id: 'shield-apex', num: '05', short: 'Shield Apex', title: 'NS³ Shield Apex', subtitle: 'Weight Integrity Evaluation', release: 'Eval Draft', href: 'shield-apex.html' }
  ];

  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function getApiBase() {
    const urlApi = (new URLSearchParams(location.search).get('api') || '').replace(/\/+$/, '');
    if (urlApi) {
      try { sessionStorage.setItem('ns3.canon.api', urlApi); } catch (_) {}
      return urlApi;
    }
    try {
      return (sessionStorage.getItem('ns3.canon.api') || '').replace(/\/+$/, '');
    } catch (_) {
      return '';
    }
  }

const PALETTE = ['var(--violet)', 'var(--vermilion)', 'var(--magenta)', 'var(--ink)', 'var(--neutral-data)'];

const fmt = (val, dec = 0) => new Intl.NumberFormat('en-US', {
  minimumFractionDigits: dec,
  maximumFractionDigits: dec
}).format(val);

function fmtBytes(b) {
  if (b >= 1e9) return (b / 1e9).toFixed(2) + ' GB';
  if (b >= 1e6) return (b / 1e6).toFixed(2) + ' MB';
  return (b / 1e3).toFixed(1) + ' KB';
}

function scaleLinear(d0, d1, r0, r1) {
  const span = d1 - d0 || 1;
  return v => r0 + ((v - d0) / span) * (r1 - r0);
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    if (k === 'text') node.textContent = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'class') node.className = v;
    else node.setAttribute(k, String(v));
  }
  for (const child of [].concat(children)) {
    if (child !== null && child !== undefined) {
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
  }
  return node;
}

function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    if (k === 'text') node.textContent = v;
    else node.setAttribute(k, String(v));
  }
  for (const child of [].concat(children)) {
    if (child !== null && child !== undefined) node.appendChild(child);
  }
  return node;
}

let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('show'), 1800);
}

function copyDigest(text) {
  if (!text) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
  showToast(`Copied SHA-256: ${text.slice(0, 18)}…`);
}

function renderFigureCaption(targetId, opts) {
  const host = document.getElementById(targetId);
  if (!host) return { refreshTable: () => {} };
  const tblId = `${targetId}-tbl`;
  const btn = el('button', {
    type: 'button',
    class: 'fig-table-btn',
    'aria-expanded': 'false',
    'aria-controls': tblId,
    text: 'Show data table ↓'
  });
  const wrap = el('div', { class: 'fig-table-wrap', id: tblId, hidden: '' });

  function buildTable() {
    wrap.innerHTML = '';
    const rows = typeof opts.getRows === 'function' ? opts.getRows() : opts.rows;
    const thead = el('thead', {}, el('tr', {}, opts.cols.map(c =>
      el('th', { class: c.num ? 'is-num' : '', scope: 'col', text: c.label })
    )));
    const tbody = el('tbody', {}, rows.map(r =>
      el('tr', {}, r.map((cell, idx) =>
        el('td', { class: opts.cols[idx] && opts.cols[idx].num ? 'is-num' : '', text: String(cell) })
      ))
    ));
    wrap.appendChild(el('table', { class: 'data-table' }, [thead, tbody]));
  }

  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    if (!open) buildTable();
    btn.setAttribute('aria-expanded', String(!open));
    btn.textContent = open ? 'Show data table ↓' : 'Hide data table ↑';
    wrap.hidden = open;
  });

  const cap = el('div', { class: 'fig-caption' }, [
    el('div', { class: 'fig-meta' }, [
      el('span', { class: 'micro-upper', text: opts.fig }),
      el('span', { class: 'fig-text', text: opts.caption }),
      el('span', { class: 'mono-meta', text: opts.source || 'Source: NS³ Research verified hardware receipts & evaluation records' })
    ]),
    btn
  ]);
  host.innerHTML = '';
  host.appendChild(cap);
  host.appendChild(wrap);
  return { refreshTable: () => { if (btn.getAttribute('aria-expanded') === 'true') buildTable(); } };
}

/* Tooltip Controller */
let tooltipController = { show: () => {}, hide: () => {} };
function initTooltip() {
  const tt = document.getElementById('tt');
  const ttCat = document.getElementById('ttCat');
  const ttVal = document.getElementById('ttVal');
  const ttSub = document.getElementById('ttSub');
  const live = document.getElementById('liveRegion');
  let activeOwner = null;

  function clampPosition(x, y) {
    const pad = 12;
    const rect = tt.getBoundingClientRect();
    const maxX = window.innerWidth - rect.width - pad;
    const maxY = window.innerHeight - rect.height - pad;
    return {
      x: Math.max(pad, Math.min(x, maxX)),
      y: Math.max(48, Math.min(y, maxY))
    };
  }

  function show(owner, data, pointerEvent) {
    if (activeOwner && activeOwner !== owner) activeOwner.removeAttribute('aria-describedby');
    activeOwner = owner;
    ttCat.textContent = data.cat || '';
    ttVal.textContent = data.val || '';
    ttSub.textContent = data.sub || '';
    tt.hidden = false;
    tt.classList.add('is-visible');
    if (owner) owner.setAttribute('aria-describedby', 'tt');
    live.textContent = [data.cat, data.val, data.sub].filter(Boolean).join('. ');

    let x, y;
    if (pointerEvent && typeof pointerEvent.clientX === 'number') {
      x = pointerEvent.clientX + 16;
      y = pointerEvent.clientY + 16;
      const rect = tt.getBoundingClientRect();
      if (x + rect.width > window.innerWidth - 12) x = pointerEvent.clientX - rect.width - 16;
      if (y + rect.height > window.innerHeight - 12) y = pointerEvent.clientY - rect.height - 16;
    } else if (owner) {
      const or = owner.getBoundingClientRect();
      const tr = tt.getBoundingClientRect();
      x = or.left + or.width / 2 - tr.width / 2;
      y = or.top - tr.height - 10;
      if (y < 48) y = or.bottom + 10;
    } else {
      x = 16; y = 56;
    }
    const pos = clampPosition(x, y);
    tt.style.transform = `translate3d(${Math.round(pos.x)}px, ${Math.round(pos.y)}px, 0)`;
  }

  function hide() {
    if (activeOwner) {
      activeOwner.removeAttribute('aria-describedby');
      activeOwner = null;
    }
    tt.classList.remove('is-visible');
    tt.hidden = true;
  }

  window.addEventListener('scroll', hide, { passive: true });
  document.addEventListener('pointerdown', (e) => {
    if (activeOwner && !activeOwner.contains(e.target) && !tt.contains(e.target)) hide();
  });

  return { show, hide };
}

function countUp(node) {
  const target = parseFloat(node.getAttribute('data-countup'));
  const decimals = parseInt(node.getAttribute('data-decimals') || '0', 10);
  if (Number.isNaN(target)) return;
  if (REDUCED_MOTION) { node.textContent = fmt(target, decimals); return; }
  const dur = 1100;
  const start = performance.now();
  function tick(now) {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    node.textContent = fmt(target * eased, decimals);
    if (t < 1) requestAnimationFrame(tick);
    else node.textContent = fmt(target, decimals);
  }
  requestAnimationFrame(tick);
}

  function setTooltipController(ctrl) {
    tooltipController = ctrl;
  }

  function getTooltipController() {
    return tooltipController;
  }

  function mountInventionSwitcher(activeId) {
    const api = getApiBase();
    const resolveHref = (inv) => {
      if (inv.id === 'canon' && api) return `${inv.href}?api=${encodeURIComponent(api)}`;
      return inv.href;
    };

    const band = document.querySelector('header.band');
    if (band && !band.querySelector('.inv-bar')) {
      const ul = el('ul', { class: 'inv-tabs' }, INVENTIONS.map(inv => {
        const a = el('a', {
          class: 'inv-tab',
          href: resolveHref(inv),
          title: `${inv.title} — ${inv.subtitle} (${inv.release})`
        }, [
          el('span', { class: 'inv-tab-num', text: inv.num }),
          el('span', { text: inv.short })
        ]);
        if (inv.id === activeId) a.setAttribute('aria-current', 'page');
        return el('li', {}, a);
      }));
      const bar = el('nav', { class: 'inv-bar', 'aria-label': 'NS³ Inventions' },
        el('div', { class: 'inv-bar-inner' }, [
          el('span', { class: 'inv-bar-brand', text: 'NS³ Inventions' }),
          ul,
          el('span', { class: 'inv-bar-meta', text: '5 Proprietary Dossiers · Pre-Patent' })
        ])
      );
      band.insertBefore(bar, band.firstChild);
    }

    const panelBody = document.querySelector('#themePanel .theme-panel-body');
    if (panelBody && !panelBody.querySelector('.inv-panel-links')) {
      const heading = el('p', { class: 'mono-meta', text: 'Switch NS³ Invention Dossier' });
      const list = el('div', { class: 'inv-panel-links' }, INVENTIONS.map(inv => {
        const a = el('a', { class: 'inv-panel-link', href: resolveHref(inv) }, [
          el('span', { text: `${inv.num} · ${inv.title}` }),
          el('small', { text: inv.release })
        ]);
        if (inv.id === activeId) a.setAttribute('aria-current', 'page');
        return a;
      }));
      panelBody.insertBefore(list, panelBody.firstChild);
      panelBody.insertBefore(heading, panelBody.firstChild);
    }
  }

  function initPager(SECTIONS) {
    const links = Array.from(document.querySelectorAll('.pager-link'));
    const circle = document.getElementById('pagerCircle');
    const folioL = document.getElementById('bandFolioLeft');
    const folioR = document.getElementById('bandFolioRight');
    const bandTitle = document.getElementById('bandTitle');
    const mobileNum = document.getElementById('pagerMobileNum');
    const toggleBtn = document.getElementById('pagerToggle');
    const dropdown = document.getElementById('pagerMenu');
    const dropdownList = document.getElementById('pagerDropdownList');
    const prevBtn = document.getElementById('pagerPrev');
    const nextBtn = document.getElementById('pagerNext');
    const sections = SECTIONS.map(s => document.getElementById(s.id));
    let activeIdx = 0;

    dropdownList.innerHTML = '';
    SECTIONS.forEach((s, idx) => {
      const a = el('a', { href: `#${s.id}`, 'data-msec': idx }, [
        el('span', { class: 'num', text: s.num }),
        el('span', { text: s.short })
      ]);
      a.addEventListener('click', (e) => {
        e.preventDefault();
        closeDropdown();
        jumpTo(idx);
      });
      dropdownList.appendChild(el('li', {}, a));
    });

    function updateCircle(idx) {
      if (!circle) return;
      circle.style.transform = `translate3d(${idx * 24 + 2}px, 0, 0)`;
    }

    function setActive(idx, updateHash = true) {
      if (idx < 0 || idx >= SECTIONS.length) return;
      const changed = idx !== activeIdx;
      activeIdx = idx;
      const sec = SECTIONS[idx];
      links.forEach((a, i) => {
        if (i === idx) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      dropdownList.querySelectorAll('a').forEach((a, i) => {
        if (i === idx) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      updateCircle(idx);
      if (folioL) folioL.textContent = sec.folioL;
      if (folioR) folioR.textContent = sec.folioR;
      if (mobileNum) mobileNum.textContent = sec.num;
      if (changed && bandTitle) {
        if (REDUCED_MOTION) {
          bandTitle.textContent = sec.short;
        } else {
          bandTitle.classList.add('is-fading');
          window.setTimeout(() => {
            bandTitle.textContent = sec.short;
            bandTitle.classList.remove('is-fading');
          }, 90);
        }
      }
      if (updateHash && window.location.hash !== `#${sec.id}`) {
        try { history.replaceState(null, '', `#${sec.id}`); } catch (_) {}
      }
    }

    function jumpTo(idx) {
      if (idx < 0 || idx >= sections.length || !sections[idx]) return;
      const secEl = sections[idx];
      const heading = secEl.querySelector('h1, h2');
      secEl.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'start' });
      if (heading) {
        window.setTimeout(() => heading.focus({ preventScroll: true }), REDUCED_MOTION ? 0 : 350);
      }
    }

    function openDropdown() {
      dropdown.hidden = false;
      toggleBtn.setAttribute('aria-expanded', 'true');
    }
    function closeDropdown(returnFocus = false) {
      if (dropdown.hidden) return;
      dropdown.hidden = true;
      toggleBtn.setAttribute('aria-expanded', 'false');
      if (returnFocus) toggleBtn.focus();
    }

    links.forEach((a, idx) => a.addEventListener('click', (e) => { e.preventDefault(); jumpTo(idx); }));
    toggleBtn.addEventListener('click', () => toggleBtn.getAttribute('aria-expanded') === 'true' ? closeDropdown() : openDropdown());
    prevBtn.addEventListener('click', () => jumpTo(Math.max(0, activeIdx - 1)));
    nextBtn.addEventListener('click', () => jumpTo(Math.min(sections.length - 1, activeIdx + 1)));

    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const idx = parseInt(entry.target.getAttribute('data-sec-index'), 10);
          if (!Number.isNaN(idx)) setActive(idx, true);
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach(s => { if (s) io.observe(s); });
    setActive(0, false);

    return { getActive: () => activeIdx, jumpTo, closeDropdown, isDropdownOpen: () => !dropdown.hidden };
  }

/* §04 & §10 Reusable Signature Rotated-Numeral Bars */
function renderRotatedBars(container, data, opts = {}) {
  const maxVal = opts.maxVal || 100;
  let currentVals = [...data.values];
  let currentLabels = [...data.labels];
  let revealed = REDUCED_MOTION;

  const wrap = el('div', { class: 'rot-bars-wrap' });
  const stage = el('div', {
    class: `rot-bars-stage ${opts.compact ? 'rot-bars-stage--outlook' : ''}`,
    role: 'group',
    'aria-label': opts.ariaLabel || 'Bar chart with rotated percentage numerals'
  });
  const labelsRow = el('div', { class: 'rot-bars-labels' });

  const barRefs = currentLabels.map((label, idx) => {
    const val = currentVals[idx];
    const delayMs = REDUCED_MOTION ? 0 : idx * 60;
    const fill = el('div', {
      class: 'rot-bar-fill',
      style: `background:${data.colors[idx]};transition-delay:${delayMs}ms;`
    });
    const anchor = el('div', {
      class: 'rot-num-anchor',
      style: `transition-delay:${REDUCED_MOTION ? 0 : idx * 60 + 280}ms;`
    });
    const wideCls = String(val).length >= 3 ? ' is-wide' : '';
    const numText = el('span', { class: `rot-num-text is-active${wideCls}`, text: `${val}%` });
    anchor.appendChild(numText);

    const onColor = (data.onColors && data.onColors[idx]) || 'var(--ink)';
    const anchorIn = el('div', {
      class: 'rot-num-anchor',
      style: `transition-delay:${REDUCED_MOTION ? 0 : idx * 60 + 280}ms;`
    });
    const numTextIn = el('span', {
      class: `rot-num-text is-active${wideCls}`,
      style: `color:${onColor};`,
      text: `${val}%`
    });
    anchorIn.appendChild(numTextIn);
    const clipLayer = el('div', {
      class: 'rot-bar-clip',
      'aria-hidden': 'true',
      style: `transition-delay:${delayMs}ms;`
    }, anchorIn);

    const btn = el('button', {
      type: 'button',
      class: 'rot-bar-btn',
      'aria-label': `${label}: ${val} percent`
    }, [fill, anchor, clipLayer]);

    btn.addEventListener('pointerenter', (e) => {
      const info = opts.getTooltip ? opts.getTooltip(idx, currentVals[idx]) : { cat: currentLabels[idx], val: `${currentVals[idx]} %`, sub: '' };
      tooltipController.show(btn, info, e);
    });
    btn.addEventListener('pointermove', (e) => {
      const info = opts.getTooltip ? opts.getTooltip(idx, currentVals[idx]) : { cat: currentLabels[idx], val: `${currentVals[idx]} %`, sub: '' };
      tooltipController.show(btn, info, e);
    });
    btn.addEventListener('pointerleave', tooltipController.hide);
    btn.addEventListener('focus', () => {
      const info = opts.getTooltip ? opts.getTooltip(idx, currentVals[idx]) : { cat: currentLabels[idx], val: `${currentVals[idx]} %`, sub: '' };
      tooltipController.show(btn, info);
    });
    btn.addEventListener('blur', tooltipController.hide);
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); barRefs[(idx + 1) % barRefs.length].btn.focus(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); barRefs[(idx - 1 + barRefs.length) % barRefs.length].btn.focus(); }
    });

    const lblSpan = el('span', { class: 'rot-bar-label', text: label });
    stage.appendChild(btn);
    labelsRow.appendChild(lblSpan);
    return { btn, fill, anchor, numText, anchorIn, numTextIn, onColor, lblSpan };
  });

  wrap.appendChild(stage);
  wrap.appendChild(labelsRow);
  container.innerHTML = '';
  container.appendChild(wrap);

  function applyHeights() {
    barRefs.forEach((ref, idx) => {
      const ratio = revealed ? (currentVals[idx] / maxVal) : 0;
      const rStr = Math.max(0, Math.min(1, ratio)).toFixed(4);
      ref.fill.style.transform = `scaleY(${rStr})`;
      ref.btn.style.setProperty('--bar-ratio', rStr);
    });
  }

  function swapNum(anchor, curEl, newStr, extraStyle) {
    const isWide = newStr.length >= 4;
    if (REDUCED_MOTION) {
      curEl.textContent = newStr;
      curEl.classList.toggle('is-wide', isWide);
      return curEl;
    }
    curEl.classList.remove('is-active');
    curEl.classList.add('is-exiting');
    const fresh = el('span', { class: `rot-num-text is-entering${isWide ? ' is-wide' : ''}`, style: extraStyle || null, text: newStr });
    anchor.appendChild(fresh);
    void fresh.offsetWidth;
    fresh.classList.remove('is-entering');
    fresh.classList.add('is-active');
    window.setTimeout(() => { if (curEl.parentNode === anchor) curEl.remove(); }, 620);
    return fresh;
  }

  function update(newVals, newLabels) {
    currentVals = [...newVals];
    if (newLabels) currentLabels = [...newLabels];
    applyHeights();
    barRefs.forEach((ref, idx) => {
      const newStr = `${currentVals[idx]}%`;
      if (newLabels) ref.lblSpan.textContent = currentLabels[idx];
      ref.btn.setAttribute('aria-label', `${currentLabels[idx]}: ${currentVals[idx]} percent`);
      if (ref.numText.textContent === newStr) return;
      ref.numText = swapNum(ref.anchor, ref.numText, newStr, '');
      ref.numTextIn = swapNum(ref.anchorIn, ref.numTextIn, newStr, `color:${ref.onColor};`);
    });
  }

  applyHeights();
  return { reveal: () => { revealed = true; applyHeights(); }, update };
}

/* Section Reveal & Scroll Loop */
function initReveal(callbacks) {
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  const countEls = Array.from(document.querySelectorAll('[data-countup]'));
  if (REDUCED_MOTION) {
    revealEls.forEach(sec => sec.classList.add('is-in'));
    Object.values(callbacks).forEach(fn => { if (typeof fn === 'function') fn(); });
    countEls.forEach(countUp);
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const sec = entry.target;
      sec.classList.add('is-in');
      io.unobserve(sec);
      if (callbacks[sec.id]) callbacks[sec.id]();
      sec.querySelectorAll('[data-countup]').forEach(countUp);
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
  revealEls.forEach(s => io.observe(s));
}

function initScrollLoop(onRegScroll) {
  const progressBar = document.getElementById('scrollProgress');
  const sec05 = document.getElementById('s05');
  let ticking = false;
  function frame() {
    ticking = false;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    progressBar.style.transform = `scaleX(${p.toFixed(4)})`;
    if (onRegScroll && sec05) onRegScroll(sec05);
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }, { passive: true });
  frame();
}

/* Theme Control Panel (7 WCAG 2.2 AA Folio Themes + Grid & Print Tools) */
const THEMES = [
  { id: 'lavender-press', name: 'Lavender Press', desc: 'The house edition: violet masthead, lilac stock, vermilion signal.' },
  { id: 'newsprint', name: 'Newsprint', desc: 'Warm uncoated stock, black masthead, cobalt and brick inks.' },
  { id: 'night-edition', name: 'Night Edition', desc: 'Charcoal pages and an amber masthead for after-hours reading.' },
  { id: 'gazette-mono', name: 'Gazette Mono', desc: 'Black on white; greys carry the data, labels carry the meaning.' },
  { id: 'swiss-poster', name: 'Swiss Poster', desc: 'International Style red and black with one cobalt counterpoint.' },
  { id: 'forest-ochre', name: 'Forest & Ochre', desc: 'Field-guide greens, ochre and rust on oat-coloured paper.' },
  { id: 'riso-pastel', name: 'Riso Pastel', desc: 'Two-drum risograph: fluoro pink and medium blue on cream.' }
];

function initThemePanel(pager) {
  const STORAGE_KEY = 'ns3.inventions.theme.v1';
  const DEFAULT_THEME = 'lavender-press';
  const panel = document.getElementById('themePanel');
  const inner = document.getElementById('themePanelInner');
  const btn = document.getElementById('themePanelBtn');
  const closeBtn = document.getElementById('themePanelClose');
  const list = document.getElementById('themeList');
  const resetBtn = document.getElementById('themeReset');
  const storageNote = document.getElementById('themeStorageNote');
  const statusEl = document.getElementById('themeStatus');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const gridToggleBtn = document.getElementById('gridToggleBtn');
  const printReportBtn = document.getElementById('printReportBtn');
  const gridOverlay = document.getElementById('gridOverlay');

  let storageOk = true;
  try {
    localStorage.setItem('ns3.canon.theme.test', '1');
    localStorage.removeItem('ns3.canon.theme.test');
  } catch (_) {
    storageOk = false;
  }
  if (!storageOk && storageNote) storageNote.textContent = 'Not saved: storage unavailable';

  THEMES.forEach(t => {
    const radio = el('input', { type: 'radio', name: 'theme', value: t.id, class: 'theme-radio' });
    const swatch = el('span', { class: 'theme-swatch', 'data-swatch': t.id, 'aria-hidden': 'true' }, [
      el('span', { class: 'sw-band' }),
      el('span', { class: 'sw-mid' }, [
        el('span', { class: 'sw-line' }),
        el('span', { class: 'sw-bars' }, [el('i'), el('i'), el('i')])
      ]),
      el('span', { class: 'sw-ramp' }, [el('i'), el('i'), el('i'), el('i'), el('i'), el('i')])
    ]);
    const body = el('span', { class: 'theme-opt-body' }, [
      swatch,
      el('span', { class: 'theme-opt-text' }, [
        el('span', { class: 'theme-opt-name', text: t.name }),
        el('span', { class: 'theme-opt-desc', text: t.desc })
      ]),
      el('span', { class: 'theme-opt-mark', 'aria-hidden': 'true' })
    ]);
    list.appendChild(el('label', { class: 'theme-opt' }, [radio, body]));
  });

  const radios = Array.from(list.querySelectorAll('.theme-radio'));
  let persistTimer = null, fadeTimer = null, lastFocus = null, closing = false;

  function syncThemeColorMeta() {
    if (!themeMeta) return;
    const bandColor = getComputedStyle(document.documentElement).getPropertyValue('--band').trim();
    if (bandColor) themeMeta.setAttribute('content', bandColor);
  }

  function applyTheme(id, opts = {}) {
    const themeObj = THEMES.find(t => t.id === id) || THEMES[0];
    const safeId = themeObj.id;
    document.documentElement.dataset.theme = safeId;
    radios.forEach(r => { r.checked = (r.value === safeId); });
    const isDefault = safeId === DEFAULT_THEME;
    resetBtn.disabled = isDefault;
    resetBtn.setAttribute('aria-disabled', String(isDefault));
    syncThemeColorMeta();
    if (opts.announce !== false) statusEl.textContent = `Theme: ${themeObj.name}`;
    if (opts.persist !== false && storageOk) {
      clearTimeout(persistTimer);
      persistTimer = window.setTimeout(() => {
        try {
          if (opts.remove) localStorage.removeItem(STORAGE_KEY);
          else localStorage.setItem(STORAGE_KEY, safeId);
        } catch (_) {
          storageOk = false;
          if (storageNote) storageNote.textContent = 'Not saved: storage unavailable';
        }
      }, opts.immediate ? 0 : 150);
    }
  }

  function switchTheme(id, opts = {}) {
    const current = document.documentElement.dataset.theme || DEFAULT_THEME;
    if (current === id && !opts.force) return;
    if (REDUCED_MOTION) { applyTheme(id, opts); return; }
    if (typeof document.startViewTransition === 'function') {
      try {
        const vt = document.startViewTransition(() => applyTheme(id, opts));
        if (vt && vt.ready) vt.ready.catch(() => {});
        if (vt && vt.finished) vt.finished.catch(() => {});
        return;
      } catch (_) {}
    }
    clearTimeout(fadeTimer);
    document.documentElement.classList.add('theme-fading');
    applyTheme(id, opts);
    fadeTimer = window.setTimeout(() => document.documentElement.classList.remove('theme-fading'), 450);
  }

  radios.forEach(r => r.addEventListener('change', () => { if (r.checked) switchTheme(r.value, { persist: true, announce: true }); }));
  resetBtn.addEventListener('click', () => switchTheme(DEFAULT_THEME, { persist: true, remove: true, immediate: true, announce: true }));

  function toggleGrid() {
    const on = gridOverlay.classList.toggle('is-on');
    if (gridToggleBtn) gridToggleBtn.setAttribute('aria-pressed', String(on));
  }
  if (gridToggleBtn) gridToggleBtn.addEventListener('click', toggleGrid);
  if (printReportBtn) printReportBtn.addEventListener('click', () => { closePanel(); window.setTimeout(() => window.print(), 280); });

  function openPanel() {
    if (panel.open) return;
    closing = false;
    if (pager && pager.isDropdownOpen()) pager.closeDropdown(false);
    tooltipController.hide();
    const ae = document.activeElement;
    lastFocus = (ae && ae !== document.body && ae !== document.documentElement && ae instanceof HTMLElement) ? ae : btn;
    document.documentElement.classList.add('panel-open');
    panel.showModal();
    btn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => {
      panel.classList.add('is-open');
      const checked = panel.querySelector('.theme-radio:checked') || radios[0];
      if (checked) checked.focus({ preventScroll: true });
    });
  }

  function finishClose() {
    if (!panel.open) return;
    panel.close();
    btn.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('panel-open');
    closing = false;
    const target = (lastFocus && lastFocus !== document.body && document.contains(lastFocus)) ? lastFocus : btn;
    if (target && typeof target.focus === 'function') target.focus();
  }

  function closePanel() {
    if (!panel.open || closing) return;
    closing = true;
    panel.classList.remove('is-open');
    let done = false;
    const onDone = (e) => {
      if (e && e.target !== panel) return;
      if (done) return;
      done = true;
      panel.removeEventListener('transitionend', onDone);
      finishClose();
    };
    panel.addEventListener('transitionend', onDone);
    window.setTimeout(() => { if (!done) { done = true; panel.removeEventListener('transitionend', onDone); finishClose(); } }, REDUCED_MOTION ? 140 : 300);
  }

  btn.addEventListener('click', () => panel.open ? closePanel() : openPanel());
  closeBtn.addEventListener('click', closePanel);
  panel.addEventListener('cancel', (e) => { e.preventDefault(); closePanel(); });
  panel.addEventListener('click', (e) => {
    if (e.target !== panel) return;
    const rect = inner.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) closePanel();
  });

  const bandEl = document.querySelector('.band');
  const bandInner = document.querySelector('.band-inner');
  function fitBand() {
    if (!bandEl || !bandInner) return;
    bandEl.classList.remove('band--hide-label', 'band--hide-folio');
    const vw = window.innerWidth;
    if (vw >= 768 && vw <= 1023) {
      if (bandInner.scrollWidth > bandInner.clientWidth) bandEl.classList.add('band--hide-label');
      if (bandInner.scrollWidth > bandInner.clientWidth) bandEl.classList.add('band--hide-folio');
    }
  }
  if (bandInner) {
    new ResizeObserver(() => requestAnimationFrame(fitBand)).observe(bandInner);
    window.addEventListener('resize', () => requestAnimationFrame(fitBand), { passive: true });
    fitBand();
  }

  applyTheme(document.documentElement.getAttribute('data-theme') || DEFAULT_THEME, { persist: false, announce: false });
  return { isOpen: () => panel.open, open: openPanel, close: closePanel, toggleGrid };
}

  function initShortcuts(pager, themePanel, SECTIONS) {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        tooltipController.hide();
        if (pager.isDropdownOpen()) pager.closeDropdown(true);
        return;
      }
      if (themePanel && themePanel.isOpen()) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toLowerCase();
      if (key === 'j') { e.preventDefault(); pager.jumpTo(Math.min(SECTIONS.length - 1, pager.getActive() + 1)); }
      else if (key === 'k') { e.preventDefault(); pager.jumpTo(Math.max(0, pager.getActive() - 1)); }
      else if (key === 'g') { e.preventDefault(); if (themePanel) themePanel.toggleGrid(); }
      else if (/^[0-9]$/.test(e.key)) {
        const idx = e.key === '0' ? 9 : parseInt(e.key, 10) - 1;
        if (idx < SECTIONS.length) { e.preventDefault(); pager.jumpTo(idx); }
      }
    });
  }

  function bootChrome(activeId, SECTIONS) {
    mountInventionSwitcher(activeId);
    const tt = initTooltip();
    setTooltipController(tt);
    const pager = initPager(SECTIONS);
    const themePanel = initThemePanel(pager);
    initShortcuts(pager, themePanel, SECTIONS);
    return { tooltipController: tt, pager, themePanel };
  }

  return {
    INVENTIONS, REDUCED_MOTION, PALETTE,
    getApiBase, fmt, fmtBytes, scaleLinear, el, svg,
    showToast, copyDigest, renderFigureCaption, initTooltip,
    setTooltipController, getTooltipController, countUp,
    mountInventionSwitcher, initPager, renderRotatedBars,
    initReveal, initScrollLoop, initThemePanel, initShortcuts, bootChrome
  };
})();
