/* About, privacy and terms */

import { state } from '../store.js';
import { esc, icon } from '../ui.js';

export async function render(app) {
  const snapshot = state.research?.snapshot || state.meta?.generated || '—';

  app.innerHTML = `<div class="view">
    <div class="page-head">
      <div>
        <div class="eyebrow">About this project</div>
        <h1 class="page-title">Independent by design. <span class="gradient-text">Local by default.</span></h1>
        <p class="page-sub">MATHPULSE AI is an independent study workspace for CBSE Class 10 Mathematics. It is not affiliated with, endorsed by or connected to CBSE.</p>
      </div>
      <div class="page-actions">
        <a class="btn btn-sm" href="#/predictions">${icon('sparkles')} How the model works</a>
        <a class="btn btn-sm btn-primary" href="#/questions">${icon('list')} Browse questions</a>
      </div>
    </div>

    <div class="grid grid-2 section">
      <section class="glass panel">
        <div class="panel-head"><div><div class="panel-title">What this site is</div><div class="panel-sub">A transparent practice and revision tool.</div></div></div>
        <div class="callout" style="margin-bottom:12px">${icon('info')}<div>
          <b>No affiliation.</b> MATHPULSE AI is an independent project. CBSE has not reviewed, approved or endorsed this site, its rankings or its predictions.
        </div></div>
        <p class="muted small" style="line-height:1.7">
          The question bank is built from official CBSE sample papers and previous-year board papers. Each question keeps its source link and marking scheme, and the four rankings are described openly on the methodology page. Where a question refers to a printed figure, the figure is cropped from the same official CBSE PDF and shown with the question, so no diagram is redrawn or invented. Predictions are comparative heuristics based on syllabus weightage, concept recurrence, recency and format slots. They are not leaked papers and they do not guarantee what will appear in any exam.
        </p>
        <div class="kpi-strip" style="margin-top:12px">
          <span class="kpi">Questions <b>${esc(state.meta?.totalQuestions || 352)}</b></span>
          <span class="kpi">Chapters <b>${esc(state.meta?.chapters || 14)}</b></span>
          <span class="kpi">Web snapshot <b>${esc(snapshot)}</b></span>
        </div>
      </section>

      <section class="glass panel">
        <div class="panel-head"><div><div class="panel-title">Privacy: everything stays in this browser</div><div class="panel-sub">No accounts. No analytics. No uploads.</div></div></div>
        <p class="muted small" style="line-height:1.7">
          Progress, bookmarks, study activity, exam attempts and reported issues are saved in this browser's local storage. They are never sent to a server, because this static site has no backend. Other visitors cannot see your data, and you cannot see theirs.
        </p>
        <ul class="small muted" style="margin:12px 0 0 18px;line-height:1.8">
          <li>No cookies are used for tracking.</li>
          <li>No third-party analytics or advertising scripts are loaded.</li>
          <li>Clearing site data, using private mode or switching browsers starts a fresh profile.</li>
          <li>Exported JSON files are created on your device and are not uploaded.</li>
        </ul>
      </section>
    </div>

    <div class="grid grid-2 section">
      <section class="glass panel">
        <div class="panel-head"><div><div class="panel-title">Your controls</div><div class="panel-sub">You own the data on this device.</div></div></div>
        <div class="pill-group">
          <a class="btn btn-sm" href="#/progress">${icon('activity')} Open My Progress</a>
          <button class="btn btn-sm btn-ghost" id="about-export">${icon('download')} Export JSON</button>
        </div>
        <p class="faint small" style="margin-top:12px;line-height:1.7">
          The export includes your completion, bookmarks and study statistics. Use the reset control on My Progress to clear completion and bookmarks; exam history is kept until you clear site data.
        </p>
      </section>

      <section class="glass panel">
        <div class="panel-head"><div><div class="panel-title">Sources and corrections</div><div class="panel-sub">Official papers and a dated web snapshot.</div></div></div>
        <p class="muted small" style="line-height:1.7">Official CBSE 2025-26 sample papers used to verify the bank:</p>
        <div class="evidence-list" style="margin-top:8px">
          <a href="https://cbseacademic.nic.in/web_material/SQP/ClassX_2025_26/MathsStandard-SQP.pdf" target="_blank" rel="noopener noreferrer">${icon('external')} Mathematics Standard — Sample Question Paper<span class="domain">cbseacademic.nic.in</span></a>
          <a href="https://cbseacademic.nic.in/web_material/SQP/ClassX_2025_26/MathsStandard-MS.pdf" target="_blank" rel="noopener noreferrer">${icon('external')} Mathematics Standard — Marking Scheme<span class="domain">cbseacademic.nic.in</span></a>
          <a href="https://cbseacademic.nic.in/web_material/SQP/ClassX_2025_26/MathsBasic-SQP.pdf" target="_blank" rel="noopener noreferrer">${icon('external')} Mathematics Basic — Sample Question Paper<span class="domain">cbseacademic.nic.in</span></a>
          <a href="https://cbseacademic.nic.in/web_material/SQP/ClassX_2025_26/MathsBasic-MS.pdf" target="_blank" rel="noopener noreferrer">${icon('external')} Mathematics Basic — Marking Scheme<span class="domain">cbseacademic.nic.in</span></a>
        </div>
        <p class="faint small" style="margin-top:12px;line-height:1.7">
          Found a mistake? Open the question and use <b>Report an issue</b>. The report is saved in this browser; if this site is published from a public repository, open an issue there and paste your exported JSON so the maintainer can correct the bank.
        </p>
      </section>
    </div>

    <section class="section">
      <div class="glass panel">
        <div class="panel-head"><div><div class="panel-title">Terms of use</div><div class="panel-sub">Plain-language summary.</div></div></div>
        <div class="grid grid-2">
          <div>
            <p class="small muted" style="line-height:1.75"><b>Educational use.</b> This site is provided for personal study and revision. You may read, print and use the material for your own learning.</p>
            <p class="small muted" style="line-height:1.75"><b>No guarantees.</b> Rankings, predictions and worked solutions are best-effort study aids. They may contain errors, and they are not a substitute for the official syllabus, textbooks or teacher guidance.</p>
          </div>
          <div>
            <p class="small muted" style="line-height:1.75"><b>Accuracy.</b> Question text and solutions are transcribed from public papers. Always check the linked official source and marking scheme before relying on an answer.</p>
            <p class="small muted" style="line-height:1.75"><b>No warranty.</b> The site is provided “as is”, without warranties of any kind. The maintainer is not liable for decisions made from its rankings or predictions.</p>
          </div>
        </div>
      </div>
    </section>
  </div>`;

  app.querySelector('#about-export')?.addEventListener('click', () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      stats: state.stats,
      progress: state.progress,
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
  });
}
