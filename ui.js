/* MATHPULSE AI — UI helpers and shared components */

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function fmt(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return new Intl.NumberFormat('en-IN').format(Number(n));
}

export function pct(n, digits = 0) {
  const v = Number(n) || 0;
  return `${v.toFixed(digits)}%`;
}

export function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

const ICONS = {
  dashboard: '<rect x="3.5" y="3.5" width="7" height="7" rx="2" stroke="currentColor" stroke-width="1.7"/><rect x="13.5" y="3.5" width="7" height="7" rx="2" stroke="currentColor" stroke-width="1.7"/><rect x="3.5" y="13.5" width="7" height="7" rx="2" stroke="currentColor" stroke-width="1.7"/><rect x="13.5" y="13.5" width="7" height="7" rx="2" stroke="currentColor" stroke-width="1.7"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="4" cy="6" r="1.2" fill="currentColor"/><circle cx="4" cy="12" r="1.2" fill="currentColor"/><circle cx="4" cy="18" r="1.2" fill="currentColor"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  star: '<path d="m12 3 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.4 6.7 19.2l1.1-5.9L3.5 9.2l5.9-.8L12 3Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  sparkles: '<path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m18.5 14 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" fill="currentColor"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" stroke="currentColor" stroke-width="1.7"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  activity: '<path d="M3 12h4l2.5-7 4 14L16 12h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  function: '<path d="M8 4c-2 0-3 1-3 3v10c0 2-1 3-3 3M5 11h6M14 8l6 8M20 8l-6 8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  clock: '<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.7"/><path d="M12 7v5l3.5 2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.5 9A7 7 0 0 0 6 6.5L4 12M5.5 15A7 7 0 0 0 18 17.5L20 12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  search: '<circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.7"/><path d="m16 16 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  bookmark: '<path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  flag: '<path d="M5 21V4M5 4h11l-1.5 4L16 12H5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  check: '<path d="m5 12 4 4 10-10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  filter: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  chevronDown: '<path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  play: '<path d="M8 5.5v13l11-6.5-11-6.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  target: '<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="4.5" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  shield: '<path d="M12 3 5 6v5c0 4.4 2.9 7.9 7 9 4.1-1.1 7-4.6 7-9V6l-7-3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m9 12 2 2 4-4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  database: '<ellipse cx="12" cy="6" rx="8" ry="3" stroke="currentColor" stroke-width="1.7"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" stroke="currentColor" stroke-width="1.7"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.5" stroke="currentColor" stroke-width="1.7"/><path d="M8 3v4M16 3v4M3.5 10h17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  flame: '<path d="M12 3c1.8 3.4 4.5 5.2 4.5 8.6A4.5 4.5 0 0 1 12 16a4.5 4.5 0 0 1-4.5-4.4C7.5 8.2 10.2 6.4 12 3Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 21c-2.2 0-3.6-1.5-3.6-3.4 0-1.8 1.4-2.8 3.6-5 2.2 2.2 3.6 3.2 3.6 5C15.6 19.5 14.2 21 12 21Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 6H5v2a3 3 0 0 0 3 3M16 6h3v2a3 3 0 0 1-3 3M12 13v4M8 21h8M9 21v-4h6v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  bulb: '<path d="M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.8.6-1.5 1.6-1.5 2.5h-4c0-.9-.7-1.9-1.5-2.5Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" stroke="currentColor" stroke-width="1.7"/>',
  printer: '<path d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><rect x="7" y="14" width="10" height="7" rx="1" stroke="currentColor" stroke-width="1.7"/>',
  alert: '<path d="M12 4 2.8 20h18.4L12 4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 9v5M12 17.2v.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  info: '<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.7"/><path d="M12 11v5M12 7.8v.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.7"/>',
  brain: '<path d="M9.5 4A3.5 3.5 0 0 0 6 7.5 3.5 3.5 0 0 0 4.5 14 3.5 3.5 0 0 0 7 20a3.5 3.5 0 0 0 5-3V7a3 3 0 0 0-2.5-3Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M14.5 4A3.5 3.5 0 0 1 18 7.5 3.5 3.5 0 0 1 19.5 14 3.5 3.5 0 0 1 17 20a3.5 3.5 0 0 1-5-3V7a3 3 0 0 1 2.5-3Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  zap: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  pie: '<path d="M12 3v9h9A9 9 0 1 1 12 3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  grid: '<rect x="3.5" y="3.5" width="17" height="17" rx="3" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 9.5h17M9.5 3.5v17" stroke="currentColor" stroke-width="1.7"/>',
  user: '<circle cx="12" cy="8" r="4" stroke="currentColor" stroke-width="1.7"/><path d="M4 21a8 8 0 0 1 16 0" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  print: '<path d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><rect x="7" y="14" width="10" height="7" rx="1" stroke="currentColor" stroke-width="1.7"/>',
};

