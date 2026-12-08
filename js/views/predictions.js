/* AI Predictions */

import { api } from '../api.js';
import { state } from '../store.js';
import {
  esc, icon, fmt, questionCard, chapterColor, skeletonList, toast, timeAgo, dateLabel,
} from '../ui.js';

export async function render(app) {
  const chapters = state.chapters || [];
  let limit = 20;

  app.innerHTML = `<div class="view">
    <div class="page-head">
      <div>
        <div class="eyebrow">Prediction model v1</div>
        <h1 class="page-title">A ranked guess, <span class="gradient-text">with the maths shown.</span></h1>
        <p class="page-sub">Every score is built from documented inputs. No leaked papers, no hidden model, no certainty claims. Use it to prioritise revision, then cover the full syllabus anyway.</p>
      </div>
      <div class="page-actions">
        <a class="btn btn-sm" href="#/important">${icon('star')} All rankings</a>
        <a class="btn btn-sm btn-primary" href="#/exam">${icon('clock')} Test yourself</a>
      </div>
    </div>

    <section class="glass panel">
      <div class="panel-head">
        <div><div class="panel-title">Model card</div><div class="panel-sub" id="model-name">Transparent weighted heuristic</div></div>
        <span class="chip cyan">${icon('shield')} No keys required</span>
      </div>
      <div class="model-card">
        <div class="model-weights" id="model-weights"></div>
        <div id="model-copy"></div>
      </div>
    </section>

    <div class="toolbar section">
      <div class="toolbar-left">
        <span class="result-count" id="pred-count">Loading predictions…</span>
      </div>
      <div class="toolbar-right">
        <span class="chip ghost">${esc(state.stream)} stream</span>
        <button class="btn btn-sm" id="pred-more">Show more</button>
      </div>
    </div>

    <div id="pred-list">${skeletonList(6)}</div>

    <div class="grid grid-2 section">
      <section class="glass panel">
        <div class="panel-head">
          <div><div class="panel-title">Research snapshot</div><div class="panel-sub">What the web signal is — and is not.</div></div>
          <button class="btn btn-sm" id="research-refresh">${icon('refresh')} Refresh</button>
        </div>
        <div id="research-body"><div class="skeleton sk-line" style="width:60%"></div><div class="skeleton sk-line" style="width:90%"></div></div>
      </section>

      <section class="glass panel">
        <div class="panel-head"><div><div class="panel-title">Limitations</div><div class="panel-sub">Read before you trust a rank.</div></div></div>
        <div id="model-limits"></div>
      </section>
    </div>

    <section class="section">
      <div class="section-head"><div><div class="eyebrow">Inputs</div><h2 class="section-title">What feeds the model</h2><div class="section-sub">Each input is either official, measured from the dataset, or a dated snapshot.</div></div></div>
      <div class="grid grid-3" id="model-inputs"></div>
    </section>
  </div>`;

  const listWrap = app.querySelector('#pred-list');
  const countEl = app.querySelector('#pred-count');
  const moreBtn = app.querySelector('#pred-more');
  let seq = 0;
  let total = 0;

  async function load() {
    const my = ++seq;
    listWrap.innerHTML = skeletonList(6);
    try {
      const res = await api.predictions({ stream: state.stream, limit });
      if (my !== seq) return;
      total = res.total;
      countEl.innerHTML = `<b>${fmt(res.total)}</b> concepts scored · showing ${res.questions.length}`;
      moreBtn.hidden = res.questions.length >= total;
      listWrap.innerHTML = res.questions.length
        ? `<div class="q-list">${res.questions.map(q => questionCard(q, {
            rank: q.rank,
            color: chapterColor(chapters, q.chapterId),
          })).join('')}</div>`
        : '<div class="empty"><h3>No predictions yet</h3><p>Try switching the stream.</p></div>';
    } catch (err) {
      if (my !== seq) return;
      listWrap.innerHTML = `<div class="error-state"><h2>Could not load predictions</h2><p>${esc(err.message)}</p><button class="btn btn-primary" data-retry>Try again</button></div>`;
      listWrap.querySelector('[data-retry]')?.addEventListener('click', load);
    }
  }

  moreBtn.addEventListener('click', () => { limit = Math.min(60, limit + 20); load(); });

  app.querySelector('#research-refresh').addEventListener('click', async () => {
    const btn = app.querySelector('#research-refresh');
    btn.disabled = true;
    try {
      const res = await api.refreshResearch();
      toast(res.refreshed ? 'Research refreshed' : 'Snapshot is already current', res.message, res.refreshed ? 'success' : 'info', 6000);
      await loadResearch();
    } catch (err) {
      toast('Could not refresh research', err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });

  async function loadModel() {
    try {
      const model = await api.model();
      app.querySelector('#model-name').textContent = model.name;
      const w = model.weights || {};
      app.querySelector('#model-weights').innerHTML = Object.entries(w).map(([k, v]) => `
        <div class="model-weight"><span>${esc(label(k))}</span><div class="track"><span style="width:${Math.round(v * 100)}%"></span></div><b>${Math.round(v * 100)}%</b></div>`).join('');
      app.querySelector('#model-copy').innerHTML = `
        <p class="muted small" style="line-height:1.65">Prediction = <b>0.40 × importance + 0.35 × PYQ recurrence + 0.15 × recency + 0.10 × format slot</b>. Importance itself is <b>0.45 × syllabus chapter weight + 0.30 × concept frequency + 0.25 × marks weight</b>.</p>
        <div class="kpi-strip" style="margin-top:12px">
          <span class="kpi">Recency <b>${esc(model.recencyRule || '—')}</b></span>
          <span class="kpi">Snapshot <b>${esc(state.research?.snapshot || state.meta?.generated || '—')}</b></span>
        </div>`;
      app.querySelector('#model-limits').innerHTML = (model.limitations || []).map(l => `
        <div class="disclaimer" style="margin-bottom:10px">${icon('alert')}<span>${esc(l)}</span></div>`).join('');
      app.querySelector('#model-inputs').innerHTML = (model.inputs || []).map((input, i) => `
        <div class="glass panel">
          <div class="stat-icon">${icon(['shield', 'database', 'chart', 'target', 'search'][i % 5])}</div>
          <div class="panel-title" style="font-size:13px">Input ${i + 1}</div>
          <p class="small muted" style="margin-top:6px;line-height:1.55">${esc(input)}</p>
        </div>`).join('');
    } catch {
      app.querySelector('#model-limits').innerHTML = '<p class="muted small">Model card unavailable.</p>';
    }
  }

  async function loadResearch() {
    const body = app.querySelector('#research-body');
    try {
      const r = await api.research();
      state.research = r;
      body.innerHTML = `
        <div class="kpi-strip" style="margin-bottom:12px">
          <span class="kpi">Snapshot <b>${esc(r.snapshot || '—')}</b></span>
          <span class="kpi">Sources <b>${fmt(r.sourceCount || 0)}</b></span>
          <span class="kpi">Live AI <b>${esc(r.liveResearch || 'not configured')}</b></span>
        </div>
        <p class="small muted" style="line-height:1.6">${esc(r.note || '')}</p>
        <div class="evidence-list" style="margin-top:12px">
          ${(r.sources || []).slice(0, 8).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${icon('external')} ${esc(s.title)}<span class="domain">${esc(s.domain || '')}</span></a>`).join('')}
        </div>
        ${(r.sources || []).length > 8 ? `<p class="faint small" style="margin-top:8px">+ ${r.sources.length - 8} more sources across the 14 chapters.</p>` : ''}`;
    } catch (err) {
      body.innerHTML = `<p class="muted small">Research status unavailable: ${esc(err.message)}</p>`;
    }
  }

  await Promise.all([load(), loadModel(), loadResearch()]);
}

function label(key) {
  return {
    importance: 'Importance',
    pyq: 'PYQ recurrence',
    recency: 'Recency',
    slot: 'Format slot',
    chapterWeight: 'Chapter weight',
    conceptFrequency: 'Concept frequency',
    marksWeight: 'Marks weight',
  }[key] || key;
}
