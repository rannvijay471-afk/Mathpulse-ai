/* Exam Mode */

import { api } from '../api.js';
import { state } from '../store.js';
import {
  esc, icon, fmt, confirmDialog, toast, navigate, timeAgo, ringStyle, figureHTML,
} from '../ui.js';

const MODES = [
  { key: 'quick', label: 'Quick 15', desc: '10 short questions · 15 minutes', duration: 15, questions: 10, marks: 'up to 30', icon: 'zap', color: '#22d3ee' },
  { key: 'half', label: 'Half paper', desc: '19 questions · 45 minutes', duration: 45, questions: 19, marks: 38, icon: 'clock', color: '#8b5cf6' },
  { key: 'full', label: 'Full paper', desc: '38 questions · 90 minutes', duration: 90, questions: 38, marks: 80, icon: 'book', color: '#f59e0b' },
  { key: 'predicted', label: 'Predicted focus', desc: '23 high-probability questions · 90 minutes', duration: 90, questions: 23, marks: 43, icon: 'sparkles', color: '#34d399' },
];

let activeTimer = null;

function clearTimer() {
  if (activeTimer) { clearInterval(activeTimer); activeTimer = null; }
}

export async function render(app, ctx) {
  clearTimer();
  if (ctx?.id) {
    await renderSession(app, ctx.id);
  } else {
    await renderSetup(app, ctx);
  }
}

/* --------------------------------------------------------------------------
   Setup
   -------------------------------------------------------------------------- */
