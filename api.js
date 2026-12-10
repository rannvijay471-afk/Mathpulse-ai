/* MATHPULSE AI — browser-native API engine for the static build.
 *
 * GitHub Pages cannot run server.py, so this module re-implements the same
 * JSON API entirely in the browser. Reference data is loaded once from
 * ../data/app-data.json; progress, bookmarks, activity, reports and exams are
 * stored in this browser's localStorage only. Nothing is sent anywhere.
 *
 * Shapes intentionally match the Python server so the existing views work
 * unchanged.
 */

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

const STORAGE_KEY = 'mathpulse.local.v1';
const DATA_URL = new URL('../data/app-data.json', import.meta.url);

let bundlePromise = null;
let dbCache = null;

/* ------------------------------------------------------------------ data */

function loadBundle() {
  if (!bundlePromise) {
    bundlePromise = fetch(DATA_URL, { cache: 'no-cache' })
      .then(async res => {
        if (!res.ok) throw new ApiError('Could not load the MATHPULSE data files.', res.status);
        return res.json();
      })
      .catch(err => {
        bundlePromise = null;
        if (err instanceof ApiError) throw err;
        throw new ApiError('Could not load the MATHPULSE data files. Check your connection and reload.', 0, String(err));
      });
  }
  return bundlePromise;
}

function byId(bundle) {
  if (!bundle._byId) {
    bundle._byId = new Map(bundle.questions.map(q => [q.id, q]));
  }
  return bundle._byId;
}

/* -------------------------------------------------------------- local db */

function blankDb() {
  return {
    version: 1,
    installId: randomId(),
    progress: {},
    activity: {},
    reports: [],
    exams: {},
    nextReportId: 1,
  };
}

function saveDb() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dbCache));
  } catch {
    /* storage may be full or disabled; the app still works for this page view */
  }
}

function db() {
  if (dbCache) return dbCache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        dbCache = {
          ...blankDb(),
          ...parsed,
          progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
          activity: parsed.activity && typeof parsed.activity === 'object' ? parsed.activity : {},
          reports: Array.isArray(parsed.reports) ? parsed.reports : [],
          exams: parsed.exams && typeof parsed.exams === 'object' ? parsed.exams : {},
        };
        return dbCache;
      }
    }
  } catch {
    /* corrupt or blocked storage: start fresh */
  }
  dbCache = blankDb();
  saveDb();
  return dbCache;
}

function randomId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return 'local-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// Keep multiple tabs of the same site from holding a stale in-memory copy.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) dbCache = null;
  });
}

/* --------------------------------------------------------------- helpers */

function isoNow() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(dateStr, delta) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function logActivity() {
  const store = db();
  const day = todayStr();
  store.activity[day] = (store.activity[day] || 0) + 1;
  saveDb();
}