export function icon(name, cls = '') {
  const body = ICONS[name] || ICONS.info;
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${body}</svg>`;
}

export function chapterColor(chapters, id) {
  return chapters?.find(c => c.id === id)?.color || '#8b5cf6';
}

export function difficultyChip(d) {
  const cls = d === 'Easy' ? 'green' : d === 'Hard' ? 'red' : 'amber';
  return `<span class="chip ${cls}">${esc(d)}</span>`;
}

export function sourceChip(q) {
  return q.isSample
    ? `<span class="chip cyan">${icon('shield')} Official SQP</span>`
    : `<span class="chip violet">${icon('database')} Official PYQ</span>`;
}

export function figureHTML(q, opts = {}) {
  const files = q.figureFiles || [];
  if (!files.length) return '';
  const label = `Figure for ${q.paperLabel || 'CBSE paper'} question ${q.displayNo ?? ''}`.trim();
  return `<figure class="q-figure ${opts.compact ? 'compact' : ''}">
    ${files.map((f, i) => `
      <a class="q-figure-link" href="figures/${esc(f)}" target="_blank" rel="noopener noreferrer"
         aria-label="Open ${esc(label)}${files.length > 1 ? ` part ${i + 1}` : ''} in a new tab">
        <img src="figures/${esc(f)}" alt="${esc(label)}${files.length > 1 ? ` (part ${i + 1})` : ''}"
             loading="lazy" decoding="async">
      </a>`).join('')}
    <figcaption>Reproduced from the official CBSE paper PDF. Select the image to view it full size.</figcaption>
  </figure>`;
}

export function scoreGrid(q) {
  const items = [
    ['web', 'Web', q.webScore],
    ['pyq', 'PYQ', q.pyqScore],
    ['importance', 'Import.', q.importanceScore],
    ['likely', 'Likely', q.predictionScore],
  ];
  return `<div class="score-grid q-score-grid">${items.map(([cls, label, value]) => `
    <div class="score ${cls}">
      <div class="score-top"><span class="score-label">${label}</span><span class="score-value">${Math.round(value ?? 0)}</span></div>
      <div class="score-bar"><span style="width:${clamp(value ?? 0, 0, 100)}%"></span></div>
    </div>`).join('')}</div>`;
}

export function questionCard(q, opts = {}) {
  const done = !!q.progress?.completed;
  const bookmarked = !!q.progress?.bookmarked;
  const color = opts.color || '#8b5cf6';
  const rank = opts.rank;
  const subparts = (q.subparts || []).slice(0, 2);
  const more = (q.subparts || []).length - subparts.length;
  return `
  <article class="q-card ${done ? 'done' : ''}" data-qid="${esc(q.id)}" tabindex="0" aria-label="Question ${esc(q.displayNo)} from ${esc(q.chapter)}">
    <div class="q-top">
      <div class="q-badges">
        ${rank ? `<span class="q-rank ${rank <= 3 ? 'top' : ''}">#${rank}</span>` : ''}
        <span class="chip" style="color:${color};border-color:${color}44;background:${color}14">
          <span class="badge-dot" style="background:${color}"></span>${esc(q.chapterShort)}
        </span>
        <span class="chip">${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}</span>
        ${difficultyChip(q.difficulty)}
        <span class="chip ghost">${esc(q.format)}</span>
      </div>
      <div class="q-actions-mini">
        <button class="icon-btn sm ${bookmarked ? 'active' : ''}" data-action="bookmark" data-qid="${esc(q.id)}" aria-label="${bookmarked ? 'Remove bookmark' : 'Bookmark question'}" title="${bookmarked ? 'Remove bookmark' : 'Bookmark'}">
          ${icon('bookmark')}
        </button>
        <button class="icon-btn sm" data-action="report" data-qid="${esc(q.id)}" aria-label="Report an issue" title="Report an issue">${icon('flag')}</button>
      </div>
    </div>
    <div class="q-text">${esc(q.question)}</div>
    ${figureHTML(q, { compact: true })}
    ${subparts.length ? `<ul class="q-subparts">${subparts.map(s => `<li>${esc(s)}</li>`).join('')}${more > 0 ? `<li class="faint">+ ${more} more sub-part${more > 1 ? 's' : ''}</li>` : ''}</ul>` : ''}
    <div class="q-meta-line">
      <span><b>${esc(q.paperLabel)}</b></span>
      <span>Q${esc(q.displayNo)}</span>
      <span>${esc(q.topic)}</span>
      <span class="chip ${q.confidence === 'High' ? 'green' : q.confidence === 'Medium' ? 'amber' : 'ghost'}" style="padding:2px 7px">${esc(q.confidence)} confidence</span>
    </div>
    ${scoreGrid(q)}
    <div class="q-foot">
      <div class="q-foot-left">
        <button class="q-done-toggle ${done ? 'on' : ''}" data-action="toggle-done" data-qid="${esc(q.id)}" aria-pressed="${done}">
          <span class="box">${icon('check')}</span><span class="done-label">${done ? 'Completed' : 'Mark complete'}</span>
        </button>
        ${sourceChip(q)}
      </div>
      <div class="q-foot-right">
        <button class="btn btn-sm btn-ghost" data-action="solution" data-qid="${esc(q.id)}">${icon('eye')} Solution</button>
        <a class="btn btn-sm btn-ghost" href="${findOnlineUrl(q)}" target="_blank" rel="noopener noreferrer" title="Search the web for this question">${icon('external')} Find online</a>
      </div>
    </div>
  </article>`;
}

export function findOnlineUrl(q) {
  const query = `${q.question} CBSE Class 10 Maths ${q.chapter} solution`;
  return 'https://www.google.com/search?q=' + encodeURIComponent(query.slice(0, 480));
}

export function questionDetailHTML(q, chapters) {
  const color = chapterColor(chapters, q.chapterId);
  const steps = q.steps || [];
  const evidence = q.evidence || [];
  const web = q.webEvidence || [];
  const b = q.scoreBreakdown || {};
  return `
  <div class="detail-badges">
    <span class="chip" style="color:${color};border-color:${color}44;background:${color}14"><span class="badge-dot" style="background:${color}"></span>${esc(q.chapter)}</span>
    <span class="chip">${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}</span>
    <span class="chip">${esc(q.format)}</span>
    ${difficultyChip(q.difficulty)}
    ${sourceChip(q)}
    <span class="chip ${q.confidence === 'High' ? 'green' : q.confidence === 'Medium' ? 'amber' : 'ghost'}">${esc(q.confidence)} confidence</span>
  </div>

  <div class="tabs" role="tablist" aria-label="Question details">
    <button class="tab active" data-detail-tab="overview" role="tab" aria-selected="true">Question</button>
    <button class="tab" data-detail-tab="solution" role="tab" aria-selected="false">Worked solution</button>
    <button class="tab" data-detail-tab="evidence" role="tab" aria-selected="false">Sources & evidence</button>
    <button class="tab" data-detail-tab="scores" role="tab" aria-selected="false">Score breakdown</button>
  </div>

  <div data-detail-panel="overview">
    <div class="detail-question" style="margin-top:16px">${esc(q.question)}</div>
    ${figureHTML(q)}
    ${q.subparts?.length ? `<ul class="detail-subparts">${q.subparts.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${q.figureNote ? `<div class="detail-figure"><b>Figure / table in paper:</b> ${esc(q.figureNote)}</div>` : ''}
    ${q.options?.length ? `<div class="detail-options">${q.options.map(o => `<div class="detail-option">${esc(o)}</div>`).join('')}</div>` : ''}
    <div class="detail-answer"><div class="label">Model answer</div><div class="value">${esc(q.answer || 'See worked solution')}</div></div>
    <div class="detail-section">
      <h3>${icon('target')} Why this question ranks here</h3>
      <div class="note-box cyan">${esc(q.predictionReason || '')}</div>
    </div>
    <div class="detail-section">
      <h3>${icon('calendar')} Paper details</h3>
      <div class="kpi-strip">
        <span class="kpi"><b>${esc(q.paperLabel)}</b></span>
        <span class="kpi">Set <b>${esc(q.set || '—')}</b></span>
        <span class="kpi">Q<b>${esc(q.displayNo)}</b></span>
        <span class="kpi">Section <b>${esc(q.section)}</b></span>
        <span class="kpi">Topic <b>${esc(q.topic)}</b></span>
      </div>
    </div>
  </div>

  <div data-detail-panel="solution" hidden>
    <div class="detail-section">
      <h3>${icon('bulb')} Step-by-step solution</h3>
      ${steps.length ? `<ol class="steps">${steps.map((s, i) => `<li><span class="n">${i + 1}</span><span>${esc(s)}</span></li>`).join('')}</ol>` : '<p class="muted small">No worked solution is stored for this question.</p>'}
    </div>
    ${q.markScheme?.length ? `<div class="detail-section"><h3>${icon('check')} Marking guide</h3><ol class="steps">${q.markScheme.map((s, i) => `<li><span class="n">${i + 1}</span><span>${esc(s)}</span></li>`).join('')}</ol></div>` : ''}
    <div class="note-box" style="margin-top:16px">Worked solutions are adapted from public verified transcriptions. They are study aids, not the official CBSE marking scheme, unless the marking-scheme source is listed below.</div>
  </div>

  <div data-detail-panel="evidence" hidden>
    <div class="detail-section">
      <h3>${icon('shield')} Official paper & transcription</h3>
      <div class="evidence-list">
        ${evidence.map(e => `<a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${icon('external')} ${esc(e.label)}<span class="domain">${domainOf(e.url)}</span></a>`).join('')}
      </div>
    </div>
    <div class="detail-section">
      <h3>${icon('search')} Chapter-level web research</h3>
      <p class="small muted" style="margin-bottom:9px">Snapshot: ${esc(q.webResearchQuery || '')}</p>
      <div class="evidence-list">
        ${web.map(e => `<a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${icon('external')} ${esc(e.title)}<span class="domain">${esc(e.domain)}</span></a>`).join('')}
      </div>
      <div class="note-box" style="margin-top:10px">These sources support the chapter-level web signal only. They do not mean every individual question was found verbatim on every site.</div>
    </div>
  </div>

  <div data-detail-panel="scores" hidden>
    <div class="detail-section">
      <h3>${icon('chart')} Score inputs</h3>
      <div class="breakdown">
        ${breakdownItem('Prediction', q.predictionScore)}
        ${breakdownItem('Importance', q.importanceScore)}
        ${breakdownItem('PYQ recurrence', q.pyqScore)}
        ${breakdownItem('Web signal', q.webScore)}
        ${breakdownItem('Chapter weight', b.chapterWeight)}
        ${breakdownItem('Concept frequency', b.conceptFrequency)}
        ${breakdownItem('Marks weight', b.marksWeight)}
        ${breakdownItem('Recency', b.recency)}
        ${breakdownItem('Format slot', b.slot)}
      </div>
    </div>
    <div class="detail-section">
      <h3>${icon('info')} How to read this</h3>
      <p class="small muted">Prediction = 0.40 × importance + 0.35 × PYQ recurrence + 0.15 × recency + 0.10 × format slot. Importance = 0.45 × syllabus chapter weight + 0.30 × concept frequency + 0.25 × marks weight. Scores are comparative signals, not guarantees.</p>
    </div>
  </div>`;
}

function breakdownItem(label, value) {
  const v = clamp(Number(value) || 0, 0, 100);
  return `<div class="breakdown-item"><div class="lbl"><span>${esc(label)}</span><b>${Math.round(v)}</b></div><div class="track"><span style="width:${v}%"></span></div></div>`;
}

export function domainOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

/* --------------------------------------------------------------------------
   Modal
   -------------------------------------------------------------------------- */
let activeModal = null;

export function openModal({ title, sub = '', body = '', footer = '', size = '', onMount, labelledBy = '' }) {
  closeModal();
  const root = document.getElementById('modal-root');
  root.className = 'modal-root';
  root.innerHTML = `
    <div class="modal-backdrop" data-modal-close></div>
    <section class="modal ${size}" role="dialog" aria-modal="true" ${labelledBy ? `aria-labelledby="${labelledBy}"` : `aria-label="${esc(title)}"`}>
      <header class="modal-head">
        <div>
          <div class="modal-title" ${labelledBy ? `id="${labelledBy}"` : ''}>${esc(title)}</div>
          ${sub ? `<div class="modal-sub">${esc(sub)}</div>` : ''}
        </div>
        <button class="icon-btn modal-close" data-modal-close aria-label="Close dialog">${icon('close')}</button>
      </header>
      <div class="modal-body">${body}</div>
      ${footer ? `<footer class="modal-foot">${footer}</footer>` : ''}
    </section>`;
  document.body.classList.add('modal-open');

  const close = () => {
    if (activeModal?.root !== root) return;
    root.innerHTML = '';
    root.className = '';
    document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', onKey);
    activeModal = null;
  };

  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key !== 'Tab') return;
    const focusable = [...root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
      .filter(el => !el.disabled && el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  root.querySelectorAll('[data-modal-close]').forEach(el => el.addEventListener('click', close));
  document.addEventListener('keydown', onKey);
  activeModal = { root, close };
  setTimeout(() => {
    const target = root.querySelector('[autofocus], .modal-body button, .modal-body a, .modal-head button');
    target?.focus?.();
  }, 30);

  onMount?.(root, close);
  return {
    root,
    close,
    setBody(html) { const b = root.querySelector('.modal-body'); if (b) b.innerHTML = html; },
    setFooter(html) { const f = root.querySelector('.modal-foot'); if (f) f.innerHTML = html; else if (html) { const s = root.querySelector('.modal'); s.insertAdjacentHTML('beforeend', `<footer class="modal-foot">${html}</footer>`); } },
  };
}

export function closeModal() {
  activeModal?.close();
}

export function confirmDialog({ title = 'Are you sure?', message = '', confirmLabel = 'Confirm', danger = false }) {
  return new Promise(resolve => {
    const modal = openModal({
      title,
      size: 'sm',
      body: `<p class="muted" style="font-size:13px;line-height:1.6">${esc(message)}</p>`,
      footer: `<button class="btn" data-confirm-no>Cancel</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm-yes>${esc(confirmLabel)}</button>`,
      onMount(root, close) {
        root.querySelector('[data-confirm-no]').addEventListener('click', () => { close(); resolve(false); });
        root.querySelector('[data-confirm-yes]').addEventListener('click', () => { close(); resolve(true); });
      },
    });
    modal.root.querySelector('[data-modal-close]')?.addEventListener('click', () => resolve(false));
  });
}

/* --------------------------------------------------------------------------
   Toasts
   -------------------------------------------------------------------------- */
export function toast(title, message = '', type = 'info', timeout = 4200) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${icon(type === 'success' ? 'check' : type === 'error' ? 'alert' : 'info', 't-icon')}<div><b>${esc(title)}</b>${message ? `<span>${esc(message)}</span>` : ''}</div>`;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = '0.2s';
    setTimeout(() => el.remove(), 220);
  }, timeout);
}

/* --------------------------------------------------------------------------
   Charts
   -------------------------------------------------------------------------- */
export function columnChart(data, { height = 210, suffix = '' } = {}) {
  if (!data.length) return '<div class="empty"><p>No chart data yet.</p></div>';
  const width = 680;
  const pad = { l: 34, r: 12, t: 18, b: 34 };
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const max = Math.max(...data.map(d => d.value), 1);
  const step = innerW / data.length;
  const bw = Math.min(54, step * 0.54);
  const bars = data.map((d, i) => {
    const h = Math.max(2, (d.value / max) * innerH);
    const x = pad.l + step * i + (step - bw) / 2;
    const y = pad.t + innerH - h;
    return `<rect class="bar" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="5" opacity="${0.55 + (d.value / max) * 0.45}"/>
      <text x="${(pad.l + step * i + step / 2).toFixed(1)}" y="${height - 12}" text-anchor="middle">${esc(d.label)}</text>
      <text x="${(pad.l + step * i + step / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" style="fill:#cbd5f5;font-weight:700">${d.value}${suffix}</text>`;
  }).join('');
  const grid = [0, 0.25, 0.5, 0.75, 1].map(f => {
    const y = pad.t + innerH - f * innerH;
    return `<line class="grid-line" x1="${pad.l}" y1="${y}" x2="${width - pad.r}" y2="${y}"/><text x="${pad.l - 8}" y="${y + 3}" text-anchor="end">${Math.round(max * f)}</text>`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Column chart">
    <defs>
      <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a78bfa"/><stop offset="1" stop-color="#6366f1"/></linearGradient>
      <linearGradient id="barGrad2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#22d3ee"/><stop offset="1" stop-color="#0891b2"/></linearGradient>
    </defs>
    ${grid}${bars}
  </svg>`;
}

export function donutChart(segments, centerValue, centerLabel, size = 150) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let acc = 0;
  const stops = segments.map(s => {
    const from = (acc / total) * 100;
    acc += s.value;
    const to = (acc / total) * 100;
    return `${s.color} ${from}% ${to}%`;
  }).join(', ');
  return `<div class="donut" style="background:conic-gradient(${stops});width:${size}px;height:${size}px">
    <div class="donut-center"><b>${esc(centerValue)}</b><span>${esc(centerLabel)}</span></div>
  </div>`;
}

