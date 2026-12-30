import { handleApi, hydrateSettingsFromEnv } from '../lib/router.mjs';

hydrateSettingsFromEnv();

export default async function handler(req, res) {
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
  const origin = `${proto}://${host}`;
  const rawUrl = new URL(req.url || '/api/state', origin);

  let resolvedPath = rawUrl.searchParams.get('__dreamz_path') || req.query?.__dreamz_path;
  if (!resolvedPath && req.headers['x-now-route-matches']) {
    const m = new URLSearchParams(String(req.headers['x-now-route-matches']));
    const cap = m.get('1') || m.get('path');
    if (cap) resolvedPath = `/api/${cap.replace(/^\/+/, '')}`;
  }
  if (!resolvedPath && req.headers['x-invoke-path']) {
    resolvedPath = String(req.headers['x-invoke-path']);
  }

  if (resolvedPath) {
    rawUrl.searchParams.delete('__dreamz_path');
    const clean = Array.isArray(resolvedPath) ? resolvedPath[0] : String(resolvedPath);
    rawUrl.pathname = clean.startsWith('/api/') ? clean : `/api/${clean.replace(/^\/+/, '')}`;
  }

  return handleApi(req, res, rawUrl, origin);
}