function computeStreak() {
  const days = new Set(Object.keys(db().activity));
  if (!days.size) return 0;
  let streak = 0;
  let cursor = todayStr();
  if (!days.has(cursor)) cursor = addDays(cursor, -1);
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function progressEntry(qid) {
  return db().progress[qid] || { completed: false, bookmarked: false };
}

function progressMap() {
  // Return a copy so the client's optimistic state never aliases the stored DB
  // object (which would hide transitions such as completedAt being set).
  return JSON.parse(JSON.stringify(db().progress));
}

function withProgress(q) {
  return { ...q, progress: progressEntry(q.id) };
}

function sanitizeText(value, limit = 2000) {
  if (value === undefined || value === null) return '';
  return String(value).slice(0, limit);
}

function normalizeAnswer(ans) {
  if (!ans) return null;
  let m = String(ans).match(/(?:option\s*)?\(([A-D])\)/i);
  if (m) return m[1].toUpperCase();
  m = String(ans).match(/\b([A-D])\b/);
  return m ? m[1].toUpperCase() : null;
}

function stripAnswer(q) {
  const keep = [
    'id', 'paperId', 'paperLabel', 'stream', 'year', 'set', 'kind', 'isSample',
    'qno', 'part', 'displayNo', 'section', 'marks', 'format', 'chapterId',
    'chapter', 'chapterShort', 'unit', 'topic', 'difficulty', 'question',
    'subparts', 'figureNote', 'figureFiles', 'options',
  ];
  const out = {};
  for (const k of keep) if (k in q) out[k] = q[k];
  return out;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function cmp(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

async function sha256Hex(text) {
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Deterministic fallback for non-secure contexts.
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 + c, 2246822519) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

const MODEL = {
  name: 'MATHPULSE Prediction Model v1',
  weights: { importance: 0.40, pyq: 0.35, recency: 0.15, slot: 0.10 },
  importanceWeights: { chapterWeight: 0.45, conceptFrequency: 0.30, marksWeight: 0.25 },
  inputs: [
    'Official CBSE Class X Mathematics syllabus unit weightage (2025-26)',
    'Verified board and sample paper questions (2023, 2024, 2025, 2025-26 SQP)',
    'Concept recurrence across the included board sessions',
    'Question format slot (1, 2, 3, 4 or 5 marks)',
    'Dated chapter-level web research snapshot',
  ],
  recencyRule: '2025 or newer = 100, 2024 = 70, 2023 = 40, sample-only = 10',
  limitations: [
    'This is a transparent heuristic model, not a CBSE prediction or leaked paper.',
    'Web scores are chapter-level evidence from the dated snapshot, not a count of every question on the internet.',
    'A high score means the concept is well represented in past papers and syllabus weightage, not that it is guaranteed to appear.',
  ],
};

function researchPayload(bundle) {
  const research = bundle.research || { chapters: {} };
  const sources = [];
  const seen = new Set();
  for (const ch of Object.values(research.chapters || {})) {
    for (const s of ch.sources || []) {
      if (!seen.has(s.url)) {
        seen.add(s.url);
        sources.push(s);
      }
    }
  }
  return {
    snapshot: research.snapshot,
    method: research.method,
    sources,
    sourceCount: sources.length,
    configured: false,
    providers: { ai: 'not configured', search: 'not configured' },
    liveResearch: 'not configured',
    note: 'Static, dated web evidence is stored with this site. Live AI research is not enabled in this build, so no live model claims are made. Study progress, bookmarks, exams and reports stay in this browser and are never uploaded.',
  };
}

function chapterPower(bundle, stream = 'Standard') {
  const chapters = bundle.chapters;
  const questions = bundle.questions;
  const research = bundle.research || { chapters: {} };
  const progress = progressMap();
  const pool = questions.filter(q => q.stream === stream);

  const counts = {};
  for (const q of pool) counts[q.chapterId] = (counts[q.chapterId] || 0) + 1;
  const maxCount = Math.max(...Object.values(counts), 1);
  const maxUnit = Math.max(...chapters.map(c => c.unitMarks));
  const maxPatterns = Math.max(
    ...chapters.map(c => research.chapters?.[c.id]?.repeatedPatterns || 0),
    1,
  );

  const out = chapters.map(c => {
    const cq = pool.filter(q => q.chapterId === c.id);
    const done = cq.filter(q => progress[q.id]?.completed).length;
    const patterns = research.chapters?.[c.id]?.repeatedPatterns || 0;
    const unitNorm = c.unitMarks / maxUnit * 100;
    const countNorm = (counts[c.id] || 0) / maxCount * 100;
    const patternNorm = patterns / maxPatterns * 100;
    const power = Math.round(0.45 * unitNorm + 0.30 * countNorm + 0.25 * patternNorm);
    const top = [...cq].sort((a, b) => b.predictionScore - a.predictionScore).slice(0, 3);
    return {
      id: c.id,
      number: c.number,
      name: c.name,
      shortName: c.shortName,
      unit: c.unit,
      unitMarks: c.unitMarks,
      color: c.color,
      icon: c.icon,
      tagline: c.tagline,
      power,
      questionCount: cq.length,
      completed: done,
      completion: cq.length ? Math.round(done / cq.length * 100) : 0,
      repeatedPatterns: patterns,
      avgPrediction: cq.length ? Math.round(cq.reduce((s, q) => s + q.predictionScore, 0) / cq.length) : 0,
      avgImportance: cq.length ? Math.round(cq.reduce((s, q) => s + q.importanceScore, 0) / cq.length) : 0,
      topQuestion: top[0] || null,
      topQuestions: top.map(q => ({ id: q.id, question: q.question, marks: q.marks, predictionScore: q.predictionScore })),
      formulas: c.formulas || [],
      topics: c.topics || [],
    };
  });

  out.sort((a, b) => (b.power - a.power) || (a.number - b.number));
  out.forEach((c, i) => { c.rank = i + 1; });
  return out;
}

function statsPayload(bundle) {
  const progress = progressMap();
  const total = bundle.meta.totalQuestions;
  const completed = Object.values(progress).filter(p => p.completed).length;
  const bookmarked = Object.values(progress).filter(p => p.bookmarked).length;
  const byChapter = bundle.chapters.map(c => {
    const ids = bundle.questions.filter(q => q.chapterId === c.id).map(q => q.id);
    const done = ids.filter(id => progress[id]?.completed).length;
    return {
      id: c.id,
      name: c.name,
      shortName: c.shortName,
      color: c.color,
      unit: c.unit,
      unitMarks: c.unitMarks,
      total: ids.length,
      completed: done,
      percent: ids.length ? Math.round(done / ids.length * 100) : 0,
    };
  });
  const examsTaken = Object.values(db().exams).filter(e => e.status === 'submitted').length;
  const activity = Object.entries(db().activity)
    .map(([day, events]) => ({ day, events }))
    .sort((a, b) => cmp(b.day, a.day))
    .slice(0, 30);
  return {
    total,
    completed,
    bookmarked,
    percent: total ? Math.round(completed / total * 1000) / 10 : 0,
    streak: computeStreak(),
    examsTaken,
    byChapter,
    activity,
    byStream: bundle.meta.byStream || {},
    byDifficulty: bundle.meta.difficulties || {},
    byFormat: bundle.meta.formats || {},
    years: bundle.meta.years || [],
  };
}

function papersPayload(bundle) {
  const groups = new Map();
  for (const q of bundle.questions) {
    let g = groups.get(q.paperId);
    if (!g) {
      g = {
        id: q.paperId,
        label: q.paperLabel,
        stream: q.stream,
        year: q.year,
        session: q.session,
        set: q.set,
        isSample: q.isSample,
        count: 0,
        marks: 0,
        sourceUrl: q.sourceUrl,
        transcriptionUrl: q.transcriptionUrl,
        markingSchemeUrl: q.markingSchemeUrl,
      };
      groups.set(q.paperId, g);
    }
    g.count += 1;
    g.marks += q.marks;
  }
  const papers = [...groups.values()].sort((a, b) => {
    // Python sorted(..., reverse=True) over (year, stream, isSample)
    if (a.year !== b.year) return b.year - a.year;
    if (a.stream !== b.stream) return cmp(b.stream, a.stream);
    return (b.isSample ? 1 : 0) - (a.isSample ? 1 : 0);
  });
  return { papers, total: papers.length };
}

/* ------------------------------------------------------------ API calls */

export const api = {
  async bootstrap() {
    const bundle = await loadBundle();
    return {
      meta: bundle.meta,
      chapters: bundle.chapters,
      progress: progressMap(),
      stats: statsPayload(bundle),
      research: researchPayload(bundle),
    };
  },

  async meta() {
    return (await loadBundle()).meta;
  },

  async chapters() {
    const bundle = await loadBundle();
    return { chapters: bundle.chapters, power: chapterPower(bundle, 'Standard') };
  },

  async papers() {
    return papersPayload(await loadBundle());
  },

  async questions(params = {}) {
    const bundle = await loadBundle();
    const p = normalizeParams(params);
    const page = Math.max(1, toInt(p.page, 1));
    const limit = Math.min(100, Math.max(1, toInt(p.limit, 20)));
    const stream = p.stream || 'Standard';
    const chapters = splitList(p.chapters);
    const marks = splitList(p.marks).map(Number);
    const difficulty = splitList(p.difficulty);
    const formats = splitList(p.format);
    const years = splitList(p.year).map(Number);
    const search = String(p.search || '').trim().toLowerCase();
    const onlyBookmarked = p.bookmarked === '1';
    const onlyCompleted = p.completed === '1';
    const onlyIncomplete = p.incomplete === '1';
    const ids = splitList(p.ids);
    const source = p.source || '';
    const paper = p.paper || '';
    const concept = p.concept || '';
    const progress = progressMap();

    let rows = bundle.questions.filter(q => {
      if (stream && stream !== 'All' && q.stream !== stream) return false;
      if (p.chapter && q.chapterId !== p.chapter) return false;
      if (chapters.length && !chapters.includes(q.chapterId)) return false;
      if (marks.length && !marks.includes(q.marks)) return false;
      if (difficulty.length && !difficulty.includes(q.difficulty)) return false;
      if (formats.length && !formats.includes(q.format)) return false;
      if (years.length && !years.includes(q.year)) return false;
      if (ids.length && !ids.includes(q.id)) return false;
      if (onlyBookmarked && !progress[q.id]?.bookmarked) return false;
      if (onlyCompleted && !progress[q.id]?.completed) return false;
      if (onlyIncomplete && progress[q.id]?.completed) return false;
      if (source === 'sample' && !q.isSample) return false;
      if (source === 'board' && q.isSample) return false;
      if (paper && q.paperId !== paper) return false;
      if (concept && q.conceptKey !== concept) return false;
      if (search) {
        const hay = String(q.searchText || '').toLowerCase();
        const terms = search.split(/\s+/).filter(Boolean).slice(0, 6);
        if (!terms.every(t => hay.includes(t))) return false;
      }
      return true;
    });

    rows = sortQuestions(rows, p.sort || 'prediction');
    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const questions = rows.slice(start, start + limit).map(withProgress);

    return { questions, page, limit, total, pages };
  },

  async question(id) {
    const bundle = await loadBundle();
    const q = byId(bundle).get(id);
    if (!q) throw new ApiError('Question not found', 404);
    return withProgress(q);
  },

  async rankings(params = {}) {
    const bundle = await loadBundle();
    const category = params.category || 'important';
    const stream = params.stream || 'Standard';
    const chapter = params.chapter || '';
    const limit = Math.min(100, Math.max(1, toInt(params.limit, 20)));
    const field = {
      web: 'webScore',
      pyq: 'pyqScore',
      important: 'importanceScore',
      likely: 'predictionScore',
    }[category];
    if (!field) throw new ApiError('Unknown ranking category', 400);

    const rows = bundle.questions.filter(q => q.stream === stream && (!chapter || q.chapterId === chapter));
    const seen = new Set();
    const ranked = [];
    for (const q of rows) {
      if (seen.has(q.conceptKey)) continue;
      seen.add(q.conceptKey);
      ranked.push(withProgress(q));
    }
    ranked.sort((a, b) => (b[field] - a[field]) || (b.importanceScore - a.importanceScore) || (b.marks - a.marks));
    ranked.forEach((q, i) => { q.rank = i + 1; });
    return { category, questions: ranked.slice(0, limit), total: seen.size };
  },

  async predictions(params = {}) {
    const bundle = await loadBundle();
    const stream = params.stream || 'Standard';
    const chapter = params.chapter || '';
    const limit = Math.min(100, Math.max(1, toInt(params.limit, 50)));
    const rows = bundle.questions.filter(q => q.stream === stream && (!chapter || q.chapterId === chapter));
    const seen = new Set();
    const reps = [];
    for (const q of rows) {
      if (seen.has(q.conceptKey)) continue;
      seen.add(q.conceptKey);
      reps.push(withProgress(q));
    }
    reps.sort((a, b) => (b.predictionScore - a.predictionScore) || (b.importanceScore - a.importanceScore));
    reps.forEach((q, i) => { q.rank = i + 1; });
    return { questions: reps.slice(0, limit), model: MODEL, total: reps.length };
  },

  async model() {
    return MODEL;
  },

  async top50(stream = 'Standard') {
    return { questions: (await predictionsAll(await loadBundle(), stream)).slice(0, 50), stream };
  },

  async qotd(stream = 'Standard') {
    const bundle = await loadBundle();
    const pool = predictionsAll(bundle, stream).slice(0, 60);
    if (!pool.length) return { date: todayStr(), question: null };
    const hex = await sha256Hex(todayStr() + stream);
    const seed = BigInt('0x' + hex);
    const idx = Number(seed % BigInt(pool.length));
    return { date: todayStr(), question: pool[idx] };
  },

  async chapterPower(stream = 'Standard') {
    return { chapters: chapterPower(await loadBundle(), stream), stream };
  },

  async progress() {
    const bundle = await loadBundle();
    return { progress: progressMap(), stats: statsPayload(bundle) };
  },

  async setProgress(id, patch = {}) {
    const bundle = await loadBundle();
    if (!byId(bundle).has(id)) throw new ApiError('Question not found', 404);
    const hasCompleted = patch.completed !== undefined && patch.completed !== null;
    const hasBookmarked = patch.bookmarked !== undefined && patch.bookmarked !== null;
    if (!hasCompleted && !hasBookmarked) throw new ApiError('Provide completed and/or bookmarked', 400);

    const store = db();
    const current = store.progress[id] || {
      completed: false, bookmarked: false, completedAt: null, bookmarkedAt: null,
    };
    const ts = isoNow();
    const next = { ...current };
    if (hasCompleted) {
      const value = Boolean(patch.completed);
      if (value && !current.completed) next.completedAt = ts;
      if (!value) next.completedAt = null;
      next.completed = value;
    }
    if (hasBookmarked) {
      const value = Boolean(patch.bookmarked);
      if (value && !current.bookmarked) next.bookmarkedAt = ts;
      if (!value) next.bookmarkedAt = null;
      next.bookmarked = value;
    }
    next.updatedAt = ts;
    store.progress[id] = next;
    logActivity();
    return { questionId: id, progress: next };
  },

  async bulkProgress(ids = [], action) {
    const bundle = await loadBundle();
    if (!Array.isArray(ids) || !ids.length) throw new ApiError('ids must be a non-empty list', 400);
    if (!['complete', 'uncomplete', 'bookmark', 'unbookmark'].includes(action)) {
      throw new ApiError('Unknown action', 400);
    }
    const known = byId(bundle);
    const valid = [...new Set(ids)].filter(id => known.has(id));
    const store = db();
    const ts = isoNow();
    for (const id of valid) {
      const cur = store.progress[id] || {
        completed: false, bookmarked: false, completedAt: null, bookmarkedAt: null,
      };
      const next = { ...cur };
      if (action === 'complete') {
        if (!next.completed) next.completedAt = ts;
        next.completed = true;
      } else if (action === 'uncomplete') {
        next.completed = false;
        next.completedAt = null;
      } else if (action === 'bookmark') {
        if (!next.bookmarked) next.bookmarkedAt = ts;
        next.bookmarked = true;
      } else if (action === 'unbookmark') {
        next.bookmarked = false;
        next.bookmarkedAt = null;
      }
      next.updatedAt = ts;
      store.progress[id] = next;
    }
    logActivity();
    return { updated: valid.length, progress: progressMap() };
  },

  async resetProgress() {
    const store = db();
    store.progress = {};
    saveDb();
    return { reset: true };
  },

  async report(payload = {}) {
    const bundle = await loadBundle();
    const qid = sanitizeText(payload.questionId, 120);
    const reason = sanitizeText(payload.reason, 120);
    const details = sanitizeText(payload.details, 2000);
    if (!qid || !reason) throw new ApiError('questionId and reason are required', 400);
    if (!byId(bundle).has(qid)) throw new ApiError('Question not found', 404);
    const store = db();
    const id = store.nextReportId || 1;
    store.nextReportId = id + 1;
    store.reports.unshift({
      id,
      question_id: qid,
      reason,
      details,
      status: 'open',
      created_at: isoNow(),
    });
    store.reports = store.reports.slice(0, 200);
    saveDb();
    return { id, status: 'open', message: 'Report saved in this browser. Thank you for helping keep the bank accurate.' };
  },

  async research() {
    return researchPayload(await loadBundle());
  },

  async refreshResearch() {
    const bundle = await loadBundle();
    return {
      refreshed: false,
      status: researchPayload(bundle),
      message: 'Live research is not configured in this static build. The dated, verified web snapshot remains the source of truth.',
    };
  },

  async stats() {
    return statsPayload(await loadBundle());
  },

  async smartRevision(stream = 'Standard', limit = 12) {
    const bundle = await loadBundle();
    const cap = Math.min(30, Math.max(4, toInt(limit, 12)));
    const progress = progressMap();
    const pool = bundle.questions
      .filter(q => q.stream === stream && q.marks <= 3)
      .map(q => {
        const p = progress[q.id] || { completed: false, bookmarked: false };
        return {
          ...q,
          progress: p,
          _priority: q.importanceScore * (p.completed ? 0.45 : 1.0) + (p.completed ? 0 : 10),
        };
      })
      .sort((a, b) => b._priority - a._priority);

    const picked = [];
    const chapterCount = {};
    for (const q of pool) {
      if ((chapterCount[q.chapterId] || 0) >= 2) continue;
      chapterCount[q.chapterId] = (chapterCount[q.chapterId] || 0) + 1;
      const { _priority, ...clean } = q;
      picked.push(clean);
      if (picked.length >= cap) break;
    }
    return {
      questions: picked,
      strategy: 'High-importance, not-yet-completed questions with a maximum of two per chapter for balanced coverage.',
      stream,
    };
  },

  async lastMinute(stream = 'Standard', limit = 15) {
    const bundle = await loadBundle();
    const cap = Math.min(30, Math.max(5, toInt(limit, 15)));
    const progress = progressMap();
    const pool = bundle.questions
      .filter(q => q.stream === stream && q.marks <= 3)
      .map(q => ({ ...q, progress: progress[q.id] || { completed: false, bookmarked: false } }))
      .sort((a, b) => (b.predictionScore - a.predictionScore) || (b.webScore - a.webScore));
    return {
      questions: pool.slice(0, cap),
      strategy: 'Fast, high-signal questions: one-mark and short-answer items ranked by prediction score.',
      stream,
    };
  },

  async generateExam(body = {}) {
    const bundle = await loadBundle();
    const stream = body.stream || 'Standard';
    if (stream !== 'Standard' && stream !== 'Basic') throw new ApiError('stream must be Standard or Basic', 400);
    const mode = body.mode || 'quick';
    const chapters = Array.isArray(body.chapters) ? body.chapters : [];
    const duration = Number(body.duration) || ({ quick: 15, half: 45, full: 90, predicted: 90 }[mode] || 15);
    const difficulty = body.difficulty || 'All';

    let pool = bundle.questions.filter(q => q.stream === stream);
    if (chapters.length) pool = pool.filter(q => chapters.includes(q.chapterId));
    if (difficulty !== 'All') pool = pool.filter(q => q.difficulty === difficulty);
    if (!pool.length) throw new ApiError('No questions match those filters', 400);

    const pickSection = (count, marks) => {
      const candidates = shuffle(pool.filter(q => q.marks === marks));
      const picked = [];
      const seenCh = new Set();
      for (const q of candidates) {
        if (seenCh.has(q.chapterId) && seenCh.size < Math.min(8, count)) continue;
        picked.push(q);
        seenCh.add(q.chapterId);
        if (picked.length >= count) return picked;
      }
      const pickedIds = new Set(picked.map(q => q.id));
      for (const q of candidates) {
        if (!pickedIds.has(q.id)) {
          picked.push(q);
          pickedIds.add(q.id);
          if (picked.length >= count) return picked;
        }
      }
      return picked;
    };

    let picked = [];
    if (mode === 'quick') {
      const count = Number(body.count) || 10;
      const candidates = shuffle(pool.filter(q => q.marks <= 3));
      picked = candidates.slice(0, count);
      if (picked.length < count) {
        const pickedIds = new Set(picked.map(q => q.id));
        picked = picked.concat(pool.filter(q => !pickedIds.has(q.id)).slice(0, count - picked.length));
      }
    } else if (mode === 'half') {
      for (const [n, m] of [[10, 1], [3, 2], [4, 3], [2, 5]]) picked = picked.concat(pickSection(n, m));
    } else if (mode === 'predicted') {
      for (const [n, m] of [[14, 1], [3, 2], [3, 3], [2, 5], [1, 4]]) {
        const ranked = pool.filter(q => q.marks === m).sort((a, b) => b.predictionScore - a.predictionScore);
        picked = picked.concat(ranked.slice(0, n));
      }
    } else {
      for (const [n, m] of [[20, 1], [5, 2], [6, 3], [4, 5], [3, 4]]) picked = picked.concat(pickSection(n, m));
    }

    const seen = new Set();
    const ordered = [];
    for (const q of picked) {
      if (seen.has(q.id)) continue;
      seen.add(q.id);
      ordered.push(q);
    }
    if (!ordered.length) throw new ApiError('Could not build an exam from those filters', 400);
    ordered.sort((a, b) => (Number(a.qno) - Number(b.qno)) || cmp(String(a.part || ''), String(b.part || '')));

    const stamp = isoNow();
    const examId = 'exam_' + (await sha256Hex(stamp + Math.random())).slice(0, 12);
    const store = db();
    store.exams[examId] = {
      id: examId,
      stream,
      mode,
      chapters: JSON.stringify(chapters),
      question_ids: ordered.map(q => q.id),
      answers: null,
      status: 'active',
      duration_minutes: duration,
      started_at: stamp,
      submitted_at: null,
      time_taken_seconds: null,
      objective_score: null,
      objective_max: null,
      subjective_attempted: null,
      subjective_max: null,
      result: null,
    };
    logActivity();
    const totalMarks = ordered.reduce((s, q) => s + q.marks, 0);
    return {
      exam: {
        id: examId,
        stream,
        mode,
        durationMinutes: duration,
        startedAt: stamp,
        status: 'active',
        totalMarks,
        questionCount: ordered.length,
      },
      questions: ordered.map(stripAnswer),
    };
  },

  async getExam(id) {
    const bundle = await loadBundle();
    const exam = db().exams[id];
    if (!exam) throw new ApiError('Exam not found', 404);
    if (exam.status === 'submitted') return examReview(bundle, exam);
    const questions = exam.question_ids.map(qid => byId(bundle).get(qid)).filter(Boolean);
    return {
      exam: {
        id: exam.id,
        stream: exam.stream,
        mode: exam.mode,
        duration_minutes: exam.duration_minutes,
        started_at: exam.started_at,
        status: exam.status,
      },
      questions: questions.map(stripAnswer),
      totalMarks: questions.reduce((s, q) => s + q.marks, 0),
    };
  },

  async submitExam(id, body = {}) {
    const bundle = await loadBundle();
    const exam = db().exams[id];
    if (!exam) throw new ApiError('Exam not found', 404);
    if (exam.status === 'submitted') return examReview(bundle, exam);
    const answers = body.answers || {};
    if (typeof answers !== 'object' || Array.isArray(answers)) throw new ApiError('answers must be an object', 400);
    const questions = exam.question_ids.map(qid => byId(bundle).get(qid)).filter(Boolean);
    const timeTaken = body.timeTakenSeconds;

    let objectiveScore = 0;
    let objectiveMax = 0;
    let subjectiveAttempted = 0;
    let subjectiveMax = 0;
    const review = [];
    for (const q of questions) {
      const given = sanitizeText(answers[q.id], 4000);
      const correctLetter = normalizeAnswer(q.answer);
      const scorable = (q.format === 'MCQ' || q.format === 'Assertion-Reason') && correctLetter !== null;
      const givenLetter = given ? normalizeAnswer(given) : null;
      let isCorrect = null;
      if (scorable) {
        objectiveMax += q.marks;
        isCorrect = givenLetter === correctLetter;
        if (isCorrect) objectiveScore += q.marks;
      } else {
        subjectiveMax += q.marks;
        if (given.trim()) subjectiveAttempted += 1;
      }
      review.push({
        questionId: q.id,
        given,
        correctOption: correctLetter,
        answer: q.answer,
        isCorrect,
        marks: q.marks,
        scorable,
        steps: q.steps || [],
        markScheme: q.markScheme || [],
      });
    }

    Object.assign(exam, {
      status: 'submitted',
      answers: JSON.stringify(answers),
      submitted_at: isoNow(),
      time_taken_seconds: timeTaken ? Math.trunc(Number(timeTaken)) : null,
      objective_score: objectiveScore,
      objective_max: objectiveMax,
      subjective_attempted: subjectiveAttempted,
      subjective_max: subjectiveMax,
    });
    saveDb();
    logActivity();
    return {
      examId: id,
      objectiveScore,
      objectiveMax,
      subjectiveAttempted,
      subjectiveMax,
      review,
    };
  },

  async examHistory() {
    const rows = Object.values(db().exams)
      .slice()
      .sort((a, b) => cmp(b.started_at, a.started_at))
      .slice(0, 50)
      .map(e => {
        const out = { ...e };
        delete out.question_ids;
        delete out.answers;
        return out;
      });
    return { exams: rows };
  },
};

/* ------------------------------------------------------------- internals */

function normalizeParams(params) {
  const out = {};
  for (const [k, v] of Object.entries(params || {})) {
    if (v === undefined || v === null || v === '') continue;
    out[k] = Array.isArray(v) ? v.join(',') : String(v);
  }
  return out;
}

function splitList(value) {
  return String(value || '').split(',').filter(Boolean);
}

function toInt(value, fallback) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

function sortQuestions(rows, sort) {
  const list = rows.slice();
  const cmpNum = (a, b, field) => b[field] - a[field];
  switch (sort) {
    case 'importance':
      return list.sort((a, b) => cmpNum(a, b, 'importanceScore') || cmpNum(a, b, 'predictionScore'));
    case 'web':
      return list.sort((a, b) => cmpNum(a, b, 'webScore') || cmpNum(a, b, 'importanceScore'));
    case 'pyq':
      return list.sort((a, b) => cmpNum(a, b, 'pyqScore') || cmpNum(a, b, 'importanceScore'));
    case 'marks':
      return list.sort((a, b) => cmpNum(a, b, 'marks') || cmpNum(a, b, 'predictionScore'));
    case 'newest':
      return list.sort((a, b) => (b.year - a.year) || cmp(a.paperId, b.paperId) || cmp(a.id, b.id));
    case 'oldest':
      return list.sort((a, b) => (a.year - b.year) || cmp(a.paperId, b.paperId) || cmp(a.id, b.id));
    case 'chapter':
      return list.sort((a, b) => cmp(a.chapterId, b.chapterId) || cmp(a.id, b.id));
    case 'number':
      return list.sort((a, b) => cmp(a.paperId, b.paperId) || cmp(a.id, b.id));
    case 'prediction':
    default:
      return list.sort((a, b) => cmpNum(a, b, 'predictionScore') || cmpNum(a, b, 'importanceScore') || cmpNum(a, b, 'marks'));
  }
}

function predictionsAll(bundle, stream) {
  const progress = progressMap();
  const seen = new Set();
  const reps = [];
  for (const q of bundle.questions) {
    if (q.stream !== stream) continue;
    if (seen.has(q.conceptKey)) continue;
    seen.add(q.conceptKey);
    reps.push({ ...q, progress: progress[q.id] || { completed: false, bookmarked: false } });
  }
  reps.sort((a, b) => (b.predictionScore - a.predictionScore) || (b.importanceScore - a.importanceScore));
  reps.forEach((q, i) => { q.rank = i + 1; });
  return reps;
}

function examReview(bundle, exam) {
  const questions = exam.question_ids.map(qid => byId(bundle).get(qid)).filter(Boolean);
  const answers = JSON.parse(exam.answers || '{}');
  const review = questions.map(q => {
    const given = answers[q.id] || '';
    const correctLetter = normalizeAnswer(q.answer);
    const scorable = (q.format === 'MCQ' || q.format === 'Assertion-Reason') && correctLetter !== null;
    const givenLetter = given ? normalizeAnswer(given) : null;
    return {
      question: stripAnswer(q),
      given,
      correctOption: correctLetter,
      answer: q.answer,
      isCorrect: scorable ? givenLetter === correctLetter : null,
      scorable,
      steps: q.steps || [],
      markScheme: q.markScheme || [],
      progress: null,
    };
  });
  return {
    exam: {
      id: exam.id,
      stream: exam.stream,
      mode: exam.mode,
      status: exam.status,
      startedAt: exam.started_at,
      submittedAt: exam.submitted_at,
      timeTakenSeconds: exam.time_taken_seconds,
      objectiveScore: exam.objective_score,
      objectiveMax: exam.objective_max,
      subjectiveAttempted: exam.subjective_attempted,
      subjectiveMax: exam.subjective_max,
    },
    review,
  };
}
