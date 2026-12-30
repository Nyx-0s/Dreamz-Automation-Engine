import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, '..');
const ASSETS_DIR = path.join(PROJECT_ROOT, 'assets');
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const EDGE_TTS_BIN = path.join(PROJECT_ROOT, '.venv', 'bin', 'edge-tts');

// Default to crisp, natural US creator male voice (ZERO Indian accent!).
// Alternatives: en-US-BrianMultilingualNeural, en-US-AvaMultilingualNeural, en-US-EmmaMultilingualNeural
export const DEFAULT_VOICE = 'en-US-AndrewMultilingualNeural';

const REEL_TRANSITIONS = ['fadewhite', 'zoomin', 'smoothleft', 'wipeleft', 'slidedown', 'circleopen', 'diagtl', 'fadeblack'];

const LOGO_CANDIDATES = [
  'dreamz-logo.png',
  'dreamz-logo.webp',
  'dreamz-logo.jpg',
  'dreamz-logo.jpeg',
  'dreamz-logo.svg'
];

export function loadLogoDataUri() {
  const pubDir = path.join(PROJECT_ROOT, 'public');
  for (const name of LOGO_CANDIDATES) {
    const full = path.join(pubDir, name);
    if (fs.existsSync(full)) {
      const ext = path.extname(name).slice(1).toLowerCase();
      const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
      return `data:${mime};base64,${fs.readFileSync(full).toString('base64')}`;
    }
  }
  return null;
}

function loadBgDataUri(filename) {
  if (!filename) return null;
  const full = path.join(ASSETS_DIR, filename);
  if (!fs.existsSync(full)) return null;
  const ext = path.extname(filename).slice(1).toLowerCase();
  const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  return `data:${mime};base64,${fs.readFileSync(full).toString('base64')}`;
}

// Optional live 4K stock B-roll hook (free key from https://www.pexels.com/api/)
export async function fetchPexelsVideoUrl(query, orientation = 'portrait') {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return null;
  try {
    const url = `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&orientation=${orientation}&per_page=3`;
    const res = await fetch(url, { headers: { Authorization: key } });
    if (!res.ok) return null;
    const data = await res.json();
    const files = data?.videos?.[0]?.video_files || [];
    const best = files.find((f) => f.width >= 1080 && f.file_type === 'video/mp4') || files[0];
    return best?.link || null;
  } catch {
    return null;
  }
}

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pickLang(academy, languageId) {
  return (academy.languages || []).find((l) => l.id === languageId) || academy.languages?.[0];
}

function highlightLine(text, hi, accent) {
  const safe = escHtml(text);
  if (!hi) return safe;
  const safeHi = escHtml(hi);
  return safe.replace(
    safeHi,
    `<span class="hi" style="background:${accent};color:#050811">${safeHi}</span>`
  );
}

