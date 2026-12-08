/* Chapter detail */

import { api } from '../api.js';
import { state } from '../store.js';
import {
  esc, icon, fmt, questionCard, navigate, skeletonList, emptyState,
} from '../ui.js';

const PAGE_SIZE = 10;

export async function render(app, ctx) {
  const chapterId = ctx?.id;
  const chapter = (state.chapters || []).find(c => c.id === chapterId);

  if (!chapter) {
    app.innerHTML = `<div class="view"><div class="error-state" style="margin-top:30px">
      <h2>Chapter not found</h2><p>That chapter is not part of the CBSE Class 10 Maths syllabus in this build.</p>
      <a class="btn btn-primary" href="#/chapters">Back to chapters</a>
    </div></div>`;
    return;
  }

  let powerEntry = null;
  let page = 1;

  app.innerHTML = `<div class="view">
    <div class="chapter-hero" style="--c:${chapter.color}">
      <div class="chapter-hero-top">
        <div>
          <a class="section-link" href="#/chapters" style="margin-bottom:8px">${icon('arrowLeft')} All chapters</a>
          <div class="eyebrow">Chapter ${String(chapter.number).padStart(2, '0')} · ${esc(chapter.unit)}</div>
          <h1>${esc(chapter.name)}</h1>
          <p>${esc(chapter.description || chapter.tagline || '')}</p>
          <div class="chapter-hero-stats" id="chapter-hero-stats">
            <div class="chapter-hero-stat"><b>—</b><span>Power</span></div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn btn-sm" href="#/questions?chapter=${esc(chapter.id)}">${icon('list')} Practice all</a>
          <a class="btn btn-sm btn-primary" href="#/exam?chapters=${esc(chapter.id)}">${icon('clock')} Exam this chapter</a>
        </div>
      </div>
    </div>

    <div class="grid grid-2 section">
      <section class="glass panel">
        <div class="panel-head"><div><div class="panel-title">Topics covered</div><div class="panel-sub">Concepts tracked for this chapter.</div></div></div>
        <div class="pill-group">
          ${(chapter.topics || []).map(t => `<span class="chip violet">${esc(t)}</span>`).join('') || '<span class="muted small">No topics listed.</span>'}
        </div>
        <div class="hr"></div>
        <div class="panel-title" style="font-size:13px;margin-bottom:9px">Why it ranks here</div>
        <div class="note-box cyan" id="chapter-rank-note">Loading chapter power…</div>
      </section>

      <section class="glass panel">
        <div class="panel-head"><div><div class="panel-title">Formula sheet</div><div class="panel-sub">The formulas this chapter is tested on.</div></div><a class="section-link" href="#/formulas">Full sheet ${icon('arrowRight')}</a></div>
        <div class="formula-mini">
          ${(chapter.formulas || []).slice(0, 8).map(f => `<div><span>${esc(f.name)}</span><code>${esc(f.expr)}</code></div>`).join('') || '<p class="muted small">No formulas listed.</p>'}
        </div>
      </section>
    </div>

    <section class="section">
      <div class="section-head">
        <div><div class="eyebrow">Ranked questions</div><h2 class="section-title">${esc(chapter.shortName)} question bank</h2><div class="section-sub" id="chapter-q-sub">Loading questions…</div></div>
        <a class="section-link" href="#/questions?chapter=${esc(chapter.id)}">Open with filters ${icon('arrowRight')}</a>
      </div>
      <div id="chapter-q-list">${skeletonList(5)}</div>
      <div class="pagination" id="chapter-pagination"></div>
    </section>
  </div>`;

  const heroStats = app.querySelector('#chapter-hero-stats');
  const rankNote = app.querySelector('#chapter-rank-note');
  const listWrap = app.querySelector('#chapter-q-list');
  const subEl = app.querySelector('#chapter-q-sub');
  const pagination = app.querySelector('#chapter-pagination');

  try {
    const res = await api.chapterPower(state.stream);
    powerEntry = (res.chapters || []).find(c => c.id === chapter.id);
    if (powerEntry) {
      heroStats.innerHTML = `
        <div class="chapter-hero-stat"><b>${powerEntry.power}</b><span>Power score</span></div>
        <div class="chapter-hero-stat"><b>#${powerEntry.rank}</b><span>Power rank</span></div>
        <div class="chapter-hero-stat"><b>${powerEntry.unitMarks}</b><span>Unit marks</span></div>
        <div class="chapter-hero-stat"><b>${powerEntry.questionCount}</b><span>Questions</span></div>
        <div class="chapter-hero-stat"><b>${powerEntry.completion}%</b><span>Your coverage</span></div>`;
      rankNote.innerHTML = `Syllabus unit weightage contributes <b>${powerEntry.unitMarks} marks</b> to the 80-mark paper. This chapter carries <b>${powerEntry.questionCount}</b> verified questions and <b>${powerEntry.repeatedPatterns}</b> repeated patterns in the dated web snapshot. Its average prediction score is <b>${powerEntry.avgPrediction}</b>, with average importance <b>${powerEntry.avgImportance}</b>.`;
    }
  } catch {
    rankNote.textContent = 'Chapter power is unavailable right now.';
  }

  async function loadQuestions(pageNo = 1) {
    page = pageNo;
    listWrap.innerHTML = skeletonList(4);
    pagination.innerHTML = '';
    try {
      const res = await api.questions({
        stream: state.stream,
        chapter: chapter.id,
        sort: 'prediction',
        page,
        limit: PAGE_SIZE,
      });
      subEl.innerHTML = `<b>${fmt(res.total)}</b> verified questions · ranked by prediction score`;
      if (!res.questions.length) {
        listWrap.innerHTML = emptyState('No questions for this chapter yet', 'Try switching the stream.');
        return;
      }
      listWrap.innerHTML = `<div class="q-list">${res.questions.map(q => questionCard(q, { color: chapter.color })).join('')}</div>`;
      renderPagination(res.page, res.pages);
    } catch (err) {
      listWrap.innerHTML = `<div class="error-state"><h2>Could not load questions</h2><p>${esc(err.message)}</p><button class="btn btn-primary" data-retry>Try again</button></div>`;
      listWrap.querySelector('[data-retry]')?.addEventListener('click', () => loadQuestions(page));
    }
  }

  function renderPagination(current, totalPages) {
    if (totalPages <= 1) { pagination.innerHTML = ''; return; }
    pagination.innerHTML = `
      <button class="page-btn" data-page="${current - 1}" ${current <= 1 ? 'disabled' : ''} aria-label="Previous page">${icon('arrowLeft')}</button>
      <span class="small faint">Page ${current} of ${totalPages}</span>
      <button class="page-btn" data-page="${current + 1}" ${current >= totalPages ? 'disabled' : ''} aria-label="Next page">${icon('arrowRight')}</button>`;
    pagination.querySelectorAll('[data-page]').forEach(btn => {
      if (btn.disabled) return;
      btn.addEventListener('click', () => loadQuestions(Number(btn.dataset.page)));
    });
  }

  await loadQuestions(1);
}
