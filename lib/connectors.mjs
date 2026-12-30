export function buildXIntentUrl(text, inReplyToId = '') {
  const params = new URLSearchParams();
  params.set('text', (text || '').slice(0, 280));
  if (inReplyToId) params.set('in_reply_to', inReplyToId);
  return `https://x.com/intent/tweet?${params.toString()}`;
}

export function buildGoogleOAuthUrl(settings = {}, port = 3434) {
  const c = settings.connectors || {};
  const clientId = c.googleClientId || '';
  const redirectUri = c.googleRedirectUri || `http://localhost:${port}/api/oauth/google/callback`;
  const scopes = [
    'https://www.googleapis.com/auth/youtube.force-ssl',
    'https://www.googleapis.com/auth/youtube.readonly',
    'https://www.googleapis.com/auth/youtube.upload'
  ];
  if (c.includeGbpScope) {
    scopes.push('https://www.googleapis.com/auth/business.manage');
  }
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: scopes.join(' '),
    access_type: 'offline',
    prompt: 'consent'
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleOAuthCode(code, settings = {}, port = 3434) {
  const c = settings.connectors || {};
  if (!c.googleClientId || !c.googleClientSecret) {
    throw new Error('Google Client ID and Client Secret must be saved in Settings first.');
  }
  const redirectUri = c.googleRedirectUri || `http://localhost:${port}/api/oauth/google/callback`;
  const body = new URLSearchParams({
    code,
    client_id: c.googleClientId,
    client_secret: c.googleClientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code'
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });
  const tokens = await res.json();
  if (!res.ok) {
    throw new Error(tokens.error_description || tokens.error || `OAuth HTTP ${res.status}`);
  }

  let channelId = c.youtubeChannelId || '';
  try {
    const chRes = await fetch('https://www.googleapis.com/youtube/v3/channels?part=id,snippet&mine=true', {
      headers: { Authorization: `Bearer ${tokens.access_token}` }
    });
    if (chRes.ok) {
      const chData = await chRes.json();
      channelId = chData?.items?.[0]?.id || channelId;
    }
  } catch {
    // Non-fatal; user can still fill manually if needed
  }

  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token || c.youtubeRefreshToken || '',
    expiresAt: Date.now() + (tokens.expires_in || 3600) * 1000,
    channelId
  };
}

export async function ensureFreshGoogleToken(settings = {}) {
  const c = settings.connectors || {};
  if (c.youtubeAccessToken && (!c.googleTokenExpiresAt || Date.now() < c.googleTokenExpiresAt - 60_000)) {
    return c.youtubeAccessToken;
  }
  if (!c.youtubeRefreshToken || !c.googleClientId || !c.googleClientSecret) {
    return c.youtubeAccessToken || '';
  }
  const body = new URLSearchParams({
    client_id: c.googleClientId,
    client_secret: c.googleClientSecret,
    refresh_token: c.youtubeRefreshToken,
    grant_type: 'refresh_token'
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });
  if (!res.ok) return c.youtubeAccessToken || '';
  const data = await res.json();
  return data.access_token || c.youtubeAccessToken || '';
}

export function getConnectorStatus(settings = {}) {
  const c = settings.connectors || {};
  const ytReady = Boolean((c.youtubeAccessToken || c.youtubeRefreshToken) && c.youtubeChannelId);
  return {
    youtube: {
      name: 'YouTube Data API v3 (@DreamzLanguageAcademy)',
      cost: '$0/mo (10,000 quota/day free)',
      configured: ytReady,
      mode: ytReady ? 'ready' : c.googleClientId ? 'oauth_ready' : 'dry_run',
      capabilities: ['1-Click Google OAuth', 'Auto token refresh', 'Read & reply comments', 'Shorts & Long-form queue']
    },
    linkedin: {
      name: 'LinkedIn (DREAMZ Language Academy)',
      cost: '$0/mo (Personal Share free; Org/Comments need free approval)',
      configured: Boolean(c.linkedinAccessToken && (c.linkedinPersonUrn || c.linkedinOrgUrn)),
      mode: c.linkedinAccessToken && (c.linkedinPersonUrn || c.linkedinOrgUrn) ? 'ready' : 'dry_run',
      capabilities: ['Personal posts', 'Company posts (with Org URN)', 'Outbound hot-take comments via 1-Click Copilot']
    },
    x_personal: {
      name: 'X / Twitter (Personal)',
      cost: '$0/mo via 1-Click Intent Launcher (API v2 optional)',
      configured: Boolean(c.xPersonalAccessToken),
      mode: c.xPersonalAccessToken ? 'ready' : 'intent_free',
      capabilities: ['1-Click Free Intent URL', 'Optional API v2 posting', 'Reply queue']
    },
    x_company: {
      name: 'X / Twitter (Company)',
      cost: '$0/mo via 1-Click Intent Launcher (API v2 optional)',
      configured: Boolean(c.xCompanyAccessToken),
      mode: c.xCompanyAccessToken ? 'ready' : 'intent_free',
      capabilities: ['1-Click Free Intent URL', 'Optional API v2 posting', 'Reply queue']
    },
    gbp: {
      name: 'Google Business Profile (DREAMZ Language Academy)',
      cost: '$0/mo (requires free Google API approval)',
      configured: Boolean(c.gbpAccessToken && c.gbpAccountId && c.gbpLocationId),
      mode: c.gbpAccessToken && c.gbpAccountId && c.gbpLocationId ? 'ready' : 'dry_run',
      capabilities: ['Local SEO posts/offers', 'Review replies', 'SEO/GEO/AEO Schema Pack']
    }
  };
}