export function buildStoryboard(topic, languageId, format, academy) {
  const lang = pickLang(academy, languageId);
  const shortName = lang.short.toUpperCase();
  const targetScore = lang.id === 'ielts' ? '8.0+' : lang.id === 'pte' ? '79+' : lang.id === 'japanese' ? 'N3+' : 'B2+';
  const startScore = lang.id === 'ielts' ? '6.0' : lang.id === 'pte' ? '58' : lang.id === 'japanese' ? 'N5' : 'A1';

  // 9-beat hyper-dynamic Instagram Reel / TikTok storyboard with full-bleed cinematic photography!
  if (format === 'short') {
    return {
      format: 'short',
      width: 1080,
      height: 1920,
      title: `${shortName} Truth Most Institutes Won't Tell You #Shorts`,
      scenes: [
        {
          layout: 'photo_top_hook',
          bgFile: 'reel-bg-1-hook.jpg',
          accent: '#facc15',
          secondary: '#dc2626',
          leak: 'left',
          badge: '🚨 STOP SCROLLING',
          headline: `Stop wasting 6 months on ${shortName}`,
          hi: '6 months',
          zoomMode: 'punch_in',
          narration: `Stop scrolling. You are wasting six months on ${lang.short}.`
        },
        {
          layout: 'strike_out',
          bgFile: 'reel-bg-1-hook.jpg',
          accent: '#dc2626',
          secondary: '#f97316',
          leak: 'right',
          badge: 'BIGGEST TRAP',
          headline: '50 PDFs. Zero fluency.',
          hi: 'Zero fluency.',
          sub: 'Memorizing scripts kills real scores.',
          zoomMode: 'drift_in',
          narration: `Saving fifty PDFs and memorizing fake cue cards? Zero fluency.`
        },
        {
          layout: 'ring_stat',
          bgFile: 'reel-bg-3-mentor.jpg',
          accent: '#38bdf8',
          secondary: '#dc2626',
          leak: 'left',
          statBig: '10 SEC',
          statLabel: 'EXAMINER DETECTION',
          headline: 'Scripts get spotted fast.',
          hi: 'spotted fast.',
          zoomMode: 'punch_out',
          narration: `Examiners spot memorized answers in ten seconds flat.`
        },
        {
          layout: 'split_snap',
          bgFile: 'reel-bg-2-speaking.jpg',
          accent: '#22c55e',
          secondary: '#dc2626',
          leak: 'right',
          badge: 'THE REAL SHIFT',
          bad: 'SILENT READING',
          good: 'LIVE SPEAKING',
          headline: 'Flip input to output.',
          hi: 'output.',
          zoomMode: 'punch_in',
          narration: `Real fluency flips silent reading into live speaking.`
        },
        {
          layout: 'step_flash',
          bgFile: 'reel-bg-2-speaking.jpg',
          accent: '#facc15',
          secondary: '#dc2626',
          leak: 'left',
          badge: 'RULE #1',
          headline: 'Speak out loud 20 min daily.',
          hi: '20 min daily.',
          graphic: 'wave',
          zoomMode: 'drift_in',
          narration: `Rule one. Speak out loud for twenty minutes every single day.`
        },
        {
          layout: 'step_flash',
          bgFile: 'reel-bg-3-mentor.jpg',
          accent: '#f43f5e',
          secondary: '#facc15',
          leak: 'right',
          badge: 'RULE #2',
          headline: 'Fix 2 real mistakes. Repeat.',
          hi: '2 real mistakes.',
          graphic: 'target',
          zoomMode: 'punch_out',
          narration: `Rule two. Record yourself, fix two real mistakes, and repeat.`
        },
        {
          layout: 'bar_rise',
          bgFile: 'reel-bg-4-score.jpg',
          accent: '#22c55e',
          secondary: '#38bdf8',
          leak: 'left',
          badge: 'RULE #3 • RESULTS',
          headline: `${startScore} → ${targetScore} with pressure mocks.`,
          hi: targetScore,
          bars: [
            { label: 'WK 1', val: 38, score: startScore },
            { label: 'WK 4', val: 62, score: lang.id === 'ielts' ? '6.5' : lang.id === 'pte' ? '65' : 'A2' },
            { label: 'WK 8', val: 82, score: lang.id === 'ielts' ? '7.5' : lang.id === 'pte' ? '73' : 'B1' },
            { label: 'GOAL', val: 98, score: targetScore }
          ],
          zoomMode: 'punch_in',
          narration: `Rule three. Train under real exam timing every week and watch your score climb.`
        },
        {
          layout: 'photo_top_hook',
          bgFile: 'reel-bg-5-global.jpg',
          accent: '#facc15',
          secondary: '#22c55e',
          leak: 'right',
          badge: 'ROHTAK → WORLD',
          headline: 'Offline campus. Live online.',
          hi: 'Live online.',
          sub: 'UK • Canada • Germany • Japan • Australia',
          zoomMode: 'drift_out',
          narration: `Offline in Model Town Rohtak, or live online from anywhere in India.`
        },
        {
          layout: 'logo_cta',
          bgFile: 'reel-bg-5-global.jpg',
          accent: '#dc2626',
          secondary: '#facc15',
          leak: 'left',
          badge: 'FREE DEMO CLASS',
          headline: 'Your Dreams. Our Passion.',
          sub: '8519000086  •  8708303603  •  dreamzpower.com',
          cta: `COMMENT "${shortName}" FOR A FREE DEMO`,
          zoomMode: 'punch_in',
          narration: `Comment ${lang.short} for a free demo at Dreamz Language Academy. Call 8 5 1 9, 0 0 0, 0 8 6, or visit dreamzpower.com.`
        }
      ]
    };
  }

  return {
    format: 'long',
    width: 1920,
    height: 1080,
    title: `${topic || `${shortName} Reality Check`} | DREAMZ Language Academy`,
    scenes: [
      {
        layout: 'photo_top_hook',
        bgFile: 'reel-bg-1-hook.jpg',
        accent: '#facc15',
        secondary: '#dc2626',
        leak: 'left',
        badge: `${shortName} MASTERCLASS`,
        headline: topic || `Why most ${lang.short} students stay stuck`,
        hi: lang.short,
        zoomMode: 'punch_in',
        narration: `Let's be honest for sixty seconds. ${topic || `Most ${lang.short} students stay stuck for one simple reason.`}`
      },
      {
        layout: 'split_snap',
        bgFile: 'reel-bg-2-speaking.jpg',
        accent: '#22c55e',
        secondary: '#dc2626',
        leak: 'right',
        badge: 'OLD WAY VS DREAMZ WAY',
        bad: 'MEMORIZING SCRIPTS',
        good: 'DAILY LIVE OUTPUT',
        headline: 'Competence beats comfort.',
        hi: 'Competence',
        zoomMode: 'punch_in',
        narration: `At Dreamz Language Academy, we ditch passive lectures and train real spoken output under realistic exam pressure.`
      },
      {
        layout: 'bar_rise',
        bgFile: 'reel-bg-4-score.jpg',
        accent: '#22c55e',
        secondary: '#38bdf8',
        leak: 'left',
        badge: 'TIMED MOCK SYSTEM',
        headline: `Measurable jump: ${startScore} → ${targetScore}.`,
        hi: targetScore,
        bars: [
          { label: 'WEEK 1', val: 35, score: startScore },
          { label: 'WEEK 4', val: 60, score: lang.id === 'ielts' ? '6.5' : lang.id === 'pte' ? '65' : 'A2' },
          { label: 'WEEK 8', val: 82, score: lang.id === 'ielts' ? '7.5' : lang.id === 'pte' ? '73' : 'B1' },
          { label: 'TARGET', val: 98, score: targetScore }
        ],
        zoomMode: 'punch_out',
        narration: `Weekly timed mock exams turn exam nerves into repeatable, confident performance.`
      },
      {
        layout: 'photo_top_hook',
        bgFile: 'reel-bg-5-global.jpg',
        accent: '#facc15',
        secondary: '#22c55e',
        leak: 'right',
        badge: 'ROHTAK + LIVE ONLINE',
        headline: 'Model Town, Rohtak to the world.',
        hi: 'the world.',
        zoomMode: 'drift_out',
        narration: `Join our offline campus near Power House Chowk in Model Town Rohtak, or learn live online from anywhere in India.`
      },
      {
        layout: 'logo_cta',
        bgFile: 'reel-bg-5-global.jpg',
        accent: '#dc2626',
        secondary: '#facc15',
        leak: 'left',
        badge: 'FREE DEMO & ASSESSMENT',
        headline: 'Your Dreams. Our Passion.',
        sub: 'Dhouchak Complex, Model Town, Rohtak  •  8519000086  |  8708303603',
        cta: 'BOOK NOW AT DREAMZPOWER.COM',
        zoomMode: 'punch_in',
        narration: `Book your free demo class today at Dreamz Language Academy. Call 8 5 1 9, 0 0 0, 0 8 6, or visit dreamzpower.com.`
      }
    ]
  };
}