async function renderSetup(app, ctx) {
  const chapters = state.chapters || [];
  const preselected = String(ctx?.params?.chapters || '').split(',').filter(Boolean);
  let mode = 'quick';
  let difficulty = 'All';
  let selected = new Set(preselected.filter(id => chapters.some(c => c.id === id)));

  app.innerHTML = `<div class="view">
    <div class="page-head">
      <div>
        <div class="eyebrow">Timed practice</div>
        <h1 class="page-title">Sit a paper. <span class="gradient-text">Feel the clock.</span></h1>
        <p class="page-sub">Build a timed paper from the verified bank. MCQ and assertion-reason answers are scored automatically; written answers are recorded and shown against worked solutions.</p>
      </div>
      <div class="page-actions">
        <a class="btn btn-sm" href="#/progress">${icon('activity')} Exam history</a>
      </div>
    </div>

    <div class="exam-setup">
      <div>
        <section class="glass panel">
          <div class="panel-head"><div><div class="panel-title">Choose a format</div><div class="panel-sub">Every format draws only from official board and sample questions.</div></div></div>
          <div class="mode-grid" id="mode-grid">
            ${MODES.map(m => `<button class="mode-card ${m.key === mode ? 'active' : ''}" data-mode="${m.key}" style="--c:${m.color}">
              <span class="mode-icon" style="color:${m.color};background:${m.color}16">${icon(m.icon)}</span>
              <b>${esc(m.label)}</b>
              <span>${esc(m.desc)}</span>
              <div class="mode-meta"><span class="chip ghost">${m.duration} min</span><span class="chip ghost">${m.marks} marks</span></div>
            </button>`).join('')}
          </div>
        </section>

        <section class="glass panel section">
          <div class="panel-head"><div><div class="panel-title">Refine the paper</div><div class="panel-sub">Optional. Leave chapters empty to draw from all 14.</div></div></div>
          <div class="field" style="margin-bottom:16px">
            <label for="exam-difficulty">Difficulty</label>
            <select id="exam-difficulty">
              <option value="All">Mixed difficulty</option>
              <option value="Easy">Easy only</option>
              <option value="Medium">Medium only</option>
              <option value="Hard">Hard only</option>
            </select>
          </div>
          <div class="filter-label" style="margin-bottom:8px">Chapters <span id="exam-chapter-count">${selected.size ? selected.size + ' selected' : 'all 14'}</span></div>
          <div class="check-list" style="max-height:260px">
            ${chapters.map(c => `<label class="check"><input type="checkbox" data-exam-chapter value="${esc(c.id)}" ${selected.has(c.id) ? 'checked' : ''}><span class="dot" style="--c:${c.color}"></span><span>${esc(c.shortName)}</span><span class="count">${c.unitMarks}m</span></label>`).join('')}
          </div>
          <div class="pill-group" style="margin-top:10px">
            <button class="btn btn-sm btn-ghost" id="exam-select-all">Select all</button>
            <button class="btn btn-sm btn-ghost" id="exam-select-none">Clear</button>
          </div>
        </section>
      </div>

      <aside class="glass panel" style="position:sticky;top:calc(var(--topbar-h) + 18px)">
        <div class="panel-title">Paper summary</div>
        <div class="progress-metrics" style="margin-top:14px">
          <div class="progress-metric"><b id="summary-questions">10</b><span>Questions</span></div>
          <div class="progress-metric"><b id="summary-duration">15</b><span>Minutes</span></div>
          <div class="progress-metric"><b id="summary-marks">≤30</b><span>Marks</span></div>
        </div>
        <div class="hr"></div>
        <div class="note-box cyan" style="margin-bottom:14px">Answers auto-save in your browser during the exam. Objective questions are scored on submit; written answers are reviewed against model solutions.</div>
        <button class="btn btn-primary btn-block btn-lg" id="exam-start">${icon('play')} Start exam</button>
        <p class="faint small" style="margin-top:10px;text-align:center">Stream: ${esc(state.stream)}</p>
      </aside>
    </div>

    <section class="section">
      <div class="section-head"><div><div class="eyebrow">Recent</div><h2 class="section-title">Your exam history</h2><div class="section-sub">Resume an active paper or review a submitted one.</div></div></div>
      <div id="exam-history"><p class="muted small">Loading history…</p></div>
    </section>
  </div>`;

  const modeGrid = app.querySelector('#mode-grid');
  const summaryQ = app.querySelector('#summary-questions');
  const summaryD = app.querySelector('#summary-duration');
  const summaryM = app.querySelector('#summary-marks');
  const chapterCount = app.querySelector('#exam-chapter-count');
  const difficultySelect = app.querySelector('#exam-difficulty');
  const startBtn = app.querySelector('#exam-start');

  function currentMode() { return MODES.find(m => m.key === mode) || MODES[0]; }

  function syncSummary() {
    const m = currentMode();
    summaryQ.textContent = m.questions;
    summaryD.textContent = m.duration;
    summaryM.textContent = typeof m.marks === 'number' ? m.marks : m.marks;
    chapterCount.textContent = selected.size ? `${selected.size} selected` : 'all 14';
  }

  modeGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mode]');
    if (!btn) return;
    mode = btn.dataset.mode;
    modeGrid.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
    syncSummary();
  });

  difficultySelect.addEventListener('change', () => { difficulty = difficultySelect.value; });

  app.querySelectorAll('[data-exam-chapter]').forEach(cb => {
    cb.addEventListener('change', () => {
      if (cb.checked) selected.add(cb.value); else selected.delete(cb.value);
      syncSummary();
    });
  });

  app.querySelector('#exam-select-all').addEventListener('click', () => {
    selected = new Set(chapters.map(c => c.id));
    app.querySelectorAll('[data-exam-chapter]').forEach(cb => { cb.checked = true; });
    syncSummary();
  });
  app.querySelector('#exam-select-none').addEventListener('click', () => {
    selected.clear();
    app.querySelectorAll('[data-exam-chapter]').forEach(cb => { cb.checked = false; });
    syncSummary();
  });

  startBtn.addEventListener('click', async () => {
    startBtn.disabled = true;
    startBtn.innerHTML = `${icon('refresh')} Building paper…`;
    try {
      const res = await api.generateExam({
        stream: state.stream,
        mode,
        chapters: [...selected],
        difficulty,
        duration: currentMode().duration,
      });
      navigate('/exam/' + res.exam.id);
    } catch (err) {
      toast('Could not build the exam', err.message, 'error');
      startBtn.disabled = false;
      startBtn.innerHTML = `${icon('play')} Start exam`;
    }
  });

  try {
    const hist = await api.examHistory();
    const exams = (hist.exams || []).slice(0, 6);
    const wrap = app.querySelector('#exam-history');
    if (!exams.length) {
      wrap.innerHTML = '<div class="glass panel"><p class="muted small">No exams yet. Your first one is one click away.</p></div>';
    } else {
      wrap.innerHTML = `<div class="table-wrap"><table>
        <thead><tr><th>Format</th><th>Status</th><th>Objective</th><th>Started</th><th></th></tr></thead>
        <tbody>${exams.map(e => `<tr>
          <td><strong>${esc(modeLabel(e.mode))}</strong><div class="faint" style="font-size:9px">${esc(e.stream)} · ${e.duration_minutes} min</div></td>
          <td><span class="chip ${e.status === 'submitted' ? 'green' : 'amber'}">${esc(e.status)}</span></td>
          <td><b>${e.objective_max ? `${fmt(e.objective_score)} / ${fmt(e.objective_max)}` : '—'}</b></td>
          <td>${esc(timeAgo(e.started_at))}</td>
          <td><a class="table-link" href="#/exam/${esc(e.id)}">${e.status === 'submitted' ? 'Review' : 'Resume'}</a></td>
        </tr>`).join('')}</tbody>
      </table></div>`;
    }
  } catch {
    app.querySelector('#exam-history').innerHTML = '<div class="glass panel"><p class="muted small">Exam history is unavailable right now.</p></div>';
  }

  syncSummary();
}

