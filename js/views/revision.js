/* Smart Revision & Last-Minute Revision */

import { api } from '../api.js';
import { state } from '../store.js';
import {
  esc, icon, fmt, chapterColor, findOnlineUrl, skeletonList, toast,
} from '../ui.js';

const TABS = [
  { key: 'smart', label: 'Smart revision', icon: 'brain', sub: 'High-importance questions you have not finished, balanced across chapters.' },
  { key: 'last', label: 'Last-minute revision', icon: 'zap', sub: 'Fast, high-signal 1–3 mark questions ranked by prediction score.' },
];

export async function render(app) {
  let tab = 'smart';
  let questions = [];
  let strategy = '';
  let seq = 0;

  app.innerHTML = `<div class="view">
    <div class="page-head">
      <div>
        <div class="eyebrow">Focused practice</div>
        <h1 class="page-title">Revise what <span class="gradient-text">moves the needle.</span></h1>
        <p class="page-sub">Two short sets built from your current progress. Smart revision avoids what you have finished; last-minute revision keeps the highest-signal short questions in front of you.</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-sm" id="revision-regenerate">${icon('refresh')} Regenerate</button>
        <a class="btn btn-sm btn-primary" href="#/exam">${icon('clock')} Exam mode</a>
      </div>
    </div>

    <div class="tabs" role="tablist" aria-label="Revision mode" style="margin-bottom:14px">
      ${TABS.map(t => `<button class="tab ${t.key === tab ? 'active' : ''}" data-tab="${t.key}" role="tab" aria-selected="${t.key === tab}">${icon(t.icon)} ${esc(t.label)}</button>`).join('')}
    </div>

    <div class="callout" id="revision-strategy" style="margin-bottom:16px"></div>

    <div class="toolbar">
      <div class="toolbar-left"><span class="result-count" id="revision-count">Loading…</span></div>
      <div class="toolbar-right">
        <span class="chip ghost">${esc(state.stream)} stream</span>
        <button class="btn btn-sm" id="revision-reveal-all">Reveal answers</button>
      </div>
    </div>

    <div id="revision-list">${skeletonList(5)}</div>

    <section class="glass panel section">
      <div class="panel-head"><div><div class="panel-title">How these sets are built</div><div class="panel-sub">Deterministic rules, no hidden personalisation.</div></div></div>
      <div class="grid grid-2">
        <div class="note-box cyan"><b>Smart revision.</b> Priority = importance × (0.45 if already completed, else 1) + a 10-point bonus for unfinished questions. At most two questions per chapter, so the set stays balanced.</div>
        <div class="note-box"><b>Last-minute revision.</b> Only 1–3 mark questions, ordered by prediction score, then web signal. Designed for a short pre-exam pass.</div>
      </div>
    </section>
  </div>`;

  const listWrap = app.querySelector('#revision-list');
  const countEl = app.querySelector('#revision-count');
  const strategyEl = app.querySelector('#revision-strategy');
  const revealAllBtn = app.querySelector('#revision-reveal-all');
  let allRevealed = false;

  function renderTabs() {
    app.querySelectorAll('[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
      btn.setAttribute('aria-selected', String(btn.dataset.tab === tab));
    });
  }

  async function load() {
    const my = ++seq;
    const meta = TABS.find(t => t.key === tab);
    listWrap.innerHTML = skeletonList(5);
    countEl.textContent = 'Building your set…';
    try {
      const res = tab === 'smart'
        ? await api.smartRevision(state.stream, 12)
        : await api.lastMinute(state.stream, 15);
      if (my !== seq) return;
      questions = res.questions || [];
      strategy = res.strategy || meta.sub;
      strategyEl.innerHTML = `${icon('info')}<div><b>${esc(meta.label)}.</b> ${esc(strategy)}</div>`;
      const done = questions.filter(q => q.progress?.completed).length;
      countEl.innerHTML = `<b>${questions.length}</b> questions · ${done} already completed`;
      renderList();
    } catch (err) {
      if (my !== seq) return;
      listWrap.innerHTML = `<div class="error-state"><h2>Could not build the set</h2><p>${esc(err.message)}</p><button class="btn btn-primary" data-retry>Try again</button></div>`;
      listWrap.querySelector('[data-retry]')?.addEventListener('click', load);
    }
  }

  function renderList() {
    allRevealed = false;
    revealAllBtn.textContent = 'Reveal answers';
    if (!questions.length) {
      listWrap.innerHTML = `<div class="empty"><div class="empty-icon">${icon('check')}</div><h3>You are all caught up</h3><p>No questions match this set right now. Try the other tab or switch the stream.</p></div>`;
      return;
    }
    listWrap.innerHTML = `<div class="smart-list">
      ${questions.map((q, i) => {
        const color = chapterColor(state.chapters, q.chapterId);
        const done = !!q.progress?.completed;
        return `<article class="revision-card ${done ? 'done' : ''}" data-qid="${esc(q.id)}">
          <div class="rc-head">
            <div class="q-badges">
              <span class="q-rank">${i + 1}</span>
              <span class="chip" style="color:${color};border-color:${color}44;background:${color}14"><span class="badge-dot" style="background:${color}"></span>${esc(q.chapterShort)}</span>
              <span class="chip">${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}</span>
              <span class="chip ghost">${esc(q.format)}</span>
              <span class="chip ${q.confidence === 'High' ? 'green' : q.confidence === 'Medium' ? 'amber' : 'ghost'}">${esc(q.confidence)}</span>
            </div>
            <span class="chip ghost">${esc(q.paperLabel)}</span>
          </div>
          <div class="rc-q">${esc(q.question)}</div>
          ${q.subparts?.length ? `<ul class="detail-subparts">${q.subparts.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
          <div class="reveal-answer" data-answer="${esc(q.answer || 'See the worked solution.')}"><b>Answer:</b> ${esc(q.answer || 'See the worked solution.')}</div>
          <div class="rc-foot">
            <div class="q-foot-left">
              <button class="q-done-toggle ${done ? 'on' : ''}" data-action="toggle-done" data-qid="${esc(q.id)}" aria-pressed="${done}">
                <span class="box">${icon('check')}</span><span class="done-label">${done ? 'Completed' : 'Mark complete'}</span>
              </button>
              <button class="btn btn-sm btn-ghost" data-reveal>${icon('eye')} Reveal answer</button>
            </div>
            <div class="q-foot-right">
              <button class="btn btn-sm btn-ghost" data-action="solution" data-qid="${esc(q.id)}">${icon('bulb')} Solution</button>
              <a class="btn btn-sm btn-ghost" href="${findOnlineUrl(q)}" target="_blank" rel="noopener noreferrer">${icon('external')} Find online</a>
            </div>
          </div>
        </article>`;
      }).join('')}
    </div>`;
  }

  app.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (tab === btn.dataset.tab) return;
      tab = btn.dataset.tab;
      renderTabs();
      load();
    });
  });

  app.querySelector('#revision-regenerate').addEventListener('click', load);

  app.addEventListener('click', (e) => {
    const reveal = e.target.closest('[data-reveal]');
    if (reveal) {
      const card = reveal.closest('.revision-card');
      const box = card?.querySelector('.reveal-answer');
      if (box) {
        box.classList.toggle('show');
        reveal.innerHTML = box.classList.contains('show') ? `${icon('eye')} Hide answer` : `${icon('eye')} Reveal answer`;
      }
      return;
    }
    if (e.target.closest('#revision-reveal-all')) {
      allRevealed = !allRevealed;
      app.querySelectorAll('.reveal-answer').forEach(box => box.classList.toggle('show', allRevealed));
      app.querySelectorAll('[data-reveal]').forEach(btn => {
        btn.innerHTML = allRevealed ? `${icon('eye')} Hide answer` : `${icon('eye')} Reveal answer`;
      });
      revealAllBtn.textContent = allRevealed ? 'Hide answers' : 'Reveal answers';
    }
  });

  renderTabs();
  await load();
}
