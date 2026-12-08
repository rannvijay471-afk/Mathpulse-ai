/* Formula Sheet */

import { state } from '../store.js';
import { esc, icon, toast, copyText } from '../ui.js';

export async function render(app) {
  const chapters = state.chapters || [];
  let query = '';

  app.innerHTML = `<div class="view">
    <div class="page-head">
      <div>
        <div class="eyebrow">All 14 chapters</div>
        <h1 class="page-title">Every formula, <span class="gradient-text">one sheet.</span></h1>
        <p class="page-sub">A printable, searchable reference built from the CBSE Class 10 Mathematics syllabus. Copy any formula, or print the full sheet for your desk.</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-sm" id="formula-print">${icon('printer')} Print sheet</button>
        <a class="btn btn-sm btn-primary" href="#/questions">${icon('list')} Practise questions</a>
      </div>
    </div>

    <div class="formula-toolbar">
      <div class="search-mini" style="min-width:280px">
        ${icon('search')}
        <input id="formula-search" type="search" placeholder="Search a formula, topic or chapter…" aria-label="Search formulas">
      </div>
      <div class="kpi-strip">
        <span class="kpi">Chapters <b>${chapters.length}</b></span>
        <span class="kpi">Formulas <b id="formula-total">0</b></span>
        <span class="kpi">Showing <b id="formula-showing">0</b></span>
      </div>
    </div>

    <div id="formula-groups"></div>

    <div class="empty" id="formula-empty" hidden>
      <div class="empty-icon">${icon('search')}</div>
      <h3>No formulas match “<span id="formula-query"></span>”</h3>
      <p>Try a shorter term, or clear the search to see all formulas.</p>
      <button class="btn btn-primary btn-sm" id="formula-clear">Clear search</button>
    </div>
  </div>`;

  const groupsWrap = app.querySelector('#formula-groups');
  const totalEl = app.querySelector('#formula-total');
  const showingEl = app.querySelector('#formula-showing');
  const emptyEl = app.querySelector('#formula-empty');
  const searchInput = app.querySelector('#formula-search');
  let total = 0;

  groupsWrap.innerHTML = chapters.map(c => {
    const formulas = c.formulas || [];
    total += formulas.length;
    return `<section class="formula-group" data-group="${esc(c.id)}" data-search="${esc((c.name + ' ' + c.unit + ' ' + formulas.map(f => f.name + ' ' + f.expr).join(' ')).toLowerCase())}">
      <div class="formula-group-head" style="--c:${c.color}">
        <span class="dot"></span>
        <h2>${esc(c.name)}</h2>
        <span>${esc(c.unit)} · ${formulas.length} formula${formulas.length === 1 ? '' : 's'}</span>
        <a class="section-link" href="#/chapters/${esc(c.id)}" style="margin-left:auto">Chapter ${icon('arrowRight')}</a>
      </div>
      <div class="formula-grid">
        ${formulas.map(f => `<div class="formula-card" data-search="${esc((f.name + ' ' + f.expr).toLowerCase())}">
          <button class="formula-copy" data-copy="${esc(f.expr)}" aria-label="Copy formula" title="Copy formula">${icon('copy')}</button>
          <div class="fname">${esc(f.name)}</div>
          <div class="fexpr">${esc(f.expr)}</div>
        </div>`).join('')}
      </div>
    </section>`;
  }).join('');

  totalEl.textContent = total;
  showingEl.textContent = total;

  function applyFilter() {
    const q = query.trim().toLowerCase();
    let shown = 0;
    groupsWrap.querySelectorAll('[data-group]').forEach(group => {
      const groupMatch = !q || group.dataset.search.includes(q);
      let groupShown = 0;
      group.querySelectorAll('.formula-card').forEach(card => {
        const match = !q || groupMatch || card.dataset.search.includes(q);
        card.hidden = !match;
        if (match) groupShown++;
      });
      group.hidden = groupShown === 0;
      shown += groupShown;
    });
    showingEl.textContent = shown;
    emptyEl.hidden = shown !== 0;
    app.querySelector('#formula-query').textContent = query;
  }

  searchInput.addEventListener('input', () => { query = searchInput.value; applyFilter(); });
  app.querySelector('#formula-clear').addEventListener('click', () => {
    query = '';
    searchInput.value = '';
    applyFilter();
    searchInput.focus();
  });

  groupsWrap.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    const ok = await copyText(btn.dataset.copy);
    toast(ok ? 'Formula copied' : 'Could not copy', ok ? btn.dataset.copy : 'Select the formula text manually.', ok ? 'success' : 'error', 2200);
  });

  app.querySelector('#formula-print').addEventListener('click', () => window.print());
}