export async function publishPost(item, settings = {}) {
  const liveMode = Boolean(settings.liveMode);
  const c = settings.connectors || {};

  if (!liveMode) {
    return {
      ok: true,
      mode: 'dry_run',
      externalId: `dry_${Date.now()}`,
      message: `Simulated publish for ${item.platform} (Dry-Run mode — $0 spent). Flip Live Mode in Settings when official tokens are added.`,
      intentUrl: item.platform.startsWith('x_') ? buildXIntentUrl(item.body) : null
    };
  }

  try {
    if (item.platform === 'linkedin_personal' || item.platform === 'linkedin_company') {
      const author = item.platform === 'linkedin_company' ? c.linkedinOrgUrn : c.linkedinPersonUrn;
      if (!c.linkedinAccessToken || !author) {
        return { ok: false, mode: 'missing_creds', message: 'LinkedIn access token or author URN missing.' };
      }
      const res = await fetch('https://api.linkedin.com/v2/ugcPosts', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${c.linkedinAccessToken}`,
          'Content-Type': 'application/json',
          'X-Restli-Protocol-Version': '2.0.0'
        },
        body: JSON.stringify({
          author,
          lifecycleState: 'PUBLISHED',
          specificContent: {
            'com.linkedin.ugc.ShareContent': {
              shareCommentary: { text: item.body },
              shareMediaCategory: 'NONE'
            }
          },
          visibility: {
            'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC'
          }
        })
      });
      if (!res.ok) {
        const err = await res.text();
        return { ok: false, mode: 'api_error', message: `LinkedIn API ${res.status}: ${err.slice(0, 240)}` };
      }
      const json = await res.json();
      return { ok: true, mode: 'live', externalId: json.id || `li_${Date.now()}`, message: 'Published live to LinkedIn.' };
    }

    if (item.platform === 'x_personal' || item.platform === 'x_company') {
      const token = item.platform === 'x_company' ? c.xCompanyAccessToken : c.xPersonalAccessToken;
      if (!token) {
        return {
          ok: true,
          mode: 'intent_fallback',
          externalId: `intent_${Date.now()}`,
          intentUrl: buildXIntentUrl(item.body),
          message: 'No X API token — generated free 1-Click X Intent URL.'
        };
      }
      const res = await fetch('https://api.x.com/2/tweets', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text: item.body.slice(0, 280) })
      });
      if (!res.ok) {
        const err = await res.text();
        return { ok: false, mode: 'api_error', message: `X API ${res.status}: ${err.slice(0, 240)}`, intentUrl: buildXIntentUrl(item.body) };
      }
      const json = await res.json();
      return { ok: true, mode: 'live', externalId: json?.data?.id || `x_${Date.now()}`, message: 'Published live to X.' };
    }

    if (item.platform === 'gbp') {
      const token = c.gbpAccessToken || (await ensureFreshGoogleToken(settings));
      if (!token || !c.gbpAccountId || !c.gbpLocationId) {
        return { ok: false, mode: 'missing_creds', message: 'GBP API credentials not configured yet (requires free Google API approval). Use Copy for GBP manually.' };
      }
      const url = `https://mybusiness.googleapis.com/v4/accounts/${encodeURIComponent(c.gbpAccountId)}/locations/${encodeURIComponent(c.gbpLocationId)}/localPosts`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          languageCode: 'en-IN',
          summary: item.body.slice(0, 1500),
          topicType: item.postType === 'OFFER' ? 'OFFER' : 'STANDARD',
          callToAction: { actionType: 'LEARN_MORE', url: item.ctaUrl || 'https://www.dreamzpower.com' }
        })
      });
      if (!res.ok) {
        const err = await res.text();
        return { ok: false, mode: 'api_error', message: `GBP API ${res.status}: ${err.slice(0, 240)}` };
      }
      const json = await res.json();
      return { ok: true, mode: 'live', externalId: json.name || `gbp_${Date.now()}`, message: 'Published live to Google Business Profile.' };
    }

    if (item.platform === 'youtube_long' || item.platform === 'youtube_short') {
      return {
        ok: true,
        mode: 'video_package_ready',
        externalId: `yt_pkg_${Date.now()}`,
        message: 'YouTube video metadata package ready for @DreamzLanguageAcademy. Attach video file via YouTube Studio or OAuth resumable upload.'
      };
    }

    return { ok: false, mode: 'unsupported', message: `Unsupported platform: ${item.platform}` };
  } catch (err) {
    return { ok: false, mode: 'network_error', message: err.message };
  }
}

