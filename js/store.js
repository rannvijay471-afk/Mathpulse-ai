/* MATHPULSE AI — shared client state and progress actions */

import { api } from './api.js';
import { toast } from './ui.js';

const STREAM_KEY = 'mathpulse.stream';

export const state = {
  meta: null,
  chapters: [],
  progress: {},
  stats: null,
  research: null,
  model: null,
  stream: localStorage.getItem(STREAM_KEY) === 'Basic' ? 'Basic' : 'Standard',
  route: { path: '/dashboard', params: new URLSearchParams() },
  booted: false,
  questionCache: new Map(),
};

let refreshFn = null;

export function registerRefresh(fn) { refreshFn = fn; }
export function refreshCurrentView() { refreshFn?.(); }

export function chapterById(id) {
  return state.chapters.find(c => c.id === id);
}

export function setStream(stream) {
  if (stream !== 'Standard' && stream !== 'Basic') return;
  state.stream = stream;
  localStorage.setItem(STREAM_KEY, stream);
  document.querySelectorAll('#stream-toggle button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.stream === stream);
  });
  refreshCurrentView();
}

export async function bootstrap() {
  const data = await api.bootstrap();
  state.meta = data.meta;
  state.chapters = data.chapters;
  state.progress = data.progress || {};
  state.stats = data.stats;
  state.research = data.research;
  state.booted = true;
  updateTopbar();
  return data;
}

export async function refreshStats() {
  try {
    state.stats = await api.stats();
    updateTopbar();
  } catch {
    /* non-fatal */
  }
}

export function updateTopbar() {
  const streak = document.getElementById('streak-count');
  if (streak) streak.textContent = state.stats?.streak ?? 0;
}

export function cacheQuestion(q) {
  if (q?.id) state.questionCache.set(q.id, q);
}

export function getCachedQuestion(id) {
  return state.questionCache.get(id);
}

export function progressOf(id) {
  return state.progress[id] || { completed: false, bookmarked: false };
}

function paintProgress(id) {
  const p = progressOf(id);
  document.querySelectorAll(`[data-qid="${cssEscape(id)}"]`).forEach(card => {
    if (card.classList.contains('q-card')) card.classList.toggle('done', !!p.completed);
  });
  document.querySelectorAll(`[data-action="toggle-done"][data-qid="${cssEscape(id)}"]`).forEach(btn => {
    btn.classList.toggle('on', !!p.completed);
    btn.setAttribute('aria-pressed', String(!!p.completed));
    const label = btn.querySelector('.done-label');
    if (label) label.textContent = p.completed ? 'Completed' : 'Mark complete';
    else if (!btn.querySelector('.box')) btn.textContent = p.completed ? 'Completed' : 'Mark complete';
  });
  document.querySelectorAll(`[data-action="bookmark"][data-qid="${cssEscape(id)}"]`).forEach(btn => {
    btn.classList.toggle('active', !!p.bookmarked);
    btn.setAttribute('aria-label', p.bookmarked ? 'Remove bookmark' : 'Bookmark question');
    btn.title = p.bookmarked ? 'Remove bookmark' : 'Bookmark';
  });
}

function cssEscape(value) {
  if (window.CSS?.escape) return CSS.escape(value);
  return String(value).replace(/["\\]/g, '\\$&');
}

export async function toggleDone(id) {
  const current = progressOf(id);
  const next = !current.completed;
  state.progress[id] = { ...current, completed: next };
  paintProgress(id);
  try {
    const res = await api.setProgress(id, { completed: next });
    state.progress[id] = res.progress;
    paintProgress(id);
    await refreshStats();
    toast(next ? 'Marked complete' : 'Marked incomplete', next ? 'Nice work — your coverage has been updated.' : 'Question returned to your practice queue.', 'success', 2400);
    if (state.route.path.startsWith('/progress')) refreshCurrentView();
    return res.progress;
  } catch (err) {
    state.progress[id] = current;
    paintProgress(id);
    toast('Could not save progress', err.message, 'error');
    throw err;
  }
}

export async function toggleBookmark(id) {
  const current = progressOf(id);
  const next = !current.bookmarked;
  state.progress[id] = { ...current, bookmarked: next };
  paintProgress(id);
  try {
    const res = await api.setProgress(id, { bookmarked: next });
    state.progress[id] = res.progress;
    paintProgress(id);
    toast(next ? 'Bookmarked' : 'Bookmark removed', next ? 'Find it again under My Progress.' : '', 'success', 2200);
    if (state.route.path.startsWith('/progress')) refreshCurrentView();
    return res.progress;
  } catch (err) {
    state.progress[id] = current;
    paintProgress(id);
    toast('Could not update bookmark', err.message, 'error');
    throw err;
  }
}

export function applyLocalProgress(progress) {
  state.progress = { ...state.progress, ...progress };
}
