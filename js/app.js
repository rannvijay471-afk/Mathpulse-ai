/* MATHPULSE AI — application shell, router and global interactions */

import { api } from './api.js';
import {
  state, bootstrap, setStream, toggleDone, toggleBookmark, cacheQuestion,
  progressOf, refreshCurrentView, registerRefresh,
} from './store.js';
import {
  $, $$, icon, esc, openModal, closeModal, toast, parseHash, navigate,
  questionDetailHTML, chapterColor, findOnlineUrl, errorState, confirmDialog,
} from './ui.js';

const NAV = [
  {
    label: 'Study',
    items: [
      { key: 'dashboard', path: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
      { key: 'questions', path: '/questions', icon: 'list', label: 'All Questions' },
      { key: 'chapters', path: '/chapters', icon: 'layers', label: 'Chapter Explorer' },
      { key: 'formulas', path: '/formulas', icon: 'function', label: 'Formula Sheet' },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { key: 'pyq', path: '/pyq', icon: 'chart', label: 'PYQ Analysis' },
      { key: 'important', path: '/important', icon: 'star', label: 'Most Important' },
      { key: 'predictions', path: '/predictions', icon: 'sparkles', label: 'AI Predictions', badge: 'v1' },
    ],
  },
  {
    label: 'You',
    items: [
      { key: 'progress', path: '/progress', icon: 'activity', label: 'My Progress' },
      { key: 'revision', path: '/revision', icon: 'refresh', label: 'Smart Revision' },
      { key: 'exam', path: '/exam', icon: 'clock', label: 'Exam Mode' },
    ],
  },
];

const ROUTES = [
  { re: /^\/dashboard$/, title: 'Dashboard', nav: 'dashboard', load: () => import('./views/dashboard.js') },
  { re: /^\/questions$/, title: 'All Questions', nav: 'questions', load: () => import('./views/questions.js') },
  { re: /^\/pyq$/, title: 'PYQ Analysis', nav: 'pyq', load: () => import('./views/analysis.js') },
  { re: /^\/important$/, title: 'Most Important', nav: 'important', load: () => import('./views/important.js') },
  { re: /^\/predictions$/, title: 'AI Predictions', nav: 'predictions', load: () => import('./views/predictions.js') },
  { re: /^\/chapters$/, title: 'Chapter Explorer', nav: 'chapters', load: () => import('./views/chapters.js') },
  { re: /^\/chapters\/([^/]+)$/, title: 'Chapter', nav: 'chapters', load: () => import('./views/chapter-detail.js') },
  { re: /^\/progress$/, title: 'My Progress', nav: 'progress', load: () => import('./views/progress.js') },
  { re: /^\/formulas$/, title: 'Formula Sheet', nav: 'formulas', load: () => import('./views/formulas.js') },
  { re: /^\/revision$/, title: 'Smart Revision', nav: 'revision', load: () => import('./views/revision.js') },
  { re: /^\/exam$/, title: 'Exam Mode', nav: 'exam', load: () => import('./views/exam.js') },
  { re: /^\/exam\/([^/]+)$/, title: 'Exam Session', nav: 'exam', load: () => import('./views/exam.js') },
  { re: /^\/about$/, title: 'About & privacy', nav: '', load: () => import('./views/about.js') },
];

let routeSeq = 0;

/* --------------------------------------------------------------------------
   Shell
   -------------------------------------------------------------------------- */
function renderNav() {
  const nav = document.getElementById('main-nav');
  if (!nav) return;
  nav.innerHTML = NAV.map(group => `
    <div class="nav-group">
      <div class="nav-label">${esc(group.label)}</div>
      ${group.items.map(item => `
        <a class="nav-item" data-nav="${item.key}" href="#${item.path}">
          ${icon(item.icon)}
          <span>${esc(item.label)}</span>
          ${item.badge ? `<span class="nav-badge">${esc(item.badge)}</span>` : ''}
        </a>`).join('')}
    </div>`).join('');
}

function setActiveNav(key) {
  $$('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.nav === key));
}

function setCrumb(title) {
  const el = document.querySelector('.crumb-current');
  if (el) el.textContent = title;
}

function closeSidebar() {
  document.getElementById('sidebar')?.classList.remove('open');
  const scrim = document.getElementById('sidebar-scrim');
  if (scrim) scrim.hidden = true;
  document.getElementById('menu-btn')?.setAttribute('aria-expanded', 'false');
}

function openSidebar() {
  document.getElementById('sidebar')?.classList.add('open');
  const scrim = document.getElementById('sidebar-scrim');
  if (scrim) scrim.hidden = false;
  document.getElementById('menu-btn')?.setAttribute('aria-expanded', 'true');
}

/* --------------------------------------------------------------------------
   Router
   -------------------------------------------------------------------------- */
async function renderRoute() {
  const seq = ++routeSeq;
  const { path, params } = parseHash();
  state.route = { path, params };
  closeSidebar();
  closeModal();

  const route = ROUTES.find(r => r.re.test(path));
  const app = document.getElementById('app');
  if (!app) return;

  if (!route) {
    setActiveNav('');
    setCrumb('Not found');
    document.title = 'Not found · MATHPULSE AI';
    app.innerHTML = `<div class="error-state" style="margin-top:40px"><h2>Page not found</h2><p>That route does not exist in MATHPULSE AI.</p><a class="btn btn-primary" href="#/dashboard">Back to dashboard</a></div>`;
    return;
  }

  setActiveNav(route.nav);
  const match = path.match(route.re);
  const routeParams = { ...Object.fromEntries(params.entries()), id: match?.[1] ? decodeURIComponent(match[1]) : undefined };
  const title = route.title;
  setCrumb(title);
  document.title = `${title} · MATHPULSE AI`;
  app.innerHTML = bootSkeleton();
  window.scrollTo({ top: 0, behavior: 'instant' });

  try {
    const mod = await route.load();
    if (seq !== routeSeq) return;
    await mod.render(app, { params: routeParams, ...routeParams, path, title });
    if (seq !== routeSeq) return;
    app.querySelector('.view')?.classList.add('view-in');
  } catch (err) {
    if (seq !== routeSeq) return;
    console.error(err);
    app.innerHTML = errorState(err.message || 'Unable to load this view.');
  }
}

function bootSkeleton() {
  return `<div class="view">
    <div class="skeleton sk-title"></div>
    <div class="skeleton sk-line" style="width:62%;height:14px;margin-bottom:24px"></div>
    <div class="stat-grid" style="margin-bottom:20px">
      ${Array.from({ length: 4 }).map(() => '<div class="skeleton sk-card" style="height:120px"></div>').join('')}
    </div>
    <div class="glass panel"><div class="skeleton sk-line" style="width:30%"></div><div class="skeleton sk-line" style="width:90%;height:18px"></div><div class="skeleton sk-line" style="width:74%"></div></div>
  </div>`;
}

/* --------------------------------------------------------------------------
   Question modal
   -------------------------------------------------------------------------- */
function detailFooter(q) {
  const p = progressOf(q.id);
  return `
    <button class="q-done-toggle ${p.completed ? 'on' : ''}" data-action="toggle-done" data-qid="${esc(q.id)}" aria-pressed="${p.completed}">
      <span class="box">${icon('check')}</span><span class="done-label">${p.completed ? 'Completed' : 'Mark complete'}</span>
    </button>
    <button class="btn btn-sm ${p.bookmarked ? 'btn-cyan' : ''}" data-action="bookmark" data-qid="${esc(q.id)}">${icon('bookmark')} ${p.bookmarked ? 'Bookmarked' : 'Bookmark'}</button>
    <div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn btn-sm btn-ghost" data-action="practice-similar" data-chapter="${esc(q.chapterId)}" data-concept="${esc(q.conceptKey)}">Practice similar</button>
      <a class="btn btn-sm btn-cyan" href="${findOnlineUrl(q)}" target="_blank" rel="noopener noreferrer">${icon('external')} Find online</a>
    </div>`;
}

async function openQuestion(qid) {
  try {
    let q = state.questionCache.get(qid);
    if (!q) {
      q = await api.question(qid);
      cacheQuestion(q);
    }
    const modal = openModal({
      title: `Question ${q.displayNo} · ${q.chapterShort}`,
      sub: `${q.paperLabel} · ${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}`,
      body: questionDetailHTML(q, state.chapters),
      footer: detailFooter(q),
      onMount(root) {
        root.querySelectorAll('[data-detail-tab]').forEach(tab => {
          tab.addEventListener('click', () => {
            root.querySelectorAll('[data-detail-tab]').forEach(t => {
              t.classList.toggle('active', t === tab);
              t.setAttribute('aria-selected', String(t === tab));
            });
            root.querySelectorAll('[data-detail-panel]').forEach(panel => {
              panel.hidden = panel.dataset.detailPanel !== tab.dataset.detailTab;
            });
          });
        });
      },
    });
    modal.root.dataset.questionId = q.id;
    return modal;
  } catch (err) {
    toast('Could not open question', err.message, 'error');
  }
}

function refreshModalBookmark(qid) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  const p = progressOf(qid);
  root.querySelectorAll(`[data-action="bookmark"][data-qid="${CSS.escape(qid)}"]`).forEach(btn => {
    btn.classList.toggle('btn-cyan', !!p.bookmarked);
    btn.innerHTML = `${icon('bookmark')} ${p.bookmarked ? 'Bookmarked' : 'Bookmark'}`;
  });
}

/* --------------------------------------------------------------------------
   Report modal
   -------------------------------------------------------------------------- */
function openReport(qid) {
  const modal = openModal({
    title: 'Report an issue',
    sub: 'Help keep the question bank accurate.',
    size: 'md',
    body: `
      <form id="report-form" class="field" style="gap:14px">
        <div class="field">
          <label for="report-reason">What is wrong?</label>
          <select id="report-reason" required>
            <option value="">Choose a reason…</option>
            <option>Incorrect question text</option>
            <option>Incorrect answer or solution</option>
            <option>Formatting or math notation</option>
            <option>Missing figure or table</option>
            <option>Duplicate question</option>
            <option>Wrong chapter or topic</option>
            <option>Other</option>
          </select>
        </div>
        <div class="field">
          <label for="report-details">Details (optional)</label>
          <textarea id="report-details" placeholder="Tell us what you expected to see…" maxlength="1800"></textarea>
        </div>
        <div class="note-box cyan">Reports are saved privately in this browser. No account or personal data is required.</div>
      </form>`,
    footer: `<button class="btn" data-modal-close>Cancel</button><button class="btn btn-primary" id="report-submit">${icon('flag')} Send report</button>`,
    onMount(root, close) {
      root.querySelector('#report-submit').addEventListener('click', async () => {
        const reason = root.querySelector('#report-reason').value;
        const details = root.querySelector('#report-details').value.trim();
        if (!reason) { toast('Choose a reason', 'Please select what is wrong before sending.', 'error'); return; }
        const btn = root.querySelector('#report-submit');
        btn.disabled = true;
        try {
          await api.report({ questionId: qid, reason, details });
          close();
          toast('Report saved', 'Thank you — your note is stored in this browser for review.', 'success');
        } catch (err) {
          toast('Could not send report', err.message, 'error');
          btn.disabled = false;
        }
      });
    },
  });
  return modal;
}

/* --------------------------------------------------------------------------
   Global interactions
   -------------------------------------------------------------------------- */
function bindGlobalEvents() {
  document.addEventListener('click', async (e) => {
    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.dataset.action;
      const qid = actionEl.dataset.qid;
      if (action === 'toggle-done' && qid) {
        e.preventDefault(); e.stopPropagation();
        try { await toggleDone(qid); } catch { /* toast handled */ }
        return;
      }
      if (action === 'bookmark' && qid) {
        e.preventDefault(); e.stopPropagation();
        try { await toggleBookmark(qid); refreshModalBookmark(qid); } catch { /* toast handled */ }
        return;
      }
      if (action === 'solution' && qid) {
        e.preventDefault(); e.stopPropagation();
        openQuestion(qid);
        return;
      }
      if (action === 'report' && qid) {
        e.preventDefault(); e.stopPropagation();
        openReport(qid);
        return;
      }
      if (action === 'practice-similar') {
        e.preventDefault();
        const chapter = actionEl.dataset.chapter;
        const concept = actionEl.dataset.concept;
        closeModal();
        navigate('/questions', { chapter, concept });
        return;
      }
      if (action === 'retry') {
        e.preventDefault();
        refreshCurrentView();
        return;
      }
      if (action === 'reload') {
        e.preventDefault();
        location.reload();
        return;
      }
    }

    const openEl = e.target.closest('[data-open-question]');
    if (openEl && !e.target.closest('button, a')) {
      openQuestion(openEl.dataset.openQuestion);
      return;
    }

    const card = e.target.closest('.q-card');
    if (card && !e.target.closest('button, a, input, select, textarea')) {
      openQuestion(card.dataset.qid);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const card = e.target.closest?.('.q-card');
      if (card && e.target === card) openQuestion(card.dataset.qid);
    }
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement?.tagName || '')) {
      const input = document.getElementById('global-search-input');
      if (input) { e.preventDefault(); input.focus(); input.select(); }
    }
  });

  document.getElementById('global-search')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('global-search-input');
    const q = input.value.trim();
    if (!q) return;
    navigate('/questions', { search: q });
  });

  document.getElementById('stream-toggle')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-stream]');
    if (btn) setStream(btn.dataset.stream);
  });

  document.getElementById('menu-btn')?.addEventListener('click', () => {
    const sidebar = document.getElementById('sidebar');
    if (sidebar?.classList.contains('open')) closeSidebar(); else openSidebar();
  });
  document.getElementById('sidebar-close')?.addEventListener('click', closeSidebar);
  document.getElementById('sidebar-scrim')?.addEventListener('click', closeSidebar);

  window.addEventListener('hashchange', renderRoute);
}

/* --------------------------------------------------------------------------
   Init
   -------------------------------------------------------------------------- */
async function init() {
  renderNav();
  bindGlobalEvents();
  registerRefresh(renderRoute);
  document.querySelectorAll('#stream-toggle button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.stream === state.stream);
  });

  const app = document.getElementById('app');
  try {
    await bootstrap();
    if (!location.hash) location.hash = '#/dashboard';
    await renderRoute();
  } catch (err) {
    console.error(err);
    app.innerHTML = `<div class="error-state" style="margin-top:40px">
      <h2>Could not start MATHPULSE AI</h2>
      <p>${esc(err.message)}</p>
      <p class="small faint">Check your connection and reload the page. If the problem continues, the data bundle may not have been published with the site.</p>
      <button class="btn btn-primary" data-action="reload">Reload</button>
    </div>`;
  }
}

init();
