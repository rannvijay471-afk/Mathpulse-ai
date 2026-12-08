/* All Questions */

import { api } from '../api.js';
import { state } from '../store.js';
import {
  esc, icon, fmt, questionCard, chapterColor, skeletonList, emptyState, debounce,
} from '../ui.js';

const PAGE_SIZE = 12;

export async function render(app, ctx) {
  const params = ctx.params || {};
  const filters = {
    chapters: params.chapters ? params.chapters.split(',').filter(Boolean) : params.chapter ? [params.chapter] : [],
    marks: [],
    difficulty: [],
    format: [],
    year: [],
    source: params.source || '',
    search: params.search || '',
    concept: params.concept || '',
    bookmarked: params.bookmarked === '1',
    incomplete: params.incomplete === '1',
    sort: params.sort || 'prediction',
    page: 1,
  };

  const meta = state.meta || {};
  const chapters = state.chapters || [];

  app.innerHTML = `<div class="view">
    <div class="page-head">
      <div>
        <div class="eyebrow">Question bank</div>
        <h1 class="page-title">Every question, <span class="gradient-text">ranked.</span></h1>
        <p class="page-sub">Filter across ${fmt(meta.totalQuestions || 352)} verified questions from official CBSE board papers and sample papers. Every card carries its four scores and its sources.</p>
      </div>
      <div class="page-actions">
        <a class="btn btn-sm" href="#/revision">${icon('refresh')} Smart revision</a>
        <a class="btn btn-sm btn-primary" href="#/exam">${icon('clock')} Start exam</a>
      </div>
    </div>

    <div class="workspace">
      <aside class="filters" id="filters" aria-label="Question filters">
        <div class="filter-head">
          <span class="filter-title">Filters</span>
          <button class="filter-clear" data-clear-all>Clear all</button>
        </div>

        <div class="filter-group">
          <div class="filter-label">Chapter <span>${chapters.length}</span></div>
          <div class="check-list">
            ${chapters.map(c => {
              const counts = meta.byChapter?.[c.id] || {};
              const n = counts[state.stream.toLowerCase()] ?? counts.count ?? 0;
              return `<label class="check"><input type="checkbox" data-filter="chapters" value="${esc(c.id)}" ${filters.chapters.includes(c.id) ? 'checked' : ''}><span class="dot" style="--c:${c.color}"></span><span>${esc(c.shortName)}</span><span class="count">${n}</span></label>`;
            }).join('')}
          </div>
        </div>

        <div class="filter-group">
          <div class="filter-label">Marks</div>
          <div class="pill-group" data-pills="marks">
            ${[1, 2, 3, 4, 5].map(m => `<button class="pill-choice" data-value="${m}">${m} mark${m > 1 ? 's' : ''}</button>`).join('')}
          </div>
        </div>

        <div class="filter-group">
          <div class="filter-label">Difficulty</div>
          <div class="pill-group" data-pills="difficulty">
            ${['Easy', 'Medium', 'Hard'].map(d => `<button class="pill-choice" data-value="${d}">${d}</button>`).join('')}
          </div>
        </div>

        <div class="filter-group">
          <div class="filter-label">Format</div>
          <div class="pill-group" data-pills="format">
            ${['MCQ', 'Assertion-Reason', 'Very Short Answer', 'Short Answer', 'Long Answer', 'Case Study'].map(f => `<button class="pill-choice" data-value="${f}">${f}</button>`).join('')}
          </div>
        </div>

        <div class="filter-group">
          <div class="filter-label">Year</div>
          <div class="pill-group" data-pills="year">
            ${(meta.years || [2023, 2024, 2025, 2026]).map(y => `<button class="pill-choice" data-value="${y}">${y}</button>`).join('')}
          </div>
        </div>

        <div class="filter-group">
          <div class="filter-label">Source</div>
          <div class="pill-group" data-pills="source">
            <button class="pill-choice ${!filters.source ? 'active' : ''}" data-value="">All sources</button>
            <button class="pill-choice ${filters.source === 'board' ? 'active' : ''}" data-value="board">Board PYQ</button>
            <button class="pill-choice ${filters.source === 'sample' ? 'active' : ''}" data-value="sample">Official SQP</button>
          </div>
        </div>
      </aside>

      <div class="workspace-main">
        <div class="toolbar">
          <div class="toolbar-left">
            <button class="btn btn-sm filter-toggle" id="filter-toggle" style="display:none">${icon('filter')} Filters</button>
            <span class="result-count" id="result-count">Loading…</span>
          </div>
          <div class="toolbar-right">
            <div class="search-mini">
              ${icon('search')}
              <input id="filter-search" type="search" placeholder="Search this set…" value="${esc(filters.search)}" aria-label="Search questions">
            </div>
            <select class="select" id="sort-select" aria-label="Sort questions">
              <option value="prediction">Most likely</option>
              <option value="importance">Most important</option>
              <option value="pyq">PYQ recurrence</option>
              <option value="web">Web repetition</option>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="marks">Highest marks</option>
              <option value="number">Paper order</option>
            </select>
          </div>
        </div>

        <div class="active-filters" id="active-filters"></div>
        <div id="q-results">${skeletonList(5)}</div>
        <div class="pagination" id="pagination"></div>
      </div>
    </div>
  </div>`;

  const results = app.querySelector('#q-results');
  const pagination = app.querySelector('#pagination');
  const activeWrap = app.querySelector('#active-filters');
  const resultCount = app.querySelector('#result-count');
  const sortSelect = app.querySelector('#sort-select');
  const searchInput = app.querySelector('#filter-search');
  const filtersPanel = app.querySelector('#filters');
  const filterToggle = app.querySelector('#filter-toggle');

  sortSelect.value = filters.sort;
  let total = 0;
  let pages = 1;
  let controller = null;

  if (window.matchMedia('(max-width: 1020px)').matches) filterToggle.style.display = 'inline-flex';

  function paramsFor(page) {
    return {
      stream: state.stream,
      chapters: filters.chapters,
      marks: filters.marks,
      difficulty: filters.difficulty,
      format: filters.format,
      year: filters.year,
      source: filters.source,
      search: filters.search,
      concept: filters.concept,
      bookmarked: filters.bookmarked ? '1' : '',
      incomplete: filters.incomplete ? '1' : '',
      sort: filters.sort,
      page,
      limit: PAGE_SIZE,
    };
  }

  function updateURL() {
    const qs = new URLSearchParams();
    if (filters.chapters.length === 1) qs.set('chapter', filters.chapters[0]);
    if (filters.chapters.length > 1) qs.set('chapters', filters.chapters.join(','));
    if (filters.search) qs.set('search', filters.search);
    if (filters.concept) qs.set('concept', filters.concept);
    if (filters.source) qs.set('source', filters.source);
    if (filters.bookmarked) qs.set('bookmarked', '1');
    if (filters.incomplete) qs.set('incomplete', '1');
    if (filters.sort !== 'prediction') qs.set('sort', filters.sort);
    const q = qs.toString();
    history.replaceState(null, '', '#/questions' + (q ? '?' + q : ''));
  }

  function syncPills() {
    app.querySelectorAll('[data-pills]').forEach(group => {
      const key = group.dataset.pills;
      group.querySelectorAll('[data-value]').forEach(btn => {
        const value = btn.dataset.value;
        if (key === 'source') btn.classList.toggle('active', filters.source === value);
        else btn.classList.toggle('active', filters[key].map(String).includes(value));
      });
    });
    app.querySelectorAll('[data-filter="chapters"]').forEach(cb => {
      cb.checked = filters.chapters.includes(cb.value);
    });
  }

  // Rebuild active filter chips with listeners attached to real DOM nodes.
  function bindChips() {
    const defs = [];
    filters.chapters.forEach(id => {
      const c = chapters.find(x => x.id === id);
      defs.push(['Chapter: ' + (c?.shortName || id), () => { filters.chapters = filters.chapters.filter(x => x !== id); syncPills(); refresh(); }]);
    });
    filters.marks.forEach(m => defs.push([m + ' mark' + (m > 1 ? 's' : ''), () => { filters.marks = filters.marks.filter(x => x !== m); syncPills(); refresh(); }]));
    filters.difficulty.forEach(d => defs.push([d, () => { filters.difficulty = filters.difficulty.filter(x => x !== d); syncPills(); refresh(); }]));
    filters.format.forEach(f => defs.push([f, () => { filters.format = filters.format.filter(x => x !== f); syncPills(); refresh(); }]));
    filters.year.forEach(y => defs.push([String(y), () => { filters.year = filters.year.filter(x => x !== y); syncPills(); refresh(); }]));
    if (filters.source) defs.push([filters.source === 'board' ? 'Board PYQ' : 'Official SQP', () => { filters.source = ''; syncPills(); refresh(); }]);
    if (filters.concept) defs.push(['Concept: ' + humanize(filters.concept), () => { filters.concept = ''; refresh(); }]);
    if (filters.bookmarked) defs.push(['Bookmarked only', () => { filters.bookmarked = false; refresh(); }]);
    if (filters.incomplete) defs.push(['Incomplete only', () => { filters.incomplete = false; refresh(); }]);

    activeWrap.innerHTML = '';
    defs.forEach(([label, fn]) => {
      const el = document.createElement('span');
      el.className = 'filter-chip';
      el.innerHTML = `${esc(label)} <button aria-label="Remove filter">${icon('close')}</button>`;
      el.querySelector('button').addEventListener('click', fn);
      activeWrap.appendChild(el);
    });
  }

  async function load(page = 1) {
    filters.page = page;
    controller?.abort();
    controller = new AbortController();
    results.innerHTML = skeletonList(4);
    pagination.innerHTML = '';
    updateURL();
    bindChips();
    try {
      const data = await api.questions(paramsFor(page));
      total = data.total;
      pages = data.pages;
      const from = total ? (data.page - 1) * data.limit + 1 : 0;
      const to = Math.min(total, data.page * data.limit);
      resultCount.innerHTML = `<b>${fmt(total)}</b> question${total === 1 ? '' : 's'} · showing ${from}–${to}`;

      if (!data.questions.length) {
        results.innerHTML = emptyState(
          'No questions match those filters',
          'Try removing a filter, changing the stream, or searching a broader concept.',
          '<button class="btn btn-primary" data-clear-all>Clear all filters</button>',
        );
      } else {
        results.innerHTML = `<div class="q-list">${data.questions.map(q => questionCard(q, { color: chapterColor(chapters, q.chapterId) })).join('')}</div>`;
      }
      renderPagination(data.page, pages);
    } catch (err) {
      if (err.name === 'AbortError') return;
      results.innerHTML = `<div class="error-state"><h2>Could not load questions</h2><p>${esc(err.message)}</p><button class="btn btn-primary" data-retry>Try again</button></div>`;
      results.querySelector('[data-retry]')?.addEventListener('click', () => load(filters.page));
    }
  }

  function renderPagination(current, totalPages) {
    if (totalPages <= 1) { pagination.innerHTML = ''; return; }
    const nums = [];
    const start = Math.max(1, current - 2);
    const end = Math.min(totalPages, start + 4);
    for (let i = start; i <= end; i++) nums.push(i);
    pagination.innerHTML = `
      <button class="page-btn" data-page="${current - 1}" ${current <= 1 ? 'disabled' : ''} aria-label="Previous page">${icon('arrowLeft')}</button>
      ${nums.map(n => `<button class="page-btn ${n === current ? 'active' : ''}" data-page="${n}">${n}</button>`).join('')}
      ${end < totalPages ? `<span class="faint small">… ${totalPages}</span>` : ''}
      <button class="page-btn" data-page="${current + 1}" ${current >= totalPages ? 'disabled' : ''} aria-label="Next page">${icon('arrowRight')}</button>`;
  }

  function refresh() {
    filters.page = 1;
    load(1);
  }

  function clearAll() {
    filters.chapters = [];
    filters.marks = [];
    filters.difficulty = [];
    filters.format = [];
    filters.year = [];
    filters.source = '';
    filters.search = '';
    filters.concept = '';
    filters.bookmarked = false;
    filters.incomplete = false;
    searchInput.value = '';
    syncPills();
    refresh();
  }

  // events
  app.querySelectorAll('[data-filter="chapters"]').forEach(cb => {
    cb.addEventListener('change', () => {
      filters.chapters = [...app.querySelectorAll('[data-filter="chapters"]:checked')].map(x => x.value);
      refresh();
    });
  });

  app.querySelectorAll('[data-pills]').forEach(group => {
    group.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-value]');
      if (!btn) return;
      const key = group.dataset.pills;
      const value = btn.dataset.value;
      if (key === 'source') {
        filters.source = filters.source === value ? '' : value;
      } else if (key === 'year') {
        const v = Number(value);
        filters[key] = filters[key].includes(v) ? filters[key].filter(x => x !== v) : [...filters[key], v];
      } else {
        filters[key] = filters[key].includes(value) ? filters[key].filter(x => x !== value) : [...filters[key], value];
      }
      syncPills();
      refresh();
    });
  });

  sortSelect.addEventListener('change', () => { filters.sort = sortSelect.value; refresh(); });

  searchInput.addEventListener('input', debounce(() => {
    filters.search = searchInput.value.trim();
    refresh();
  }, 320));

  app.querySelector('#filter-toggle')?.addEventListener('click', () => filtersPanel.classList.toggle('open'));

  app.addEventListener('click', (e) => {
    if (e.target.closest('[data-clear-all]')) { clearAll(); return; }
    const pageBtn = e.target.closest('[data-page]');
    if (pageBtn && !pageBtn.disabled) load(Number(pageBtn.dataset.page));
  });

  syncPills();
  await load(1);
}

function humanize(key) {
  return String(key || '').replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase());
}
