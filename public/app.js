const state = {
  tab: 'overview',
  data: null,
  lastPack: null,
  research: [],
  liVariants: [],
  liProvider: '',
  liPlaybook: null,
  ytFilter: 'all',
  gbpLiveAudit: null,
  schemaJson: '',
  oauthNotice: null,
  videoPlan: null,
  trendMode: 'research',
  trendLang: 'german',
  trendResearch: null,
  trendRef: null,
  trendAudio: null
};

const TAB_META = {
  overview: ['Command Center', 'Unified $0/month automation hub for DREAMZ Language Academy (Model Town, Rohtak & Live Online)'],
  studio: ['Omnichannel Content Studio', 'Turn one topic into 6 platform-native assets across LinkedIn, X (@DreamzLanguageAcademy), GBP, and YouTube'],
  linkedin: ['LinkedIn Autonomous Strategist', 'Competitor radar, winning post-right-now generator, hot-take comments & safe company/personal publishing'],
  twitter: ['X / Twitter — @DreamzLanguageAcademy', 'Company account ONLY (personal X removed) with $0 1-Click Intent Launchers'],
  gbp: ['GBP SEO / GEO / AEO Lab', 'Dominate Model Town Rohtak Map Pack, Google AI Overviews, ChatGPT, and Perplexity citations'],
  trends: ['Trend & Reference Reel Lab', 'Research viral Reels, reverse-engineer any reference video or trending audio, generate 3D + HD B-roll plans & copy-paste LinkedIn posts'],
  youtube: ['YouTube Long & Shorts', 'Scripts, hooks, chapters, SEO metadata, thumbnail prompts & replies for @DreamzLanguageAcademy'],
  inbox: ['Unified Reply Inbox', 'AI intent detection (HOT LEAD / QUESTION / PRAISE) and voice-matched replies across all channels'],
  settings: ['Free Stack & Live Connectors', 'DREAMZ NAP profile, local Ollama, free Groq/Gemini keys, and 1-Click Google OAuth']
};

const PLATFORM_META = {
  linkedin_personal: { label: 'LI Personal', cls: 'b-linkedin' },
  linkedin_company: { label: 'LI Company', cls: 'b-linkedin' },
  x_company: { label: 'X @DREAMZ', cls: 'b-x' },
  gbp: { label: 'GBP Local', cls: 'b-gbp' },
  youtube_long: { label: 'YT Long', cls: 'b-youtube' },
  youtube_short: { label: 'YT Short', cls: 'b-youtube' },
  youtube: { label: 'YouTube', cls: 'b-youtube' },
  x: { label: 'X', cls: 'b-x' },
  linkedin: { label: 'LinkedIn', cls: 'b-linkedin' }
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }) + ' IST';
  } catch {
    return iso;
  }
}