export function heatmap(days) {
  const map = new Map((days || []).map(d => [d.day, d.events]));
  const cells = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const n = map.get(key) || 0;
    const level = n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4;
    cells.push(`<div class="heat-cell" data-level="${level}" title="${key}: ${n} action${n === 1 ? '' : 's'}"></div>`);
  }
  return `<div class="heatmap">${cells.join('')}</div>`;
}

export function ringStyle(percent) {
  return `style="--p:${clamp(percent, 0, 100)}"`;
}

export function progressBar(percent, color = 'var(--violet)') {
  return `<div class="progress-track"><span style="width:${clamp(percent, 0, 100)}%;--c:${color}"></span></div>`;
}

/* --------------------------------------------------------------------------
   States
   -------------------------------------------------------------------------- */
export function skeletonList(n = 5) {
  return `<div class="q-list">${Array.from({ length: n }).map(() => `
    <div class="glass panel">
      <div class="skeleton sk-line" style="width:32%"></div>
      <div class="skeleton sk-line" style="width:92%;height:16px"></div>
      <div class="skeleton sk-line" style="width:78%"></div>
      <div class="skeleton sk-line" style="width:55%;margin-bottom:0"></div>
    </div>`).join('')}</div>`;
}

export function skeletonCards(n = 4) {
  return `<div class="stat-grid">${Array.from({ length: n }).map(() => '<div class="skeleton sk-card"></div>').join('')}</div>`;
}

export function emptyState(title, message, action = '') {
  return `<div class="empty"><div class="empty-icon">${icon('search')}</div><h3>${esc(title)}</h3><p>${esc(message)}</p>${action}</div>`;
}

export function errorState(message, retryId = 'retry') {
  return `<div class="error-state"><h2>Something went wrong</h2><p>${esc(message)}</p><button class="btn btn-primary" data-action="${retryId}">Try again</button></div>`;
}

/* --------------------------------------------------------------------------
   Misc
   -------------------------------------------------------------------------- */
export function timeAgo(iso) {
  if (!iso) return '—';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '—';
  const diff = Math.max(0, Date.now() - t);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function dateLabel(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export function debounce(fn, ms = 250) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

export function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/dashboard';
  const [path, qs] = raw.split('?');
  const params = new URLSearchParams(qs || '');
  return { path: path || '/dashboard', params };
}

export function navigate(path, params) {
  let hash = '#' + path;
  if (params) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') qs.set(k, v); });
    if ([...qs].length) hash += '?' + qs.toString();
  }
  location.hash = hash;
}
