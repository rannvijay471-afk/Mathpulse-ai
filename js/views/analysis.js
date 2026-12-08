/* PYQ Analysis */

import { api } from '../api.js';
import { state } from '../store.js';
import {
  esc, icon, fmt, columnChart, donutChart, chapterColor, emptyState,
} from '../ui.js';

export async function render(app) {
  const [powerRes, papersRes, rankRes] = await Promise.all([
    api.chapterPower(state.stream),
    api.papers(),
    api.rankings({ category: 'important', stream: state.stream, limit: 100 }),
  ]);

  const power = powerRes.chapters;
  const papers = papersRes.papers.filter(p => p.stream === state.stream);
  const concepts = [...rankRes.questions]
    .sort((a, b) => (b.conceptBoardOccurrences - a.conceptBoardOccurrences) || (b.conceptTotalMarks - a.conceptTotalMarks))
    .slice(0, 16);

  const meta = state.meta || {};
  const byYear = meta.byYear || {};
  const yearData = Object.entries(byYear).map(([year, count]) => ({
    label: year === '2026' ? '2026 SQP' : year,
    value: count,
  }));

  const formatCounts = meta.formats || {};
  const formatColors = {
    'MCQ': '#8b5cf6', 'Assertion-Reason': '#6366f1', 'Very Short Answer': '#22d3ee',
    'Short Answer': '#34d399', 'Long Answer': '#fbbf24', 'Case Study': '#fb7185',
  };
  const formatSegments = Object.entries(formatCounts).map(([k, v]) => ({ label: k, value: v, color: formatColors[k] || '#8b5cf6' }));

  app.innerHTML = `<div class="view">
    <div class="page-head">
      <div>
        <div class="eyebrow">Previous-year intelligence</div>
        <h1 class="page-title">What the papers <span class="gradient-text">keep asking.</span></h1>
        <p class="page-sub">A transparent breakdown of the official CBSE papers indexed in MATHPULSE AI: year coverage, chapter load, concept recurrence and the exact sources behind every claim.</p>
      </div>
      <div class="page-actions">
        <a class="btn btn-sm" href="#/predictions">${icon('sparkles')} Predictions</a>
        <a class="btn btn-sm btn-primary" href="#/important">${icon('star')} Most important</a>
      </div>
    </div>

    <div class="stat-grid">
      ${stat('layers', 'Papers indexed', fmt(meta.papers || 8), '4 Standard + 4 Basic')}
      ${stat('list', 'Questions parsed', fmt(meta.totalQuestions || 352), 'Board PYQs + official SQPs')}
      ${stat('database', 'Board PYQs', fmt(meta.boardQuestions || 264), '2023, 2024 and 2025 sessions')}
      ${stat('target', 'Concepts tracked', fmt(meta.concepts || 60), 'Recurrence measured by concept key')}
    </div>

    <div class="grid grid-2 section">
      <section class="glass panel">
        <div class="panel-head"><div><div class="panel-title">Questions by year</div><div class="panel-sub">Each year has one Standard and one Basic paper; 2026 is the official sample paper.</div></div><span class="chip ghost">${esc(state.stream)} stream view</span></div>
        ${columnChart(yearData, { height: 230 })}
        <div class="legend"><span><i style="background:linear-gradient(180deg,#a78bfa,#6366f1)"></i>Questions in the dataset</span></div>
      </section>

      <section class="glass panel">
        <div class="panel-head"><div><div class="panel-title">Format mix</div><div class="panel-sub">How the bank is distributed across CBSE question formats.</div></div></div>
        <div class="donut-wrap">
          ${donutChart(formatSegments, fmt(meta.totalQuestions || 352), 'questions', 156)}
          <div class="donut-legend">
            ${formatSegments.map(s => `<span><i style="background:${s.color}"></i>${esc(s.label)} <b style="color:var(--text);margin-left:auto">${s.value}</b></span>`).join('')}
          </div>
        </div>
      </section>
    </div>

    <section class="section">
      <div class="section-head">
        <div><div class="eyebrow">Chapter load</div><h2 class="section-title">Where the marks live</h2><div class="section-sub">Unit weightage is official; web patterns are chapter-level and dated.</div></div>
        <a class="section-link" href="#/chapters">Explore chapters ${icon('arrowRight')}</a>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Chapter</th><th>Unit</th><th>Unit marks</th><th>Questions</th><th>Web patterns</th><th>Avg prediction</th><th>Power</th></tr></thead>
          <tbody>
            ${power.map(c => `<tr>
              <td><strong style="display:flex;align-items:center;gap:7px"><span style="width:6px;height:6px;border-radius:2px;background:${c.color};display:inline-block"></span>${esc(c.shortName)}</strong></td>
              <td>${esc(c.unit)}</td>
              <td><b>${c.unitMarks}</b></td>
              <td>${c.questionCount}</td>
              <td>${c.repeatedPatterns}</td>
              <td><div class="cell-bar"><div class="bar"><span style="width:${c.avgPrediction}%"></span></div><b>${c.avgPrediction}</b></div></td>
              <td><b>${c.power}</b></td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div><div class="eyebrow">Recurrence</div><h2 class="section-title">Concepts that keep returning</h2><div class="section-sub">One representative question per concept. “Board sessions” counts the distinct board years in this dataset.</div></div>
        <a class="section-link" href="#/important">Rank by importance ${icon('arrowRight')}</a>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Concept</th><th>Chapter</th><th>Board sessions</th><th>Years</th><th>Total marks</th><th>Representative question</th></tr></thead>
          <tbody>
            ${concepts.length ? concepts.map(q => `<tr>
              <td><strong>${esc(humanize(q.conceptKey))}</strong></td>
              <td>${esc(q.chapterShort)}</td>
              <td><b>${q.conceptBoardOccurrences}</b></td>
              <td>${(q.conceptYears || []).join(', ') || 'Sample only'}</td>
              <td>${q.conceptTotalMarks}</td>
              <td><button class="table-link" style="background:none;border:0;padding:0;text-align:left" data-open-question="${esc(q.id)}">${esc(q.question.slice(0, 82))}${q.question.length > 82 ? '…' : ''}</button></td>
            </tr>`).join('') : '<tr><td colspan="6">No concept data yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div><div class="eyebrow">Provenance</div><h2 class="section-title">Papers in this dataset</h2><div class="section-sub">Every question links back to an official CBSE paper and a public transcription.</div></div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Paper</th><th>Stream</th><th>Set</th><th>Questions</th><th>Marks</th><th>Official source</th><th>Transcription</th></tr></thead>
          <tbody>
            ${papers.length ? papers.map(p => `<tr>
              <td><strong>${esc(p.label)}</strong><div class="faint" style="font-size:9px;margin-top:2px">${p.isSample ? 'Official sample paper' : 'Official board paper'}</div></td>
              <td>${esc(p.stream)}</td>
              <td>${esc(p.set)}</td>
              <td>${p.count}</td>
              <td>${p.marks}</td>
              <td><a class="table-link" href="${esc(p.sourceUrl)}" target="_blank" rel="noopener noreferrer">CBSE PDF/zip</a></td>
              <td><a class="table-link" href="${esc(p.transcriptionUrl)}" target="_blank" rel="noopener noreferrer">Worked transcription</a></td>
            </tr>`).join('') : '<tr><td colspan="7">No paper data.</td></tr>'}
          </tbody>
        </table>
      </div>
      <div class="callout" style="margin-top:14px">${icon('info')}<div><b>About the 2023 paper:</b> the official CBSE PDF is a scanned document, so the text layer is not machine-readable. MATHPULSE uses the official paper as provenance and a public transcription for the question text and worked solutions. The 2025-26 sample papers include official marking schemes.</div></div>
    </section>

    <section class="section">
      <div class="section-head"><div><div class="eyebrow">Method</div><h2 class="section-title">How these numbers are produced</h2></div></div>
      <div class="grid grid-3">
        ${methodCard('shield', 'Official first', 'Question text comes from CBSE board papers and official sample papers. Web research is only used for the separate web-repetition signal.')}
        ${methodCard('chart', 'Concept recurrence', 'Questions are grouped by a hand-checked concept key. A concept scores higher when it appears in more distinct board sessions and carries more marks.')}
        ${methodCard('info', 'No invented counts', 'The web snapshot stores the actual result URLs. Chapter-level pattern counts come from the pages’ own analysis, not from a guessed number.')}
      </div>
    </section>
  </div>`;
}

function stat(iconName, label, value, sub) {
  return `<div class="stat-card"><div class="stat-icon">${icon(iconName)}</div><div class="stat-value">${esc(value)}</div><div class="stat-label">${esc(label)}</div><div class="stat-trend neutral">${esc(sub)}</div></div>`;
}

function methodCard(iconName, title, text) {
  return `<div class="glass panel"><div class="stat-icon">${icon(iconName)}</div><div class="panel-title">${esc(title)}</div><p class="small muted" style="margin-top:7px;line-height:1.6">${esc(text)}</p></div>`;
}

function humanize(key) {
  return String(key || '').replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase());
}