function renderTopLogo(logoUri, isShort) {
  if (logoUri) {
    return `<div class="logo-pill"><img src="${logoUri}" alt="DREAMZ Language Academy" style="height:${isShort ? 44 : 38}px;width:auto;display:block;object-fit:contain"/></div>`;
  }
  return `<div class="logo-fallback">DREAMZ</div>`;
}

function renderCenterVisual(scene, isShort, logoUri) {
  const accent = scene.accent || '#facc15';
  const secondary = scene.secondary || '#dc2626';

  if (scene.layout === 'strike_out') {
    return `
      <div class="big-badge" style="background:${accent}">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="strike-card">
        <div class="strike-word">50 PDFs</div>
        <svg viewBox="0 0 360 120" class="slash-svg"><line x1="15" y1="100" x2="345" y2="20" stroke="${accent}" stroke-width="20" stroke-linecap="round"/><line x1="30" y1="20" x2="330" y2="100" stroke="${accent}" stroke-width="15" stroke-linecap="round" opacity="0.9"/></svg>
      </div>
      ${scene.sub ? `<div class="sub-clean">${escHtml(scene.sub)}</div>` : ''}`;
  }

  if (scene.layout === 'ring_stat') {
    return `
      <div class="big-badge" style="background:${secondary};color:#fff">LIVE EXAM REALITY</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="ring-wrap">
        <svg viewBox="0 0 340 340" width="${isShort ? 400 : 280}" height="${isShort ? 400 : 280}">
          <circle cx="170" cy="170" r="142" fill="rgba(5,8,17,0.72)" stroke="rgba(255,255,255,0.14)" stroke-width="24"/>
          <circle cx="170" cy="170" r="142" fill="none" stroke="${accent}" stroke-width="24" stroke-dasharray="620 890" stroke-linecap="round" transform="rotate(-90 170 170)"/>
          <circle cx="170" cy="170" r="108" fill="none" stroke="${secondary}" stroke-width="3" stroke-dasharray="9 12"/>
          <text x="170" y="168" text-anchor="middle" fill="#fff" font-size="60" font-weight="900" font-family="sans-serif">${escHtml(scene.statBig)}</text>
          <text x="170" y="206" text-anchor="middle" fill="${accent}" font-size="13" font-weight="800" letter-spacing="1.5" font-family="sans-serif">${escHtml(scene.statLabel)}</text>
        </svg>
      </div>`;
  }

  if (scene.layout === 'split_snap') {
    return `
      <div class="big-badge" style="background:${accent};color:#050811">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="split-row ${isShort ? 'split-col' : ''}">
        <div class="split-card bad"><div class="s-icon">✕</div><div class="s-text">${escHtml(scene.bad)}</div></div>
        <div class="bolt">⚡</div>
        <div class="split-card good"><div class="s-icon">✓</div><div class="s-text">${escHtml(scene.good)}</div></div>
      </div>`;
  }

  if (scene.layout === 'step_flash') {
    const gfx = scene.graphic === 'wave'
      ? `<svg viewBox="0 0 700 130" width="100%" height="${isShort ? 135 : 110}">${[24,52,96,42,118,86,126,64,104,48,112,72,38,94,58,28].map((h, i) => `<rect x="${i*42+18}" y="${(130-h)/2}" width="22" height="${h}" rx="11" fill="${i%2===0 ? accent : secondary}"/>`).join('')}</svg>`
      : `<svg viewBox="0 0 260 220" width="${isShort ? 260 : 190}" height="${isShort ? 215 : 160}"><circle cx="130" cy="110" r="88" fill="none" stroke="${secondary}" stroke-width="10" opacity="0.55"/><circle cx="130" cy="110" r="56" fill="none" stroke="${accent}" stroke-width="14"/><circle cx="130" cy="110" r="22" fill="${accent}"/><path d="M130 110 L218 28" stroke="#fff" stroke-width="10" stroke-linecap="round"/></svg>`;
    return `
      <div class="big-badge" style="background:${accent};color:#050811">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="gfx-card">${gfx}</div>`;
  }

  if (scene.layout === 'bar_rise') {
    const barsHtml = (scene.bars || []).map((b, i) => `
      <div class="bar-col">
        <div class="bar-score" style="color:${i === 3 ? '#6ee7b7' : '#fff'}">${escHtml(b.score)}</div>
        <div class="bar-track"><div class="bar-fill" style="height:${b.val}%;background:linear-gradient(180deg,${i===3 ? accent : '#38bdf8'},${secondary})"></div></div>
        <div class="bar-lbl">${escHtml(b.label)}</div>
      </div>`).join('');
    return `
      <div class="big-badge" style="background:${accent};color:#050811">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="bars-box">${barsHtml}</div>`;
  }

  if (scene.layout === 'logo_cta') {
    return `
      <div class="cta-card-glass">
        ${logoUri ? `<div class="cta-logo-box"><img src="${logoUri}" alt="DREAMZ Language Academy" style="width:${isShort ? '82%' : '66%'};max-height:190px;object-fit:contain;display:block"/></div>` : ''}
        <div class="big-badge" style="background:${secondary};color:#050811;align-self:center;transform:none">${escHtml(scene.badge)}</div>
        <div class="cta-tagline">${escHtml(scene.headline)}</div>
        <div class="cta-btn">${escHtml(scene.cta)}</div>
        <div class="sub-clean" style="text-align:center;color:#f8fafc">${escHtml(scene.sub)}</div>
      </div>`;
  }

  // photo_top_hook: anchors headline cleanly in upper negative space so full photo breathes below!
  return `
    <div class="big-badge" style="background:${secondary}">${escHtml(scene.badge)}</div>
    <div class="mega-head shock">${highlightLine(scene.headline, scene.hi, accent)}</div>
    <div class="pulse-line" style="background:linear-gradient(90deg,${accent},${secondary})"></div>
    ${scene.sub ? `<div class="sub-pill">${escHtml(scene.sub)}</div>` : ''}`;
}

