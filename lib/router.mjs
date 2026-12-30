import { addLog, loadDb, makeId, resetDb, updateDb } from './store.mjs';
import {
  generateCommentReply,
  generateLinkedInPlaybook,
  generateOmnichannelPack,
  generateResearchRadar,
  generateSpicyComment,
  getAiStatus
} from './ai-engine.mjs';
import {
  analyzeSeoGeoAeo,
  auditNapReadiness,
  buildGeoPromptMatrix,
  generateJsonLdSchema
} from './seo-geo-aeo.mjs';
import {
  buildGoogleOAuthUrl,
  buildXIntentUrl,
  exchangeGoogleOAuthCode,
  getConnectorStatus,
  postYouTubeCommentReply,
  publishPost
} from './connectors.mjs';
import { nextOptimalSlotIso, runSchedulerTick } from './scheduler.mjs';
import { planReelStoryboard } from './reel-agent.mjs';
import { buildFromAudio, deconstructReference, researchTrendingReels } from './trend-engine.mjs';

export function hydrateSettingsFromEnv() {
  updateDb((db) => {
    const e = process.env;
    const k = db.settings.aiKeys || {};
    const c = db.settings.connectors || {};
    if (e.GEMINI_API_KEY && !k.geminiApiKey) k.geminiApiKey = e.GEMINI_API_KEY;
    if (e.GEMINI_MODEL) k.geminiModel = e.GEMINI_MODEL;
    if (e.GROQ_API_KEY && !k.groqApiKey) k.groqApiKey = e.GROQ_API_KEY;
    if (e.GROQ_MODEL) k.groqModel = e.GROQ_MODEL;
    if (e.VERCEL && db.settings.aiProvider === 'builtin') {
      if (k.groqApiKey) db.settings.aiProvider = 'groq';
      else if (k.geminiApiKey) db.settings.aiProvider = 'gemini';
    }
    if (e.OLLAMA_URL) k.ollamaUrl = e.OLLAMA_URL;
    if (e.OLLAMA_MODEL) k.ollamaModel = e.OLLAMA_MODEL;
    if (e.GOOGLE_CLIENT_ID && !c.googleClientId) c.googleClientId = e.GOOGLE_CLIENT_ID;
    if (e.GOOGLE_CLIENT_SECRET && !c.googleClientSecret) c.googleClientSecret = e.GOOGLE_CLIENT_SECRET;
    if (e.GOOGLE_REDIRECT_URI) c.googleRedirectUri = e.GOOGLE_REDIRECT_URI;
    if (e.YOUTUBE_ACCESS_TOKEN && !c.youtubeAccessToken) c.youtubeAccessToken = e.YOUTUBE_ACCESS_TOKEN;
    if (e.YOUTUBE_REFRESH_TOKEN && !c.youtubeRefreshToken) c.youtubeRefreshToken = e.YOUTUBE_REFRESH_TOKEN;
    if (e.YOUTUBE_CHANNEL_ID && !c.youtubeChannelId) c.youtubeChannelId = e.YOUTUBE_CHANNEL_ID;
    if (e.LINKEDIN_ACCESS_TOKEN && !c.linkedinAccessToken) c.linkedinAccessToken = e.LINKEDIN_ACCESS_TOKEN;
    if (e.LINKEDIN_PERSON_URN && !c.linkedinPersonUrn) c.linkedinPersonUrn = e.LINKEDIN_PERSON_URN;
    if (e.LINKEDIN_ORG_URN && !c.linkedinOrgUrn) c.linkedinOrgUrn = e.LINKEDIN_ORG_URN;
    if (e.X_COMPANY_ACCESS_TOKEN && !c.xCompanyAccessToken) c.xCompanyAccessToken = e.X_COMPANY_ACCESS_TOKEN;
    if (e.GBP_ACCESS_TOKEN && !c.gbpAccessToken) c.gbpAccessToken = e.GBP_ACCESS_TOKEN;
    if (e.GBP_ACCOUNT_ID && !c.gbpAccountId) c.gbpAccountId = e.GBP_ACCOUNT_ID;
    if (e.GBP_LOCATION_ID && !c.gbpLocationId) c.gbpLocationId = e.GBP_LOCATION_ID;
    db.settings.aiKeys = k;
    db.settings.connectors = c;
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function maskSecret(val) {
  if (!val) return '';
  if (val.length <= 6) return '••••••';
  return `${val.slice(0, 3)}••••${val.slice(-3)}`;
}

function sanitizeSettings(settings, origin) {
  const c = settings.connectors || {};
  const defaultRedirect = `${origin}/api/oauth/google/callback`;
  return {
    aiProvider: settings.aiProvider,
    aiKeys: {
      geminiApiKey: maskSecret(settings.aiKeys?.geminiApiKey),
      geminiHasKey: Boolean(settings.aiKeys?.geminiApiKey),
      geminiModel: settings.aiKeys?.geminiModel || 'gemini-2.0-flash',
      groqApiKey: maskSecret(settings.aiKeys?.groqApiKey),
      groqHasKey: Boolean(settings.aiKeys?.groqApiKey),
      groqModel: settings.aiKeys?.groqModel || 'llama-3.3-70b-versatile',
      ollamaUrl: settings.aiKeys?.ollamaUrl || 'http://localhost:11434',
      ollamaModel: settings.aiKeys?.ollamaModel || 'qwen2.5:7b'
    },
    liveMode: Boolean(settings.liveMode),
    schedulerEnabled: Boolean(settings.schedulerEnabled),
    autoDraftReplies: Boolean(settings.autoDraftReplies),
    connectors: {
      googleClientId: c.googleClientId || '',
      googleClientSecret: maskSecret(c.googleClientSecret),
      googleRedirectUri: c.googleRedirectUri || defaultRedirect,
      includeGbpScope: Boolean(c.includeGbpScope),
      youtubeAccessToken: maskSecret(c.youtubeAccessToken),
      youtubeHasRefreshToken: Boolean(c.youtubeRefreshToken),
      youtubeChannelId: c.youtubeChannelId || '',
      linkedinAccessToken: maskSecret(c.linkedinAccessToken),
      linkedinPersonUrn: c.linkedinPersonUrn || '',
      linkedinOrgUrn: c.linkedinOrgUrn || '',
      xCompanyAccessToken: maskSecret(c.xCompanyAccessToken),
      gbpAccessToken: maskSecret(c.gbpAccessToken),
      gbpAccountId: c.gbpAccountId || '',
      gbpLocationId: c.gbpLocationId || ''
    }
  };
}

function buildApiState(db, origin) {
  const queue = db.contentQueue || [];
  const comments = db.commentsInbox || [];
  const liTargets = db.linkedinTargets || [];

  const stats = {
    monthlyCost: 0,
    totalQueued: queue.length,
    scheduled: queue.filter((q) => q.status === 'scheduled').length,
    drafts: queue.filter((q) => q.status === 'draft').length,
    published: queue.filter((q) => q.status === 'published').length,
    hotLeads: comments.filter((c) => c.intent === 'HOT_LEAD' && c.status !== 'replied').length,
    pendingReplies: comments.filter((c) => c.status === 'pending').length,
    linkedinReady: liTargets.filter((t) => t.status === 'ready').length
  };

  return {
    academy: db.academy,
    settings: sanitizeSettings(db.settings, origin),
    aiStatus: getAiStatus(db.settings),
    connectorStatus: getConnectorStatus(db.settings),
    runtime: {
      isVercel: Boolean(process.env.VERCEL),
      origin,
      envLocked: {
        googleClientId: Boolean(process.env.GOOGLE_CLIENT_ID),
        googleClientSecret: Boolean(process.env.GOOGLE_CLIENT_SECRET),
        geminiApiKey: Boolean(process.env.GEMINI_API_KEY),
        groqApiKey: Boolean(process.env.GROQ_API_KEY)
      }
    },
    stats,
    contentQueue: queue,
    linkedinTargets: liTargets,
    commentsInbox: comments,
    customFaqs: db.customFaqs || [],
    geoPrompts: buildGeoPromptMatrix(db.academy),
    napAudit: auditNapReadiness(db.academy),
    logs: (db.logs || []).slice(0, 60)
  };
}

function mergeSecret(existing, incoming) {
  if (typeof incoming !== 'string') return existing || '';
  if (incoming.includes('••••')) return existing || '';
  return incoming.trim();
}

export async function handleApi(req, res, url, origin) {
  if (!origin) {
    const proto = req.headers?.['x-forwarded-proto'] || (process.env.VERCEL ? 'https' : 'http');
    const host = req.headers?.['x-forwarded-host'] || req.headers?.host || (process.env.VERCEL_URL || 'localhost:3434');
    origin = `${proto}://${host}`;
  }
  const pathname = url.pathname;
  const method = req.method;

  if (method === 'GET' && pathname === '/api/state') {
    return sendJson(res, 200, buildApiState(loadDb(), origin));
  }

  if (method === 'POST' && pathname === '/api/oauth/google/prepare') {
    const body = await readBody(req);
    const db = loadDb();
    const clientId = (body.googleClientId || db.settings.connectors?.googleClientId || process.env.GOOGLE_CLIENT_ID || '').trim();
    const clientSecret = mergeSecret(
      db.settings.connectors?.googleClientSecret || process.env.GOOGLE_CLIENT_SECRET || '',
      body.googleClientSecret
    );
    const includeGbpScope = typeof body.includeGbpScope === 'boolean'
      ? body.includeGbpScope
      : Boolean(db.settings.connectors?.includeGbpScope);

    if (!clientId || !clientSecret) {
      return sendJson(res, 400, {
        error: 'Both Google Client ID and Client Secret are required. Paste them first — or add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel Environment Variables so they persist forever.'
      });
    }

    const redirectUri = `${origin}/api/oauth/google/callback`;
    updateDb((d) => {
      d.settings.connectors.googleClientId = clientId;
      d.settings.connectors.googleClientSecret = clientSecret;
      d.settings.connectors.includeGbpScope = includeGbpScope;
      d.settings.connectors.googleRedirectUri = redirectUri;
      addLog(d, 'info', 'oauth', 'Prepared Google OAuth handshake.');
    });

    const authUrl = buildGoogleOAuthUrl({
      connectors: {
        googleClientId: clientId,
        googleRedirectUri: redirectUri,
        includeGbpScope
      }
    });
    return sendJson(res, 200, { authUrl, redirectUri });
  }

  if (method === 'GET' && pathname === '/api/oauth/google/start') {
    hydrateSettingsFromEnv();
    const db = loadDb();
    const clientId = db.settings.connectors?.googleClientId || process.env.GOOGLE_CLIENT_ID || '';
    const clientSecret = db.settings.connectors?.googleClientSecret || process.env.GOOGLE_CLIENT_SECRET || '';
    if (!clientId || !clientSecret) {
      res.writeHead(302, { Location: '/?oauth=missing_client' });
      return res.end();
    }
    const redirectUri = `${origin}/api/oauth/google/callback`;
    const authUrl = buildGoogleOAuthUrl({
      ...db.settings,
      connectors: { ...db.settings.connectors, googleClientId: clientId, googleRedirectUri: redirectUri }
    });
    res.writeHead(302, { Location: authUrl });
    return res.end();
  }

  if (method === 'GET' && pathname === '/api/oauth/google/callback') {
    hydrateSettingsFromEnv();
    const code = url.searchParams.get('code');
    const err = url.searchParams.get('error');
    if (err || !code) {
      res.writeHead(302, { Location: `/?oauth=error&msg=${encodeURIComponent(err || 'missing_code')}` });
      return res.end();
    }
    try {
      const db = loadDb();
      const clientId = db.settings.connectors?.googleClientId || process.env.GOOGLE_CLIENT_ID || '';
      const clientSecret = db.settings.connectors?.googleClientSecret || process.env.GOOGLE_CLIENT_SECRET || '';
      if (!clientId || !clientSecret) {
        res.writeHead(302, { Location: `/?oauth=error&msg=${encodeURIComponent('Vercel reset temporary memory before callback arrived. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel Project Settings → Environment Variables, then click Connect again.')}` });
        return res.end();
      }
      const redirectUri = `${origin}/api/oauth/google/callback`;
      const tokens = await exchangeGoogleOAuthCode(code, {
        ...db.settings,
        connectors: {
          ...db.settings.connectors,
          googleClientId: clientId,
          googleClientSecret: clientSecret,
          googleRedirectUri: redirectUri
        }
      });
      updateDb((d) => {
        d.settings.connectors.googleRedirectUri = redirectUri;
        d.settings.connectors.youtubeAccessToken = tokens.accessToken;
        d.settings.connectors.youtubeRefreshToken = tokens.refreshToken;
        d.settings.connectors.googleTokenExpiresAt = tokens.expiresAt;
        if (tokens.channelId) d.settings.connectors.youtubeChannelId = tokens.channelId;
        if (d.settings.connectors.includeGbpScope) {
          d.settings.connectors.gbpAccessToken = tokens.accessToken;
        }
        addLog(d, 'info', 'oauth', `Google OAuth connected! YouTube Channel ID: ${tokens.channelId || 'fetch manually'}.`);
      });
      res.writeHead(302, { Location: `/?oauth=connected&channel=${encodeURIComponent(tokens.channelId || '')}` });
      return res.end();
    } catch (ex) {
      res.writeHead(302, { Location: `/?oauth=error&msg=${encodeURIComponent(ex.message)}` });
      return res.end();
    }
  }

  if (method === 'POST' && pathname === '/api/auto-cycle') {
    const body = await readBody(req);
    const db = loadDb();
    const radar = generateResearchRadar(db.academy, body.languageId || 'all');
    const pick = radar[Math.floor(Math.random() * radar.length)];

    const pack = await generateOmnichannelPack({
      topic: pick.topic,
      languageId: pick.languageId,
      angle: pick.angle || 'contrarian',
      academy: db.academy,
      settings: db.settings
    });

    const liOut = await generateSpicyComment({
      platform: 'linkedin',
      targetCompany: 'EdTech & Coaching Industry',
      targetPostText: pick.topic,
      style: 'contrarian',
      languageId: pick.languageId,
      academy: db.academy,
      settings: db.settings
    });

    const addedCount = updateDb((d) => {
      const platforms = ['linkedin_personal', 'linkedin_company', 'x_company', 'gbp', 'youtube_long', 'youtube_short'];
      platforms.forEach((p, idx) => {
        const piece = pack[p];
        if (!piece) return;
        d.contentQueue.unshift({
          id: makeId('cnt'),
          platform: p,
          languageId: pack.languageId,
          title: piece.title,
          body: piece.body,
          thread: piece.thread || null,
          description: piece.description || null,
          tags: piece.tags || null,
          pinnedComment: piece.pinnedComment || null,
          thumbnailPrompt: piece.thumbnailPrompt || null,
          postType: piece.postType || null,
          seoAudit: piece.seoAudit || null,
          faqPair: piece.faqPair || null,
          intentUrl: p.startsWith('x_') ? buildXIntentUrl(piece.body) : null,
          status: 'scheduled',
          scheduledFor: nextOptimalSlotIso(p, Math.floor(idx / 3)),
          createdAt: new Date().toISOString()
        });
      });
      if (liOut.variants?.[0]) {
        d.linkedinTargets.unshift({
          id: makeId('li_t'),
          company: 'Industry Hot-Take Radar',
          postTopic: pick.topic,
          targetUrl: 'https://www.linkedin.com/feed/',
          style: 'contrarian',
          languageId: pick.languageId,
          generatedComment: liOut.variants[0].text,
          status: 'ready',
          createdAt: new Date().toISOString()
        });
      }
      addLog(d, 'info', 'auto-cycle', `1-Click Cycle done: queued 7 assets + 1 LinkedIn hot-take for "${pick.topic}" via ${pack.providerUsed}.`);
      return platforms.length;
    });

    const sched = await runSchedulerTick('manual');
    return sendJson(res, 200, {
      ok: true,
      topic: pick.topic,
      providerUsed: pack.providerUsed,
      assetsQueued: addedCount,
      linkedinCommentsAdded: 1,
      schedulerProcessed: sched.processed
    });
  }

  if (method === 'POST' && pathname === '/api/video/plan') {
    const body = await readBody(req);
    const db = loadDb();
    const plan = await planReelStoryboard({
      topic: body.topic || '',
      languageId: body.languageId || '',
      academy: db.academy,
      settings: db.settings
    });
    updateDb((d) => {
      addLog(d, 'info', 'video-agent', `Planned 10-beat ${plan.languageName} Reel "${plan.topic}" via ${plan.providerUsed}.`);
    });
    return sendJson(res, 200, plan);
  }

  if (method === 'POST' && pathname === '/api/trends/research') {
    const body = await readBody(req);
    const db = loadDb();
    const out = await researchTrendingReels({
      languageId: body.languageId || 'german',
      academy: db.academy,
      settings: db.settings
    });
    updateDb((d) => {
      addLog(d, 'info', 'trend-lab', `Researched ${out.trends?.length || 0} trending ${out.languageName} Reel blueprints via ${out.providerUsed}.`);
    });
    return sendJson(res, 200, out);
  }

  if (method === 'POST' && pathname === '/api/trends/deconstruct') {
    const body = await readBody(req);
    const db = loadDb();
    const out = await deconstructReference({
      referenceUrl: body.referenceUrl || '',
      referenceDescription: body.referenceDescription || '',
      languageId: body.languageId || '',
      academy: db.academy,
      settings: db.settings
    });
    updateDb((d) => {
      addLog(d, 'info', 'trend-lab', `Reverse-engineered reference Reel into ${out.languageName} blueprint via ${out.providerUsed}.`);
    });
    return sendJson(res, 200, out);
  }

  if (method === 'POST' && pathname === '/api/trends/audio') {
    const body = await readBody(req);
    const db = loadDb();
    const out = await buildFromAudio({
      audioName: body.audioName || '',
      audioVibe: body.audioVibe || '',
      languageId: body.languageId || 'german',
      academy: db.academy,
      settings: db.settings
    });
    updateDb((d) => {
      addLog(d, 'info', 'trend-lab', `Engineered ${out.languageName} Reel around audio "${body.audioName || 'trending beat'}" via ${out.providerUsed}.`);
    });
    return sendJson(res, 200, out);
  }

  if (method === 'GET' && pathname === '/api/seo/schema') {
    const db = loadDb();
    return sendJson(res, 200, generateJsonLdSchema(db.academy, db.customFaqs || []));
  }

  if (method === 'GET' && pathname === '/api/research') {
    const db = loadDb();
    const lang = url.searchParams.get('languageId') || 'all';
    return sendJson(res, 200, { items: generateResearchRadar(db.academy, lang) });
  }

  if (method === 'POST' && pathname === '/api/seo/analyze') {
    const body = await readBody(req);
    const db = loadDb();
    return sendJson(res, 200, analyzeSeoGeoAeo(body.text || '', db.academy, body.languageId || 'ielts'));
  }

  if (method === 'POST' && pathname === '/api/seo/faqs') {
    const body = await readBody(req);
    if (!body.q || !body.a) return sendJson(res, 400, { error: 'Question and answer are required.' });
    const faq = updateDb((db) => {
      const entry = { id: makeId('faq'), q: body.q.trim(), a: body.a.trim() };
      db.customFaqs = [entry, ...(db.customFaqs || [])];
      addLog(db, 'info', 'seo-geo', `Added FAQ schema entry: ${entry.q.slice(0, 70)}`);
      return entry;
    });
    return sendJson(res, 201, { faq, schema: generateJsonLdSchema(loadDb().academy, loadDb().customFaqs) });
  }

  if (method === 'POST' && pathname === '/api/generate-pack') {
    const body = await readBody(req);
    const db = loadDb();
    const pack = await generateOmnichannelPack({
      topic: body.topic || '',
      languageId: body.languageId || 'ielts',
      angle: body.angle || 'contrarian',
      academy: db.academy,
      settings: db.settings
    });

    const addedItems = [];
    if (body.addToQueue !== false) {
      const platforms = ['linkedin_personal', 'linkedin_company', 'x_company', 'gbp', 'youtube_long', 'youtube_short'];
      updateDb((draftDb) => {
        platforms.forEach((p, idx) => {
          const piece = pack[p];
          if (!piece) return;
          const item = {
            id: makeId('cnt'),
            platform: p,
            languageId: pack.languageId,
            title: piece.title,
            body: piece.body,
            thread: piece.thread || null,
            description: piece.description || null,
            tags: piece.tags || null,
            pinnedComment: piece.pinnedComment || null,
            thumbnailPrompt: piece.thumbnailPrompt || null,
            postType: piece.postType || null,
            seoAudit: piece.seoAudit || null,
            faqPair: piece.faqPair || null,
            intentUrl: p.startsWith('x_') ? buildXIntentUrl(piece.body) : null,
            status: body.autoSchedule ? 'scheduled' : 'draft',
            scheduledFor: nextOptimalSlotIso(p, Math.floor(idx / 3)),
            createdAt: new Date().toISOString()
          };
          draftDb.contentQueue.unshift(item);
          addedItems.push(item);
        });
        addLog(draftDb, 'info', 'ai-engine', `Generated 7-asset omnichannel pack for "${pack.topic}" via ${pack.providerUsed}.`);
      });
    }

    return sendJson(res, 200, { pack, addedItems });
  }

  if (method === 'POST' && pathname === '/api/queue') {
    const body = await readBody(req);
    if (!body.platform || !body.body) return sendJson(res, 400, { error: 'platform and body are required.' });
    const created = updateDb((db) => {
      const item = {
        id: makeId('cnt'),
        platform: body.platform,
        languageId: body.languageId || 'ielts',
        title: (body.title || body.body.slice(0, 56)).trim(),
        body: body.body.trim(),
        description: body.description || null,
        tags: body.tags || null,
        pinnedComment: body.pinnedComment || null,
        postType: body.postType || null,
        intentUrl: body.platform.startsWith('x_') ? buildXIntentUrl(body.body) : null,
        seoAudit: body.platform === 'gbp' ? analyzeSeoGeoAeo(body.body, db.academy, body.languageId || 'ielts') : null,
        status: body.status || 'draft',
        scheduledFor: body.scheduledFor || nextOptimalSlotIso(body.platform, 0),
        createdAt: new Date().toISOString()
      };
      db.contentQueue.unshift(item);
      addLog(db, 'info', 'queue', `Added ${item.platform} item: ${item.title}`);
      return item;
    });
    return sendJson(res, 201, created);
  }

  const queueMatch = pathname.match(/^\/api\/queue\/([^/]+)$/);
  if (queueMatch && method === 'PATCH') {
    const id = decodeURIComponent(queueMatch[1]);
    const body = await readBody(req);
    const updated = updateDb((db) => {
      const item = db.contentQueue.find((q) => q.id === id);
      if (!item) return null;
      if (typeof body.title === 'string') item.title = body.title.trim();
      if (typeof body.body === 'string') {
        item.body = body.body.trim();
        if (item.platform.startsWith('x_')) item.intentUrl = buildXIntentUrl(item.body);
        if (item.platform === 'gbp') item.seoAudit = analyzeSeoGeoAeo(item.body, db.academy, item.languageId || 'ielts');
      }
      if (typeof body.status === 'string') item.status = body.status;
      if (typeof body.scheduledFor === 'string') item.scheduledFor = body.scheduledFor;
      return item;
    });
    if (!updated) return sendJson(res, 404, { error: 'Queue item not found.' });
    return sendJson(res, 200, updated);
  }

  if (queueMatch && method === 'DELETE') {
    const id = decodeURIComponent(queueMatch[1]);
    const ok = updateDb((db) => {
      const before = db.contentQueue.length;
      db.contentQueue = db.contentQueue.filter((q) => q.id !== id);
      return db.contentQueue.length < before;
    });
    return sendJson(res, ok ? 200 : 404, { ok });
  }

  const publishMatch = pathname.match(/^\/api\/queue\/([^/]+)\/publish$/);
  if (publishMatch && method === 'POST') {
    const id = decodeURIComponent(publishMatch[1]);
    const db = loadDb();
    const item = db.contentQueue.find((q) => q.id === id);
    if (!item) return sendJson(res, 404, { error: 'Queue item not found.' });
    const result = await publishPost(item, db.settings);
    const updated = updateDb((draftDb) => {
      const target = draftDb.contentQueue.find((q) => q.id === id);
      if (target) {
        target.status = result.ok ? 'published' : 'failed';
        target.publishedAt = result.ok ? new Date().toISOString() : null;
        target.lastResult = result.message;
        target.externalId = result.externalId || target.externalId || null;
        if (result.intentUrl) target.intentUrl = result.intentUrl;
      }
      addLog(draftDb, result.ok ? 'info' : 'error', 'publish', `[${item.platform}] ${item.title} → ${result.message}`);
      return target;
    });
    return sendJson(res, result.ok ? 200 : 400, { result, item: updated });
  }

  if (method === 'POST' && pathname === '/api/scheduler/tick') {
    const out = await runSchedulerTick('manual');
    return sendJson(res, 200, out);
  }

  if (method === 'POST' && pathname === '/api/linkedin/playbook') {
    const body = await readBody(req);
    const db = loadDb();
    const out = await generateLinkedInPlaybook({
      focus: body.focus || 'ielts',
      academy: db.academy,
      settings: db.settings
    });
    updateDb((d) => {
      addLog(d, 'info', 'linkedin', `Generated competitor playbook (${out.competitors?.length || 0} archetypes) via ${out.providerUsed}.`);
    });
    return sendJson(res, 200, out);
  }

  if (method === 'POST' && pathname === '/api/linkedin/comment') {
    const body = await readBody(req);
    const db = loadDb();
    const out = await generateSpicyComment({
      platform: body.platform || 'linkedin',
      targetCompany: body.targetCompany || 'Industry leader / EdTech brand',
      targetPostText: body.targetPostText || '',
      style: body.style || 'contrarian',
      languageId: body.languageId || 'ielts',
      academy: db.academy,
      settings: db.settings
    });
    updateDb((d) => {
      addLog(d, 'info', 'copilot', `Generated ${out.variants.length} ${body.style || 'contrarian'} comment variants for ${body.platform || 'linkedin'}.`);
    });
    return sendJson(res, 200, out);
  }

  if (method === 'POST' && pathname === '/api/linkedin/targets') {
    const body = await readBody(req);
    if (!body.generatedComment) return sendJson(res, 400, { error: 'generatedComment is required.' });
    const entry = updateDb((db) => {
      const target = {
        id: makeId('li_t'),
        company: (body.company || 'Target Company').trim(),
        postTopic: (body.postTopic || 'Industry post').trim(),
        targetUrl: (body.targetUrl || 'https://www.linkedin.com/feed/').trim(),
        style: body.style || 'contrarian',
        languageId: body.languageId || 'ielts',
        generatedComment: body.generatedComment.trim(),
        status: 'ready',
        createdAt: new Date().toISOString()
      };
      db.linkedinTargets.unshift(target);
      addLog(db, 'info', 'linkedin', `Saved hot-take comment for "${target.company}".`);
      return target;
    });
    return sendJson(res, 201, entry);
  }

  const liMatch = pathname.match(/^\/api\/linkedin\/targets\/([^/]+)$/);
  if (liMatch && method === 'PATCH') {
    const id = decodeURIComponent(liMatch[1]);
    const body = await readBody(req);
    const updated = updateDb((db) => {
      const item = db.linkedinTargets.find((t) => t.id === id);
      if (!item) return null;
      if (typeof body.status === 'string') item.status = body.status;
      if (typeof body.generatedComment === 'string') item.generatedComment = body.generatedComment;
      return item;
    });
    if (!updated) return sendJson(res, 404, { error: 'Target not found.' });
    return sendJson(res, 200, updated);
  }

  if (liMatch && method === 'DELETE') {
    const id = decodeURIComponent(liMatch[1]);
    updateDb((db) => {
      db.linkedinTargets = db.linkedinTargets.filter((t) => t.id !== id);
    });
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'POST' && pathname === '/api/comments') {
    const body = await readBody(req);
    if (!body.text) return sendJson(res, 400, { error: 'Comment text is required.' });
    const db = loadDb();
    const drafted = await generateCommentReply({
      platform: body.platform || 'youtube',
      author: body.author || 'Viewer',
      commentText: body.text,
      languageId: body.languageId || 'english',
      academy: db.academy,
      settings: db.settings
    });
    const entry = updateDb((draftDb) => {
      const c = {
        id: makeId('cmt'),
        platform: body.platform || 'youtube',
        author: (body.author || 'Viewer').trim(),
        videoOrLocation: (body.videoOrLocation || 'New comment').trim(),
        text: body.text.trim(),
        intent: drafted.intent,
        languageId: body.languageId || 'english',
        status: 'pending',
        externalId: body.externalId || makeId('ext'),
        draftReply: drafted.reply,
        createdAt: new Date().toISOString()
      };
      draftDb.commentsInbox.unshift(c);
      addLog(draftDb, drafted.intent === 'HOT_LEAD' ? 'warn' : 'info', 'inbox', `[${c.intent}] New ${c.platform} comment from ${c.author}.`);
      return c;
    });
    return sendJson(res, 201, entry);
  }

  const cmtDraftMatch = pathname.match(/^\/api\/comments\/([^/]+)\/draft$/);
  if (cmtDraftMatch && method === 'POST') {
    const id = decodeURIComponent(cmtDraftMatch[1]);
    const db = loadDb();
    const item = db.commentsInbox.find((c) => c.id === id);
    if (!item) return sendJson(res, 404, { error: 'Comment not found.' });
    const drafted = await generateCommentReply({
      platform: item.platform,
      author: item.author,
      commentText: item.text,
      languageId: item.languageId || 'english',
      academy: db.academy,
      settings: db.settings
    });
    const updated = updateDb((d) => {
      const t = d.commentsInbox.find((c) => c.id === id);
      if (t) {
        t.intent = drafted.intent;
        t.draftReply = drafted.reply;
      }
      return t;
    });
    return sendJson(res, 200, updated);
  }

  const cmtSendMatch = pathname.match(/^\/api\/comments\/([^/]+)\/send$/);
  if (cmtSendMatch && method === 'POST') {
    const id = decodeURIComponent(cmtSendMatch[1]);
    const body = await readBody(req);
    const db = loadDb();
    const item = db.commentsInbox.find((c) => c.id === id);
    if (!item) return sendJson(res, 404, { error: 'Comment not found.' });
    const replyText = (body.replyText || item.draftReply || '').trim();
    if (!replyText) return sendJson(res, 400, { error: 'Reply text is required.' });

    let result;
    if (item.platform === 'youtube') {
      result = await postYouTubeCommentReply(item, replyText, db.settings);
    } else {
      result = {
        ok: true,
        mode: db.settings.liveMode ? 'manual_ready' : 'dry_run',
        message: item.platform === 'x'
          ? 'Reply drafted — use free 1-Click X Intent URL or copy.'
          : 'Reply approved and logged (ready to post via official API / GBP dashboard).'
      };
    }

    const updated = updateDb((d) => {
      const t = d.commentsInbox.find((c) => c.id === id);
      if (t) {
        t.draftReply = replyText;
        t.status = result.ok ? 'replied' : 'pending';
        t.repliedAt = result.ok ? new Date().toISOString() : null;
        t.lastResult = result.message;
      }
      addLog(d, result.ok ? 'info' : 'error', 'reply', `[${item.platform}] Replied to ${item.author}: ${result.message}`);
      return t;
    });
    return sendJson(res, result.ok ? 200 : 400, {
      result,
      item: updated,
      intentUrl: item.platform === 'x' ? buildXIntentUrl(replyText) : null
    });
  }

  if (method === 'PUT' && pathname === '/api/academy') {
    const body = await readBody(req);
    const updated = updateDb((db) => {
      const allowed = ['name', 'tagline', 'city', 'state', 'country', 'address', 'phone', 'phoneSecondary', 'email', 'adminEmail', 'website', 'founderName', 'founderHandle', 'companyHandle', 'hours', 'mode'];
      for (const k of allowed) {
        if (typeof body[k] === 'string') db.academy[k] = body[k].trim();
      }
      db.academy.phones = [db.academy.phone, db.academy.phoneSecondary].filter(Boolean);
      db.academy.emails = [db.academy.email, db.academy.adminEmail].filter(Boolean);
      if (Array.isArray(body.serviceArea)) db.academy.serviceArea = body.serviceArea;
      addLog(db, 'info', 'academy', `Updated academy profile for ${db.academy.name} (${db.academy.city}).`);
      return db.academy;
    });
    return sendJson(res, 200, { academy: updated, napAudit: auditNapReadiness(updated) });
  }

  if (method === 'PUT' && pathname === '/api/settings') {
    const body = await readBody(req);
    const sanitized = updateDb((db) => {
      if (typeof body.aiProvider === 'string') db.settings.aiProvider = body.aiProvider;
      if (typeof body.liveMode === 'boolean') db.settings.liveMode = body.liveMode;
      if (typeof body.schedulerEnabled === 'boolean') db.settings.schedulerEnabled = body.schedulerEnabled;
      if (body.aiKeys) {
        db.settings.aiKeys = {
          ...db.settings.aiKeys,
          geminiApiKey: mergeSecret(db.settings.aiKeys?.geminiApiKey, body.aiKeys.geminiApiKey),
          geminiModel: body.aiKeys.geminiModel || db.settings.aiKeys?.geminiModel || 'gemini-2.0-flash',
          groqApiKey: mergeSecret(db.settings.aiKeys?.groqApiKey, body.aiKeys.groqApiKey),
          groqModel: body.aiKeys.groqModel || db.settings.aiKeys?.groqModel || 'llama-3.3-70b-versatile',
          ollamaUrl: body.aiKeys.ollamaUrl || db.settings.aiKeys?.ollamaUrl || 'http://localhost:11434',
          ollamaModel: body.aiKeys.ollamaModel || db.settings.aiKeys?.ollamaModel || 'qwen2.5:7b'
        };
      }
      if (body.connectors) {
        const c = db.settings.connectors || {};
        db.settings.connectors = {
          ...c,
          googleClientId: (body.connectors.googleClientId ?? c.googleClientId ?? '').trim(),
          googleClientSecret: mergeSecret(c.googleClientSecret, body.connectors.googleClientSecret),
          googleRedirectUri: (body.connectors.googleRedirectUri ?? c.googleRedirectUri ?? `${origin}/api/oauth/google/callback`).trim(),
          includeGbpScope: typeof body.connectors.includeGbpScope === 'boolean' ? body.connectors.includeGbpScope : Boolean(c.includeGbpScope),
          youtubeAccessToken: mergeSecret(c.youtubeAccessToken, body.connectors.youtubeAccessToken),
          youtubeChannelId: (body.connectors.youtubeChannelId ?? c.youtubeChannelId ?? '').trim(),
          linkedinAccessToken: mergeSecret(c.linkedinAccessToken, body.connectors.linkedinAccessToken),
          linkedinPersonUrn: (body.connectors.linkedinPersonUrn ?? c.linkedinPersonUrn ?? '').trim(),
          linkedinOrgUrn: (body.connectors.linkedinOrgUrn ?? c.linkedinOrgUrn ?? '').trim(),
          xCompanyAccessToken: mergeSecret(c.xCompanyAccessToken, body.connectors.xCompanyAccessToken),
          gbpAccessToken: mergeSecret(c.gbpAccessToken, body.connectors.gbpAccessToken),
          gbpAccountId: (body.connectors.gbpAccountId ?? c.gbpAccountId ?? '').trim(),
          gbpLocationId: (body.connectors.gbpLocationId ?? c.gbpLocationId ?? '').trim()
        };
      }
      addLog(db, 'info', 'settings', `Settings updated (AI: ${db.settings.aiProvider}, Live Mode: ${db.settings.liveMode ? 'ON' : 'OFF - Dry-Run'}).`);
      return sanitizeSettings(db.settings, origin);
    });
    return sendJson(res, 200, { settings: sanitized, aiStatus: getAiStatus(loadDb().settings), connectorStatus: getConnectorStatus(loadDb().settings) });
  }

  if (method === 'POST' && pathname === '/api/reset') {
    resetDb();
    hydrateSettingsFromEnv();
    return sendJson(res, 200, buildApiState(loadDb(), origin));
  }

  return sendJson(res, 404, { error: 'API route not found.', pathname });
}
