/* My Progress */

import { api } from '../api.js';
import { state, refreshStats } from '../store.js';
import {
  esc, icon, fmt, ringStyle, heatmap, timeAgo, confirmDialog, toast,
} from '../ui.js';

export async function render(app) {
  app.innerHTML = `<div class="view">
    <div class="page-head">
      <div>
        <div class="eyebrow">Your data</div>
        <h1 class="page-title">Progress that <span class="gradient-text">survives refresh.</span></h1>
        <p class="page-sub">Completion, bookmarks, study streak and exam history are stored privately in this browser, so they persist across reloads and restarts on this device.</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-sm" id="progress-export">${icon('download')} Export JSON</button>
        <a class="btn btn-sm btn-primary" href="#/revision">${icon('refresh')} Smart revision</a>
      </div>
    </div>

    <section class="glass panel progress-hero">
      <div class="ring-wrap">
        <div class="ring" id="coverage-ring" ${ringStyle(0)}>
          <div class="ring-core"><div class="ring-value" id="coverage-value">0<small>%</small></div><div class="ring-label">Syllabus coverage</div></div>
        </div>
      </div>
      <div class="progress-hero-copy">
        <h2 id="progress-headline">Loading your progress…</h2>
        <p id="progress-sub">Reading this browser's local data.</p>
        <div class="progress-metrics" id="progress-metrics"></div>
      </div>
    </section>

    <div class="grid grid-2 section">
      <section class="glass panel">
        <div class="panel-head"><div><div class="panel-title">Coverage by chapter</div><div class="panel-sub">Completed questions out of the verified bank.</div></div><a class="section-link" href="#/chapters">Explore ${icon('arrowRight')}</a></div>
        <div id="progress-chapters"></div>
      </section>

      <section class="glass panel">
        <div class="panel-head"><div><div class="panel-title">Study activity</div><div class="panel-sub">Last 30 days of completions, bookmarks and exam actions.</div></div><span class="chip ghost" id="activity-streak">0 day streak</span></div>
        <div id="progress-heatmap"></div>
        <div class="legend" style="margin-top:12px">
          <span><i style="background:rgba(148,163,214,0.12)"></i>None</span>
          <span><i style="background:rgba(139,92,246,0.3)"></i>Light</span>
          <span><i style="background:rgba(34,211,238,0.55)"></i>Active</span>
          <span><i style="background:rgba(34,211,238,0.85)"></i>Strong</span>
        </div>
      </section>
    </div>

    <section class="section">
      <div class="section-head">
        <div><div class="eyebrow">Saved for later</div><h2 class="section-title">Bookmarked questions</h2><div class="section-sub">Your personal shortlist.</div></div>
        <a class="section-link" href="#/questions?bookmarked=1">Open in question bank ${icon('arrowRight')}</a>
      </div>
      <div class="glass panel" id="progress-bookmarks"><p class="muted small">Loading bookmarks…</p></div>
    </section>

    <section class="section">
      <div class="section-head">
        <div><div class="eyebrow">Practice history</div><h2 class="section-title">Exam attempts</h2><div class="section-sub">Objective scoring is automatic for MCQ and assertion-reason questions.</div></div>
        <a class="section-link" href="#/exam">Start a new exam ${icon('arrowRight')}</a>
      </div>
      <div id="progress-exams"><p class="muted small">Loading exam history…</p></div>
    </section>

    <section class="section">
      <div class="glass panel">
        <div class="panel-head"><div><div class="panel-title" style="color:var(--red)">Reset local data</div><div class="panel-sub">Clears completion and bookmarks for this browser. Exam history is kept.</div></div></div>
        <button class="btn btn-danger btn-sm" id="progress-reset">${icon('trash')} Reset progress</button>
        <p class="faint small" style="margin-top:12px">Your data lives only in this browser's local storage. Clearing site data or using a different browser starts a fresh profile.</p>
      </div>
    </section>
  </div>`;

  const ring = app.querySelector('#coverage-ring');
  const value = app.querySelector('#coverage-value');
  const headline = app.querySelector('#progress-headline');
  const sub = app.querySelector('#progress-sub');
  const metrics = app.querySelector('#progress-metrics');
  const chaptersWrap = app.querySelector('#progress-chapters');
  const heatWrap = app.querySelector('#progress-heatmap');
  const streakChip = app.querySelector('#activity-streak');
  const bookmarksWrap = app.querySelector('#progress-bookmarks');
  const examsWrap = app.querySelector('#progress-exams');

  let currentStats = null;
  let currentProgress = {};

  try {
    const [progRes, examsRes, bookmarksRes] = await Promise.all([
      api.progress(),
      api.examHistory(),
      api.questions({ stream: state.stream, bookmarked: '1', limit: 8, sort: 'newest' }),
    ]);

    currentStats = progRes.stats;
    currentProgress = progRes.progress;
    state.progress = currentProgress;
    state.stats = currentStats;

    const percent = currentStats.percent || 0;
    ring.setAttribute('style', `--p:${Math.min(100, Math.max(0, percent))}`);
    value.innerHTML = `${Math.round(percent)}<small>%</small>`;
    headline.textContent = percent >= 80 ? 'You are close to full coverage.' : percent >= 40 ? 'Momentum is building.' : percent > 0 ? 'A solid start.' : 'Your first question is waiting.';
    sub.textContent = `${fmt(currentStats.completed)} of ${fmt(currentStats.total)} questions complete · ${fmt(currentStats.bookmarked)} bookmarked · ${fmt(currentStats.examsTaken)} exams taken.`;

    metrics.innerHTML = `
      <div class="progress-metric"><b>${fmt(currentStats.completed)}</b><span>Completed</span></div>
      <div class="progress-metric"><b>${fmt(currentStats.bookmarked)}</b><span>Bookmarked</span></div>
      <div class="progress-metric"><b>${fmt(currentStats.streak)}</b><span>Day streak</span></div>
      <div class="progress-metric"><b>${fmt(currentStats.examsTaken)}</b><span>Exams taken</span></div>`;

    chaptersWrap.innerHTML = (currentStats.byChapter || []).map(c => `
      <div class="progress-row">
        <div class="progress-row-name"><span class="dot" style="--c:${c.color}"></span>${esc(c.shortName)}</div>
        <div class="progress-track"><span style="width:${c.percent}%;--c:${c.color}"></span></div>
        <div class="progress-pct">${c.completed}/${c.total}</div>
      </div>`).join('');

    heatWrap.innerHTML = heatmap(currentStats.activity || []);
    streakChip.textContent = `${currentStats.streak} day streak`;

    renderBookmarks(bookmarksRes.questions || [], bookmarksRes.total || 0);
    renderExams(examsRes.exams || []);
  } catch (err) {
    headline.textContent = 'Could not load your progress';
    sub.textContent = err.message;
    chaptersWrap.innerHTML = `<div class="error-state"><h2>Data unavailable</h2><p>${esc(err.message)}</p><button class="btn btn-primary" data-retry>Try again</button></div>`;
    chaptersWrap.querySelector('[data-retry]')?.addEventListener('click', () => render(app));
  }

  function renderBookmarks(questions, total) {
    if (!questions.length) {
      bookmarksWrap.innerHTML = `<div class="empty" style="padding:26px 18px">
        <div class="empty-icon">${icon('bookmark')}</div>
        <h3>No bookmarks yet</h3>
        <p>Tap the bookmark icon on any question card to save it here.</p>
        <a class="btn btn-primary btn-sm" href="#/questions">Browse questions</a>
      </div>`;
      return;
    }
    bookmarksWrap.innerHTML = `<div class="rank-list">
      ${questions.map(q => `<div class="rank-row" data-open-question="${esc(q.id)}" tabindex="0" role="button">
        <div class="rank-no" style="font-size:12px;color:var(--amber)">${icon('bookmark')}</div>
        <div class="rank-main">
          <div class="rank-title">${esc(q.question)}</div>
          <div class="rank-sub"><span>${esc(q.chapterShort)}</span><span>${q.marks}m</span><span>${esc(q.format)}</span><span>${esc(q.paperLabel)}</span></div>
        </div>
        <div class="rank-score"><b>${Math.round(q.predictionScore)}</b><span>likely</span></div>
      </div>`).join('')}
    </div>
    ${total > questions.length ? `<p class="faint small" style="margin-top:10px">+ ${total - questions.length} more in the question bank.</p>` : ''}`;
  }

  function renderExams(exams) {
    if (!exams.length) {
      examsWrap.innerHTML = `<div class="glass panel empty" style="padding:26px 18px">
        <div class="empty-icon">${icon('clock')}</div>
        <h3>No exams yet</h3>
        <p>A 15-minute quick exam is a low-pressure way to start.</p>
        <a class="btn btn-primary btn-sm" href="#/exam">Start exam mode</a>
      </div>`;
      return;
    }
    examsWrap.innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>Exam</th><th>Status</th><th>Objective</th><th>Subjective</th><th>Started</th><th></th></tr></thead>
      <tbody>
        ${exams.map(e => {
          const score = e.objective_max ? `${fmt(e.objective_score)} / ${fmt(e.objective_max)}` : '—';
          const subjective = e.subjective_max ? `${fmt(e.subjective_attempted)} attempted / ${fmt(e.subjective_max)} marks` : '—';
          return `<tr>
            <td><strong>${esc(modeLabel(e.mode))}</strong><div class="faint" style="font-size:9px">${esc(e.stream)} · ${e.duration_minutes} min</div></td>
            <td><span class="chip ${e.status === 'submitted' ? 'green' : 'amber'}">${esc(e.status)}</span></td>
            <td><b>${score}</b></td>
            <td>${subjective}</td>
            <td>${esc(timeAgo(e.started_at))}</td>
            <td>${e.status === 'submitted' ? `<a class="table-link" href="#/exam/${esc(e.id)}">Review</a>` : `<a class="table-link" href="#/exam/${esc(e.id)}">Resume</a>`}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table></div>`;
  }

  app.querySelector('#progress-export').addEventListener('click', () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      stream: state.stream,
      stats: currentStats,
      progress: currentProgress,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mathpulse-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('Export ready', 'Your progress JSON has been downloaded.', 'success');
  });

  app.querySelector('#progress-reset').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Reset all progress?',
      message: 'This clears every completion and bookmark stored in this browser. Exam history is kept. This cannot be undone.',
      confirmLabel: 'Reset progress',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.resetProgress();
      state.progress = {};
      await refreshStats();
      toast('Progress reset', 'Completion and bookmarks have been cleared.', 'success');
      render(app);
    } catch (err) {
      toast('Could not reset progress', err.message, 'error');
    }
  });
}

function modeLabel(mode) {
  return {
    quick: 'Quick 15',
    half: 'Half paper',
    full: 'Full paper',
    predicted: 'Predicted paper',
  }[mode] || mode;
}