function renderReelHtml(scene, idx, total, format, logoUri, bgUri) {
  const isShort = format === 'short';
  const progress = Math.round(((idx + 1) / total) * 100);
  const accent = scene.accent || '#facc15';
  const secondary = scene.secondary || '#dc2626';
  const isTopHook = scene.layout === 'photo_top_hook' || scene.layout === 'split_snap';
  const leakPos = scene.leak === 'right'
    ? 'radial-gradient(circle at 95% 15%, rgba(220,38,38,0.42), transparent 46%), radial-gradient(circle at 8% 88%, rgba(250,204,21,0.22), transparent 40%)'
    : 'radial-gradient(circle at 5% 14%, rgba(250,204,21,0.32), transparent 42%), radial-gradient(circle at 92% 85%, rgba(220,38,38,0.40), transparent 46%)';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${isShort ? 1080 : 1920}px;
    height: ${isShort ? 1920 : 1080}px;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Arial Black", Helvetica, Arial, sans-serif;
    background: #05070c;
    color: #fff;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: ${isShort ? '62px 62px 72px' : '46px 86px 46px'};
  }
  .bg-photo {
    position: absolute; inset: 0;
    width: 100%; height: 100%;
    object-fit: cover;
    object-position: center center;
    filter: contrast(1.08) saturate(1.16) brightness(${isTopHook ? '0.88' : '0.60'});
  }
  .scrim {
    position: absolute; inset: 0;
    background: ${isTopHook
      ? 'linear-gradient(180deg, rgba(4,6,12,0.88) 0%, rgba(4,6,12,0.48) 46%, rgba(4,6,12,0.22) 72%, rgba(4,6,12,0.88) 100%)'
      : 'linear-gradient(180deg, rgba(4,6,12,0.78) 0%, rgba(4,6,12,0.58) 50%, rgba(4,6,12,0.86) 100%)'};
  }
  .light-leak { position: absolute; inset: 0; background: ${leakPos}; mix-blend-mode: screen; pointer-events: none; }
  .vignette { position: absolute; inset: 0; box-shadow: inset 0 0 210px rgba(0,0,0,0.88); pointer-events: none; }
  .top, .center, .bottom { position: relative; z-index: 5; }
  .top { display: flex; justify-content: space-between; align-items: center; }
  .logo-pill {
    background: rgba(255,255,255,0.96);
    border-radius: 14px; padding: 8px 18px;
    box-shadow: 0 12px 32px rgba(0,0,0,0.55);
  }
  .logo-fallback {
    background: #fff; color: #dc2626; font-weight: 900; padding: 10px 20px; border-radius: 12px; font-size: 26px;
  }
  .top-pill {
    background: rgba(5,7,14,0.68); border: 1.5px solid rgba(255,255,255,0.24);
    backdrop-filter: blur(10px);
    padding: 10px 22px; border-radius: 999px; font-size: ${isShort ? 21 : 18}px; font-weight: 800;
  }
  .center {
    display: flex; flex-direction: column;
    gap: ${isShort ? 34 : 24}px;
    ${isTopHook ? `margin: ${isShort ? '84px 0 auto' : 'auto 0'};` : 'margin: auto 0;'}
  }
  .big-badge {
    align-self: flex-start;
    padding: 11px 26px; border-radius: 12px;
    font-size: ${isShort ? 26 : 21}px; font-weight: 900; letter-spacing: 0.12em;
    box-shadow: 0 12px 34px rgba(0,0,0,0.5);
    transform: rotate(-1.2deg);
  }
  .mega-head {
    font-size: ${isShort ? 96 : 80}px; font-weight: 900; line-height: 1.03; letter-spacing: -0.035em;
    text-shadow: 0 14px 38px rgba(0,0,0,0.8);
  }
  .mega-head.shock { font-size: ${isShort ? 102 : 84}px; }
  .hi {
    display: inline-block; padding: 0 16px 6px; border-radius: 14px;
    transform: rotate(-1deg); box-shadow: 0 12px 28px rgba(0,0,0,0.45);
  }
  .sub-clean { font-size: ${isShort ? 32 : 24}px; font-weight: 700; color: #e2e8f0; text-shadow: 0 4px 18px rgba(0,0,0,0.8); }
  .sub-pill {
    align-self: flex-start; background: rgba(5,7,14,0.72); border: 1px solid rgba(255,255,255,0.22);
    backdrop-filter: blur(10px); padding: 14px 26px; border-radius: 999px;
    font-size: ${isShort ? 28 : 22}px; font-weight: 800; color: #f8fafc;
  }
  .pulse-line { height: 12px; width: 38%; border-radius: 999px; box-shadow: 0 0 32px ${accent}; }
  .strike-card {
    position: relative; align-self: flex-start;
    background: rgba(15,6,8,0.78); backdrop-filter: blur(12px);
    border: 2.5px solid ${accent}; border-radius: 28px; padding: 34px 62px;
  }
  .strike-word { font-size: ${isShort ? 104 : 84}px; font-weight: 900; opacity: 0.72; }
  .slash-svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .ring-wrap { display: flex; justify-content: center; margin-top: 10px; }
  .split-row { display: flex; align-items: center; gap: 20px; }
  .split-col { flex-direction: column; align-items: stretch; }
  .split-card {
    flex: 1; display: flex; align-items: center; gap: 22px; backdrop-filter: blur(14px);
    padding: ${isShort ? '40px 34px' : '32px 34px'}; border-radius: 24px;
    font-size: ${isShort ? 42 : 34}px; font-weight: 900;
  }
  .split-card.bad { background: rgba(80,12,18,0.76); border: 2px solid rgba(220,38,38,0.85); }
  .split-card.good { background: rgba(6,58,42,0.82); border: 2px solid rgba(34,197,94,0.9); box-shadow: 0 18px 46px rgba(34,197,94,0.28); }
  .s-icon { font-size: 48px; }
  .bolt { text-align: center; font-size: 54px; text-shadow: 0 0 28px #facc15; }
  .gfx-card {
    background: rgba(5,8,16,0.74); backdrop-filter: blur(14px);
    border: 1.5px solid rgba(255,255,255,0.2); border-radius: 26px; padding: 30px; display: flex; justify-content: center;
  }
  .bars-box {
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px; align-items: end;
    height: ${isShort ? 430 : 280}px; background: rgba(5,8,16,0.78); backdrop-filter: blur(14px);
    border: 1.5px solid rgba(255,255,255,0.22); border-radius: 26px; padding: 30px 26px;
  }
  .bar-col { display: flex; flex-direction: column; align-items: center; gap: 12px; height: 100%; justify-content: flex-end; }
  .bar-track { width: 100%; flex: 1; display: flex; align-items: flex-end; background: rgba(255,255,255,0.08); border-radius: 16px; overflow: hidden; }
  .bar-fill { width: 100%; border-radius: 16px; }
  .bar-score { font-size: ${isShort ? 38 : 30}px; font-weight: 900; }
  .bar-lbl { font-size: ${isShort ? 22 : 18}px; color: #cbd5e1; font-weight: 800; }
  .cta-card-glass {
    background: rgba(5,8,16,0.78); backdrop-filter: blur(18px);
    border: 2px solid rgba(255,255,255,0.24); border-radius: 36px;
    padding: ${isShort ? '58px 42px' : '42px 54px'};
    display: flex; flex-direction: column; align-items: center; gap: 28px;
    box-shadow: 0 30px 80px rgba(0,0,0,0.65);
  }
  .cta-logo-box {
    width: 100%; background: #ffffff; border-radius: 22px; padding: 28px 24px;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 18px 46px rgba(0,0,0,0.45);
  }
  .cta-tagline { font-size: ${isShort ? 44 : 36}px; font-weight: 900; font-style: italic; text-align: center; }
  .cta-btn {
    background: linear-gradient(90deg, ${accent}, ${secondary});
    color: #fff; padding: ${isShort ? '26px 42px' : '20px 44px'}; border-radius: 999px;
    font-size: ${isShort ? 34 : 28}px; font-weight: 900; letter-spacing: 0.04em;
    box-shadow: 0 14px 44px ${accent}77; text-align: center;
  }
  .bottom { display: flex; flex-direction: column; gap: 14px; }
  .prog-track { height: 9px; width: 100%; background: rgba(255,255,255,0.2); border-radius: 999px; overflow: hidden; }
  .prog-fill { height: 100%; width: ${progress}%; background: linear-gradient(90deg, #dc2626, #facc15); }
  .foot { display: flex; justify-content: space-between; font-size: ${isShort ? 23 : 20}px; color: #f1f5f9; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.9); }
</style>
</head>
<body>
  ${bgUri ? `<img class="bg-photo" src="${bgUri}" alt="" />` : ''}
  <div class="scrim"></div>
  <div class="light-leak"></div>
  <div class="vignette"></div>

  <div class="top">
    ${renderTopLogo(logoUri, isShort)}
    <div class="top-pill">@DreamzLanguageAcademy</div>
  </div>

  <div class="center">
    ${renderCenterVisual(scene, isShort, logoUri)}
  </div>

  <div class="bottom">
    <div class="prog-track"><div class="prog-fill"></div></div>
    <div class="foot">
      <span>MODEL TOWN, ROHTAK • LIVE ONLINE</span>
      <span>www.dreamzpower.com</span>
    </div>
  </div>
</body>
</html>`;
}

async function renderHtmlToPng(htmlPath, pngPath, width, height) {
  await execFileAsync(CHROME_PATH, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    `--window-size=${width},${height}`,
    `--screenshot=${pngPath}`,
    `file://${htmlPath}`
  ]);
}

async function synthesizeVoice(text, rawAudioPath, m4aPath, voice = DEFAULT_VOICE) {
  let usedVoice = voice;
  let audioOk = false;

  if (fs.existsSync(EDGE_TTS_BIN)) {
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        await execFileAsync(EDGE_TTS_BIN, [
          '--voice', voice,
          '--rate=+11%',
          '--pitch=+0Hz',
          '--text', text,
          '--write-media', rawAudioPath
        ]);
        if (fs.existsSync(rawAudioPath) && fs.statSync(rawAudioPath).size > 1500) {
          audioOk = true;
          break;
        }
      } catch (err) {
        console.warn(`[video-studio] edge-tts attempt ${attempt}/4:`, err.message.slice(0, 120));
        await new Promise((r) => setTimeout(r, 1200 * attempt));
      }
    }
  }

  if (!audioOk) {
    usedVoice = 'macOS-Samantha';
    await execFileAsync('/usr/bin/say', ['-v', 'Samantha', '-r', '185', '-o', `${rawAudioPath}.aiff`, text]);
    rawAudioPath = `${rawAudioPath}.aiff`;
  }

  await execFileAsync('ffmpeg', [
    '-y', '-i', rawAudioPath,
    '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9',
    '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-ac', '2',
    m4aPath
  ]);

  const { stdout } = await execFileAsync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', m4aPath
  ]);
  return { duration: Math.max(1.8, Number.parseFloat(stdout.trim()) + 0.12), usedVoice };
}