/* --------------------------------------------------------------------------
   Session
   -------------------------------------------------------------------------- */
async function renderSession(app, id) {
  let res;
  try {
    res = await api.getExam(id);
  } catch (err) {
    app.innerHTML = `<div class="view"><div class="error-state" style="margin-top:30px">
      <h2>Exam not found</h2><p>${esc(err.message)}</p><a class="btn btn-primary" href="#/exam">Back to exam mode</a>
    </div></div>`;
    return;
  }

  if (res.review) {
    renderReview(app, res);
    return;
  }

  const exam = res.exam;
  const questions = res.questions || [];
  if (!questions.length) {
    app.innerHTML = '<div class="view"><div class="error-state" style="margin-top:30px"><h2>Empty exam</h2><p>This exam has no questions.</p><a class="btn btn-primary" href="#/exam">Start a new exam</a></div></div>';
    return;
  }

  const duration = exam.duration_minutes ?? exam.durationMinutes ?? 15;
  const startedAt = exam.started_at || exam.startedAt || new Date().toISOString();
  const startMs = new Date(startedAt).getTime();
  const endMs = startMs + duration * 60000;
  const storageKey = `mathpulse.exam.${id}`;

  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch { saved = {}; }
  let answers = saved.answers || {};
  let flags = new Set(Array.isArray(saved.flags) ? saved.flags : []);
  let current = Number.isInteger(saved.current) ? Math.min(Math.max(0, saved.current), questions.length - 1) : 0;
  let submitting = false;

  app.innerHTML = `<div class="view">
    <div class="exam-topline">
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
        <span class="chip cyan">${icon('clock')} ${esc(modeLabel(exam.mode))}</span>
        <span class="exam-timer" id="exam-timer">${icon('clock')} <span>--:--</span></span>
      </div>
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
        <div class="exam-progress"><span id="exam-progress-label">0 / ${questions.length} answered</span><div class="bar"><span id="exam-progress-bar" style="width:0%"></span></div></div>
        <button class="btn btn-sm btn-primary" id="exam-submit">${icon('check')} Submit paper</button>
      </div>
    </div>

    <div class="exam-shell">
      <div class="exam-main">
        <section class="glass exam-q" id="exam-question"></section>
      </div>
      <aside class="glass exam-side">
        <div class="panel-title">Question palette</div>
        <div class="palette-legend">
          <span><i style="background:rgba(52,211,153,0.6)"></i>Answered</span>
          <span><i style="background:rgba(251,191,36,0.6)"></i>Flagged</span>
          <span><i style="background:rgba(148,163,214,0.3)"></i>Open</span>
        </div>
        <div class="palette" id="exam-palette"></div>
        <div class="hr"></div>
        <div class="kpi-strip" style="flex-direction:column;align-items:stretch">
          <span class="kpi">Stream <b>${esc(state.stream)}</b></span>
          <span class="kpi">Duration <b>${duration} min</b></span>
          <span class="kpi">Total marks <b>${res.totalMarks}</b></span>
        </div>
        <p class="faint small" style="margin-top:12px;line-height:1.5">Answers save automatically in this browser. You can close the tab and resume.</p>
        <button class="btn btn-sm btn-danger btn-block" id="exam-exit" style="margin-top:10px">${icon('arrowLeft')} Save & exit</button>
      </aside>
    </div>
  </div>`;

  const timerEl = app.querySelector('#exam-timer');
  const timerText = timerEl.querySelector('span');
  const questionWrap = app.querySelector('#exam-question');
  const paletteWrap = app.querySelector('#exam-palette');
  const progressLabel = app.querySelector('#exam-progress-label');
  const progressBar = app.querySelector('#exam-progress-bar');

  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ answers, flags: [...flags], current, updatedAt: Date.now() }));
    } catch { /* storage may be unavailable */ }
  }

  function answeredCount() {
    return questions.filter(q => String(answers[q.id] || '').trim()).length;
  }

  function paintProgress() {
    const n = answeredCount();
    progressLabel.textContent = `${n} / ${questions.length} answered`;
    progressBar.style.width = `${(n / questions.length) * 100}%`;
  }

  function paintPalette() {
    paletteWrap.innerHTML = questions.map((q, i) => {
      const answered = String(answers[q.id] || '').trim();
      const flagged = flags.has(q.id);
      return `<button data-jump="${i}" class="${i === current ? 'current' : ''} ${answered ? 'answered' : ''} ${flagged ? 'flagged' : ''}" aria-label="Question ${i + 1}${answered ? ', answered' : ''}${flagged ? ', flagged' : ''}">${i + 1}</button>`;
    }).join('');
  }

  function paintQuestion() {
    const q = questions[current];
    const given = answers[q.id] || '';
    const isObjective = q.format === 'MCQ' || q.format === 'Assertion-Reason';
    const letterOf = (opt) => {
      const m = String(opt).match(/^\s*\(?([A-D])\)/i);
      return m ? m[1].toUpperCase() : '';
    };
    questionWrap.innerHTML = `
      <div class="exam-q-head">
        <span class="exam-q-no">Question ${current + 1} of ${questions.length}</span>
        <div class="q-badges">
          <span class="chip">${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}</span>
          <span class="chip ghost">${esc(q.format)}</span>
          <span class="chip violet">${esc(q.chapterShort || q.chapter || '')}</span>
        </div>
      </div>
      <div class="exam-q-text">${esc(q.question)}</div>
      ${figureHTML(q)}
      ${q.subparts?.length ? `<ul class="detail-subparts">${q.subparts.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
      ${q.figureNote ? `<div class="detail-figure"><b>Figure / table in paper:</b> ${esc(q.figureNote)}</div>` : ''}
      ${isObjective && q.options?.length
        ? `<div class="exam-options">
            ${q.options.map(opt => {
              const letter = letterOf(opt);
              const text = String(opt).replace(/^\s*\(?[A-D]\)?[.)]?\s*/i, '');
              const active = given === opt;
              return `<button class="exam-option ${active ? 'selected' : ''}" data-option="${esc(opt)}">
                <span class="letter">${esc(letter || '?')}</span><span>${esc(text)}</span>
              </button>`;
            }).join('')}
          </div>`
        : `<div class="exam-answer-box">
            <label class="filter-label" for="exam-answer" style="margin-bottom:6px">Your working</label>
            <textarea id="exam-answer" placeholder="Write your answer, steps and final result…">${esc(given)}</textarea>
          </div>`}
      <div class="exam-nav">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-sm" id="exam-prev" ${current === 0 ? 'disabled' : ''}>${icon('arrowLeft')} Previous</button>
          <button class="btn btn-sm" id="exam-next" ${current === questions.length - 1 ? 'disabled' : ''}>Next ${icon('arrowRight')}</button>
        </div>
        <button class="btn btn-sm ${flags.has(q.id) ? 'btn-danger' : 'btn-ghost'}" id="exam-flag">${icon('flag')} ${flags.has(q.id) ? 'Unflag' : 'Flag for review'}</button>
      </div>`;

    questionWrap.querySelectorAll('[data-option]').forEach(btn => {
      btn.addEventListener('click', () => {
        answers[q.id] = btn.dataset.option;
        persist();
        paintQuestion();
        paintPalette();
        paintProgress();
      });
    });

    const textarea = questionWrap.querySelector('#exam-answer');
    if (textarea) {
      textarea.addEventListener('input', () => {
        answers[q.id] = textarea.value;
        persist();
        paintProgress();
        paintPalette();
      });
    }

    questionWrap.querySelector('#exam-prev')?.addEventListener('click', () => { current = Math.max(0, current - 1); persist(); paintQuestion(); paintPalette(); });
    questionWrap.querySelector('#exam-next')?.addEventListener('click', () => { current = Math.min(questions.length - 1, current + 1); persist(); paintQuestion(); paintPalette(); });
    questionWrap.querySelector('#exam-flag')?.addEventListener('click', () => {
      if (flags.has(q.id)) flags.delete(q.id); else flags.add(q.id);
      persist();
      paintQuestion();
      paintPalette();
    });

    paintPalette();
    paintProgress();
  }

  paletteWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-jump]');
    if (!btn) return;
    current = Number(btn.dataset.jump);
    persist();
    paintQuestion();
    paintPalette();
  });

  app.querySelector('#exam-submit').addEventListener('click', () => submit(false));
  app.querySelector('#exam-exit').addEventListener('click', () => {
    persist();
    toast('Exam saved', 'Your answers are stored in this browser. Resume any time.', 'success');
    navigate('/exam');
  });

  function tick() {
    const remaining = Math.max(0, endMs - Date.now());
    const totalSec = Math.floor(remaining / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    timerText.textContent = h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    timerEl.classList.toggle('warn', remaining <= 5 * 60000 && remaining > 60000);
    timerEl.classList.toggle('danger', remaining <= 60000);
    if (remaining <= 0) {
      clearTimer();
      submit(true);
    }
  }

  async function submit(auto) {
    if (submitting) return;
    if (!auto) {
      const unanswered = questions.length - answeredCount();
      const ok = await confirmDialog({
        title: 'Submit this paper?',
        message: unanswered > 0
          ? `${unanswered} question${unanswered === 1 ? '' : 's'} are still unanswered. You can submit anyway and review the solutions.`
          : 'All questions are answered. Submit to see your objective score and worked solutions.',
        confirmLabel: 'Submit paper',
      });
      if (!ok) return;
    }
    submitting = true;
    clearTimer();
    try {
      const timeTaken = Math.max(1, Math.round((Date.now() - startMs) / 1000));
      await api.submitExam(id, { answers, timeTakenSeconds: timeTaken });
      try { localStorage.removeItem(storageKey); } catch { /* ignore */ }
      const fresh = await api.getExam(id);
      toast(auto ? 'Time is up' : 'Paper submitted', auto ? 'The paper was submitted automatically.' : 'Objective answers have been scored.', auto ? 'info' : 'success');
      renderReview(app, fresh);
    } catch (err) {
      submitting = false;
      toast('Could not submit', err.message, 'error');
      activeTimer = setInterval(tick, 1000);
    }
  }

  paintQuestion();
  tick();
  activeTimer = setInterval(tick, 1000);
}

/* --------------------------------------------------------------------------
   Review
   -------------------------------------------------------------------------- */
function renderReview(app, res) {
  clearTimer();
  const exam = res.exam || {};
  const review = res.review || [];
  const objectiveMax = Number(exam.objectiveMax || 0);
  const objectiveScore = Number(exam.objectiveScore || 0);
  const percent = objectiveMax ? Math.round((objectiveScore / objectiveMax) * 100) : 0;
  const correct = review.filter(r => r.isCorrect === true).length;
  const wrong = review.filter(r => r.isCorrect === false).length;
  const open = review.filter(r => r.isCorrect === null || r.isCorrect === undefined).length;
  const timeTaken = exam.timeTakenSeconds ? formatDuration(exam.timeTakenSeconds) : '—';

  app.innerHTML = `<div class="view">
    <div class="page-head">
      <div>
        <div class="eyebrow">Paper review</div>
        <h1 class="page-title">Result, <span class="gradient-text">question by question.</span></h1>
        <p class="page-sub">Objective questions are auto-scored. Written answers are recorded for self-review against the worked solution — they are not marked by a teacher.</p>
      </div>
      <div class="page-actions">
        <a class="btn btn-sm" href="#/progress">${icon('activity')} All attempts</a>
        <a class="btn btn-sm btn-primary" href="#/exam">${icon('refresh')} New exam</a>
      </div>
    </div>

    <section class="glass panel result-hero">
      <div class="result-score" style="--p:${percent}">
        <div><b>${objectiveMax ? Math.round(percent) + '%' : '—'}</b><span>Objective</span></div>
      </div>
      <div>
        <h2 style="font-family:var(--font-display);font-size:22px;letter-spacing:-0.03em">${esc(modeLabel(exam.mode))} · ${esc(exam.stream || state.stream)} stream</h2>
        <p class="muted small" style="margin-top:5px">${objectiveMax ? `${fmt(objectiveScore)} of ${fmt(objectiveMax)} objective marks.` : 'This paper had no auto-scorable objective questions.'} ${exam.subjectiveMax ? `${fmt(exam.subjectiveAttempted)} of ${fmt(exam.subjectiveMax)} subjective marks attempted.` : ''}</p>
        <div class="result-metrics">
          <div class="result-metric"><b>${objectiveMax ? `${fmt(objectiveScore)}/${fmt(objectiveMax)}` : '—'}</b><span>Objective</span></div>
          <div class="result-metric"><b style="color:var(--green)">${correct}</b><span>Correct</span></div>
          <div class="result-metric"><b style="color:var(--red)">${wrong}</b><span>Wrong</span></div>
          <div class="result-metric"><b>${open}</b><span>Self-review</span></div>
          <div class="result-metric"><b>${esc(timeTaken)}</b><span>Time taken</span></div>
        </div>
      </div>
    </section>

    <div class="callout" style="margin-top:16px">${icon('info')}<div><b>How to read this result.</b> Only MCQ and assertion-reason questions with a clear option answer are auto-scored. Case studies and written questions are counted as attempted and shown with model solutions so you can mark your own working honestly.</div></div>

    <section class="section">
      <div class="section-head"><div><div class="eyebrow">Solutions</div><h2 class="section-title">Every question</h2><div class="section-sub">${review.length} questions in this paper.</div></div></div>
      <div class="smart-list">
        ${review.map((r, i) => {
          const q = r.question || {};
          const verdict = r.isCorrect === true ? ['correct', 'Correct', 'green'] : r.isCorrect === false ? ['wrong', 'Incorrect', 'red'] : ['', 'Self-review', 'ghost'];
          return `<article class="review-card ${verdict[0]}" data-qid="${esc(q.id || '')}">
            <div class="review-head">
              <div class="q-badges">
                <span class="q-rank">${i + 1}</span>
                <span class="chip ghost">${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}</span>
                <span class="chip ghost">${esc(q.format || '')}</span>
                <span class="chip violet">${esc(q.chapterShort || q.chapter || '')}</span>
              </div>
              <span class="chip ${verdict[2]}">${verdict[1]}</span>
            </div>
            <div class="review-q">${esc(q.question || '')}</div>
            ${figureHTML(q, { compact: true })}
            ${q.subparts?.length ? `<ul class="detail-subparts">${q.subparts.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
            <div class="review-answer">Your answer: <b>${esc(r.given || 'Not answered')}</b></div>
            ${r.answer ? `<div class="review-answer">Model answer: <b>${esc(r.answer)}</b></div>` : ''}
            ${r.steps?.length ? `<div class="detail-section" style="margin-top:10px"><h3>${icon('bulb')} Worked solution</h3><ol class="steps">${r.steps.map((s, k) => `<li><span class="n">${k + 1}</span><span>${esc(s)}</span></li>`).join('')}</ol></div>` : ''}
            <div class="q-foot-right" style="margin-top:10px;justify-content:flex-start">
              ${q.id ? `<button class="btn btn-sm btn-ghost" data-action="solution" data-qid="${esc(q.id)}">${icon('eye')} Full question</button>` : ''}
            </div>
          </article>`;
        }).join('')}
      </div>
    </section>
  </div>`;
}

/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */
function modeLabel(mode) {
  return {
    quick: 'Quick 15',
    half: 'Half paper',
    full: 'Full paper',
    predicted: 'Predicted focus',
  }[mode] || mode || 'Exam';
}

function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
}
