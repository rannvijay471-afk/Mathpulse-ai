/* Chapter Explorer */

import { api } from '../api.js';
import { state } from '../store.js';
import { esc, icon, fmt, navigate, skeletonCards } from '../ui.js';

const SORTS = [
  ['power', 'Chapter power'],
  ['marks', 'Syllabus marks'],
  ['questions', 'Question count'],
  ['completion', 'Your completion'],
  ['name', 'A → Z'],
];

export async function render(app) {
  const meta = state.meta || {};
  let sort = 'power';
  let power = [];

  app.innerHTML = `<div class="view">
    <div class="page-head">
      <div>
        <div class="eyebrow">14 chapters · one syllabus</div>
        <h1 class="page-title">Explore the <span class="gradient-text">whole paper.</span></h1>
        <p class="page-sub">Every chapter is scored on syllabus weightage, how many verified questions it carries, and how often public sources report repeated patterns. Open a chapter for its formulas, topics and ranked questions.</p>
      </div>
      <div class="page-actions">
        <select class="select" id="chapter-sort" aria-label="Sort chapters">
          ${SORTS.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}
        </select>
        <a class="btn btn-sm btn-primary" href="#/questions">${icon('list')} Browse questions</a>
      </div>
    </div>

    <div class="stat-grid" id="chapter-stats"></div>

    <div class="chapter-grid section" id="chapter-grid">${skeletonCards(6)}</div>

    <section class="glass panel section">
      <div class="panel-head">
        <div><div class="panel-title">Syllabus weightage</div><div class="panel-sub">Official CBSE Class X Mathematics unit marks (total 80).</div></div>
        <span class="chip ghost">2025-26</span>
      </div>
      <div id="unit-bars"></div>
    </section>
  </div>`;

  const grid = app.querySelector('#chapter-grid');
  const statsWrap = app.querySelector('#chapter-stats');
  const sortSelect = app.querySelector('#chapter-sort');

  function renderStats() {
    const totalQ = power.reduce((s, c) => s + c.questionCount, 0);
    const done = power.reduce((s, c) => s + c.completed, 0);
    const top = [...power].sort((a, b) => b.power - a.power)[0];
    const heaviest = [...power].sort((a, b) => b.unitMarks - a.unitMarks)[0];
    statsWrap.innerHTML = `
      ${stat('layers', 'Chapters', '14 / 14', 'Complete syllabus coverage')}
      ${stat('list', 'Questions in bank', fmt(totalQ), `${fmt(done)} completed by you`)}
      ${stat('trophy', 'Highest power', top ? top.shortName : '—', top ? `${top.power} / 100` : '')}
      ${stat('target', 'Heaviest unit', heaviest ? heaviest.shortName : '—', heaviest ? `${heaviest.unitMarks} marks · ${heaviest.unit}` : '')}`;
  }

  function renderUnits() {
    const units = {};
    power.forEach(c => {
      const u = units[c.unit] || { name: c.unit, marks: 0, chapters: 0, color: c.color };
      u.marks += c.unitMarks;
      u.chapters += 1;
      units[c.unit] = u;
    });
    const max = Math.max(...Object.values(units).map(u => u.marks), 1);
    app.querySelector('#unit-bars').innerHTML = Object.values(units)
      .sort((a, b) => b.marks - a.marks)
      .map(u => `<div class="progress-row">
        <div class="progress-row-name"><span class="dot" style="--c:${u.color}"></span>${esc(u.name)}</div>
        <div class="progress-track"><span style="width:${(u.marks / max) * 100}%;--c:${u.color}"></span></div>
        <div class="progress-pct">${u.marks} marks</div>
      </div>`).join('');
  }

  function sorted() {
    const list = [...power];
    if (sort === 'marks') list.sort((a, b) => b.unitMarks - a.unitMarks || a.number - b.number);
    else if (sort === 'questions') list.sort((a, b) => b.questionCount - a.questionCount);
    else if (sort === 'completion') list.sort((a, b) => b.completion - a.completion);
    else if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    else list.sort((a, b) => a.rank - b.rank);
    return list;
  }

  function renderGrid() {
    grid.innerHTML = sorted().map(c => `
      <article class="chapter-card" data-chapter="${esc(c.id)}" tabindex="0" role="button" style="--c:${c.color}" aria-label="Open ${esc(c.name)}">
        <div class="chapter-card-top">
          <span class="chapter-no">CH ${String(c.number).padStart(2, '0')} · ${esc(c.unit)}</span>
          <span class="chapter-rank">#${c.rank} POWER</span>
        </div>
        <div class="chapter-name">${esc(c.name)}</div>
        <div class="chapter-unit">${esc(c.tagline || '')}</div>
        <div class="chapter-stats">
          <div class="chapter-stat"><b>${c.power}</b><span>Power</span></div>
          <div class="chapter-stat"><b>${c.unitMarks}</b><span>Unit marks</span></div>
          <div class="chapter-stat"><b>${c.questionCount}</b><span>Questions</span></div>
        </div>
        <div class="chapter-bar"><span style="width:${c.completion}%"></span></div>
        <div class="chapter-foot"><span><b>${c.completion}%</b> complete</span><span>${c.repeatedPatterns} web patterns</span></div>
      </article>`).join('');
    grid.querySelectorAll('[data-chapter]').forEach(el => {
      const go = () => navigate('/chapters/' + el.dataset.chapter);
      el.addEventListener('click', go);
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }

  sortSelect.addEventListener('change', () => { sort = sortSelect.value; renderGrid(); });

  try {
    const res = await api.chapterPower(state.stream);
    power = res.chapters || [];
    renderStats();
    renderGrid();
    renderUnits();
  } catch (err) {
    grid.innerHTML = `<div class="error-state" style="grid-column:1/-1"><h2>Could not load chapters</h2><p>${esc(err.message)}</p><button class="btn btn-primary" data-retry>Try again</button></div>`;
    grid.querySelector('[data-retry]')?.addEventListener('click', () => render(app));
  }
}

function stat(iconName, label, value, sub) {
  return `<div class="stat-card"><div class="stat-icon">${icon(iconName)}</div><div class="stat-value" style="font-size:${String(value).length > 12 ? '18px' : '28px'}">${esc(value)}</div><div class="stat-label">${esc(label)}</div><div class="stat-trend neutral">${esc(sub)}</div></div>`;
}