async function createReelBeatTrack(durationSec, outPath) {
  const dur = Math.max(6, Math.ceil(durationSec + 1));
  const beatExpr = `0.32*sin(2*PI*(55+115*exp(-18*mod(t,0.4838)))*t)*exp(-10*mod(t,0.4838))+0.08*sin(2*PI*110*t)*(0.5+0.5*sin(2*PI*1.033*t))+0.055*(random(0)-0.5)*exp(-42*mod(t+0.2419,0.4838))`;
  const fadeOut = Math.max(0.5, dur - 1.4);
  await execFileAsync('ffmpeg', [
    '-y', '-f', 'lavfi',
    '-i', `aevalsrc='${beatExpr}':s=44100:d=${dur}`,
    '-af', `lowpass=f=2400,highpass=f=42,afade=t=in:st=0:d=0.4,afade=t=out:st=${fadeOut.toFixed(2)}:d=1.2,volume=0.22`,
    '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
    outPath
  ]);
}

function getZoomExpr(mode, frames) {
  if (mode === 'punch_in') return `min(1.0+0.12*(on/${Math.max(1, frames)}),1.12)`;
  if (mode === 'punch_out') return `max(1.12-0.11*(on/${Math.max(1, frames)}),1.01)`;
  if (mode === 'drift_out') return `max(1.08-0.07*(on/${Math.max(1, frames)}),1.01)`;
  return `min(1.0+0.07*(on/${Math.max(1, frames)}),1.07)`;
}

