/* NS³ Inventions — Shared Folio Interactive SVG Chart & Ledger Engine
 * Used by standalone dossiers: NS³ Lineage, NS³ Shield KV, NS³ Mind, NS³ Shield Apex.
 * Built for vanilla responsive SVG, WCAG 2.2 AA across all 7 themes, keyboard focus,
 * zero-overlap labels, accessible data tables, and CSV export.
 */
window.NS3Charts = (() => {
  'use strict';

  const {
    REDUCED_MOTION, PALETTE, fmt, scaleLinear, el, svg,
    showToast, copyDigest, renderFigureCaption, getTooltipController
  } = window.NS3Folio;

  function tt() { return getTooltipController(); }

  /* 1. Unit Matrix (§01 Hero) */
  function renderUnitMatrix(hostId, items, opts = {}) {
    const host = document.getElementById(hostId);
    if (!host) return { reveal: () => {}, highlightGroup: () => {} };
    const modes = opts.modes || [{ id: 'all', label: 'All' }];
    let mode = opts.defaultMode || modes[0].id;
    let revealed = REDUCED_MOTION;
    let hiKey = null;

    const svgEl = svg('svg', { style: 'width:100%;height:auto;display:block;overflow:visible;', role: 'group', 'aria-label': opts.ariaLabel || 'Audited unit matrix' });
    host.innerHTML = '';
    host.appendChild(svgEl);

    function groupColor(idx) {
      return PALETTE[idx % PALETTE.length];
    }

    function layout() {
      const w = Math.max(300, Math.round(host.getBoundingClientRect().width || 620));
      const padT = 8, padL = 2, padR = 2;
      svgEl.innerHTML = '';
      const modeDef = modes.find(m => m.id === mode) || modes[0];

      if (mode === 'all' || !modeDef.groupBy) {
        const cols = w < 440 ? 10 : Math.min(16, Math.max(10, Math.ceil(Math.sqrt(items.length * 1.8))));
        const gap = 5;
        const cell = Math.max(12, Math.min(26, Math.floor((w - padL - padR - gap * (cols - 1)) / cols)));
        const rows = Math.ceil(items.length / cols);
        const h = padT + rows * (cell + gap) + 8;
        svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
        items.forEach((it, idx) => {
          const c = idx % cols, r = Math.floor(idx / cols);
          const x = padL + c * (cell + gap), y = padT + r * (cell + gap);
          const rect = svg('rect', {
            x, y, width: cell, height: cell, rx: 2,
            fill: it.color || 'var(--violet)',
            opacity: revealed ? (hiKey && it.groupKey !== hiKey ? 0.22 : 0.92) : 0,
            style: `transition:opacity 320ms var(--ease-out);transition-delay:${REDUCED_MOTION ? 0 : Math.min(360, idx * 6)}ms;cursor:pointer;`,
            tabindex: 0, role: 'img', 'aria-label': `${it.label}: ${it.value}`
          });
          const info = { cat: it.cat || it.group || '', val: it.value, sub: `${it.label}${it.sub ? ' · ' + it.sub : ''}` };
          rect.addEventListener('pointerenter', (e) => { rect.setAttribute('stroke', 'var(--ink)'); rect.setAttribute('stroke-width', '1.5'); tt().show(rect, info, e); });
          rect.addEventListener('pointermove', (e) => tt().show(rect, info, e));
          rect.addEventListener('pointerleave', () => { rect.removeAttribute('stroke'); tt().hide(); });
          rect.addEventListener('focus', () => tt().show(rect, info));
          rect.addEventListener('blur', () => tt().hide());
          svgEl.appendChild(rect);
        });
        return;
      }

      // Grouped clusters (2-column grid on desktop for compact above-the-fold layout)
      const groupsMap = new Map();
      items.forEach(it => {
        const k = modeDef.groupBy(it);
        if (!groupsMap.has(k)) groupsMap.set(k, []);
        groupsMap.get(k).push(it);
      });
      const groups = Array.from(groupsMap.entries());
      const twoCol = w >= 460 && groups.length >= 2;
      const colGap = 20;
      const colW = twoCol ? Math.floor((w - colGap) / 2) : w;
      const gap = 4, blockGap = 16;
      const colsPerRow = twoCol ? 11 : (w < 440 ? 10 : 16);
      const cell = Math.max(11, Math.min(18, Math.floor((colW - 6 - gap * (colsPerRow - 1)) / colsPerRow)));
      const colY = twoCol ? [padT, padT] : [padT];

      groups.forEach(([gName, gItems], gIdx) => {
        const colIdx = twoCol ? (colY[0] <= colY[1] ? 0 : 1) : 0;
        const baseX = padL + colIdx * (colW + colGap);
        let yCur = colY[colIdx];
        const col = groupColor(gIdx);
        const dim = hiKey && hiKey !== gName;
        svgEl.appendChild(svg('text', {
          x: baseX, y: yCur + 11, class: 'svg-micro',
          style: `fill:${dim ? 'var(--ink-3)' : 'var(--ink)'};font-weight:600;`,
          text: `${gName} · ${gItems.length}`
        }));
        yCur += 18;
        const rows = Math.ceil(gItems.length / colsPerRow);
        gItems.forEach((it, idx) => {
          const c = idx % colsPerRow, r = Math.floor(idx / colsPerRow);
          const x = baseX + c * (cell + gap), y = yCur + r * (cell + gap);
          const rect = svg('rect', {
            x, y, width: cell, height: cell, rx: 2,
            fill: it.forceColor || col,
            opacity: revealed ? (dim ? 0.18 : 0.92) : 0,
            style: `transition:opacity 320ms var(--ease-out);transition-delay:${REDUCED_MOTION ? 0 : Math.min(320, idx * 5)}ms;cursor:pointer;`,
            tabindex: 0, role: 'img', 'aria-label': `${gName} — ${it.label}: ${it.value}`
          });
          const info = { cat: `${gName} · ${it.cat || ''}`, val: it.value, sub: `${it.label}${it.sub ? ' · ' + it.sub : ''}` };
          rect.addEventListener('pointerenter', (e) => { rect.setAttribute('stroke', 'var(--ink)'); rect.setAttribute('stroke-width', '1.5'); tt().show(rect, info, e); });
          rect.addEventListener('pointermove', (e) => tt().show(rect, info, e));
          rect.addEventListener('pointerleave', () => { rect.removeAttribute('stroke'); tt().hide(); });
          rect.addEventListener('focus', () => tt().show(rect, info));
          rect.addEventListener('blur', () => tt().hide());
          svgEl.appendChild(rect);
        });
        colY[colIdx] = yCur + rows * (cell + gap) + blockGap;
      });
      svgEl.setAttribute('viewBox', `0 0 ${w} ${Math.max(120, Math.max(...colY))}`);
    }

    if (opts.btnSelector) {
      document.querySelectorAll(opts.btnSelector).forEach(btn => {
        btn.addEventListener('click', () => {
          mode = btn.getAttribute('data-matrix-mode');
          document.querySelectorAll(opts.btnSelector).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
          revealed = true;
          layout();
        });
      });
    }

    if (opts.capId) {
      renderFigureCaption(opts.capId, {
        fig: opts.fig || 'FIG. 01',
        caption: opts.caption || '',
        cols: opts.tableCols || [{ label: 'Case / Item', num: false }, { label: 'Category', num: false }, { label: 'Result', num: true }],
        getRows: () => items.map(it => [it.label, it.group || it.cat || '', it.value])
      });
    }

    new ResizeObserver(() => requestAnimationFrame(layout)).observe(host);
    layout();

    return {
      reveal: () => { revealed = true; layout(); },
      highlightGroup: (k) => { hiKey = k || null; layout(); }
    };
  }

  /* 2. 100% Stacked Composition Bar (§02) */
  function renderStackBar(hostId, segments, opts = {}) {
    const host = document.getElementById(hostId);
    if (!host) return { reveal: () => {} };
    let revealed = REDUCED_MOTION;
    const total = segments.reduce((a, s) => a + s.count, 0) || 1;
    const svgEl = svg('svg', { style: 'width:100%;height:auto;display:block;overflow:visible;', role: 'group', 'aria-label': opts.ariaLabel || 'Composition breakdown' });
    host.innerHTML = '';
    host.appendChild(svgEl);

    function layout() {
      const w = Math.max(280, Math.round(host.getBoundingClientRect().width || 620));
      const barH = 44, padT = 8, h = barH + 54;
      svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svgEl.innerHTML = '';
      let acc = 0;
      segments.forEach((s, i) => {
        const share = s.count / total;
        const x = acc * w;
        const sw = Math.max(2, share * w - (i < segments.length - 1 ? 2 : 0));
        const fill = s.color || PALETTE[i % PALETTE.length];
        const rect = svg('rect', {
          x, y: padT, width: revealed ? sw : 0, height: barH, rx: 2, fill,
          style: `transition:width 600ms var(--ease-out);transition-delay:${REDUCED_MOTION ? 0 : i * 60}ms;cursor:pointer;`,
          tabindex: 0, role: 'img', 'aria-label': `${s.label}: ${s.count} (${(share * 100).toFixed(1)}%)`
        });
        const info = { cat: s.label, val: `${s.count} (${(share * 100).toFixed(1)}%)`, sub: s.sub || '' };
        rect.addEventListener('pointerenter', (e) => { tt().show(rect, info, e); if (opts.onHover) opts.onHover(s.label); });
        rect.addEventListener('pointermove', (e) => tt().show(rect, info, e));
        rect.addEventListener('pointerleave', () => { tt().hide(); if (opts.onHover) opts.onHover(null); });
        rect.addEventListener('focus', () => tt().show(rect, info));
        rect.addEventListener('blur', () => tt().hide());
        svgEl.appendChild(rect);
        if (sw > 44) {
          svgEl.appendChild(svg('text', {
            x: x + sw / 2, y: padT + barH / 2 + 4, 'text-anchor': 'middle', class: 'svg-micro',
            style: `fill:${s.onColor || 'var(--white)'};font-weight:600;pointer-events:none;`,
            text: `${Math.round(share * 100)}%`
          }));
        }
        acc += share;
      });
      // Legend below
      let lx = 0, ly = padT + barH + 22;
      segments.forEach((s, i) => {
        const lbl = `${s.short || s.label} (${s.count})`;
        const estW = lbl.length * 6.4 + 24;
        if (lx + estW > w && lx > 0) { lx = 0; ly += 18; }
        svgEl.appendChild(svg('rect', { x: lx, y: ly - 9, width: 9, height: 9, rx: 1.5, fill: s.color || PALETTE[i % PALETTE.length] }));
        svgEl.appendChild(svg('text', { x: lx + 14, y: ly, class: 'svg-micro', text: lbl }));
        lx += estW;
      });
      svgEl.setAttribute('viewBox', `0 0 ${w} ${ly + 14}`);
    }

    if (opts.capId) {
      renderFigureCaption(opts.capId, {
        fig: opts.fig || 'FIG. 02',
        caption: opts.caption || '',
        cols: [{ label: 'Pillar / Category', num: false }, { label: 'Count', num: true }, { label: 'Share (%)', num: true }, { label: 'Summary', num: false }],
        getRows: () => segments.map(s => [s.label, String(s.count), `${((s.count / total) * 100).toFixed(1)}%`, s.sub || ''])
      });
    }

    new ResizeObserver(() => requestAnimationFrame(layout)).observe(host);
    layout();
    return { reveal: () => { revealed = true; layout(); } };
  }

  /* 3. Sortable Directory Table (§02) */
  function renderDirectoryTable(hostId, rows, cols, onRowHover) {
    const host = document.getElementById(hostId);
    if (!host) return;
    let sortKey = cols[0].key, sortDir = 'asc';

    function draw() {
      const sorted = [...rows].sort((a, b) => {
        const av = a[sortKey], bv = b[sortKey];
        const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });
      const thead = el('thead', {}, el('tr', {}, cols.map(c => {
        const isS = sortKey === c.key;
        const btn = el('button', { type: 'button', class: 'sort-btn', html: `${c.label} <span aria-hidden="true">${isS ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}</span>` });
        btn.addEventListener('click', () => {
          if (sortKey === c.key) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
          else { sortKey = c.key; sortDir = c.num ? 'desc' : 'asc'; }
          draw();
        });
        return el('th', { class: c.num ? 'is-num' : '', scope: 'col', 'aria-sort': isS ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none' }, btn);
      })));

      const tbody = el('tbody', {}, sorted.map(r => {
        const tr = el('tr', { class: r.highlight ? 'is-hi' : '' }, cols.map(c => {
          const val = c.render ? c.render(r) : String(r[c.key] ?? '');
          return el('td', { class: c.num ? 'is-num' : '' }, typeof val === 'string' ? val : val);
        }));
        if (onRowHover && r.groupKey) {
          tr.addEventListener('pointerenter', () => onRowHover(r.groupKey));
          tr.addEventListener('pointerleave', () => onRowHover(null));
        }
        return tr;
      }));
      const wrap = el('div', { class: 'market-table-scroll', tabindex: 0 }, el('table', { class: 'data-table' }, [thead, tbody]));
      host.innerHTML = '';
      host.appendChild(wrap);
    }
    draw();
  }

  /* 4. Animated Head-to-Head Dumbbell Chart (§03) */
  function renderDumbbellChart(hostId, datasets, opts = {}) {
    const host = document.getElementById(hostId);
    if (!host) return { reveal: () => {} };
    let curKey = opts.defaultKey || Object.keys(datasets)[0];
    let revealed = REDUCED_MOTION;

    const svgEl = svg('svg', { style: 'width:100%;height:auto;display:block;overflow:visible;', role: 'group', 'aria-label': opts.ariaLabel || 'Head-to-head dumbbell comparison' });
    host.innerHTML = '';
    host.appendChild(svgEl);

    function layout() {
      const ds = datasets[curKey];
      if (!ds) return;
      const w = Math.max(300, Math.round(host.getBoundingClientRect().width || 620));
      const compact = w < 480;
      const padL = compact ? 116 : 162, padR = compact ? 54 : 68, padT = 34, padB = 34;
      const rowH = 44;
      const items = ds.rows;
      const h = padT + items.length * rowH + padB;
      svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svgEl.innerHTML = '';

      const xMin = ds.xMin ?? 0, xMax = ds.xMax ?? 100;
      const xS = scaleLinear(xMin, xMax, padL, w - padR);

      // Legend at top
      const legY = 14;
      svgEl.appendChild(svg('circle', { cx: padL + 6, cy: legY - 3, r: 5, fill: 'var(--violet)' }));
      svgEl.appendChild(svg('text', { x: padL + 16, y: legY + 1, class: 'svg-micro', style: 'fill:var(--violet-ink);font-weight:600;', text: ds.leftLabel || 'NS³' }));
      const lx2 = padL + (ds.leftLabel || 'NS³').length * 6.5 + 36;
      svgEl.appendChild(svg('circle', { cx: lx2, cy: legY - 3, r: 5, fill: 'var(--vermilion)' }));
      svgEl.appendChild(svg('text', { x: lx2 + 10, y: legY + 1, class: 'svg-micro', style: 'fill:var(--ink-2);', text: ds.rightLabel || 'Baseline' }));

      // Grid lines
      const ticks = ds.ticks || [xMin, xMin + (xMax - xMin) * 0.25, xMin + (xMax - xMin) * 0.5, xMin + (xMax - xMin) * 0.75, xMax];
      ticks.forEach(t => {
        const x = xS(t);
        svgEl.appendChild(svg('line', { x1: x, y1: padT - 4, x2: x, y2: h - padB, stroke: t === 0 ? 'var(--ink-2)' : 'var(--rule)', 'stroke-width': t === 0 ? 1.2 : 1, 'stroke-dasharray': t === 0 ? 'none' : '2 3' }));
        svgEl.appendChild(svg('text', { x, y: h - 10, 'text-anchor': 'middle', class: 'svg-micro', text: ds.fmtTick ? ds.fmtTick(t) : `${t}${ds.unit || ''}` }));
      });

      items.forEach((it, idx) => {
        const cy = padT + idx * rowH + rowH / 2;
        const xA = xS(it.ns3), xB = xS(it.base);
        const mid = (xA + xB) / 2;
        const lo = Math.min(xA, xB), hi = Math.max(xA, xB);

        if (idx % 2 === 1) {
          svgEl.appendChild(svg('rect', { x: padL, y: cy - rowH / 2, width: w - padL - padR, height: rowH, fill: 'var(--paper-2)', opacity: 0.45 }));
        }
        svgEl.appendChild(svg('text', {
          x: padL - 10, y: cy + 4, 'text-anchor': 'end', class: 'svg-label',
          style: `font-size:${compact ? 10.5 : 12}px;${it.highlight ? 'fill:var(--violet-ink);font-weight:600;' : ''}`,
          text: compact && it.short ? it.short : it.label
        }));

        const conn = svg('line', {
          x1: revealed ? xB : mid, y1: cy, x2: revealed ? xA : mid, y2: cy,
          stroke: 'var(--violet)', 'stroke-width': 2.5, opacity: 0.72,
          style: `transition:all 520ms var(--ease-out);transition-delay:${REDUCED_MOTION ? 0 : idx * 55}ms;`
        });
        svgEl.appendChild(conn);

        svgEl.appendChild(svg('circle', {
          cx: revealed ? xB : mid, cy, r: 5.5, fill: 'var(--vermilion)', stroke: 'var(--paper)', 'stroke-width': 1.5,
          style: `transition:cx 520ms var(--ease-out);transition-delay:${REDUCED_MOTION ? 0 : idx * 55}ms;`
        }));
        svgEl.appendChild(svg('circle', {
          cx: revealed ? xA : mid, cy, r: 6.5, fill: 'var(--violet)', stroke: 'var(--paper)', 'stroke-width': 1.5,
          style: `transition:cx 520ms var(--ease-out);transition-delay:${REDUCED_MOTION ? 0 : idx * 55}ms;`
        }));

        // Smart non-overlapping value label to the right of the rightmost point
        const valLabel = it.badge || (ds.fmtVal ? ds.fmtVal(it.ns3) : `${it.ns3}${ds.unit || ''}`);
        svgEl.appendChild(svg('text', {
          x: Math.min(w - 4, hi + 11), y: cy + 4, 'text-anchor': hi + 52 > w ? 'end' : 'start',
          class: 'svg-micro', style: 'fill:var(--violet-ink);font-weight:600;',
          text: valLabel
        }));

        const hit = svg('rect', { x: 0, y: cy - rowH / 2, width: w, height: rowH, fill: 'transparent', tabindex: 0, role: 'img', style: 'cursor:pointer;' });
        const info = {
          cat: `${ds.title || ''} · ${it.label}`,
          val: `${ds.leftLabel || 'NS³'}: ${ds.fmtVal ? ds.fmtVal(it.ns3) : it.ns3 + (ds.unit || '')}`,
          sub: `${ds.rightLabel || 'Baseline'}: ${ds.fmtVal ? ds.fmtVal(it.base) : it.base + (ds.unit || '')}${it.sub ? ' · ' + it.sub : ''}`
        };
        hit.addEventListener('pointerenter', (e) => tt().show(hit, info, e));
        hit.addEventListener('pointermove', (e) => tt().show(hit, info, e));
        hit.addEventListener('pointerleave', () => tt().hide());
        hit.addEventListener('focus', () => tt().show(hit, info));
        hit.addEventListener('blur', () => tt().hide());
        svgEl.appendChild(hit);
      });
    }

    let capApi = { refreshTable: () => {} };
    if (opts.capId) {
      capApi = renderFigureCaption(opts.capId, {
        fig: opts.fig || 'FIG. 03',
        caption: opts.caption || '',
        cols: [{ label: 'Comparison', num: false }, { label: 'NS³ Result', num: true }, { label: 'Baseline', num: true }, { label: 'Notes', num: false }],
        getRows: () => (datasets[curKey]?.rows || []).map(r => [
          r.label,
          datasets[curKey].fmtVal ? datasets[curKey].fmtVal(r.ns3) : `${r.ns3}${datasets[curKey].unit || ''}`,
          datasets[curKey].fmtVal ? datasets[curKey].fmtVal(r.base) : `${r.base}${datasets[curKey].unit || ''}`,
          r.sub || ''
        ])
      });
    }

    if (opts.btnSelector) {
      document.querySelectorAll(opts.btnSelector).forEach(btn => {
        btn.addEventListener('click', () => {
          curKey = btn.getAttribute('data-bench-regime');
          document.querySelectorAll(opts.btnSelector).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
          revealed = true;
          layout();
          capApi.refreshTable();
        });
      });
    }

    new ResizeObserver(() => requestAnimationFrame(layout)).observe(host);
    layout();
    return { reveal: () => { revealed = true; layout(); } };
  }

  /* 5. Multi-Line Scroll-Drawn Trajectory + Interactive Milestone Cards (§05) */
  function renderLineTrajectory(lineHostId, tlHostId, detailId, datasets, opts = {}) {
    const lineHost = document.getElementById(lineHostId);
    const tlHost = document.getElementById(tlHostId);
    const detailBox = document.getElementById(detailId);
    if (!lineHost) return { onScroll: () => {} };

    let curKey = opts.defaultKey || Object.keys(datasets)[0];
    let activeIdx = 0;
    let scrollProgress = REDUCED_MOTION ? 1 : 0.08;

    const clipId = `revealClip_${lineHostId}`;
    const lineSvg = svg('svg', { style: 'width:100%;height:auto;display:block;overflow:visible;', role: 'group', 'aria-label': opts.ariaLabel || 'Scaling trajectory' });
    const defs = svg('defs');
    const clip = svg('clipPath', { id: clipId });
    const clipRect = svg('rect', { x: 0, y: 0, width: 0, height: 400 });
    clip.appendChild(clipRect);
    defs.appendChild(clip);
    lineSvg.appendChild(defs);
    const gridG = svg('g'), pathG = svg('g', { 'clip-path': `url(#${clipId})` }), marksG = svg('g');
    lineSvg.appendChild(gridG); lineSvg.appendChild(pathG); lineSvg.appendChild(marksG);
    lineHost.innerHTML = ''; lineHost.appendChild(lineSvg);

    let plotW = 540, padL = 56;

    function updateClip() {
      clipRect.setAttribute('x', 0);
      clipRect.setAttribute('width', Math.max(0, padL + plotW * scrollProgress + 16));
    }

    function renderDetail(idx) {
      const ds = datasets[curKey];
      if (!ds || !detailBox) return;
      const ms = ds.milestones || [];
      activeIdx = Math.max(0, Math.min(ms.length - 1, idx));
      const m = ms[activeIdx];
      if (!m) return;
      detailBox.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:6px;">
          <span class="mono-meta" style="color:var(--violet-ink);">${m.tag}</span>
          <span class="mono-meta">${m.stat}</span>
        </div>
        <h4 style="margin:0 0 6px;font-size:15px;">${m.title}</h4>
        <p style="margin:0;font-size:13px;color:var(--ink-2);line-height:1.5;">${m.desc}</p>
      `;
      if (tlHost) {
        tlHost.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === activeIdx)));
      }
    }

    function renderMilestones() {
      const ds = datasets[curKey];
      if (!tlHost || !ds) return;
      const ms = ds.milestones || [];
      tlHost.innerHTML = '';
      const row = el('div', { class: 'seg-group', style: 'flex-wrap:wrap;margin-bottom:var(--s-3);' }, ms.map((m, i) => {
        const b = el('button', { type: 'button', class: 'seg-btn', 'aria-pressed': String(i === activeIdx), text: m.short || m.tag });
        b.addEventListener('click', () => renderDetail(i));
        return b;
      }));
      tlHost.appendChild(row);
      renderDetail(Math.min(activeIdx, ms.length - 1));
    }

    function layout() {
      const ds = datasets[curKey];
      if (!ds) return;
      const w = Math.max(300, Math.round(lineHost.getBoundingClientRect().width || 620));
      const compact = w < 480;
      padL = compact ? 48 : 58;
      const padR = compact ? 18 : 26, padT = 32, padB = 38;
      plotW = w - padL - padR;
      const plotH = compact ? 210 : 250;
      const h = padT + plotH + padB;
      lineSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      clipRect.setAttribute('height', h + 20);
      gridG.innerHTML = ''; pathG.innerHTML = ''; marksG.innerHTML = '';

      const xs = ds.xLabels;
      const yMin = ds.yMin ?? 0, yMax = ds.yMax ?? 100;
      const xS = (i) => padL + (xs.length <= 1 ? plotW / 2 : (i / (xs.length - 1)) * plotW);
      const yS = scaleLinear(yMin, yMax, padT + plotH, padT);

      // Legend
      let lx = padL;
      ds.series.forEach(s => {
        gridG.appendChild(svg('line', { x1: lx, y1: 12, x2: lx + 16, y2: 12, stroke: s.color, 'stroke-width': s.bold ? 3 : 2, 'stroke-dasharray': s.dashed ? '5 4' : null }));
        gridG.appendChild(svg('text', { x: lx + 21, y: 16, class: 'svg-micro', style: s.bold ? 'fill:var(--violet-ink);font-weight:600;' : 'fill:var(--ink-2);', text: s.label }));
        lx += s.label.length * 6.3 + 38;
      });

      // Y Grid
      for (let i = 0; i <= 4; i++) {
        const v = yMin + ((yMax - yMin) / 4) * i;
        const y = yS(v);
        gridG.appendChild(svg('line', { x1: padL, y1: y, x2: w - padR, y2: y, stroke: i === 0 ? 'var(--ink)' : 'var(--rule)', 'stroke-width': i === 0 ? 1.5 : 1 }));
        gridG.appendChild(svg('text', { x: padL - 8, y: y + 4, 'text-anchor': 'end', class: 'svg-micro', text: ds.fmtY ? ds.fmtY(v) : `${Math.round(v)}${ds.yUnit || ''}` }));
      }
      // X labels
      const step = xs.length > 8 && compact ? 2 : 1;
      xs.forEach((lbl, i) => {
        if (i % step !== 0 && i !== xs.length - 1) return;
        gridG.appendChild(svg('text', { x: xS(i), y: padT + plotH + 20, 'text-anchor': 'middle', class: 'svg-micro', text: lbl }));
      });

      // Series paths
      ds.series.forEach(s => {
        const pts = s.values.map((v, i) => v === null || v === undefined ? null : [xS(i), yS(v)]);
        let d = '';
        pts.forEach(p => {
          if (!p) return;
          d += (d === '' ? 'M' : 'L') + `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
        });
        pathG.appendChild(svg('path', {
          d, fill: 'none', stroke: s.color,
          'stroke-width': s.bold ? 3 : 2,
          'stroke-dasharray': s.dashed ? '6 4' : null,
          'stroke-linejoin': 'round', 'stroke-linecap': 'round'
        }));
        pts.forEach((p, i) => {
          if (!p) return;
          marksG.appendChild(svg('circle', {
            cx: p[0], cy: p[1], r: s.bold ? 4.5 : 3.5,
            fill: s.color, stroke: 'var(--paper)', 'stroke-width': 1.5
          }));
        });
      });

      // Interactive hover columns
      const ch = svg('line', { x1: padL, y1: padT, x2: padL, y2: padT + plotH, stroke: 'var(--ink-3)', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0 });
      marksG.appendChild(ch);
      const slotW = plotW / Math.max(1, xs.length - 1);
      xs.forEach((lbl, i) => {
        const cx = xS(i);
        const hit = svg('rect', { x: Math.max(padL, cx - slotW / 2), y: padT, width: slotW, height: plotH, fill: 'transparent', tabindex: 0, role: 'img', style: 'cursor:pointer;' });
        const primary = ds.series[0];
        const summary = ds.series.map(s => `${s.short || s.label}: ${s.values[i] != null ? (ds.fmtY ? ds.fmtY(s.values[i]) : s.values[i] + (ds.yUnit || '')) : '—'}`).join(' · ');
        const info = {
          cat: `${ds.title} · ${lbl}`,
          val: `${primary.short || primary.label}: ${primary.values[i] != null ? (ds.fmtY ? ds.fmtY(primary.values[i]) : primary.values[i] + (ds.yUnit || '')) : '—'}`,
          sub: summary
        };
        hit.addEventListener('pointerenter', (e) => { ch.setAttribute('x1', cx); ch.setAttribute('x2', cx); ch.setAttribute('opacity', '0.7'); tt().show(hit, info, e); });
        hit.addEventListener('pointermove', (e) => tt().show(hit, info, e));
        hit.addEventListener('pointerleave', () => { ch.setAttribute('opacity', '0'); tt().hide(); });
        hit.addEventListener('focus', () => { ch.setAttribute('x1', cx); ch.setAttribute('x2', cx); ch.setAttribute('opacity', '0.7'); tt().show(hit, info); });
        hit.addEventListener('blur', () => { ch.setAttribute('opacity', '0'); tt().hide(); });
        marksG.appendChild(hit);
      });

      updateClip();
    }

    let capApi = { refreshTable: () => {} };
    if (opts.capId) {
      capApi = renderFigureCaption(opts.capId, {
        fig: opts.fig || 'FIG. 05',
        caption: opts.caption || '',
        cols: [{ label: 'Step / Point', num: false }, { label: 'Series 1', num: true }, { label: 'Series 2', num: true }, { label: 'Series 3', num: true }],
        getRows: () => {
          const ds = datasets[curKey];
          return ds.xLabels.map((xl, i) => [
            xl,
            ds.series[0] && ds.series[0].values[i] != null ? (ds.fmtY ? ds.fmtY(ds.series[0].values[i]) : `${ds.series[0].values[i]}${ds.yUnit || ''}`) : '—',
            ds.series[1] && ds.series[1].values[i] != null ? (ds.fmtY ? ds.fmtY(ds.series[1].values[i]) : `${ds.series[1].values[i]}${ds.yUnit || ''}`) : '—',
            ds.series[2] && ds.series[2].values[i] != null ? (ds.fmtY ? ds.fmtY(ds.series[2].values[i]) : `${ds.series[2].values[i]}${ds.yUnit || ''}`) : '—'
          ]);
        }
      });
    }

    if (opts.btnSelector) {
      document.querySelectorAll(opts.btnSelector).forEach(btn => {
        btn.addEventListener('click', () => {
          curKey = btn.getAttribute('data-traj-mode');
          document.querySelectorAll(opts.btnSelector).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
          scrollProgress = 1;
          activeIdx = 0;
          layout();
          renderMilestones();
          capApi.refreshTable();
        });
      });
    }

    new ResizeObserver(() => requestAnimationFrame(layout)).observe(lineHost);
    layout();
    renderMilestones();

    return {
      onScroll: (secEl) => {
        if (REDUCED_MOTION) { scrollProgress = 1; updateClip(); return; }
        const r = secEl.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const p = Math.max(0.15, Math.min(1, (vh * 0.85 - r.top) / (vh * 0.55)));
        if (p > scrollProgress) { scrollProgress = p; updateClip(); }
      }
    };
  }

  /* 6. Multi-Series Grouped Column Chart (Zero-Overlap 2-Line X-Labels) (§06) */
  function renderGroupedColumns(hostId, cfg) {
    const host = document.getElementById(hostId);
    if (!host) return { redraw: () => {} };
    const svgEl = svg('svg', { style: 'width:100%;height:auto;display:block;overflow:visible;', role: 'group', 'aria-label': cfg.ariaLabel || 'Grouped comparison chart' });
    host.innerHTML = '';
    host.appendChild(svgEl);

    function draw(dataCfg) {
      const d = dataCfg || cfg;
      const w = Math.max(300, Math.round(host.getBoundingClientRect().width || 620));
      const compact = w < 480;
      const padL = compact ? 44 : 52, padR = 14, padT = 34, padB = 46;
      const plotW = w - padL - padR, plotH = compact ? 210 : 250;
      const h = padT + plotH + padB;
      svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svgEl.innerHTML = '';

      const yMax = d.yMax ?? 100;
      const yS = scaleLinear(0, yMax, padT + plotH, padT);

      // Legend
      let lx = padL;
      d.series.forEach(s => {
        svgEl.appendChild(svg('rect', { x: lx, y: 7, width: 10, height: 10, rx: 1.5, fill: s.color }));
        svgEl.appendChild(svg('text', { x: lx + 15, y: 16, class: 'svg-micro', text: s.label }));
        lx += s.label.length * 6.4 + 30;
      });

      // Grid
      for (let i = 0; i <= 4; i++) {
        const v = (yMax / 4) * i, y = yS(v);
        svgEl.appendChild(svg('line', { x1: padL, y1: y, x2: w - padR, y2: y, stroke: i === 0 ? 'var(--ink)' : 'var(--rule)', 'stroke-width': i === 0 ? 1.5 : 1 }));
        svgEl.appendChild(svg('text', { x: padL - 8, y: y + 4, 'text-anchor': 'end', class: 'svg-micro', text: d.fmtY ? d.fmtY(v) : `${Math.round(v)}${d.unit || ''}` }));
      }

      const items = d.items;
      const slotW = plotW / Math.max(1, items.length);
      const nSer = d.series.length;
      const barGap = 3;
      const groupW = Math.min(slotW * 0.78, nSer * 28 + (nSer - 1) * barGap);
      const barW = Math.max(7, (groupW - (nSer - 1) * barGap) / nSer);

      const ch = svg('line', { x1: padL, y1: padT, x2: padL, y2: padT + plotH, stroke: 'var(--ink-3)', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0 });
      svgEl.appendChild(ch);

      items.forEach((it, idx) => {
        const cx = padL + slotW * idx + slotW / 2;
        const startX = cx - groupW / 2;
        d.series.forEach((s, si) => {
          const val = Math.max(0, it[s.key] ?? 0);
          const bx = startX + si * (barW + barGap);
          const by = yS(val);
          const bh = Math.max(0, yS(0) - by);
          svgEl.appendChild(svg('rect', { x: bx, y: by, width: barW, height: bh, rx: 1.5, fill: s.color, opacity: it.highlight ? 1 : 0.88 }));
        });

        // Two-line safe X label so adjacent labels NEVER collide
        const lines = Array.isArray(it.xLines) ? it.xLines : [it.label];
        lines.forEach((ln, li) => {
          svgEl.appendChild(svg('text', {
            x: cx, y: padT + plotH + 16 + li * 13, 'text-anchor': 'middle', class: 'svg-micro',
            style: `${it.highlight ? 'fill:var(--violet-ink);font-weight:600;' : ''}font-size:${compact ? 9.5 : 10.5}px;`,
            text: ln
          }));
        });

        const hit = svg('rect', { x: padL + slotW * idx, y: padT, width: slotW, height: plotH, fill: 'transparent', tabindex: 0, role: 'img', style: 'cursor:pointer;' });
        const info = {
          cat: `${d.title || ''} · ${it.fullLabel || it.label}`,
          val: `${d.series[0].label}: ${d.fmtVal ? d.fmtVal(it[d.series[0].key]) : it[d.series[0].key] + (d.unit || '')}`,
          sub: d.series.map(s => `${s.label} ${d.fmtVal ? d.fmtVal(it[s.key]) : it[s.key] + (d.unit || '')}`).join(' · ') + (it.sub ? ' · ' + it.sub : '')
        };
        hit.addEventListener('pointerenter', (e) => { ch.setAttribute('x1', cx); ch.setAttribute('x2', cx); ch.setAttribute('opacity', '0.65'); tt().show(hit, info, e); });
        hit.addEventListener('pointermove', (e) => tt().show(hit, info, e));
        hit.addEventListener('pointerleave', () => { ch.setAttribute('opacity', '0'); tt().hide(); });
        hit.addEventListener('focus', () => { ch.setAttribute('x1', cx); ch.setAttribute('x2', cx); ch.setAttribute('opacity', '0.65'); tt().show(hit, info); });
        hit.addEventListener('blur', () => { ch.setAttribute('opacity', '0'); tt().hide(); });
        svgEl.appendChild(hit);
      });
    }

    let currentCfg = cfg;
    new ResizeObserver(() => requestAnimationFrame(() => draw(currentCfg))).observe(host);
    draw(currentCfg);
    return { redraw: (nextCfg) => { currentCfg = nextCfg || currentCfg; draw(currentCfg); } };
  }

  /* 7. Sortable Cross-Suite Heatmap with Threshold Slider (§07) */
  function renderSortableHeatmap(hostId, suites, opts = {}) {
    const host = document.getElementById(hostId);
    if (!host) return;
    let curSuite = opts.defaultSuite || Object.keys(suites)[0];
    let sortCol = null, sortDir = 'desc';
    let threshold = opts.defaultThreshold ?? 0;

    const threshInput = opts.threshInputId ? document.getElementById(opts.threshInputId) : null;
    const threshOut = opts.threshOutId ? document.getElementById(opts.threshOutId) : null;

    function cellStyle(v, invert) {
      if (v === null || v === undefined) return 'background:var(--paper-2);color:var(--ink-3);';
      const norm = Math.max(0, Math.min(1, invert ? 1 - v / 100 : v / 100));
      if (norm >= 0.85) return 'background:var(--violet);color:var(--on-violet);font-weight:600;';
      if (norm >= 0.60) return 'background:color-mix(in srgb, var(--violet) 42%, var(--paper));color:var(--ink);font-weight:500;';
      if (norm >= 0.30) return 'background:color-mix(in srgb, var(--violet) 16%, var(--paper));color:var(--ink);';
      return 'background:color-mix(in srgb, var(--vermilion) 14%, var(--paper));color:var(--vermilion-ink);';
    }

    function draw() {
      const suite = suites[curSuite];
      if (!suite) return;
      const rows = [...suite.rows];
      if (sortCol !== null) {
        rows.sort((a, b) => {
          const av = a.vals[sortCol] ?? -999, bv = b.vals[sortCol] ?? -999;
          return sortDir === 'desc' ? bv - av : av - bv;
        });
      }

      const thead = el('thead', {}, el('tr', {}, [
        el('th', { scope: 'col', class: 'hm-sector-col', text: suite.rowHeader || 'Scenario' })
      ].concat(suite.cols.map((c, ci) => {
        const isS = sortCol === ci;
        const btn = el('button', { type: 'button', class: 'sort-btn', html: `${c.label} <span aria-hidden="true">${isS ? (sortDir === 'desc' ? '↓' : '↑') : '↕'}</span>` });
        btn.addEventListener('click', () => {
          if (sortCol === ci) sortDir = sortDir === 'desc' ? 'asc' : 'desc';
          else { sortCol = ci; sortDir = 'desc'; }
          draw();
        });
        return el('th', { scope: 'col', 'aria-sort': isS ? (sortDir === 'desc' ? 'descending' : 'ascending') : 'none' }, btn);
      }))));

      const tbody = el('tbody', {}, rows.map(r => el('tr', {}, [
        el('th', { scope: 'row', class: 'hm-row-label', text: r.label })
      ].concat(r.vals.map((v, ci) => {
        const col = suite.cols[ci];
        const pass = v !== null && v !== undefined && (col.invert ? (100 - v) >= threshold : v >= threshold);
        const btn = el('button', {
          type: 'button', class: 'hm-cell-btn',
          style: `${cellStyle(v, col.invert)}${threshold > 0 && !pass ? 'opacity:0.22;' : ''}`,
          text: v === null || v === undefined ? '—' : (col.fmt ? col.fmt(v) : v.toFixed(1))
        });
        const info = { cat: `${r.label} · ${col.label}`, val: v === null ? 'N/A' : (col.fmt ? col.fmt(v) : `${v.toFixed(1)}%`), sub: r.sub || '' };
        btn.addEventListener('pointerenter', (e) => tt().show(btn, info, e));
        btn.addEventListener('pointermove', (e) => tt().show(btn, info, e));
        btn.addEventListener('pointerleave', () => tt().hide());
        btn.addEventListener('focus', () => tt().show(btn, info));
        btn.addEventListener('blur', () => tt().hide());
        return el('td', {}, btn);
      })))));

      const wrap = el('div', { class: 'heatmap-scroll', tabindex: 0, role: 'region', 'aria-label': suite.title || 'Heatmap' },
        el('table', { class: 'heatmap-table' }, [thead, tbody]));
      host.innerHTML = '';
      host.appendChild(wrap);
    }

    let capApi = { refreshTable: () => {} };
    if (opts.capId) {
      capApi = renderFigureCaption(opts.capId, {
        fig: opts.fig || 'FIG. 07',
        caption: opts.caption || '',
        cols: [{ label: 'Scenario', num: false }, { label: 'Metric 1', num: true }, { label: 'Metric 2', num: true }, { label: 'Notes', num: false }],
        getRows: () => (suites[curSuite]?.rows || []).map(r => [r.label, String(r.vals[0] ?? '—'), String(r.vals[1] ?? '—'), r.sub || ''])
      });
    }

    if (opts.btnSelector) {
      document.querySelectorAll(opts.btnSelector).forEach(btn => {
        btn.addEventListener('click', () => {
          curSuite = btn.getAttribute('data-hm-suite');
          sortCol = null;
          document.querySelectorAll(opts.btnSelector).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
          draw();
          capApi.refreshTable();
        });
      });
    }
    if (threshInput) {
      threshInput.addEventListener('input', () => {
        threshold = parseFloat(threshInput.value) || 0;
        if (threshOut) threshOut.textContent = `${threshold}%`;
        draw();
      });
    }

    draw();
  }

  /* 8. Synced 10x10 Waffle Lattice + 2-Digit Rotated Numeral (§08) */
  function initWaffleLattice(svgId, numId, subId) {
    const svgEl = document.getElementById(svgId);
    const numEl = document.getElementById(numId);
    const subEl = document.getElementById(subId);
    if (!svgEl) return { update: () => {} };

    const cells = [];
    svgEl.setAttribute('viewBox', '0 0 260 260');
    svgEl.innerHTML = '';
    const gap = 4, cell = 22;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        const rect = svg('rect', {
          x: c * (cell + gap) + 2, y: (9 - r) * (cell + gap) + 2,
          width: cell, height: cell, rx: 2,
          fill: 'var(--neutral-data)', opacity: 0.25,
          style: 'transition:fill 260ms var(--ease-std), opacity 260ms var(--ease-std);'
        });
        svgEl.appendChild(rect);
        cells.push(rect);
      }
    }

    function update(pct, subtitle, fillVar) {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      cells.forEach((rect, i) => {
        const on = i < clamped;
        rect.setAttribute('fill', on ? (fillVar || 'var(--violet)') : 'var(--neutral-data)');
        rect.setAttribute('opacity', on ? '0.92' : '0.22');
      });
      if (numEl) numEl.textContent = `${clamped}%`;
      if (subEl && subtitle) subEl.textContent = subtitle;
    }

    return { update };
  }

  /* 9. Multi-Shape Pareto & Correlation Scatter Plot (§09) */
  function renderScatterChart(hostId, views, opts = {}) {
    const host = document.getElementById(hostId);
    if (!host) return;
    let curKey = opts.defaultKey || Object.keys(views)[0];
    const svgEl = svg('svg', { style: 'width:100%;height:auto;display:block;overflow:visible;', role: 'group', 'aria-label': opts.ariaLabel || 'Scatter frontier plot' });
    host.innerHTML = '';
    host.appendChild(svgEl);

    function shapeEl(shape, cx, cy, r, fill) {
      if (shape === 'diamond') return svg('polygon', { points: `${cx},${cy - r * 1.25} ${cx + r * 1.25},${cy} ${cx},${cy + r * 1.25} ${cx - r * 1.25},${cy}`, fill, stroke: 'var(--paper)', 'stroke-width': 1.5 });
      if (shape === 'square') return svg('rect', { x: cx - r, y: cy - r, width: r * 2, height: r * 2, rx: 1.5, fill, stroke: 'var(--paper)', 'stroke-width': 1.5 });
      if (shape === 'triangle') return svg('polygon', { points: `${cx},${cy - r * 1.25} ${cx + r * 1.2},${cy + r} ${cx - r * 1.2},${cy + r}`, fill, stroke: 'var(--paper)', 'stroke-width': 1.5 });
      return svg('circle', { cx, cy, r, fill, stroke: 'var(--paper)', 'stroke-width': 1.5 });
    }

    function layout() {
      const v = views[curKey];
      if (!v) return;
      const w = Math.max(300, Math.round(host.getBoundingClientRect().width || 620));
      const compact = w < 480;
      const padL = compact ? 64 : 78, padR = 26, padT = 32, padB = 46;
      const plotW = w - padL - padR, plotH = compact ? 230 : 280;
      const h = padT + plotH + padB;
      svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svgEl.innerHTML = '';

      const xS = scaleLinear(v.xMin, v.xMax, padL, w - padR);
      const yS = scaleLinear(v.yMin, v.yMax, padT + plotH, padT);

      // Grid
      for (let i = 0; i <= 4; i++) {
        const xv = v.xMin + ((v.xMax - v.xMin) / 4) * i, xp = xS(xv);
        svgEl.appendChild(svg('line', { x1: xp, y1: padT, x2: xp, y2: padT + plotH, stroke: 'var(--rule)', 'stroke-dasharray': '2 3' }));
        svgEl.appendChild(svg('text', { x: xp, y: padT + plotH + 18, 'text-anchor': 'middle', class: 'svg-micro', text: v.fmtX ? v.fmtX(xv) : xv.toFixed(1) }));
        const yv = v.yMin + ((v.yMax - v.yMin) / 4) * i, yp = yS(yv);
        svgEl.appendChild(svg('line', { x1: padL, y1: yp, x2: w - padR, y2: yp, stroke: i === 0 ? 'var(--ink)' : 'var(--rule)', 'stroke-width': i === 0 ? 1.5 : 1 }));
        svgEl.appendChild(svg('text', { x: padL - 8, y: yp + 4, 'text-anchor': 'end', class: 'svg-micro', text: v.fmtY ? v.fmtY(yv) : yv.toFixed(1) }));
      }
      // Axis titles
      svgEl.appendChild(svg('text', { x: padL + plotW / 2, y: h - 6, 'text-anchor': 'middle', class: 'svg-micro', style: 'fill:var(--ink-2);font-weight:500;', text: v.xLabel }));
      svgEl.appendChild(svg('text', { x: 14, y: padT + plotH / 2, 'text-anchor': 'middle', class: 'svg-micro', style: 'fill:var(--ink-2);font-weight:500;', transform: `rotate(-90 14 ${padT + plotH / 2})`, text: v.yLabel }));

      // Optional threshold / reference line
      if (v.refY !== undefined) {
        const ry = yS(v.refY);
        svgEl.appendChild(svg('line', { x1: padL, y1: ry, x2: w - padR, y2: ry, stroke: 'var(--vermilion)', 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }));
        if (v.refYLabel) svgEl.appendChild(svg('text', { x: w - padR - 4, y: ry - 5, 'text-anchor': 'end', class: 'svg-micro', style: 'fill:var(--vermilion-ink);', text: v.refYLabel }));
      }

      // Track placed labels to avoid collisions
      const placed = [];
      v.points.forEach(pt => {
        const cx = xS(pt.x), cy = yS(pt.y);
        const node = shapeEl(pt.shape || 'circle', cx, cy, pt.highlight ? 7.5 : 5.5, pt.color || (pt.highlight ? 'var(--violet)' : 'var(--ink-2)'));
        node.setAttribute('tabindex', '0');
        node.setAttribute('role', 'img');
        node.style.cursor = 'pointer';
        const info = { cat: pt.cat || v.title, val: pt.val || `${pt.label}`, sub: pt.sub || '' };
        node.addEventListener('pointerenter', (e) => tt().show(node, info, e));
        node.addEventListener('pointermove', (e) => tt().show(node, info, e));
        node.addEventListener('pointerleave', () => tt().hide());
        node.addEventListener('focus', () => tt().show(node, info));
        node.addEventListener('blur', () => tt().hide());
        svgEl.appendChild(node);

        if (pt.tag) {
          const estW = pt.tag.length * 6.0 + 6;
          const candidates = [
            { dx: 10, dy: -6, anchor: 'start' },
            { dx: 10, dy: 14, anchor: 'start' },
            { dx: -10, dy: -6, anchor: 'end' },
            { dx: -10, dy: 14, anchor: 'end' },
            { dx: 0, dy: -14, anchor: 'middle' },
            { dx: 0, dy: 20, anchor: 'middle' }
          ];
          const chosen = pt.pos ? [pt.pos, ...candidates] : candidates;
          let best = null;
          for (const c of chosen) {
            const tx = cx + c.dx, ty = cy + c.dy;
            const left = c.anchor === 'start' ? tx : c.anchor === 'end' ? tx - estW : tx - estW / 2;
            const right = left + estW, top = ty - 11, bot = ty + 2;
            if (left < padL || right > w - 4 || top < padT - 12 || bot > padT + plotH + 4) continue;
            const hit = placed.some(b => !(right < b.left - 3 || left > b.right + 3 || bot < b.top - 2 || top > b.bot + 2));
            if (!hit) { best = { tx, ty, anchor: c.anchor, box: { left, right, top, bot } }; break; }
          }
          if (best) {
            placed.push(best.box);
            svgEl.appendChild(svg('text', {
              x: best.tx, y: best.ty, 'text-anchor': best.anchor, class: 'svg-micro',
              style: pt.highlight ? 'fill:var(--violet-ink);font-weight:600;' : 'fill:var(--ink-2);',
              text: pt.tag
            }));
          }
        }
      });
    }

    let capApi = { refreshTable: () => {} };
    if (opts.capId) {
      capApi = renderFigureCaption(opts.capId, {
        fig: opts.fig || 'FIG. 09',
        caption: opts.caption || '',
        cols: [{ label: 'Point / Model', num: false }, { label: 'X', num: true }, { label: 'Y', num: true }, { label: 'Detail', num: false }],
        getRows: () => (views[curKey]?.points || []).map(p => [p.label, views[curKey].fmtX ? views[curKey].fmtX(p.x) : String(p.x), views[curKey].fmtY ? views[curKey].fmtY(p.y) : String(p.y), p.sub || ''])
      });
    }

    if (opts.btnSelector) {
      document.querySelectorAll(opts.btnSelector).forEach(btn => {
        btn.addEventListener('click', () => {
          curKey = btn.getAttribute('data-scat-mode');
          document.querySelectorAll(opts.btnSelector).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
          layout();
          capApi.refreshTable();
        });
      });
    }

    new ResizeObserver(() => requestAnimationFrame(layout)).observe(host);
    layout();
  }

  /* 10. Detached Ed25519 Receipts Table (§10) */
  function renderReceiptsTable(hostId, receipts) {
    const host = document.getElementById(hostId);
    if (!host) return;
    const tbl = el('table', { class: 'data-table' }, [
      el('thead', {}, el('tr', {}, [
        el('th', { scope: 'col', text: 'Receipt ID' }),
        el('th', { scope: 'col', text: 'Hardware / Scope' }),
        el('th', { scope: 'col', text: 'Key Result' }),
        el('th', { scope: 'col', text: 'Payload SHA-256 (Click to Copy)' })
      ])),
      el('tbody', {}, receipts.map(r => {
        const chip = el('button', { type: 'button', class: 'hash-chip', text: `${r.sha256.slice(0, 14)}… ⧉` });
        chip.addEventListener('click', () => copyDigest(r.sha256));
        return el('tr', {}, [
          el('td', { style: 'font-weight:500;white-space:nowrap;', text: r.id }),
          el('td', { class: 'mono-meta', text: r.hw }),
          el('td', { text: r.summary }),
          el('td', { style: 'white-space:nowrap;' }, [
            el('span', { class: 'exact-tag', style: 'margin-right:6px;', text: r.scheme || 'Ed25519' }),
            chip
          ])
        ]);
      }))
    ]);
    host.innerHTML = '';
    host.appendChild(el('div', { class: 'receipt-table-wrap' }, tbl));
  }

  /* 11. Searchable, Sortable, Filterable Master Ledger + CSV Export (§10) */
  function renderMasterLedger(opts) {
    const host = document.getElementById(opts.hostId);
    const filterHost = document.getElementById(opts.filterId);
    const searchInput = document.getElementById(opts.searchId);
    const countEl = document.getElementById(opts.countId);
    const csvBtn = document.getElementById(opts.csvBtnId);
    if (!host) return;

    const rows = opts.rows;
    let catFilter = 'all', searchQuery = '', sortCol = opts.defaultSort || 'scorePct', sortDir = 'desc', debounce = null;

    if (filterHost && opts.filters) {
      filterHost.innerHTML = '';
      opts.filters.forEach(f => {
        const b = el('button', { type: 'button', class: 'seg-btn', 'aria-pressed': String(f.id === 'all'), 'data-mregion': f.id, text: f.label });
        b.addEventListener('click', () => {
          catFilter = f.id;
          filterHost.querySelectorAll('.seg-btn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          draw();
        });
        filterHost.appendChild(b);
      });
    }

    const cols = opts.cols || [
      { key: 'title', label: 'Benchmark / Scenario', num: false },
      { key: 'group', label: 'Suite', num: false },
      { key: 'hw', label: 'Hardware', num: false },
      { key: 'metricA', label: 'Measured', num: true },
      { key: 'metricB', label: 'Comparison', num: true },
      { key: 'scorePct', label: 'Score (%)', num: true },
      { key: 'proof', label: 'Cryptographic Proof', num: false, nosort: true }
    ];

    function filtered() {
      const q = searchQuery.trim().toLowerCase();
      return rows
        .filter(r => catFilter === 'all' || r.groupKey === catFilter)
        .filter(r => !q || `${r.title} ${r.group} ${r.hw} ${r.metricA} ${r.metricB} ${r.detail || ''} ${r.proof || ''}`.toLowerCase().includes(q))
        .sort((a, b) => {
          const av = a[sortCol], bv = b[sortCol];
          const cmp = typeof av === 'string' ? av.localeCompare(bv) : (av || 0) - (bv || 0);
          return sortDir === 'asc' ? cmp : -cmp;
        });
    }

    function draw() {
      const list = filtered();
      if (countEl) countEl.textContent = `Showing ${list.length} of ${rows.length} verified records`;
      if (list.length === 0) {
        const empty = el('div', { class: 'empty-state' }, [
          el('span', { text: `No records match "${searchQuery.trim() || catFilter}".` }),
          el('button', { type: 'button', class: 'fig-table-btn', text: 'Clear filters' })
        ]);
        empty.querySelector('button').addEventListener('click', () => {
          searchQuery = ''; if (searchInput) searchInput.value = ''; catFilter = 'all';
          if (filterHost) filterHost.querySelectorAll('.seg-btn').forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute('data-mregion') === 'all')));
          draw();
        });
        host.innerHTML = ''; host.appendChild(empty); return;
      }

      const thead = el('thead', {}, el('tr', {}, cols.map(c => {
        if (c.nosort) return el('th', { scope: 'col', text: c.label });
        const sorted = sortCol === c.key;
        const btn = el('button', { type: 'button', class: 'sort-btn', html: `${c.label} <span aria-hidden="true">${sorted ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}</span>` });
        btn.addEventListener('click', () => {
          if (sortCol === c.key) sortDir = sortDir === 'desc' ? 'asc' : 'desc';
          else { sortCol = c.key; sortDir = c.num ? 'desc' : 'asc'; }
          draw();
        });
        return el('th', { class: c.num ? 'is-num' : '', scope: 'col', 'aria-sort': sorted ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none' }, btn);
      })));

      const tbody = el('tbody', {}, list.map(r => {
        const chip = r.proof ? el('button', { type: 'button', class: 'hash-chip', text: `${r.proofPrefix || 'Ed25519'}: ${r.proof.slice(0, 12)}… ⧉` }) : null;
        if (chip) chip.addEventListener('click', () => copyDigest(r.proof));
        return el('tr', { class: r.highlight ? 'is-hi' : '' }, [
          el('td', {}, [
            el('div', { style: 'font-weight:500;', text: r.title }),
            r.detail ? el('div', { class: 'mono-meta', text: r.detail }) : null
          ]),
          el('td', { style: 'white-space:nowrap;' }, el('span', { class: 'inv-badge', text: r.group })),
          el('td', { class: 'mono-meta', style: 'white-space:nowrap;color:var(--ink-2);', text: r.hw }),
          el('td', { class: 'is-num', style: 'color:var(--violet-ink);font-weight:500;', text: r.metricA }),
          el('td', { class: 'is-num', text: r.metricB }),
          el('td', { class: 'is-num' }, el('span', { class: 'inline-bar-cell' }, [
            el('span', { class: 'inline-bar-track', 'aria-hidden': 'true' },
              el('span', { class: 'inline-bar-fill', style: `width:${Math.max(0, Math.min(100, r.scorePct))}%` })
            ),
            el('span', { text: `${r.scorePct.toFixed(1)} %` })
          ])),
          el('td', { style: 'white-space:nowrap;' }, chip ? [
            el('span', { class: 'exact-tag', style: 'margin-right:6px;', text: r.tag || 'VERIFIED' }),
            chip
          ] : el('span', { class: 'status-pill status-pill--open', text: r.tag || 'OPEN' }))
        ]);
      }));

      const scrollRegion = el('div', { class: 'market-table-scroll', tabindex: 0, role: 'region', 'aria-label': opts.ariaLabel || 'Verified Evidence Ledger' },
        el('table', { class: 'data-table' }, [thead, tbody]));
      host.innerHTML = '';
      host.appendChild(scrollRegion);
    }

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        clearTimeout(debounce);
        debounce = window.setTimeout(() => { searchQuery = searchInput.value; draw(); }, 100);
      });
    }
    if (csvBtn) {
      csvBtn.addEventListener('click', () => {
        const list = filtered();
        const hdr = ['Scenario', 'Suite', 'Hardware', 'Measured', 'Comparison', 'ScorePct', 'Detail', 'ProofType', 'Digest'];
        const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = [hdr.join(',')].concat(list.map(r => [esc(r.title), esc(r.group), esc(r.hw), esc(r.metricA), esc(r.metricB), r.scorePct.toFixed(1), esc(r.detail), esc(r.proofPrefix), esc(r.proof)].join(',')));
        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = opts.csvName || 'ns3-verified-ledger.csv';
        document.body.appendChild(a); a.click(); a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`Exported ${list.length} verified records to CSV`);
      });
    }

    draw();
  }

  return {
    renderUnitMatrix, renderStackBar, renderDirectoryTable,
    renderDumbbellChart, renderLineTrajectory, renderGroupedColumns,
    renderSortableHeatmap, initWaffleLattice, renderScatterChart,
    renderReceiptsTable, renderMasterLedger
  };
})();
