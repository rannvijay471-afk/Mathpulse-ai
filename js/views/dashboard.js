/* Dashboard */

import { api } from '../api.js';
import { state } from '../store.js';
import {
  esc, icon, fmt, questionCard, scoreGrid, findOnlineUrl, ringStyle, chapterColor,
  navigate, timeAgo,
} from '../ui.js';

export async function render(app) {
  const [qotdRes, predsRes, powerRes] = await Promise.all([
    api.qotd(state.stream),
    api.predictions({ stream: state.stream, limit: 6 }),
    api.chapterPower(state.stream),
  ]);

  const q = qotdRes.question;
  const preds = predsRes.questions.slice(0, 5);
  const power = powerRes.chapters.slice(0, 6);
  const stats = state.stats || {};
  const meta = state.meta || {};
  const coverage = stats.percent ?? 0;
  const color = q ? chapterColor(state.chapters, q.chapterId) : '#8b5cf6';

  app.innerHTML = `<div class="view">
    <section class="hero">
      <div class="hero-copy">
        <span class="eyebrow">CBSE Class 10 · Mathematics · ${esc(state.stream)}</span>
        <h1 class="hero-title">Predict the questions that <span class="gradient-text">actually matter.</span></h1>
        <p class="hero-sub">MATHPULSE AI ranks every question using <strong>official CBSE papers</strong>, syllabus weightage, concept recurrence and a dated web snapshot — then turns that into a practice plan you can finish.</p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" href="#/questions">${icon('zap')} Explore ${fmt(meta.totalQuestions || 352)} questions</a>
          <a class="btn btn-lg" href="#/exam">${icon('clock')} Start a 15-min exam</a>
        </div>
        <div class="hero-meta">
          <span class="chip green">${icon('shield')} Official papers only</span>
          <span class="chip cyan">${icon('database')} ${fmt(meta.boardQuestions || 264)} board PYQs</span>
          <span class="chip violet">${icon('sparkles')} Transparent model</span>
          <span class="chip ghost">${icon('calendar')} Snapshot ${esc(meta.generated || '')}</span>
        </div>
      </div>
      <div class="hero-visual">
        <div class="ring-wrap">
          <div class="ring" ${ringStyle(coverage)}>
            <div class="ring-core">
              <div class="ring-value">${Math.round(coverage)}<small>%</small></div>
              <div class="ring-label">Syllabus coverage</div>
            </div>
          </div>
        </div>
        <div class="hero-mini-grid">
          <div class="hero-mini"><strong>${fmt(stats.completed || 0)}</strong><span>Completed</span></div>
          <div class="hero-mini"><strong>${fmt(stats.streak || 0)}d</strong><span>Study streak</span></div>
          <div class="hero-mini"><strong>${fmt(meta.papers || 8)}</strong><span>Papers indexed</span></div>
          <div class="hero-mini"><strong>${fmt(meta.concepts || 60)}</strong><span>Concepts tracked</span></div>
        </div>
      </div>
    </section>

    <div class="stat-grid section">
      ${statCard('list', 'Verified questions', fmt(meta.totalQuestions || 352), 'Board PYQs + official sample papers', 'var(--violet)')}
      ${statCard('layers', 'Chapters covered', '14 / 14', 'Complete CBSE Class 10 Maths syllabus', 'var(--cyan)')}
      ${statCard('search', 'Web sources', fmt(meta.webSources || 68), 'Dated, chapter-level research snapshot', 'var(--blue)')}
      ${statCard('target', 'Your coverage', `${Math.round(coverage)}%`, `${fmt(stats.completed || 0)} of ${fmt(meta.totalQuestions || 352)} questions complete`, 'var(--green)')}
    </div>

    <section class="section">
      <div class="section-head">
        <div><div class="eyebrow">Daily pulse</div><h2 class="section-title">Question of the day</h2><div class="section-sub">A high-signal question chosen from the prediction pool.</div></div>
        <a class="section-link" href="#/predictions">See all predictions ${icon('arrowRight')}</a>
      </div>
      ${q ? `<div class="qotd">
        <div class="qotd-head">
          <div class="qotd-label"><span class="spark">${icon('sparkles')}</span> ${esc(q.chapterShort)} · ${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}</div>
          <span class="chip ${q.confidence === 'High' ? 'green' : q.confidence === 'Medium' ? 'amber' : 'ghost'}">${esc(q.confidence)} confidence</span>
        </div>
        <div class="qotd-text">${esc(q.question)}</div>
        ${q.subparts?.length ? `<ul class="detail-subparts" style="margin-top:10px">${q.subparts.slice(0, 3).map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
        ${scoreGrid(q)}
        <div class="qotd-actions">
          <button class="btn btn-primary btn-sm" data-action="solution" data-qid="${esc(q.id)}">${icon('eye')} View solution</button>
          <button class="q-done-toggle ${q.progress?.completed ? 'on' : ''}" data-action="toggle-done" data-qid="${esc(q.id)}"><span class="box">${icon('check')}</span><span class="done-label">${q.progress?.completed ? 'Completed' : 'Mark complete'}</span></button>
          <a class="btn btn-sm btn-ghost" href="${findOnlineUrl(q)}" target="_blank" rel="noopener noreferrer">${icon('external')} Find online</a>
          <span class="chip ghost">${icon('calendar')} ${esc(q.paperLabel)}</span>
        </div>
      </div>` : ''}
    </section>

    <div class="grid grid-2 section">
      <section class="glass panel">
        <div class="panel-head">
          <div><div class="panel-title">Top predictions right now</div><div class="panel-sub">One representative question per concept, ranked by the model.</div></div>
          <a class="section-link" href="#/predictions">Open ${icon('arrowRight')}</a>
        </div>
        <div class="rank-list">
          ${preds.map((p, i) => `<div class="rank-row" data-open-question="${esc(p.id)}" tabindex="0" role="button">
            <div class="rank-no">${i + 1}</div>
            <div class="rank-main">
              <div class="rank-title">${esc(p.question)}</div>
              <div class="rank-sub"><span>${esc(p.chapterShort)}</span><span>${p.marks}m</span><span>${esc(p.format)}</span></div>
            </div>
            <div class="rank-score"><b>${Math.round(p.predictionScore)}</b><span>likely</span></div>
          </div>`).join('')}
        </div>
      </section>

      <section class="glass panel">
        <div class="panel-head">
          <div><div class="panel-title">Chapter power ranking</div><div class="panel-sub">Syllabus weight + question share + web repetition.</div></div>
          <a class="section-link" href="#/chapters">All 14 ${icon('arrowRight')}</a>
        </div>
        <div class="rank-list">
          ${power.map((c, i) => `<div class="rank-row" data-chapter-link="${esc(c.id)}" tabindex="0" role="button">
            <div class="rank-no">${i + 1}</div>
            <div class="rank-main">
              <div class="rank-title" style="display:flex;align-items:center;gap:7px"><span style="width:6px;height:6px;border-radius:2px;background:${c.color};display:inline-block"></span>${esc(c.shortName)}</div>
              <div class="rank-sub"><span>${esc(c.unit)}</span><span>${c.unitMarks} marks</span><span>${c.questionCount} questions</span></div>
            </div>
            <div class="rank-score"><b>${c.power}</b><span>power</span></div>
          </div>`).join('')}
        </div>
      </section>
    </div>

    <section class="section">
      <div class="section-head">
        <div><div class="eyebrow">Make it stick</div><h2 class="section-title">Your next best moves</h2><div class="section-sub">Short, focused actions that move coverage and retention.</div></div>
      </div>
      <div class="grid grid-4">
        ${quickCard('refresh', 'Smart revision', 'A balanced set of high-importance questions you have not completed yet.', '#/revision', 'var(--violet)')}
        ${quickCard('clock', 'Exam mode', 'Timed quick, half, full or predicted papers with objective scoring.', '#/exam', 'var(--cyan)')}
        ${quickCard('function', 'Formula sheet', 'Every formula from all 14 chapters, searchable and printable.', '#/formulas', 'var(--amber)')}
        ${quickCard('activity', 'My progress', 'Coverage by chapter, bookmarks, exam history and study streak.', '#/progress', 'var(--green)')}
      </div>
    </section>

    <section class="glass panel section">
      <div class="panel-head">
        <div><div class="panel-title">How the prediction engine works</div><div class="panel-sub">Transparent inputs. No leaked papers. No certainty claims.</div></div>
        <span class="chip cyan">${icon('shield')} Model v1</span>
      </div>
      <div class="model-card">
        <div class="model-weights">
          ${weightRow('Importance', 40)}
          ${weightRow('PYQ recurrence', 35)}
          ${weightRow('Recency', 15)}
          ${weightRow('Format slot', 10)}
        </div>
        <div>
          <p class="muted small" style="line-height:1.65">Each question gets four independent scores. <b>Most Repeated on Web</b> uses a dated chapter-level research snapshot. <b>Most Repeated in PYQs</b> counts concept recurrence across included board sessions. <b>Most Important</b> blends syllabus unit weightage, concept frequency and marks. <b>Most Likely This Year</b> combines all of it with recency and the exam's format slots.</p>
          <div class="callout" style="margin-top:12px">${icon('info')}<div><b>Read this before you revise:</b> a high score means the concept is well represented in official papers and syllabus weightage. It is not a guarantee, a leak, or a CBSE prediction. Always cover the full syllabus.</div></div>
          <div class="kpi-strip" style="margin-top:12px">
            <span class="kpi">Web snapshot <b>${esc(state.research?.snapshot || meta.generated || '—')}</b></span>
            <span class="kpi">Sources <b>${fmt(state.research?.sourceCount || meta.webSources || 0)}</b></span>
            <span class="kpi">Live AI research <b>${state.research?.configured ? 'configured' : 'not configured'}</b></span>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><div><div class="eyebrow">Coverage</div><h2 class="section-title">Chapter momentum</h2><div class="section-sub">Where you have practised, and where the paper is heaviest.</div></div><a class="section-link" href="#/progress">Full progress ${icon('arrowRight')}</a></div>
      <div class="glass panel">
        ${(stats.byChapter || []).slice(0, 8).map(c => `<div class="progress-row">
          <div class="progress-row-name"><span class="dot" style="--c:${c.color}"></span>${esc(c.shortName)}</div>
          <div class="progress-track"><span style="width:${c.percent}%;--c:${c.color}"></span></div>
          <div class="progress-pct">${c.completed}/${c.total}</div>
        </div>`).join('')}
      </div>
    </section>
  </div>`;

  // chapter link rows
  app.querySelectorAll('[data-chapter-link]').forEach(el => {
    el.addEventListener('click', () => navigate('/chapters/' + el.dataset.chapterLink));
    el.addEventListener('keydown', e => { if (e.key === 'Enter') navigate('/chapters/' + el.dataset.chapterLink); });
  });
}

function statCard(iconName, label, value, sub, accent) {
  return `<div class="stat-card" style="--accent:${accent}">
    <div class="stat-icon" style="color:${accent};background:${accent}18">${icon(iconName)}</div>
    <div class="stat-value">${esc(value)}</div>
    <div class="stat-label">${esc(label)}</div>
    <div class="stat-trend neutral">${esc(sub)}</div>
  </div>`;
}

function quickCard(iconName, title, text, href, color) {
  return `<a class="glass panel quick-card" href="${href}">
    <div class="stat-icon" style="color:${color};background:${color}16">${icon(iconName)}</div>
    <div class="panel-title">${esc(title)}</div>
    <p class="small muted" style="margin-top:6px;line-height:1.55">${esc(text)}</p>
    <span class="section-link" style="margin-top:12px">Open ${icon('arrowRight')}</span>
  </a>`;
}

function weightRow(label, value) {
  return `<div class="model-weight"><span>${esc(label)}</span><div class="track"><span style="width:${value}%"></span></div><b>${value}%</b></div>`;
}