export async function renderVideoFromStoryboard({ storyboard, academy, outDir, filenameBase, voice = DEFAULT_VOICE }) {
  fs.mkdirSync(outDir, { recursive: true });
  const workDir = path.join(outDir, `_work_${filenameBase}`);
  fs.mkdirSync(workDir, { recursive: true });

  const logoUri = loadLogoDataUri();
  if (logoUri) console.log('   ✓ Embedded real DREAMZ Language Academy logo!');

  const bgCache = new Map();
  const segPaths = [];
  const segDurations = [];
  let usedVoice = voice;
  const xfadeDur = 0.26;

  for (let i = 0; i < storyboard.scenes.length; i++) {
    const scene = storyboard.scenes[i];
    if (scene.bgFile && !bgCache.has(scene.bgFile)) {
      bgCache.set(scene.bgFile, loadBgDataUri(scene.bgFile));
    }
    const bgUri = bgCache.get(scene.bgFile) || null;

    const htmlPath = path.join(workDir, `beat_${i}.html`);
    const pngPath = path.join(workDir, `beat_${i}.png`);
    const mp3Path = path.join(workDir, `beat_${i}.mp3`);
    const m4aPath = path.join(workDir, `beat_${i}.m4a`);
    const segPath = path.join(workDir, `seg_${i}.mp4`);

    fs.writeFileSync(htmlPath, renderReelHtml(scene, i, storyboard.scenes.length, storyboard.format, logoUri, bgUri), 'utf-8');
    await renderHtmlToPng(htmlPath, pngPath, storyboard.width, storyboard.height);
    const vOut = await synthesizeVoice(scene.narration, mp3Path, m4aPath, voice);
    usedVoice = vOut.usedVoice;

    const frames = Math.ceil(vOut.duration * 30);
    const zExpr = getZoomExpr(scene.zoomMode, frames);
    // Subtle 2x supersampled Ken Burns camera motion
    const vf = `scale=${storyboard.width * 2}:${storyboard.height * 2},zoompan=z='${zExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${storyboard.width}x${storyboard.height}:fps=30,format=yuv420p`;

    await execFileAsync('ffmpeg', [
      '-y', '-loop', '1', '-i', pngPath, '-i', m4aPath,
      '-vf', vf, '-c:v', 'libx264', '-preset', 'fast', '-crf', '20',
      '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-ac', '2',
      '-t', vOut.duration.toFixed(2), segPath
    ]);

    segPaths.push(segPath);
    segDurations.push(vOut.duration);
  }

  const joinedPath = path.join(workDir, 'joined.mp4');
  let offset = segDurations[0] - xfadeDur;
  const inputs = segPaths.flatMap((p) => ['-i', p]);
  const vFilters = [];
  const aFilters = [];

  for (let i = 1; i < segPaths.length; i++) {
    const prevV = i === 1 ? '[0:v]' : `[vx${i - 1}]`;
    const prevA = i === 1 ? '[0:a]' : `[ax${i - 1}]`;
    const outV = i === segPaths.length - 1 ? '[vout]' : `[vx${i}]`;
    const outA = i === segPaths.length - 1 ? '[aout]' : `[ax${i}]`;
    const tr = REEL_TRANSITIONS[(i - 1) % REEL_TRANSITIONS.length];
    vFilters.push(`${prevV}[${i}:v]xfade=transition=${tr}:duration=${xfadeDur}:offset=${offset.toFixed(2)}${outV}`);
    aFilters.push(`${prevA}[${i}:a]acrossfade=d=${xfadeDur}${outA}`);
    if (i < segPaths.length - 1) offset += segDurations[i] - xfadeDur;
  }

  await execFileAsync('ffmpeg', [
    '-y', ...inputs,
    '-filter_complex', `${vFilters.join(';')};${aFilters.join(';')}`,
    '-map', '[vout]', '-map', '[aout]',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast', '-crf', '20',
    '-c:a', 'aac', '-b:a', '160k',
    joinedPath
  ]);

  const totalDur = segDurations.reduce((a, b) => a + b, 0) - xfadeDur * (segPaths.length - 1);
  const bgmPath = path.join(workDir, 'beat.m4a');
  await createReelBeatTrack(totalDur, bgmPath);

  const finalPath = path.join(outDir, `${filenameBase}.mp4`);
  await execFileAsync('ffmpeg', [
    '-y', '-i', joinedPath, '-i', bgmPath,
    '-filter_complex', '[0:a]volume=1.08[va];[1:a]volume=0.22[ba];[va][ba]amix=inputs=2:duration=first:dropout_transition=1[aout]',
    '-map', '0:v', '-map', '[aout]',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart',
    finalPath
  ]);

  fs.rmSync(workDir, { recursive: true, force: true });
  const stat = fs.statSync(finalPath);
  return {
    filePath: finalPath,
    format: storyboard.format,
    width: storyboard.width,
    height: storyboard.height,
    durationSec: Number(totalDur.toFixed(1)),
    sizeBytes: stat.size,
    sceneCount: storyboard.scenes.length,
    voice: usedVoice,
    hasLogo: Boolean(logoUri)
  };
}