function toast(msg, type = 'ok') {
  const wrap = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type === 'err' ? 'toast-err' : 'toast-ok'}`;
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

async function copyText(text, label = 'Copied to clipboard!') {
  try {
    await navigator.clipboard.writeText(text);
    toast(label);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    toast(label);
  }
}

async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data?.result?.message || `HTTP ${res.status}`);
  return data;
}

async function refreshState(render = true) {
  state.data = await api('/api/state');
  updateChrome();
  if (render) renderView();
}

function updateChrome() {
  if (!state.data) return;
  const { stats, settings } = state.data;
  const badge = document.getElementById('nav-inbox-badge');
  badge.textContent = stats.pendingReplies;
  const modePill = document.getElementById('sidebar-mode-pill');
  modePill.textContent = settings.liveMode ? 'Mode: LIVE Official APIs' : 'Mode: Dry-Run (Safe • $0)';
  document.getElementById('page-title').textContent = TAB_META[state.tab][0];
  document.getElementById('page-subtitle').textContent = TAB_META[state.tab][1];
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === state.tab);
  });
}

function pBadge(platform) {
  const m = PLATFORM_META[platform] || { label: platform, cls: 'b-muted' };
  return `<span class="badge ${m.cls}">${esc(m.label)}</span>`;
}

function statusBadge(status) {
  const cls = status === 'published' || status === 'replied' || status === 'posted'
    ? 'b-ok'
    : status === 'scheduled' || status === 'ready'
    ? 'b-hot'
    : status === 'failed'
    ? 'badge'
    : 'b-muted';
  const style = status === 'failed' ? 'style="background:rgba(239,68,68,.2);color:#fca5a5"' : '';
  return `<span class="badge ${cls}" ${style}>${esc(status)}</span>`;
}

function langOptions(selected = 'ielts') {
  return (state.data?.academy?.languages || [])
    .map((l) => `<option value="${esc(l.id)}" ${l.id === selected ? 'selected' : ''}>${esc(l.name)} (${esc(l.exam)})</option>`)
    .join('');
}

function renderQueueCard(item) {
  const extraMeta = item.seoAudit ? `<span class="badge b-gbp">SEO/GEO/AEO: ${item.seoAudit.score}/100</span>` : '';
  const intentBtn = item.intentUrl
    ? `<a class="btn btn-success btn-sm" href="${esc(item.intentUrl)}" target="_blank" rel="noopener">Open in X (Free) ↗</a>`
    : '';
  return `
    <div class="item-card" data-id="${esc(item.id)}">
      <div class="item-top">
        <div class="chips">
          ${pBadge(item.platform)}
          ${statusBadge(item.status)}
          ${extraMeta}
          <span class="meta-text">${esc(item.languageId || '')} • ${fmtTime(item.scheduledFor)}</span>
        </div>
        <div class="item-actions">
          <button class="btn btn-ghost btn-sm" data-action="copy-queue" data-id="${esc(item.id)}">Copy</button>
          ${intentBtn}
          ${item.status !== 'published' ? `<button class="btn btn-primary btn-sm" data-action="publish-queue" data-id="${esc(item.id)}">Publish Now</button>` : ''}
          <button class="btn btn-danger btn-sm" data-action="delete-queue" data-id="${esc(item.id)}">Delete</button>
        </div>
      </div>
      <strong>${esc(item.title)}</strong>
      <div class="pre-body">${esc(item.body)}</div>
      ${item.description ? `<div class="meta-text"><strong>SEO Description:</strong> ${esc(item.description.slice(0, 180))}${item.description.length > 180 ? '…' : ''}</div>` : ''}
      ${item.pinnedComment ? `<div class="meta-text"><strong>Pinned Comment:</strong> ${esc(item.pinnedComment)}</div>` : ''}
      ${item.thumbnailPrompt ? `<div class="meta-text"><strong>Thumbnail Prompt:</strong> ${esc(item.thumbnailPrompt)}</div>` : ''}
      ${item.lastResult ? `<div class="meta-text">Last run: ${esc(item.lastResult)}</div>` : ''}
    </div>
  `;
}

function renderOverview() {
  const { stats, connectorStatus, aiStatus, contentQueue, logs, napAudit } = state.data;
  const upcoming = contentQueue.slice(0, 4);
  return `
    <div class="stack">
      <div class="grid-4">
        <div class="kpi">
          <div class="kpi-label">Total Monthly Cost</div>
          <div class="kpi-value kpi-ok">$0.00</div>
          <div class="kpi-foot">Active AI: ${esc(aiStatus.activeProvider)}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Queued & Scheduled</div>
          <div class="kpi-value">${stats.scheduled} <span style="font-size:15px;color:var(--text-muted)">/ ${stats.totalQueued}</span></div>
          <div class="kpi-foot">${stats.drafts} drafts • ${stats.published} published</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Hot Leads in Inbox</div>
          <div class="kpi-value kpi-warn">${stats.hotLeads}</div>
          <div class="kpi-foot">${stats.pendingReplies} total pending replies</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">LinkedIn Hot-Takes Ready</div>
          <div class="kpi-value">${stats.linkedinReady}</div>
          <div class="kpi-foot">GBP NAP Readiness: ${napAudit.score}%</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Platform Connectors ($0 Official-API Stack)</h2>
            <p class="card-sub">Everything works immediately in Dry-Run + 1-Click Free Intent mode; connect free official keys anytime.</p>
          </div>
          <button class="btn btn-ghost btn-sm" data-goto="settings">Configure Connectors →</button>
        </div>
        <div class="grid-3">
          ${Object.values(connectorStatus).map((c) => `
            <div class="item-card">
              <div class="item-top">
                <strong>${esc(c.name)}</strong>
                <span class="badge ${c.mode === 'ready' ? 'b-ok' : c.mode === 'intent_free' ? 'b-x' : 'b-muted'}">${esc(c.mode.replace('_', ' '))}</span>
              </div>
              <div class="meta-text">${esc(c.cost)}</div>
              <div class="meta-text">${esc(c.capabilities.join(' • '))}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Recent Queue</h2>
            <button class="btn btn-ghost btn-sm" data-goto="studio">Open Studio →</button>
          </div>
          <div class="stack">${upcoming.length ? upcoming.map(renderQueueCard).join('') : '<div class="meta-text">No queued items yet.</div>'}</div>
        </div>
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Live Execution Log</h2>
            <span class="badge b-ok">Scheduler ${state.data.settings.schedulerEnabled ? 'ON' : 'PAUSED'}</span>
          </div>
          <div class="log-list">
            ${logs.map((l) => `
              <div class="log-row">
                <span class="log-time">${esc(fmtTime(l.timestamp).replace(' IST', ''))}</span>
                <span class="log-scope">${esc(l.scope)}</span>
                <span>${esc(l.message)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderStudio() {
  const queue = state.data.contentQueue;
  return `
    <div class="stack">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">1 Idea → 6 Platform-Native Assets</h2>
            <p class="card-sub">Generates LinkedIn (Personal + Company), X (@DreamzLanguageAcademy), GBP SEO/GEO/AEO, YouTube Long-Form & Shorts.</p>
          </div>
          <span class="badge b-ok">AI: ${esc(state.data.aiStatus.activeProvider)} ($0)</span>
        </div>
        <form id="form-generate-pack">
          <div class="form-row">
            <label>Topic / Hot Take / Student Pain Point</label>
            <input id="pack-topic" placeholder="e.g. Why memorizing IELTS cue cards ruins your Speaking score" required />
          </div>
          <div class="form-grid">
            <div class="form-row">
              <label>Course / Language</label>
              <select id="pack-lang">${langOptions('ielts')}</select>
            </div>
            <div class="form-row">
              <label>Voice Angle</label>
              <select id="pack-angle">
                <option value="contrarian">Contrarian / Bold Founder Hot Take</option>
                <option value="value">Actionable 3-Step Framework</option>
                <option value="myth_buster">Myth-Buster (Classroom Reality)</option>
              </select>
            </div>
          </div>
          <div class="item-actions">
            <button type="submit" class="btn btn-primary">✦ Generate & Queue All 6 Assets</button>
            <label style="display:inline-flex;align-items:center;gap:6px;margin:0;cursor:pointer;">
              <input type="checkbox" id="pack-autoschedule" checked style="width:auto;" />
              Auto-schedule at optimal IST windows
            </label>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Topic Research Radar</h2>
            <p class="card-sub">Click any trending angle to load it directly into the generator above.</p>
          </div>
          <button class="btn btn-ghost btn-sm" id="btn-refresh-research">↻ Refresh Ideas</button>
        </div>
        <div class="grid-3">
          ${state.research.map((r) => `
            <div class="item-card">
              <div class="item-top">
                <span class="badge b-hot">Heat ${r.heat}</span>
                <span class="meta-text">${esc(r.languageName)}</span>
              </div>
              <strong>${esc(r.topic)}</strong>
              <div class="meta-text">${esc(r.category)} • ${esc(r.platformFit.join(', '))}</div>
              <button class="btn btn-ghost btn-sm" data-action="use-research" data-topic="${esc(r.topic)}" data-lang="${esc(r.languageId)}" data-angle="${esc(r.angle)}">Use This Topic →</button>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Master Content Queue (${queue.length})</h2>
        </div>
        <div class="stack">${queue.map(renderQueueCard).join('')}</div>
      </div>
    </div>
  `;
}

function renderLinkedIn() {
  const targets = state.data.linkedinTargets || [];
  const liPosts = state.data.contentQueue.filter((q) => q.platform.startsWith('linkedin_'));
  const pb = state.liPlaybook;
  return `
    <div class="stack">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">⚔ Competitor Radar & Winning Playbook</h2>
            <p class="card-sub">Shows what competitors are doing, their weak spots, exact comment to drop, and the exact post DREAMZ should publish RIGHT NOW.</p>
          </div>
          <div class="item-actions">
            <select id="li-playbook-lang" style="width:auto">${langOptions('ielts')}</select>
            <button class="btn btn-primary btn-sm" id="btn-gen-playbook">${pb ? '↻ Refresh Playbook' : 'Generate Today’s Playbook'}</button>
          </div>
        </div>
        ${pb ? `
          <div class="stack">
            <div class="item-card" style="border-color:rgba(16,185,129,0.45)">
              <div class="item-top">
                <div class="chips"><span class="badge b-ok">POST RIGHT NOW</span><strong>${esc(pb.postRightNow?.title || '')}</strong><span class="meta-text">${esc(pb.providerUsed || '')}</span></div>
                <div class="item-actions">
                  <button class="btn btn-ghost btn-sm" data-action="copy-raw" data-text="${esc(pb.postRightNow?.body || '')}">Copy Post</button>
                  <button class="btn btn-success btn-sm" id="btn-queue-playbook-post">Queue for LinkedIn</button>
                </div>
              </div>
              <div class="meta-text"><strong>Why now:</strong> ${esc(pb.postRightNow?.whyNow || '')}</div>
              <div class="pre-body">${esc(pb.postRightNow?.body || '')}</div>
            </div>
            <div class="grid-2">
              ${(pb.competitors || []).map((c) => `
                <div class="item-card">
                  <div class="item-top">
                    <strong>${esc(c.name)}</strong>
                    <a class="btn btn-ghost btn-sm" href="https://www.linkedin.com/search/results/content/?keywords=${encodeURIComponent(c.searchQuery || c.name)}" target="_blank" rel="noopener">Find Posts ↗</a>
                  </div>
                  <div class="meta-text"><strong>What they do:</strong> ${esc(c.whatTheyDo)}</div>
                  <div class="meta-text"><strong>Weak spot:</strong> ${esc(c.weakSpot)}</div>
                  <div class="meta-text" style="color:#6ee7b7"><strong>DREAMZ Move:</strong> ${esc(c.dreamzMove)}</div>
                  <div class="pre-body" style="max-height:140px">${esc(c.commentToDrop)}</div>
                  <button class="btn btn-primary btn-sm" data-action="copy-raw" data-text="${esc(c.commentToDrop)}">Copy Attack Comment</button>
                </div>
              `).join('')}
            </div>
          </div>
        ` : '<div class="meta-text">Click <strong>Generate Today’s Playbook</strong> to scan competitor archetypes, generate winning counter-positioning, and draft the exact post to publish right now (powered by Groq / local Ollama / built-in).</div>'}
      </div>

      <div class="callout">
        <strong>Safe Autonomous LinkedIn Rule:</strong> Official LinkedIn API publishes posts automatically once <code>LINKEDIN_ACCESS_TOKEN</code> + URN are added in Settings. Outbound commenting on other companies stays 1-click so your real account never gets banned by LinkedIn anti-bot detection.
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Hot-Take Comment Generator</h2>
          </div>
          <form id="form-li-comment">
            <div class="form-row">
              <label>Company / Brand / Post Category</label>
              <input id="li-company" placeholder="e.g. Big EdTech chain / Corporate HR firm / Study-abroad agency" required />
            </div>
            <div class="form-row">
              <label>Paste Their Post Text or Claim</label>
              <textarea id="li-post-text" placeholder="Paste the LinkedIn post you want to drop a sharp contrarian comment on…"></textarea>
            </div>
            <div class="form-row">
              <label>Target Post URL (optional)</label>
              <input id="li-post-url" placeholder="https://www.linkedin.com/posts/..." />
            </div>
            <div class="form-grid">
              <div class="form-row">
                <label>Edge / Style</label>
                <select id="li-style">
                  <option value="contrarian">Sharp Contrarian (High Debate)</option>
                  <option value="myth_buster">Myth-Buster (Real Classroom Proof)</option>
                  <option value="witty">Witty Founder Call-Out</option>
                </select>
              </div>
              <div class="form-row">
                <label>Dreamz Expertise Angle</label>
                <select id="li-lang">${langOptions('ielts')}</select>
              </div>
            </div>
            <button type="submit" class="btn btn-primary">Generate 3 Spicy Comment Variants</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Generated Variants</h2>
            ${state.liProvider ? `<span class="badge b-ok">${esc(state.liProvider)}</span>` : ''}
          </div>
          <div class="stack">
            ${state.liVariants.length ? state.liVariants.map((v, i) => `
              <div class="item-card">
                <div class="item-top">
                  <strong>${esc(v.label)}</strong>
                  <span class="badge b-hot">Hook Score ${v.hookScore || 90}</span>
                </div>
                <div class="pre-body">${esc(v.text)}</div>
                <div class="meta-text">Why it works: ${esc(v.whyItWorks || '')}</div>
                <div class="item-actions">
                  <button class="btn btn-ghost btn-sm" data-action="copy-li-var" data-idx="${i}">Copy</button>
                  <button class="btn btn-success btn-sm" data-action="save-li-var" data-idx="${i}">Save to Target Queue</button>
                </div>
              </div>
            `).join('') : '<div class="meta-text">Paste a post on the left and click Generate to create 3 scroll-stopping founder comments.</div>'}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h2 class="card-title">Saved Target Comment Queue (${targets.length})</h2></div>
        <div class="stack">
          ${targets.map((t) => `
            <div class="item-card">
              <div class="item-top">
                <div class="chips">${pBadge('linkedin')} ${statusBadge(t.status)} <strong>${esc(t.company)}</strong></div>
                <div class="item-actions">
                  <button class="btn btn-ghost btn-sm" data-action="copy-raw" data-text="${esc(t.generatedComment)}">Copy Comment</button>
                  <a class="btn btn-primary btn-sm" href="${esc(t.targetUrl || 'https://www.linkedin.com/feed/')}" target="_blank" rel="noopener">Open LinkedIn ↗</a>
                  ${t.status !== 'posted' ? `<button class="btn btn-success btn-sm" data-action="mark-li-posted" data-id="${esc(t.id)}">Mark Posted</button>` : ''}
                  <button class="btn btn-danger btn-sm" data-action="delete-li-target" data-id="${esc(t.id)}">Delete</button>
                </div>
              </div>
              <div class="meta-text">Post claim: ${esc(t.postTopic)}</div>
              <div class="pre-body">${esc(t.generatedComment)}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h2 class="card-title">LinkedIn Publishing Queue (${liPosts.length})</h2></div>
        <div class="stack">${liPosts.map(renderQueueCard).join('') || '<div class="meta-text">No LinkedIn posts queued yet.</div>'}</div>
      </div>
    </div>
  `;
}

function renderTwitter() {
  const all = state.data.contentQueue.filter((q) => q.platform === 'x_company');
  return `
    <div class="stack">
      <div class="callout">
        <strong>Company X Account Only — <code>@DreamzLanguageAcademy</code>:</strong> Personal X account has been removed everywhere. Use the free <strong>1-Click X Intent Launcher</strong> (zero paid API needed) — or add <code>X_COMPANY_ACCESS_TOKEN</code> in Settings if you later subscribe to X API.
        <br/><a class="btn btn-ghost btn-sm" style="margin-top:6px" href="https://x.com/i/flow/signup" target="_blank" rel="noopener">Create @DreamzLanguageAcademy on X ↗</a>
      </div>

      <div class="card">
        <div class="card-header"><h2 class="card-title">Quick Composer — @DreamzLanguageAcademy</h2></div>
        <form id="form-x-quick">
          <div class="form-row">
            <label>Course</label>
            <select id="xq-lang">${langOptions('english')}</select>
          </div>
          <div class="form-row">
            <label>Tweet Copy (≤ 280 chars)</label>
            <textarea id="xq-body" maxlength="280" placeholder="Drop a sharp truth bomb, micro-lesson, or batch update for DREAMZ Language Academy…" required></textarea>
          </div>
          <button type="submit" class="btn btn-primary">Queue Tweet + Build Free Intent URL</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Company X Queue (${all.length})</h2>
        </div>
        <div class="stack">${all.map(renderQueueCard).join('') || '<div class="meta-text">No tweets queued yet.</div>'}</div>
      </div>
    </div>
  `;
}

function renderGbp() {
  const { geoPrompts, napAudit, customFaqs } = state.data;
  const gbpPosts = state.data.contentQueue.filter((q) => q.platform === 'gbp');
  const audit = state.gbpLiveAudit;
  return `
    <div class="stack">
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Live SEO / GEO / AEO Scorer</h2>
              <p class="card-sub">Test any GBP post or website blurb for Rohtak + Haryana + AI Search citations.</p>
            </div>
          </div>
          <form id="form-gbp-analyze">
            <div class="form-row">
              <label>Target Course</label>
              <select id="gbp-lang">${langOptions('ielts')}</select>
            </div>
            <div class="form-row">
              <label>Draft Text</label>
              <textarea id="gbp-text" placeholder="Looking for the best IELTS coaching in Rohtak or live online classes? At Dreamz Language Academy…"></textarea>
            </div>
            <div class="item-actions">
              <button type="submit" class="btn btn-primary">Analyze SEO / GEO / AEO</button>
              <button type="button" class="btn btn-ghost" id="btn-save-gbp-post">Save to GBP Queue</button>
            </div>
          </form>
          ${audit ? `
            <div style="margin-top:16px">
              <div class="score-bar-wrap">
                <div class="score-bar-head"><span>Overall Visibility Score</span><strong>${audit.score}/100</strong></div>
                <div class="score-bar-bg"><div class="score-bar-fill" style="width:${audit.score}%"></div></div>
              </div>
              <div class="grid-3" style="margin:10px 0">
                <div class="kpi"><div class="kpi-label">Local SEO</div><div class="kpi-value" style="font-size:22px">${audit.seoScore}%</div></div>
                <div class="kpi"><div class="kpi-label">GEO (AI Cite)</div><div class="kpi-value" style="font-size:22px">${audit.geoScore}%</div></div>
                <div class="kpi"><div class="kpi-label">AEO (Answers)</div><div class="kpi-value" style="font-size:22px">${audit.aeoScore}%</div></div>
              </div>
              ${audit.checks.map((c) => `
                <div class="check-row">
                  <span class="${c.pass ? 'check-ok' : 'check-miss'}">${c.pass ? '✓' : '△'}</span>
                  <span class="badge b-muted">${esc(c.group)}</span>
                  <span>${esc(c.label)}</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">NAP & Entity Readiness (${napAudit.score}%)</h2>
            <button class="btn btn-ghost btn-sm" data-goto="settings">Update Details</button>
          </div>
          ${napAudit.items.map((i) => `
            <div class="check-row">
              <span class="${i.ok ? 'check-ok' : 'check-miss'}">${i.ok ? '✓' : '!'}</span>
              <div>
                <div style="font-weight:600">${esc(i.field)}</div>
                <div class="meta-text">${esc(i.note)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">AI Search / GEO Citation Prompt Matrix</h2>
            <p class="card-sub">Queries Dreamz Language Academy should own across Google, ChatGPT, Perplexity & Gemini.</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Search / AI Prompt</th><th>Intent</th><th>Course</th><th>Winning Asset</th></tr></thead>
            <tbody>
              ${geoPrompts.map((p) => `
                <tr>
                  <td>${esc(p.prompt)}</td>
                  <td><span class="badge b-gbp">${esc(p.intent)}</span></td>
                  <td>${esc(p.targetLang)}</td>
                  <td class="meta-text">${esc(p.recommendedAsset)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">AEO FAQ Schema Builder (${customFaqs.length} custom)</h2>
          </div>
          <form id="form-faq">
            <div class="form-row"><label>Question (how real students ask AI/Google)</label><input id="faq-q" required placeholder="How much time does German A1 take in Rohtak?" /></div>
            <div class="form-row"><label>Direct Answer-First Response</label><textarea id="faq-a" required placeholder="German A1 typically takes 8–10 weeks at Dreamz Language Academy…"></textarea></div>
            <button type="submit" class="btn btn-primary btn-sm">Add to FAQ Schema</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">JSON-LD Schema (Paste on Website)</h2>
              <p class="card-sub">Includes LocalBusiness + EducationalOrganization + all 7 Courses + FAQPage.</p>
            </div>
            <div class="item-actions">
              <button class="btn btn-success btn-sm" id="btn-copy-schema">Copy JSON-LD</button>
            </div>
          </div>
          <div class="code-box">${esc(state.schemaJson || 'Loading schema…')}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h2 class="card-title">GBP Posts Queue (${gbpPosts.length})</h2></div>
        <div class="stack">${gbpPosts.map(renderQueueCard).join('')}</div>
      </div>
    </div>
  `;
}

function renderTrends() {
  const mode = state.trendMode || 'research';
  const lang = state.trendLang || 'german';
  const tr = state.trendResearch;
  const rf = state.trendRef;
  const au = state.trendAudio;

  return `
    <div class="stack">
      <div class="card" style="border-color:rgba(250,204,21,0.35)">
        <div class="card-header">
          <div>
            <h2 class="card-title">⚡ Trending Reel Research & Reverse-Engineering Engine</h2>
            <p class="card-sub">3D kinetic glass overlays + real HD B-roll + exact beat-drop cut timing + non-Indian creator voice + silent phones/address outro + ready copy-paste LinkedIn posts.</p>
          </div>
          <div class="chips">
            <button class="chip ${mode === 'research' ? 'active' : ''}" data-trendmode="research">🔥 Research Trends</button>
            <button class="chip ${mode === 'reference' ? 'active' : ''}" data-trendmode="reference">🎥 Clone Reference Video</button>
            <button class="chip ${mode === 'audio' ? 'active' : ''}" data-trendmode="audio">🎵 Build From Audio</button>
          </div>
        </div>

        ${mode === 'research' ? `
          <form id="form-trend-research">
            <div class="form-grid">
              <div class="form-row">
                <label>Target Course / Language</label>
                <select id="tr-lang">${langOptions(lang)}</select>
              </div>
              <div class="form-row" style="display:flex;align-items:flex-end">
                <button type="submit" class="btn btn-primary" style="width:100%">🔥 Research Latest Viral Reel Formats</button>
              </div>
            </div>
          </form>
        ` : mode === 'reference' ? `
          <form id="form-trend-ref">
            <div class="form-grid">
              <div class="form-row">
                <label>Reference Reel / Short URL (optional)</label>
                <input id="ref-url" placeholder="https://www.instagram.com/reel/... or YouTube Short URL" />
              </div>
              <div class="form-row">
                <label>Target DREAMZ Language</label>
                <select id="ref-lang">
                  <option value="">Auto-detect from notes</option>
                  ${langOptions(lang)}
                </select>
              </div>
            </div>
            <div class="form-row">
              <label>Describe the Reference Video (cuts, 3D graphics, text pops, pacing, hook, audio)</label>
              <textarea id="ref-desc" placeholder="e.g. Fast 1.5s cuts, starts with a dark warning text card, 0.2s pause, white flash into Berlin city shots, 3D floating glass cards, yellow captions, bold beat drop"></textarea>
            </div>
            <div class="item-actions">
              <button type="submit" class="btn btn-primary">🎥 Reverse-Engineer & Clone for DREAMZ</button>
              <span class="meta-text">Have a local MP4? Run <code>npm run trend -- --lang=${esc(lang)} --ref=/path/to/video.mp4</code> for real ffmpeg scene-cut detection.</span>
            </div>
          </form>
        ` : `
          <form id="form-trend-audio">
            <div class="form-grid">
              <div class="form-row">
                <label>Trending Audio Name / Title</label>
                <input id="au-name" required placeholder="e.g. Slowed cinematic phonk / dramatic piano beat drop" />
              </div>
              <div class="form-row">
                <label>Target DREAMZ Language</label>
                <select id="au-lang">${langOptions(lang)}</select>
              </div>
            </div>
            <div class="form-row">
              <label>Audio Vibe / Energy (optional)</label>
              <input id="au-vibe" placeholder="e.g. moody build-up, bold motivational bass drop, emotional glow-up" />
            </div>
            <button type="submit" class="btn btn-primary">🎵 Research Audio Use Cases & Edit Plan</button>
          </form>
        `}
      </div>

      ${mode === 'research' && tr ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${esc(tr.languageName)} Viral Reel Blueprints (${(tr.trends || []).length})</h2>
              <p class="card-sub">Every blueprint includes editing rhythm, audio sync, second-by-second timeline, and a copy-paste LinkedIn post.</p>
            </div>
            <div class="item-actions">
              <span class="badge b-ok">${esc(tr.providerUsed)}</span>
              <button class="btn btn-success btn-sm" data-action="copy-raw" data-text="${esc(tr.cliCommand)}">Copy 1-Line 3D Render Cmd</button>
            </div>
          </div>
          <div class="stack">
            ${(tr.trends || []).map((t) => `
              <div class="item-card" style="border-color:rgba(99,102,241,0.35)">
                <div class="item-top">
                  <div class="chips">
                    <span class="badge b-hot">Trend Score ${esc(t.trendScore || 95)}/100</span>
                    <span class="badge b-gbp">${esc(t.visualStyle || '3D + Real HD B-roll')}</span>
                    <span class="badge b-muted">~${esc(t.avgCutSeconds || 1.8)}s/cut</span>
                  </div>
                  <strong>${esc(t.formatName)}</strong>
                </div>
                <div class="callout"><strong>0–1.5s Hook:</strong> ${esc(t.hookLine || '')}</div>
                <div class="grid-2">
                  <div class="item-card">
                    <strong>🎧 Audio & Beat-Drop Guide</strong>
                    <div class="meta-text"><strong>Vibe:</strong> ${esc(t.audioGuide?.vibe || '')}</div>
                    <div class="meta-text"><strong>BPM:</strong> ${esc(t.audioGuide?.bpm || 120)} • <strong>Drop at:</strong> ${esc(t.audioGuide?.beatDropAtSec || 2.5)}s</div>
                    <div class="meta-text">${esc(t.audioGuide?.howToUse || '')}</div>
                  </div>
                  <div class="item-card">
                    <strong>✂️ Editing & Graphics Blueprint</strong>
                    <div class="meta-text">${esc(t.editingBlueprint || '')}</div>
                    <div class="meta-text"><strong>Why it trends:</strong> ${esc(t.whyItHitsTrend || '')}</div>
                  </div>
                </div>
                <div class="table-wrap">
                  <table>
                    <thead><tr><th>Window</th><th>3D / Real-Life Visual</th><th>Text On Screen</th><th>Transition</th></tr></thead>
                    <tbody>
                      ${(t.timeline || []).map((row) => `
                        <tr>
                          <td style="white-space:nowrap;font-family:ui-monospace,monospace">${esc(row.window)}</td>
                          <td>${esc(row.visual)}</td>
                          <td><strong>${esc(row.textOnScreen)}</strong></td>
                          <td><span class="badge b-muted">${esc(row.transition)}</span></td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
                ${t.dreamzLinkedinPost ? `
                  <div class="item-card" style="background:rgba(10,102,194,0.08);border-color:rgba(10,102,194,0.35)">
                    <div class="item-top">
                      <span class="badge b-linkedin">in LinkedIn Copy-Paste Post</span>
                      <button class="btn btn-primary btn-sm" data-action="copy-raw" data-text="${esc(t.dreamzLinkedinPost)}">Copy LinkedIn Post</button>
                    </div>
                    <div class="pre-body">${esc(t.dreamzLinkedinPost)}</div>
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${mode === 'reference' && rf ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🎬 ${esc(rf.cloneTitle || 'Reference-Cloned Blueprint')}</h2>
              <p class="card-sub">${esc(rf.detectedStyle || '')} • ${esc(rf.pacingFormula || '')}</p>
            </div>
            <div class="item-actions">
              <span class="badge b-ok">${esc(rf.providerUsed)}</span>
              <button class="btn btn-success btn-sm" data-action="copy-raw" data-text="${esc(rf.cliCommand)}">Copy 1-Line Render Cmd</button>
            </div>
          </div>
          <div class="grid-2" style="margin-bottom:12px">
            <div class="item-card">
              <strong>🎧 Audio & SFX Match</strong>
              <div class="meta-text"><strong>Vibe:</strong> ${esc(rf.audioRecommendation?.vibe || '')} (${esc(rf.audioRecommendation?.bpm || 122)} BPM)</div>
              <div class="meta-text"><strong>Drop Cue:</strong> ${esc(rf.audioRecommendation?.dropCue || '')}</div>
              <div class="meta-text"><strong>SFX:</strong> ${esc(rf.audioRecommendation?.sfxNotes || '')}</div>
            </div>
            <div class="item-card">
              <div class="item-top">
                <strong>📝 IG / YT Caption</strong>
                <button class="btn btn-ghost btn-sm" data-action="copy-raw" data-text="${esc(rf.captionPost || '')}">Copy Caption</button>
              </div>
              <div class="pre-body" style="max-height:110px">${esc(rf.captionPost || '')}</div>
            </div>
          </div>
          <div class="table-wrap" style="margin-bottom:14px">
            <table>
              <thead><tr><th>Window</th><th>Layer Type</th><th>Visual Action</th><th>Text On Screen</th><th>Narration</th><th>Transition</th></tr></thead>
              <tbody>
                ${(rf.shotByShot || []).map((s) => `
                  <tr>
                    <td style="white-space:nowrap;font-family:ui-monospace,monospace">${esc(s.window)}</td>
                    <td><span class="badge b-gbp">${esc(s.visualType)}</span></td>
                    <td>${esc(s.visualAction)}</td>
                    <td><strong>${esc(s.textOnScreen)}</strong></td>
                    <td class="meta-text">${esc(s.narration)}</td>
                    <td><span class="badge b-muted">${esc(s.transitionOut)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          ${rf.linkedinCopyPaste ? `
            <div class="item-card" style="background:rgba(10,102,194,0.08);border-color:rgba(10,102,194,0.35)">
              <div class="item-top">
                <span class="badge b-linkedin">in LinkedIn Copy-Paste Post</span>
                <button class="btn btn-primary btn-sm" data-action="copy-raw" data-text="${esc(rf.linkedinCopyPaste)}">Copy LinkedIn Post</button>
              </div>
              <div class="pre-body">${esc(rf.linkedinCopyPaste)}</div>
            </div>
          ` : ''}
        </div>
      ` : ''}

      ${mode === 'audio' && au ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">🎵 ${esc(au.audioName || 'Audio Blueprint')} — ${esc(au.languageName)}</h2>
              <p class="card-sub">${esc(au.bestVisualStyle || '')} • ~${esc(au.bpmEstimate || 120)} BPM</p>
            </div>
            <div class="item-actions">
              <span class="badge b-ok">${esc(au.providerUsed)}</span>
              <button class="btn btn-success btn-sm" data-action="copy-raw" data-text="${esc(au.cliCommand)}">Copy 1-Line Render Cmd</button>
            </div>
          </div>
          <div class="callout" style="margin-bottom:12px"><strong>DREAMZ Concept:</strong> ${esc(au.dreamzConcept || '')}</div>
          <div class="grid-2" style="margin-bottom:12px">
            <div class="item-card">
              <strong>Where This Audio Goes Viral</strong>
              ${(au.typicalUseCases || []).map((u) => `<div class="check-row"><span class="check-ok">✓</span><span>${esc(u)}</span></div>`).join('')}
            </div>
            <div class="item-card">
              <strong>Beat-Drop & Legal Attach Guide</strong>
              <div class="meta-text">${esc(au.beatDropGuide || '')}</div>
              <div class="callout callout-warn" style="margin-top:8px">${esc(au.howToAttachLegally || 'Attach the trending audio inside Instagram Reels / YouTube Shorts app (voiceover 100%, audio 10–15%).')}</div>
            </div>
          </div>
          <div class="table-wrap" style="margin-bottom:14px">
            <table>
              <thead><tr><th>Window</th><th>Audio Cue</th><th>Visual</th><th>Text On Screen</th><th>Transition</th></tr></thead>
              <tbody>
                ${(au.timeline || []).map((row) => `
                  <tr>
                    <td style="white-space:nowrap;font-family:ui-monospace,monospace">${esc(row.window)}</td>
                    <td><span class="badge b-hot">${esc(row.audioCue)}</span></td>
                    <td>${esc(row.visual)}</td>
                    <td><strong>${esc(row.textOnScreen)}</strong></td>
                    <td><span class="badge b-muted">${esc(row.transition)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="grid-2">
            ${au.captionPost ? `
              <div class="item-card">
                <div class="item-top"><strong>IG / YT Caption</strong><button class="btn btn-ghost btn-sm" data-action="copy-raw" data-text="${esc(au.captionPost)}">Copy Caption</button></div>
                <div class="pre-body">${esc(au.captionPost)}</div>
              </div>
            ` : ''}
            ${au.linkedinCopyPaste ? `
              <div class="item-card" style="background:rgba(10,102,194,0.08);border-color:rgba(10,102,194,0.35)">
                <div class="item-top"><span class="badge b-linkedin">in LinkedIn Copy-Paste Post</span><button class="btn btn-primary btn-sm" data-action="copy-raw" data-text="${esc(au.linkedinCopyPaste)}">Copy LinkedIn Post</button></div>
                <div class="pre-body">${esc(au.linkedinCopyPaste)}</div>
              </div>
            ` : ''}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function renderYouTube() {
  const all = state.data.contentQueue.filter((q) => q.platform.startsWith('youtube_'));
  const filtered = state.ytFilter === 'all' ? all : all.filter((q) => q.platform === state.ytFilter);
  const ytComments = state.data.commentsInbox.filter((c) => c.platform === 'youtube');
  const vp = state.videoPlan;
  return `
    <div class="stack">
      <div class="card" style="border-color:rgba(250,204,21,0.35)">
        <div class="card-header">
          <div>
            <h2 class="card-title">🤖 Autonomous Video Reel Agent (Topic OR Language)</h2>
            <p class="card-sub">Give it a <strong>language</strong> (auto-researches a viral angle!) OR any <strong>custom topic</strong> → plans a 10-beat 30fps Reel storyboard (real HD B-roll + transparent 112px DREAMZ logo + word-by-word captions + silent phones/address outro) + gives you the 1-line render command.</p>
          </div>
          ${vp ? `<span class="badge b-ok">${esc(vp.providerUsed)}</span>` : ''}
        </div>
        <form id="form-video-agent">
          <div class="form-grid">
            <div class="form-row">
              <label>Language (leave topic blank to auto-research)</label>
              <select id="va-lang">
                <option value="">Auto-detect from topic</option>
                ${langOptions('german')}
              </select>
            </div>
            <div class="form-row">
              <label>Custom Topic (optional)</label>
              <input id="va-topic" placeholder="e.g. Why French beats IELTS for Canada PR" />
            </div>
          </div>
          <button type="submit" class="btn btn-primary">🎬 Research & Plan 10-Beat Reel</button>
        </form>
        ${vp ? `
          <div class="stack" style="margin-top:16px">
            <div class="item-card" style="border-color:rgba(16,185,129,0.45)">
              <div class="item-top">
                <div class="chips"><span class="badge b-youtube">${esc(vp.languageName)}</span><strong>${esc(vp.title)}</strong></div>
                <button class="btn btn-success btn-sm" data-action="copy-raw" data-text="${esc(vp.cliCommand)}">Copy 1-Line Render Command</button>
              </div>
              <div class="meta-text"><strong>Hook psychology:</strong> ${esc(vp.hookReason || '')}</div>
              <div class="code-box" style="max-height:92px">${esc(vp.cliCommand)}</div>
              <div class="item-actions">
                <button class="btn btn-ghost btn-sm" data-action="copy-raw" data-text="${esc(vp.cliUploadCommand)}">Copy Render + YouTube Auto-Upload Cmd</button>
                <button class="btn btn-ghost btn-sm" data-action="copy-raw" data-text="${esc(vp.captionPost || '')}">Copy Post Caption</button>
              </div>
            </div>
            <div class="grid-2">
              ${(vp.beats || []).map((b, i) => `
                <div class="item-card">
                  <div class="item-top"><span class="badge b-hot">Beat ${i + 1} • ${esc(b.visualType)}</span><span class="meta-text">${esc(b.photoHint)}</span></div>
                  <strong>${esc(b.headline)}</strong>
                  <div class="meta-text">🎙 ${esc(b.narration)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">YouTube Studio Queue — Long-Form & Shorts</h2>
            <p class="card-sub">Full scripts, hooks, chapters, SEO descriptions, tags, thumbnail prompts & pinned comments.</p>
          </div>
          <div class="chips">
            <button class="chip ${state.ytFilter === 'all' ? 'active' : ''}" data-ytfilter="all">All (${all.length})</button>
            <button class="chip ${state.ytFilter === 'youtube_long' ? 'active' : ''}" data-ytfilter="youtube_long">Long-Form</button>
            <button class="chip ${state.ytFilter === 'youtube_short' ? 'active' : ''}" data-ytfilter="youtube_short">Shorts</button>
          </div>
        </div>
        <div class="stack">${filtered.map(renderQueueCard).join('') || '<div class="meta-text">No videos queued yet. Generate a 7-asset pack from Content Studio!</div>'}</div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">YouTube Comments & Replies (${ytComments.length})</h2>
          <button class="btn btn-ghost btn-sm" data-goto="inbox">Open Full Inbox →</button>
        </div>
        <div class="stack">${ytComments.map(renderCommentCard).join('')}</div>
      </div>
    </div>
  `;
}

function renderCommentCard(c) {
  const intentCls = c.intent === 'HOT_LEAD' ? 'b-hot' : c.intent === 'PRAISE' ? 'b-ok' : 'b-muted';
  return `
    <div class="item-card">
      <div class="item-top">
        <div class="chips">
          ${pBadge(c.platform)}
          <span class="badge ${intentCls}">${esc(c.intent)}</span>
          ${statusBadge(c.status)}
          <strong>${esc(c.author)}</strong>
          <span class="meta-text">${esc(c.videoOrLocation)}</span>
        </div>
        <div class="item-actions">
          <button class="btn btn-ghost btn-sm" data-action="redraft-reply" data-id="${esc(c.id)}">↻ Redraft</button>
          <button class="btn btn-primary btn-sm" data-action="send-reply" data-id="${esc(c.id)}">${c.platform === 'youtube' ? 'Send Reply' : 'Approve & Copy'}</button>
        </div>
      </div>
      <div style="font-size:13.5px">"${esc(c.text)}"</div>
      <textarea data-reply-input="${esc(c.id)}" style="min-height:68px">${esc(c.draftReply || '')}</textarea>
      ${c.lastResult ? `<div class="meta-text">${esc(c.lastResult)}</div>` : ''}
    </div>
  `;
}

function renderInbox() {
  const comments = state.data.commentsInbox || [];
  return `
    <div class="stack">
      <div class="card">
        <div class="card-header"><h2 class="card-title">Log / Simulate Incoming Comment or Review</h2></div>
        <form id="form-add-comment">
          <div class="form-grid">
            <div class="form-row">
              <label>Platform</label>
              <select id="in-platform">
                <option value="youtube">YouTube Comment</option>
                <option value="gbp">Google Business Profile Review</option>
                <option value="x">X / Twitter Mention</option>
                <option value="linkedin">LinkedIn Comment</option>
              </select>
            </div>
            <div class="form-row">
              <label>Course Context</label>
              <select id="in-lang">${langOptions('ielts')}</select>
            </div>
          </div>
          <div class="form-grid">
            <div class="form-row"><label>Author Name</label><input id="in-author" placeholder="e.g. Rohan Sharma" required /></div>
            <div class="form-row"><label>Video / Review Label</label><input id="in-source" placeholder="e.g. German A1 Guide #Shorts" /></div>
          </div>
          <div class="form-row"><label>Comment / Review Text</label><textarea id="in-text" required placeholder="Sir what are the fees and evening timing for online classes?"></textarea></div>
          <button type="submit" class="btn btn-primary">Detect Intent & Draft Reply</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header"><h2 class="card-title">All Comments & Reviews (${comments.length})</h2></div>
        <div class="stack">${comments.map(renderCommentCard).join('')}</div>
      </div>
    </div>
  `;
}

function renderSettings() {
  const { academy, settings, aiStatus } = state.data;
  return `
    <div class="stack">
      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h2 class="card-title">DREAMZ Language Academy Profile (NAP)</h2></div>
          <form id="form-academy">
            <div class="form-row"><label>Academy Name (always DREAMZ)</label><input name="name" value="${esc(academy.name)}" /></div>
            <div class="form-grid">
              <div class="form-row"><label>City</label><input name="city" value="${esc(academy.city)}" /></div>
              <div class="form-row"><label>State</label><input name="state" value="${esc(academy.state)}" /></div>
            </div>
            <div class="form-row"><label>Exact Street Address & Landmark</label><input name="address" value="${esc(academy.address)}" /></div>
            <div class="form-grid">
              <div class="form-row"><label>Primary Phone / WhatsApp</label><input name="phone" value="${esc(academy.phone)}" /></div>
              <div class="form-row"><label>Secondary Phone</label><input name="phoneSecondary" value="${esc(academy.phoneSecondary || '')}" /></div>
            </div>
            <div class="form-grid">
              <div class="form-row"><label>Primary Email</label><input name="email" value="${esc(academy.email || '')}" /></div>
              <div class="form-row"><label>Admin Email</label><input name="adminEmail" value="${esc(academy.adminEmail || '')}" /></div>
            </div>
            <div class="form-row"><label>Website URL</label><input name="website" value="${esc(academy.website)}" /></div>
            <div class="form-grid">
              <div class="form-row"><label>Instagram / YouTube Handle</label><input name="founderHandle" value="${esc(academy.founderHandle)}" /></div>
              <div class="form-row"><label>Company X Handle</label><input name="companyHandle" value="${esc(academy.companyHandle)}" /></div>
            </div>
            <div class="meta-text" style="margin-bottom:10px">GBP / Facebook / LinkedIn: <strong>DREAMZ Language Academy</strong> • Instagram & YouTube: <strong>@DreamzLanguageAcademy</strong></div>
            <button type="submit" class="btn btn-primary">Save Academy Profile</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title">$0 AI Brain & Mode Controls</h2></div>
          <form id="form-settings">
            <div class="form-row">
              <label>AI Provider (All FREE options)</label>
              <select name="aiProvider">
                ${aiStatus.providers.map((p) => `<option value="${esc(p.id)}" ${settings.aiProvider === p.id ? 'selected' : ''}>${esc(p.label)} — ${esc(p.cost)}</option>`).join('')}
              </select>
            </div>
            <div class="form-grid">
              <div class="form-row"><label>Gemini Free API Key</label><input name="geminiApiKey" value="${esc(settings.aiKeys.geminiApiKey)}" placeholder="AIza... (optional)" /></div>
              <div class="form-row"><label>Groq Free API Key</label><input name="groqApiKey" value="${esc(settings.aiKeys.groqApiKey)}" placeholder="gsk_... (optional)" /></div>
            </div>
            <div class="form-grid">
              <div class="form-row"><label>Ollama Local URL</label><input name="ollamaUrl" value="${esc(settings.aiKeys.ollamaUrl)}" /></div>
              <div class="form-row">
                <label>Ollama Model (already on your Mac!)</label>
                <select name="ollamaModel">
                  <option value="qwen2.5:7b" ${settings.aiKeys.ollamaModel === 'qwen2.5:7b' ? 'selected' : ''}>qwen2.5:7b (Fast & crisp JSON — recommended)</option>
                  <option value="qwen3.5:4b" ${settings.aiKeys.ollamaModel === 'qwen3.5:4b' ? 'selected' : ''}>qwen3.5:4b (Ultra fast)</option>
                  <option value="qwen3:14b" ${settings.aiKeys.ollamaModel === 'qwen3:14b' ? 'selected' : ''}>qwen3:14b (Deepest quality)</option>
                </select>
              </div>
            </div>

            <div class="callout callout-warn" style="margin:12px 0">
              <label style="display:flex;align-items:center;gap:8px;margin:0;cursor:pointer;color:#fde68a">
                <input type="checkbox" name="liveMode" ${settings.liveMode ? 'checked' : ''} style="width:auto" />
                Enable LIVE Mode (only turn on after adding official tokens below)
              </label>
              <label style="display:flex;align-items:center;gap:8px;margin:8px 0 0;cursor:pointer;color:#cbd5e1">
                <input type="checkbox" name="schedulerEnabled" ${settings.schedulerEnabled ? 'checked' : ''} style="width:auto" />
                Enable Background Scheduler (checks every 60s)
              </label>
            </div>

            <h3 style="font-size:13.5px;margin:14px 0 8px">1-Click Google OAuth (YouTube Data API v3 + Optional GBP)</h3>
            ${state.data.runtime?.isVercel && (!state.data.runtime?.envLocked?.googleClientId || !state.data.runtime?.envLocked?.googleClientSecret) ? `
              <div class="callout callout-warn" style="margin-bottom:10px">
                <strong>Important Vercel Cloud Note:</strong> Vercel serverless memory resets between cold starts, so pasted keys won't survive refreshes until added to <strong>Vercel Environment Variables</strong> (permanent & free): <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code>.<br/>
                <a class="btn btn-ghost btn-sm" style="margin-top:6px" href="https://vercel.com/ducky-m0m0s-projects/dreamz-automation-engine/settings/environment-variables" target="_blank" rel="noopener">Open Vercel Environment Variables ↗</a>
              </div>
            ` : state.data.runtime?.envLocked?.googleClientId && state.data.runtime?.envLocked?.googleClientSecret ? `
              <div class="callout" style="margin-bottom:10px;border-left-color:var(--ok);background:rgba(16,185,129,0.1)">
                <strong>✅ Locked permanently via Vercel Environment Variables.</strong> Click Connect below to authorize YouTube!
              </div>
            ` : ''}
            <div class="meta-text" style="margin-bottom:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span>Redirect URI for Google Cloud Console:</span>
              <code>${esc(settings.connectors.googleRedirectUri || `${window.location.origin}/api/oauth/google/callback`)}</code>
              <button type="button" class="btn btn-ghost btn-sm" data-action="copy-raw" data-text="${esc(settings.connectors.googleRedirectUri || `${window.location.origin}/api/oauth/google/callback`)}">Copy URI</button>
            </div>
            <div class="form-grid">
              <div class="form-row"><label>Google Client ID ${state.data.runtime?.envLocked?.googleClientId ? '<span class="badge b-ok">Env Locked</span>' : ''}</label><input name="googleClientId" value="${esc(settings.connectors.googleClientId || '')}" placeholder="xxxx.apps.googleusercontent.com" /></div>
              <div class="form-row"><label>Google Client Secret ${state.data.runtime?.envLocked?.googleClientSecret ? '<span class="badge b-ok">Env Locked</span>' : ''}</label><input name="googleClientSecret" value="${esc(settings.connectors.googleClientSecret || '')}" placeholder="GOCSPX-..." /></div>
            </div>
            <div class="item-actions" style="margin-bottom:12px">
              <label style="display:inline-flex;align-items:center;gap:6px;margin:0;cursor:pointer;">
                <input type="checkbox" name="includeGbpScope" ${settings.connectors.includeGbpScope ? 'checked' : ''} style="width:auto" />
                Include GBP scope (business.manage)
              </label>
              <button type="button" class="btn btn-success btn-sm" id="btn-google-oauth-connect">Connect YouTube & GBP (1-Click OAuth) ↗</button>
              ${settings.connectors.youtubeHasRefreshToken ? '<span class="badge b-ok">Refresh Token Saved</span>' : ''}
            </div>
            ${state.oauthNotice ? `<div class="callout ${state.oauthNotice.type === 'err' ? 'callout-warn' : ''}" style="margin-bottom:12px">${esc(state.oauthNotice.text)}</div>` : ''}

            <h3 style="font-size:13.5px;margin:14px 0 8px">Official Free API Connectors (Auto-Filled or Manual)</h3>
            <div class="form-grid">
              <div class="form-row"><label>YouTube OAuth Token</label><input name="youtubeAccessToken" value="${esc(settings.connectors.youtubeAccessToken)}" /></div>
              <div class="form-row"><label>YouTube Channel ID</label><input name="youtubeChannelId" value="${esc(settings.connectors.youtubeChannelId)}" /></div>
              <div class="form-row"><label>LinkedIn Access Token</label><input name="linkedinAccessToken" value="${esc(settings.connectors.linkedinAccessToken)}" /></div>
              <div class="form-row"><label>LinkedIn Person URN</label><input name="linkedinPersonUrn" value="${esc(settings.connectors.linkedinPersonUrn)}" placeholder="urn:li:person:..." /></div>
              <div class="form-row"><label>LinkedIn Org URN</label><input name="linkedinOrgUrn" value="${esc(settings.connectors.linkedinOrgUrn)}" placeholder="urn:li:organization:..." /></div>
              <div class="form-row"><label>GBP Access Token</label><input name="gbpAccessToken" value="${esc(settings.connectors.gbpAccessToken)}" /></div>
              <div class="form-row"><label>GBP Account ID</label><input name="gbpAccountId" value="${esc(settings.connectors.gbpAccountId)}" /></div>
              <div class="form-row"><label>GBP Location ID</label><input name="gbpLocationId" value="${esc(settings.connectors.gbpLocationId)}" /></div>
              <div class="form-row"><label>X Company Token (optional)</label><input name="xCompanyAccessToken" value="${esc(settings.connectors.xCompanyAccessToken)}" /></div>
            </div>
            <div class="item-actions">
              <button type="submit" class="btn btn-primary">Save Settings</button>
              <button type="button" class="btn btn-danger" id="btn-reset-demo">Reset Demo Data</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
}

function renderView() {
  const container = document.getElementById('view-container');
  if (!state.data) {
    container.innerHTML = '<div class="loading-state">Loading…</div>';
    return;
  }
  const map = {
    overview: renderOverview,
    studio: renderStudio,
    linkedin: renderLinkedIn,
    twitter: renderTwitter,
    gbp: renderGbp,
    trends: renderTrends,
    youtube: renderYouTube,
    inbox: renderInbox,
    settings: renderSettings
  };
  container.innerHTML = (map[state.tab] || renderOverview)();
  bindDynamicHandlers();
}

function bindDynamicHandlers() {
  document.querySelectorAll('[data-goto]').forEach((el) => {
    el.onclick = () => switchTab(el.dataset.goto);
  });

  document.querySelectorAll('[data-xfilter]').forEach((el) => {
    el.onclick = () => { state.xFilter = el.dataset.xfilter; renderView(); };
  });

  document.querySelectorAll('[data-ytfilter]').forEach((el) => {
    el.onclick = () => { state.ytFilter = el.dataset.ytfilter; renderView(); };
  });

  document.querySelectorAll('[data-trendmode]').forEach((el) => {
    el.onclick = () => { state.trendMode = el.dataset.trendmode; renderView(); };
  });

  const formTr = document.getElementById('form-trend-research');
  if (formTr) {
    formTr.onsubmit = async (e) => {
      e.preventDefault();
      const btn = formTr.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Researching viral Reels…';
      try {
        const languageId = document.getElementById('tr-lang').value;
        state.trendLang = languageId;
        state.trendResearch = await api('/api/trends/research', {
          method: 'POST',
          body: JSON.stringify({ languageId })
        });
        toast(`Found ${state.trendResearch.trends?.length || 0} viral formats via ${state.trendResearch.providerUsed}!`);
        renderView();
      } catch (err) {
        toast(err.message, 'err');
        btn.disabled = false;
        btn.textContent = '🔥 Research Latest Viral Reel Formats';
      }
    };
  }

  const formRef = document.getElementById('form-trend-ref');
  if (formRef) {
    formRef.onsubmit = async (e) => {
      e.preventDefault();
      const btn = formRef.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Deconstructing reference…';
      try {
        const languageId = document.getElementById('ref-lang').value;
        if (languageId) state.trendLang = languageId;
        state.trendRef = await api('/api/trends/deconstruct', {
          method: 'POST',
          body: JSON.stringify({
            referenceUrl: document.getElementById('ref-url').value,
            referenceDescription: document.getElementById('ref-desc').value,
            languageId
          })
        });
        toast(`Cloned reference blueprint via ${state.trendRef.providerUsed}!`);
        renderView();
      } catch (err) {
        toast(err.message, 'err');
        btn.disabled = false;
        btn.textContent = '🎥 Reverse-Engineer & Clone for DREAMZ';
      }
    };
  }

  const formAu = document.getElementById('form-trend-audio');
  if (formAu) {
    formAu.onsubmit = async (e) => {
      e.preventDefault();
      const btn = formAu.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Analyzing audio drop & use cases…';
      try {
        const languageId = document.getElementById('au-lang').value;
        state.trendLang = languageId;
        state.trendAudio = await api('/api/trends/audio', {
          method: 'POST',
          body: JSON.stringify({
            audioName: document.getElementById('au-name').value,
            audioVibe: document.getElementById('au-vibe').value,
            languageId
          })
        });
        toast(`Audio blueprint ready via ${state.trendAudio.providerUsed}!`);
        renderView();
      } catch (err) {
        toast(err.message, 'err');
        btn.disabled = false;
        btn.textContent = '🎵 Research Audio Use Cases & Edit Plan';
      }
    };
  }

  document.querySelectorAll('[data-action="copy-queue"]').forEach((el) => {
    el.onclick = () => {
      const item = state.data.contentQueue.find((q) => q.id === el.dataset.id);
      if (item) copyText(item.body, 'Post copy copied!');
    };
  });

  document.querySelectorAll('[data-action="copy-raw"]').forEach((el) => {
    el.onclick = () => copyText(el.dataset.text || '', 'Copied!');
  });

  document.querySelectorAll('[data-action="publish-queue"]').forEach((el) => {
    el.onclick = async () => {
      try {
        el.disabled = true;
        const out = await api(`/api/queue/${encodeURIComponent(el.dataset.id)}/publish`, { method: 'POST' });
        toast(out.result.message);
        await refreshState();
      } catch (err) {
        toast(err.message, 'err');
        el.disabled = false;
      }
    };
  });

  document.querySelectorAll('[data-action="delete-queue"]').forEach((el) => {
    el.onclick = async () => {
      await api(`/api/queue/${encodeURIComponent(el.dataset.id)}`, { method: 'DELETE' });
      toast('Removed from queue.');
      await refreshState();
    };
  });

  document.querySelectorAll('[data-action="use-research"]').forEach((el) => {
    el.onclick = () => {
      document.getElementById('pack-topic').value = el.dataset.topic;
      document.getElementById('pack-lang').value = el.dataset.lang;
      document.getElementById('pack-angle').value = el.dataset.angle === 'myth_buster' ? 'myth_buster' : el.dataset.angle === 'value' ? 'value' : 'contrarian';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      toast('Topic loaded into generator!');
    };
  });

  const btnResearch = document.getElementById('btn-refresh-research');
  if (btnResearch) {
    btnResearch.onclick = async () => {
      const out = await api('/api/research');
      state.research = out.items || [];
      renderView();
      toast('Research Radar refreshed.');
    };
  }

  const formPack = document.getElementById('form-generate-pack');
  if (formPack) {
    formPack.onsubmit = async (e) => {
      e.preventDefault();
      const btn = formPack.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Generating 7 assets…';
      try {
        const out = await api('/api/generate-pack', {
          method: 'POST',
          body: JSON.stringify({
            topic: document.getElementById('pack-topic').value,
            languageId: document.getElementById('pack-lang').value,
            angle: document.getElementById('pack-angle').value,
            autoSchedule: document.getElementById('pack-autoschedule').checked,
            addToQueue: true
          })
        });
        toast(`Created 6 platform assets via ${out.pack.providerUsed}!`);
        await refreshState();
      } catch (err) {
        toast(err.message, 'err');
      } finally {
        btn.disabled = false;
        btn.textContent = '✦ Generate & Queue All 6 Assets';
      }
    };
  }

  const formLi = document.getElementById('form-li-comment');
  if (formLi) {
    formLi.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const out = await api('/api/linkedin/comment', {
          method: 'POST',
          body: JSON.stringify({
            platform: 'linkedin',
            targetCompany: document.getElementById('li-company').value,
            targetPostText: document.getElementById('li-post-text').value,
            style: document.getElementById('li-style').value,
            languageId: document.getElementById('li-lang').value
          })
        });
        state.liVariants = out.variants || [];
        state.liProvider = out.providerUsed || '';
        state._lastLiMeta = {
          company: document.getElementById('li-company').value,
          postTopic: document.getElementById('li-post-text').value || 'Industry claim',
          targetUrl: document.getElementById('li-post-url').value || 'https://www.linkedin.com/feed/',
          style: document.getElementById('li-style').value,
          languageId: document.getElementById('li-lang').value
        };
        renderView();
        toast('Generated 3 spicy founder comments!');
      } catch (err) {
        toast(err.message, 'err');
      }
    };
  }

  document.querySelectorAll('[data-action="copy-li-var"]').forEach((el) => {
    el.onclick = () => copyText(state.liVariants[Number(el.dataset.idx)]?.text || '', 'Comment copied!');
  });

  document.querySelectorAll('[data-action="save-li-var"]').forEach((el) => {
    el.onclick = async () => {
      const v = state.liVariants[Number(el.dataset.idx)];
      if (!v) return;
      const meta = state._lastLiMeta || {};
      await api('/api/linkedin/targets', {
        method: 'POST',
        body: JSON.stringify({ ...meta, generatedComment: v.text })
      });
      toast('Saved to LinkedIn target queue!');
      await refreshState();
    };
  });

  document.querySelectorAll('[data-action="mark-li-posted"]').forEach((el) => {
    el.onclick = async () => {
      await api(`/api/linkedin/targets/${encodeURIComponent(el.dataset.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'posted' })
      });
      toast('Marked as posted!');
      await refreshState();
    };
  });

  document.querySelectorAll('[data-action="delete-li-target"]').forEach((el) => {
    el.onclick = async () => {
      await api(`/api/linkedin/targets/${encodeURIComponent(el.dataset.id)}`, { method: 'DELETE' });
      toast('Target removed.');
      await refreshState();
    };
  });

  const btnPlaybook = document.getElementById('btn-gen-playbook');
  if (btnPlaybook) {
    btnPlaybook.onclick = async () => {
      btnPlaybook.disabled = true;
      btnPlaybook.textContent = 'Analyzing Competitors…';
      try {
        const focus = document.getElementById('li-playbook-lang')?.value || 'ielts';
        state.liPlaybook = await api('/api/linkedin/playbook', {
          method: 'POST',
          body: JSON.stringify({ focus })
        });
        toast(`Playbook ready via ${state.liPlaybook.providerUsed}!`);
        renderView();
      } catch (err) {
        toast(err.message, 'err');
        btnPlaybook.disabled = false;
        btnPlaybook.textContent = 'Generate Today’s Playbook';
      }
    };
  }

  const btnQueuePb = document.getElementById('btn-queue-playbook-post');
  if (btnQueuePb && state.liPlaybook?.postRightNow) {
    btnQueuePb.onclick = async () => {
      await api('/api/queue', {
        method: 'POST',
        body: JSON.stringify({
          platform: 'linkedin_company',
          languageId: document.getElementById('li-playbook-lang')?.value || 'ielts',
          title: state.liPlaybook.postRightNow.title,
          body: state.liPlaybook.postRightNow.body,
          status: 'scheduled'
        })
      });
      toast('Winning LinkedIn post queued!');
      await refreshState();
    };
  }

  const formVa = document.getElementById('form-video-agent');
  if (formVa) {
    formVa.onsubmit = async (e) => {
      e.preventDefault();
      const btn = formVa.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Researching & directing 10 beats…';
      try {
        state.videoPlan = await api('/api/video/plan', {
          method: 'POST',
          body: JSON.stringify({
            languageId: document.getElementById('va-lang').value,
            topic: document.getElementById('va-topic').value
          })
        });
        toast(`10-beat ${state.videoPlan.languageName} Reel planned via ${state.videoPlan.providerUsed}!`);
        renderView();
      } catch (err) {
        toast(err.message, 'err');
        btn.disabled = false;
        btn.textContent = '🎬 Research & Plan 10-Beat Reel';
      }
    };
  }

  const formX = document.getElementById('form-x-quick');
  if (formX) {
    formX.onsubmit = async (e) => {
      e.preventDefault();
      await api('/api/queue', {
        method: 'POST',
        body: JSON.stringify({
          platform: 'x_company',
          languageId: document.getElementById('xq-lang').value,
          body: document.getElementById('xq-body').value,
          status: 'scheduled'
        })
      });
      toast('Company tweet queued with free 1-Click X Intent URL!');
      await refreshState();
    };
  }

  const formGbp = document.getElementById('form-gbp-analyze');
  if (formGbp) {
    formGbp.onsubmit = async (e) => {
      e.preventDefault();
      const text = document.getElementById('gbp-text').value;
      const languageId = document.getElementById('gbp-lang').value;
      state.gbpLiveAudit = await api('/api/seo/analyze', {
        method: 'POST',
        body: JSON.stringify({ text, languageId })
      });
      renderView();
      document.getElementById('gbp-text').value = text;
      document.getElementById('gbp-lang').value = languageId;
      toast(`SEO/GEO/AEO Score: ${state.gbpLiveAudit.score}/100`);
    };
  }

  const btnSaveGbp = document.getElementById('btn-save-gbp-post');
  if (btnSaveGbp) {
    btnSaveGbp.onclick = async () => {
      const text = document.getElementById('gbp-text').value.trim();
      if (!text) return toast('Enter GBP post text first.', 'err');
      await api('/api/queue', {
        method: 'POST',
        body: JSON.stringify({
          platform: 'gbp',
          languageId: document.getElementById('gbp-lang').value,
          body: text,
          status: 'scheduled'
        })
      });
      toast('Saved to GBP queue!');
      await refreshState();
    };
  }

  const formFaq = document.getElementById('form-faq');
  if (formFaq) {
    formFaq.onsubmit = async (e) => {
      e.preventDefault();
      const out = await api('/api/seo/faqs', {
        method: 'POST',
        body: JSON.stringify({
          q: document.getElementById('faq-q').value,
          a: document.getElementById('faq-a').value
        })
      });
      state.schemaJson = JSON.stringify(out.schema, null, 2);
      toast('FAQ added to Schema.org JSON-LD!');
      await refreshState();
    };
  }

  const btnCopySchema = document.getElementById('btn-copy-schema');
  if (btnCopySchema) {
    btnCopySchema.onclick = () => copyText(`<script type="application/ld+json">\n${state.schemaJson}\n</script>`, 'JSON-LD script tag copied!');
  }

  const formCmt = document.getElementById('form-add-comment');
  if (formCmt) {
    formCmt.onsubmit = async (e) => {
      e.preventDefault();
      const out = await api('/api/comments', {
        method: 'POST',
        body: JSON.stringify({
          platform: document.getElementById('in-platform').value,
          languageId: document.getElementById('in-lang').value,
          author: document.getElementById('in-author').value,
          videoOrLocation: document.getElementById('in-source').value,
          text: document.getElementById('in-text').value
        })
      });
      toast(`Intent detected: ${out.intent}. Reply drafted!`);
      await refreshState();
    };
  }

  document.querySelectorAll('[data-action="redraft-reply"]').forEach((el) => {
    el.onclick = async () => {
      await api(`/api/comments/${encodeURIComponent(el.dataset.id)}/draft`, { method: 'POST' });
      toast('Reply regenerated!');
      await refreshState();
    };
  });

  document.querySelectorAll('[data-action="send-reply"]').forEach((el) => {
    el.onclick = async () => {
      const ta = document.querySelector(`[data-reply-input="${el.dataset.id}"]`);
      const replyText = ta ? ta.value : '';
      const out = await api(`/api/comments/${encodeURIComponent(el.dataset.id)}/send`, {
        method: 'POST',
        body: JSON.stringify({ replyText })
      });
      copyText(replyText, out.result.message);
      await refreshState();
    };
  });

  const formAcademy = document.getElementById('form-academy');
  if (formAcademy) {
    formAcademy.onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(formAcademy);
      const body = Object.fromEntries(fd.entries());
      await api('/api/academy', { method: 'PUT', body: JSON.stringify(body) });
      toast('Dreamz Academy profile saved!');
      await refreshState();
    };
  }

  const formSettings = document.getElementById('form-settings');
  if (formSettings) {
    formSettings.onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(formSettings);
      const body = {
        aiProvider: fd.get('aiProvider'),
        liveMode: formSettings.querySelector('[name="liveMode"]').checked,
        schedulerEnabled: formSettings.querySelector('[name="schedulerEnabled"]').checked,
        aiKeys: {
          geminiApiKey: fd.get('geminiApiKey'),
          groqApiKey: fd.get('groqApiKey'),
          ollamaUrl: fd.get('ollamaUrl'),
          ollamaModel: fd.get('ollamaModel')
        },
        connectors: {
          googleClientId: fd.get('googleClientId'),
          googleClientSecret: fd.get('googleClientSecret'),
          includeGbpScope: formSettings.querySelector('[name="includeGbpScope"]').checked,
          youtubeAccessToken: fd.get('youtubeAccessToken'),
          youtubeChannelId: fd.get('youtubeChannelId'),
          linkedinAccessToken: fd.get('linkedinAccessToken'),
          linkedinPersonUrn: fd.get('linkedinPersonUrn'),
          linkedinOrgUrn: fd.get('linkedinOrgUrn'),
          gbpAccessToken: fd.get('gbpAccessToken'),
          gbpAccountId: fd.get('gbpAccountId'),
          gbpLocationId: fd.get('gbpLocationId'),
          xCompanyAccessToken: fd.get('xCompanyAccessToken')
        }
      };
      await api('/api/settings', { method: 'PUT', body: JSON.stringify(body) });
      toast('Settings saved ($0/mo stack ready)!');
      await refreshState();
    };
  }

  const btnOAuth = document.getElementById('btn-google-oauth-connect');
  if (btnOAuth && formSettings) {
    btnOAuth.onclick = async () => {
      const fd = new FormData(formSettings);
      btnOAuth.disabled = true;
      btnOAuth.textContent = 'Preparing Google OAuth…';
      try {
        const out = await api('/api/oauth/google/prepare', {
          method: 'POST',
          body: JSON.stringify({
            googleClientId: fd.get('googleClientId'),
            googleClientSecret: fd.get('googleClientSecret'),
            includeGbpScope: formSettings.querySelector('[name="includeGbpScope"]').checked
          })
        });
        window.location.href = out.authUrl;
      } catch (err) {
        state.oauthNotice = { type: 'err', text: err.message };
        toast(err.message, 'err');
        btnOAuth.disabled = false;
        btnOAuth.textContent = 'Connect YouTube & GBP (1-Click OAuth) ↗';
        renderView();
      }
    };
  }

  const btnReset = document.getElementById('btn-reset-demo');
  if (btnReset) {
    btnReset.onclick = async () => {
      await api('/api/reset', { method: 'POST' });
      toast('Demo data reset.');
      await refreshState();
    };
  }
}

async function switchTab(tab) {
  state.tab = tab;
  if (tab === 'studio' && state.research.length === 0) {
    const out = await api('/api/research');
    state.research = out.items || [];
  }
  if (tab === 'gbp' && !state.schemaJson) {
    const schema = await api('/api/seo/schema');
    state.schemaJson = JSON.stringify(schema, null, 2);
  }
  updateChrome();
  renderView();
}

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.onclick = () => switchTab(btn.dataset.tab);
});

document.getElementById('btn-quick-generate').onclick = () => switchTab('studio');
document.getElementById('btn-auto-cycle').onclick = async () => {
  const btn = document.getElementById('btn-auto-cycle');
  btn.disabled = true;
  btn.textContent = 'Running Auto Cycle…';
  try {
    const out = await api('/api/auto-cycle', { method: 'POST', body: JSON.stringify({}) });
    toast(`Auto Cycle complete! Queued ${out.assetsQueued} assets + 1 LinkedIn hot-take via ${out.providerUsed}.`);
    await refreshState();
  } catch (err) {
    toast(err.message, 'err');
  } finally {
    btn.disabled = false;
    btn.textContent = '⚡ 1-Click Auto Cycle';
  }
};
document.getElementById('btn-run-scheduler').onclick = async () => {
  const out = await api('/api/scheduler/tick', { method: 'POST' });
  toast(`Scheduler tick complete — ${out.processed} due item(s) processed.`);
  await refreshState();
};

const params = new URLSearchParams(window.location.search);
if (params.get('oauth') === 'connected') {
  const ch = params.get('channel') ? ` (Channel ID: ${params.get('channel')})` : '';
  state.oauthNotice = { type: 'ok', text: `✅ Google OAuth connected successfully${ch}! YouTube tokens saved.` };
  state.tab = 'settings';
  toast('Google OAuth connected! YouTube tokens & Channel ID saved.');
  history.replaceState({}, '', '/');
} else if (params.get('oauth') === 'missing_client') {
  state.oauthNotice = { type: 'err', text: '⚠️ Google Client ID / Secret was not found on the server. Paste them below (or better: add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET permanently in Vercel Environment Variables), then click Connect.' };
  state.tab = 'settings';
  toast('Paste Google Client ID & Secret first (or set Vercel Env Vars).', 'err');
  history.replaceState({}, '', '/');
} else if (params.get('oauth') === 'error') {
  state.oauthNotice = { type: 'err', text: `⚠️ OAuth error: ${params.get('msg') || 'failed'}` };
  state.tab = 'settings';
  toast(`OAuth error: ${params.get('msg') || 'failed'}`, 'err');
  history.replaceState({}, '', '/');
}

refreshState();
