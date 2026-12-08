/* Most Important / rankings */

import { api } from '../api.js';
import { state } from '../store.js';
import {
  esc, icon, fmt, questionCard, chapterColor, skeletonList, emptyState,
} from '../ui.js';

const CATEGORIES = [
  {
    key: 'web', label: 'Most Repeated on Web', icon: 'search', color: '#3b82f6',
    blurb: 'Chapter-level signal from a dated web research snapshot. It shows where public sources report the most repeated patterns — not a count of every question online.',
  },
  {
    key: 'pyq', label: 'Most Repeated in PYQs', icon: 'database', color: '#8b5cf6',
    blurb: 'Concept recurrence across the official board sessions in this dataset (2023, 2024 and 2025). Each concept appears once, represented by its strongest question.',
  },
  {
    key: 'important', label: 'Most Important', icon: 'star', color: '#f59e0b',
    blurb: 'Blends CBSE syllabus unit weightage, concept frequency and marks weight. This is the study-priority score, independent of web noise.',
  },
  {
    key: 'likely', label: 'Most Likely This Year', icon: 'sparkles', color: '#34d399',
    blurb: 'The full prediction model: importance, PYQ recurrence, recency and format slot. A comparative estimate — never a guarantee or a leaked paper.',
  },
];

export async function render(app) {
  const chapters = state.chapters || [];
  const meta = state.meta || {};
  let category = 'likely';
  let chapter = '';
  let topExpanded = false;

  app.innerHTML = `<div class="view">
    <div class="page-head">
      <div>
        <div class="eyebrow">Ranked intelligence</div>
        <h1 class="page-title">The questions that <span class="gradient-text">matter most.</span></h1>
        <p class="page-sub">Four independent rankings over ${fmt(meta.totalQuestions || 352)} verified questions. Switch the lens to see why a concept rises: web repetition, board recurrence, syllabus importance, or the full prediction model.</p>
      </div>
      <div class="page-actions">
        <a class="btn btn-sm" href="#/pyq">${icon('chart')} PYQ analysis</a>
        <a class="btn btn-sm btn-primary" href="#/predictions">${icon('sparkles')} Prediction model</a>
      </div>
    </div>

    <div class="cat-grid" id="imp-categories" role="tablist" aria-label="Ranking category"></div>

    <div class="toolbar" style="margin-top:16px">
      <div class="toolbar-left">
        <span class="result-count" id="imp-count">Loading…</span>
      </div>
      <div class="toolbar-right">
        <label class="small faint" for="imp-chapter">Chapter</label>
        <select class="select" id="imp-chapter">
          <option value="">All 14 chapters</option>
          ${chapters.map(c => `<option value="${esc(c.id)}">${esc(c.shortName)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="callout" id="imp-note" style="margin-bottom:16px"></div>
    <div id="imp-list">${skeletonList(5)}</div>

    <section class="section">
      <div class="section-head">
        <div>
          <div class="eyebrow">Power shortlist</div>
          <h2 class="section-title">Top 50 this year</h2>
          <div class="section-sub">One representative question per concept, ordered by the full prediction score for the ${esc(state.stream)} stream.</div>
        </div>
        <button class="btn btn-sm" id="imp-top-toggle">Show all 50</button>
      </div>
      <div class="glass panel" id="imp-top50"></div>
    </section>
  </div>`;

  const catWrap = app.querySelector('#imp-categories');
  const listWrap = app.querySelector('#imp-list');
  const countEl = app.querySelector('#imp-count');
  const noteEl = app.querySelector('#imp-note');
  const chapterSelect = app.querySelector('#imp-chapter');
  const topWrap = app.querySelector('#imp-top50');
  const topToggle = app.querySelector('#imp-top-toggle');
  let top50 = [];
  let seq = 0;

  function renderCategories() {
    catWrap.innerHTML = CATEGORIES.map(c => `
      <button class="cat-card ${c.key === category ? 'active' : ''}" data-cat="${c.key}" role="tab" aria-selected="${c.key === category}" style="--c:${c.color}">
        <span class="cat-icon">${icon(c.icon)}</span>
        <b>${esc(c.label)}</b>
        <span>${esc(shortBlurb(c.key))}</span>
        <span class="cat-arrow">${icon('arrowRight')}</span>
      </button>`).join('');
    catWrap.querySelectorAll('[data-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (category === btn.dataset.cat) return;
        category = btn.dataset.cat;
        renderCategories();
        loadRanking();
      });
    });
    const active = CATEGORIES.find(c => c.key === category);
    noteEl.innerHTML = `${icon('info')}<div><b>${esc(active.label)}.</b> ${esc(active.blurb)}</div>`;
  }

  function renderTop50() {
    if (!top50.length) { topWrap.innerHTML = '<p class="muted small">No prediction data yet.</p>'; return; }
    const items = topExpanded ? top50 : top50.slice(0, 8);
    topWrap.innerHTML = `<div class="rank-list">
      ${items.map((q, i) => `<div class="rank-row" data-open-question="${esc(q.id)}" tabindex="0" role="button">
        <div class="rank-no">${q.rank || i + 1}</div>
        <div class="rank-main">
          <div class="rank-title">${esc(q.question)}</div>
          <div class="rank-sub"><span>${esc(q.chapterShort)}</span><span>${q.marks}m</span><span>${esc(q.format)}</span><span>${esc(q.topic)}</span></div>
        </div>
        <div class="rank-score"><b>${Math.round(q.predictionScore)}</b><span>likely</span></div>
      </div>`).join('')}
    </div>`;
    topToggle.textContent = topExpanded ? 'Show top 8' : 'Show all 50';
    topToggle.hidden = top50.length <= 8;
  }

  topToggle.addEventListener('click', () => { topExpanded = !topExpanded; renderTop50(); });

  async function loadRanking() {
    const my = ++seq;
    listWrap.innerHTML = skeletonList(5);
    countEl.textContent = 'Ranking…';
    try {
      const res = await api.rankings({ category, stream: state.stream, chapter, limit: 60 });
      if (my !== seq) return;
      countEl.innerHTML = `<b>${fmt(res.total)}</b> concepts ranked · showing ${res.questions.length}`;
      if (!res.questions.length) {
        listWrap.innerHTML = emptyState('No questions in this slice', 'Try another chapter or switch the stream.');
        return;
      }
      listWrap.innerHTML = `<div class="q-list">${res.questions.map((q, i) => questionCard(q, {
        rank: q.rank || i + 1,
        color: chapterColor(chapters, q.chapterId),
      })).join('')}</div>`;
    } catch (err) {
      if (my !== seq) return;
      listWrap.innerHTML = `<div class="error-state"><h2>Could not load rankings</h2><p>${esc(err.message)}</p><button class="btn btn-primary" data-retry>Try again</button></div>`;
      listWrap.querySelector('[data-retry]')?.addEventListener('click', loadRanking);
    }
  }

  async function loadTop50() {
    try {
      const res = await api.top50(state.stream);
      top50 = res.questions || [];
      renderTop50();
    } catch {
      topWrap.innerHTML = '<p class="muted small">Top 50 is unavailable right now.</p>';
    }
  }

  chapterSelect.addEventListener('change', () => { chapter = chapterSelect.value; loadRanking(); });

  renderCategories();
  await Promise.all([loadRanking(), loadTop50()]);
}

function shortBlurb(key) {
  return {
    web: 'Dated chapter-level web snapshot',
    pyq: 'Board recurrence by concept',
    important: 'Syllabus weight + marks',
    likely: 'Full weighted prediction',
  }[key] || '';
}