export async function postYouTubeCommentReply(comment, replyText, settings = {}) {
  const token = await ensureFreshGoogleToken(settings);
  if (!settings.liveMode || !token) {
    return {
      ok: true,
      mode: 'dry_run',
      message: 'Reply saved & simulated in Dry-Run mode (click Connect YouTube OAuth in Settings to send live via Data API v3).'
    };
  }
  try {
    const res = await fetch('https://www.googleapis.com/youtube/v3/comments?part=snippet', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        snippet: {
          parentId: comment.externalId,
          textOriginal: replyText
        }
      })
    });
    if (!res.ok) {
      const err = await res.text();
      return { ok: false, mode: 'api_error', message: `YouTube API ${res.status}: ${err.slice(0, 240)}` };
    }
    const json = await res.json();
    return { ok: true, mode: 'live', externalId: json.id, message: 'Reply posted live on YouTube (@DreamzLanguageAcademy)!' };
  } catch (err) {
    return { ok: false, mode: 'network_error', message: err.message };
  }
}

export async function uploadYouTubeVideo({ filePath, title, description, tags = [], privacyStatus = 'private', categoryId = '27' }, settings = {}) {
  const fsMod = await import('node:fs');
  const token = await ensureFreshGoogleToken(settings);
  if (!token) {
    return {
      ok: false,
      mode: 'missing_token',
      message: 'No YouTube OAuth token found. Connect YouTube OAuth or set YOUTUBE_REFRESH_TOKEN.'
    };
  }
  const fileBuffer = fsMod.readFileSync(filePath);
  const metadata = {
    snippet: {
      title: String(title || 'DREAMZ Language Academy').slice(0, 100),
      description: String(description || 'DREAMZ Language Academy — Model Town, Rohtak & Live Online Classes. Call 8519000086 / 8708303603.').slice(0, 4900),
      tags: Array.isArray(tags) ? tags.slice(0, 15) : [],
      categoryId // 27 = Education
    },
    status: {
      privacyStatus // 'private' | 'unlisted' | 'public' (Testing apps default safely to private)
    }
  };

  const initRes = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Length': String(fileBuffer.length),
      'X-Upload-Content-Type': 'video/mp4'
    },
    body: JSON.stringify(metadata)
  });

  if (!initRes.ok) {
    const errText = await initRes.text();
    return { ok: false, mode: 'init_error', message: `YouTube init ${initRes.status}: ${errText.slice(0, 260)}` };
  }

  const uploadUrl = initRes.headers.get('location');
  if (!uploadUrl) {
    return { ok: false, mode: 'missing_location', message: 'YouTube did not return resumable upload location.' };
  }

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Length': String(fileBuffer.length),
      'Content-Type': 'video/mp4'
    },
    body: fileBuffer
  });

  if (!putRes.ok) {
    const errText = await putRes.text();
    return { ok: false, mode: 'upload_error', message: `YouTube upload ${putRes.status}: ${errText.slice(0, 260)}` };
  }

  const videoData = await putRes.json();
  return {
    ok: true,
    mode: 'live',
    videoId: videoData.id,
    videoUrl: `https://youtu.be/${videoData.id}`,
    privacyStatus: videoData?.status?.privacyStatus || privacyStatus,
    message: `Uploaded live to YouTube (@DreamzLanguageAcademy): https://youtu.be/${videoData.id} (${privacyStatus})`
  };
}

export async function fetchYouTubeComments(settings = {}, maxResults = 15) {
  const token = await ensureFreshGoogleToken(settings);
  const channelId = settings.connectors?.youtubeChannelId;
  if (!token || !channelId) {
    return { ok: false, comments: [], message: 'YouTube token or Channel ID missing.' };
  }
  const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&allThreadsRelatedToChannelId=${encodeURIComponent(channelId)}&maxResults=${maxResults}&order=time`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) {
    return { ok: false, comments: [], message: `YouTube comments API ${res.status}: ${(await res.text()).slice(0, 200)}` };
  }
  const data = await res.json();
  const comments = (data.items || []).map((item) => {
    const top = item?.snippet?.topLevelComment;
    const sn = top?.snippet || {};
    return {
      externalId: top?.id || item.id,
      author: sn.authorDisplayName || 'Viewer',
      text: sn.textOriginal || sn.textDisplay || '',
      videoId: sn.videoId || '',
      publishedAt: sn.publishedAt || new Date().toISOString()
    };
  });
  return { ok: true, comments };
}
